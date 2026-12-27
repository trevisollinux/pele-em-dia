// Busca por foto: o servidor lê o rótulo, e o app mostra os produtos do catálogo que mais se parecem.
// Quem tem foto oficial entra com ela. A foto da pessoa, só uma miniatura, entra quando ela prefere ou quando não há oficial.
const camera=$('#camera')
let shot=null,shotBox,alike=[],shotBrand='',photoFor='',mine=''
const photoOk=p=>/^data:image\/jpeg;base64,[\w+/=]+$/.test(p.photo||'')
// `id` é o produto a trocar. Com `only`, a foto entra no produto que já está na rotina, sem ler o rótulo.
function takePhoto({id='',f='',only=''}){
 swapping=id;photoFor=only
 camera.toggleAttribute('capture',f!=='album');if(f!=='album')camera.setAttribute('capture','environment')
 camera.value='';camera.click()
}
acts.photo=takePhoto
acts.photoItem=()=>takePhoto({only:current})
acts.photoOff=()=>{delete find(current).photo;changed()}
camera.addEventListener('change',async()=>{
 const file=camera.files[0]
 if(!file)return
 shotBox=undefined;shotBrand=''
 try{shot=await shrink(file)}catch{toast('Não consegui abrir essa foto. Tente outra.');return}
 if(photoFor){const p=find(photoFor);if(p){p.photo=thumb();save('Foto guardada.');draw();openItem(p.id)}return}
 if(account.photo)readShot();else namePhoto()
})
// Desenhar de novo em tamanho menor também tira da foto o local e os outros dados do aparelho.
async function shrink(file){
 const img=new Image(),url=URL.createObjectURL(file)
 try{
  img.src=url;await img.decode()
  const scale=Math.min(1,1200/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas')
  c.width=Math.round(img.naturalWidth*scale);c.height=Math.round(img.naturalHeight*scale)
  c.getContext('2d').drawImage(img,0,0,c.width,c.height)
  return c
 }finally{URL.revokeObjectURL(url)}
}
// Recorta o produto com uma folga, na proporção do espaço dele nas listas.
function thumb([l,t,r,b]=shotBox||[0,0,shot.width,shot.height]){
 const W=150,H=200,c=document.createElement('canvas'),g=c.getContext('2d')
 const h=Math.min(shot.height,shot.width*H/W,Math.max((b-t)*1.12,(r-l)*1.12*H/W)),w=h*W/H
 const x=Math.max(0,Math.min(shot.width-w,(l+r-w)/2)),y=Math.max(0,Math.min(shot.height-h,(t+b-h)/2))
 c.width=W;c.height=H;g.drawImage(shot,x,y,w,h,0,0,W,H)
 return c.toDataURL('image/jpeg',.72)
}
// A embalagem passa um pouco do texto: o recorte abre em volta das linhas lidas.
function around(lines){
 const l=Math.min(...lines.map(x=>x.box[0])),t=Math.min(...lines.map(x=>x.box[1])),r=Math.max(...lines.map(x=>x.box[2])),b=Math.max(...lines.map(x=>x.box[3])),w=(r-l)*.3,h=(b-t)*.35
 return [Math.max(0,l-w),Math.max(0,t-h),Math.min(shot.width,r+w),Math.min(shot.height,b+h)]
}
async function readShot(){
 const now=shot
 pop('Procurando',`<div class="shot reading"><img src="${now.toDataURL('image/jpeg',.6)}" alt="A sua foto"></div><p role="status">Lendo o rótulo para achar o produto.</p><button class="quiet" data-act="namePhoto">Procurar pelo nome</button>`)
 const waiting=()=>shot===now&&modal.open&&!!$('dialog .reading')
 try{
  const body=await new Promise(done=>now.toBlob(done,'image/jpeg',.88))
  const res=await fetch('api/photo',{method:'POST',body,headers:{'Content-Type':'image/jpeg'}})
  if(!waiting())return
  if(!res.ok)return namePhoto(res.status===429?'Você já fez muitas buscas por foto hoje. Procure pelo nome.':'Não consegui ler a foto agora. Procure pelo nome.')
  const {lines}=await res.json()
  if(!waiting())return
  const {brand,items}=lookAlike(lines)
  alike=items.map(r=>r.p);shotBrand=brand
  if(lines.length)shotBox=around(lines)
  if(alike.length)showAlike()
  // Só a marca apareceu: a busca já abre nos produtos dela.
  else if(brand)namePhoto()
  else pop('Não achei esse produto',`<p>${lines.length?'Ele pode não estar no catálogo. Procure pelo nome ou tente outra foto.':'Tente com o nome virado para a câmera, de perto e com luz.'}</p>${shootAgain()}<button class="quiet" data-act="namePhoto">Procurar pelo nome</button>`)
 }catch{if(waiting())namePhoto('Sem internet para ler a foto. Procure pelo nome.')}
}
const shootAgain=(kind='main')=>`<button class="${kind}" data-act="photo" data-id="${swapping}">Tirar outra foto</button>`
function showAlike(){
 pop('Qual é este?',`<div class="shot small"><img src="${thumb()}" alt="A sua foto"><p>Toque no produto que está na sua foto.</p></div><ul class="list alike">${alike.map((p,n)=>`<li><button class="row" data-act="pickAlike" data-n="${n}">${bottle(p)}<span class="text"><b>${esc(p.name)}</b><small>${esc(p.brand)} · ${steps[p.step][1].toLowerCase()}</small></span></button></li>`).join('')}</ul>
 <button class="main soft" data-act="namePhoto">Nenhum destes</button>${shootAgain('quiet')}`)
}
acts.pickAlike=({n})=>{const {brand,name,step,img}=alike[n];useProduct({brand,name,step,img,photo:thumb()})}
// O produto já entrou com a foto oficial. Aqui a pessoa pode preferir a dela.
function askPhoto(id,photo){current=id;mine=photo;drawChoice()}
function drawChoice(){
 const p=find(current),own=photoOk(p),card=(f,on,text,img)=>`<button aria-pressed="${on}" data-act="usePhoto" data-f="${f}" data-focus="use${f}">${img}<span>${text}</span></button>`
 pop('Qual foto usar?',`<p>${esc(displayName(p))} já está na sua rotina.</p><div class="which">${card('official',!own,'Foto oficial',bottle({...p,photo:''}))}${card('mine',own,'A sua foto',bottle({...p,photo:mine}))}</div><button class="main" data-act="photoDone">Pronto</button>`)
}
acts.usePhoto=({f})=>{const p=find(current);if(f==='mine')p.photo=mine;else delete p.photo;save();draw();drawChoice();$(`[data-focus="use${f}"]`).focus({preventScroll:true})}
acts.photoDone=()=>openItem(current)
// Sem leitura, a pessoa procura pelo nome e a foto acompanha o produto escolhido.
function namePhoto(note=''){
 openPicker(swapping,thumb(),note,shotBrand)
}
acts.namePhoto=()=>namePhoto()

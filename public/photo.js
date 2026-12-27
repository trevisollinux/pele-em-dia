// Foto do produto: ela vira a imagem dele no app e, quando o servidor lê rótulos, diz qual é o produto.
// Uma foto da bancada traz vários de uma vez. Fica guardada só uma miniatura de cada um.
const camera=$('#camera')
let shot=null,seenItems=[],photoFor=''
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
function thumb([l,t,r,b]=[0,0,shot.width,shot.height]){
 const W=150,H=200,c=document.createElement('canvas'),g=c.getContext('2d')
 const h=Math.min(shot.height,shot.width*H/W,Math.max((b-t)*1.12,(r-l)*1.12*H/W)),w=h*W/H
 const x=Math.max(0,Math.min(shot.width-w,(l+r-w)/2)),y=Math.max(0,Math.min(shot.height-h,(t+b-h)/2))
 c.width=W;c.height=H;g.drawImage(shot,x,y,w,h,0,0,W,H)
 return c.toDataURL('image/jpeg',.72)
}
async function readShot(){
 const mine=shot
 pop('Lendo o rótulo',`<div class="shot reading"><img src="${mine.toDataURL('image/jpeg',.6)}" alt="A sua foto"></div><p role="status">Um serviço de IA está lendo o rótulo. Leva alguns segundos.</p><button class="quiet" data-act="namePhoto">Escolher pelo nome</button>`)
 const waiting=()=>shot===mine&&modal.open&&!!$('dialog .reading')
 try{
  const body=await new Promise(done=>mine.toBlob(done,'image/jpeg',.85))
  const res=await fetch('api/photo',{method:'POST',body,headers:{'Content-Type':'image/jpeg'}})
  if(!waiting())return
  if(!res.ok)return namePhoto(res.status===429?'Você já usou as leituras de hoje. Escolha pelo nome, e a foto fica no produto.':'Não consegui ler a foto agora. Escolha pelo nome, e ela fica no produto.')
  const {products}=await res.json()
  if(!waiting())return
  seenItems=products.map(p=>({...known(p),photo:thumb(p.box),on:true}))
  if(find(swapping))seenItems.length=Math.min(1,seenItems.length)
  if(seenItems.length)showSeen()
  else pop('Não consegui ler o rótulo',`<p>Tente com o nome virado para a câmera, de perto e com luz.</p><button class="main" data-act="photo" data-id="${swapping}">Tirar outra foto</button><button class="quiet" data-act="namePhoto">Escolher pelo nome</button>`)
 }catch{if(waiting())namePhoto('Sem internet para ler a foto. Escolha pelo nome, e ela fica no produto.')}
}
// Prefere o registro do catálogo quando a marca é a mesma e quase todas as palavras do nome batem.
const words=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/[a-z0-9]+/g)?.filter(w=>w.length>1&&!['de','do','da','com','para','em','facial','ml'].includes(w))||[]
function known({brand,name,step}){
 const want=new Set(words(name)),b=clean(brand)
 let best=null,top=.74
 if(b)for(const p of catalog){
  if(clean(p.brand)!==b)continue
  const have=new Set(words(p.name)),both=[...want].filter(w=>have.has(w)).length,score=2*both/(want.size+have.size||1)
  if(score>top){top=score;best=p}
 }
 return best?{brand:best.brand,name:best.name,step:best.step,img:best.img}:{brand,name,step,img:drawingOf[step]}
}
function showSeen(){
 const many=seenItems.length>1,n=seenItems.filter(p=>p.on).length
 pop(many?`Achei ${seenItems.length} produtos`:'É este?',`<ul class="list seen">${seenItems.map((p,i)=>{
  const text=`${bottle({...p,area:areaOf(p.step)})}<span class="text"><b>${esc(p.name)}</b><small>${[esc(p.brand),steps[p.step][1].toLowerCase()].filter(Boolean).join(' · ')}</small></span>`
  return `<li>${many?`<button class="row" role="checkbox" aria-checked="${p.on}" data-act="seenTick" data-n="${i}" data-focus="seen${i}">${text}<span class="mark">${p.on?slice():''}</span></button>`:`<div class="row">${text}</div>`}</li>`}).join('')}</ul>
 <button class="main" data-act="seenAdd" ${n?'':'disabled'}>${find(swapping)?'Usar este':'Colocar na rotina'}</button><button class="quiet" data-act="namePhoto">${many?'Procurar pelo nome':'Não é este'}</button>`)
}
acts.seenTick=({n})=>{seenItems[n].on=!seenItems[n].on;const at=modal.scrollTop;showSeen();modal.scrollTop=at;$(`[data-focus="seen${n}"]`).focus({preventScroll:true})}
acts.seenAdd=()=>{
 const list=seenItems.filter(p=>p.on)
 if(list.length===1)return useProduct(list[0])
 list.forEach(putProduct);modal.close();save(`${list.length} produtos entraram na sua rotina.`);draw()
}
// Sem leitura, a pessoa procura pelo nome e a foto acompanha o produto escolhido.
function namePhoto(note=''){
 const old=swapping,photo=thumb()
 openPicker(old,photo,note)
}
acts.namePhoto=()=>namePhoto()

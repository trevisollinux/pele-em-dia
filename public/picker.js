// Catálogo e busca de produtos.
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')
const synonyms=['cleanser lavar','serum ampoule','hidratante creme','protetor solar filtro sunscreen fps','sabonete corporal banho','hidratante creme corporal','protetor solar filtro corporal','cuidado','toner tonico','olhos eye','mascara mask','lavar cabelo xampu','cabelo creme rinse','cabelo tratamento hidratacao nutricao reconstrucao','cabelo leave in creme pentear','cabelo oil','cabelo ampola serum tonico']
const catalog=brands.flatMap(group=>Object.entries(group).flatMap(([brand,rows])=>rows.map(row=>{
 const step=parseInt(row[0],36),img=parseInt(row[1],36),name=row.slice(2),area=areaOf(step)
 return {brand,area,step,img,name,terms:[brand,name,area,synonyms[step]].map(clean).join(' ')}
})))
const displayName=p=>[p.brand,p.name].filter(Boolean).join(' · ')
let swapping='',query='',found=[],limit=12,carried=''
// `id` é o produto a trocar. Sem ele, a busca acrescenta um produto novo. `photo` acompanha o produto escolhido, e `start` já vem escrito na busca.
function openPicker(id='',photo='',note='',start=''){
 swapping=id;query=start;limit=12;carried=photo
 pop(photo?'Qual é este?':id?'Qual você usa?':'Adicionar produto',`${photo?`<div class="shot small"><img src="${photo}" alt="A sua foto">${note?`<p>${note}</p>`:''}</div>`:''}<input id="q" type="search" value="${esc(query)}" autocomplete="off" enterkeyhint="search" aria-label="Marca ou nome do produto" placeholder="Marca ou nome"><ul id="found" class="list" aria-live="polite"></ul>${photo?'':`<div id="shoot">${shootButtons(id)}</div>`}`)
 $('#q').focus();showFound()
}
const shootButtons=(id='')=>`<button class="main" data-act="photo" data-id="${id}">${ic('camera',22)}Fotografar</button><button class="quiet" data-act="photo" data-f="album" data-id="${id}">Escolher uma foto</button>`
function showFound(){
 const terms=query.trim().split(/\s+/).map(clean).filter(Boolean),old=find(swapping),text=query.trim()
 found=terms.length?catalog.filter(p=>(!old||p.area===old.area)&&terms.every(t=>p.terms.includes(t))):[]
 // Ao trocar, os produtos da mesma etapa aparecem primeiro.
 if(old)found.sort((a,b)=>(stepTypes[b.step]===old.step)-(stepTypes[a.step]===old.step))
 if($('#shoot'))$('#shoot').hidden=!!text
 $('#found').innerHTML=found.slice(0,limit).map((p,n)=>`<li><button class="row" data-act="usePick" data-n="${n}">${bottle(p)}<span class="text"><b>${esc(p.name)}</b><small>${esc(p.brand)} · ${steps[p.step][1].toLowerCase()}</small></span></button></li>`).join('')
  +(found.length>limit?'<li><button class="quiet" data-act="moreFound">Mostrar mais</button></li>':'')
  +(terms.length&&!found.length?'<li><p>Não achei no catálogo. Tente só a marca ou use o nome que você digitou.</p></li>':'')
  +(text.length>1?`<li><button class="quiet" data-act="useText">Usar “${esc(text)}”</button></li>`:'')
}
document.addEventListener('input',e=>{if(e.target.id==='q'){query=e.target.value;limit=12;showFound()}})
document.addEventListener('keydown',e=>{if(e.target.id==='q'&&e.key==='Enter')e.target.blur()})
acts.adding=()=>openPicker()
acts.swap=({id})=>openPicker(id)
acts.moreFound=()=>{limit+=24;showFound()}
acts.usePick=({n})=>{const {brand,name,step,img}=found[n];useProduct({brand,name,step,img})}
acts.useText=()=>{
 const name=query.trim().slice(0,120),old=find(swapping)
 if(old)return useProduct({brand:'',name,step:stepOf(old),img:old.img})
 // Sem catálogo, só falta saber para que serve.
 const list=a=>steps.map((s,n)=>areaOf(n)===a?`<button class="chip" data-act="useKind" data-n="${n}">${s[1]}</button>`:'').join('')
 query=name;pop('Para que serve?',`<p>${esc(name)}</p>${places.map(a=>`<h3>${a}</h3><div class="chips">${list(a)}</div>`).join('')}`)
}
// Ilustração de cada etapa para o que não vem do catálogo.
const drawingOf=[0,1,2,3,12,8,3,6,6,5,5,9,6,10,8,7,1]
acts.useKind=({n})=>useProduct({brand:'',name:query,step:n,img:drawingOf[n]})
function useProduct(pick){
 const {brand,name,step,img,photo=carried}=pick,old=find(swapping),ask=!!photo&&!!packOf(pick)
 if(old){
  const item=itemOf({brand,name,step,img,photo:ask?'':photo})
  // Na mesma etapa, ele entra no lugar do anterior, com os mesmos horários e dias. A validade recomeça.
  if(old.step!==item.step)delete old.turn
  delete old.photo;Object.assign(old,item);['opened','pao','low'].forEach(k=>delete old[k]);sortPlan()
  modal.close();save('Produto trocado.');draw();if(ask)askPhoto(old.id,photo);return
 }
 const id=putProduct({brand,name,step,img,photo:ask?'':photo})
 save('Entrou na sua rotina.');draw();if(ask)askPhoto(id,photo);else openItem(id)
}
const itemOf=({brand,name,step,img,photo})=>({step:stepTypes[step],name,img,area:areaOf(step),brand,...(photo&&{photo})})
// Põe um produto novo na rotina e devolve o id dele.
function putProduct(pick){
 const item=itemOf(pick),{name,step}=pick
 if(item.area==='Corpo'&&!bodyOn())turnBody(true)
 if(item.area==='Cabelo'&&!hasHair(state.profile?.area))retune({...blank(),...state.profile,area:withPlace(state.profile?.area,2),hairStart:monday(today())})
 if(step===13)item.turn=maskTurn(name)
 if(!item.turn)delete item.turn
 // O produto dela ocupa o lugar da sugestão da mesma etapa. Se já houver um dela, entra mais um.
 const guess=state.products.find(p=>isSuggestion(p)&&slotOf(p)===slotOf(item)&&state.plan.flat().includes(p.id))
 let id
 if(guess){id=guess.id;Object.assign(guess,item);delete guess.low}
 else{
  if(step===10)item.days=[6]
  if(item.area==='Cabelo'&&!item.turn&&state.profile.washDays.length<7)item.days=[...state.profile.washDays]
  id=newProduct(item)
  const on=item.area==='Cabelo'?[state.profile.washAt===0,state.profile.washAt===1]:steps[step][4]
  on.forEach((yes,i)=>yes&&place(i,id))
 }
 return id
}
// A máscara de cabelo segue o cronograma quando o nome diz de que tipo ela é.
function maskTurn(name){
 if(!state.profile?.washDays?.length)return ''
 const n=clean(name)
 return /reconstru|repar|querat|protein/.test(n)?'R':/nutri|oleo|karite|umecta/.test(n)?'N':/hidrat|aloe|babosa/.test(n)?'H':''
}

// Catálogo e busca de produtos.
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')
const synonyms=['cleanser lavar','serum ampoule','hidratante creme','protetor solar filtro sunscreen fps','sabonete corporal banho','hidratante creme corporal','protetor solar filtro corporal','cuidado','toner tonico','olhos eye','mascara mask','lavar cabelo xampu','cabelo creme rinse','cabelo tratamento hidratacao nutricao reconstrucao','cabelo leave in creme pentear','cabelo oil','cabelo ampola serum tonico','lavar beard shampoo wash','barbear shaving espuma gel','aftershave locao balm','beard oil','beard balm pomada','sabonete banho back','acne espinha back','hidratante creme back']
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
const shootButtons=(id='',more='')=>`<button class="main" data-act="photo" data-id="${id}">${ic('camera',22)}Fotografar</button>${more}<button class="quiet" data-act="photo" data-f="album" data-id="${id}">Escolher uma foto</button>`
// Antes de existir a parte da barba, os produtos dela entravam como Outro cuidado. Trocar um deles leva à etapa certa.
const fromOther=(old,p)=>stepOf(old)===7&&p.area==='Barba'
// O catálogo não tem produtos só para as costas: valem os do corpo e os do rosto.
const forBack=(old,p)=>old.area==='Costas'&&(p.area==='Corpo'||p.area==='Rosto')
function showFound(){
 const terms=query.trim().split(/\s+/).map(clean).filter(Boolean),old=find(swapping),text=query.trim()
 found=terms.length?catalog.filter(p=>(!old||p.area===old.area||fromOther(old,p)||forBack(old,p))&&terms.every(t=>p.terms.includes(t))):[]
 // Ao trocar, os produtos da mesma etapa aparecem primeiro.
 if(old){const step=backAs[stepOf(old)]??stepOf(old);found.sort((a,b)=>(b.step===step)-(a.step===step))}
 if($('#shoot'))$('#shoot').hidden=!!text
 $('#found').innerHTML=found.slice(0,limit).map((p,n)=>`<li><button class="row" data-act="usePick" data-n="${n}">${bottle(p)}<span class="text"><b>${esc(p.name)}</b><small>${esc(p.brand)} · ${steps[p.step][1].toLowerCase()}</small></span></button></li>`).join('')
  +(found.length>limit?'<li><button class="quiet" data-act="moreFound">Mostrar mais</button></li>':'')
  +(terms.length&&!found.length?'<li><p>Não achei no catálogo. Tente só a marca ou use o nome que você digitou.</p></li>':'')
  +(text.length>1?`<li><button class="quiet" data-act="useText">Usar “${esc(text)}”</button></li>`:'')
}
document.addEventListener('input',e=>{if(e.target.id==='q'){query=e.target.value;limit=12;showFound()}})
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;if(e.target.id==='q')e.target.blur();if(e.target.id==='extra')acts.addNamed()})
acts.adding=()=>openPicker()
acts.swap=({id})=>openPicker(id)
acts.moreFound=()=>{limit+=24;showFound()}
acts.usePick=({n})=>{const {brand,name,step,img}=found[n];useProduct({brand,name,step,img})}
acts.useText=()=>{
 const name=query.trim().slice(0,120),old=find(swapping)
 if(old)return useProduct({brand:'',name,step:stepOf(old),img:old.img})
 // Sem catálogo, só falta saber para que serve.
 const list=a=>steps.map((s,n)=>areaOf(n)===a?`<button class="chip" data-act="useKind" data-n="${n}">${s[1]}</button>`:'').join('')
 query=name;pop('Para que serve?',`<p>${esc(name)}</p>${shelf.map(a=>`<h3>${a}</h3><div class="chips">${list(a)}</div>`).join('')}`)
}
// Ilustração de cada etapa para o que não vem do catálogo.
const drawingOf=[0,1,2,3,12,8,3,6,6,5,5,9,6,10,8,7,1,9,3,6,7,10,12,1,8]
acts.useKind=({n})=>useProduct({brand:'',name:query,step:n,img:drawingOf[n]})
function useProduct(pick){
 // O que ela escolhe para as costas fica nas costas, mesmo sendo do corpo ou do rosto no catálogo.
 const {brand,name,img,photo=carried}=pick,old=find(swapping),step=old?.area==='Costas'?stepOf(old):pick.step,ask=!!photo&&!!packOf(pick)
 if(old){
  const item=itemOf({brand,name,step,img,photo:ask?'':photo})
  // Na mesma etapa, ele entra no lugar do anterior, com os mesmos horários e dias. A validade recomeça.
  if(old.step!==item.step)delete old.turn
  delete old.photo;delete old.own;Object.assign(old,item);['opened','pao','low'].forEach(k=>delete old[k]);sortPlan()
  modal.close();save('Produto trocado.');draw();if(ask)askPhoto(old.id,photo);return
 }
 // Entrar no lugar do exemplo ou junto dele é escolha da pessoa. Quem tocou em “Incluir etapa” já escolheu.
 const guess=joinAt<0&&exampleFor(pick)
 if(guess){chosen={brand,name,step,img,photo};drawInstead(guess);return}
 addProduct({brand,name,step,img,photo})
}
function addProduct({photo,...pick}){
 const ask=!!photo&&!!packOf(pick),id=putProduct({...pick,photo:ask?'':photo},joinAt)
 save('Entrou na sua rotina.');draw();if(ask)askPhoto(id,photo);else openItem(id)
}
let chosen
const turnOf=({name,step})=>step===13?maskTurn(name):''
const exampleAt=(step,turn='')=>state.products.find(p=>isExample(p)&&slotOf(p)===slotOf({step:stepTypes[step],turn})&&state.plan.flat().includes(p.id))
// Sem exemplo no corpo, um produto do corpo pode ser o das costas.
const exampleFor=pick=>exampleAt(pick.step,turnOf(pick))||exampleAt(backStepFor(pick.step)||pick.step,turnOf(pick))
function drawInstead(guess){
 const row=(p,text)=>`<li><div class="row">${bottle(p)}<span class="text"><b>${esc(p.name)}</b><small>${text}</small></span></div></li>`
 pop('No lugar ou junto?',`<p>A sua rotina já tem um exemplo dessa etapa.</p><ul class="list">${row({...chosen,photo:'',area:areaOf(chosen.step)},esc(chosen.brand||'O seu produto'))}${row(guess,guess.area==='Costas'?'Exemplo do app para as costas':'Exemplo do app')}</ul>
 <button class="main" data-act="putInstead" data-id="${guess.id}">Usar no lugar do exemplo</button><button class="main soft" data-act="putBeside">Usar os dois</button>`)
}
acts.putInstead=({id})=>{swapping=id;useProduct(chosen);if(!modal.open)openItem(id)}
acts.putBeside=()=>addProduct(chosen)
const itemOf=({brand,name,step,img,photo})=>({step:stepTypes[step],name,img,area:areaOf(step),brand,...(photo&&{photo})})
// Põe um produto novo na rotina, sem tirar nenhum, e devolve o id dele. `at` é o período que a pessoa pediu, ou -1 para os de costume.
function putProduct(pick,at=-1){
 const item=itemOf(pick),{step}=pick,turn=turnOf(pick),{washDays=[],washAt=1}=state.profile||{}
 if(turn)item.turn=turn
 if(pick.own)item.own=true
 if(step===10)item.days=[at<0?6:weekDay(day)]
 if(item.area==='Cabelo'&&!turn){
  // Finalizador, óleo e tratamento também se usam sem lavar.
  if(at>=0&&step>13&&!planOn(at,day).some(washes))item.free=true
  else if(washDays.length<7)item.days=[...washDays]
 }
 const id=newProduct(item),on=at>=0?[at===0,at===1]:item.area==='Cabelo'?[washAt===0,washAt===1]:steps[step][4]
 on.forEach((yes,i)=>yes&&place(i,id))
 if(at>=0)showIn(at,id)
 else if(item.area==='Corpo'&&bodyOff())turnBody(true)
 return id
}
// O que ela inclui num período aparece nele no mesmo dia.
function showIn(i,id){
 const p=find(id)
 if(p.area==='Corpo'&&bodyOff())turnBody(true)
 if(!state.plan[i].includes(id))place(i,id)
 if(planOn(i,day).includes(id))return
 if(washes(id))(state.checks[day]??={}).lava=i
 else if(p.days){const days=[...p.days,weekDay(day)].sort((a,b)=>a-b);setDays(p,days.length<7?days:null)}
}

// Incluir etapa: a pessoa toca no tipo de cuidado, em algo que já tem ou procura um produto. Nada sai da rotina.
let joinAt=-1
modal.addEventListener('close',()=>{joinAt=-1})
const joinTitle=()=>joinAt?'Incluir à noite':'Incluir de manhã'
acts.include=({n})=>{
 joinAt=n
 const kinds=a=>steps.map((s,k)=>areaOf(k)===a&&k!==7?chip(s[1],'addKind',false,{n:k}):'').join('')
 const spare=state.products.filter(p=>!state.plan[n].includes(p.id)&&!p.turn&&!(washes(p.id)&&state.plan[1-n].includes(p.id))).sort(byOrder)
 pop(joinTitle(),`${shelf.map(a=>`<h3>${a}</h3><div class="chips">${kinds(a)}${a==='Rosto'?chip('Outro cuidado','addOther',false,{},'plus'):''}</div>`).join('')}
 ${spare.length?`<h3>Você já tem</h3><ul class="list">${spare.map(p=>`<li><button class="row" data-act="addSpare" data-id="${p.id}">${bottle(p)}<span class="text"><b>${esc(p.name)}</b><small>${p.brand?esc(p.brand)+' · ':''}${state.plan[1-n].includes(p.id)?(n?'só de manhã':'só à noite'):'fora da rotina'}</small></span>${ic('plus',22)}</button></li>`).join('')}</ul>`:''}
 <button class="main" data-act="photo">${ic('camera',22)}Achar pela foto</button><button class="main soft" data-act="adding">Procurar pelo nome</button>`)
}
// Uma etapa sem produto. `own` diz que foi ela quem incluiu: mudar o tipo de pele não a tira nem a troca.
acts.addKind=({n})=>{
 const kind=steps[n][1],twin=state.products.find(p=>stepOf(p)===n&&!p.turn&&isExample(p)&&!state.plan[joinAt].includes(p.id)&&!washes(p.id))
 if(twin){twin.own=true;return acts.addSpare({id:twin.id})}
 const many=state.products.filter(p=>p.own&&stepOf(p)===n).length
 carried='';addProduct({brand:'',name:many?`${kind} ${many+1}`:kind,step:n,img:drawingOf[n],own:true})
}
acts.addSpare=({id})=>{showIn(joinAt,id);save('Entrou na sua rotina.');draw();openItem(id)}
acts.addOther=()=>{pop('Qual é o cuidado?','<input id="extra" maxlength="60" autocomplete="off" enterkeyhint="done" aria-label="Nome do cuidado" placeholder="Massagem no rosto"><button class="main" data-act="addNamed">Incluir</button>');$('#extra').focus()}
acts.addNamed=()=>{const name=$('#extra').value.trim();if(!name){$('#extra').focus();return}addProduct({brand:'',name,step:7,img:drawingOf[7]})}
// A máscara de cabelo segue o cronograma quando o nome diz de que tipo ela é.
function maskTurn(name){
 if(!state.profile?.washDays?.length)return ''
 const n=clean(name)
 return /reconstru|repar|querat|protein/.test(n)?'R':/nutri|oleo|karite|umecta/.test(n)?'N':/hidrat|aloe|babosa/.test(n)?'H':''
}

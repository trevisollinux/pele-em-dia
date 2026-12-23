const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog')
const icons={
 bell:'M5 10a7 7 0 0 1 14 0q0 5 2 7H3q2-2 2-7M10 20q2 3 4 0',
 hair:'M3 20C8 17 2 3 12 3s4 14 9 17M12 7c-5 2 0 9-5 14M15 9c1 4-1 8 2 12M12 14q0 5-1 7',
 calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18m-13 5 2.6 2.5L16 13',
 shelf:'M2 21h20M4 21V10a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v11M6 9V6h3v3M7.5 6V3M5 3h6l1 1M4 13h7m4 8v-4L14 7h7l-1 10v4m-5-4h5',
 book:'M12 6C9 4 5 4 2 4.5V19c4-.5 7 0 10 1.5 3-1.5 6-2 10-1.5V4.5C19 4 15 4 12 6v14.5',
 user:'M19.5 21a7.5 6 0 0 0-15 0M12 3a4.3 4.3 0 1 0 0 8.6A4.3 4.3 0 0 0 12 3Z',
 down:'m6.5 9 5.5 5.5L17.5 9',left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',
 sliders:'M3 6h3m5 0h10M3 17h10m5 0h3M8.5 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5Zm7 11a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5Z',
 check:'m4 12 5 5L20 6',plus:'M12 5v14M5 12h14',close:'m6 6 12 12M6 18 18 6',edit:'m14 6 4 4M4 20l4.6-1 12-12a2 2 0 0 0-4-4l-12 12L4 20Z',
 date:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18m-13 4h.1m3.9 0h.1m4 0h.1m-8 3.5h.1m4 0h.1'
}
const ic=(name,size=20)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`
const heart='<svg viewBox="0 0 48 48" class="heart" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6" d="M21 43C17 34 -1 15 6 9S20 15 21 21C24 10 32 0 39 6S37 25 21 43ZM21 42C25 33 38 21 40 14"/></svg>'
const celestial=[
`<svg aria-hidden="true" viewBox="0 0 50 50"><path d="M24 11C43 9 44 37 26 39C8 40 5 13 24 11" fill="#ffce62" stroke="#cc772d" stroke-width="1.5"/><g fill="none" stroke="#cc772d" stroke-width="2.2" stroke-linecap="round">${Array.from({length:12},(_,n)=>`<path d="M25 7l${n%2?1:-.5} -${n%3?4:6}" transform="rotate(${n*30} 25 25)"/>`).join('')}</g><path d="M15 22q2-7 8-7" fill="none" stroke="#ffe7a5" stroke-width="2" stroke-linecap="round"/></svg>`,
`<svg aria-hidden="true" viewBox="0 0 50 50"><g stroke="#765594" stroke-linejoin="round" stroke-width="1.6"><path d="M26 5C3 6 -4 35 18 43Q36 49 44 29C30 36 16 18 26 5Z" fill="#be9dde"/><path d="M37 4q0 9 7 9-7 1-7 8-1-7-7-8 7-1 7-9ZM46 20l.8 2.7L49 23.5l-2.3 1L46 27l-.8-2.5-2.6-1 2.5-.8Z" fill="#efca6b" stroke-width="1.35"/></g><path d="M10 25Q10 17 17 13" fill="none" stroke="#dfc8f7" stroke-linecap="round" stroke-width="2.5"/></svg>`]
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pic=(n,cls='')=>`<img class="product ${cls}" src="p${n}.webp" alt="">`
const names=['Manhã','Noite'], weekdays=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom']
const key=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const today=()=>key(new Date()), dateObj=d=>new Date(d+'T12:00:00'), shift=(d,n)=>{let dt=dateObj(d);dt.setDate(dt.getDate()+n);return key(dt)}
const weekDay=d=>(dateObj(d).getDay()+6)%7
const showDate=(d,fmt={weekday:'long',day:'numeric',month:'long'})=>{let s=dateObj(d).toLocaleDateString('pt-BR',fmt);return s[0].toUpperCase()+s.slice(1)}
const db='peleemdia.previa.diario.v1'
const product=(id,step,name,img,area='Rosto')=>({id,step,name,img,area})
const seed=()=>({profile:null,checks:{},done:{},diary:{},products:[
 product('wash','Limpeza facial','Gel de limpeza suave',0),product('serum','Sérum','Sérum hidratante',1),product('cream','Hidratação','Creme hidratante facial',2),product('sun','Proteção solar','Protetor solar FPS 50',3),product('clean','Limpeza facial','Espuma de limpeza suave',4),product('sleep','Hidratação','Creme noturno',5)],
 plan:[['wash','serum','cream','sun'],['clean','serum','sleep']]})
let state=seed(),page='home',day=today(),filter='Todos',q,stage=0,editing,timeout
try{state=JSON.parse(localStorage.getItem(db))||state}catch{}
const find=id=>state.products.find(p=>p.id===id)
// Dados gravados por versões anteriores do app.
if(!state.done){state.done={};Object.keys(state.checks).forEach(record)}
state.profile=upgradeProfile(state.profile)
const checked=(i,id)=>!!state.checks[day]?.[i+'-'+id]
const count=i=>planOn(i,day).filter(id=>checked(i,id)).length
function toast(msg){const t=$('#toast');t.textContent=msg;t.className='show';clearTimeout(timeout);timeout=setTimeout(()=>t.className='',2900)}
function save(msg){try{localStorage.setItem(db,JSON.stringify(state));queueSync();if(msg)toast(msg)}catch{toast('O navegador não conseguiu salvar as alterações neste dispositivo.')}}
function draw(){
 const active=page==='shelf'&&filter==='Cabelo'?'hair':page
 $('nav').innerHTML=[['home','calendar','Minha rotina'],['shelf','shelf','Prateleira'],['hair','hair','Cabelo'],['diary','book','Diário']].map(([k,icon,label])=>`<button data-act="${k}" ${active===k?'class="active" aria-current="page"':''}>${ic(icon,21)}${label}</button>`).join('')
 $('.profile').innerHTML=`<span>${ic('user',19)}</span>Meu perfil${ic('down',16)}`
 main.innerHTML=page==='home'?home():page==='shelf'?shelf():diary()
 updateReminder()
}
function calendar(){
 const start=shift(day,-weekDay(day))
 return `<section class="week" aria-label="Calendário semanal"><div class="between">
 <button class="month" data-act="date" aria-label="${showDate(day,{month:'long',year:'numeric'}).replace(' de ',' ')}, escolher data">${ic('date',22)}${showDate(day,{month:'long',year:'numeric'}).replace(' de ',' ')}${ic('down',17)}</button>
 <div class="controls flex"><button class="smallBtn" data-act="today">Hoje</button><button class="circle" aria-label="Semana anterior" data-act="week" data-n="-7">${ic('left')}</button><button class="circle" aria-label="Próxima semana" data-act="week" data-n="7">${ic('right')}</button></div></div>
 <div class="days">${weekdays.map((w,i)=>{const d=shift(start,i);const has=page==='diary'?state.diary[d]:Object.keys(state.checks[d]||{}).length
 return `<button data-act="day" data-d="${d}" aria-pressed="${d===day}" aria-label="${w} ${dateObj(d).getDate()} de ${dateObj(d).toLocaleDateString('pt-BR',{month:'long'})}${d===today()?', hoje':''}" class="${d===day?'chosen':''} ${has?'done':''}">${w} <b>${dateObj(d).getDate()}</b></button>`}).join('')}</div></section>`
}
function period(i){
 const list=planOn(i,day),n=count(i),len=list.length,others=state.plan[i].length-len
 return `<section class="card ${i?'pm':'am'}"><div class="cardtop between"><div class="title">${celestial[i]}<h2>${names[i]}</h2></div><div class="count" aria-label="${n} de ${len} concluídas"><div class="track"><i style="width:${len?100*n/len:0}%"></i></div>${n} de ${len}</div></div>
 <div class="rows">${list.map(id=>{let p=find(id),ok=checked(i,id);return `<div class="row ${ok?'checked':''}"><button class="tick" data-act="tick" data-id="${id}" data-i="${i}" role="checkbox" aria-checked="${ok}" aria-label="${names[i]}, ${esc(p.step)}"><span>${ic('check',18)}</span></button>
 <button class="rowLink" data-act="detail" data-id="${id}" data-i="${i}">${pic(p.img)}<span class="rowText"><strong>${esc(p.step)}</strong><small>${esc(displayName(p))}</small>${expiryTag(p)}</span>${ic('right',18)}</button></div>`}).join('')||'<div class="empty">Nenhuma etapa neste período.</div>'}${others?`<p class="others">${others===1?'Mais 1 etapa em outros dias':'Mais '+others+' etapas em outros dias'}</p>`:''}</div>
 <button class="add" data-act="add" data-i="${i}">${ic('plus',18)}Adicionar etapa</button></section>`
}
function home(){
 const log=state.diary[day],used=state.profile||Object.keys(state.checks).length
 return `<section class="hero ${used?'compact':''}"><div class="copy"><h1>Minha rotina ${heart}</h1><p>Cuidados para rosto, corpo e cabelo.</p>
 <button class="primary" data-act="quiz">${ic('sliders',19)}<span>Personalizar<span class="wide"> rotina</span></span></button></div><img class="art" alt="Frascos de skincare entre margaridas e flores vermelhas" src="ritual.webp"></section>
 <div class="ritualBar"><span>Ritual diário</span><button class="link" data-act="reminders">${ic('bell',18)}Lembretes</button></div>
 <div id="due" role="status"></div>
 ${calendar()}${streakCard()}<div class="grid">${period(0)}${period(1)}</div>
 <section class="note between"><div><h3>Como foi seu dia?</h3><p>${log?esc(logSummary(log).slice(0,90)):'Registre como estão sua pele e seu cabelo.'}</p></div><button class="secondary" data-act="diary">${ic('book',19)}${log?'Ver registro':'Escrever no diário'}</button></section>`
}
function shelf(){
 let items=state.products.filter(p=>filter==='Todos'||p.area===filter)
 return `<div class="heading"><div><h1>${filter==='Cabelo'?'Cabelo':'Prateleira'} ${heart}</h1><p class="help">${filter!=='Cabelo'?'Seus produtos de rosto, corpo e cabelo em um só lugar.':hasHair(state.profile?.area)?'Lavagem · '+joinList(state.profile.washDays.map(i=>weekdays[i])):'Escolha seu tipo de cabelo e os dias de lavagem.'}</p>${filter==='Cabelo'?'<button class="link" data-act="quiz" data-f="hair">Personalizar rotina capilar</button>':''}</div><button data-act="new" class="primary">${ic('plus')}Adicionar produto</button></div>
 <div class="chips">${['Todos','Rosto','Corpo','Cabelo'].map(f=>`<button data-act="filter" data-f="${f}" class="chip ${f===filter?'selected':''}" aria-pressed="${filter===f}">${f}</button>`).join('')}</div>
 <div class="shelf">${items.map(p=>`<button class="card" data-act="detail" data-id="${p.id}">${pic(p.img)}<span class="rowText"><strong>${esc(displayName(p))}</strong><small>${esc(p.step)} · ${p.area}</small>${expiryTag(p)}</span></button>`).join('')}</div>${items.length?'':'<p class="empty">Nenhum produto por aqui. Adicione o primeiro à prateleira.</p>'}`
}
const feelings=['Confortável','Hidratada','Ressecada','Oleosa','Com espinhas','Sensível','Irritada','Outro']
const logSummary=l=>[l.feelBody&&l.feel?'Rosto: '+l.feel.toLowerCase():l.feel,l.feelBody&&'Corpo: '+l.feelBody.toLowerCase(),l.feelHair&&'Cabelo: '+l.feelHair.toLowerCase(),l.text].filter(Boolean).join(' · ')
function feelField(name,label,value,options=feelings){return `<label for="${name}">${label}</label><select id="${name}" name="${name}"><option value="">Selecione uma opção</option>${options.map(f=>`<option ${value===f?'selected':''}>${f}</option>`).join('')}</select>`}
function diary(){
 const area=state.profile?.area,log=state.diary[day]||{},both=(hasFace(area)&&hasBody(area))||!!log.feelBody,logs=Object.entries(state.diary).sort(([a],[b])=>b.localeCompare(a))
 return `<div class="heading"><div><h1>Meu diário ${heart}</h1><p class="help">Acompanhe as mudanças da pele e do cabelo ao longo do tempo.</p></div></div>${calendar()}
 <div class="grid"><form class="entry card" id="journal"><h2>${showDate(day)}</h2>${hasFace(area)||log.feel?feelField('feel',both?'Como está a pele do rosto?':area===1?'Pele (registro anterior)':'Como está sua pele?',log.feel):''}
 ${hasBody(area)||log.feelBody?feelField('feelBody','Pele do corpo',log.feelBody):''}
 ${hasHair(area)||log.feelHair||state.products.some(p=>p.area==='Cabelo')?feelField('feelHair','Como está seu cabelo?',log.feelHair,['Macio','Hidratado','Ressecado','Oleoso','Com frizz','Quebradiço','Outro']):''}
 <label for="text">Anotações</label><textarea id="text" name="note" maxlength="2000" rows="5" placeholder="O que você percebeu hoje?">${esc(log.text)}</textarea><div class="actions">${state.diary[day]?'<button type="button" class="link" data-act="delLog">Excluir registro</button>':''}<button class="primary">Salvar registro</button></div></form>
 <section class="card entry"><h2>Histórico de registros</h2>${logs.map(([d,l])=>`<div class="row"><button class="rowLink" data-act="day" data-d="${d}"><span class="rowText"><strong>${showDate(d,{day:'numeric',month:'long',year:'numeric'})}</strong><small>${esc(logSummary(l).slice(0,90))}</small></span>${ic('right',17)}</button></div>`).join('')||'<p class="help">Seu primeiro registro aparecerá aqui.</p>'}</section></div>`
}
function pop(title,content,over=''){
 modal.innerHTML=`<button class="circle close" data-act="close" aria-label="Fechar">${ic('close')}</button>${over?`<div class="eyebrow">${over}</div>`:''}<h2 id="modalTitle">${title}</h2>${content}`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 modal.querySelector('.close').focus({preventScroll:true})
}
function finish(msg){if(isDone(today()))record(today());modal.close();save(msg);draw()}
function go(next){modal.close();page=next;filter='Todos';draw();window.scrollTo(0,0)}
const stepTypes=['Limpeza facial','Sérum','Hidratação','Proteção solar','Limpeza corporal','Hidratação corporal','Proteção corporal','Outro cuidado','Tônico','Área dos olhos','Máscara','Shampoo','Condicionador','Máscara capilar','Finalizador','Óleo capilar','Tratamento capilar']
// Os três primeiros índices pertencem aos perfis originais.
const areas=['Rosto','Corpo','Rosto e corpo','Cabelo','Rosto e cabelo','Corpo e cabelo','Rosto, corpo e cabelo']
const hasFace=a=>[undefined,0,2,4,6].includes(a)
const hasBody=a=>[1,2,5,6].includes(a)
const hasHair=a=>a>=3
const hairTypes=['Liso','Ondulado','Cacheado','Crespo','Não sei dizer']
const hairSteps=[...stepTypes.slice(11),'Outro cuidado']
const goals=['Rotina essencial','Hidratação extra','Cuidado suave']
const descriptions=['Poucas etapas para o dia a dia.','Inclui um sérum facial ou uma loção corporal.','Prioriza produtos suaves e sem fragrância.']
function tailor(){
 const {area,skin,bodySkin,goal}=q,am=[],pm=[]
 const face=hasFace(area),body=hasBody(area),extra=goal===1
 const add=(when,id,step,name,img,forBody=false)=>{const p=product(id,stepTypes[step],name,img,forBody?'Corpo':'Rosto');if(when!==1)am.push(p);if(when!==0)pm.push(p)}
 if(face){
 const soft=q.sensitive||skin===4||goal===2,dry=skin===1,light=[2,3].includes(skin)
 add(2,'wash',0,soft?'Gel suave sem fragrância':dry?'Loção de limpeza suave':light?'Gel de limpeza leve':'Gel de limpeza suave',0)
 if(extra)add(0,'serum',1,soft?'Sérum hidratante sem fragrância':'Sérum hidratante',1)
 add(2,'cream',2,soft?'Creme sem fragrância':dry?'Creme hidratante nutritivo':light?'Gel-creme hidratante':'Creme hidratante facial',2)
 add(0,'sun',3,soft?'Protetor sem fragrância FPS 50':light?'Protetor facial leve FPS 50':'Protetor facial FPS 50',3)
 }
 if(body){
 const soft=q.bodySensitive||bodySkin===4||goal===2,dry=bodySkin===1,rough=bodySkin===2,light=bodySkin===3
 add(1,'bwash',4,soft?'Sabonete sem fragrância':dry||rough?'Sabonete cremoso suave':light?'Sabonete líquido de limpeza leve':'Sabonete corporal suave',4,true)
 add(extra||rough?2:1,'bcream',5,rough?(soft?'Creme corporal intensivo sem fragrância':'Creme corporal intensivo'):soft?'Loção sem fragrância':dry?'Creme corporal nutritivo':light?'Loção corporal leve':'Loção hidratante',8,true)
 add(0,'bsun',6,light?'Protetor corporal leve FPS 50':'Protetor FPS 50 nas áreas expostas',3,true)
 }
 if(hasHair(area)){
 const finishers=['Finalizador leve','Creme leve para ondas','Creme para cachos','Creme para pentear','Finalizador']
 am.push(product('finish','Finalizador',finishers[q.hair],8,'Cabelo'))
 const wash=product('shampoo','Shampoo',goal===2?'Shampoo suave':'Shampoo',0,'Cabelo')
 const condition=product('condition','Condicionador',extra?'Condicionador hidratante':'Condicionador',4,'Cabelo')
 wash.days=condition.days=q.washDays
 pm.push(wash,condition)
 }
 return [am,pm]
}
const quizSteps=()=>['area',...(hasFace(q.area)?['skin']:[]),...(hasBody(q.area)?['bodySkin']:[]),...(hasHair(q.area)?['hair']:[]),'goal','result']
function quiz(){
 const steps=quizSteps(),field=steps[stage],last=field==='result',chips=!!skinParts[field],values={area:areas,skin:skins,hair:hairTypes,bodySkin:bodySkins,goal:goals}[field]
 const doubt='Em dúvida? Toque em “Não sei dizer” para responder a quatro perguntas.'
 const help={area:'Escolha uma área ou combine seus cuidados.',hair:'Escolha a curvatura predominante dos seus fios.',skin:(q.area===2?'Rosto e corpo podem ter tipos de pele diferentes. Comece pelo rosto. ':'')+doubt,bodySkin:'Pense em como ela fica na maior parte do tempo. Pernas e cotovelos tendem a ressecar mais; costas e peito, a ter mais oleosidade. '+doubt,goal:'Você pode ajustar cada etapa depois.'}[field]
 let html=''
 if(!last){
 html=`<p class="help">${help}</p><div class="${chips?'chips':'options'}">${values.map((v,i)=>`<button data-act="answer" data-field="${field}" data-n="${i}" class="${chips?'chip':'option'} ${q[field]===i?'selected':''}" aria-pressed="${q[field]===i}">${field==='area'?pic([1,8,2,0,4,5,3][i]):''}<span>${v}${field==='goal'?`<small>${hasHair(q.area)?['Cuidados básicos para o dia a dia.','Inclui condicionador hidratante.','Inclui shampoo suave.'][i]:descriptions[i]}</small>`:''}</span>${!chips&&q[field]===i?ic('check'):''}</button>`).join('')}</div>`
 if(field==='hair')html+=`<fieldset><legend>Em quais dias você lava o cabelo?</legend><div class="chips">${weekdays.map((w,i)=>`<button class="chip ${q.washDays.includes(i)?'selected':''}" data-act="washDay" data-n="${i}" aria-pressed="${q.washDays.includes(i)}">${w}</button>`).join('')}</div></fieldset>`
 }else{
 html=`${profileList(q)}${tailor().map((list,i)=>`<div class="title" style="margin:18px 0 6px">${celestial[i]}<h3>${names[i]}</h3></div><ul class="planList">${list.map(p=>`<li>${pic(p.img)}<span>${p.name}<small>${p.step}</small></span></li>`).join('')}</ul>`).join('')}
 <p class="help">${hasHair(q.area)?'Lavagem à noite nos dias escolhidos. Você pode alterar os horários depois. ':''}Ao aplicar, a nova lista substitui as etapas da semana. Seus produtos e registros continuam salvos. As sugestões são gerais e não substituem orientações dermatológicas.</p>`
 }
 pop(last?'Sua rotina sugerida':field==='area'?'De que área você quer cuidar?':field==='goal'?'Qual é a sua prioridade?':field==='hair'?'Como é seu cabelo?':hasFace(q.area)||field==='skin'?skinParts[field].title:'Como é a pele do seu corpo?',html+`<div class="actions"><button class="secondary" data-act="${stage?'back':'close'}">${stage?'Voltar':'Cancelar'}</button><button class="primary" data-act="${last?'apply':'next'}">${last?'Usar esta rotina':field==='goal'?'Ver sugestão':'Continuar'}</button></div>`,'Personalizar rotina · '+(stage+1)+' de '+steps.length)
}
function applyPlan(){
 state.profile=q
 state.plan=tailor().map(list=>list.map(p=>{
 let matched=state.products.find(a=>a.name===p.name&&a.step===p.step&&a.area===p.area)
 if(matched){if(p.days)matched.days=p.days;return matched.id}
 p.id=crypto.randomUUID()
 state.products.push(p);return p.id
 }))
 finish('Sua rotina foi atualizada.');go('home')
}
function detail(id,i){
 const p=find(id)
 const guide=['Use as pontas dos dedos para espalhar o produto suavemente. Enxágue e seque sem esfregar.','Confira no rótulo quando e como usar o sérum.','Espalhe o hidratante com suavidade, seguindo o rótulo.','Aplique nas áreas expostas antes de sair. Confira as instruções de reaplicação no rótulo.','Durante o banho, use o produto conforme indicado na embalagem.','Aplique a loção após o banho, conforme o rótulo.','Cubra as áreas expostas e siga as orientações de reaplicação do rótulo.','Confira as instruções do fabricante para este produto.']
 const inPlan=state.plan.map((list,j)=>list.includes(id)?names[j]:'').filter(Boolean)
 pop(esc(displayName(p)),`${pic(p.img,'solo')}<p>${(p.brand||stepTypes.indexOf(p.step)>7)?'Confira as instruções de uso e a frequência no rótulo. A embalagem ilustrada é apenas uma referência.':guide[stepTypes.indexOf(p.step)]}</p><p class="help">${inPlan.length?'Na rotina · '+inPlan.join(' e ')+' · '+daysLabel(p):'Somente na prateleira'}${p.opened?'<br>Aberto em '+shortDate(p.opened)+(expiry(p)?' · Use até '+shortDate(expiry(p)):''):''}</p>${expiryTag(p)}
 <div class="actions"><button class="primary" data-act="edit" data-id="${id}">${ic('edit',17)}Editar produto e horários</button></div>${buyLink(p)}
 ${i!==undefined?`<div class="bottom"><button class="link" data-act="swap" data-i="${i}" data-id="${id}">Trocar produto</button><button class="link" data-act="remove" data-i="${i}" data-id="${id}">Remover da ${names[i].toLowerCase()}</button></div>`:`<div class="bottom"><button class="link" data-act="delete" data-id="${id}">Excluir produto</button></div>`}`,p.area+' · '+esc(p.step))
}
function addStep(i,old=''){
 const choices=state.products.filter(p=>!state.plan[i].includes(p.id))
 pop(old?'Trocar produto':'Adicionar etapa',`<button class="link" data-act="new" data-i="${i}" data-old="${old}">${ic('plus')}Cadastrar novo produto</button>
 <div class="options">${choices.map(p=>`<button class="option" data-act="choose" data-id="${p.id}" data-i="${i}" data-old="${old}">${pic(p.img)}<span>${esc(displayName(p))}<small>${p.step} · ${p.area}</small></span>${ic('plus')}</button>`).join('')||'<p class="help">Todos os produtos da prateleira já estão neste período.</p>'}</div>`,names[i]+' · Prateleira')
}
function editor(p,i,old){
 editing={id:p?.id,category:p?.step||find(old)?.step||'',img:p?.img??0,slots:state.plan.map((list,j)=>p?list.includes(p.id):j===i),old,i}
 const area=p?.area||find(old)?.area||filter
 const select=(k,list,val)=>`<select name="${k}">${list.map(s=>`<option ${val===s?'selected':''}>${s}</option>`).join('')}</select>`
 pop(p?'Editar produto':'Novo produto',`<form id="editor">${catalogStart(area)}<p id="productNote" aria-live="polite"></p><label>Marca<input name="brand" maxlength="60" placeholder="Opcional" value="${esc(p?.brand)}"></label><label>Nome do produto<input name="name" required maxlength="120"  placeholder="Ex. Gel de limpeza" value="${esc(p?.name)}"></label>
 <div class="split"><label>Área${select('area',['Rosto','Corpo','Cabelo'],area)}</label><label>Etapa${select('step',area==='Cabelo'?hairSteps:stepTypes.slice(0,11),p?.step||(area==='Corpo'?stepTypes[4]:''))}</label></div>
 <fieldset><legend>Embalagem</legend><div class="chips">${['Sabonete','Sérum','Creme rosa','Protetor','Bisnaga','Creme lilás','Loção','Óleo','Hidratante'].map((v,j)=>`<button type="button" aria-label="${v}" class="pic ${editing.img===j?'selected':''}" aria-pressed="${editing.img===j}" data-act="pic" data-n="${j}">${pic(j)}</button>`).join('')}</div></fieldset>
 <fieldset><legend>Incluir na rotina</legend><div class="chips">${names.map((v,j)=>`<button type="button" data-act="slot" data-i="${j}" class="chip ${editing.slots[j]?'selected':''}" aria-pressed="${editing.slots[j]}">${v}</button>`).join('')}</div></fieldset>
 <p class="help">Sem horários, o produto fica apenas na prateleira.</p>${careFields(p)}<div class="actions"><button type="button" data-act="close" class="secondary">Cancelar</button><button class="primary">Salvar produto</button></div></form>`)
}
function place(i,id,old){
 let list=state.plan[i]
 if(old&&list.includes(old)){list[list.indexOf(old)]=id;return}
 const rank=p=>[0,1,2,3,4,5,6,1,0.5,1.5,1.75,7,9,8,10,11,12][stepTypes.indexOf(find(p).step)]
 const ix=list.findIndex(x=>rank(x)>rank(id))
 list.splice(ix<0?list.length:ix,0,id)
}
document.addEventListener('change',e=>{
 if(!e.target.matches('#editor select[name=area]'))return
 const form=e.target.form,hair=e.target.value==='Cabelo'
 const steps=hair?hairSteps:stepTypes.slice(0,11)
 form.elements.step.replaceChildren(...steps.map(s=>new Option(s,s)))
 if(e.target.value==='Corpo')form.elements.step.value=stepTypes[4]
 form.querySelector('.catalogStart').hidden=hair
})
function profile(){
 let p=state.profile
 pop('Meu perfil',`<p>${p?'Cuidados com '+areas[p.area].toLowerCase()+'.':'Você está explorando uma rotina de exemplo. Personalize as etapas para o seu dia a dia.'}</p>${p?profileList(p):''}<div class="actions"><button data-act="quiz" class="primary">${ic('sliders')}Personalizar rotina</button><button class="secondary" data-act="reminders">${ic('bell')}Lembretes</button></div>${accountPanel()}<div class="bottom"><button class="link" data-act="shareLink">Compartilhar o app</button><button class="link" data-act="reset">Restaurar exemplo</button></div>`)
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-act]')
 if(!btn)return
 const {act,id,d,f,n,old,field}=btn.dataset,i=btn.dataset.i===undefined?undefined:+btn.dataset.i
 switch(act){
 case 'home':case 'shelf':case 'diary':go(act);break
 case 'hair':modal.close();page='shelf';filter='Cabelo';draw();window.scrollTo(0,0);break
 case 'reminders':showReminders();break
 case 'profile':profile();break
 case 'close':modal.close();break
 case 'date':pop('Escolher data',`<form id="date"><input type="date" required min="1000-01-01" max="9998-12-31" name="date" value="${day}" aria-label="Data"><div class="actions"><button class="primary">Ver dia</button></div></form>`);break
 case 'week':case 'day':case 'today':day=act==='week'?shift(day,+n):d||today();draw();break
 case 'tick':{
 const list=state.checks[day]??={},k=i+'-'+id,before=streak()
 if(list[k])delete list[k];else list[k]=true
 record(day);save();const card=btn.closest('.card');card.outerHTML=period(i);$('.week').outerHTML=calendar();$('.streak').outerHTML=streakCard()
 if(!e.detail)document.querySelector(`.tick[data-i="${i}"][data-id="${id}"]`).focus({preventScroll:true})
 const reached=milestones.findLast(m=>m>before&&m<=streak())
 if(reached)showGoals(reached)
 else if(count(i)===planOn(i,day).length)toast('Rotina da '+names[i].toLowerCase()+' completa!')
 break}
 case 'filter':filter=f;draw();break
 case 'quiz':q={area:0,washDays:[0,3],hair:4,skin:null,bodySkin:null,goal:0,...state.profile}
 if(f==='hair'&&!hasHair(q.area))q.area=state.profile?[4,5,6][q.area]:3
 stage=f==='hair'?quizSteps().indexOf('hair'):0;quiz();break
 case 'washDay':{
 const days=new Set(q.washDays)
 if(days.has(+n)){if(days.size===1){toast('Escolha pelo menos um dia.');break}days.delete(+n)}else days.add(+n)
 q.washDays=[...days].sort()
 btn.setAttribute('aria-pressed',days.has(+n));btn.classList.toggle('selected',days.has(+n));break
 }
 case 'answer':
 if(skinParts[field]){if(+n===5){startSkin(field);break}q[skinParts[field].sensitive]=false}
 q[field]=+n;quiz();break
 case 'skinChoice':answers[stepQuiz]=+n;stepQuiz++;skinQuiz();break
 case 'prevSkin':if(stepQuiz===0)quiz();else{stepQuiz--;skinQuiz()}break
 case 'returnSkin':quiz();break
 case 'reviewSkin':stepQuiz=0;skinQuiz();break
 case 'acceptSkin':{const r=skinResult(answers);q[part]=r.skin;q[skinParts[part].sensitive]=r.sensitive;stage++;quiz();break}
 case 'skipSkin':q[part]=5;q[skinParts[part].sensitive]=false;stage++;quiz();break
 case 'next':{const f=quizSteps()[stage];if(skinParts[f]&&(q[f]==null||q[f]===5))startSkin(f);else{stage++;quiz()}break}
 case 'back':stage--;quiz();break
 case 'apply':applyPlan();break
 case 'detail':detail(id,i);break
 case 'add':addStep(i);break
 case 'swap':addStep(i,id);break
 case 'choose':place(i,id,old);finish(old?'Produto trocado.':'Etapa adicionada.');break
 case 'remove':state.plan[i]=state.plan[i].filter(x=>x!==id);finish('Etapa removida. Produto mantido na prateleira.');break
 case 'edit':editor(find(id));break
 case 'new':editor(null,i,old);break
 case 'pic':editing.img=+n;modal.querySelectorAll('.pic').forEach(b=>{b.classList.toggle('selected',b===btn);b.setAttribute('aria-pressed',b===btn)});break
 case 'slot':editing.slots[i]=!editing.slots[i];btn.classList.toggle('selected');btn.setAttribute('aria-pressed',editing.slots[i]);break
 case 'delete':case 'reset':case 'delLog':{
 const [title,text]=act==='delete'?['Excluir produto?',esc(displayName(find(id)))+' vai sair da prateleira e da rotina.']:act==='reset'?['Restaurar exemplo?','Todos os seus produtos, preferências, marcações e registros '+(account.user?'serão apagados da sua conta e de todos os seus aparelhos.':'deste navegador serão apagados.')]:['Excluir registro?','A anotação de '+showDate(day)+' será apagada.']
 pop(title,`<p>${text}</p><div class="actions"><button class="secondary" data-act="close">Cancelar</button><button class="primary" data-act="confirm" data-f="${act}" data-id="${id||''}">Confirmar</button></div>`);break}
 case 'confirm':
 if(f==='reset'){localStorage.removeItem(db+'.times');state=seed();day=today();go('home')}
 if(f==='delete'){state.products=state.products.filter(p=>p.id!==id);state.plan=state.plan.map(l=>l.filter(x=>x!==id))}
 if(f==='delLog')delete state.diary[day]
 finish('Alterações salvas.');break
 case 'about':pop('Sobre o Pele em Dia','<p>Um diário de skincare para organizar produtos e acompanhar seus cuidados. A rotina inicial é um exemplo. O catálogo reúne uma seleção de produtos, sem atualização automática pelas marcas. A inclusão de um produto não é uma recomendação de uso. As sugestões seguem as escolhas do questionário e não fazem diagnóstico ou avaliação de fórmulas.</p><p>Para tratamentos, siga a orientação do seu dermatologista. <a href="https://www.aad.org/public/everyday-care/skin-care-basics/care/skin-care-budget" target="_blank" rel="noopener">Guia básico da Academia Americana de Dermatologia</a>.</p><p>'+(account.user?'Seu perfil, as marcações e as anotações ficam neste navegador e na sua conta.':'Seu perfil, as marcações e as anotações ficam só neste navegador.')+' Quem usar este navegador poderá ver os dados. Para apagá-los, abra Meu perfil.'+(account.api?' <a href="privacidade">Política de privacidade</a>.':'')+'</p>');break
 }
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 const form=e.target, data=Object.fromEntries(new FormData(form))
 if(form.id==='times'){
 const times=names.map((_,i)=>data['on'+i]?data['time'+i]:'')
 if(e.submitter?.value==='calendar'){
 if(!times.some(Boolean)){form.querySelector('output').textContent='Ative pelo menos um horário.';return}
 exportTimes(times)
 }
 try{localStorage.setItem(db+'.times',JSON.stringify(times))}catch{form.querySelector('output').textContent='Não foi possível salvar neste navegador.';return}
 modal.close();draw();toast(times.some(Boolean)?'Horários salvos neste navegador.':'Lembretes desativados neste navegador.')
 }
 if(form.id==='date'){day=data.date;modal.close();draw()}
 if(form.id==='journal'){
 if(!data.feel&&!data.feelBody&&!data.feelHair&&!data.note.trim()){toast('Escolha uma opção ou escreva uma anotação.');return}
 state.diary[day]={feel:data.feel||'',...(data.feelHair&&{feelHair:data.feelHair}),...(data.feelBody&&{feelBody:data.feelBody}),text:data.note.trim()};finish('Registro salvo no diário.')
 }
 if(form.id==='editor'){
 if(!data.name.trim()){form.elements.name.value='';form.reportValidity();return}
 const care=readCare(form,data)
 if(!care){toast('Escolha ao menos um dia de uso.');$('#dayPick button').focus();return}
 const p={...product(editing.id||crypto.randomUUID(),data.step,data.name.trim(),editing.img,data.area),...care}
 p.brand=data.brand.trim()
 if(editing.id)state.products[state.products.findIndex(x=>x.id===p.id)]=p;else state.products.push(p)
 if(editing.id&&editing.category!==data.step)state.plan=state.plan.map(list=>list.filter(id=>id!==p.id))
 editing.slots.forEach((yes,i)=>{
 if(yes&&!state.plan[i].includes(p.id))place(i,p.id,i===editing.i?editing.old:'')
 if(!yes)state.plan[i]=state.plan[i].filter(x=>x!==p.id)
 })
 filter='Todos';finish('Produto salvo na prateleira.')
 }
})
modal.addEventListener('click',e=>{if(e.target!==modal)return;const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()})
// Preferências locais, separadas dos dados sincronizados.
function readTimes(){
 try{
 const t=JSON.parse(localStorage.getItem(db+'.times'))
 if(Array.isArray(t)&&t.length===2)return t.map(x=>typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x)?x:'')
 }catch{}
 return ['','']
}
function showReminders(){
 const times=readTimes()
 pop('Lembretes',`<form id="times">
 <p>Escolha quando receber um aviso aqui na rotina. Os horários ficam neste navegador.</p>
 ${names.map((name,i)=>`<div class="clockRow"><label><input type="checkbox" name="on${i}" ${times[i]?'checked':''}>${name}</label><input type="time" aria-label="Horário da ${name.toLowerCase()}" name="time${i}" required value="${times[i]||['08:00','20:00'][i]}"></div>`).join('')}
 <p class="help">Para receber alertas com o site fechado, importe o arquivo na sua agenda. Altere ou exclua os eventos importados na própria agenda.</p>
 <output role="status"></output>
 <div class="actions"><button class="secondary" value="calendar">Salvar e baixar .ics</button><button class="primary">Salvar horários</button></div></form>`)
}
function updateReminder(){
 const box=$('#due')
 if(page!=='home'||!box)return
 const now=new Date().toTimeString().slice(0,5)
 const pending=readTimes().flatMap((t,i)=>t&&now>=t&&planOn(i,today()).some(id=>!state.checks[today()]?.[i+'-'+id])?[names[i]+' · '+t]:[])
 box.innerHTML=pending.length?`<button class="link" data-act="today">Cuidados pendentes hoje · ${pending.join(' / ')}</button>`:''
}
window.addEventListener('focus',updateReminder)
window.setInterval?.(updateReminder,30000)
function exportTimes(times){
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Pele em Dia//Rotina//PT']
 const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 times.forEach((t,i)=>{
 if(!t)return
 const start=t>new Date().toTimeString().slice(0,5)?today():shift(today(),1)
 const title='Pele em Dia - '+names[i]
 lines.push('BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@pele.lombada.app','DTSTAMP:'+stamp,
 'DTSTART:'+start.replaceAll('-','')+'T'+t.replace(':','')+'00','DURATION:PT10M','RRULE:FREQ=DAILY',
 'SUMMARY:'+title,'BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY','DESCRIPTION:'+title,'END:VALARM','END:VEVENT')
 })
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([[...lines,'END:VCALENDAR',''].join('\r\n')],{type:'text/calendar;charset=utf-8'}))
 a.download='pele-em-dia.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
draw()

const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const names=['Manhã','Noite'], weekdays=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom']
const key=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const today=()=>key(new Date()), dateObj=d=>new Date(d+'T12:00:00'), shift=(d,n)=>{let dt=dateObj(d);dt.setDate(dt.getDate()+n);return key(dt)}
const weekDay=d=>(dateObj(d).getDay()+6)%7
const showDate=(d,fmt={weekday:'long',day:'numeric',month:'long'})=>{let s=dateObj(d).toLocaleDateString('pt-BR',fmt);return s[0].toUpperCase()+s.slice(1)}
const db='peleemdia.diario.v1'
const product=(id,step,name,img,area='Rosto')=>({id,step,name,img,area})
const seed=()=>({profile:null,checks:{},done:{},diary:{},products:[
 product('wash','Limpeza facial','Gel de limpeza suave',0),product('serum','Sérum','Sérum hidratante',1),product('cream','Hidratação','Creme hidratante facial',2),product('sun','Proteção solar','Protetor solar FPS 50',3),product('clean','Limpeza facial','Espuma de limpeza suave',4),product('sleep','Hidratação','Creme noturno',5)],
 plan:[['wash','serum','cream','sun'],['clean','serum','sleep']]})
let state=seed(),page='home',day=today(),filter='Todos',q,stage=0,editing,timeout
// No celular aparece um período por vez, conforme a hora.
let shown=new Date().getHours()<15?0:1
try{state=JSON.parse(localStorage.getItem(db))||state}catch{}
const find=id=>state.products.find(p=>p.id===id)
const places=['Rosto','Corpo','Cabelo']
const stepTypes=['Limpeza facial','Sérum','Hidratação','Proteção solar','Limpeza corporal','Hidratação corporal','Proteção corporal','Outro cuidado','Tônico','Área dos olhos','Máscara','Shampoo','Condicionador','Máscara capilar','Finalizador','Óleo capilar','Tratamento capilar']
const stepsOf={Rosto:[0,8,1,9,2,3,10,7],Corpo:[4,5,6,7],Cabelo:[11,13,12,14,15,16,7]}
// O índice é a soma das áreas (rosto 1, corpo 2, cabelo 4) menos 1. Os três primeiros já existiam nos perfis originais.
const areas=['Rosto','Corpo','Rosto e corpo','Cabelo','Rosto e cabelo','Corpo e cabelo','Rosto, corpo e cabelo']
const hasPlace=(a,n)=>a!=null&&!!(a+1&1<<n)
const hasFace=a=>a==null||hasPlace(a,0),hasBody=a=>hasPlace(a,1),hasHair=a=>hasPlace(a,2)
// Dados gravados por versões anteriores do app.
if(!state.done){state.done={};Object.keys(state.checks).forEach(record)}
state.profile=upgradeProfile(state.profile)
const checked=(i,id,d=day)=>!!state.checks[d]?.[i+'-'+id]
const count=(i,d=day)=>planOn(i,d).filter(id=>checked(i,id,d)).length
function toast(msg){const t=$('#toast');t.textContent=msg;t.className='show';clearTimeout(timeout);timeout=setTimeout(()=>t.className='',2900)}
function save(msg){try{localStorage.setItem(db,JSON.stringify(state));queueSync();if(msg)toast(msg)}catch{toast('O navegador não conseguiu salvar as alterações neste dispositivo.')}}
function draw(){
 $('nav').innerHTML=[['home','routine','Rotina'],['care','care','Cuidados'],['shelf','shelf','Prateleira'],['diary','book','Diário']].map(([k,icon,label])=>`<button data-act="${k}" ${page===k?'class="active" aria-current="page"':''}>${ic(icon,22)}<span>${label}</span></button>`).join('')
 $('.bell').innerHTML=ic('bell',22)
 $('.profile').innerHTML=ic('user',22)
 main.innerHTML=page==='home'?home():page==='shelf'?shelf():page==='care'?carePage():diary()
 updateReminder()
}
const mast=(title,sub='',action='',below='')=>`<section class="mast"><div class="wrap"><div class="mastTop"><div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>${action}</div>${below}</div></section>`
function calendar(){
 const start=monday(day)
 return `<section class="week" aria-label="Semana"><button class="circle" aria-label="Semana anterior" data-act="week" data-n="-7">${ic('left')}</button>
 <div class="days">${weekdays.map((w,i)=>{
 const d=shift(start,i),total=planOn(0,d).length+planOn(1,d).length,n=count(0,d)+count(1,d),label=`${w} ${dateObj(d).getDate()}, ${dateObj(d).toLocaleDateString('pt-BR',{month:'long'})}${d===today()?', hoje':''}`
 const mark=page==='diary'?`<i class="dot ${state.diary[d]?'on':''}"></i>`:total?slice(n,total,n?'':'blank'):'<i class="dot"></i>'
 return `<button data-act="day" data-d="${d}" aria-pressed="${d===day}" aria-label="${label}${page==='diary'?state.diary[d]?', com registro':'':total?`, ${n} de ${total} cuidados`:', sem cuidados'}" class="${d===day?'chosen':''} ${d===today()?'now':''}">${w} ${mark} <b>${dateObj(d).getDate()}</b></button>`}).join('')}</div>
 <button class="circle" aria-label="Próxima semana" data-act="week" data-n="7">${ic('right')}</button></section>`
}
const dayTitle=()=>showDate(day).replace('-feira','')
const dateTools=()=>`<div class="tools">${day!==today()?'<button class="onDark" data-act="today">Hoje</button>':''}<button class="onDark" data-act="date">Outra data</button></div>`
function homeMast(){
 const total=planOn(0,day).length+planOn(1,day).length,left=total-count(0)-count(1)
 const text=!total?'Nenhum cuidado previsto.':!left?'Tudo feito.':left===total?`${total} ${total===1?'cuidado':'cuidados'} ${day===today()?'para hoje':'no dia'}.`:`${left===1?'Falta 1 cuidado':'Faltam '+left+' cuidados'} de ${total}.`
 return mast(dayTitle(),text,dateTools(),calendar()+streakBar())
}
const label=(i,tag,attrs='',h='span')=>`<${tag} class="label ${i?'pm':'am'}" ${attrs}>${celestial[i]}<${h}>${names[i]}</${h}><small>${count(i)} de ${planOn(i,day).length}</small></${tag}>`
const tabs=()=>`<div class="tabs">${[0,1].map(i=>label(i,'button',`data-act="slotTab" data-i="${i}" aria-pressed="${shown===i}"`)).join('')}</div>`
function period(i){
 // As etapas aparecem por área, sem mudar a ordem escolhida dentro de cada uma.
 const list=planOn(i,day).map(find),others=state.plan[i].length-list.length,groups=places.map(a=>list.filter(p=>p.area===a)).filter(g=>g.length)
 let n=0
 return `<section class="period ${shown===i?'current':''}" data-period="${i}">${label(i,'div','','h2')}
 ${groups.map(g=>`${groups.length>1?`<h3 class="place ${areaClass[g[0].area]}">${g[0].area}</h3>`:''}<ol class="rows" start="${n+1}">${g.map(p=>{const ok=checked(i,p.id);n++
 return `<li class="row ${ok?'checked':''}"><span class="num" aria-hidden="true">${n}</span><button class="rowLink" data-act="detail" data-id="${p.id}" data-i="${i}">${picOf(p)}<span class="rowText"><strong>${esc(p.step)}</strong><small>${esc(displayName(p))}</small>${expiryTag(p)}</span></button><button class="tick" data-act="tick" data-id="${p.id}" data-i="${i}" role="checkbox" aria-checked="${ok}" aria-label="${names[i]}, ${esc(p.step)}, ${esc(displayName(p))}"><span>${ic('check',20)}</span></button></li>`}).join('')}</ol>`).join('')||'<p class="empty">Nenhuma etapa neste período.</p>'}
 <div class="rowEnd"><button class="link" data-act="add" data-i="${i}">${ic('plus',18)}Adicionar etapa</button>${others?`<span>${others===1?'Mais 1 em outros dias':'Mais '+others+' em outros dias'}</span>`:''}</div></section>`
}
function home(){
 const log=state.diary[day]
 if(!planOn(shown,day).length&&planOn(1-shown,day).length)shown=1-shown
 return homeMast()+`<div class="wrap body"><div id="due" role="status"></div>
 ${state.profile?'':`<section class="label cranberry big"><h2>Monte a sua rotina</h2><p>Os cuidados abaixo são um exemplo. Responda a algumas perguntas sobre rosto, corpo e cabelo para ter a sua.</p><button class="primary" data-act="quiz">Montar minha rotina</button></section>`}
 ${tabs()}<div class="grid">${period(0)}${period(1)}</div>
 <div class="lines">${washLine()}<button class="lineLink" data-act="diary"><span><b>${log?'Seu registro do dia':'Como foi seu dia?'}</b><small>${log?esc(logSummary(log).slice(0,90)):'Anote como estão a pele e o cabelo.'}</small></span>${ic('right',18)}</button></div></div>`
}
const shelfGrid=items=>`<div class="shelf">${items.map(p=>`<button data-act="detail" data-id="${p.id}"><span class="plank">${picOf(p)}</span><span class="rowText">${p.brand?`<em>${esc(p.brand)}</em>`:''}<strong>${esc(p.name)}</strong><small>${esc(p.step)}</small>${expiryTag(p)}</span></button>`).join('')}</div>`
function shelf(){
 const items=state.products.filter(p=>filter==='Todos'||p.area===filter),n=state.products.length
 return mast('Prateleira',n===1?'1 produto':n+' produtos',`<button data-act="new" data-f="${filter}" class="onDark">${ic('plus',18)}Adicionar</button>`)+`<div class="wrap body">
 <div class="chips">${['Todos',...places].map(f=>`<button data-act="filter" data-f="${f}" class="chip ${f===filter?'selected':''}" aria-pressed="${filter===f}">${f}</button>`).join('')}</div>
 ${items.length?shelfGrid(items):'<p class="empty">Nenhum produto por aqui. Adicione o primeiro à prateleira.</p>'}</div>`
}
const feelings=['Confortável','Hidratada','Ressecada','Oleosa','Com espinhas','Sensível','Irritada','Outro']
const hairFeelings=['Macio','Hidratado','Ressecado','Oleoso','Com frizz','Quebradiço','Outro']
const logSummary=l=>[l.feelBody&&l.feel?'Rosto: '+l.feel.toLowerCase():l.feel,l.feelBody&&'Corpo: '+l.feelBody.toLowerCase(),l.feelHair&&'Cabelo: '+l.feelHair.toLowerCase(),l.text].filter(Boolean).join(' · ')
const feelField=(name,label,value,options=feelings)=>`<fieldset class="feel"><legend>${label}</legend><div class="chips">${options.map(f=>`<label class="chip"><input type="radio" name="${name}" value="${f}" ${value===f?'checked data-on="1"':''}>${f}</label>`).join('')}</div></fieldset>`
function diary(){
 const area=state.profile?.area,log=state.diary[day]||{},both=(hasFace(area)&&hasBody(area))||!!log.feelBody,logs=Object.entries(state.diary).sort(([a],[b])=>b.localeCompare(a))
 return mast('Diário','O que muda na pele e no cabelo ao longo do tempo.',dateTools(),calendar())+`<div class="wrap body grid"><form id="journal"><h2 class="section">${dayTitle()}</h2>
 ${hasFace(area)||log.feel?feelField('feel',both||area===4||area===6?'Pele do rosto':area===1||area===3?'Pele (registro anterior)':'Pele',log.feel):''}
 ${hasBody(area)||log.feelBody?feelField('feelBody','Pele do corpo',log.feelBody):''}
 ${hasHair(area)||log.feelHair||state.products.some(p=>p.area==='Cabelo')?feelField('feelHair','Cabelo',log.feelHair,hairFeelings):''}
 <label for="text">Anotações</label><textarea id="text" name="note" maxlength="2000" rows="4" placeholder="O que você percebeu hoje?">${esc(log.text)}</textarea><div class="actions">${state.diary[day]?'<button type="button" class="secondary" data-act="delLog">Excluir registro</button>':''}<button class="primary">Salvar registro</button></div></form>
 <section><h2 class="section">Registros anteriores</h2><div class="lines">${logs.map(([d,l])=>`<button class="lineLink" data-act="day" data-d="${d}"><span><b>${showDate(d,{day:'numeric',month:'long',year:'numeric'})}</b><small>${esc(logSummary(l).slice(0,90))}</small></span>${ic('right',18)}</button>`).join('')||'<p class="empty">Seu primeiro registro aparecerá aqui.</p>'}</div></section></div>`
}
function pop(title,content,over=''){
 modal.innerHTML=`<button class="circle close" data-act="close" aria-label="Fechar">${ic('close')}</button>${over?`<p class="over">${over}</p>`:''}<h2 id="modalTitle">${title}</h2>${content}`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 modal.querySelector('.close').focus({preventScroll:true})
}
function finish(msg){if(isDone(today()))record(today());modal.close();save(msg);draw()}
function go(next){modal.close();page=next;filter='Todos';draw();window.scrollTo(0,0)}
const goals=['Essencial','Completa']
const descriptions=a=>['Limpeza, hidratação e proteção solar.','Soma '+joinList([...(hasFace(a)?['sérum','creme para os olhos','máscara semanal']:[]),...(hasBody(a)?['hidratação do corpo também de manhã']:[])])+'.']
function tailor(){
 const {area,skin,bodySkin,goal,gentle}=q,am=[],pm=[]
 const face=hasFace(area),body=hasBody(area),extra=goal===1
 const add=(when,id,step,name,img,forBody=false)=>{const p=product(id,stepTypes[step],name,img,forBody?'Corpo':'Rosto');if(when!==1)am.push(p);if(when!==0)pm.push(p)}
 if(face){
 const soft=q.sensitive||skin===4||gentle,dry=skin===1,light=[2,3].includes(skin)
 add(2,'wash',0,soft?'Gel suave sem fragrância':dry?'Loção de limpeza suave':light?'Gel de limpeza leve':'Gel de limpeza suave',0)
 if(extra){
 add(1,'mask',10,soft?'Máscara hidratante sem fragrância':light?'Máscara de argila':'Máscara hidratante',5);pm.at(-1).days=[6]
 add(2,'serum',1,soft?'Sérum hidratante sem fragrância':'Sérum hidratante',1)
 add(1,'eyes',9,soft?'Creme para os olhos sem fragrância':'Creme para os olhos',4)
 }
 add(2,'cream',2,soft?'Creme sem fragrância':dry?'Creme hidratante nutritivo':light?'Gel-creme hidratante':'Creme hidratante facial',2)
 add(0,'sun',3,soft?'Protetor sem fragrância FPS 50':light?'Protetor facial leve FPS 50':'Protetor facial FPS 50',3)
 }
 if(body){
 const soft=q.bodySensitive||bodySkin===4||gentle,dry=bodySkin===1,rough=bodySkin===2,light=bodySkin===3
 add(1,'bwash',4,soft?'Sabonete sem fragrância':dry||rough?'Sabonete cremoso suave':light?'Sabonete líquido de limpeza leve':'Sabonete corporal suave',12,true)
 add(extra||rough?2:1,'bcream',5,rough?(soft?'Creme corporal intensivo sem fragrância':'Creme corporal intensivo'):soft?'Loção sem fragrância':dry?'Creme corporal nutritivo':light?'Loção corporal leve':'Loção hidratante',8,true)
 add(0,'bsun',6,light?'Protetor corporal leve FPS 50':'Protetor FPS 50 nas áreas expostas',3,true)
 }
 const lists=[am,pm]
 if(hasHair(area))lists[q.washAt].push(...hairPlan(q))
 // Um produto de marca que a pessoa já usa na mesma etapa continua no lugar da sugestão genérica.
 // No cabelo vale para os dois períodos, porque a lavagem pode mudar de horário.
 return lists.map((list,i)=>list.map(p=>{
 const own=(p.area==='Cabelo'?state.plan.flat():state.plan[i]).map(find).find(a=>a?.brand&&a.step===p.step&&a.area===p.area&&a.turn===p.turn)
 if(!own)return p
 const {days,...rest}=own
 return p.area==='Cabelo'?{...rest,...(p.days&&{days:p.days})}:own
 }))
}
const hairFields=['hair','scalp','strands','wash']
// `scope` limita as perguntas a uma área, quando a pessoa ajusta só ela.
let scope=''
const quizSteps=()=>scope==='hair'?[...hairFields,'result']:scope?[scope,'goal','result']:['area',...(hasFace(q.area)?['skin']:[]),...(hasBody(q.area)?['bodySkin']:[]),...(hasHair(q.area)?hairFields:[]),...(q.area===3?[]:['goal']),'result']
function quiz(){
 const steps=quizSteps(),field=steps[stage],last=field==='result',skinStep=skinParts[field],next=steps[stage+1]==='result'
 const doubt='Em dúvida? Escolha “Não sei dizer” para responder a quatro perguntas.'
 const pick=(on,cls)=>`class="${cls} ${on?'selected':''}" aria-pressed="${on}"`
 let title,html
 if(field==='area'){
 title='Do que você quer cuidar?'
 html=`<p class="help">Marque uma ou mais áreas.</p><div class="options">${places.map((v,i)=>`<button data-act="place" data-n="${i}" ${pick(hasPlace(q.area,i),'option')}>${pic([2,8,9][i],v)}<span>${v}<small>${['Limpeza, hidratação e proteção solar.','Banho, hidratação e áreas expostas.','Lavagem e cronograma capilar.'][i]}</small></span><i class="box">${ic('check',16)}</i></button>`).join('')}</div>`
 }else if(skinStep){
 title=field==='bodySkin'&&(scope||!hasFace(q.area))?'Como é a pele do seu corpo?':skinStep.title
 const help=field==='skin'?(hasBody(q.area)&&!scope?'Rosto e corpo podem ter tipos de pele diferentes. Comece pelo rosto. ':''):'Pense em como ela fica na maior parte do tempo. Pernas e cotovelos tendem a ressecar mais; costas e peito, a ter mais oleosidade. '
 html=`<p class="help">${help+doubt}</p><div class="options tight">${skinStep.list.map((v,i)=>`<button data-act="answer" data-field="${field}" data-n="${i}" ${pick(q[field]===i,'option')}><span>${v}</span></button>`).join('')}</div>`
 }else if(hairQuiz[field]){
 title=hairQuiz[field].title
 html=`<p class="help">${hairQuiz[field].help}</p>${hairQuestion(field)}`
 }else if(field==='goal'){
 title='Como você quer a rotina de pele?'
 html=`<p class="help">Mais etapas não significam pele melhor. Escolha o que você consegue manter.</p><div class="options">${goals.map((v,i)=>`<button data-act="answer" data-field="goal" data-n="${i}" ${pick(q.goal===i,'option')}><span>${v}<small>${descriptions(q.area)[i]}</small></span></button>`).join('')}</div><button data-act="gentle" ${pick(!!q.gentle,'option apart')}><i class="box">${ic('check',16)}</i><span>Prefiro produtos sem fragrância</span></button>`
 }else{
 title='Sua rotina sugerida'
 const when=p=>p.turn?'Nos dias de '+treatments[p.turn].name.toLowerCase():p.days?daysLabel(p):''
 html=`${profileList(q)}${tailor().map((list,i)=>list.length?`<h3 class="planTitle">${celestial[i]}${names[i]}</h3><ul class="planList">${list.map(p=>`<li>${picOf(p)}<span>${esc(displayName(p))}<small>${[p.step,when(p)].filter(Boolean).join(' · ')}</small></span></li>`).join('')}</ul>`:'').join('')}
 <p class="help">Esta lista substitui as etapas da semana. Seus produtos e registros continuam salvos. As sugestões são gerais e não substituem orientações dermatológicas.</p>`
 }
 pop(title,`<div class="quizTrack" aria-hidden="true">${steps.map((_,j)=>`<i class="${j<=stage?'filled':''}"></i>`).join('')}</div>${html}<div class="actions"><button class="secondary" data-act="${stage?'back':'close'}">${stage?'Voltar':'Cancelar'}</button><button class="primary" data-act="${last?'apply':'next'}">${last?'Usar esta rotina':next?'Ver sugestão':'Continuar'}</button></div>`,`Passo ${stage+1} de ${steps.length}`)
}
function applyPlan(){
 // Calculado antes de trocar o perfil, porque compara com a rotina atual.
 const lists=tailor(),first=!state.profile
 if(hasHair(q.area))q.hairStart=state.profile?.hairStart||monday(today())
 state.profile=q
 const saved={}
 state.plan=lists.map(list=>list.map(p=>{
 const matched=find(p.id)&&p.brand?find(p.id):state.products.find(a=>a.name===p.name&&a.step===p.step&&a.area===p.area&&!a.brand)
 if(matched){if(p.area==='Cabelo'){delete matched.days;delete matched.turn;Object.assign(matched,{...(p.days&&{days:p.days}),...(p.turn&&{turn:p.turn})})}return matched.id}
 const id=saved[p.id]||=crypto.randomUUID()
 if(!find(id))state.products.push({...p,id})
 return id
 }))
 shown=!state.plan[shown].length?1-shown:shown
 // Na primeira vez, os produtos do exemplo que ninguém editou saem da prateleira.
 if(first){const demo=seed().products;state.products=state.products.filter(p=>state.plan.flat().includes(p.id)||!demo.some(x=>same(x,p)))}
 const back=page==='care'?'care':'home'
 finish('Sua rotina foi atualizada.');go(back)
}
const guide=['Espalhe com as pontas dos dedos, enxágue e seque sem esfregar.','Confira no rótulo quando e como usar o sérum.','Espalhe com suavidade, seguindo o rótulo.','Aplique nas áreas expostas antes de sair. Confira a reaplicação no rótulo.','Use durante o banho, conforme a embalagem.','Aplique após o banho, conforme o rótulo.','Cubra as áreas expostas e siga a reaplicação do rótulo.','Confira as instruções do fabricante para este produto.',,,,'Aplique no couro cabeludo e massageie com as pontas dos dedos.','Aplique da orelha para baixo e enxágue bem.','Aplique depois do shampoo, deixe agir pelo tempo do rótulo e enxágue antes do condicionador.','Espalhe nos fios úmidos, do meio para as pontas.','Use poucas gotas no comprimento e nas pontas.']
function detail(id,i){
 const p=find(id),inPlan=state.plan.map((list,j)=>list.includes(id)?names[j]:'').filter(Boolean)
 const how=!p.brand&&guide[stepTypes.indexOf(p.step)]||'Confira as instruções e a frequência no rótulo.'
 pop(esc(displayName(p)),`${picOf(p,'solo')}<p>${how}</p><p class="help">${inPlan.length?'Na rotina · '+inPlan.join(' e ')+' · '+daysLabel(p):'Somente na prateleira'}${p.opened?'<br>Aberto em '+shortDate(p.opened)+(expiry(p)?' · Use até '+shortDate(expiry(p)):''):''}</p>${expiryTag(p)}
 <div class="actions"><button class="primary" data-act="edit" data-id="${id}">${ic('edit',17)}Editar produto e horários</button></div>${buyLink(p)}
 ${i!==undefined?`<div class="bottom"><button class="link" data-act="swap" data-i="${i}" data-id="${id}">Trocar produto</button><button class="link" data-act="remove" data-i="${i}" data-id="${id}">Remover da ${names[i].toLowerCase()}</button></div>`:`<div class="bottom"><button class="link" data-act="delete" data-id="${id}">Excluir produto</button></div>`}`,p.area+' · '+esc(p.step))
}
function addStep(i,old=''){
 const choices=state.products.filter(p=>!state.plan[i].includes(p.id)&&(!old||p.area===find(old).area))
 pop(old?'Trocar produto':'Adicionar etapa',`<button class="secondary wide" data-act="new" data-i="${i}" data-old="${old}">${ic('plus',18)}Cadastrar novo produto</button>
 <div class="options">${choices.map(p=>`<button class="option" data-act="choose" data-id="${p.id}" data-i="${i}" data-old="${old}">${picOf(p)}<span>${esc(displayName(p))}<small>${esc(p.step)} · ${p.area}</small></span>${ic('plus')}</button>`).join('')||'<p class="help">Não há outros produtos na prateleira para este período.</p>'}</div>`,names[i]+' · Prateleira')
}
const stepOptions=(area,val)=>stepsOf[area].map(n=>`<option ${val===stepTypes[n]?'selected':''}>${stepTypes[n]}</option>`).join('')
function editor(p,i,old,from){
 const before=find(old),area=p?.area||before?.area||(places.includes(from)?from:'Rosto'),step=p?.step||before?.step||stepTypes[stepsOf[area][0]]
 editing={id:p?.id,category:p?.step||before?.step||'',img:p?.img??before?.img??{Rosto:0,Corpo:8,Cabelo:9}[area],slots:state.plan.map((list,j)=>p?list.includes(p.id):j===i),old,i}
 pop(p?'Editar produto':'Novo produto',`<form id="editor">${catalogStart()}<p id="productNote" aria-live="polite"></p><label>Marca<input name="brand" maxlength="60" placeholder="Opcional" value="${esc(p?.brand)}"></label><label>Nome do produto<input name="name" required maxlength="120" placeholder="Ex. Gel de limpeza" value="${esc(p?.name)}"></label>
 <div class="split"><label>Área<select name="area">${places.map(a=>`<option ${a===area?'selected':''}>${a}</option>`).join('')}</select></label><label>Etapa<select name="step">${stepOptions(area,step)}</select></label></div>
 <fieldset><legend>Embalagem</legend><div class="pics">${shapes.map(([v],j)=>`<button type="button" aria-label="${v}" class="pic ${editing.img===j?'selected':''}" aria-pressed="${editing.img===j}" data-act="pic" data-n="${j}">${pic(j,area)}</button>`).join('')}</div></fieldset>
 <fieldset><legend>Incluir na rotina</legend><div class="chips">${names.map((v,j)=>`<button type="button" data-act="slot" data-i="${j}" class="chip ${editing.slots[j]?'selected':''}" aria-pressed="${editing.slots[j]}">${v}</button>`).join('')}</div><p class="help">Sem horário, o produto fica só na prateleira.</p></fieldset>
 ${careFields(p||before&&{days:before.days,turn:before.turn})}<div class="actions"><button type="button" data-act="close" class="secondary">Cancelar</button><button class="primary">Salvar produto</button></div></form>`)
 syncTurn($('#editor'))
}
function place(i,id,old){
 let list=state.plan[i]
 if(old&&list.includes(old)){list[list.indexOf(old)]=id;return}
 const rank=p=>[0,1,2,3,4,5,6,1,0.5,1.5,0.75,7,9,8,10,11,12][stepTypes.indexOf(find(p).step)]
 const ix=list.findIndex(x=>rank(x)>rank(id))
 list.splice(ix<0?list.length:ix,0,id)
}
document.addEventListener('change',e=>{
 const form=e.target.closest('#editor')
 if(!form)return
 if(e.target.name==='area'){
 form.elements.step.innerHTML=stepOptions(e.target.value)
 form.querySelectorAll('.pic .product').forEach(s=>s.classList.replace([...s.classList].find(c=>Object.values(areaClass).includes(c)),areaClass[e.target.value]))
 }
 syncTurn(form)
})
function profile(){
 let p=state.profile
 pop('Meu perfil',`${p?profileList(p):'<p>Você está vendo uma rotina de exemplo. Monte a sua em poucos passos.</p>'}<div class="actions"><button data-act="quiz" class="primary">${p?'Refazer minha rotina':'Montar minha rotina'}</button></div>${accountPanel()}<div class="bottom"><button class="link" data-act="shareLink">Compartilhar o app</button><button class="link" data-act="reset">Restaurar exemplo</button></div>`)
}
document.addEventListener('click',e=>{
 // Tocar de novo na opção marcada do diário desmarca.
 if(e.target.matches('.feel input')){
 const r=e.target,on=r.dataset.on
 r.form.querySelectorAll(`[name=${r.name}]`).forEach(x=>delete x.dataset.on)
 if(on)r.checked=false;else r.dataset.on=1
 return
 }
 const btn=e.target.closest('[data-act]')
 if(!btn)return
 const {act,id,d,f,n,old,field}=btn.dataset,i=btn.dataset.i===undefined?undefined:+btn.dataset.i
 switch(act){
 case 'home':case 'shelf':case 'diary':case 'care':go(act);break
 case 'reminders':showReminders();break
 case 'profile':profile();break
 case 'close':modal.close();break
 case 'date':pop('Escolher data',`<form id="date"><input type="date" required min="1000-01-01" max="9998-12-31" name="date" value="${day}" aria-label="Data"><div class="actions"><button class="primary">Ver dia</button></div></form>`);break
 case 'week':case 'day':case 'today':{
 day=act==='week'?shift(day,+n):d||today();draw()
 // O botão tocado foi redesenhado: o foco volta para o equivalente.
 if(!e.detail)document.querySelector(act==='week'?`[data-act=week][data-n="${n}"]`:`.days [data-d="${day}"]`)?.focus({preventScroll:true})
 break}
 case 'slotTab':shown=i;document.querySelectorAll('.period').forEach(s=>s.classList.toggle('current',+s.dataset.period===i));document.querySelectorAll('.tabs button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));break
 case 'tick':{
 const list=state.checks[day]??={},k=i+'-'+id,before=streak()
 if(list[k])delete list[k];else list[k]=true
 record(day);save()
 $('.mast').outerHTML=homeMast();$('.tabs').outerHTML=tabs();$(`[data-period="${i}"]`).outerHTML=period(i);updateReminder()
 if(!e.detail)document.querySelector(`.tick[data-i="${i}"][data-id="${id}"]`).focus({preventScroll:true})
 const reached=milestones.findLast(m=>m>before&&m<=streak())
 if(reached)showGoals(reached)
 else if(count(i)===planOn(i,day).length)toast('Rotina da '+names[i].toLowerCase()+' completa.')
 break}
 case 'filter':filter=f;draw();break
 case 'quiz':
 q={area:0,...hairDefaults,skin:null,bodySkin:null,goal:0,...state.profile}
 scope=f||''
 if(scope)q.area=((state.profile?q.area+1:0)|{skin:1,bodySkin:2,hair:4}[scope])-1
 stage=0;quiz();break
 case 'gentle':if(q.gentle)delete q.gentle;else q.gentle=true;quiz();break
 case 'place':{
 const mask=q.area+1^1<<+n
 if(!mask){toast('Escolha pelo menos uma área.');break}
 q.area=mask-1;quiz();break}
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
 case 'new':editor(null,i,old,f);break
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
 case 'about':pop('Sobre o Pele em Dia','<p>Um diário para organizar produtos e acompanhar os cuidados com rosto, corpo e cabelo. A rotina inicial é um exemplo. O catálogo reúne uma seleção de produtos, sem atualização automática pelas marcas. A inclusão de um produto não é uma recomendação de uso. As sugestões seguem as escolhas do questionário e não fazem diagnóstico nem avaliam fórmulas.</p><p>Para tratamentos, siga a orientação do seu dermatologista. <a href="https://www.aad.org/public/everyday-care/skin-care-basics/care/skin-care-budget" target="_blank" rel="noopener">Guia básico da Academia Americana de Dermatologia (em inglês)</a>.</p><p>'+(account.user?'Seu perfil, as marcações e as anotações ficam neste navegador e na sua conta.':'Seu perfil, as marcações e as anotações ficam só neste navegador.')+' Quem usar este navegador poderá ver os dados. Para apagá-los, abra Meu perfil.'+(account.api?' <a href="privacidade">Política de privacidade</a>.':'')+'</p>');break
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

// Dados do diário e telas. O formato gravado é o mesmo desde a primeira versão.
const db='peleemdia.diario.v1'
const product=(id,n,name,img)=>({id,step:stepTypes[n],name,img,area:'Rosto'})
const seed=()=>({profile:null,checks:{},done:{},diary:{},products:[product('wash',0,'Gel de limpeza suave',0),product('cream',2,'Creme hidratante facial',2),product('sun',3,'Protetor facial FPS 50',3)],plan:[['wash','cream','sun'],['wash','cream']]})
// Exemplo com que o app abria antes. Serve de base ao juntar um aparelho que ainda o tem.
const oldSeed=()=>({...seed(),products:[product('wash',0,'Gel de limpeza suave',0),product('serum',1,'Sérum hidratante',1),product('cream',2,'Creme hidratante facial',2),product('sun',3,'Protetor solar FPS 50',3),product('clean',0,'Espuma de limpeza suave',4),product('sleep',2,'Creme noturno',5)],plan:[['wash','serum','cream','sun'],['clean','serum','sleep']]})
const startOf=s=>s.products.some(p=>['serum','clean','sleep'].includes(p.id))?oldSeed():seed()
let state=seed(),page=history.state?.page||'home',day=today(),shown=turnNow(),fresh='',timeout,noteTimer
try{state=JSON.parse(localStorage.getItem(db))||state}catch{}
const find=id=>state.products.find(p=>p.id===id)
const checked=(i,id,d=day)=>!!state.checks[d]?.[i+'-'+id]
const count=(i,d=day)=>planOn(i,d).filter(id=>checked(i,id,d)).length
// Dados gravados por versões anteriores do app.
if(!state.done){state.done={};Object.keys(state.checks).forEach(record)}
state.profile=upgradeProfile(state.profile)

function toast(msg,undo){
 const t=$('#toast');t.innerHTML=esc(msg)+(undo?'<button>Desfazer</button>':'');t.className='show'
 if(undo)t.lastChild.onclick=()=>{t.className='';undo()}
 clearTimeout(timeout);timeout=setTimeout(()=>t.className='',undo?7000:3200)
}
function save(msg){try{localStorage.setItem(db,JSON.stringify(state));queueSync();if(msg)toast(msg)}catch{toast('O navegador não conseguiu salvar neste aparelho.')}}
function pop(title,html,over=''){
 modal.innerHTML=`<button class="shut" data-act="close" aria-label="Fechar">${ic('close',22)}</button>${over?`<p class="over">${over}</p>`:''}<h2 id="modalTitle" tabindex="-1">${title}</h2>${html}`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0;$('#modalTitle').focus({preventScroll:true})
}
const chip=(text,act,on,data={},icon='')=>`<button class="chip" data-act="${act}" ${Object.entries(data).map(([k,v])=>`data-${k}="${v}"`).join(' ')} data-focus="${act}${data.f??''}${data.n??''}" aria-pressed="${!!on}">${icon?ic(icon,18):''}${text}</button>`
const subHead=title=>`<header class="sub"><button class="back" data-act="go" data-f="me" aria-label="Voltar para o perfil">${ic('left',26)}</button><h1>${title}</h1></header>`
const pages={home,products,diary,me,skin:skinPage,hair:hairPage}
const tabs=[['home','routine','Rotina'],['products','products','Produtos'],['diary','diary','Diário'],['me','me','Perfil']]
function draw(top){
 const focus=document.activeElement?.dataset?.focus,tab=['skin','hair'].includes(page)?'me':page
 const night=page==='home'?shown===1:turnNow()===1
 document.body.className=(night?'night ':'')+(document.body.classList.contains('still')?'still ':'')+page
 document.body.dataset.fruit=fruit
 $('meta[name=theme-color]').content=night?'#e0ccab':'#ebe6db'
 main.innerHTML=(pages[page]||home)()
 $('nav').innerHTML=tabs.map(([k,icon,t])=>`<button data-act="go" data-f="${k}" data-focus="nav${k}" ${tab===k?'aria-current="page"':''}>${ic(icon)}${t}</button>`).join('')
 globalThis.setFloats?.(page==='home'?3+count(shown):2)
 fresh=''
 if(top)scrollTo(0,0)
 if(focus&&!modal.open)$(`[data-focus="${focus}"]`)?.focus({preventScroll:true})
}
// O botão de voltar do celular retorna à tela anterior, e da Rotina sai do app.
function go(next){
 modal.close()
 const depth=history.state?.depth||0,deep=['skin','hair'].includes(next)
 if(next!=='home'||!depth){
  if(next!==page)history[page==='home'||deep?'pushState':'replaceState']({page:next,depth:page==='home'||deep?depth+1:Math.min(depth,1)},'')
 }else history.go(-depth)
 page=next;draw(true)
}
addEventListener('popstate',e=>{const next=e.state?.page||'home';if(next!==page){page=next;draw(true)}})

function home(){
 const list=planOn(shown,day),left=list.length-count(shown),hair=list.some(id=>placeOf(id)==='Cabelo'),now=day===today()
 const text=!list.length?'Nada para agora.':!left?'Tudo feito.':left===list.length?plural(left,'cuidado','cuidados')+'.':left===1?'Falta 1.':`Faltam ${left}.`
 return `<header><p class="brand">Pele em Dia</p><h1>${showDate(day,{weekday:'long'}).replace('-feira','')}, ${dateObj(day).getDate()}</h1><p>${text}</p></header>
 ${now?'':`<div class="chips lead"><button class="chip" data-act="day" data-d="${today()}">${ic('left',18)}Voltar para hoje</button></div>`}
 <div class="turnTabs">${names.map((t,i)=>`<button data-act="turn" data-n="${i}" data-focus="turn${i}" aria-pressed="${shown===i}">${ic(i?'moon':'sun',22)}${t}</button>`).join('')}</div>
 ${list.length?`<ul class="card list">${list.map(id=>{const p=find(id),ok=checked(shown,id),verb=steps[stepOf(p)][2]
 return `<li><button class="row" role="checkbox" aria-checked="${ok}" data-act="tick" data-id="${id}" data-focus="${id}">${bottle(p)}<span class="text"><b>${verb||esc(displayName(p))}</b>${verb?`<small>${esc(displayName(p))}</small>`:''}${tagOf(p)}</span><span class="mark ${fresh===id?'fresh':''}">${ok?slice():''}</span></button></li>`}).join('')}</ul>`:''}
 <div class="chips">${chip('Corpo','body',bodyOn(),{},bodyOn()?'check':'plus')}${chip('Lavar o cabelo','wash',hair,{},hair?'check':'plus')}</div>${now&&list.length&&!left?saveCard():''}`
}
// Convite para a conta, só depois de uma rotina completa e uma única vez.
const laterKey=db+'.depois'
function saveCard(){
 if(!account.login||account.user||localStorage.getItem(laterKey))return ''
 return `<section class="card block"><h2>Guarde o seu diário</h2><p>Com a conta Google, ele não se perde se você trocar de celular.</p><button class="main" data-act="signIn">${googleIcon}Entrar com o Google</button><button class="quiet" data-act="later">Agora não</button></section>`
}
function products(){
 const all=[...state.products].sort(byOrder),renew=all.filter(p=>p.brand&&needsNew(p)),used=new Set(state.plan.flat())
 const line=p=>`<li><button class="row" data-act="item" data-id="${p.id}" data-focus="${p.id}">${bottle(p)}<span class="text"><b>${esc(p.name)}</b><small>${[p.brand&&esc(p.brand),steps[stepOf(p)][1],isSuggestion(p)&&'sugestão',!used.has(p.id)&&'fora da rotina'].filter(Boolean).join(' · ')}</small>${tagOf(p)}</span>${ic('right',20)}</button></li>`
 const group=(title,list)=>list.length?`${title?`<h2>${title}</h2>`:''}<ul class="card list">${list.map(line).join('')}</ul>`:''
 const byArea=places.map(a=>[a,all.filter(p=>p.area===a&&!renew.includes(p))]).filter(([,l])=>l.length)
 return `<header><h1>Produtos</h1></header>${group('Hora de repor',renew)}${byArea.map(([a,l])=>group(byArea.length>1||renew.length?a:'',l)).join('')}
 <button class="main" data-act="adding">${ic('plus',22)}Adicionar produto</button><button class="quiet" data-act="go" data-f="skin">Ajustar ao meu tipo de pele</button>`
}

// Diário
const feelings=['Confortável','Ressecada','Oleosa','Com espinhas','Sensível','Irritada'],hairFeelings=['Macio','Ressecado','Oleoso','Com frizz','Quebradiço']
const logSummary=l=>[l.feelBody&&l.feel?'Rosto: '+l.feel.toLowerCase():l.feel,l.feelBody&&'Corpo: '+l.feelBody.toLowerCase(),l.feelHair&&'Cabelo: '+l.feelHair.toLowerCase(),l.text].filter(Boolean).join(' · ')
const dayName=d=>d===today()?'Hoje':d===shift(today(),-1)?'Ontem':showDate(d,{weekday:'long',day:'numeric',month:d.slice(0,4)===today().slice(0,4)?'long':'short',...(d.slice(0,4)!==today().slice(0,4)&&{year:'numeric'})})
// Um dia passado que contou para a sequência aparece inteiro, mesmo que a rotina tenha mudado depois.
function dayPart(d){const total=planOn(0,d).length+planOn(1,d).length;return d<today()&&state.done[d]?1:total?(count(0,d)+count(1,d))/total:0}
let allLogs=false
function diary(){
 if(day>today())day=today()
 const start=monday(day),log=state.diary[day]||{},logs=Object.entries(state.diary).filter(([d])=>d!==day).sort(([a],[b])=>b.localeCompare(a))
 const recent=[...(state.diary[today()]?[state.diary[today()]]:[]),...logs.filter(([d])=>d<=today()&&d!==today()).map(l=>l[1])].filter(l=>l.feel).slice(0,7),often={}
 recent.forEach(l=>{if(l.feel!=='Confortável')often[l.feel]=(often[l.feel]||0)+1})
 const top=Object.entries(often).sort((a,b)=>b[1]-a[1])[0]
 const ask=(title,field,list)=>`<h3>${title}</h3><div class="chips">${[...list,...(log[field]&&!list.includes(log[field])?[log[field]]:[])].map((t,n)=>chip(esc(t),'feel',log[field]===t,{f:field,n})).join('')}</div>`
 const face=hasFace(state.profile?.area)||log.feel,body=bodyOn()||log.feelBody,hair=state.products.some(p=>p.area==='Cabelo')||log.feelHair
 return `<header><h1>Diário</h1><p>${recent.length>2&&top&&top[1]>1?`Pele ${top[0].toLowerCase()} em ${top[1]} dos últimos ${recent.length} registros.`:''}</p></header>
 <section class="week" aria-label="Semana"><button class="step" data-act="week" data-n="-7" data-focus="week-7" aria-label="Semana anterior">${ic('left',22)}</button><div>${weekdays.map((w,i)=>{const d=shift(start,i),v=dayPart(d),off=d>today()
 return `<button data-act="day" data-d="${d}" data-focus="day${d}" ${off?'disabled':''} aria-pressed="${d===day}" aria-label="${showDate(d)}, ${Math.round(v*100)}% feito${state.diary[d]?', com anotação':''}">${w[0]}${slice(v)}<b class="${state.diary[d]?'noted':''}">${dateObj(d).getDate()}</b></button>`}).join('')}</div><button class="step" data-act="week" data-n="7" data-focus="week7" ${shift(start,7)>today()?'disabled':''} aria-label="Próxima semana">${ic('right',22)}</button></section>
 <button class="card streak" data-act="goals" data-focus="goals">${slice(streak()?1:0)}<b>${goalText()}</b>${ic('right',20)}</button>
 <section id="journal" class="card block"><h2>${dayName(day)}</h2>${face?ask(body?'Pele do rosto':'Como está a pele?','feel',feelings):''}${body?ask('Pele do corpo','feelBody',feelings):''}${hair?ask('Cabelo','feelHair',hairFeelings):''}
 <textarea id="note" data-focus="note" maxlength="2000" rows="2" aria-label="Anotação do dia" placeholder="Anotar algo">${esc(log.text)}</textarea></section>
 ${day===today()?'':'<button class="quiet" data-act="go" data-f="home">Ver a rotina desse dia</button>'}
 ${logs.length?`<h2>Anotações</h2><ul class="card list">${logs.slice(0,allLogs?999:4).map(([d,l])=>`<li><button class="row plain" data-act="day" data-d="${d}"><span class="text"><b>${dayName(d)}</b><small>${esc(logSummary(l).slice(0,140))}</small></span></button></li>`).join('')}</ul>${logs.length>4&&!allLogs?'<button class="quiet" data-act="allLogs">Ver todas</button>':''}`:''}`
}
function setLog(change){
 const {feel='',feelBody,feelHair,text='',...rest}={...state.diary[day],...change}
 if(feel||feelBody||feelHair||text.trim())state.diary[day]={...rest,feel,...(feelHair&&{feelHair}),...(feelBody&&{feelBody}),text}
 else delete state.diary[day]
 save()
}
document.addEventListener('input',e=>{if(e.target.id==='note'){const text=e.target.value;clearTimeout(noteTimer);noteTimer=setTimeout(()=>setLog({text}),400);grow(e.target)}})
document.addEventListener('focusout',e=>{if(e.target.id==='note'){clearTimeout(noteTimer);if((state.diary[day]?.text||'')!==e.target.value)setLog({text:e.target.value})}})
const grow=t=>{t.style.height='auto';t.style.height=t.scrollHeight+2+'px'}

// Perfil
function me(){
 const p=state.profile,times=readTimes().filter(Boolean),{user,login}=account
 const line=(title,sub,act,f='')=>`<li><button class="row plain" data-act="${act}" data-f="${f}" data-focus="${act+f}"><span class="text"><b>${title}</b><small>${esc(sub)}</small></span>${ic('right',20)}</button></li>`
 const link=(text,act)=>`<button class="quiet" data-act="${act}">${text}</button>`
 return `<header><h1>${user?.name?esc(user.name):'Perfil'}</h1>${user?`<p class="mail">${esc(user.email)}</p><p class="mail" role="status">${account.status==='pendente'?'Salvo neste aparelho. Vai para a conta quando houver internet.':'Diário salvo na sua conta.'}</p>`:''}</header>
 ${user?'':`<section class="card block"><h2>${login?'Guarde o seu diário':'Seu diário fica neste aparelho'}</h2><p>${login?'Hoje ele fica só neste aparelho. Com a conta Google, você não perde nada e usa em outros também.':'Quem usar este navegador poderá ver os seus registros.'}</p>${login?`<button class="main" data-act="signIn">${googleIcon}Entrar com o Google</button>`:''}</section>`}
 <ul class="card list">${line('Minha pele',skinLabel(p),'go','skin')}${line('Meu cabelo',hairLabel(p),'go','hair')}${line('Lembretes',times.length?joinList(times):'Desligados','reminders')}${line('Minhas metas',goalText(),'goals')}</ul>
 <section class="card block"><h2>A sua fruta</h2><div class="fruits">${Object.entries(fruits).map(([k,t])=>`<button data-act="fruit" data-f="${k}" data-focus="fruit${k}" aria-pressed="${fruit===k}"><img src="${painting('marca',k)}" alt="">${t}</button>`).join('')}</div></section>
 <div class="links">${link('Compartilhar o app','shareLink')}${link('Sobre e privacidade','about')}${link('Baixar meus dados','exportData')}${user?link('Sair da conta','logout'):''}${link('Apagar tudo e recomeçar','reset')}${user?link('Excluir minha conta','deleteAccount'):''}</div>`
}

// Lembretes: preferência deste aparelho, separada dos dados sincronizados.
function readTimes(){
 try{
  const t=JSON.parse(localStorage.getItem(db+'.times'))
  if(Array.isArray(t)&&t.length===2)return t.map(x=>typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x)?x:'')
 }catch{}
 return ['','']
}
function exportTimes(times){
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Pele em Dia//Rotina//PT'],now=new Date()
 const stamp=now.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 times.forEach((t,i)=>{
  if(!t)return
  const start=t>now.toTimeString().slice(0,5)?key(now):shift(key(now),1),title='Pele em Dia - '+names[i]
  lines.push('BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@pele.lombada.app','DTSTAMP:'+stamp,
  'DTSTART:'+start.replaceAll('-','')+'T'+t.replace(':','')+'00','DURATION:PT10M','RRULE:FREQ=DAILY',
  'SUMMARY:'+title,'BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY','DESCRIPTION:'+title,'END:VALARM','END:VEVENT')
 })
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([[...lines,'END:VCALENDAR',''].join('\r\n')],{type:'text/calendar;charset=utf-8'}))
 a.download='pele-em-dia.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
const readForm=form=>names.map((_,i)=>form.elements['on'+i].checked?form.elements['time'+i].value:'')
document.addEventListener('submit',e=>{
 e.preventDefault()
 if(e.target.id!=='times')return
 const times=readForm(e.target)
 try{localStorage.setItem(db+'.times',JSON.stringify(times))}catch{toast('O navegador não conseguiu salvar neste aparelho.');return}
 if(times.some(Boolean))exportTimes(times)
 modal.close();draw()
 toast(times.some(Boolean)?'Abra o arquivo baixado para pôr os alarmes na agenda.':'Lembretes desligados.')
})

const ask=(title,text,yes,act)=>pop(title,`<p>${text}</p><button class="main" data-act="${act}">${yes}</button><button class="quiet" data-act="close">Cancelar</button>`)
Object.assign(acts,{
 go:({f})=>go(f),close:()=>modal.close(),
 turn:({n})=>{shown=n;draw()},
 tick:({id})=>{
  const list=state.checks[day]??={},k=shown+'-'+id,before=streak()
  if(list[k])delete list[k];else{list[k]=true;fresh=id}
  record(day);save();draw()
  const left=planOn(shown,day).length-count(shown);$('#live').textContent=left?`Faltam ${left}.`:'Tudo feito.'
  const reached=milestones.findLast(m=>m>before&&m<=streak())
  if(reached)showGoals(reached)
 },
 body:()=>{turnBody(!bodyOn());record(day);save()},
 wash:()=>{
  const list=state.checks[day]??={},was=planOn(shown,day).some(id=>placeOf(id)==='Cabelo')
  delete list.lava
  if(!hasHair(state.profile?.area)&&!state.plan.flat().some(id=>placeOf(id)==='Cabelo'))
   retune({...blank(),...state.profile,area:withPlace(state.profile?.area,2),washAt:shown,hairStart:monday(today())})
  // Só guarda a escolha do dia quando ela difere do que já estava previsto.
  const planned=[0,1].map(i=>planOn(i,day).some(id=>placeOf(id)==='Cabelo'))
  if(was?planned[0]||planned[1]:!planned[shown]||planned[1-shown])list.lava=was?-1:shown
  if(!Object.keys(list).length)delete state.checks[day]
  record(day);save();draw()
 },
 fruit:({f})=>{fruit=f;try{localStorage.setItem(fruitKey,f)}catch{};$('#float').replaceChildren();draw()},
 later:()=>{localStorage.setItem(laterKey,'1');draw()},
 day:({d})=>{day=d;draw(page==='diary'&&scrollY>300)},
 week:({n})=>{day=shift(day,n);if(day>today())day=today();draw()},
 allLogs:()=>{allLogs=true;draw()},
 feel:({f,n})=>{const list=f==='feelHair'?hairFeelings:feelings,v=list[n]??state.diary[day]?.[f];setLog({[f]:state.diary[day]?.[f]===v?'':v});draw()},
 reminders:()=>{
  const times=readTimes()
  pop('Lembretes',`<form id="times"><p>Escolha os horários. O app baixa um arquivo que põe os alarmes na agenda do celular.</p>
  ${names.map((t,i)=>`<div class="clock"><label><input type="checkbox" name="on${i}" ${times[i]?'checked':''}>${t}</label><input type="time" name="time${i}" aria-label="Horário da ${t.toLowerCase()}" required value="${times[i]||['08:00','20:00'][i]}"></div>`).join('')}
  <button class="main">Salvar</button><p class="help">Para mudar ou apagar depois, use a própria agenda.</p></form>`)
 },
 reset:()=>ask('Apagar tudo?','Produtos, marcações e anotações '+(account.user?'serão apagados da sua conta e de todos os seus aparelhos.':'deste navegador serão apagados.')+' Não dá para desfazer.','Apagar tudo','confirmReset'),
 confirmReset:()=>{localStorage.removeItem(db+'.times');state=seed();day=today();shown=turnNow();save('Pronto, começou de novo.');go('home')},
 about:()=>pop('Sobre o Pele em Dia',`<p>Um diário para organizar seus produtos e acompanhar os cuidados com rosto, corpo e cabelo.</p><p>As sugestões são gerais. Elas não fazem diagnóstico nem avaliam fórmulas, e um produto no catálogo não é recomendação de uso. Para tratamentos, siga o seu dermatologista.</p>
 <p>${account.user?'Seu diário fica neste navegador e na sua conta.':'Seu diário fica só neste navegador.'}${account.api?' <a href="privacidade">Política de privacidade</a>.':''}</p>${account.amazon?`<p class="help">${amazonNote}</p>`:''}`)
})
document.addEventListener('click',e=>{
 if(e.target===modal){modal.close();return}
 const b=e.target.closest('[data-act]')
 if(!b)return
 const {n,...data}=b.dataset
 acts[data.act]?.({...data,...(n!==undefined&&{n:+n})})
})
// Quem deixa o app aberto de um dia para o outro volta sempre no dia e no período certos.
let seen=today()+turnNow()
document.addEventListener('visibilitychange',()=>{
 if(document.hidden||seen===today()+turnNow())return
 if(day===seen.slice(0,10)&&!modal.open&&!document.activeElement?.closest('#journal')){day=today();shown=turnNow();draw()}
 seen=today()+turnNow()
})

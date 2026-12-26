// Lembretes. O aviso vem do servidor, pelo serviço de push do navegador, e só quando ainda falta cuidado.
// Onde isso não existe, sobra a agenda do celular. A escolha é deste aparelho e fica fora dos dados sincronizados.
const alertKey=db+'.avisos',calendarKey=db+'.times',askedKey=db+'.avisos.depois'
const iphone=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
const installed=()=>!!navigator.standalone||matchMedia('(display-mode: standalone)').matches
const canAlert=()=>!!account.push&&'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window
// O navegador de dentro das redes sociais não tem avisos nem deixa entrar com o Google.
const embedded=/Instagram|FBAN|FBAV/.test(navigator.userAgent)
// No iPhone, o aviso só existe para o app aberto pela tela de início.
const needsInstall=()=>!!account.push&&iphone&&!installed()&&!canAlert()
const blocked=()=>canAlert()&&Notification.permission==='denied'
function readTimes(k=alertKey){
 try{
  const t=JSON.parse(localStorage.getItem(k))
  if(Array.isArray(t)&&t.length===2)return t.map(x=>typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x)?x:'')
 }catch{}
 return ['','']
}
const alertsOn=()=>readTimes().some(Boolean)
function remindLabel(){
 const alerts=readTimes().filter(Boolean),dates=readTimes(calendarKey).filter(Boolean)
 if(alerts.length)return blocked()?'Bloqueados neste navegador':joinList(alerts)
 return dates.length?'Na agenda, '+joinList(dates):'Desligados'
}

// Cuidados de cada turno, de segunda a domingo, e quantos faltam hoje. É tudo que o servidor fica sabendo da rotina.
function routineFacts(times){
 const d=today(),counts=names.map(()=>Array(7).fill(0))
 for(let n=0;n<7;n++)for(const i of [0,1])counts[i][weekDay(shift(d,n))]=planOn(i,shift(d,n)).length
 return {day:d,tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'America/Sao_Paulo',slots:names.map((_,i)=>({at:times[i]||null,counts:counts[i],left:planOn(i,d).length-count(i,d)}))}
}
const worker=()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(no,8000,new Error('sem service worker')))])
const bytes=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
async function subscription(){
 const push=(await worker()).pushManager,key=bytes(account.push);let sub=await push.getSubscription()
 // Se a chave do servidor mudou, a inscrição antiga não recebe mais nada.
 if(sub?.options.applicationServerKey&&''+new Uint8Array(sub.options.applicationServerKey)!==''+key){await sub.unsubscribe();sub=null}
 return sub||push.subscribe({userVisibleOnly:true,applicationServerKey:key})
}
async function sendReminder(times,welcome=false){
 const sub=(await subscription()).toJSON()
 const body=JSON.stringify({endpoint:sub.endpoint,p256dh:sub.keys.p256dh,auth:sub.keys.auth,...routineFacts(times)})
 if(body===told&&!welcome)return
 const res=await fetch('api/reminders',{method:'PUT',keepalive:true,headers:{'Content-Type':'application/json'},body:welcome?body.replace('{','{"welcome":true,'):body})
 if(!res.ok)throw new Error('http '+res.status)
 told=body
}
async function dropReminder(){
 const sub=await (await worker()).pushManager.getSubscription()
 if(!sub)return
 await fetch('api/reminders',{method:'DELETE',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint})}).catch(()=>{})
 await sub.unsubscribe()
}
// Conta ao servidor o que mudou na rotina. Falha de rede não incomoda: a próxima mudança tenta de novo.
let told='',tellTimer
function queueTell(wait=1500){if(alertsOn()&&canAlert()&&!blocked()){clearTimeout(tellTimer);tellTimer=setTimeout(tell,wait)}}
function tell(){clearTimeout(tellTimer);tellTimer=0;return sendReminder(readTimes()).catch(()=>{})}
async function clearAlerts(){try{for(const n of await (await navigator.serviceWorker?.getRegistration())?.getNotifications()||[])if(n.data?.slot!==undefined)n.close()}catch{}}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(tellTimer)tell()}
 else{clearAlerts();queueTell()}
})

async function turnOn(times){
 // O pedido de permissão precisa sair direto do toque.
 if(await Notification.requestPermission()!=='granted'){
  if(blocked())acts.reminders();else toast('Sem a permissão, o celular não consegue avisar.')
  return false
 }
 try{await sendReminder(times,!alertsOn());localStorage.setItem(alertKey,JSON.stringify(times))}
 catch{toast('Não foi possível ligar agora. Tente de novo.');return false}
 localStorage.setItem(askedKey,today())
 modal.close();draw();toast('Lembretes ligados.')
}
function turnOff(){
 const had=alertsOn();localStorage.removeItem(alertKey);localStorage.removeItem(calendarKey);told=''
 if(had&&canAlert())dropReminder().catch(()=>{})
}

const clocks=times=>names.map((t,i)=>`<div class="clock"><label><input type="checkbox" name="on${i}" ${times[i]?'checked':''}>${t}</label><input type="time" name="time${i}" aria-label="Horário da ${t.toLowerCase()}" required value="${times[i]||['08:00','21:00'][i]}"></div>`).join('')
const calendarLink='<button class="quiet" data-act="calendar">Usar a agenda do celular</button>'
acts.calendar=()=>pop('Lembretes na agenda',`<form id="dates"><p>O app baixa um arquivo que põe os alarmes na agenda do celular.</p>${clocks(readTimes(calendarKey))}<button class="main">Baixar</button><p class="help">Para mudar ou apagar depois, use a própria agenda.</p></form>`)
acts.reminders=()=>{
 if(embedded)return pop('Abra no navegador','<p>Por aqui o celular não consegue avisar. Toque no menu do Instagram ou Facebook e escolha abrir no navegador.</p>')
 if(needsInstall())return pop('Lembretes no iPhone',`<p>O iPhone só entrega avisos de apps que estão na tela de início. Leva um minuto.</p>
 <ol class="steps"><li>Toque em Compartilhar ${ic('share',20)} no navegador. Às vezes ele fica dentro do botão •••.</li><li>Escolha <b>Adicionar à Tela de Início</b>.</li><li>Abra o Pele em Dia pelo ícone novo e volte aqui, em Perfil.</li></ol>
 ${account.user?'<p class="help">Na primeira vez, entre com a mesma conta Google para o seu diário aparecer lá.</p>':account.login?`<p class="help">O app novo abre vazio. Para levar o seu diário, guarde antes na conta Google.</p><button class="main" data-act="signIn">${googleIcon}Entrar com o Google</button>`:''}${calendarLink}`)
 if(blocked())return pop('Avisos bloqueados',`<p>${installed()?'Nos ajustes do celular, procure Pele em Dia e permita as notificações.':'Toque no ícone ao lado do endereço do site, abra as permissões e libere as notificações.'} Depois, volte aqui.</p>${calendarLink}${alertsOn()?'<button class="quiet" data-act="remindOff">Desligar lembretes</button>':''}`)
 if(!canAlert())return acts.calendar()
 const times=readTimes(),fresh=!times.some(Boolean)
 pop('Lembretes',`<form id="times"><p>O celular avisa na hora da rotina. Se ela já estiver feita, nada chega.</p>${clocks(fresh?['','21:00']:times)}<button class="main">${fresh?'Ligar lembretes':'Salvar'}</button>
 ${readTimes(calendarKey).some(Boolean)?'<p class="help">Os alarmes que você pôs na agenda continuam nela. Para não receber os dois, apague por lá.</p>':''}</form>`)
}
acts.remindOff=()=>{turnOff();modal.close();draw();toast('Lembretes desligados.')}

// Convite, só depois de uma rotina completa: propõe a hora em que a pessoa costuma terminar.
function usualTime(slot){
 const d=new Date(),h=d.getHours(),near=slot?h>=17:h>=4&&h<12
 return near?String(h).padStart(2,'0')+':'+String(Math.floor(d.getMinutes()/15)*15).padStart(2,'0'):['08:00','21:00'][slot]
}
function remindCard(){
 if(embedded||!canAlert()&&!needsInstall()||blocked()||alertsOn()||localStorage.getItem(askedKey))return ''
 const night=shown===1,time=usualTime(shown)
 return `<section class="card block"><h2>Quer um lembrete?</h2><p>O celular avisa todo dia na hora da rotina da ${night?'noite':'manhã'}. Se ela já estiver feita, nada chega.</p>
 ${needsInstall()?'<button class="main" data-act="reminders">Ver como ligar</button>':`<button class="main" data-act="remindMe" data-f="${time}">Avisar às ${time}</button>`}
 <div class="pair">${needsInstall()?'':'<button class="quiet" data-act="reminders">Outro horário</button>'}<button class="quiet" data-act="remindLater">Agora não</button></div></section>`
}
// Um convite por dia: o da conta espera até a próxima vez.
const askedToday=()=>localStorage.getItem(askedKey)===today()
acts.remindMe=({f})=>{const times=readTimes();times[shown]=f;turnOn(times)}
acts.remindLater=()=>{localStorage.setItem(askedKey,today());draw()}

document.addEventListener('submit',async e=>{
 const form=e.target
 if(form.id!=='times'&&form.id!=='dates')return
 const times=names.map((_,i)=>form.elements['on'+i].checked?form.elements['time'+i].value:''),any=times.some(Boolean)
 if(form.id==='times'){
  if(!any)return acts.remindOff()
  const b=form.querySelector('.main'),label=b.textContent;b.disabled=true;b.textContent='Ligando…'
  if(await turnOn(times)===false){b.disabled=false;b.textContent=label}
  return
 }
 try{localStorage.setItem(calendarKey,JSON.stringify(times))}catch{toast('O navegador não conseguiu salvar neste aparelho.');return}
 if(any)exportTimes(times)
 modal.close();draw();toast(any?'Abra o arquivo baixado para pôr os alarmes na agenda.':'Lembretes desligados.')
})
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

// Quem toca no aviso cai no turno certo de hoje.
function openTurn(slot){if(slot!==0&&slot!==1)return;day=today();shown=slot;clearAlerts();page==='home'?(modal.close(),draw(true)):go('home')}
navigator.serviceWorker?.addEventListener('message',e=>openTurn(e.data?.slot))
{
 const slot=new URLSearchParams(location.search).get('turno')
 if(slot==='0'||slot==='1'){shown=+slot;page='home';history.replaceState(null,'',location.pathname)}
 clearAlerts()
}

// Mudança de endereço. O diário de quem não tem conta fica preso ao endereço antigo, então o app o leva para o novo.
// Ele vai cifrado: o servidor guarda o pacote por alguns minutos, e a chave passa só pelo navegador,
// depois do # do endereço, parte que não chega ao servidor.
const movedKey=db+'.mudou'
const packed=/^#mudanca=([\w-]{22})\.([\w-]{43})$/.exec(location.hash)
// Tira a chave da barra de endereço e espera o diário antes de tratar a pessoa como nova.
if(packed){history.replaceState(null,'',location.pathname+location.search);arriving=true}
const newHome=()=>account.moved.replace('https://','')
const untouched=()=>!account.user&&same(state,seed())

function movedCard(){
 if(!account.moved)return ''
 const again=localStorage.getItem(movedKey)
 return `<section class="card block"><h2>Mudamos de endereço</h2><p>${again?'O seu diário agora fica em':'O Pele em Dia agora fica em'} <b>${esc(newHome())}</b>.</p>${again?`<a class="main" href="${esc(account.moved)}/">Abrir o endereço novo</a><button class="quiet" data-act="moveAsk">Levar o diário de novo</button>`:'<button class="main" data-act="moveAsk">Levar meu diário</button>'}</section>`
}
acts.moveAsk=()=>pop('Levar o seu diário',`<p>A rotina, os produtos e as anotações deste navegador vão para <b>${esc(newHome())}</b>. Nada é apagado daqui.</p>
 <button class="main" data-act="moveOut">Levar meu diário</button><button class="quiet" data-act="close">Agora não</button>
 ${account.user?'<p class="help">Lá, entre de novo com a mesma conta Google.</p>':''}${alertsOn()?'<p class="help">Os lembretes daqui param. O app oferece ligar de novo lá.</p>':''}${installed()?'<p class="help">Depois, instale o app pelo endereço novo e apague este ícone.</p>':''}`)
acts.moveOut=async()=>{
 const b=$('dialog [data-act=moveOut]');b.disabled=true;b.textContent='Levando…'
 try{
  const key=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12))
  const lock=await crypto.subtle.importKey('raw',key,'AES-GCM',false,['encrypt'])
  const text=JSON.stringify({state,fruit,times:readTimes(),account:!!account.user})
  const box=await crypto.subtle.encrypt({name:'AES-GCM',iv},lock,new TextEncoder().encode(text))
  const res=await fetch('api/move',{method:'POST',body:new Blob([iv,box])})
  if(!res.ok)throw new Error('http '+res.status)
  const {id}=await res.json()
  localStorage.setItem(movedKey,today())
  // Sem isto, os dois endereços mandariam o mesmo aviso.
  if(alertsOn()){
   if(canAlert())await Promise.race([dropReminder(),new Promise(done=>setTimeout(done,3000))]).catch(()=>{})
   localStorage.removeItem(alertKey)
  }
  location.href=account.moved+'/#mudanca='+id+'.'+btoa(String.fromCharCode(...key)).replaceAll('+','-').replaceAll('/','_').replace('=','')
 }catch{b.disabled=false;b.textContent='Levar meu diário';toast('Não foi possível levar agora. Tente de novo.')}
}

// No endereço novo. O pacote só sai do servidor uma vez.
let incoming=null
const goodMove=m=>{
 const s=m?.state,plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o)
 return plain(s)&&[s.checks,s.done,s.diary].every(plain)&&Array.isArray(s.products)&&s.products.every(p=>plain(p)&&/^[\w-]{1,64}$/.test(p.id)&&stepTypes.includes(p.step)&&(!p.turn||!!treatments[p.turn]))
  &&Array.isArray(s.plan)&&s.plan.length===2&&s.plan.every(l=>Array.isArray(l)&&l.every(id=>s.products.some(p=>p.id===id)))
}
async function receiveMove(){
 try{
  const res=await fetch('api/move/'+packed[1],{method:'POST'})
  if(!res.ok)throw new Error('http '+res.status)
  const box=new Uint8Array(await res.arrayBuffer()),lock=await crypto.subtle.importKey('raw',bytes(packed[2]),'AES-GCM',false,['decrypt'])
  incoming=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:box.slice(0,12)},lock,box.slice(12))))
  if(!goodMove(incoming))throw new Error('diário inválido')
 }catch{
  incoming=null
  pop('O diário não chegou',`<p>Ele continua guardado no endereço antigo. Abra-o e toque em “Levar meu diário” de novo.</p>${account.old?`<a class="main" href="${esc(account.old)}/">Abrir o endereço antigo</a>`:''}<button class="quiet" data-act="close">Agora não</button>`)
  return
 }
 // Vindo direto do endereço antigo, entra sem perguntar. Um link recebido de outra pessoa precisa de um sim.
 if(account.old&&document.referrer===account.old+'/')acts.moveIn()
 else pop('Trazer o diário para cá?','<p>Aceite só se você acabou de tocar em “Levar meu diário” no endereço antigo do app.</p><button class="main" data-act="moveIn">Trazer meu diário</button><button class="quiet" data-act="close">Não fui eu</button>')
}
acts.moveIn=()=>{
 const before=state,m=incoming;incoming=null
 try{
  const s=m.state;s.profile=upgradeProfile(s.profile)
  // Se ela já usava o endereço novo, os dois diários são reunidos.
  state=same(state,seed())?s:merge(startOf(state),state,s,true)
  for(const f of [home,products,diary])f()
 }catch{state=before;modal.close();draw();toast('Não foi possível trazer o diário.');return}
 if(fruits[m.fruit]){fruit=m.fruit;try{localStorage.setItem(fruitKey,fruit)}catch{}}
 modal.close();save();page='home';draw(true)
 const times=Array.isArray(m.times)?m.times.map(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)?t:''):[],alerts=times.length===2&&times.some(Boolean)&&canAlert()&&!blocked()
 movedTimes=times
 pop('Seu diário chegou',`<p>Está tudo aqui: rotina, produtos e anotações. Salve este endereço nos favoritos.</p>
 ${alerts?`<button class="main" data-act="moveAlerts">Ligar lembretes: ${joinList(times.filter(Boolean))}</button>`:''}${m.account&&!account.user?`<button class="main ${alerts?'soft':''}" data-act="signIn">${googleIcon}Entrar com o Google</button><p class="help">Use a mesma conta de antes para continuar salvando nela.</p>`:''}
 <button class="${alerts||m.account&&!account.user?'quiet':'main'}" data-act="close">Começar</button>`)
}
let movedTimes=[]
acts.moveAlerts=()=>turnOn(movedTimes)

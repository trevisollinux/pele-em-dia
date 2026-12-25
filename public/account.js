// Conta Google e sincronização. Sem a API (por exemplo, no GitHub Pages), tudo continua só no navegador.
// `link` guarda a última cópia combinada com o servidor. Comparando com ela, dá para saber o que mudou em cada lado.
const linkKey='peleemdia.conta.v1'
let account={api:false,login:false,user:null,status:'',amazon:''},link=null,syncing=false,again=false,syncTimer
try{link=JSON.parse(localStorage.getItem(linkKey))}catch{}
const clone=v=>JSON.parse(JSON.stringify(v))
function same(a,b){
 if(a===b)return true
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false
 return [...new Set([...Object.keys(a),...Object.keys(b)])].every(x=>same(a[x],b[x]))
}
// Se só um lado mudou, vale esse lado. Se os dois mudaram, `mine` decide.
const pick=(base,mineV,theirs,mine)=>same(mineV,base)?theirs:same(theirs,base)?mineV:mine?mineV:theirs
function mergeMap(base,local,remote,mine,choose=pick){
 const out={};base??={};local??={};remote??={}
 for(const k of new Set([...Object.keys(remote),...Object.keys(local)])){
 const v=choose(base[k],local[k],remote[k],mine)
 if(v!==undefined)out[k]=v
 }
 return out
}
const mergeDay=(b,l,r,mine)=>{const m=mergeMap(b,l,r,mine);return Object.keys(m).length?m:undefined}
// Uma anotação nunca é descartada: textos diferentes do mesmo dia são reunidos.
function mergeNote(b,l,r,mine){
 if(same(l,b)||same(r,b)||same(l,r)||!l||!r)return same(l,b)?r:same(r,b)?l:l||r
 const [first,second]=mine?[l,r]:[r,l],a=first.text||'',c=second.text||''
 const feelHair=first.feelHair||second.feelHair
 const feelBody=first.feelBody||second.feelBody
 return {feel:first.feel||second.feel,...(feelHair&&{feelHair}),...(feelBody&&{feelBody}),text:a.includes(c)?a:c.includes(a)?c:a+'\n\n'+c}
}
function merge(base,local,remote,mine){
 const byId=list=>Object.fromEntries((list||[]).map(p=>[p.id,p]))
 const products=Object.values(mergeMap(byId(base.products),byId(local.products),byId(remote.products),mine)),ids=new Set(products.map(p=>p.id))
 return {
 profile:pick(base.profile,local.profile,remote.profile,mine),
 checks:mergeMap(base.checks,local.checks,remote.checks,mine,mergeDay),
 done:mergeMap(base.done,local.done,remote.done,mine),
 diary:mergeMap(base.diary,local.diary,remote.diary,mine,mergeNote),
 products,
 plan:[0,1].map(i=>pick(base.plan[i],local.plan[i],remote.plan[i],mine).filter(id=>ids.has(id)))
 }
}
async function call(path,options={}){
 const res=await fetch('api/'+path,{...options,headers:options.body?{'Content-Type':'application/json'}:{}})
 if(res.status===401)throw Object.assign(new Error('sessão'),{expired:true})
 if(!res.ok&&res.status!==409)throw new Error('http '+res.status)
 return res.status===204?null:{conflict:res.status===409,...await res.json()}
}
const storeLink=()=>localStorage.setItem(linkKey,JSON.stringify(link))
function adopt(remote){
 const merged=merge(link.base||seed(),clone(state),remote.data,!!link.base)
 const changed=!same(merged,state)
 state=merged;state.profile=upgradeProfile(state.profile);link.version=remote.version;link.base=remote.data
 localStorage.setItem(db,JSON.stringify(state));storeLink()
 if(!changed)return
 // Redesenhar agora apagaria o texto que a pessoa está digitando no diário.
 if(!document.activeElement?.closest('#journal'))draw()
}
function queueSync(wait=1200){if(!account.user)return;clearTimeout(syncTimer);syncTimer=setTimeout(sync,wait)}
async function sync(pull=false){
 if(!account.user)return false
 if(syncing||modal.open){again=true;return false}
 syncing=true;again=false
 try{
 let remote=pull===true||!link.version?await call('diary'):null
 for(let n=0;n<5;n++){
 if(remote?.data&&remote.version!==link.version)adopt(remote)
 if(link.version&&same(state,link.base))break
 const sent=clone(state),res=await call('diary',{method:'PUT',body:JSON.stringify({base:link.version,data:sent})})
 if(res.conflict){
 // Versão 0 indica que o diário não existe mais no servidor.
 if(!res.version)link.version=0
 remote=res;continue
 }
 link.version=res.version;link.base=sent;storeLink()
 if(same(state,sent))break
 remote=null
 }
 account.status='ok'
 return true
 }catch(e){
 if(e.expired)account.user=null
 account.status='pendente'
 return false
 }finally{
 syncing=false
 if(again&&!modal.open){again=false;queueSync()}
 }
}
const googleIcon='<svg aria-hidden="true" viewBox="0 0 48 48" width="19" height="19"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>'
function accountPanel(){
 const {user,login}=account
 if(user)return `<div class="accountBox"><strong>${esc(user.name||'Sua conta')}</strong><small>${esc(user.email)}</small><small>${account.status==='ok'?'Diário salvo na sua conta.':'Salvo neste aparelho. Vamos enviar para a conta quando houver conexão.'}</small></div>
 <div class="bottom"><button class="link" data-act="exportData">Baixar meus dados</button><button class="link" data-act="logout">Sair</button><button class="link" data-act="deleteAccount">Excluir conta</button></div>`
 return `<p class="help">${link&&login?'Entre de novo para voltar a sincronizar. ':''}As informações deste diário ficam só neste navegador.${login?' Entre com o Google para não perdê-las e usar em outros aparelhos.':''}</p>
 ${login?`<div class="actions"><button class="secondary" data-act="signIn">${googleIcon}Continuar com o Google</button></div>`:''}<div class="bottom"><button class="link" data-act="exportData">Baixar meus dados</button></div>`
}
// Link de afiliado. Só aparece quando o servidor informa o código e o produto tem marca.
// Fica fora do app instalado: a Amazon proíbe links em programas instaláveis sem aprovação dela.
function buyLink(p){
 if(!account.amazon||!p.brand||navigator.standalone||matchMedia('(display-mode: standalone)').matches)return ''
 const url='https://www.amazon.com.br/s?k='+encodeURIComponent(p.brand+' '+p.name)+'&tag='+encodeURIComponent(account.amazon)
 return `<div class="actions"><a class="secondary buy" href="${esc(url)}" target="_blank" rel="noopener nofollow sponsored">Procurar na Amazon</a></div><p class="help">Como participante do Programa de Associados da Amazon, sou remunerado pelas compras qualificadas efetuadas. Você não paga nada a mais por isso.</p>`
}
function signIn(){
 // O Google recusa o login dentro do navegador embutido de redes sociais.
 if(/Instagram|FBAN|FBAV/.test(navigator.userAgent)){pop('Abra no navegador','<p>O Google não permite entrar por aqui. Toque no menu do Instagram ou Facebook e escolha abrir no navegador.</p>');return}
 if(link){location.href='api/auth/google';return}
 pop('Salvar na sua conta',`<p>Seu diário passa a ficar guardado no nosso servidor e aparece em qualquer aparelho em que você entrar.</p>
 <form id="consent"><label class="agree"><input type="checkbox" required><span>Tenho 18 anos ou mais e concordo em guardar minha rotina, meus tipos de pele e cabelo e minhas anotações, que podem incluir dados de saúde, conforme a <a href="privacidade" target="_blank">política de privacidade</a>.</span></label>
 <div class="actions"><button type="button" class="secondary" data-act="close">Agora não</button><button class="primary">Continuar</button></div></form>`)
}
function exportData(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,1)],{type:'application/json'}));a.download='pele-em-dia-'+today()+'.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
function forget(){
 clearTimeout(syncTimer);again=false;account.user=null;link=null;state=seed();day=today()
 localStorage.removeItem(linkKey);localStorage.removeItem(db);go('home')
}
async function logout(){
 modal.close();clearTimeout(syncTimer)
 while(syncing)await new Promise(done=>setTimeout(done,100))
 if(!await sync()||!same(state,link.base)){toast('Ainda há registros por enviar. Tente sair quando a conexão voltar.');return}
 try{await call('logout',{method:'POST'});forget();toast('Você saiu da conta.')}catch{toast('Não foi possível sair agora. Tente de novo.')}
}
async function deleteAccount(){
 try{await call('account',{method:'DELETE'});forget();toast('Conta e registros excluídos.')}catch{modal.close();toast('Não foi possível excluir agora. Tente de novo.')}
}
document.addEventListener('click',e=>{
 const act=e.target.closest('[data-act]')?.dataset.act
 if(act==='signIn')signIn()
 if(act==='exportData')exportData()
 if(act==='logout')logout()
 if(act==='deleteAccount')pop('Excluir sua conta?','<p>Seu diário, sua rotina e seus produtos serão apagados da conta e deste navegador. Não dá para desfazer.</p><div class="actions"><button class="secondary" data-act="close">Cancelar</button><button class="primary" data-act="confirmDelete">Excluir tudo</button></div>')
 if(act==='confirmDelete')deleteAccount()
})
document.addEventListener('submit',e=>{if(e.target.id==='consent')location.href='api/auth/google?consent=1'})
modal.addEventListener('close',()=>{if(again)queueSync(0)})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)account.user?sync(true):account.api&&connect()})
addEventListener('online',()=>account.user?sync(true):connect())
// Outra aba do app gravou: esta aba passa a usar os mesmos dados.
addEventListener('storage',e=>{
 try{
 if(e.key===db){state=JSON.parse(e.newValue)||seed();if(!modal.open&&!document.activeElement?.closest('#journal'))draw()}
 if(e.key===linkKey){link=JSON.parse(e.newValue);if(!link)account.user=null}
 }catch{}
})
async function connect(){
 try{
 const res=await fetch('api/me')
 if(!res.ok)return
 const me=await res.json()
 Object.assign(account,{api:true,login:me.login,user:me.user,amazon:me.amazon})
 }catch{return}
 navigator.serviceWorker?.register('sw.js').catch(()=>{})
 if(!account.user)return
 if(link&&link.id!==account.user.id){link=null;state=seed();draw()}
 link??={id:account.user.id,version:0,base:null}
 await sync(true)
}
{
 const result=new URLSearchParams(location.search).get('conta')
 if(result)history.replaceState(null,'',location.pathname)
 connect().then(()=>{
 if(result==='ok'&&account.user)toast('Pronto! Seu diário está salvo na sua conta.')
 if(result==='erro')toast('Não foi possível entrar com o Google. Tente de novo.')
 // A conta antiga não existe mais: o que está no aparelho entra na conta nova, após novo consentimento.
 if(result==='consentimento'){link=null;localStorage.removeItem(linkKey);signIn()}
 })
}

// O que entra na rotina de cada dia, e a ficha de cada produto.
const everyDay=[0,1,2,3,4,5,6]
const placeOf=id=>find(id)?.area
// Cabelo que só aparece quando ela lava. Com `free`, o produto segue os próprios dias, como os do rosto.
const washes=id=>placeOf(id)==='Cabelo'&&!find(id).free
// Corpo desligado sai da rotina, mas os produtos e horários ficam guardados.
const bodyOff=()=>!!state.profile?.off?.includes('Corpo')
const bodyOn=()=>!bodyOff()&&state.plan.flat().some(id=>placeOf(id)==='Corpo')
// Em checks[dia].lava fica a lavagem combinada na hora: 0 de manhã, 1 à noite, -1 nenhuma.
// Sem isso, o cabelo segue os dias e o cronograma do perfil.
const washOn=d=>state.checks[d]?.lava
function planOn(i,d){
 const wd=weekDay(d),wash=washOn(d),off=bodyOff()
 const list=wash===i?[...state.plan[i].filter(id=>!washes(id)),...new Set(state.plan.flat().filter(washes))]:state.plan[i]
 return list.filter(id=>{
  const p=find(id)
  if(!p||off&&p.area==='Corpo')return false
  if(p.turn)return p.turn===treatmentOn(d)&&(p.area!=='Cabelo'||wash===undefined||wash===i)
  if(washes(id)&&wash!==undefined)return wash===i&&(!isWash(d)||!p.days||p.days.includes(wd))
  return !p.days||p.days.includes(wd)
 }).sort((a,b)=>byOrder(find(a),find(b)))
}
const sortPlan=()=>{state.plan=state.plan.map(l=>l.sort((a,b)=>byOrder(find(a),find(b))))}
const place=(i,id)=>{state.plan[i].push(id);sortPlan()}
function turnBody(on){
 const {off,...p}={...blank(),...state.profile}
 if(!on){state.profile={...p,off:['Corpo']};save();draw();return}
 const next={...p,area:withPlace(state.profile?.area,1)}
 if(state.plan.flat().some(id=>placeOf(id)==='Corpo')){state.profile=next;save();draw()}
 // O perfil de comparação é sem corpo, para as etapas dele entrarem de novo se tiverem sido tiradas.
 else retune(next,{...next,area:(next.area+1&~2)-1})
}
const daysLabel=p=>p.turn?'Dias de '+treatments[p.turn].name.toLowerCase():p.days?joinList(p.days.map(n=>weekdays[n])):'Todos os dias'
const paoOptions=[3,6,9,12,18,24,36]
function expiry(p){
 if(!p.opened||!p.pao)return ''
 const [y,m,d]=p.opened.split('-').map(Number),end=new Date(y,m-1+p.pao,1,12)
 // Um mês mais curto termina no último dia dele, em vez de avançar para o mês seguinte.
 end.setDate(Math.min(d,new Date(end.getFullYear(),end.getMonth()+1,0).getDate()))
 return key(end)
}
const daysUntil=d=>Math.round((dateObj(d)-dateObj(today()))/864e5)
const daysLeft=p=>expiry(p)?daysUntil(expiry(p)):Infinity
// Hora de repor: está acabando ou vence em até 30 dias.
const needsNew=p=>!!p.low||daysLeft(p)<=30
function tagOf(p){
 const left=daysLeft(p),text=left<0?'Venceu':left===0?'Vence hoje':left===1?'Vence amanhã':left<=30?`Vence em ${left} dias`:p.low?'Acabando':''
 return text?`<em class="tag ${left<0?'late':''}">${text}</em>`:''
}
let current=''
function openItem(id){current=id;drawItem()}
function drawItem(){
 const p=find(current),n=stepOf(p),wash=washes(current),example=isExample(p),days=dayFields(p,wash),inPlan=state.plan.map(l=>l.includes(current)),at=modal.open?modal.scrollTop:0,on=document.activeElement?.dataset.focus,more=$('dialog details')?.open
 pop(steps[n][2]||'Outro cuidado',`<div class="hero">${bottle(p)}<div><p>${esc(displayName(p))}</p>${tagOf(p)}${example?'':`<button class="quiet" data-act="photoItem" data-focus="photoItem">${photoOk(p)?'Trocar a foto':'Pôr uma foto'}</button>${photoOk(p)?'<button class="quiet" data-act="turnItem" data-focus="turnItem">Girar</button>':''}`}</div></div>
 ${example?`<p>${p.own?'Qual você usa?':'Este é só um exemplo. Qual você usa?'}</p>${shootButtons(current,`<button class="main soft" data-act="swap" data-id="${current}">Procurar pelo nome</button>`)}<h3>Como usar</h3>`:''}<p>${steps[n][5]}${p.brand?' Confira também o rótulo do seu produto.':''}</p>${example?adviceBlock(p):''}
 ${p.area==='Cabelo'&&!p.turn?`<div class="chips">${chip('Quando eu lavar','itemFree',!p.free,{n:0})}${chip('Em outros dias','itemFree',p.free,{n:1})}</div>`:''}
 ${wash?`<p class="help">${p.turn?'Aparece nos dias de '+treatments[p.turn].name.toLowerCase()+' do cronograma.':'Aparece quando você lava o cabelo.'}</p>`:`<div class="chips">${names.map((t,i)=>chip(t,'itemTurn',inPlan[i],{n:i},i?'moon':'sun')).join('')}</div>${inPlan.some(Boolean)?'':'<p class="help">Sem horário, ele fica guardado em Produtos.</p>'}${p.days?`<p class="help">Dias de uso: ${daysLabel(p)}.</p>`:''}`}
 ${example?`${days?`<details ${more?'open':''}><summary>Dias de uso</summary>${days}</details>`:''}<button class="quiet" data-act="itemDelete">Tirar da rotina</button>`
 :`${chipRow(p)}${buyLink(p)}<details ${more?'open':''}><summary>Dias e validade</summary>${days}${lifeFields(p)}${photoOk(p)?`<button class="quiet" data-act="photoOff">Voltar para a ${packOf(p)?'foto oficial':'ilustração'}</button>`:''}</details>
 <button class="main soft" data-act="swap" data-id="${current}">Trocar produto</button><button class="quiet" data-act="itemDelete">Excluir produto</button>`}`)
 modal.scrollTop=at;if(on)$(`dialog [data-focus="${on}"]`)?.focus({preventScroll:true})
}
const chipRow=p=>`<div class="chips">${chip('Está acabando','itemLow',p.low)}${needsNew(p)?'<button class="chip" data-act="itemNew" data-focus="itemNew">Abri um novo</button>':''}</div>`
function dayFields(p,wash){
 const mask=wash&&p.step==='Máscara capilar'&&state.profile?.washDays?.length
 return `${mask?`<h3>Tratamento</h3><div class="chips">${Object.entries(treatments).map(([k,t])=>chip(t.name,'itemMask',p.turn===k,{f:k})).join('')}</div>`:''}
 ${wash&&!state.profile?.washDays?.length||p.turn?'':`<h3>Dias de uso</h3><div class="week7">${weekdays.map((w,n)=>chip(w,'itemDay',(p.days||everyDay).includes(n),{n})).join('')}</div><p class="help">Ácidos, esfoliantes e máscaras podem não ser de uso diário. Confira o rótulo.</p>`}`
}
const lifeFields=p=>`<div class="split"><label>Aberto em<input type="date" id="opened" data-focus="opened" max="${today()}" value="${esc(p.opened)}"></label><label>Dura depois de aberto<select id="pao" data-focus="pao"><option value="">Não sei</option>${paoOptions.map(m=>`<option value="${m}" ${p.pao===m?'selected':''}>${m} meses</option>`).join('')}</select></label></div>
 <p class="help">${expiry(p)?'Use até '+shortDate(expiry(p))+'.':'Procure no rótulo o desenho de um pote aberto. O número, como 12M, indica os meses.'}</p>`
const changed=()=>{save();draw();drawItem()}
acts.item=({id})=>openItem(id)
acts.itemTurn=({n})=>{const l=state.plan[n];if(l.includes(current))state.plan[n]=l.filter(id=>id!==current);else place(n,current);changed()}
acts.itemFree=({n})=>{
 const p=find(current),{washDays=[],washAt=1}=state.profile||{}
 if(n===(p.free?1:0))return
 if(n){p.free=true;setDays(p,null)}
 else{delete p.free;setDays(p,washDays.length<7?[...washDays]:null);state.plan=state.plan.map(l=>l.filter(id=>id!==current));place(washAt,current)}
 changed()
}
acts.itemLow=()=>{const p=find(current);if(p.low)delete p.low;else p.low=true;changed()}
acts.itemNew=()=>{const p=find(current);delete p.low;p.opened=today();changed()}
acts.itemMask=({f})=>{const p=find(current);if(p.turn===f)delete p.turn;else{p.turn=f;delete p.days}changed()}
acts.itemDay=({n})=>{
 const p=find(current),days=new Set(p.days||everyDay)
 if(!days.delete(n))days.add(n)
 if(!days.size){toast('Deixe ao menos um dia. Para parar de usar, desmarque manhã e noite.');return}
 setDays(p,days.size<7?[...days].sort((a,b)=>a-b):null);changed()
}
acts.itemDelete=()=>{
 const p=find(current),before=clone({products:state.products,plan:state.plan})
 state.products=state.products.filter(x=>x.id!==current);state.plan=state.plan.map(l=>l.filter(id=>id!==current))
 modal.close();save();draw()
 toast(isExample(p)?'Saiu da rotina.':'Produto excluído.',()=>{Object.assign(state,before);save();draw()})
}
document.addEventListener('change',e=>{
 const {id,value}=e.target,p=find(current)
 if(!p||id!=='opened'&&id!=='pao')return
 if(id==='opened'&&value>today())return
 if(value)p[id]=id==='pao'?+value:value;else delete p[id]
 changed()
})

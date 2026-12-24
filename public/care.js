// Dias da semana e validade de cada produto.
const everyDay=[0,1,2,3,4,5,6]
// Etapas previstas para o dia. Sem `days`, o produto vale para todos os dias. Com `turn`, segue o cronograma capilar.
const planOn=(i,d)=>state.plan[i].filter(id=>{const p=find(id);return p&&(!p.days||p.days.includes(weekDay(d)))&&(!p.turn||p.turn===treatmentOn(d))})
function joinList(list){return list.length<2?list.join(''):list.slice(0,-1).join(', ')+' e '+list.at(-1)}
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
function expiryTag(p){
 const end=expiry(p)
 if(!end)return ''
 const left=daysUntil(end)
 if(left>30)return ''
 return `<em class="tag ${left<0?'late':''}">${left<0?'Validade vencida':left===0?'Vence hoje':left===1?'Vence amanhã':'Vence em '+left+' dias'}</em>`
}
const shortDate=d=>dateObj(d).toLocaleDateString('pt-BR',{day:'numeric',month:'short',year:'numeric'})
function careFields(p){
 const on=p?.days||everyDay
 return `<label id="turnPick" hidden>Tratamento no cronograma<select name="turn"><option value="">Nenhum, vou escolher os dias</option>${Object.entries(treatments).map(([k,t])=>`<option value="${k}" ${p?.turn===k?'selected':''}>${t.name}</option>`).join('')}</select></label>
 <fieldset id="dayPick"><legend>Dias de uso</legend><div class="dayChips">${weekdays.map((w,n)=>`<button type="button" data-act="useDay" data-n="${n}" class="chip ${on.includes(n)?'selected':''}" aria-pressed="${on.includes(n)}">${w}</button>`).join('')}</div><p class="help">Esfoliantes, máscaras e ácidos podem não ser de uso diário. Confira o rótulo.</p></fieldset>
 <details class="care" ${p?.opened||p?.pao?'open':''}><summary>Controlar validade</summary><div class="split"><label>Aberto em<input type="date" name="opened" max="${today()}" value="${esc(p?.opened)}"></label><label>Dura depois de aberto<select name="pao"><option value="">Não sei</option>${paoOptions.map(m=>`<option value="${m}" ${p?.pao===m?'selected':''}>${m} meses</option>`).join('')}</select></label></div><p class="help">Procure no rótulo o desenho de um pote aberto. O número, como 12M, indica os meses.</p></details>`
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-act=useDay]')
 if(!btn)return
 const on=btn.classList.toggle('selected')
 btn.setAttribute('aria-pressed',on)
})
// Máscaras capilares podem seguir o cronograma. Nesse caso, os dias saem dele.
function syncTurn(form){
 const field=form.querySelector('#turnPick'),{area,step,turn}=form.elements
 field.hidden=!(area.value==='Cabelo'&&step.value==='Máscara capilar'&&hasHair(state.profile?.area))
 form.querySelector('#dayPick').hidden=!field.hidden&&!!turn.value
}
// Lê os campos do formulário. Devolve null se nenhum dia ficou marcado.
function readCare(form,data){
 const life={...(data.opened&&{opened:data.opened}),...(data.pao&&{pao:+data.pao})}
 if(!form.querySelector('#turnPick').hidden&&data.turn)return {turn:data.turn,...life}
 const days=[...form.querySelectorAll('#dayPick .selected')].map(b=>+b.dataset.n)
 if(!days.length)return null
 return {...(days.length<7&&{days}),...life}
}

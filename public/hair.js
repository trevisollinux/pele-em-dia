// Cabelo: perguntas, cronograma capilar e página própria.
// O cronograma distribui três tratamentos nos dias de lavagem, em um ciclo de quatro semanas.
// Reconstrução (R) tem intervalo mínimo de 14 dias, porque proteína em excesso endurece o fio e favorece a quebra.
// Referência: https://elle.com.br/beleza/cronograma-capilar
const hairTypes=['Liso','Ondulado','Cacheado','Crespo','Não sei dizer']
const hairShapes=['Cai reto da raiz às pontas.','Forma ondas em S.','Forma cachos definidos, como molas.','Tem cachos bem fechados ou em zigue-zague.','Vamos sugerir uma rotina neutra.']
const scalps=['Normal','Oleosa','Seca ou sensível','Com caspa ou coceira','Não sei dizer']
const strandSigns=['Tem tintura, descoloração ou alisamento','Quebra ou estica como elástico','Ressecado ou opaco','Com frizz']
const treatments={
 H:{name:'Hidratação',mask:'Máscara de hidratação',gives:'Repõe água',when:'Para fios ásperos ou sem movimento.'},
 N:{name:'Nutrição',mask:'Máscara de nutrição',gives:'Repõe óleos',when:'Para fios opacos, com frizz ou pontas ressecadas.'},
 R:{name:'Reconstrução',mask:'Máscara de reconstrução',gives:'Repõe proteína',when:'Para fios com química, quebradiços ou elásticos. Se o cabelo ficar rígido, espace mais.'}
}
const hairDefaults={hair:4,scalp:4,strands:[],washDays:[0,3],washAt:1}
const monday=d=>shift(d,-weekDay(d))
// Quatro semanas para 1, 2 ou 3 tratamentos por semana. O ponto é uma lavagem simples.
function hairCycle(p){
 const strands=p.strands||[],damaged=strands.includes(0)||strands.includes(1),rich=strands.includes(2)||strands.includes(3)||[2,3].includes(p.hair)
 if(damaged)return {1:['H','N','H','R'],2:['HN','HR','HN','HR'],3:['HNH','HNR','HNH','HNR']}
 if(rich)return {1:['H','N','H','N'],2:['HN','HN','HN','HR'],3:['NHN','HNH','NHN','HNR']}
 return {1:['H','N','H','R'],2:['HN','H.','HN','HR'],3:['HNH','H.H','HNH','H.R']}
}
// Quem lava mais de três vezes por semana trata em três delas e faz lavagem simples nas outras.
function treatmentDays(washDays){
 const n=washDays.length
 return n<=3?washDays:[washDays[0],washDays[Math.floor(n/3)],washDays[Math.floor(2*n/3)]]
}
const isWash=d=>hasHair(state.profile?.area)&&state.profile.washDays.includes(weekDay(d))
// Devolve H, N ou R, "." para lavagem simples e null fora dos dias de lavagem.
function treatmentOn(d,p=state.profile){
 if(!hasHair(p?.area)||!p.washDays.includes(weekDay(d)))return null
 const days=treatmentDays(p.washDays),slot=days.indexOf(weekDay(d))
 if(slot<0)return '.'
 const week=Math.round((dateObj(monday(d))-dateObj(p.hairStart||monday(today())))/6048e5)
 return hairCycle(p)[days.length][(week%4+4)%4][slot]
}
function nextWash(from=today()){
 for(let n=0;n<8;n++)if(isWash(shift(from,n)))return shift(from,n)
 return ''
}
function hairPlan(p){
 const chemical=p.strands.includes(0)
 const shampoos=['Shampoo de uso frequente','Shampoo para raiz oleosa','Shampoo suave','Shampoo anticaspa','Shampoo suave']
 const finishers=['Leave-in leve','Creme leve para ondas','Creme para cachos','Creme para pentear','Leave-in']
 const make=(id,step,name,img,extra)=>({...product(id,step,name,img,'Cabelo'),...extra}),days=p.washDays.length<7?{days:p.washDays}:{}
 const turns=Object.values(hairCycle(p)[treatmentDays(p.washDays).length]).join('')
 return [
 make('shampoo','Shampoo',chemical&&[0,2,4].includes(p.scalp)?'Shampoo para cabelo com química':shampoos[p.scalp],9,days),
 ...['H','N','R'].filter(t=>turns.includes(t)).map(t=>make('mask'+t,'Máscara capilar',treatments[t].mask,10,{turn:t})),
 make('condition','Condicionador',chemical?'Condicionador para cabelo com química':'Condicionador de uso frequente',6,days),
 make('finish','Finalizador',finishers[p.hair],8,days)
 ]
}
const washLabel=p=>(p.washDays.length===7?'todos os dias':joinList(p.washDays.map(i=>weekdays[i])))+(p.washAt?', à noite':', de manhã')
function hairLines(p){
 const type=p.hair===4?'':hairTypes[p.hair].toLowerCase(),root=p.scalp===4?'':'raiz '+scalps[p.scalp].toLowerCase()
 return [['Cabelo',[type,root].filter(Boolean).join(', ')||'tipo indefinido'],p.strands?.length&&['Fios',joinList(p.strands.map(n=>['com química','quebradiços','ressecados','com frizz'][n]))],['Lavagem',washLabel(p)]].filter(Boolean)
}
const hairSummary=p=>hairLines(p).filter(([k])=>k!=='Lavagem').map(([k,v])=>k==='Fios'?'Fios '+v+'.':v[0].toUpperCase()+v.slice(1)+'.').join(' ')
const relativeDay=d=>d===today()?'Hoje':d===shift(today(),1)?'Amanhã':showDate(d,{weekday:'long',day:'numeric',month:'long'})
// Resumo da próxima lavagem na página da rotina.
function washLine(){
 const d=nextWash(day)
 if(!d||day<today())return ''
 const t=treatments[treatmentOn(d)]
 return `<button class="lineLink" data-act="hair"><span><b>${d===day?'Dia de lavar o cabelo':'Próxima lavagem: '+(d===shift(today(),1)?'amanhã':showDate(d,{weekday:'long'}).toLowerCase())}</b><small>${t?t.name+' · '+t.gives.toLowerCase():'Lavagem simples, sem máscara'}</small></span>${ic('right',18)}</button>`
}
function hairPage(){
 const p=state.profile
 if(!hasHair(p?.area))return mast('Cabelo','Um cronograma feito para o seu fio.')+`<div class="wrap body"><section class="label verde big"><h2>Monte seu cronograma capilar</h2><p>Conte como são seus fios e em que dias você lava. O app distribui hidratação, nutrição e reconstrução ao longo do mês.</p><button class="primary" data-act="quiz" data-f="hair">Montar meu cronograma</button></section>
 <h2 class="section">O que cada tratamento faz</h2>${legend()}${hairShelf()}</div>`
 const next=nextWash(),code=treatmentOn(next),t=treatments[code],start=monday(today())
 const steps=state.plan[p.washAt].map(find).filter(x=>x?.area==='Cabelo'&&planOn(p.washAt,next).includes(x.id))
 return mast('Cabelo',hairSummary(p),`<button class="onDark" data-act="quiz" data-f="hair">${ic('sliders',18)}Ajustar</button>`)+`<div class="wrap body">
 <section class="label turn${code==='.'?'S':code} big"><p class="over">Próxima lavagem · ${relativeDay(next).toLowerCase()}</p><h2>${t?t.name:'Lavagem simples'}</h2><p>${t?t.gives+'. '+t.when:'Só shampoo, condicionador e finalizador. Os fios também precisam de descanso entre as máscaras.'}</p>
 ${steps.length?`<ol>${steps.map(s=>`<li>${esc(s.step)}<small>${esc(displayName(s))}</small></li>`).join('')}</ol>`:''}</section>
 <h2 class="section">Seu cronograma</h2><p class="help">Lavagem ${washLabel(p)}. Marque as etapas em Rotina.</p>
 <div class="cycle">${[0,1,2,3].map(w=>{const from=shift(start,w*7);return `<div class="weekRow"><span>${w?dayMonth(from)+' a '+dayMonth(shift(from,6)):'Esta semana'}</span><ul>${p.washDays.map(n=>{const d=shift(from,n),c=treatmentOn(d),name=treatments[c]?.name||'Lavagem simples';return `<li class="${d<today()?'past':''}"><small>${weekdays[n]} ${dateObj(d).getDate()}</small><b class="chipTurn turn${c==='.'?'S':c}" title="${name}"><span aria-hidden="true">${c==='.'?'–':c}</span><span class="sr">${name}</span></b></li>`}).join('')}</ul></div>`}).join('')}</div>
 ${legend()}
 <p class="help">O intervalo da reconstrução é de pelo menos 14 dias, porque <a href="https://elle.com.br/beleza/cronograma-capilar" target="_blank" rel="noopener">proteína em excesso deixa o fio rígido e mais propenso a quebrar</a>. Queda, coceira ou descamação que não passam pedem um dermatologista.</p>${hairShelf()}</div>`
}
const dayMonth=d=>dateObj(d).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})
const legend=()=>`<dl class="legend">${Object.entries(treatments).map(([k,t])=>`<div><dt><b class="chipTurn turn${k}" aria-hidden="true">${k}</b>${t.name}</dt><dd>${t.gives}. ${t.when}</dd></div>`).join('')}</dl>`
function hairShelf(){
 const items=state.products.filter(p=>p.area==='Cabelo')
 return `<div class="sectionHead"><h2 class="section">Produtos de cabelo</h2><button class="secondary" data-act="new" data-f="Cabelo">${ic('plus',18)}Adicionar</button></div>${items.length?shelfGrid(items):'<p class="empty">Nenhum produto de cabelo ainda.</p>'}`
}
// Etapas do questionário que tratam do cabelo.
const hairQuiz={
 hair:{title:'Como é o seu cabelo?',help:'Pense nos fios secos, sem produto nem secador.'},
 scalp:{title:'E a raiz?',help:'Considere como o couro cabeludo fica um dia depois da lavagem.'},
 strands:{title:'O que você nota nos fios?',help:'Marque tudo o que combina. Isso define a dose de cada tratamento.'},
 wash:{title:'Quando você lava?',help:'Escolha os dias mais comuns da sua semana.'}
}
function hairQuestion(field){
 const pressed=(on,rest)=>`class="${rest} ${on?'selected':''}" aria-pressed="${on}"`
 if(field==='hair')return `<div class="options">${hairTypes.map((v,i)=>`<button data-act="answer" data-field="hair" data-n="${i}" ${pressed(q.hair===i,'option')}>${curl(i)}<span>${v}<small>${hairShapes[i]}</small></span></button>`).join('')}</div>`
 if(field==='scalp')return `<div class="options">${scalps.map((v,i)=>`<button data-act="answer" data-field="scalp" data-n="${i}" ${pressed(q.scalp===i,'option')}><span>${v}</span></button>`).join('')}</div>${q.scalp===3?'<div class="skinAlert"><p>Caspa ou coceira que não passam em algumas semanas merecem a avaliação de um dermatologista.</p></div>':''}`
 if(field==='strands')return `<div class="options">${strandSigns.map((v,i)=>`<button data-act="strand" data-n="${i}" ${pressed(q.strands.includes(i),'option')}><i class="box">${ic('check',16)}</i><span>${v}</span></button>`).join('')}</div><p class="help">Se nada disso acontece, é só continuar.</p>`
 return `<div class="dayChips">${weekdays.map((w,i)=>`<button data-act="washDay" data-n="${i}" ${pressed(q.washDays.includes(i),'chip')}>${w}</button>`).join('')}</div>
 <fieldset><legend>Em que horário?</legend><div class="chips">${names.map((v,i)=>`<button data-act="answer" data-field="washAt" data-n="${i}" ${pressed(q.washAt===i,'chip')}>${v}</button>`).join('')}</div></fieldset>`
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-act=strand],[data-act=washDay]')
 if(!btn)return
 const list=new Set(btn.dataset.act==='strand'?q.strands:q.washDays),n=+btn.dataset.n
 if(!list.delete(n))list.add(n)
 if(btn.dataset.act==='washDay'){
 if(!list.size){toast('Escolha pelo menos um dia.');return}
 q.washDays=[...list].sort()
 }else q.strands=[...list].sort()
 btn.classList.toggle('selected',list.has(n));btn.setAttribute('aria-pressed',list.has(n))
})

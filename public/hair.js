// Cabelo: perguntas e cronograma capilar.
// O cronograma distribui três tratamentos nos dias de lavagem, em um ciclo de quatro semanas.
// Reconstrução (R) tem intervalo mínimo de 14 dias, porque proteína em excesso endurece o fio e favorece a quebra.
// Referência: https://elle.com.br/beleza/cronograma-capilar
const hairTypes=['Liso','Ondulado','Cacheado','Crespo','Não sei dizer']
const scalps=['Normal','Oleosa','Seca ou sensível','Com caspa ou coceira','Não sei dizer']
const strandSigns=['Com tintura ou química','Quebradiços','Ressecados','Com frizz']
const treatments={
 H:{name:'Hidratação',mask:'Máscara de hidratação',gives:'Repõe água',when:'Para fios ásperos ou sem movimento.'},
 N:{name:'Nutrição',mask:'Máscara de nutrição',gives:'Repõe óleos',when:'Para fios opacos, com frizz ou pontas ressecadas.'},
 R:{name:'Reconstrução',mask:'Máscara de reconstrução',gives:'Repõe proteína',when:'Para fios com química, quebradiços ou elásticos. Se o cabelo ficar rígido, espace mais.'}
}
// Sem dias de lavagem, a pessoa marca na rotina quando for lavar.
const hairDefaults={hair:4,scalp:4,strands:[],washDays:[],washAt:1}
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
 const chemical=p.strands.includes(0),days=p.washDays.length<7?{days:p.washDays}:{}
 const shampoos=['Shampoo de uso frequente','Shampoo para raiz oleosa','Shampoo suave','Shampoo anticaspa','Shampoo suave']
 const finishers=['Leave-in leve','Creme leve para ondas','Creme para cachos','Creme para pentear','Leave-in']
 const make=(n,name,img,extra)=>({step:stepTypes[n],name,img,area:'Cabelo',...extra})
 const turns=p.washDays.length?Object.values(hairCycle(p)[treatmentDays(p.washDays).length]).join(''):''
 return [
  make(11,chemical&&[0,2,4].includes(p.scalp)?'Shampoo para cabelo com química':shampoos[p.scalp],9,days),
  ...['H','N','R'].filter(t=>turns.includes(t)).map(t=>make(13,treatments[t].mask,10,{turn:t})),
  make(12,chemical?'Condicionador para cabelo com química':'Condicionador de uso frequente',6,days),
  make(14,finishers[p.hair],8,days)
 ]
}
const washLabel=p=>!p.washDays.length?'Sem dia fixo':(p.washDays.length===7?'Todos os dias':joinList(p.washDays.map(i=>weekdays[i])))+(p.washAt?', à noite':', de manhã')
const hairLabel=p=>!hasHair(p?.area)?'Montar o cronograma capilar':[p.hair<4&&hairTypes[p.hair],washLabel(p)].filter(Boolean).join(' · ')
const relativeDay=d=>d===today()?'Hoje':d===shift(today(),1)?'Amanhã':showDate(d,{weekday:'long',day:'numeric',month:'long'})
const dayMonth=d=>dateObj(d).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})
const turnName=c=>treatments[c]?.name||'Lavagem simples'
const turnChip=c=>`<b class="turn turn${c==='.'?'S':c}" title="${turnName(c)}"><span aria-hidden="true">${c==='.'?'–':c}</span><span class="sr">${turnName(c)}</span></b>`
// Página do cabelo. Cada toque já vale, e o cronograma aparece assim que houver um dia de lavagem.
function hairPage(){
 const on=hasHair(state.profile?.area),p=on?{...hairDefaults,...state.profile}:hairDefaults,start=monday(today())
 const ask=(title,field,list,multi)=>`<h2>${title}</h2><div class="chips">${list.map((t,n)=>t&&chip(t,'hairSet',on&&(multi?p[field].includes(n):p[field]===n),{f:field,n})).join('')}</div>`
 const next=nextWash(),code=next&&treatmentOn(next),t=treatments[code]
 return `${subHead('Meu cabelo')}
 <section class="card block">${ask('Como são os fios?','hair',hairTypes.slice(0,4))}${ask('E a raiz?','scalp',scalps.slice(0,4))}${ask('O que você nota neles?','strands',strandSigns,true)}
 ${p.scalp===3?'<p class="help">Caspa ou coceira que não passam em algumas semanas pedem um dermatologista.</p>':''}</section>
 <section class="card block"><h2>Em que dias você lava?</h2><div class="week7">${weekdays.map((w,n)=>chip(w,'hairSet',p.washDays.includes(n),{f:'washDays',n})).join('')}</div>
 ${p.washDays.length?`<div class="chips">${names.map((w,n)=>chip(w,'hairSet',p.washAt===n,{f:'washAt',n})).join('')}</div>`:'<p class="help">Sem dia fixo? Toque em “Lavar o cabelo” na rotina quando for lavar.</p>'}</section>
 ${next?`<section class="card block"><h2>Cronograma capilar</h2><p><b>${relativeDay(next)}: ${turnName(code).toLowerCase()}.</b> ${t?t.gives+'. '+t.when:'Só shampoo, condicionador e finalizador.'}</p>${t?adviceTurn(code):''}
 <div class="cycle">${[0,1,2,3].map(w=>{const from=shift(start,w*7);return `<div><span>${w?dayMonth(from)+' a '+dayMonth(shift(from,6)):'Esta semana'}</span><ul>${p.washDays.map(n=>{const d=shift(from,n);return `<li class="${d<today()?'past':''}"><small>${weekdays[n]}</small>${turnChip(treatmentOn(d))}</li>`}).join('')}</ul></div>`}).join('')}</div>
 <dl class="legend">${Object.entries(treatments).map(([k,t])=>`<div><dt>${turnChip(k)}${t.name}</dt><dd>${t.gives}. ${t.when} <button class="quiet" data-act="adviceStep" data-n="13" data-f="${k}" aria-label="Ver máscaras de ${t.name.toLowerCase()}">Ver máscaras</button></dd></div>`).join('')}</dl>
 <p class="help">A reconstrução tem intervalo de pelo menos 14 dias, porque <a href="https://elle.com.br/beleza/cronograma-capilar" target="_blank" rel="noopener">proteína em excesso deixa o fio rígido e fácil de quebrar</a>. Queda, coceira ou descamação que não passam pedem um dermatologista.</p></section>`:''}${on?`<section class="card block">${adviceCard('Cabelo')}</section>`:''}`
}
acts.hairSet=({f,n})=>{
 const p={...blank(),...state.profile},next={...p,area:withPlace(state.profile?.area,2)}
 if(Array.isArray(p[f])){const s=new Set(p[f]);if(!s.delete(n))s.add(n);next[f]=[...s].sort((a,b)=>a-b)}
 // Tocar de novo na opção marcada desmarca.
 else next[f]=hasHair(state.profile?.area)&&p[f]===n&&f!=='washAt'?4:n
 next.hairStart=state.profile?.hairStart||monday(today())
 retune(next)
}

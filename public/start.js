// Primeira visita: uma tela só, com o tipo de pele do rosto, do corpo e das costas, o de cabelo e a barba. As respostas montam a rotina.
// Aparece no lugar da Rotina enquanto o diário estiver intocado. As respostas só valem no fim.
const skipKey=db+'.inicio'
const freshIntro=()=>({open:-1,skin:null,bodySkin:null,hair:null,beard:null,backSkin:null,washDays:[],washAt:1})
let intro=freshIntro()
// Na volta do login, espera o diário da conta chegar antes de tratar a pessoa como nova.
let arriving=/[?&]conta=ok\b/.test(location.search)
const isNew=()=>!arriving&&!localStorage.getItem(skipKey)&&same(state,seed())

// Uma entrada para cada item de `places`. O nome do tipo vem antes, e a descrição ajuda quem não sabe o seu.
// A ordem dos tipos é a de `skins`, `bodySkins`, `hairTypes`, `beardTypes` e `backTypes`.
const unsure=['Não sei dizer','Começamos pelo básico']
const introAsk=[
 {f:'skin',ask:'Escolha o tipo de pele',list:[['Normal','Confortável o dia todo'],['Seca','Repuxa ou fica áspera'],['Mista','Brilha só na testa e no nariz'],['Oleosa','Brilha no rosto quase todo'],['Sensível','Arde ou coça com cosméticos'],unsure]},
 {f:'bodySkin',ask:'Escolha o tipo de pele',list:[['Normal','Confortável, mesmo sem creme'],['Seca','Repuxa um pouco depois do banho'],['Muito seca','Fica áspera ou esbranquiçada'],['Oleosa','Oleosidade nas costas ou no peito'],['Sensível','Arde ou coça com sabonete'],unsure]},
 {f:'hair',ask:'Escolha o tipo de fio',list:hairTypes.map(t=>[t])},
 {f:'beard',ask:'Diga como você usa',list:beardTypes},
 {f:'backSkin',ask:'Escolha o tipo de pele',list:backTypes}
]
const introCare=()=>introAsk.map(({f})=>intro[f]!=null)
function startPage(){
 const care=introCare()
 const area=({f,ask,list},n)=>{
  const v=intro[f],open=intro.open===n,said=v==null?ask:v===list.length-1||n>1?list[v][0]:'Pele '+list[v][0].toLowerCase()
  return `<li><button class="row" data-act="introOpen" data-n="${n}" data-focus="area${n}" aria-expanded="${open}">${bottle({img:[2,12,9,7,8][n],area:places[n]})}<span class="text"><b>${places[n]}</b><small>${said}</small></span>${care[n]?`<span class="done">${slice()}</span>`:ic('down',22)}</button>
  ${open?`<ul class="types" aria-label="${places[n]}: ${ask.toLowerCase()}">${list.map(([t,s],i)=>`<li><button class="row plain" data-act="introPick" data-f="${f}" data-n="${i}" aria-pressed="${v===i}"><span class="text"><b>${t}</b>${s?`<small>${s}</small>`:''}</span>${v===i?ic('check',20):''}</button></li>`).join('')}${care[n]?`<li><button class="quiet" data-act="introDrop" data-f="${f}">Deixar ${['o','o','o','a','as'][n]} ${places[n].toLowerCase()} de fora</button></li>`:''}</ul>`:''}
  ${n===2&&care[2]&&!open?`<div class="days"><h2>Em que dias você lava?</h2><div class="week7">${weekdays.map((t,d)=>chip(t,'introWash',intro.washDays.includes(d),{f:'washDays',n:d})).join('')}</div>
  ${intro.washDays.length?`<div class="chips">${names.map((t,i)=>chip(t,'introWash',intro.washAt===i,{f:'washAt',n:i})).join('')}</div>`:'<p class="help">Sem dia fixo? Deixe em branco.</p>'}</div>`:''}</li>`
 }
 return `<header class="ask"><p class="brand">Pele em Dia</p><h1 tabindex="-1">Do que você quer cuidar?</h1><p>Diga o tipo e o app monta a sua rotina, de manhã e à noite. Sem cadastro.</p></header>
 <ul class="card list">${shelf.map(a=>places.indexOf(a)).map(n=>area(introAsk[n],n)).join('')}</ul>
 <button class="main" data-act="introDone" ${care.some(Boolean)?'':'disabled'}>Ver minha rotina</button>
 <div class="pair">${account.login&&!account.user?'<button class="quiet" data-act="haveAccount">Já tenho conta</button>':''}<button class="quiet" data-act="introSkip">Pular</button></div>`
}
// Depois de abrir ou fechar uma lista, a parte tocada continua à vista.
const drawArea=n=>{draw();const row=$(`[data-focus="area${n}"]`);row.focus({preventScroll:true});row.parentElement.scrollIntoView({block:'nearest'})}
acts.introOpen=({n})=>{intro.open=intro.open===n?-1:n;drawArea(n)}
acts.introPick=({f,n})=>{const at=intro.open;intro[f]=n;intro.open=-1;drawArea(at)}
acts.introDrop=({f})=>{const at=intro.open;intro[f]=null;intro.open=-1;drawArea(at)}
acts.introWash=({f,n})=>{
 if(f==='washAt')intro.washAt=n
 else intro.washDays=(intro.washDays.includes(n)?intro.washDays.filter(d=>d!==n):[...intro.washDays,n]).sort((a,b)=>a-b)
 draw()
}
acts.introSkip=()=>{try{localStorage.setItem(skipKey,'1')}catch{};go('home')}
// Quem já tem conta entra direto. Se ela não existir, o servidor devolve ao pedido de consentimento.
acts.haveAccount=()=>{if(embedded)acts.signIn();else location.href='api/auth/google'}

acts.introDone=()=>{
 const care=introCare(),{skin,bodySkin,hair,beard,backSkin,washDays,washAt}=intro
 retune({...blank(),area:care.reduce((sum,on,n)=>sum+(on?1<<n:0),-1),...(care[0]&&{skin}),...(care[1]&&{bodySkin}),...(care[2]&&{hair,washDays,washAt,hairStart:monday(today())}),...(care[3]&&{beard}),...(care[4]&&{backSkin})})
 intro=freshIntro();go('home')
 // O que foi montado e o que ela precisa saber para começar.
 const now=planOn(shown,day),first=find(now.find(id=>placeOf(id)==='Rosto')||now[0]||state.plan.flat()[0])
 const fits=['com produtos suaves','com limpeza suave e creme nutritivo','com texturas leves','com texturas leves','sem fragrância'],known=care[0]&&skin<5
 pop('Sua rotina está pronta',`<p>${known?`Feita para pele ${skins[skin].toLowerCase()}, ${fits[skin]}.`:care[0]?'Ela começa pelo básico: lavar, hidratar e proteger do sol.':`Feita para ${joinList([care[1]&&'o corpo',care[4]&&'as costas',care[2]&&'o cabelo',care[3]&&'a barba'].filter(Boolean))}.`}</p>
 <p>Não precisa comprar nada: os produtos da lista são só exemplos. <b>Toque em um para pôr o que você já usa.</b></p>
 ${first?`<button class="row try" data-act="item" data-id="${first.id}">${bottle(first)}${careText(first)}</button>`:''}
 <p>Usa mais alguma coisa? Toque em “Incluir etapa”, no fim da lista.</p>${care[2]?`<p>${washDays.length?'O cabelo aparece nos dias de lavar. O cronograma capilar fica em Perfil.':'Vai lavar o cabelo? Toque em “Lavar o cabelo” na rotina.'}</p>`:''}
 ${known?'<p class="help">O tipo de pele é uma estimativa, sem valor diagnóstico.</p>':''}
 <button class="main" data-act="close">Começar</button><button class="quiet" data-act="photo">Achar meus produtos pela foto</button>${care[0]&&!known?'<button class="quiet" data-act="skinTest" data-f="skin">Descobrir meu tipo de pele</button>':''}`)
}

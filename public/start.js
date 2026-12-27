// Primeira visita: de duas a quatro perguntas, que montam a rotina.
// Aparece no lugar da Rotina enquanto o diário estiver intocado. As respostas só valem no fim.
const skipKey=db+'.inicio'
const freshIntro=()=>({at:0,care:[true,false,false],skin:null,bodySkin:null,hair:4,washDays:[],washAt:1})
let intro=freshIntro()
// Na volta do login, espera o diário da conta chegar antes de tratar a pessoa como nova.
let arriving=/[?&]conta=ok\b/.test(location.search)
const isNew=()=>!arriving&&!localStorage.getItem(skipKey)&&same(state,seed())

// A pergunta é sobre o que ela sente. O nome do tipo vem embaixo, para quem já sabe o seu. A ordem é a de `skins` e `bodySkins`.
const introAsk={
 skin:['Como é a pele do rosto?',[['Confortável','Pele normal'],['Repuxa ou fica áspero','Pele seca'],['Brilha na testa e no nariz','Pele mista'],['Brilha quase todo','Pele oleosa'],['Arde ou coça com cosméticos','Pele sensível'],['Não sei dizer']]],
 bodySkin:['Como é a pele do corpo?',[['Confortável','Pele normal'],['Repuxa um pouco','Pele seca'],['Fica áspera ou esbranquiçada','Pele muito seca'],['Oleosa nas costas ou no peito','Pele oleosa'],['Arde ou coça com sabonete','Pele sensível'],['Não sei dizer']]]
}
const introSteps=()=>['care',...['skin','bodySkin','hair'].filter((_,n)=>intro.care[n])]
function startPage(){
 const list=introSteps(),at=Math.min(intro.at,list.length-1),kind=list[at]
 const next=(off='')=>`<button class="main" data-act="introNext" data-focus="introNext" ${off}>${at<list.length-1?'Continuar':'Ver minha rotina'}</button>`
 // A primeira pergunta é também a apresentação: marcar o que se quer cuidar é o mesmo gesto da rotina.
 if(kind==='care')return `<header class="ask"><p class="brand">Pele em Dia</p><h1 tabindex="-1">Do que você quer cuidar?</h1><p>O app monta a sua rotina, de manhã e à noite. Sem cadastro.</p></header>
 <ul class="card list">${places.map((t,n)=>`<li><button class="row" role="checkbox" aria-checked="${intro.care[n]}" data-act="introCare" data-n="${n}" data-focus="care${n}">${bottle({img:[2,12,9][n],area:t})}<span class="text"><b>${t}</b></span><span class="mark">${intro.care[n]?slice():''}</span></button></li>`).join('')}</ul>${next(intro.care.some(Boolean)?'':'disabled')}
 <div class="pair">${account.login&&!account.user?'<button class="quiet" data-act="haveAccount">Já tenho conta</button>':''}<button class="quiet" data-act="introSkip">Pular</button></div>`
 const head=title=>`<header class="ask"><button class="back" data-act="introBack" aria-label="Voltar">${ic('left',26)}</button><p class="count">Pergunta ${at+1} de ${list.length}</p><h1 tabindex="-1">${title}</h1></header>`
 if(kind==='hair')return `${head('Como é o seu cabelo?')}<section class="card block"><h2>Os fios</h2><div class="chips">${hairTypes.slice(0,4).map((t,n)=>chip(t,'introHair',intro.hair===n,{f:'hair',n})).join('')}</div>
 <h2>Em que dias você lava?</h2><div class="week7">${weekdays.map((t,n)=>chip(t,'introHair',intro.washDays.includes(n),{f:'washDays',n})).join('')}</div>
 ${intro.washDays.length?`<div class="chips">${names.map((t,n)=>chip(t,'introHair',intro.washAt===n,{f:'washAt',n})).join('')}</div>`:'<p class="help">Sem dia fixo? Deixe em branco.</p>'}</section>${next()}`
 const [title,options]=introAsk[kind]
 return `${head(title)}<ul class="card list">${options.map(([t,s],n)=>`<li><button class="row plain" data-act="introPick" data-f="${kind}" data-n="${n}" aria-pressed="${intro[kind]===n}"><span class="text"><b>${t}</b>${s?`<small>${s}</small>`:''}</span>${ic(intro[kind]===n?'check':'right',20)}</button></li>`).join('')}</ul>`
}
acts.introNext=()=>{
 if(intro.at>=introSteps().length-1)return finishIntro()
 intro.at++
 // Cada pergunta entra no histórico, para o botão de voltar do celular retornar à anterior.
 history.pushState({page:'home',intro:intro.at,depth:(history.state?.depth||0)+1},'')
 draw(true);$('h1').focus({preventScroll:true})
}
acts.introBack=()=>history.back()
acts.introCare=({n})=>{intro.care[n]=!intro.care[n];draw()}
acts.introPick=({f,n})=>{intro[f]=n;acts.introNext()}
acts.introHair=({f,n})=>{
 if(f==='washDays')intro.washDays=(intro.washDays.includes(n)?intro.washDays.filter(d=>d!==n):[...intro.washDays,n]).sort((a,b)=>a-b)
 else intro[f]=intro[f]===n&&f==='hair'?4:n
 draw()
}
acts.introSkip=()=>{try{localStorage.setItem(skipKey,'1')}catch{};go('home')}
// Quem já tem conta entra direto. Se ela não existir, o servidor devolve ao pedido de consentimento.
acts.haveAccount=()=>{if(embedded)acts.signIn();else location.href='api/auth/google'}

function finishIntro(){
 const {care,skin,bodySkin,hair,washDays,washAt}=intro
 retune({...blank(),area:care.reduce((sum,on,n)=>sum+(on?1<<n:0),-1),...(care[0]&&{skin}),...(care[1]&&{bodySkin}),...(care[2]&&{hair,washDays,washAt,hairStart:monday(today())})})
 intro=freshIntro();go('home')
 // O que foi montado e o que ela precisa saber para começar.
 const fits=['com produtos suaves','com limpeza suave e creme nutritivo','com texturas leves','com texturas leves','sem fragrância'],known=care[0]&&skin<5
 pop('Sua rotina está pronta',`<p>${known?`Feita para pele ${skins[skin].toLowerCase()}, ${fits[skin]}.`:care[0]?'Ela começa pelo básico: lavar, hidratar e proteger do sol.':`Feita para ${joinList([care[1]&&'o corpo',care[2]&&'o cabelo'].filter(Boolean))}.`}</p>
 <p><b>Não precisa comprar nada.</b> Use o que você já tem e, em Produtos, troque os exemplos pelos seus.</p>${care[2]?`<p>${washDays.length?'O cabelo aparece nos dias de lavar. O cronograma capilar fica em Perfil.':'Vai lavar o cabelo? Toque em “Lavar o cabelo” na rotina.'}</p>`:''}
 ${known?'<p class="help">O tipo de pele é uma estimativa, sem valor diagnóstico.</p>':''}
 <button class="main" data-act="close">Começar</button>${care[0]&&!known?'<button class="quiet" data-act="skinTest" data-f="skin">Descobrir meu tipo de pele</button>':''}`)
}

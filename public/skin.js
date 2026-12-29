// Tipo de pele do rosto e do corpo, perguntados separadamente. As respostas individuais não são guardadas.
// "Mista" descreve a zona T do rosto, por isso não aparece nas opções do corpo.
const skins=['Normal','Seca','Mista','Oleosa','Sensível','Não sei dizer']
const bodySkins=['Normal','Seca','Muito seca ou áspera','Com oleosidade ou espinhas','Sensível','Não sei dizer']
const skinParts={
 skin:{
 list:skins,sensitive:'sensitive',title:'Como é a pele do seu rosto?',test:'Pele do rosto',found:'Seu rosto tem tendência a pele ',
 questions:[
 ['Como você sente o rosto depois de lavar?',['Confortável, sem repuxar','Repuxando ou áspero','Bochechas secas, mas testa e nariz oleosos','A oleosidade volta logo em quase toda a pele','Não percebi um padrão']],
 ['Ao longo do dia, onde aparece brilho?',['Quase não aparece e a pele fica confortável','Não aparece e a pele fica seca','Na testa, no nariz e no queixo, com bochechas mais secas','Na maior parte do rosto','Varia muito ou não reparei']],
 ['O que mais combina com seu rosto na maioria dos dias?',['Textura uniforme, sem incômodo','Áspero ou com descamação','Algumas partes oleosas e outras ressecadas','Oleosidade frequente em quase todo o rosto','Nenhuma dessas descrições']],
 ['A pele do rosto costuma arder com cosméticos comuns?',['Raramente ou nunca','Sim, com vários produtos diferentes','Não sei ou só aconteceu uma vez']]],
 notes:['Você descreveu um rosto geralmente confortável, sem excesso de brilho ou ressecamento.','O repuxamento e a textura áspera apareceram com frequência nas respostas.','A combinação de oleosidade na zona T e ressecamento nas bochechas sugere pele mista.','O brilho e a oleosidade foram frequentes em quase todo o rosto.']
 },
 bodySkin:{
 list:bodySkins,sensitive:'bodySensitive',title:'E a pele do seu corpo?',test:'Pele do corpo',found:'Seu corpo tem tendência a pele ',
 questions:[
 ['Depois do banho, sem hidratante, como fica a pele do corpo?',['Confortável, sem repuxar','Repuxa um pouco, mais nas pernas e nos braços','Repuxa muito, fica esbranquiçada ou descama','Confortável, mas costas ou peito ficam oleosos','Não percebi um padrão']],
 ['Ao longo do dia, como ficam suas costas e seu peito?',['Sem oleosidade nem ressecamento','Um pouco secos','Muito secos ou ásperos','Oleosos, às vezes com cravos ou espinhas','Varia muito ou não reparei']],
 ['E as pernas, os cotovelos e os joelhos?',['Macios, mesmo sem hidratante','Secos, mas melhoram com hidratante','Ásperos, mesmo com hidratante','Quase nunca ressecam','Nenhuma dessas descrições']],
 ['A pele do corpo costuma arder ou coçar com sabonetes e cremes comuns?',['Raramente ou nunca','Sim, com vários produtos diferentes','Não sei ou só aconteceu uma vez']]],
 notes:['Você descreveu uma pele do corpo geralmente confortável, sem ressecamento ou oleosidade.','O ressecamento apareceu com frequência, principalmente depois do banho.','A pele repuxa bastante ou continua áspera mesmo com hidratante. Um creme mais encorpado, de manhã e à noite, costuma ajudar.','A oleosidade apareceu mais nas costas ou no peito. Texturas leves costumam ser mais confortáveis.']
 }
}
let answers=[],stepQuiz=0,part='skin'
function skinResult(a){
 const score=[0,0,0,0]
 a.slice(0,3).forEach(v=>{if(v>=0&&v<4)score[v]++})
 const best=Math.max(...score)
 let skin=best>=2?score.indexOf(best):5
 // No corpo, "seca" e "muito seca" são graus da mesma característica.
 if(part==='bodySkin'&&skin===5&&score[1]+score[2]>=2)skin=1
 return {skin,sensitive:a[3]===1}
}
// Atualiza perfis gravados por versões anteriores.
function upgradeProfile(p){
 if(!p)return p
 // A primeira versão do cabelo guardava só a curvatura e os dias de lavagem.
 if(hasHair(p.area)&&!p.strands)p={...hairDefaults,washDays:[0,3],...p,hairStart:monday(today())}
 // "Cuidado suave" era uma das prioridades. Virou a preferência por produtos sem fragrância.
 if(p.goal===2)p={...p,goal:0,gentle:true}
 // Havia um só tipo de pele. Se era só do corpo, ele passa para o campo do corpo.
 if(p.area===1&&p.bodySkin==null){
 const {skin,sensitive,...rest}=p
 p={...rest,skin:null,sensitive:false,bodySkin:skin===2?5:skin??5,bodySensitive:!!sensitive}
 }
 return p
}
// As dicas de pele seguem a Academia Americana de Dermatologia (AAD).
const aad='https://www.aad.org/public/everyday-care/skin-care-basics/'
const skinInfo={
 Rosto:{key:'skin',sensitive:'sensitive',types:[
 ['Confortável, sem excesso de brilho nem ressecamento.',['Limpe de manhã e à noite com um produto suave.','Hidrate com a pele ainda úmida.','Use protetor solar com FPS 30 ou mais.'],'care/skin-care-budget'],
 ['Pode repuxar, descamar ou ficar áspera.',['Prefira creme a loção e passe com a pele ainda úmida.','Procure glicerina, ácido hialurônico ou manteiga de karité no rótulo.','Evite álcool e fragrância.'],'dry/dermatologists-tips-relieve-dry-skin'],
 ['Mais oleosa na testa, no nariz e no queixo, mais seca nas bochechas.',['Procure “não comedogênico” no rótulo.','Hidrate com a pele ainda úmida e reforce onde repuxa.','Use protetor solar com FPS 30 ou mais.'],'care/skin-care-budget'],
 ['Brilha em quase todo o rosto.',['Limpe até duas vezes por dia e depois de suar, sem esfregar.','Hidrate depois de limpar, mesmo com a pele oleosa.','Procure “oil-free” e “não comedogênico” no rótulo.'],'dry/oily-skin'],
 ['Pode arder ou coçar com produtos comuns.',['Prefira produtos sem fragrância e sem álcool.','Lave com água morna, sem esfregar.','Usar poucos produtos ajuda a evitar irritação.'],'care/skin-care-budget'],
 ['Ainda sem um padrão claro. Observe por alguns dias e responda de novo.',['Comece com limpeza suave, hidratante e protetor solar.','Usar poucos produtos facilita perceber o que muda.'],'care/skin-care-budget']]},
 Corpo:{key:'bodySkin',sensitive:'bodySensitive',types:[
 ['Confortável, mesmo sem hidratante.',['Prefira banho morno e curto.','Hidrate com a pele ainda úmida.','Passe protetor solar na pele que a roupa não cobre.'],'care/skin-care-budget'],
 ['Repuxa ou fica esbranquiçada, principalmente depois do banho.',['Tome banho morno de 5 a 10 minutos.','Passe creme, em vez de loção, com a pele ainda úmida.','Evite sabonete desodorante e fragrância.'],'dry/dermatologists-tips-relieve-dry-skin'],
 ['Áspera ou descamando, mesmo com hidratante.',['Tome banho morno de 5 a 10 minutos.','Passe creme ou pomada várias vezes ao dia.','Se não melhorar ou arder com o hidratante, procure um dermatologista.'],'dry/dermatologists-tips-relieve-dry-skin'],
 ['Mais oleosa ou com espinhas, em geral nas costas e no peito.',['Lave depois de suar, sem esfregar.','Procure “oil-free” e “não comedogênico” no rótulo.','Se as espinhas incomodam ou doem, procure um dermatologista.'],'dry/oily-skin'],
 ['Pode arder ou coçar com sabonetes e cremes comuns.',['Prefira produtos sem fragrância.','Evite sabonete desodorante e água muito quente.','Se o incômodo continuar, procure um dermatologista.'],'dry/dermatologists-tips-relieve-dry-skin'],
 ['Ainda sem um padrão claro. Observe por alguns dias e responda de novo.',['Prefira banho morno e curto.','Hidrate com a pele ainda úmida.'],'care/skin-care-budget']]}
}
// Página da pele. Cada toque já ajusta as sugestões da rotina.
const goals=['Essencial','Completa']
const skinPick=['Normal','Seca','Mista','Oleosa','Sensível'],bodyPick=['Normal','Seca','Muito seca','Oleosa','Sensível']
const skinLabel=p=>{const v=p?.skin;return v==null?'Contar como é a minha pele':v===5?'Rosto sem tipo definido':'Rosto: '+skins[v].toLowerCase()}
function skinCard(area,title){
 const info=skinInfo[area],p=state.profile,v=p?.[info.key],[about,tips,page]=info.types[v]||[]
 return `<section class="card block"><h2>${title}</h2><div class="chips">${(area==='Corpo'?bodyPick:skinPick).map((t,n)=>chip(t,'skinSet',v===n,{f:info.key,n})).join('')}</div>
 <button class="quiet" data-act="skinTest" data-f="${info.key}">${v===5?'Responder de novo':'Não sei dizer'}</button>
 ${about?`<p>${about}${p[info.sensitive]&&v!==4?' Há também sinais de sensibilidade.':''}</p><ul class="tips">${tips.map(t=>`<li>${t}</li>`).join('')}</ul><p class="help">Dicas gerais da <a href="${aad+page}" target="_blank" rel="noopener">Academia Americana de Dermatologia</a>, em inglês. Não substituem uma consulta.</p>${adviceCard(area)}`:''}</section>`
}
function skinPage(){
 const p=state.profile
 return `${subHead('Minha pele')}${skinCard('Rosto','Como é a pele do rosto?')}${bodyOn()?skinCard('Corpo','E a pele do corpo?'):''}
 <section class="card block"><h2>Tamanho da rotina</h2><div class="chips">${goals.map((t,n)=>chip(t,'goalSet',(p?.goal||0)===n,{n})).join('')}</div>
 <p class="help">${p?.goal?'Lavar, hidratar e proteger, mais sérum, creme para os olhos e uma máscara por semana.':'Lavar, hidratar e proteger do sol. Mais etapas não significam pele melhor.'}</p>
 <div class="chips">${chip('Sem fragrância','gentleSet',p?.gentle)}</div></section>
 <p class="help pad">Aqui mudam só as sugestões. Os seus produtos ficam como estão.</p>`
}
const setSkin=(field,n,sensitive=false)=>{
 const p={...blank(),...state.profile},i=field==='skin'?0:1
 retune({...p,area:withPlace(state.profile?.area,i),[field]:n,[skinParts[field].sensitive]:sensitive})
}
acts.skinSet=({f,n})=>setSkin(f,state.profile?.[f]===n?null:n)
acts.goalSet=({n})=>retune({...blank(),...state.profile,goal:n})
acts.gentleSet=()=>{const {gentle,...p}={...blank(),...state.profile};retune(gentle?p:{...p,gentle:true})}
// Quatro perguntas para quem não sabe o tipo de pele.
acts.skinTest=({f})=>{part=f;answers=[];stepQuiz=0;skinQuiz()}
acts.skinChoice=({n})=>{answers[stepQuiz]=n;stepQuiz++;skinQuiz()}
acts.prevSkin=()=>{if(stepQuiz)stepQuiz--;skinQuiz()}
acts.acceptSkin=()=>{const r=skinResult(answers);modal.close();setSkin(part,r.skin,r.sensitive)}
function skinQuiz(){
 const {questions,notes,list,found}=skinParts[part]
 if(stepQuiz===4){
  const r=skinResult(answers)
  pop(r.skin===5?'Sem um padrão claro':found+list[r.skin].toLowerCase(),`<p>${notes[r.skin]||'As respostas variaram bastante. Siga com uma rotina básica e observe sua pele por mais alguns dias.'}</p>
  ${r.sensitive?'<p><b>Possível sensibilidade.</b> Vamos preferir opções suaves e sem fragrância. Se o incômodo continuar, procure um dermatologista.</p>':''}
  <p class="help">É uma estimativa para organizar seus cuidados, sem valor diagnóstico.</p>
  <button class="main" data-act="acceptSkin">Usar este resultado</button><button class="quiet" data-act="prevSkin">Rever respostas</button>`)
  return
 }
 const [title,items]=questions[stepQuiz]
 pop(title,`<ul class="list">${items.map((t,n)=>`<li><button class="row plain" data-act="skinChoice" data-n="${n}">${t}</button></li>`).join('')}</ul>${stepQuiz?'<button class="quiet" data-act="prevSkin">Voltar</button>':''}`,`Pergunta ${stepQuiz+1} de 4`)
}

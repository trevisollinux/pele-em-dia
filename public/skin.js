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
function partLabel(p,key){
 const {list,sensitive}=skinParts[key],v=p[key]
 if(v==null)return 'ainda não informada'
 return (v===5?'tipo indefinido':list[v].toLowerCase())+(p[sensitive]&&v!==4?', com sinais de sensibilidade':'')
}
function profileLines(p){return [hasFace(p.area)&&['Pele do rosto',partLabel(p,'skin')],hasBody(p.area)&&['Pele do corpo',partLabel(p,'bodySkin')],...(hasHair(p.area)?hairLines(p):[]),p.area!==3&&['Rotina de pele',goals[p.goal].toLowerCase()+(p.gentle?', sem fragrância':'')]].filter(Boolean)}
const profileList=p=>`<dl class="facts">${profileLines(p).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
// Atualiza perfis gravados por versões anteriores.
function upgradeProfile(p){
 if(!p)return p
 // A primeira versão do cabelo guardava só a curvatura e os dias de lavagem.
 if(hasHair(p.area)&&!p.strands)p={...hairDefaults,...p,hairStart:monday(today())}
 // "Cuidado suave" era uma das prioridades. Virou a preferência por produtos sem fragrância.
 if(p.goal===2)p={...p,goal:0,gentle:true}
 // Havia um só tipo de pele. Se era só do corpo, ele passa para o campo do corpo.
 if(p.area===1&&p.bodySkin==null){
 const {skin,sensitive,...rest}=p
 p={...rest,skin:null,sensitive:false,bodySkin:skin===2?5:skin??5,bodySensitive:!!sensitive}
 }
 return p
}
function startSkin(key){part=key;answers=[];stepQuiz=0;skinQuiz()}
function skinQuiz(){
 const {questions,notes,list,test,found}=skinParts[part]
 const over=test+' · '+(stepQuiz===4?'Resultado':(stepQuiz+1)+' de 4')
 if(stepQuiz===4){
 const result=skinResult(answers)
 pop(result.skin===5?'Sem um padrão claro':found+list[result.skin].toLowerCase(),`<p>${notes[result.skin]||'As respostas variaram bastante. Você pode seguir com uma rotina básica e observar sua pele por mais alguns dias.'}</p>
 ${result.sensitive?'<div class="skinAlert"><strong>Possível sensibilidade</strong><p>O incômodo frequente também merece atenção. Vamos priorizar opções suaves e sem fragrância. Se ele persistir, procure um dermatologista.</p></div>':''}
 <p class="help">Esta é uma estimativa para organizar seus cuidados, sem valor diagnóstico. <a target="_blank" rel="noopener" href="https://www.aad.org/public/everyday-care/skin-care-basics/care/skin-care-budget">Entenda os sinais (em inglês)</a>.</p>
 <div class="actions"><button class="secondary" data-act="reviewSkin">Rever respostas</button><button class="primary" data-act="acceptSkin">${result.skin===5?'Seguir sem definir':'Usar resultado'}</button></div>
 <div class="bottom"><button class="link" data-act="returnSkin">Escolher por conta própria</button></div>`,over)
 return
 }
 const [title,items]=questions[stepQuiz]
 pop(title,`<div class="quizTrack" aria-hidden="true">${questions.map((_,j)=>`<i class="${j<=stepQuiz?'filled':''}"></i>`).join('')}</div>
 <p class="help">Escolha a resposta mais próxima do seu dia a dia.</p>
 <div class="options tight">${items.map((v,j)=>`<button data-act="skinChoice" data-n="${j}" aria-pressed="${answers[stepQuiz]===j}" class="option ${answers[stepQuiz]===j?'selected':''}">${v}</button>`).join('')}</div>
 <div class="bottom"><button class="link" data-act="prevSkin">Voltar</button><button class="link" data-act="skipSkin">Seguir sem definir</button></div>`,over)
}

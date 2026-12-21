// Indicador de tendência, sem armazenar as respostas individuais.
let answers=[],stepQuiz=0
function questions(area){
 const body=area===1
 return [
 [body?'Depois do banho, como fica sua pele?':'Como você sente o rosto depois de lavar?',
 ['Confortável, sem repuxar','Repuxando ou áspero'+(body?' em boa parte do corpo':''),body?'Algumas áreas secas e outras oleosas':'Bochechas secas, mas testa e nariz oleosos','A oleosidade volta logo em quase toda a pele','Não percebi um padrão']],
 [body?'Ao longo do dia, onde aparece oleosidade?':'Ao longo do dia, onde aparece brilho?',
 ['Quase não aparece e a pele fica confortável','Não aparece e a pele fica seca',body?'Em algumas áreas, enquanto outras ficam secas':'Na testa, no nariz e no queixo, com bochechas mais secas',body?'Em várias regiões do corpo':'Na maior parte do rosto','Varia muito ou não reparei']],
 ['Qual descrição mais combina com sua pele na maioria dos dias?',
 ['Textura uniforme, sem incômodo','Áspera ou com descamação em várias áreas','Algumas partes oleosas e outras ressecadas','Oleosidade frequente na maior parte da pele','Nenhuma dessas descrições']],
 ['Sua pele costuma arder com cosméticos comuns?',
 ['Raramente ou nunca','Sim, com vários produtos diferentes','Não sei ou só aconteceu uma vez']]
 ]
}
function skinResult(a){
 const score=[0,0,0,0]
 a.slice(0,3).forEach(v=>{if(v>=0&&v<4)score[v]++})
 const best=Math.max(...score)
 return {skin:best>=2?score.indexOf(best):5,sensitive:a[3]===1}
}
function skinLabel(p){
 const label=p.skin===5?'Tipo indefinido':skins[p.skin]
 return label+(p.sensitive&&p.skin!==4?' · Sinais de sensibilidade':'')
}
function startSkin(){answers=[];stepQuiz=0;skinQuiz()}
function skinQuiz(){
 const prompts=questions(q.area)
 const over='Conheça sua pele · '+(stepQuiz===4?'Resultado':(stepQuiz+1)+' de 4')
 if(stepQuiz===4){
 const result=skinResult(answers)
 const notes=['Você descreveu uma pele geralmente confortável, sem excesso de brilho ou ressecamento.','O repuxamento e a textura áspera apareceram com frequência nas respostas.','A combinação de oleosidade e ressecamento em regiões diferentes sugere pele mista.','O brilho e a oleosidade foram frequentes em várias regiões.','','As respostas variaram bastante. Você pode seguir com uma rotina básica e observar sua pele por mais alguns dias.']
 pop(result.skin===5?'Sem um padrão claro':'Tendência a pele '+skins[result.skin].toLowerCase(),`<p>${notes[result.skin]}</p>
 ${result.sensitive?'<div class="skinAlert"><strong>Possível sensibilidade</strong><p>A ardência frequente também merece atenção. Vamos priorizar opções suaves e sem fragrância. Se o incômodo persistir, procure um dermatologista.</p></div>':''}
 <p class="help">Esta é uma estimativa para organizar seus cuidados, sem valor diagnóstico. <a target="_blank" rel="noopener" href="https://www.aad.org/public/everyday-care/skin-care-basics/care/skin-care-budget">Entenda os sinais (em inglês)</a>.</p>
 <div class="actions"><button class="secondary" data-act="reviewSkin">Rever respostas</button><button class="primary" data-act="acceptSkin">${result.skin===5?'Seguir sem definir':'Usar resultado'}</button></div>
 <div class="bottom"><button class="link" data-act="returnSkin">Escolher por conta própria</button></div>`,over)
 return
 }
 const [title,items]=prompts[stepQuiz]
 pop(title,`<div class="quizTrack" aria-hidden="true">${prompts.map((_,j)=>`<i class="${j<=stepQuiz?'filled':''}"></i>`).join('')}</div>
 <p class="help">${q.area===2?'Pense no rosto como referência para esta estimativa. ':''}Escolha a resposta mais próxima do seu dia a dia.</p>
 <div class="options skinOptions">${items.map((v,j)=>`<button data-act="skinChoice" data-n="${j}" aria-pressed="${answers[stepQuiz]===j}" class="option ${answers[stepQuiz]===j?'selected':''}">${v}${answers[stepQuiz]===j?ic('check'):''}</button>`).join('')}</div>
 <div class="bottom"><button class="link" data-act="prevSkin">Voltar</button><button class="link" data-act="skipSkin">Seguir sem definir</button></div>`,over)
}


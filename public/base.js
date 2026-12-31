// Funções, datas e etapas usadas por todo o app. Cada botão tem data-act com o nome de uma ação em `acts`.
const $=(s,e=document)=>e.querySelector(s),main=$('main'),modal=$('dialog'),acts={}
// No iPhone, o teclado cobre o fim da janela aberta. A altura dele vira espaço para rolar até o último item.
const viewport=globalThis.visualViewport
if(viewport)viewport.onresize=()=>document.documentElement.style.setProperty('--keys',viewport.scale>1.05?'0px':Math.max(0,Math.round(innerHeight-viewport.height))+'px')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const names=['Manhã','Noite'],weekdays=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom']
const key=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
// O dia vira às 3 da manhã: quem cuida da pele depois da meia-noite ainda está na noite anterior.
const today=()=>key(new Date(Date.now()-108e5))
const turnNow=()=>{const h=new Date().getHours();return h>=3&&h<15?0:1}
const dateObj=d=>new Date(d+'T12:00:00'),shift=(d,n)=>{const t=dateObj(d);t.setDate(t.getDate()+n);return key(t)}
const weekDay=d=>(dateObj(d).getDay()+6)%7
const capital=s=>s[0].toUpperCase()+s.slice(1)
const showDate=(d,fmt={weekday:'long',day:'numeric',month:'long'})=>capital(dateObj(d).toLocaleDateString('pt-BR',fmt))
const shortDate=d=>dateObj(d).toLocaleDateString('pt-BR',{day:'numeric',month:'short',year:'numeric'})
function joinList(list){return list.length<2?list.join(''):list.slice(0,-1).join(', ')+' e '+list.at(-1)}
const plural=(n,one,many)=>n+' '+(n===1?one:many)

// Etapas, na ordem numérica usada pelo catálogo: nome gravado, nome curto, chamada da rotina,
// posição na lista (cabelo, corpo, costas, barba e rosto, como no banho), períodos habituais e como usar.
const steps=[
 ['Limpeza facial','Limpeza','Lave o rosto',10,[1,1],'Espalhe com as pontas dos dedos, enxágue e seque sem esfregar.'],
 ['Sérum','Sérum','Passe o sérum',13,[1,1],'Passe antes do hidratante, com a pele limpa.'],
 ['Hidratação','Hidratante','Hidrate o rosto',15,[1,1],'Passe com a pele ainda úmida, sem esfregar.'],
 ['Proteção solar','Protetor solar','Passe o protetor solar',16,[1,0],'Cubra o rosto, as orelhas e o pescoço antes de sair. O rótulo diz quando reaplicar.'],
 ['Limpeza corporal','Sabonete','Lave o corpo',5,[0,1],'Água morna e banho curto ressecam menos a pele.'],
 ['Hidratação corporal','Hidratante do corpo','Hidrate o corpo',18,[0,1],'Passe logo depois do banho, com a pele ainda úmida.'],
 ['Proteção corporal','Protetor do corpo','Passe protetor no corpo',17,[1,0],'Passe nas partes que a roupa não cobre. O rótulo diz quando reaplicar.'],
 ['Outro cuidado','Outro cuidado','',21,[0,1],'Siga as instruções do rótulo.'],
 ['Tônico','Tônico','Passe o tônico',11,[1,1],'Passe depois de lavar o rosto.'],
 ['Área dos olhos','Creme para os olhos','Cuide dos olhos',14,[0,1],'Dê batidinhas leves em volta dos olhos, sem encostar neles.'],
 ['Máscara','Máscara','Faça a máscara',12,[0,1],'Deixe pelo tempo do rótulo e enxágue, se for o caso.'],
 ['Shampoo','Shampoo','Lave o cabelo',1,[1,1],'Massageie o couro cabeludo com as pontas dos dedos e enxágue.'],
 ['Condicionador','Condicionador','Passe o condicionador',4,[1,1],'Passe da orelha para baixo e enxágue bem.'],
 ['Máscara capilar','Máscara de cabelo','Passe a máscara',3,[1,1],'Passe depois do shampoo, do meio para as pontas. Espere o tempo do rótulo e enxágue.'],
 ['Finalizador','Finalizador','Finalize o cabelo',19,[1,1],'Espalhe nos fios úmidos, do meio para as pontas.'],
 ['Óleo capilar','Óleo de cabelo','Passe o óleo',20,[1,1],'Use poucas gotas no comprimento e nas pontas.'],
 ['Tratamento capilar','Tratamento','Faça o tratamento',2,[1,1],'Siga o tempo e a frequência do rótulo.'],
 ['Limpeza da barba','Shampoo de barba','Lave a barba',9,[0,1],'Massageie os fios e a pele embaixo deles com as pontas dos dedos e enxágue bem.'],
 ['Barbear','Creme de barbear','Faça a barba',10.3,[1,0],'Molhe bem a pele, espalhe o creme e passe a lâmina no sentido do pelo. Enxágue a lâmina a cada passada.'],
 ['Pós-barba','Pós-barba','Passe o pós-barba',10.6,[1,0],'Passe depois de enxaguar e secar, sem esfregar.'],
 ['Óleo de barba','Óleo de barba','Passe o óleo na barba',16.3,[0,1],'Aqueça poucas gotas nas mãos e espalhe da pele para as pontas.'],
 ['Bálsamo de barba','Bálsamo de barba','Passe o bálsamo na barba',16.5,[1,0],'Espalhe pouco produto nos fios, depois do protetor solar.'],
 ['Limpeza das costas','Sabonete das costas','Lave as costas',5.5,[0,1],'No fim do banho, depois de tirar o condicionador, lave com as mãos, sem esfregar.'],
 ['Tratamento das costas','Tratamento das costas','Trate as costas',17.5,[0,1],'Siga o rótulo ou a orientação do seu dermatologista.'],
 ['Hidratação das costas','Hidratante das costas','Hidrate as costas',18.5,[0,1],'Passe com a pele ainda úmida. Se não alcançar, use um aplicador de creme com cabo.']]
const stepTypes=steps.map(s=>s[0]),stepOf=p=>Math.max(0,stepTypes.indexOf(p.step))
const byOrder=(a,b)=>steps[stepOf(a)][3]-steps[stepOf(b)][3]
// `places` segue a ordem gravada no perfil, e `shelf`, a das telas.
const places=['Rosto','Corpo','Cabelo','Barba','Costas'],shelf=['Rosto','Corpo','Costas','Cabelo','Barba'],areaOf=n=>n>21?'Costas':n>16?'Barba':n>10?'Cabelo':[4,5,6].includes(n)?'Corpo':'Rosto'
// No perfil, a área é a soma do que a pessoa cuida (rosto 1, corpo 2, cabelo 4, barba 8, costas 16) menos 1.
const hasPlace=(a,n)=>a!=null&&!!(a+1&1<<n)
const hasFace=a=>a==null||hasPlace(a,0),hasBody=a=>hasPlace(a,1),hasHair=a=>hasPlace(a,2),hasBeard=a=>hasPlace(a,3),hasBack=a=>hasPlace(a,4)
const withPlace=(a,n)=>((a==null?1:a+1)|1<<n)-1

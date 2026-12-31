// Sugestões de produtos do catálogo conforme o tipo de pele, o cabelo e o tratamento do cronograma.
// Até três por etapa, com prós e contras. Eles vêm de public/facts.js, com o que a loja informa de cada produto,
// e do nome que a marca dá. A ordem não depende de comissão.
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
// Cada traço: o que procurar no nome, o motivo mostrado e o peso.
const traits={
 oily:[[/(pele|peles|mista|mistas|normal) (a )?(mista )?(a )?oleosas?/,'para pele oleosa',6],[/anti.?oleosidade|controle de oleosidade|oil.?control/,'controla a oleosidade',5],[/toque seco|\bmatte\b|matific|\bmat\b/,'toque seco',4],[/oil.?free/,'sem óleo',4]],
 mixed:[[/mistas?\b(?! a seca)/,'para pele mista',7]],
 dry:[[/\bsecas?\b|ressecad/,'para pele seca',6],[/nutri(?!cion)/,'nutritivo',4],[/ceramid/,'com ceramidas',4],[/karite|shea/,'com karité',4],[/hialuron|hyaluron|\bha\b/,'com ácido hialurônico',3],[/glicerin/,'com glicerina',2]],
 rough:[[/(muito|extra|extremamente) ?secas?|extrassecas?/,'para pele muito seca',7],[/\bureia|\burea|ureadin/,'com ureia',6],[/ressecad|asper/,'para pele áspera',5],[/karite|shea/,'com karité',3],[/ceramid/,'com ceramidas',3]],
 calm:[[/sensi(vel|veis|tive|bil)|intoleran|toleran/,'para pele sensível',6],[/sem (fragrancia|perfume)|fragrance.?free/,'sem fragrância',6],[/calm|sooth/,'calmante',4],[/\bcica|centella/,'com centella',3],[/panten|\bb5\b/,'com pantenol',3],[/suave|gentle|\bmild\b/,'suave',4]],
 plainSkin:[[/peles? normal|peles? normais|todos os tipos/,'para pele normal',5],[/suave|gentle|\bmild\b/,'suave',4],[/hialuron|hyaluron/,'com ácido hialurônico',3],[/panten|\bb5\b/,'com pantenol',2],[/diari|daily/,'uso diário',2],[/hidrat|hydrat|moistur/,'hidratante',2]],
 water:[[/hialuron|hyaluron/,'com ácido hialurônico',4],[/hidrat|hydra|moistur/,'hidratante',3],[/panten|\bb5\b/,'com pantenol',2]],
 clay:[[/argila|clay/,'com argila',5],[/purific|detox|poros|\bpores?\b/,'limpeza dos poros',3]],
 H:[[/hidrat|hydra|moistur/,'hidratação',5],[/aloe|babosa|panten|hialuron/,'hidratação',2]],
 N:[[/nutri/,'nutrição',5],[/karite|\bole?os?\b|\boil\b|argan|\bcoco\b|abacate/,'com óleos',2]],
 R:[[/reconstru/,'reconstrução',6],[/repar|repair|\bbond/,'reparação',4],[/querat|kerat|protein/,'com proteína',4]],
 oilyScalp:[[/oleos|oil.?control|sebo/,'para raiz oleosa',6],[/detox|purific|clarif|antirresid/,'limpeza profunda',3]],
 softScalp:[[/sensi(vel|veis|tive|bil)|calm|sooth/,'para raiz sensível',6],[/suave|gentle|extra doux/,'suave',5],[/hidrat|hydra|moistur/,'hidratante',3]],
 flakes:[[/caspa|dandruff/,'anticaspa',6],[/dermatite|seborr/,'para descamação',4]],
 daily:[[/uso (diario|frequente)|diari|daily|todos os tipos|equilib|balanc/,'uso frequente',5],[/hidrat|hydra|moistur/,'hidratante',3],[/suave|gentle/,'suave',3]],
 color:[[/colorid|coloracao|\bcolor\b|tingid|quimic|tratad|color.?(care|protect|extend|vibran|motion)|vitamino/,'para cabelo com cor ou química',6],[/repar|repair|\bbond/,'reparação',2]],
 straight:[[/\blisos?\b|smooth|\bleve\b|light/,'para fios lisos',5],[/frizz/,'antifrizz',4],[/leave.?in/,'leave-in',2]],
 wavy:[[/ondula|ondas|\bwav/,'para ondas',6],[/cache|cacho|curl/,'para cachos e ondas',4]],
 curly:[[/cache|cacho|curl/,'para cachos',6],[/pentear/,'para pentear',2]],
 coily:[[/cresp|coil/,'para cabelo crespo',7],[/cache|cacho|curl/,'para cachos',5],[/pentear/,'para pentear',3]],
 leave:[[/leave.?in/,'leave-in',4],[/frizz/,'antifrizz',3]]
}
// Fora das sugestões: ativos que pedem orientação, tons, tamanhos e públicos que o app não pergunta.
const strong=/acido (?!hialuron)|\bacids?\b(?<!hyaluronic acid)|salicil|salicyl|glicol|glycol|glycare|mandel|azela|retin|adapal|benzo|peel|\b[abpl]ha\b|esfolia|exfoli|scrub|adstring|clarea|despigment|vitamin|vit c|acne|secati|secatriz|papul|seborreg/
const never=/\bkids?\b|infantil|bebe|baby|antiatrito|descamativ|crianca|pediat|homme|\bmen\b|masculin|\bmini|miniature|refil|essenciais|tatuag|tattoo|gestant|\+ ?sun/
const notFor={
 0:/demaquil|barra|\bbar\b|\bsoap\b|lenco|\boil\b|oleo de|balm|micelar|micellar|water\b|agua|pads?\b|mask/,
 1:/anti.?(idade|rugas|sinais)|firm|lift/,2:/\boil\b(?!.?(free|control))|\boleo\b|olhos|\beye|blend|corporal|spf|fps|espum|limpeza|sabonete|ureia|\burea|ureadin|anti.?(idade|rr?ugas|ss?inais|manchas)|rejuven/,
 3:/uniformiz|com cor|\bcor\b|tint|color|tonaliz|stick|bastao|antiacne|\bbase\b|\btom\b|\bpo\b|corporal|body/,
 4:/\bmaos?\b|barra|intim|esfolia|scrub|descama/,5:/\bmaos?\b|\bhands?\b|\bpes\b|\bfoot|estria|celulit|firm|\bspray|\boleo\b|\boil\b|fps|perfum|labial|cotovel|banho|sabonete|limpeza|shower|pigment/,
 6:/com cor|\bcor\b|bronze|stick|bastao|\bmaos?\b/,8:/capilar|refil|\buv\b|fps|creme/,9:/patch|mask|mascara/,10:/patch|\bpes\b|labial|\blip/,
 13:/scalp|couro|blond|loir|matiz|silver|platin|depositing|violet/
}
// Perfume pode irritar pele seca ou sensível.
const scented=/lavanda|lavender|verbena|\brosas?\b|cereja|baunilha|vanilla|ameixa|macadam|\bflor\b|citric|citrus|laranja|limao|perfum/
// Nomes que a loja cortou ou colou no tamanho vão para o fim.
const broken=/[a-z]\d{2,}m?$|\bcap$|reconstrut$|\dl\d/
const pigment=/blond|loir|matiz|silver|platin|violet|roxo|gris|grisalh|anticaspa|dandruff|queda|\bfall/
// A Principia chama os produtos por código. O que eles têm vem do endereço da página oficial de cada um.
const pageSays={'Gel de Limpeza GL-02':'glicerina pele sensivel','Gel de Limpeza GL-03':'glicerina peles sensiveis e secas','Creme Hidratante CH-01':'karite glicerina','Gel Hidratante GH-01':'acidos hialuronicos glicerina','Creme Calmante Multirreparador CM-01':'pantenol karite glicerina','Creme para Área dos Olhos CO-01':'acidos hialuronicos','Loção Hidratante LH-02 Pantenol':'glicerina','Loção Hidratante LH-03 Ceramidas':'karite glicerina','Creme Hidratante CH-03 Ceramidas':'karite glicerina'}
// Marcas lidas em lojas de outros países: difíceis de achar aqui, ficam de fora.
const abroad=new Set(['Beauty of Joseon','COSRX','Anua','SKIN1004','Torriden','Round Lab','Laneige','Medicube','Innisfree','mixsoon','AXIS-Y','Dr.Jart+','Glow Recipe','Moroccanoil','DevaCurl','Cos De BAHA'])
// O que procurar em cada etapa. `only` são os traços que valem, `bonus` só desempata,
// `no` tira da lista e `mild` tira também os perfumados.
function wanted(step,turn,p){
 // As lojas lidas não informam os fatos dos produtos de barba.
 if(step>16)return null
 if(step<4||step>7&&step<11){
  const v=p.skin,soft=p.sensitive||v===4||p.gentle,light=v===2||v===3
  const type=v===1?(step===3?[...traits.dry,...traits.water.slice(1)]:traits.dry):v===2?[...traits.mixed,...traits.oily]:v===3?traits.oily:soft?traits.calm:traits.plainSkin
  const only=step===1||step===9?traits.water:step===10?(light&&!soft?traits.clay:traits.water):type
  return {mild:v===1||soft,only,bonus:soft&&only!==traits.calm?traits.calm:only===type?[]:type,no:v===1||soft&&!light?/oleos|oil.?control|matte|matific|toque seco/:light?/\ba seca\b|pele seca|peles secas|nutri/:/oleos|oil.?control|\bsecas?\b|matific/}
 }
 if(step<7){
  const v=p.bodySkin,soft=p.bodySensitive||v===4||p.gentle
  const more=step===5?[]:traits.water.slice(1)
  const only=v===2?[...traits.rough,...more]:v===1?[...traits.dry,...more]:v===3?[...traits.oily,[/\bleve\b|\blight\b|fluid|\baqua\b/,'textura leve',3],[/\bgel\b/,'em gel',2]]:soft?traits.calm:traits.plainSkin
  return {mild:v===1||v===2||soft,only,bonus:soft&&only!==traits.calm?traits.calm:[],no:v===3?/nutri|karite|\bsecas?\b|manteiga|intensiv|\boleo\b|oleogel/:/oleosa/}
 }
 const chemical=p.strands?.includes(0),type=[traits.straight,traits.wavy,traits.curly,traits.coily][p.hair]||traits.leave
 if(step===11)return {only:chemical&&[0,2,4].includes(p.scalp)?traits.color:[traits.daily,traits.oilyScalp,traits.softScalp,traits.flakes][p.scalp]||traits.daily,bonus:chemical?[]:p.hair>0&&p.hair<4?type:[],no:p.scalp===3?/blond|loir|matiz|silver/:pigment}
 if(step===12)return {only:chemical?traits.color:traits.daily,bonus:p.hair>0&&p.hair<4?type:[],no:p.scalp===1?pigment:new RegExp(pigment.source+'|oleos|oil.?corr')}
 if(step===13)return {only:traits[turn]||[...traits.H,...traits.N,...traits.R],bonus:chemical?traits.color:p.hair>1&&p.hair<4?type:[],no:turn==='R'?pigment:new RegExp(pigment.source+'|reconstru|querat|kerat|protein')}
 if(step===14)return {only:type,bonus:chemical?traits.color:[],no:pigment}
 return null
}
const sunFactor=t=>+(/(?:fps|spf) ?(\d+)/.exec(t)?.[1]||0)
// Mesma ordem para todo mundo, sem favorecer quem vem antes no catálogo.
const shuffleKey=s=>{let h=7;for(const c of s)h=h*31+c.charCodeAt()|0;return h>>>0}
// Os fatos vêm na ordem do catálogo. Tipos de pele: n normal, d seca, x muito seca, m mista, o oleosa, e sensível, a acneica, * todos,
// e ? quando só a etiqueta da loja diz, sem a descrição confirmar.
// C não comedogênico, O sem óleo, M toque seco, L textura leve, R textura rica, g glicerina, h ácido hialurônico, c ceramidas,
// k karité, b pantenol, i niacinamida, u ureia, z calmantes, y óleos, q queratina, w resistente à água, H hipoalergênico,
// v sem sulfato, s com sulfato, F com perfume, f sem perfume, A com álcool, S com ácido ou retinol, T com cor,
// I composição inteira conhecida, e 1, 2 ou 3 para o preço por ml perto dos outros da mesma etapa.
{let at=0;for(const group of brands)for(const [brand,rows] of Object.entries(group))rows.forEach((_,n)=>{const [skins='',has='']=(facts[brand]?.[n]||'').split('|');Object.assign(catalog[at++],{skins,has})})}
const inside=[['c','ceramidas'],['h','ácido hialurônico'],['g','glicerina'],['k','karité'],['u','ureia'],['b','pantenol']]
// Quanto o produto serve para o tipo: 2 é feito para ele, 1 é para todos, 0 a loja não diz, -1 é para outro.
function fits(skins,type){
 if(!type)return /[*n]/.test(skins)?1:skins?-1:0
 const near={d:'dx',x:'xd',o:'oa',m:'mo',n:'n',e:'e'}[type]
 return [...near].some(k=>skins.includes(k))?2:skins.includes('*')?1:skins?-1:0
}
const skinWord={n:'normal',d:'seca',x:'muito seca',m:'mista',o:'oleosa',e:'sensível'}
// Prós e contras com peso. Devolve null quando algo pesa demais contra.
function judge(p,step,turn,profile,hits){
 const has=k=>p.has.includes(k),pros=[],cons=[],pro=(w,t)=>pros.push([w,t]),con=(w,t)=>cons.push([w,t])
 const list=(keys,most=3)=>inside.filter(([k])=>keys.includes(k)&&has(k)).slice(0,most).map(x=>x[1])
 if(step>10){
  const {hair,strands=[],scalp}=profile,tender=hair>1&&hair<4||strands.includes(0)||scalp===2
  hits.slice(0,2).forEach(h=>pro(h[2],capital(h[1])))
  const good=list(turn==='N'?'kc':turn==='R'?'c':'hgbcu')
  if(good.length)pro(good.length,'Tem '+joinList(good))
  if(turn==='R'&&has('q'))pro(2,'Tem queratina, que é proteína')
  if((turn==='N'||step===15)&&has('y'))pro(2,'Tem óleo vegetal')
  if(turn&&turn!=='R'&&has('q'))con(1.5,'Tem queratina: não use junto da reconstrução')
  if(step===11){
   if(has('v')||has('I')&&!has('s'))pro(tender?2.5:1,'Sem sulfato')
   else if(has('s'))con(tender?2.5:.5,tender?'Tem sulfato, que pode ressecar':'Tem sulfato, que limpa mais forte')
   else con(tender?.6:.2,'Não confirmamos se tem sulfato')
  }
 }else{
  const face=step<4||step>7,v=face?profile.skin:profile.bodySkin,type=(face?'ndmoe':'ndxoe')[v]||''
  const soft=type==='e'||profile.gentle||(face?profile.sensitive:profile.bodySensitive),dry=type==='d'||type==='x',oily=type==='o'||type==='m',fit=fits(p.skins,type),wash=step===0||step===4
  if(fit<0||has('T')||soft&&has('F')||has('S')&&(soft||step!==0&&step!==4))return null
  if(fit===2)pro(p.skins[0]==='?'?3:6,'Indicado para pele '+(type==='x'&&!p.skins.includes('x')?'seca':type==='m'&&!p.skins.includes('m')?'oleosa':type==='o'&&!p.skins.includes('o')?'acneica':skinWord[type]))
  else if(fit===1){pro(2,'Indicado para todos os tipos de pele');if(type&&type!=='n')con(.4,'Não é feito só para pele '+skinWord[type])}
  if(type!=='e'&&soft&&p.skins.includes('e'))pro(3,'Indicado para pele sensível')
  const good=list(face?'chgkb':'chugkb')
  if(good.length&&(!oily||!wash))pro(good.length*(dry?1.5:.8),'Tem '+joinList(good)+(wash&&dry?', que ajuda'+(good.length>1||good[0]==='ceramidas'?'m':'')+' a não ressecar':''))
  if(oily){
   if(has('M'))pro(3,'Ajuda a controlar o brilho')
   if(has('C'))pro(3,'Não entope os poros, segundo a marca');else if(!wash)con(.5,'Não confirmamos se entope os poros')
   if(has('O'))pro(2,'Sem óleo')
   if(has('L'))pro(1.5,'Textura leve')
   if(has('R'))con(3,'Textura rica, que pode pesar');else if(has('k'))con(1.5,'Tem karité, que pode pesar')
  }else{
   if(dry&&has('M')&&!wash)con(2,'Tem efeito seco, que pode repuxar')
   if(dry&&has('R'))pro(1.5,'Textura rica')
   if(!dry&&has('L'))pro(.8,'Textura leve')
   if(!dry&&has('C'))pro(.8,'Não entope os poros, segundo a marca')
  }
  if(soft&&has('z'))pro(2,'Tem ingredientes calmantes')
  if(soft&&has('H'))pro(1.5,'Hipoalergênico')
  if(has('f'))pro(soft?4:dry?2:1,'Sem perfume');else if(has('F'))con(dry?2:1,'Tem perfume'+(dry?', que pode irritar':''));else con(soft?2:.3,'Não confirmamos se tem perfume')
  if(has('A'))con(dry||soft?3:1.5,'Tem álcool, que pode ressecar')
  if(wash){
   if(has('s'))con(dry||soft?2.5:.6,'Tem sulfato, que limpa mais forte')
   else if((has('v')||has('I'))&&(dry||soft))pro(1.5,'Sem sulfato')
   if(has('S'))con(dry?3:.6,'Tem ácido: se arder, espace o uso')
  }
  if(step===3||step===6){
   pro(.6,'FPS '+sunFactor(p.plain))
   if(has('w'))pro(step===6?2:.8,'Resistente à água');else if(step===6)con(.6,'Não confirmamos se resiste à água')
  }
 }
 if(has('1'))pro(1,'Um dos mais baratos por quantidade');else if(has('3'))con(1.2,'Um dos mais caros por quantidade')
 const sort=l=>l.sort((a,b)=>b[0]-a[0]),total=l=>l.reduce((s,x)=>s+x[0],0)
 return {pros:sort(pros).slice(0,3).map(x=>x[1]),cons:sort(cons).slice(0,2).map(x=>x[1]),score:total(pros)-total(cons)}
}
// Os três melhores da etapa, um de cada marca. A terceira só entra se combinar de verdade.
function advice(step,turn='',profile=state.profile){
 profile={...blank(),...profile}
 if(backAs[step])return adviceBack(step,asBack(profile))
 const want=wanted(step,turn,profile),list=[],seen=new Set()
 if(!want)return []
 for(const [at,p] of catalog.entries()){
  if(p.step!==step||!p.has&&!p.skins||abroad.has(p.brand))continue
  const t=p.plain??=plain(p.name)+(p.brand==='Principia'&&pageSays[p.name]?' '+pageSays[p.name]:'')
  if(never.test(t)||step<11&&strong.test(t)||notFor[step]?.test(t)||want.no.test(t)||want.mild&&scented.test(t))continue
  if((step===3||step===6)&&sunFactor(t)<50)continue
  const sum=l=>l.reduce((s,h)=>s+h[2],0),hits=[...want.only,...want.bonus].filter(([re])=>re.test(t)).sort((a,b)=>b[2]-a[2])
  // No cabelo, no sérum e na máscara, o nome precisa dizer para que serve. Nas outras etapas, o tipo de pele basta.
  if((step>9||step===1)&&!want.only.some(([re])=>re.test(t)))continue
  const said=judge(p,step,turn,profile,hits)
  if(said)list.push({...p,at,...said,score:said.score+Math.min(sum(hits),9)/3+(packOf(p)?1:0)-(broken.test(t)?4:0),tie:shuffleKey(p.brand+p.name)})
 }
 return list.sort((a,b)=>b.score-a.score||a.tie-b.tie).filter(p=>!seen.has(p.brand)&&seen.add(p.brand)).slice(0,3).filter((p,n)=>n<2||p.score>=4)
}
// As costas recebem os produtos do corpo que servem para a pele delas. Há poucos sabonetes, e os do rosto completam a lista.
function adviceBack(step,profile){
 const list=advice(backAs[step],'',profile).filter(p=>p.score>=4),had=new Set(list.map(p=>p.brand))
 if(step===22)list.push(...advice(0,'',profile).filter(p=>!had.has(p.brand)).map(p=>/corpo|body|banho|douche/.test(plain(p.name))?p:{...p,cons:['Feito para o rosto',...p.cons].slice(0,2)}))
 return list.slice(0,3).map(p=>({...p,step,area:'Costas'}))
}
// Para quem são: "pele oleosa", "cabelo cacheado". Vazio quando a pessoa não disse.
function adviceFor(step,turn=''){
 const p={...blank(),...state.profile},face=step<4||step>7&&step<11
 if(turn)return treatments[turn].name.toLowerCase()
 if(areaOf(step)==='Costas')return ['costas com espinhas','costas secas','costas sensíveis'][p.backSkin]||''
 if(step>10)return step===11&&p.scalp<4?['raiz normal','raiz oleosa','raiz seca ou sensível','raiz com caspa'][p.scalp]:p.hair<4?'cabelo '+hairTypes[p.hair].toLowerCase():''
 const v=face?p.skin:p.bodySkin
 return v==null||v===5?'':'pele '+(face?skins:['normal','seca','muito seca','oleosa','sensível'])[v].toLowerCase()
}
const readIn=()=>new Date(factsRead+'-15T12:00:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'})
const adviceNote=area=>`<p class="help">Prós e contras vêm da descrição e da composição publicadas pelas lojas, lidas em ${readIn()}.${area==='Cabelo'?' Confira o rótulo.':' Confira o rótulo e teste antes numa área pequena da pele.'}</p>`
const verdict=p=>`<ul class="verdict">${p.pros.map(t=>`<li class="pro"><span class="sr">A favor: </span>${t}</li>`).join('')}${p.cons.length?p.cons.map(t=>`<li class="con"><span class="sr">Contra: </span>${t}</li>`).join(''):'<li class="none">Nenhum ponto contra no que a loja informa</li>'}</ul>`
// `id` é o exemplo da rotina que o produto vai substituir. `short` mostra só o motivo principal, e `kind` a etapa.
const adviceSeen={}
function adviceList(list,{id='',short,kind}={}){
 return `<ul class="list advice">${list.map((p,n)=>{const seen=p.step*1e5+p.at;adviceSeen[seen]=p
 return `<li><button class="row" data-act="advice" data-n="${seen}" data-id="${id}">${bottle(p)}<span class="text">${n||short?'':'<em class="tag best">Melhor combinação</em>'}<b>${esc(p.name)}</b><small>${kind?steps[p.step][1]+' · ':''}${esc(p.brand)}</small>${short?`<em class="why">${p.pros[0]||''}</em>`:''}</span>${ic('right',20)}</button>${short?'':verdict(p)}</li>`}).join('')}</ul>`
}
const adviceTitle=(step,turn='')=>{const who=adviceFor(step,turn);return who?'Sugestões para '+who:'Sugestões para começar'}
// Na ficha de um exemplo da rotina.
function adviceBlock(p){
 const list=advice(stepOf(p),p.turn)
 return list.length?`<h3>${adviceTitle(stepOf(p),p.turn)}</h3>${adviceList(list,{id:p.id})}${adviceNote(p.area)}`:''
}
// No cronograma: máscaras para o próximo tratamento.
const compare='Comparar prós e contras'
const adviceTurn=code=>{const list=advice(13,code);return list.length?`${adviceList(list.slice(0,2),{short:true})}<button class="quiet" data-act="adviceStep" data-n="13" data-f="${code}">${compare}</button>`:''}
// Em Minha pele e Meu cabelo: a melhor de cada etapa que a rotina dela tem.
const adviceSteps=area=>[...new Map(suggest({...blank(),...state.profile}).flat().filter(s=>s.area===area).sort(byOrder).map(s=>[slotOf(s),s])).values()]
function adviceCard(area){
 const list=adviceSteps(area).filter(s=>!s.turn).map(s=>advice(stepOf(s))[0]).filter(Boolean),h=area==='Cabelo'?2:3
 return list.length?`<h${h}>Produtos que combinam</h${h}>${adviceList(list,{short:true,kind:true})}<button class="quiet" data-act="adviceArea" data-f="${area}">Comparar opções e ver os contras</button>`:''
}
// Na Rotina, enquanto houver exemplo no lugar de um produto dela.
function adviceHome(){
 const p=state.profile,areas=shelf.filter(a=>a!=='Barba'&&state.plan.flat().some(id=>placeOf(id)===a&&isExample(find(id))&&(a!=='Corpo'||!bodyOff())))
 if(!areas.length)return ''
 const [field,what,to,tell]={Rosto:['skin','a sua pele','skin','Contar como é a pele'],Corpo:['bodySkin','a sua pele','skin','Contar como é a pele'],Costas:['backSkin','a pele das suas costas','backSkin','Contar como são as costas'],Cabelo:['hair','o seu cabelo','hair','Contar como é o cabelo']}[areas[0]]
 const known=p?.[field]!=null&&p[field]<(field==='hair'?4:5)
 if(!known)return `<section class="card block"><h2>Que produto usar?</h2><p>Diga como é ${what} e veja até 3 opções para cada etapa, com prós e contras.</p><button class="main soft" data-act="go" data-f="${to}">${tell}</button></section>`
 return `<section class="card block"><h2>Que produto usar?</h2><p>Veja até 3 opções para cada etapa, escolhidas para ${adviceFor({Rosto:0,Corpo:4,Costas:22,Cabelo:12}[areas[0]])||'a sua pele'}, com prós e contras.</p><button class="main soft" data-act="adviceArea" data-f="${areas.join()}">Ver sugestões</button></section>`
}
// De onde a pessoa veio: a janela para onde o Voltar leva e o exemplo que ela abriu.
let origin={}
const openAdvice=show=>{origin={back:show};show()}
acts.adviceStep=({n,f})=>openAdvice(()=>pop(adviceTitle(n,f),`<p>${f?treatments[f].gives+'. '+treatments[f].when:''}</p>${adviceList(advice(n,f))}${adviceNote(areaOf(n))}`))
acts.adviceArea=({f})=>openAdvice(()=>{
 const areas=f.split(','),part=a=>adviceSteps(a).map(s=>[s.turn?treatments[s.turn].mask:steps[stepOf(s)][1],advice(stepOf(s),s.turn)]).filter(([,l])=>l.length).map(([t,l])=>`<h3>${t}</h3>${adviceList(l)}`).join('')
 pop('Produtos que combinam',`${adviceNote(areas[0])}${areas.map(part).join('')}`)
})
// Um produto sugerido: prós e contras, como usar, pôr na rotina e procurar.
acts.advice=({n,id})=>{
 const p=adviceSeen[n],top=modal.scrollTop
 if(id)origin={back:()=>openItem(id),id}
 else if(!modal.open)origin={}
 origin.top=modal.open?top:0
 chosen={brand:p.brand,name:p.name,step:p.step,img:p.img,photo:''}
 pop(esc(p.name),`<div class="hero">${bottle(p)}<div><p>${esc(p.brand)}</p></div></div>${verdict(p)}<h3>Como usar</h3><p>${steps[p.step][5]}</p>
 <button class="main" data-act="adviceUse">Pôr na minha rotina</button>${buyLink(p)}${origin.back?'<button class="quiet" data-act="adviceBack">Voltar</button>':''}${adviceNote(p.area)}`,steps[p.step][1])
}
acts.adviceBack=()=>{const {back,top}=origin;back();modal.scrollTop=top}
// Vindo da ficha de um exemplo, entra no lugar dele. Das outras telas, o app pergunta, como na busca.
acts.adviceUse=()=>{const old=find(origin.id);carried='';swapping=old&&isExample(old)?old.id:'';useProduct(chosen)}

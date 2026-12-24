// Página Cuidados: rosto, corpo e cabelo com o mesmo peso.
// As dicas de pele seguem a Academia Americana de Dermatologia (AAD).
const aad='https://www.aad.org/public/everyday-care/skin-care-basics/'
const skinInfo={
 Rosto:{key:'skin',sensitive:'sensitive',color:'cranberry',over:'Pele do rosto',ask:'Como é a pele do seu rosto?',types:[
 ['Confortável, sem excesso de brilho nem ressecamento.',['Limpe de manhã e à noite com um produto suave.','Hidrate com a pele ainda úmida.','Use protetor solar com FPS 30 ou mais.'],'care/skin-care-budget'],
 ['Pode repuxar, descamar ou ficar áspera.',['Prefira creme a loção e passe com a pele ainda úmida.','Procure glicerina, ácido hialurônico ou manteiga de karité no rótulo.','Evite álcool e fragrância.'],'dry/dermatologists-tips-relieve-dry-skin'],
 ['Mais oleosa na testa, no nariz e no queixo, mais seca nas bochechas.',['Procure “não comedogênico” no rótulo.','Hidrate com a pele ainda úmida e reforce onde repuxa.','Use protetor solar com FPS 30 ou mais.'],'care/skin-care-budget'],
 ['Brilha em quase todo o rosto.',['Limpe até duas vezes por dia e depois de suar, sem esfregar.','Hidrate depois de limpar, mesmo com a pele oleosa.','Procure “oil-free” e “não comedogênico” no rótulo.'],'dry/oily-skin'],
 ['Pode arder ou coçar com produtos comuns.',['Prefira produtos sem fragrância e sem álcool.','Lave com água morna, sem esfregar.','Usar poucos produtos ajuda a evitar irritação.'],'care/skin-care-budget'],
 ['Ainda sem um padrão claro. Observe por alguns dias e responda de novo.',['Comece com limpeza suave, hidratante e protetor solar.','Usar poucos produtos facilita perceber o que muda.'],'care/skin-care-budget']]},
 Corpo:{key:'bodySkin',sensitive:'bodySensitive',color:'verde',over:'Pele do corpo',ask:'Como é a pele do seu corpo?',types:[
 ['Confortável, mesmo sem hidratante.',['Prefira banho morno e curto.','Hidrate com a pele ainda úmida.','Passe protetor solar na pele que a roupa não cobre.'],'care/skin-care-budget'],
 ['Repuxa ou fica esbranquiçada, principalmente depois do banho.',['Tome banho morno de 5 a 10 minutos.','Passe creme, em vez de loção, com a pele ainda úmida.','Evite sabonete desodorante e fragrância.'],'dry/dermatologists-tips-relieve-dry-skin'],
 ['Áspera ou descamando, mesmo com hidratante.',['Tome banho morno de 5 a 10 minutos.','Passe creme ou pomada várias vezes ao dia.','Se não melhorar ou arder com o hidratante, procure um dermatologista.'],'dry/dermatologists-tips-relieve-dry-skin'],
 ['Mais oleosa ou com espinhas, em geral nas costas e no peito.',['Lave depois de suar, sem esfregar.','Procure “oil-free” e “não comedogênico” no rótulo.','Se as espinhas incomodam ou doem, procure um dermatologista.'],'dry/oily-skin'],
 ['Pode arder ou coçar com sabonetes e cremes comuns.',['Prefira produtos sem fragrância.','Evite sabonete desodorante e água muito quente.','Se o incômodo continuar, procure um dermatologista.'],'dry/dermatologists-tips-relieve-dry-skin'],
 ['Ainda sem um padrão claro. Observe por alguns dias e responda de novo.',['Prefira banho morno e curto.','Hidrate com a pele ainda úmida.'],'care/skin-care-budget']]}
}
let careArea=''
const openArea=()=>careArea||places[Math.max(0,places.findIndex((_,i)=>hasPlace(state.profile?.area,i)))]
function carePage(){
 const area=openArea(),known=area==='Cabelo'?hasHair(state.profile?.area):hasPlace(state.profile?.area,places.indexOf(area))&&state.profile[skinInfo[area].key]!=null
 return mast('Cuidados','',known?`<button class="onDark" data-act="quiz" data-f="${area==='Cabelo'?'hair':skinInfo[area].key}">${ic('sliders',18)}Ajustar ${area.toLowerCase()}</button>`:'',`<div class="areaTabs">${places.map(a=>`<button data-act="careArea" data-f="${a}" aria-pressed="${a===area}">${a}</button>`).join('')}</div>`)+`<div class="wrap body">${area==='Cabelo'?hairBody():skinBody(area,known)}</div>`
}
function skinBody(area,known){
 const info=skinInfo[area],p=state.profile
 if(!known)return `<section class="label ${info.color} big"><h2>${info.ask}</h2><p>Escolha o tipo ou responda a quatro perguntas. O app sugere a rotina e mostra o que procurar no rótulo.</p><button class="primary" data-act="quiz" data-f="${info.key}">Responder</button></section>${areaShelf(area)}`
 const v=p[info.key],[about,tips,page]=info.types[v]
 const steps=[0,1].map(i=>state.plan[i].map(find).filter(x=>x?.area===area))
 return `<section class="label ${info.color} big"><p class="over">${info.over}</p><h2>${v===5?'Tipo indefinido':skinParts[info.key].list[v]}</h2><p>${about}${p[info.sensitive]&&v!==4?' Há também sinais de sensibilidade: prefira produtos sem fragrância.':''}</p></section>
 <h2 class="section">O que ajuda</h2><ul class="tips">${tips.map(t=>`<li>${t}</li>`).join('')}</ul><p class="help">Dicas gerais da <a href="${aad+page}" target="_blank" rel="noopener">Academia Americana de Dermatologia (em inglês)</a>. Não substituem uma consulta.</p>
 <h2 class="section">Na sua rotina</h2><div class="periods">${steps.map((list,i)=>`<div><h3>${celestial[i]}${names[i]}</h3>${list.length?`<ol>${list.map(x=>`<li>${esc(x.step)}${x.days?`<small>${daysLabel(x)}</small>`:''}</li>`).join('')}</ol>`:'<p class="help">Nenhuma etapa.</p>'}</div>`).join('')}</div>${areaShelf(area)}`
}
function areaShelf(area){
 const items=state.products.filter(p=>p.area===area),name=area.toLowerCase()
 return `<div class="sectionHead"><h2 class="section">Produtos de ${name}</h2><button class="secondary" data-act="new" data-f="${area}">${ic('plus',18)}Adicionar</button></div>${items.length?shelfGrid(items):`<p class="empty">Nenhum produto de ${name} ainda.</p>`}`
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-act=careArea],[data-act=hair]')
 if(!btn)return
 careArea=btn.dataset.f||'Cabelo'
 go('care')
 if(!e.detail)$('.areaTabs [aria-pressed=true]').focus({preventScroll:true})
})

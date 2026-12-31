// Costas: como é a pele delas, dicas e etapas. Os produtos são os do corpo e os do rosto do catálogo.
// As dicas seguem a Academia Americana de Dermatologia (AAD).
const backTypes=[['Com espinhas','Cravos, espinhas ou oleosidade'],['Seca','Repuxa ou coça depois do banho'],['Sensível','Arde ou coça com sabonete'],['Normal','Confortável, sem incômodo']]
const backAad='https://www.aad.org/public/'
const backTips=[
 [['Tome banho e troque de roupa logo depois de suar.','Lave com as mãos, sem esfregar. Bucha e esfoliante podem piorar as espinhas.','Procure “oil-free” ou “não comedogênico” no rótulo, também no protetor solar.','Se doem ou não melhoram em 6 a 8 semanas, procure um dermatologista.'],'diseases/acne/diy/back-acne'],
 [['Tome banho morno de 5 a 10 minutos.','Passe creme, em vez de loção, com a pele ainda úmida.','Evite sabonete desodorante e fragrância.'],'everyday-care/skin-care-basics/dry/dermatologists-tips-relieve-dry-skin'],
 [['Prefira produtos sem fragrância.','Evite bucha, sabonete desodorante e água muito quente.','Se o incômodo continuar, procure um dermatologista.'],'everyday-care/skin-care-basics/dry/dermatologists-tips-relieve-dry-skin'],
 [['Prefira banho morno e curto.','Hidrate com a pele ainda úmida.','Costas à mostra? Passe protetor solar.'],'everyday-care/skin-care-basics/care/skin-care-budget']]
// A etapa do corpo que serve de base para buscar e sugerir produtos de cada etapa das costas.
const backAs={22:4,24:5}
const backStepFor=step=>+Object.keys(backAs).find(n=>backAs[n]===step)||0
// O perfil como se toda a pele fosse a das costas. Espinha também pede produto sem perfume.
function asBack({backSkin,...p}){
 const v=[3,1,4,0][backSkin]??null
 return {...p,skin:v,bodySkin:v,sensitive:v===4,bodySensitive:v===4,gentle:p.gentle||v===3}
}
// Cada item: horário (1 noite), etapa, nome e embalagem.
function backPlan({backSkin,gentle}){
 const n=backSkin==null||backSkin===3?(gentle?2:3):backSkin
 return [[1,22,['Sabonete suave sem fragrância','Sabonete cremoso sem fragrância','Sabonete sem fragrância','Sabonete corporal suave'][n],12],
  [1,24,['Loção leve sem óleo','Creme nutritivo sem fragrância','Loção sem fragrância','Loção hidratante'][n],8]]
}
const backLabel=p=>hasBack(p?.area)&&backTypes[p.backSkin]?backTypes[p.backSkin][0]:'Incluir as costas na rotina'
function backPage(){
 const p=state.profile,v=hasBack(p?.area)?p.backSkin:null,[tips,page]=backTips[v]||[]
 return `${subHead('Minhas costas')}<section class="card block"><h2>Como é a pele das costas?</h2><div class="chips">${backTypes.map(([t],n)=>chip(t,'backSet',v===n,{n})).join('')}</div>
 ${tips?`<p>${backTypes[v][1]}.</p><ul class="tips">${tips.map(t=>`<li>${t}</li>`).join('')}</ul><p class="help">Dicas gerais da <a href="${backAad+page}" target="_blank" rel="noopener">Academia Americana de Dermatologia</a>, em inglês. Não substituem uma consulta.</p>
 ${v?'':'<p>Já usa um produto para acne? Na Rotina, toque em “Incluir etapa” e depois em “Tratamento das costas”.</p>'}${adviceCard('Costas')}`:'<p class="help">Escolha uma opção e as etapas entram na sua rotina.</p>'}</section>
 <p class="help pad">Aqui mudam só as sugestões. Os seus produtos ficam como estão.</p>`
}
// Tocar de novo na opção marcada tira as costas. Os produtos da pessoa continuam na rotina.
acts.backSet=({n})=>{
 const p={...blank(),...state.profile},area=withPlace(state.profile?.area,4)
 retune(hasBack(state.profile?.area)&&p.backSkin===n?{...p,area:area-16,backSkin:null}:{...p,area,backSkin:n})
}

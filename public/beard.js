// Barba: como a pessoa usa e as etapas que entram na rotina.
// As dicas seguem a Academia Americana de Dermatologia (AAD).
const beardTypes=[['Curta','Por fazer ou rente ao rosto'],['Cheia','Cobre a pele e pede hidratação'],['Faço a barba','Rosto liso, com lâmina']]
const beardAad='https://www.aad.org/public/everyday-care/skin-care-'
const beardTips=[
 [['Lave o rosto e a barba com um produto suave.','Hidrate a pele embaixo dos fios.','Passe protetor solar também onde a barba é rala.'],'secrets/face/healthy-beard'],
 [['Lave a barba e a pele embaixo dela.','Use pouco óleo. Se surgirem espinhas, prefira um produto não comedogênico.','Coceira ou descamação que não passam pedem um dermatologista.'],'secrets/face/healthy-beard'],
 [['Faça a barba depois do banho, com a pele molhada.','Passe a lâmina no sentido do pelo.','Troque a lâmina depois de 5 a 7 usos.'],'basics/hair/how-to-shave']]
// Cada item: horário (0 manhã, 1 noite), etapa, nome, embalagem e dias. Quem não disse o tipo recebe a rotina curta.
function beardPlan({beard}){
 if(beard===2)return [[0,18,'Creme de barbear',3],[0,19,'Pós-barba sem álcool',6]]
 const wash=[1,17,'Shampoo de barba suave',9,{days:beard===1?[0,2,4]:[1,4]}],balm=[0,21,'Bálsamo de barba',10]
 return beard===1?[wash,[1,20,'Óleo de barba',7],balm]:[wash,balm]
}
const beardLabel=p=>hasBeard(p?.area)&&beardTypes[p.beard]?beardTypes[p.beard][0]:'Incluir a barba na rotina'
function beardPage(){
 const p=state.profile,v=hasBeard(p?.area)?p.beard:null,[tips,page]=beardTips[v]||[]
 return `${subHead('Minha barba')}<section class="card block"><h2>Como você usa a barba?</h2><div class="chips">${beardTypes.map(([t],n)=>chip(t,'beardSet',v===n,{n})).join('')}</div>
 ${tips?`<p>${beardTypes[v][1]}.</p><ul class="tips">${tips.map(t=>`<li>${t}</li>`).join('')}</ul><p class="help">Dicas gerais da <a href="${beardAad+page}" target="_blank" rel="noopener">Academia Americana de Dermatologia</a>, em inglês. Não substituem uma consulta.</p>`:'<p class="help">Escolha uma opção e as etapas entram na sua rotina.</p>'}</section>
 <p class="help pad">Aqui mudam só as sugestões. Os seus produtos ficam como estão.</p>`
}
// Tocar de novo na opção marcada tira a barba. Os produtos da pessoa continuam na rotina.
acts.beardSet=({n})=>{
 const p={...blank(),...state.profile},area=withPlace(state.profile?.area,3)
 retune(hasBeard(state.profile?.area)&&p.beard===n?{...p,area:area-8,beard:null}:{...p,area,beard:n})
}

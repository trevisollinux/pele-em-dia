// Ícones em SVG e pinturas em aquarela. As pinturas ficam em arte/.
const icons={
 routine:'M4 7l1.5 1.5L8 6M4 13l1.5 1.5L8 12M4 19l1.5 1.5L8 18M12 7h8M12 13h8M12 19h8',
 products:'M8 3h8v4H8zM6 21V10q0-3 3-3h6q3 0 3 3v11z',
 diary:'M6 3h12v18H6zM6 8h12M10 13h4',
 me:'M4.5 20.5c0-4 3.5-6 7.5-6s7.5 2 7.5 6M12 3.5a4 4 0 1 0 0 8 4 4 0 1 0 0-8Z',
 sun:'M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8ZM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3 19 19M5 19l1.7-1.7M17.3 6.7 19 5',
 moon:'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z',
 left:'m14.5 5-7 7 7 7',right:'m9.5 5 7 7-7 7',down:'m5 9.5 7 7 7-7',check:'m5 12.5 4.5 4.5L19 7',plus:'M12 5v14M5 12h14',close:'m6 6 12 12M6 18 18 6',
 camera:'M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 10a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 1 0 0-6.8Z',
 share:'M12 15V3m-4 4 4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7'
}
const ic=(name,size=24)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`
// A imagem é a foto que a pessoa tirou, a foto oficial da marca ou a ilustração, nesta ordem.
// O número gravado em cada produto é o da embalagem. Cada uma vira um frasco pintado, na cor da área.
const shapes=['pump','gota','pote','tubo','tubo','pote','frasco','gota','pump','frasco','pote','frasco','frasco']
const painted=['pump0','gota0','pote0','tubo0','frasco0','pump1','tubo1','frasco1','gota2','pote2','tubo2','frasco2']
const spare={gota1:'frasco1',pote1:'pump1',pump2:'frasco2'}
const packOf=p=>pictures[p.brand]?.[p.name]
function bottle(p){
 if(photoOk(p))return `<span class="bottle photo"><img src="${p.photo}" alt=""></span>`
 const pack=packOf(p)
 if(pack)return `<span class="bottle pack"><img src="arte/produtos/${pack}" alt="" loading="lazy"></span>`
 // A barba usa os frascos do cabelo, e as costas, os do corpo.
 const area=p.area==='Costas'?1:Math.min(2,places.indexOf(p.area)),name=(shapes[p.img]||(area===2?'frasco':'pump'))+Math.max(0,area)
 return `<span class="bottle"><img src="arte/${painted.includes(name)?name:spare[name]}.webp" alt="" loading="lazy"></span>`
}
// A fruta do app é uma preferência deste aparelho. Cada uma tem a sua pasta em arte/ e as suas cores no style.css.
const fruits={pepino:'Pepino',laranja:'Laranja',figo:'Figo'},fruitKey='peleemdia.fruta.v1'
let fruit=localStorage.getItem(fruitKey);if(!fruits[fruit])fruit='pepino'
const painting=(name,of=fruit)=>`arte/${of}/${name}.webp`
// A fatia da fruta marca cada cuidado feito. Com `part` menor que 1, aparece só uma fatia dela.
const slice=(part=1)=>`<i class="slice" ${part<1?`style="--v:${Math.round(part*360)}deg"`:''}>${part?`<img src="${painting('marca')}" alt="">`:''}</i>`

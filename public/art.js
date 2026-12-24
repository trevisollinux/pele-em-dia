// Desenhos do app, todos em SVG. As cores vêm do CSS: cada área tem a sua.
const icons={
 bell:'M6 10a6 6 0 0 1 12 0c0 4 1 5 2.5 7h-17C5 15 6 14 6 10M10 20.5q2 1.5 4 0',
 hair:'M4 21C8 17 3 4 12 4s4 13 8 17M12 8c-4 2 0 8-4 13M15 10c1 4-1 7 1.5 11M12 14q0 4-.5 7',
 routine:'M5 4h14v17H5zM9 2.5v3m6-3v3M8.5 13l2.5 2.5 4.5-5',
 shelf:'M2 20.5h20M5 20V10h6v10M6.5 10V6h3v4M14 20l-1-13h7l-1 13M13.5 11h6',
 book:'M12 6.5C9.5 4.5 6 4.5 3 5v14c3-.5 6.5-.5 9 1.5 2.5-2 6-2 9-1.5V5c-3-.5-6.5-.5-9 1.5v14',
 user:'M4.5 20.5c0-4 3.5-6 7.5-6s7.5 2 7.5 6M12 3.5a4 4 0 1 0 0 8 4 4 0 1 0 0-8Z',
 down:'m6.5 9.5 5.5 5.5 5.5-5.5',left:'m14.5 5-7 7 7 7',right:'m9.5 5 7 7-7 7',
 sliders:'M3 7h4m5 0h9M3 17h9m5 0h4M9.5 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5Zm5 10a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5Z',
 check:'m5 12.5 4.5 4.5L19 7',plus:'M12 5v14M5 12h14',close:'m6 6 12 12M6 18 18 6',edit:'m14 6 4 4M4 20l4.6-1 12-12a2 2 0 0 0-4-4l-12 12L4 20Z'
}
const ic=(name,size=20)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`
const celestial=[
 `<svg class="sky" aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7"><circle cx="24" cy="24" r="9.5"/><path d="M19 27a7 7 0 0 0 6 3.5M18 23.5h.1"/>${Array.from({length:16},(_,n)=>`<path d="${n%2?'M24 11.5V7.5':'M24 11.5V3.5'}" transform="rotate(${n*22.5} 24 24)"/>`).join('')}</svg>`,
 `<svg class="sky" aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="M29 6a18 18 0 1 0 13 26A15.5 15.5 0 0 1 29 6Z"/><path d="M12 17q-3 8 2 15M17 14q-4 9 2 21M37 8v7m-3.5-3.5h7M42 20v4m-2-2h4"/></svg>`]

// Fatia de laranja: um gomo para cada cuidado do dia. É o símbolo do app e o marcador de progresso.
function wedges(total){
 const at=(r,a)=>[(26+r*Math.sin(a)).toFixed(2),(26-r*Math.cos(a)).toFixed(2)].join(' ')
 if(total===1)return ['M26 9a17 17 0 1 0 .01 0Z']
 return Array.from({length:total},(_,i)=>{
 const step=2*Math.PI/total,a=i*step,gap=2.1/17,near=Math.max(3.4,1.7/Math.sin(Math.min(step,Math.PI)/2)),mid=a+step/2
 return `M${at(near,mid)}L${at(17,a+gap)}A17 17 0 ${step-2*gap>Math.PI?1:0} 1 ${at(17,a+step-gap)}Z`
 })
}
function slice(done,total=8,cls=''){
 const parts=Math.min(total,12),full=total>12?Math.floor(done/total*12):done
 return `<svg class="slice ${cls}" aria-hidden="true" viewBox="0 0 52 52"><circle class="rind" cx="26" cy="26" r="25"/><circle class="pith" cx="26" cy="26" r="21.5"/>${wedges(parts).map((d,i)=>`<path class="${i<full?'pulp':'dry'}" d="${d}"/>`).join('')}</svg>`
}

// Embalagens. `body` é o vidro, `cap` a tampa, `tag` a posição do rótulo [x,y,largura,altura].
const leaf='M0 5C-5 1-4-4 0-6 4-4 5 1 0 5ZM0 6v-8',drop='M0-6C3-2 4 0 4 2a4 4 0 0 1-8 0c0-2 1-4 4-8Z',sun='M0-3a3 3 0 1 0 .01 0M0-6v1M0 5v1M-6 0h1M5 0h1M-4-4l.7.7M3.3 3.3l.7.7M4-4l-.7.7M-3.3 3.3-4 4',
 moon='M2-5a5.5 5.5 0 1 0 3 7A5 5 0 0 1 2-5Z',wave='M-5-3q2.5-3 5 0t5 0M-5 1q2.5-3 5 0t5 0M-5 5q2.5-3 5 0t5 0',spark='M0-6 1.3-1.3 6 0 1.3 1.3 0 6-1.3 1.3-6 0-1.3-1.3Z',eyeMark='M-6 0Q0-6 6 0 0 6-6 0ZM0-1.5a1.5 1.5 0 1 0 .01 0'
const pump='M24 24h12v6H24zM28.5 14.5h3V24h-3zM17 10h18a4 4 0 0 1 4 4v1.5H23a5.5 5.5 0 0 1-6-5.5Z'
const shapes=[
 ['Frasco com válvula','M19 30h22a5 5 0 0 1 5 5v28a5 5 0 0 1-5 5H19a5 5 0 0 1-5-5V35a5 5 0 0 1 5-5Z',pump,[19,38,22,21],drop],
 ['Conta-gotas','M25 25h10v5c8 2 10 5 10 11v22a5 5 0 0 1-5 5H20a5 5 0 0 1-5-5V41c0-6 2-9 10-11Z','M26 16V9a4 4 0 0 1 8 0v7M23 16h14v9H23z',[19.5,41,21,20],leaf],
 ['Pote baixo','M12 47h36v13a8 8 0 0 1-8 8H20a8 8 0 0 1-8-8Z','M9 34h42v13H9zM15 38v5m5-5v5m5-5v5m5-5v5m5-5v5m5-5v5m5-5v5',[19,50.5,22,14],drop],
 ['Protetor solar','M14 11h32l-4.5 43h-23Z','M14 5h32v6H14zM19.5 54h21v14h-21z',[20.5,19,19,25],sun],
 ['Bisnaga','M14 11h32l-4.5 43h-23Z','M14 5h32v6H14zM19.5 54h21v14h-21z',[20.5,19,19,25],leaf],
 ['Pote alto','M13 37h34v24a7 7 0 0 1-7 7H20a7 7 0 0 1-7-7Z','M10 25h40v12H10zM16 29v4m5.5-4v4m5.5-4v4m5.5-4v4m5.5-4v4m5.5-4v4',[18.5,42,23,20],moon],
 ['Frasco de tampa','M24 21h12c5 1 8 5 8 11v31a5 5 0 0 1-5 5H21a5 5 0 0 1-5-5V32c0-6 3-10 8-11Z','M24 7h12v14H24z',[20.5,36,19,24],leaf],
 ['Óleo','M26 23h8v7c8 3 13 9 13 18 0 12-7 20-17 20S13 60 13 48c0-9 5-15 13-18Z','M25 17h10v6H25zM30 6a5.5 5.5 0 1 0 .01 0Z',[20.5,40,19,19],drop],
 ['Loção com válvula','M20 29h20a6 6 0 0 1 6 6v27a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6V35a6 6 0 0 1 6-6Z','M24 23h12v6H24zM28.5 13.5h3V23h-3zM17 9h18a4 4 0 0 1 4 4v1.5H23A5.5 5.5 0 0 1 17 9Z',[19,37,22,22],wave],
 ['Shampoo','M19 19h22a4 4 0 0 1 4 4v41a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4V23a4 4 0 0 1 4-4Z','M21 9h18v10H21zM21 14h18',[19.5,28,21,30],wave],
 ['Máscara em pote','M8 36h44l-3 27a5 5 0 0 1-5 5H16a5 5 0 0 1-5-5Z','M5 25h50v11H5zM11 28.5v4m6.3-4v4m6.3-4v4m6.3-4v4m6.3-4v4m6.3-4v4m6.3-4v4',[18.5,42,23,20],wave],
 ['Spray','M20 32c0-4 4-6 6-7h8c2 1 6 3 6 7v31a5 5 0 0 1-5 5H25a5 5 0 0 1-5-5Z','M25 16h10v9H25zM22 7h14v9H22zM18 10.5h4',[22.5,37,15,23],spark],
 ['Sabonete em barra','M9 44a6 6 0 0 1 6-6h30a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H15a6 6 0 0 1-6-6Z','',[20,38,20,30],leaf]
]
const areaClass={Rosto:'rosto',Corpo:'corpo',Cabelo:'cabelo'}
// `letter` troca o desenho do rótulo pela inicial do tratamento capilar.
function pic(n,area='Rosto',cls='',letter=''){
 const [,body,cap,[x,y,w,h],mark]=shapes[n]||shapes[0]
 return `<svg class="product ${areaClass[area]||'rosto'} ${cls}" aria-hidden="true" viewBox="0 0 60 72"><path class="glass" d="${body}"/>${cap?`<path class="cap" d="${cap}"/>`:''}<rect class="tag0" x="${x}" y="${y}" width="${w}" height="${h}"/><rect class="tag1" x="${x+1.8}" y="${y+1.8}" width="${w-3.6}" height="${h-3.6}"/>${letter?`<text class="letter" x="${x+w/2}" y="${y+h/2+5}">${letter}</text>`:`<path class="mark" transform="translate(${x+w/2} ${y+h/2})" d="${mark}"/>`}</svg>`
}
const picOf=(p,cls)=>pic(p.img,p.area,cls,p.turn)
// Fios de cada curvatura, usados na pergunta sobre o cabelo.
const curls=['M10 4v40M20 4v40M30 4v40','M10 4q8 7 0 13t0 13 0 14M20 4q8 7 0 13t0 13 0 14M30 4q8 7 0 13t0 13 0 14','M9 4c9 0 9 9 2 9s-5-7 1-5 7 13-1 14-6-8 1-6 7 13-1 14-6-8 1-6 6 10 1 13M27 4c9 0 9 9 2 9s-5-7 1-5 7 13-1 14-6-8 1-6 7 13-1 14-6-8 1-6 6 10 1 13','M8 4l7 4-7 4 7 4-7 4 7 4-7 4 7 4-7 4 7 4-7 4M24 4l7 4-7 4 7 4-7 4 7 4-7 4 7 4-7 4 7 4-7 4']
const curl=n=>curls[n]?`<svg class="curl" aria-hidden="true" viewBox="0 0 40 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${curls[n]}"/></svg>`:'<span class="curl" aria-hidden="true">?</span>'

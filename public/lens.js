// Acha no catálogo os produtos mais parecidos com o que está escrito no rótulo fotografado.
// `lines` são as linhas lidas na foto, {text,box}. Devolve {brand,items}: a marca lida, se houver, e os produtos.
const labelWords=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 // "PS-01", "PS 01" e "PS01" são o mesmo código, e "SPF 60" vale como uma palavra só.
 .replace(/\bspf\b/g,'fps').replace(/\b([a-z]{1,3})[\s.-]?(\d{1,3})\b/g,'$1$2').match(/[a-z0-9]+/g)||[]
// Palavras que não distinguem um produto. "Eau thermale" está em todo rótulo da Avène.
const dull=new Set('de do da dos das com para por em no na um uma the and for of with le la les et pour facial skin care pele peles eau thermale'.split(' '))
// O rótulo pode estar em inglês, francês ou espanhol. Estas palavras dizem o tipo do produto, na ordem das etapas.
const labelKinds=[/\b(cleans\w*|wash|nettoyant\w*|limpeza|limpiador\w*|sabonete|soap|foam|micellar|micelar)\b/,/\b(serum|ampoule|essence|concentre)\b/,/\b(moistur\w*|cream|creme|crema|lotion|locao|hidratante|hydratant\w*|baume|balm|emulsion)\b/,/\b(fps\d*|sunscreen|sunblock|solar|solaire|sun)\b/,/\b(body wash|sabonete|banho|douche|shower)\b/,/\b(body|corporal|corps|maos|hands?|mains)\b/,/\b(fps\d*|solar|sunscreen)\b/,null,/\b(toner|tonico|tonique|micelar|micellar)\b/,/\b(eyes?|olhos|yeux|ojos|augen\w*)\b/,/\b(mask|mascara|masque)\b/,/\b(shampoo\w*|bain)\b/,/\b(conditioner|condicionador|fondant)\b/,/\b(mask|mascara|masque)\b/,/\b(leave|pentear|styling|finalizador)\b/,/\b(oil|oleo|huile)\b/,/\b(ampola|treatment|tratamento|serum)\b/,/\b(shampoo\w*|wash)\b/,/\b(barbear|shaving|rasage|espuma)\b/,/\b(pos ?barba|after ?shave|apres rasage)\b/,/\b(oil|oleo|huile)\b/,/\b(balm|balsamo|baume)\b/,null,null,null]
let index
function buildIndex(){
 const seen=new Map,brands=new Map,rows=catalog.map(p=>{
  const words=[...new Set(labelWords(p.name).filter(w=>w.length>1&&!dull.has(w)))],brand=clean(p.brand)
  words.forEach(w=>seen.set(w,(seen.get(w)||0)+1))
  // O nome de uma marca de uma palavra só precisa aparecer inteiro: "natural" não é Natura.
  brands.set(brand,{name:p.brand,single:labelWords(p.brand).length<2})
  return {p,brand,words}
 })
 // Palavra rara diz mais: "cicaplast" vale mais que "hidratante".
 return {rows,brands,weight:new Map([...seen].map(([w,n])=>[w,Math.log(1+rows.length/n)]))}
}
// Distância de edição, parando quando passa de `max`.
function apart(a,b,max){
 if(Math.abs(a.length-b.length)>max)return max+1
 let row=[...Array(b.length+1).keys()]
 for(let i=1;i<=a.length;i++){
  const next=[i];let low=i
  for(let j=1;j<=b.length;j++){next[j]=Math.min(row[j]+1,next[j-1]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));low=Math.min(low,next[j])}
  if(low>max)return max+1
  row=next
 }
 return row[b.length]
}
function lookAlike(lines,most=6){
 index||=buildIndex()
 // O nome do produto costuma ser o texto grande. A letra miúda conta menos.
 const size=l=>Math.min(l.box[2]-l.box[0],l.box[3]-l.box[1]),tall=Math.max(1,...lines.map(size).sort((a,b)=>b-a).slice(1,3))
 const read=new Map,glued=lines.map(l=>({s:clean(l.text),big:.4+.6*Math.min(1,size(l)/tall)}))
 lines.forEach((l,i)=>labelWords(l.text).forEach(w=>read.set(w,Math.max(read.get(w)||0,glued[i].big))))
 const words=[...read.keys()],text=words.join(' '),whole=glued.map(l=>l.s).join(' '),joined=whole.replaceAll(' ','')
 const kinds=labelKinds.map(k=>!!k?.test(text)),sunny=/\b(fps\d*|uva|uvb|sunscreen|solar|solaire)\b/.test(text)
 // O leitor às vezes junta ou erra letras. Palavra longa aceita um ou dois erros; código e número, nenhum.
 const found=w=>{
  if(read.has(w))return read.get(w)
  if(/\d/.test(w)){
   const n=w.match(/^fps(\d+)$/)?.[1]
   return n?sunny&&read.has(n)?.9*read.get(n):0:w.length>3?.9*Math.max(0,...glued.filter(l=>l.s.includes(w)).map(l=>l.big)):0
  }
  if(w.length<4)return 0
  const inside=glued.filter(l=>l.s.includes(w))
  if(inside.length)return .95*Math.max(...inside.map(l=>l.big))
  const max=w.length>7?2:w.length>4?1:0
  return max?.75*Math.max(0,...words.filter(r=>r.length>3&&(r[0]===w[0]||r.at(-1)===w.at(-1))&&!index.weight.has(r)&&apart(w,r,max)<=max).map(r=>read.get(r))):0
 }
 const hits=new Map([...index.weight.keys()].map(w=>[w,found(w)]))
 const brandHit=(b,{single})=>{
  if(single?read.has(b)||glued.some(l=>l.s===b):joined.includes(b))return 1
  const max=b.length>7?2:1
  return b.length>4&&words.some(r=>r.length>3&&!r.startsWith(b)&&!index.weight.has(r)&&apart(b,r,max)<=max)?.8:0
 }
 const brands=new Map([...index.brands].map(([b,x])=>[b,brandHit(b,x)])),known=Math.max(...brands.values())
 const items=index.rows.map(({p,brand,words})=>{
  let got=0,total=0,wrong=false
  for(const w of words){const v=index.weight.get(w),h=hits.get(w);total+=v;got+=v*h;if(!h&&sunny&&/^fps\d/.test(w))wrong=true}
  const b=brands.get(brand)
  // Se o rótulo fala em proteção solar, o hidratante da mesma linha não é o produto.
  if(kinds[3]&&![3,6].includes(p.step)&&!words.some(w=>/^fps/.test(w)))wrong=true
  // Marca lida na foto pesa muito: se a foto mostra outra marca, este perde a vez. O FPS diferente também conta contra.
  return {p,got,score:(got*Math.sqrt(got/(total||1))+5*b+(kinds[p.step]?1.5:0))*(known&&!b?.45:1)*(wrong?.8:1)}
 }).filter(r=>r.got>0&&r.score>(known?4:6)).sort((a,b)=>b.score-a.score)
 // Bem abaixo do primeiro, já não é parecido.
 return {brand:known?index.brands.get([...brands].find(([,v])=>v===known)[0]).name:'',items:items.filter(r=>r.score>items[0].score*.5).slice(0,most)}
}

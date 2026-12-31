// Sugestões de produto conforme o perfil. Os produtos que a pessoa escolheu nunca são trocados por elas.
const blank=()=>({area:0,skin:null,bodySkin:null,goal:0,beard:null,backSkin:null,...hairDefaults})
function suggest(p){
 const {area,skin,bodySkin,goal,gentle}=p,lists=[[],[]],extra=goal===1
 // when: 0 manhã, 1 noite, 2 os dois.
 const add=(when,n,name,img,more)=>[0,1].forEach(i=>when!==1-i&&lists[i].push({step:stepTypes[n],name,img,area:areaOf(n),...more}))
 if(hasFace(area)){
  const soft=p.sensitive||skin===4||gentle,dry=skin===1,light=skin===2||skin===3
  add(2,0,soft?'Gel suave sem fragrância':dry?'Loção de limpeza suave':light?'Gel de limpeza leve':'Gel de limpeza suave',0)
  if(extra){
   add(1,10,soft?'Máscara hidratante sem fragrância':light?'Máscara de argila':'Máscara hidratante',5,{days:[6]})
   add(2,1,soft?'Sérum hidratante sem fragrância':'Sérum hidratante',1)
   add(1,9,soft?'Creme para os olhos sem fragrância':'Creme para os olhos',4)
  }
  add(2,2,soft?'Creme sem fragrância':dry?'Creme hidratante nutritivo':light?'Gel-creme hidratante':'Creme hidratante facial',2)
  add(0,3,soft?'Protetor sem fragrância FPS 50':light?'Protetor facial leve FPS 50':'Protetor facial FPS 50',3)
 }
 if(hasBody(area)){
  const soft=p.bodySensitive||bodySkin===4||gentle,dry=bodySkin===1,rough=bodySkin===2,light=bodySkin===3
  add(1,4,soft?'Sabonete sem fragrância':dry||rough?'Sabonete cremoso suave':light?'Sabonete líquido de limpeza leve':'Sabonete corporal suave',12)
  add(extra||rough?2:1,5,rough?(soft?'Creme corporal intensivo sem fragrância':'Creme corporal intensivo'):soft?'Loção sem fragrância':dry?'Creme corporal nutritivo':light?'Loção corporal leve':'Loção hidratante',8)
  add(0,6,light?'Protetor corporal leve FPS 50':'Protetor corporal FPS 50',3)
 }
 if(hasHair(area))lists[p.washAt].push(...hairPlan(p))
 if(hasBeard(area))beardPlan(p).forEach(s=>add(...s))
 if(hasBack(area))backPlan(p).forEach(s=>add(...s))
 return lists
}
// Nomes que o app já sugeriu, nesta versão e nas anteriores. É assim que ele reconhece uma sugestão sem marca.
let suggested
function isSuggestion(p){
 if(p.brand||p.own)return false
 if(!suggested){
  suggested=new Set(['Espuma de limpeza suave','Creme noturno','Protetor solar FPS 50','Protetor sem fragrância FPS 50','Protetor FPS 50 nas áreas expostas'])
  const all=p=>suggest(p).flat().forEach(x=>suggested.add(x.name))
  for(const goal of [0,1])for(const gentle of [false,true])for(let n=0;n<6;n++)all({...blank(),area:2,skin:n,bodySkin:n,goal,gentle})
  for(let hair=0;hair<5;hair++)for(let scalp=0;scalp<5;scalp++)for(const strands of [[],[0]])all({...blank(),area:3,hair,scalp,strands,washDays:[0,2,4]})
  beardTypes.forEach((_,beard)=>all({...blank(),area:7,beard}))
  for(const gentle of [false,true])backTypes.forEach((_,backSkin)=>all({...blank(),area:15,backSkin,gentle}))
 }
 return suggested.has(p.name)
}
// Etapa ainda sem o produto da pessoa: uma sugestão do app ou, com `own`, uma que ela mesma incluiu.
const isExample=p=>!p.brand&&(!!p.own||isSuggestion(p))
const slotOf=p=>p.step+'|'+(p.turn||'')
function newProduct(s){const p={...s,id:crypto.randomUUID()};state.products.push(p);return p.id}
const setDays=(p,days)=>{delete p.days;if(days)p.days=days}
// Aplica um perfil novo à rotina. Troca as sugestões que mudaram e acrescenta só as etapas que o perfil
// anterior não tinha, para não trazer de volta o que a pessoa tirou.
function retune(next,before=state.profile||blank()){
 const old=suggest(before),want=suggest(next),made={},hair=[...new Set(state.plan.flat())].filter(washes)
 const newWash=!hasHair(before.area)||!same(before.washDays,next.washDays)
 state.profile=next
 // Mudar a lavagem de horário leva junto todos os produtos de cabelo.
 if(hasHair(next.area)&&(!hasHair(before.area)||before.washAt!==next.washAt))
  state.plan=state.plan.map((list,i)=>[...list.filter(id=>!hair.includes(id)),...(i===next.washAt?hair:[])])
 state.plan=state.plan.map((list,i)=>{
  const was=new Map([...old[1-i].filter(s=>s.area==='Cabelo'),...old[i]].map(s=>[slotOf(s),s])),slots=new Map(want[i].map(s=>[slotOf(s),s])),out=[]
  for(const id of list){
   const p=find(id),slot=p&&slotOf(p),s=slots.get(slot)
   if(!p)continue
   slots.delete(slot)
   if(!isSuggestion(p)){
    if(s&&washes(id)&&!p.turn&&newWash)setDays(p,s.days)
    out.push(id)
   }else if(s){
    // O produto sugerido muda de nome, mas continua o mesmo: as marcações do dia não se perdem.
    if((made[slot]??=id)===id){
     Object.assign(p,{name:s.name,img:s.img})
     if(!same(was.get(slot)?.days,s.days))setDays(p,s.days)
    }
    out.push(made[slot])
   }
  }
  for(const [slot,s] of slots)if(!was.has(slot))out.push(made[slot]??=newProduct(s))
  return out.sort((a,b)=>byOrder(find(a),find(b)))
 })
 const used=new Set(state.plan.flat())
 state.products=state.products.filter(p=>used.has(p.id)||!isSuggestion(p))
 save();draw()
}

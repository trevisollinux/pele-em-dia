// Metas de dias seguidos e compartilhamento.
// O dia conta quando a rotina da manhã ou da noite é concluída. Ele fica gravado em state.done
// para que mudanças posteriores na rotina não apaguem a sequência.
const milestones=[3,7,10,21,30,60,100,365]
const days=n=>plural(n,'dia','dias')
const streakLabel=n=>n===1?'1 dia de cuidado':n+' dias seguidos'
const isDone=d=>[0,1].some(i=>{const list=planOn(i,d);return list.length&&list.every(id=>state.checks[d]?.[i+'-'+id])})
// Um dia sem nenhuma etapa prevista não soma nem interrompe a sequência.
const isRest=d=>!planOn(0,d).length&&!planOn(1,d).length
function record(d){if(d>today())return;if(isDone(d))state.done[d]=true;else delete state.done[d]}
function streak(){
 let d=today(),n=0,rest=0
 if(!state.done[d])d=shift(d,-1)
 for(;rest<7;d=shift(d,-1)){
 if(state.done[d]){n++;rest=0}else if(isRest(d))rest++;else break
 }
 return n
}
function bestStreak(){
 let best=0,run=0,prev=''
 Object.keys(state.done).sort().forEach(d=>{
 let next=prev&&shift(prev,1)
 for(let i=0;i<7&&next&&next<d&&isRest(next);i++)next=shift(next,1)
 run=next===d?run+1:1;prev=d;best=Math.max(best,run)
 })
 return best
}
const goalText=()=>{const n=streak();return n?streakLabel(n):'Comece hoje a sua sequência'}
let shareFile
acts.goals=()=>showGoals()
function showGoals(reached){
 const n=streak(),best=Math.max(n,bestStreak()),next=milestones.find(m=>m>n)
 pop(reached?`Meta de ${days(reached)}!`:n?streakLabel(n):'Dias seguidos',`<p>${reached?'Você cuidou de si por '+days(reached)+' sem falhar.':n&&next?`Mais ${days(next-n)} para a próxima meta.`:'O dia conta quando você completa a manhã ou a noite.'}${best>n?` Sua melhor sequência foi de ${days(best)}.`:''}</p>
 <ul class="badges">${milestones.map(m=>`<li class="${best>=m?'won':''}">${slice(best>=m?1:0)}<b>${m}</b><small>dias<span class="sr">${best>=m?', alcançada':', a alcançar'}</span></small></li>`).join('')}</ul>
 ${n?`<button class="main" data-act="shareImage">${ic('share',22)}Compartilhar imagem</button><p class="help">A imagem mostra só a sua sequência, sem produtos nem anotações.</p>`:''}`)
 // A imagem é preparada antes do toque, pois o celular só abre o compartilhamento logo após a ação da pessoa.
 shareFile=n?storyImage(n):null
 shareFile?.catch(()=>{})
}
const appUrl=location.origin+location.pathname.replace(/index\.html$/,'')
const picture=src=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=src})
// Imagem de 1080 x 1920 para stories: a sequência sobre o cimento, entre pedaços da fruta escolhida.
async function storyImage(n){
 const files=['cimento','fatia1','ramo','meia','fatia2','fatia3','inteira'],[floor,...art]=await Promise.all(files.map(f=>picture(f==='cimento'?'arte/cimento.webp':painting(f))))
 await Promise.all([400,500,600].map(w=>document.fonts.load(w+' 60px livvic')))
 const c=document.createElement('canvas'),x=c.getContext('2d');c.width=1080;c.height=1920
 const fit=Math.max(1080/floor.width,1920/floor.height);x.fillStyle='#ebe6db';x.fillRect(0,0,1080,1920)
 x.drawImage(floor,(1080-floor.width*fit)/2,(1920-floor.height*fit)/2,floor.width*fit,floor.height*fit)
 const put=(k,cx,cy,w,turn)=>{const i=art[k],h=w*i.height/i.width;x.save();x.shadowColor='#4d5a4c80';x.shadowBlur=26;x.shadowOffsetX=26;x.shadowOffsetY=44;x.translate(cx,cy);x.rotate(turn*Math.PI/180);x.drawImage(i,-w/2,-h/2,w,h);x.restore()}
 put(1,760,250,430,200);put(0,930,520,520,0);put(2,240,170,330,165);put(3,170,1580,300,-20);put(4,960,1700,360,40);put(5,560,1760,170,14)
 x.textAlign='center'
 const write=(t,y,font,color,space='0px')=>{x.font=font;x.fillStyle=color;x.letterSpacing=space;x.fillText(t,540,y)}
 write(String(n),1080,`500 ${n>99?360:430}px livvic`,'#25241e','-16px')
 write(n===1?'dia de cuidado':'dias seguidos de cuidado',1190,'600 66px livvic','#25241e','-1px')
 write('Pele em Dia',1345,'600 52px livvic',getComputedStyle(document.body).getPropertyValue('--action'))
 write(appUrl.replace(/^https?:\/\/|\/$/g,''),1410,'500 42px livvic','#25241e')
 const blob=await new Promise(done=>c.toBlob(done,'image/jpeg',.92))
 return new File([blob],'pele-em-dia.jpg',{type:'image/jpeg'})
}
acts.shareImage=async()=>{
 let file
 try{file=await shareFile}catch{}
 if(!file){toast('Não foi possível criar a imagem. Tente de novo.');return}
 if(navigator.canShare?.({files:[file]})){
  try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
 }
 const a=document.createElement('a')
 a.href=URL.createObjectURL(file);a.download=file.name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 modal.close();toast('Imagem salva. Agora é só postar.')
}
acts.shareLink=async()=>{
 const data={title:'Pele em Dia',text:'Estou organizando meus cuidados com pele e cabelo no Pele em Dia:',url:appUrl}
 if(navigator.share){
  try{await navigator.share(data);return}catch(e){if(e.name==='AbortError')return}
 }
 try{await navigator.clipboard.writeText(appUrl);toast('Link copiado.')}catch{toast('Copie o link: '+appUrl)}
}

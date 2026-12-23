// Metas de dias seguidos e compartilhamento.
// O dia conta quando a rotina da manhã ou da noite é concluída. Ele fica gravado em state.done
// para que mudanças posteriores na rotina não apaguem a sequência.
const milestones=[3,7,10,21,30,60,100,365]
const petal='M24 27C14 19 15 1 25 1c12-1 10 17 2 26Z'
const plural=n=>n+(n===1?' dia':' dias')
const streakLabel=n=>n===1?'1 dia de cuidado':n+' dias seguidos'
function flower(part){
 const filled=part>0?Math.max(1,Math.floor(part*6)):0
 return `<svg class="flower" aria-hidden="true" viewBox="0 0 52 52">${[0,1,2,3,4,5].map(i=>`<path d="${petal}" transform="rotate(${i*60} 26 26)" fill="${i<filled?'#c14a63':'#f1d9d9'}"/>`).join('')}<circle cx="26" cy="26" r="6" fill="${filled?'#ffce73':'#fff6ea'}"/></svg>`
}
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
function streakCard(){
 const n=streak(),next=milestones.find(m=>m>n),left=next-n
 const text=!n?'Complete a rotina da manhã ou da noite para contar o dia.':!state.done[today()]?isRest(today())?'Hoje não há etapas previstas. Sua sequência continua.':`Conclua uma rotina hoje para chegar a ${plural(n+1)}.`:next?`${left===1?'Falta':'Faltam'} ${plural(left)} para a meta de ${next}.`:'Você alcançou todas as metas.'
 return `<section class="streak card" aria-label="Sequência de cuidados">${flower(next?n/next:1)}<div><h2>${n?streakLabel(n):'Comece sua sequência'}</h2><p>${text}</p></div><button class="smallBtn" data-act="goals">Metas</button></section>`
}
let shareFile
function showGoals(reached){
 const n=streak(),best=bestStreak()
 pop(reached?`Meta de ${plural(reached)} alcançada!`:'Suas metas',`<p>${n?`Sequência atual: <strong>${plural(n)}</strong>`:'Sua próxima sequência começa hoje.'}${best>n?` · Melhor: <strong>${plural(best)}</strong>`:''}</p>
 <ul class="badges">${milestones.map(m=>`<li class="${best>=m?'won':''}">${flower(best>=m?1:0)}<b>${plural(m)}</b><small>${best>=m?'Alcançada':'A alcançar'}</small></li>`).join('')}</ul>
 <p class="help">O dia conta quando você completa a rotina da manhã ou da noite.${n?' A imagem mostra só a sua sequência, sem produtos nem anotações.':''}</p>
 <div class="actions">${n?`<button class="secondary" data-act="shareLink">Enviar link do app</button><button class="primary" data-act="shareImage">${shareIcon}Compartilhar imagem</button>`:`<button class="primary" data-act="shareLink">${shareIcon}Enviar link do app</button>`}</div>`,'Dias seguidos de cuidado')
 // A imagem é preparada antes do toque, pois o celular só abre o compartilhamento logo após a ação da pessoa.
 shareFile=n?storyImage(n):null
 shareFile?.catch(()=>{})
}
const shareIcon='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m-4 4 4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>'
const appUrl=location.origin+location.pathname.replace(/index\.html$/,'')
async function storyImage(n){
 const art=new Image();art.src='ritual.webp'
 await Promise.all([art.decode(),document.fonts.load('400 100px fr'),document.fonts.load('400 40px dm'),document.fonts.load('700 40px dm')])
 const c=document.createElement('canvas'),x=c.getContext('2d')
 c.width=1080;c.height=1920
 x.fillStyle='#ffe3e1';x.fillRect(0,0,1080,1920)
 const drawFlower=(cx,cy,size)=>{
 x.save();x.translate(cx,cy);x.scale(size/52,size/52)
 for(let i=0;i<6;i++){x.save();x.rotate(i*Math.PI/3);x.translate(-26,-26);x.fillStyle='#c14a63';x.fill(new Path2D(petal));x.restore()}
 x.beginPath();x.arc(0,0,6,0,7);x.fillStyle='#ffce73';x.fill();x.restore()
 }
 const write=(text,y,font,color,spacing='0px')=>{x.font=font;x.fillStyle=color;x.letterSpacing=spacing;x.fillText(text,540,y)}
 x.textAlign='center'
 drawFlower(540,350,150)
 write('pele em dia',505,'400 88px fr','#872b43','-4px')
 write(String(n),890,'400 380px fr','#612735','-12px')
 write(n===1?'dia de skincare':'dias seguidos de skincare',990,'400 72px fr','#612735','-2px')
 x.drawImage(art,0,1075,1080,450)
 write(appUrl.replace(/^https?:\/\/|\/$/g,''),1590,'700 36px dm','#9f344f')
 const blob=await new Promise(done=>c.toBlob(done,'image/jpeg',.92))
 return new File([blob],'pele-em-dia.jpg',{type:'image/jpeg'})
}
async function shareImage(){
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
async function shareLink(){
 const data={title:'Pele em Dia',text:'Estou organizando minha rotina de skincare no Pele em Dia:',url:appUrl}
 if(navigator.share){
 try{await navigator.share(data);return}catch(e){if(e.name==='AbortError')return}
 }
 try{await navigator.clipboard.writeText(appUrl);modal.close();toast('Link copiado.')}
 catch{modal.close();toast('Copie o link: '+appUrl)}
}
document.addEventListener('click',e=>{
 const act=e.target.closest('[data-act]')?.dataset.act
 if(act==='goals')showGoals()
 if(act==='shareImage')shareImage()
 if(act==='shareLink')shareLink()
})

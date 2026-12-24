// Metas de dias seguidos e compartilhamento.
// O dia conta quando a rotina da manhã ou da noite é concluída. Ele fica gravado em state.done
// para que mudanças posteriores na rotina não apaguem a sequência.
const milestones=[3,7,10,21,30,60,100,365]
const plural=n=>n+(n===1?' dia':' dias')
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
function streakBar(){
 const n=streak(),next=milestones.find(m=>m>n),left=next-n
 const text=!n?'Vale completar só a manhã ou só a noite.':!state.done[today()]?isRest(today())?'Hoje é livre, a sequência continua.':'Conclua uma rotina hoje para continuar.':next?`${left===1?'Falta':'Faltam'} ${plural(left)} para a meta de ${next}.`:'Você alcançou todas as metas.'
 return `<button class="streak" data-act="goals"><span><b>${n?streakLabel(n):'Comece sua sequência'}</b> <span>${text}</span></span>${ic('right',18)}</button>`
}
let shareFile
function showGoals(reached){
 const n=streak(),best=bestStreak()
 pop(reached?`Meta de ${plural(reached)} alcançada!`:'Suas metas',`<p>${n?`Sequência atual: <strong>${plural(n)}</strong>`:'Sua próxima sequência começa hoje.'}${best>n?` · Melhor: <strong>${plural(best)}</strong>`:''}</p>
 <ul class="badges">${milestones.map(m=>`<li class="${best>=m?'won':''}">${slice(best>=m?8:0)}<b>${plural(m)}</b><small>${best>=m?'Alcançada':'A alcançar'}</small></li>`).join('')}</ul>
 <p class="help">O dia conta quando você completa a rotina da manhã ou da noite.${n?' A imagem mostra só a sua sequência, sem produtos nem anotações.':''}</p>
 <div class="actions">${n?`<button class="secondary" data-act="shareLink">Enviar link do app</button><button class="primary" data-act="shareImage">${shareIcon}Compartilhar imagem</button>`:`<button class="primary" data-act="shareLink">${shareIcon}Enviar link do app</button>`}</div>`,'Dias seguidos de cuidado')
 // A imagem é preparada antes do toque, pois o celular só abre o compartilhamento logo após a ação da pessoa.
 shareFile=n?storyImage(n):null
 shareFile?.catch(()=>{})
}
const shareIcon='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3m-4 4 4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>'
const appUrl=location.origin+location.pathname.replace(/index\.html$/,'')
// Rótulo de botica em 1080 x 1920, com a sequência em destaque.
async function storyImage(n){
 await Promise.all(['700 100px besley','400 40px franklin','700 40px franklin'].map(f=>document.fonts.load(f)))
 const c=document.createElement('canvas'),x=c.getContext('2d'),paper='#f3e9d7',ink='#33241c'
 c.width=1080;c.height=1920
 x.fillStyle='#344633';x.fillRect(0,0,1080,1920)
 x.fillStyle='#dcc16e'
 for(const y of [70,1850])for(let i=0;i<27;i++){x.save();x.translate(20+i*40,y);x.rotate(Math.PI/4);x.fillRect(-10,-10,20,20);x.restore()}
 // Moldura com cantos recortados.
 const frame=(m,r)=>{const [l,t,w,h]=[90+m,150+m,900-2*m,1620-2*m],p=new Path2D();p.moveTo(l+r,t);p.lineTo(l+w-r,t);p.arc(l+w,t,r,Math.PI,Math.PI/2,true);p.lineTo(l+w,t+h-r);p.arc(l+w,t+h,r,-Math.PI/2,Math.PI,true);p.lineTo(l+r,t+h);p.arc(l,t+h,r,0,-Math.PI/2,true);p.lineTo(l,t+r);p.arc(l,t,r,Math.PI/2,0,true);p.closePath();return p}
 x.fillStyle=paper;x.fill(frame(0,56));x.strokeStyle=ink;x.lineWidth=5;x.stroke(frame(22,56));x.lineWidth=2;x.stroke(frame(34,56))
 const orange=(cx,cy,size)=>{
 x.save();x.translate(cx-size/2,cy-size/2);x.scale(size/52,size/52)
 for(const [r,color] of [[25,'#c4692a'],[21.5,'#fbf0d8']]){x.beginPath();x.arc(26,26,r,0,7);x.fillStyle=color;x.fill()}
 x.fillStyle='#dd8a3f';wedges(8).forEach(d=>x.fill(new Path2D(d)));x.restore()
 }
 const write=(text,y,font,color,spacing='0px')=>{x.font=font;x.fillStyle=color;x.letterSpacing=spacing;x.fillText(text,540,y)}
 const rule=y=>{x.fillStyle=ink;x.fillRect(240,y,600,3);x.fillRect(240,y+9,600,1.5)}
 x.textAlign='center'
 write('Pele em Dia',405,'700 92px besley','#344633','-2px')
 write('Rosto, corpo e cabelo',475,'400 38px franklin',ink)
 rule(535)
 orange(540,790,380)
 write(String(n),1275,`700 ${n>99?270:320}px besley`,'#862e50','-8px')
 write(n===1?'dia de cuidado':'dias seguidos de cuidado',1375,'700 58px besley',ink,'-1px')
 rule(1465)
 write('Monte a sua rotina em',1575,'400 38px franklin',ink)
 write(appUrl.replace(/^https?:\/\/|\/$/g,''),1635,'700 44px franklin','#862e50')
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
 const data={title:'Pele em Dia',text:'Estou organizando meus cuidados com pele e cabelo no Pele em Dia:',url:appUrl}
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

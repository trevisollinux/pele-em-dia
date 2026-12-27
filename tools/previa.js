// Só na prévia, que não tem servidor: o aviso de exemplo sai do próprio navegador, para ver como fica.
account.push='previa'
navigator.serviceWorker?.register('sw.js').catch(()=>{})
const showSample=async(title,body,slot)=>(await worker()).showNotification(title,{body,icon:'pepino-192.png',badge:'aviso.png',lang:'pt-BR',tag:'rotina',renotify:true,data:{slot}})
sendReminder=async(times,welcome)=>{
 if(welcome===undefined)return
 await showSample('Lembretes ligados','O aviso chega assim, às '+times.filter(Boolean).join(' e às ')+'.')
 const slot=times[1]?1:0,n=planOn(slot,today()).length
 setTimeout(()=>{showSample('Hora da rotina da '+['manhã','noite'][slot],n===1?'É só 1 cuidado.':`São ${n} cuidados.`,slot);toast('Exemplo. No app, ele chega na hora escolhida.')},10000)
}
dropReminder=async()=>{}
// previa/?nova apaga os dados da prévia neste aparelho e abre o app como na primeira visita.
if(/[?&]nova\b/.test(location.search)){
 history.replaceState(null,'',location.pathname)
 localStorage.removeItem(db);localStorage.removeItem(skipKey);state=seed();intro=freshIntro();go('home')
}

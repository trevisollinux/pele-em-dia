// Com internet, usa sempre a versão nova. Sem internet, abre a última que foi guardada.
const cacheName='pele-em-dia'
const files=['./','style.css','catalog.js','skin.js','picker.js','goals.js','app.js','account.js','flor.svg','ritual.webp','app.webmanifest','icone-192.png','DMSans_400Regular.woff','DMSans_700Bold.woff','Fraunces_400Regular.woff','Fraunces_700Bold.woff','Caveat_700Bold.woff',...Array.from({length:9},(_,n)=>`p${n}.webp`)]
self.addEventListener('install',e=>{e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files)));self.skipWaiting()})
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||url.origin!==location.origin||url.pathname.includes('/api/'))return
 // A volta do login traz ?conta=, mas a página guardada é a mesma.
 const key=e.request.mode==='navigate'&&url.pathname.endsWith('/')?url.origin+url.pathname:e.request
 e.respondWith(fetch(e.request).then(res=>{
 if(res.ok&&res.type==='basic'){const copy=res.clone();e.waitUntil(caches.open(cacheName).then(c=>c.put(key,copy)))}
 return res
 }).catch(async()=>await caches.match(key)||Response.error()))
})

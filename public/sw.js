// Páginas e código: com internet, usa sempre a versão nova; sem internet, a última guardada.
// Fontes e ícones: usa a cópia guardada. Ao trocar um desses arquivos, mude o número do cache.
const cacheName='pele-em-dia-3'
const files=['./','style.css','art.js','catalog.js','skin.js','picker.js','care.js','hair.js','areas.js','goals.js','app.js','account.js','fatia.svg','app.webmanifest','icone-192.png','besley.woff2','franklin.woff2']
self.addEventListener('install',e=>{e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files)));self.skipWaiting()})
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(all=>Promise.all(all.filter(n=>n!==cacheName).map(n=>caches.delete(n)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||url.origin!==location.origin||url.pathname.includes('/api/'))return
 // A volta do login traz ?conta=, mas a página guardada é a mesma.
 const key=e.request.mode==='navigate'&&url.pathname.endsWith('/')?url.origin+url.pathname:e.request
 const online=()=>fetch(e.request).then(res=>{
 if(res.ok&&res.type==='basic'){const copy=res.clone();e.waitUntil(caches.open(cacheName).then(c=>c.put(key,copy)))}
 return res
 })
 e.respondWith(/\.(woff2|png|svg)$/.test(url.pathname)?caches.match(key).then(hit=>hit||online()):online().catch(async()=>await caches.match(key)||Response.error()))
})

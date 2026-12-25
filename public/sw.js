// Páginas e código: com internet, usa sempre a versão nova; sem internet, a última guardada.
// Fontes, ícones e pinturas: usa a cópia guardada. Ao trocar um desses arquivos, mude o número do cache.
const cacheName='pele-em-dia-4'
const art=['pump0','gota0','pote0','tubo0','frasco0','pump1','tubo1','frasco1','gota2','pote2','tubo2','frasco2','cimento',...['fatia1','fatia2','fatia3','meia','inteira','ramo','marca'].map(n=>'pepino/'+n),'laranja/marca','figo/marca']
const files=['./','style.css','base.js','art.js','water.js','catalog.js','picker.js','skin.js','hair.js','care.js','suggest.js','goals.js','app.js','account.js','app.webmanifest','pepino-32.png','pepino-192.png','livvic-400.woff2','livvic-500.woff2','livvic-600.woff2',...art.map(n=>`arte/${n}.webp`)]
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
 e.respondWith(/\.(woff2|png|webp)$/.test(url.pathname)?caches.match(key).then(hit=>hit||online()):online().catch(async()=>await caches.match(key)||Response.error()))
})

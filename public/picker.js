function clean(s){
 return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,'')
}
const brandCount=brands.reduce((sum,g)=>sum+Object.keys(g).length,0)
const catalog=brands.flatMap((group,region)=>Object.entries(group).flatMap(([brand,rows])=>rows.map(row=>{
 const step=parseInt(row[0],16),img=Number(row[1]),name=row.slice(2)
 const area=[4,5,6].includes(step)?'Corpo':'Rosto'
 const synonyms=['cleanser lavar','serum ampoule','hidratante creme','protetor solar filtro sunscreen fps','sabonete corporal banho','hidratante creme corporal','protetor solar filtro corporal','cuidado','toner tonico','olhos eye','mascara mask'][step]
 return {brand,region,area,step,img,name,terms:clean(brand+name+area+synonyms)}
})))
function displayName(p){return [p.brand,p.name].filter(Boolean).join(' · ')}
function catalogStart(area){
 return `<button ${area==='Cabelo'?'hidden':''} class="catalogStart" data-act="picker" type="button">${pic(1)}<span>Escolher por marca<small>${catalog.length} produtos de ${brandCount} marcas</small></span>${ic('right')}</button>`
}
let region='all',limit=16
function showPicker(){
 const form=$('#editor')
 form.hidden=true
 $('#modalTitle').textContent='Catálogo de produtos'
 region='all'
 form.insertAdjacentHTML('beforebegin',`<section id="picker">
 <button class="link" data-act="cancelPick">Voltar à edição</button>
 <div class="chips region">${['Todas',...catalogGroups].map((v,i)=>`<button data-act="region" data-f="${i?i-1:'all'}" class="chip ${i?'':'selected'}" aria-pressed="${!i}">${v}</button>`).join('')}</div>
 <label>Marca<select id="brandFilter"></select></label>
 <label>Buscar produto<input id="catalogQuery" type="search" autocomplete="off" placeholder="Marca, produto ou código"></label>
 <div class="between results"><span aria-live="polite" id="found"></span><button class="link" data-act="clearPick">Limpar filtros</button></div>
 <div id="choices"></div>
 <button class="add" data-act="manual">Cadastrar manualmente</button></section>`)
 fillBrands();renderCatalog();modal.scrollTop=0
}
function fillBrands(){
 $('#brandFilter').innerHTML='<option value="">Todas as marcas</option>'+brands.map((g,i)=>region==='all'||Number(region)===i?`<optgroup label="${catalogGroups[i]}">${Object.keys(g).sort((a,b)=>a.localeCompare(b,'pt-BR')).map(b=>`<option>${esc(b)}</option>`).join('')}</optgroup>`:'').join('')
}
function renderCatalog(more=false){
 limit=more?limit+24:16
 const term=$('#catalogQuery').value.trim().split(/\s+/).map(clean),brand=$('#brandFilter').value
 const match=catalog.filter(p=>(region==='all'||p.region===+region)&&(!brand||p.brand===brand)&&term.every(t=>p.terms.includes(t)))
 const current=$('#editor').elements.step.value
 match.sort((a,b)=>Number(stepTypes[b.step]===current)-Number(stepTypes[a.step]===current)||a.brand.localeCompare(b.brand,'pt-BR'))
 $('#found').textContent=match.length+' produto'+(match.length===1?'':'s')
 $('#choices').innerHTML=match.length?match.slice(0,limit).map(p=>`<button class="pickRow" data-act="pick" data-n="${catalog.indexOf(p)}">${pic(p.img)}<span><small>${esc(p.brand)}</small><b>${esc(p.name)}</b><small>${stepTypes[p.step]} · ${p.area}</small></span>${ic('plus',18)}</button>`).join('')+(match.length>limit?'<button class="add" data-act="moreProducts">Mostrar mais produtos</button>':''):'<p class="empty">Nenhum produto encontrado. Tente outro nome ou cadastre o seu.</p>'
}
function closePicker(item,manual=false){
 const form=$('#editor')
 $('#picker').remove();form.hidden=false;$('#modalTitle').textContent=editing.id?'Editar produto':'Novo produto'
 if(item){
 const fields=form.elements
 fields.brand.value=item.brand;fields.name.value=item.name;fields.step.value=stepTypes[item.step];fields.area.value=item.area
 form.querySelectorAll('.pic')[item.img].click()
 if(editing.category&&editing.category!==fields.step.value){
 editing.slots=[false,false]
 form.querySelectorAll('[data-act="slot"]').forEach(b=>{b.classList.remove('selected');b.setAttribute('aria-pressed','false')})
 }
 $('#productNote').textContent='Confira os horários de uso na embalagem antes de salvar.'
 }
 modal.scrollTop=0
 if(manual)form.elements.name.focus()
}
document.addEventListener('change',e=>{if(e.target.id==='brandFilter')renderCatalog()})
document.addEventListener('input',e=>{if(e.target.id==='catalogQuery')renderCatalog()})
document.addEventListener('keydown',e=>{if(e.target.id==='catalogQuery'&&e.key==='Enter')e.target.blur()})
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-act]')
 if(!btn)return
 const {act,f,n}=btn.dataset
 switch(act){
 case 'picker':showPicker();break
 case 'manual':case 'cancelPick':closePicker(null,act==='manual');break
 case 'pick':closePicker(catalog[+n]);break
 case 'moreProducts':renderCatalog(true);break
 case 'region':case 'clearPick':
 region=f||'all'
 if(act==='clearPick')$('#catalogQuery').value=''
 modal.querySelectorAll('.region button').forEach(b=>{const current=b.dataset.f===region;b.classList.toggle('selected',current);b.setAttribute('aria-pressed',current)})
 fillBrands();renderCatalog();break
 }
})

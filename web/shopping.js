/* Catalogue, product and comparison pages. All prices and inventory come from Django. */
let toastTimer;
function toast(message){
 const el=document.getElementById('toast');
 el.textContent=message;el.classList.add('visible');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2600);
}
function updateCounts(){
 const counts={'saved-count':get('saved').length,'compare-count':get('compare').length,'bag-count':get('bag').reduce((a,b)=>a+(Number(b.qty)||0),0)};
 Object.entries(counts).forEach(([id,count])=>{const e=document.getElementById(id);if(e){e.textContent=count;e.hidden=!count}});
 const hash=location.hash.slice(1);
 document.querySelectorAll('#site-nav a').forEach(a=>a.classList.toggle('current',a.getAttribute('href')==='#'+hash));
}
window.addEventListener('shopchange',updateCounts);
window.addEventListener('hashchange',updateCounts);
window.addEventListener('storage',updateCounts);
function add(id){
 const b=get('bag'),i=b.find(i=>i.id===id);
 if(i)i.qty=Math.min(5,i.qty+1);else b.push({id,qty:1});
 set('bag',b);toast('Added to your bag');
}
function toggleChoice(key,id){
 const list=get(key),selected=list.includes(id);
 if(!selected&&key==='compare'&&list.length>=3){toast('Compare up to 3 phones at a time');return}
 set(key,selected?list.filter(x=>x!==id):[...list,id]);
 toast(key==='saved'?(selected?'Removed from saved':'Saved to your wishlist'):(selected?'Removed from comparison':'Added to comparison'));
 document.querySelectorAll('[data-'+key+'="'+id+'"]').forEach(e=>{
   e.setAttribute('aria-pressed',String(!selected));
   e.classList.toggle('selected',!selected);
   if(key==='saved')e.textContent=!selected?'♥':'♡';
   else e.textContent=!selected?'✓ Comparing':'＋ Compare';
 });
 if(location.hash==='#saved')savedPage();
 if(location.hash==='#compare')comparePage();
 refreshCompareTray();
}
function emptyState(title,copy,cta,href){return '<section class="empty-state panel"><div class="empty-orbit" aria-hidden="true">○</div><h1>'+h(title)+'</h1><p>'+h(copy)+'</p><a class="primary-btn" href="'+h(href)+'">'+h(cta)+' →</a></section>'}
function productName(p){return h(p.brand)+' '+h(p.model)}
function card(p){
 const saved=get('saved').includes(p.id),compared=get('compare').includes(p.id);
 return '<article class="card product-card"><div class="product-media"><a href="#p'+p.id+'" aria-label="View '+productName(p)+'">'+(p.images[0]?'<img src="'+h(p.images[0])+'" alt="'+h(p.model)+'" loading="lazy" decoding="async">':'<span>Photo coming soon</span>')+'</a><span class="condition-tag '+(p.condition==='new'?'new':'refurb')+'">'+h(p.condition==='new'?'New':'Refurbished')+'</span><button class="heart '+(saved?'selected':'')+'" data-saved="'+p.id+'" aria-label="Save '+productName(p)+'" aria-pressed="'+saved+'">'+(saved?'♥':'♡')+'</button></div><div class="product-info"><a href="#p'+p.id+'"><h3>'+productName(p)+'</h3></a><p class="product-meta">'+h(p.storage)+' · '+h(p.colour)+'</p><div class="product-attributes">'+(p.grade?'<span>Grade '+h(p.grade)+'</span>':'')+(p.battery?'<span>Battery '+h(p.battery)+'</span>':'')+(!p.available?'<span>Unavailable</span>':'')+'</div><div class="product-bottom"><div><strong>'+rs(p.price)+'</strong><small>Incl. GST</small></div><a class="round-link" href="#p'+p.id+'" aria-label="View '+productName(p)+'">→</a></div><button class="compare-toggle '+(compared?'selected':'')+'" data-compare="'+p.id+'" aria-pressed="'+compared+'">'+(compared?'✓ Comparing':'＋ Compare')+'</button></div></article>';
}
function refreshCompareTray(){
 const tray=$('#compare-tray');if(!tray)return;
 const count=get('compare').filter(id=>phones.some(p=>p.id===id)).length;
 tray.hidden=!count;
 tray.innerHTML=count?'<span><strong>'+count+'</strong> of 3 phones selected</span><a href="#compare" class="primary-btn">Compare phones →</a><button data-clear-compare class="ghost">Clear</button>':'';
}
function catalogue(cond){
 cond=['new','refurbished'].includes(cond)?cond:'';
 const opts=(key,label)=>'<select id="'+key+'" aria-label="'+label+'"><option value="">'+label+'</option>'+[...new Set(phones.map(p=>p[key]))].map(v=>'<option>'+h(v)+'</option>').join('')+'</select>';
 m.innerHTML='<section id="collection" class="collection"><div class="section-heading"><div><p class="eyebrow">The collection</p><h1>'+(cond==='new'?'New phones.':cond==='refurbished'?'Refurbished phones.':'Find your next phone.')+'</h1></div><p class="muted">Discover a device that fits your life and budget.</p></div><div class="catalogue-toolbar"><div class="catalogue-filters" role="group" aria-label="Search and filter phones"><input id="s" type="search" aria-label="Search brand or model" placeholder="Search brand or model">'+opts('condition','Condition')+opts('storage','Storage')+opts('colour','Colour')+'<input id="max" type="number" min="0" inputmode="numeric" aria-label="Maximum price in rupees" placeholder="Max price ₹"><select id="sort" aria-label="Sort products"><option value="new">Newest</option><option value="lo">Price: low to high</option><option value="hi">Price: high to low</option><option value="az">Name: A to Z</option></select></div><div class="filter-tools"><div class="quick-filters"><button data-condition="" class="filter-chip">All</button><button data-condition="new" class="filter-chip">New</button><button data-condition="refurbished" class="filter-chip">Refurbished</button><button id="stock-toggle" class="filter-chip" aria-pressed="false">In stock</button></div><button id="reset-filters" class="text-link">Reset filters</button></div></div><div class="result-line"><span id="result-count" aria-live="polite"></span><a href="#compare" class="text-link">Compare devices →</a></div><div id="compare-tray" class="compare-tray" hidden></div><div class="grid" id="g"></div></section><section id="recent-section" class="recent-section" hidden><div class="section-heading"><div><p class="eyebrow">Continue browsing</p><h2>Recently viewed</h2></div><button id="clear-recent" class="text-link">Clear history</button></div><div class="grid" id="recent-grid"></div></section>';
 if(cond)$('#condition').value=cond;
 let stock=false;
 function draw(){
  const v=k=>$('#'+k).value;
  const visible=phones.filter(p=>(p.brand+' '+p.model).toLowerCase().includes(v('s').trim().toLowerCase())&&['condition','storage','colour'].every(k=>!v(k)||v(k)===p[k])&&(!v('max')||p.price<=Number(v('max')))&&(!stock||p.available));
  visible.sort((a,b)=>v('sort')==='lo'?a.price-b.price:v('sort')==='hi'?b.price-a.price:v('sort')==='az'?(a.brand+' '+a.model).localeCompare(b.brand+' '+b.model):b.id-a.id);
  $('#result-count').textContent=visible.length+(visible.length===1?' phone':' phones')+' found';
  $('#g').innerHTML=visible.length?visible.map(card).join(''):'<div class="empty-inline"><h3>No phones match your filters.</h3><p>Try a different search or clear the filters.</p></div>';
  m.querySelectorAll('[data-condition]').forEach(b=>{const current=b.dataset.condition===v('condition');b.classList.toggle('selected',current);b.setAttribute('aria-pressed',String(current))});
 }
 m.querySelector('.catalogue-filters').addEventListener('input',draw);
 m.querySelectorAll('[data-condition]').forEach(b=>b.onclick=()=>{$('#condition').value=b.dataset.condition;draw()});
 $('#stock-toggle').onclick=()=>{stock=!stock;$('#stock-toggle').classList.toggle('selected',stock);$('#stock-toggle').setAttribute('aria-pressed',String(stock));draw()};
 $('#reset-filters').onclick=()=>{['s','storage','colour','max'].forEach(k=>$('#'+k).value='');$('#condition').value=cond;$('#sort').value='new';stock=false;$('#stock-toggle').classList.remove('selected');$('#stock-toggle').setAttribute('aria-pressed','false');draw()};
 const recent=get('recent').map(id=>phones.find(p=>p.id===id)).filter(Boolean).slice(0,4);
 if(recent.length){$('#recent-section').hidden=false;$('#recent-grid').innerHTML=recent.map(card).join('');$('#clear-recent').onclick=()=>{set('recent',[]);$('#recent-section').hidden=true}}
 refreshCompareTray();draw();
}
function savedPage(){
 const list=phones.filter(p=>get('saved').includes(p.id));
 m.innerHTML=list.length?'<div class="page-heading"><p class="eyebrow">Your wishlist</p><h1>Saved devices.</h1><p class="muted">'+list.length+' saved phone'+(list.length===1?'':'s')+'</p></div><div class="grid">'+list.map(card).join('')+'</div>':emptyState('Nothing saved yet.','Save the phones you love and come back to them anytime.','Explore phones','#new');
}
function comparePage(){
 const list=get('compare').map(id=>phones.find(p=>p.id===id)).filter(Boolean);
 if(!list.length){m.innerHTML=emptyState('Compare your favourites.','Select up to three phones from the collection to compare their price, storage, battery and specifications.','Browse phones','#new');return}
 const rows=[['Price','price'],['Condition','condition'],['Storage','storage'],['Colour','colour'],['Availability','available'],['Specifications','specs'],['Warranty','warranty'],['Battery health','battery'],['Grade','grade'],['Delivery','delivery'],['Return policy','returns']];
 const value=(p,k)=>k==='price'?rs(p.price):k==='available'?(p.available?'In stock':'Unavailable'):h(p[k]||'Not listed');
 m.innerHTML='<div class="page-heading"><p class="eyebrow">Side-by-side</p><h1>Compare devices.</h1><p class="muted">Choose the phone that suits you best.</p></div><div class="comparison-scroll"><table class="comparison-table"><thead><tr><th scope="col">Device</th>'+list.map(p=>'<th scope="col">'+card(p)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([l,k])=>'<tr><th scope="row">'+l+'</th>'+list.map(p=>'<td>'+value(p,k)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><div class="comparison-actions"><a class="primary-btn" href="#new">Add more phones →</a><button class="ghost" data-clear-compare>Clear comparison</button></div>';
}
function product(p){
 if(!p){m.innerHTML=emptyState('Phone not found.','This device may no longer be listed.','Explore phones','#new');return}
 set('recent',[p.id,...get('recent').filter(id=>id!==p.id)].slice(0,8));
 const vars=phones.filter(x=>x.brand===p.brand&&x.model===p.model),saved=get('saved').includes(p.id),compared=get('compare').includes(p.id);
 const properties=[['Specifications','specs'],['Warranty','warranty'],['Return policy','returns'],['Delivery','delivery'],...(p.condition==='refurbished'?[['Cosmetic grade','grade'],['Battery health','battery'],['Repairs or defects','defects'],['Included accessories','accessories']]:[])];
 m.innerHTML='<div class="breadcrumb"><a href="#">Store</a><span> / </span><a href="#'+h(p.condition)+'">'+h(p.condition)+'</a><span> / </span><span>'+productName(p)+'</span></div><section class="product-detail"><div class="gallery"><div class="gallery-stage">'+(p.images[0]?'<button class="gallery-zoom" id="zoom" aria-label="Enlarge product photo"><img id="gallery-image" src="'+h(p.images[0])+'" alt="'+h(p.model)+'"><span>→ Enlarge</span></button>':'<p>Photo coming soon</p>')+'</div><div class="gallery-thumbs" role="group" aria-label="Product photos">'+p.images.map((u,i)=>'<button data-image="'+i+'" class="gallery-thumb '+(i===0?'selected':'')+'" aria-pressed="'+(i===0)+'" aria-label="View image '+(i+1)+'"><img src="'+h(u)+'" alt=""></button>').join('')+'</div></div><div class="detail-info"><span class="condition-tag '+(p.condition==='new'?'new':'refurb')+'">'+h(p.condition)+'</span><h1>'+productName(p)+'</h1><p class="detail-lede">'+h(p.storage)+' · '+h(p.colour)+'</p><div class="detail-price">'+rs(p.price)+'</div><p class="muted">Inclusive of GST · '+(p.available?'In stock':'Unavailable')+'</p><label>Choose your device<select id="v">'+vars.map(x=>'<option value="'+x.id+'" '+(x===p?'selected':'')+'>'+h(x.storage)+' · '+h(x.colour)+' · '+h(x.condition)+' · '+rs(x.price)+'</option>').join('')+'</select></label><div class="detail-actions">'+(p.available?'<button id="buy" class="primary-btn">Buy now →</button><button id="add" class="ghost">Add to bag</button>':'<p>Currently unavailable</p>')+'</div><div class="detail-secondary"><button class="wishlist-text '+(saved?'selected':'')+'" data-saved="'+p.id+'" aria-label="Save phone" aria-pressed="'+saved+'">'+(saved?'♥':'♡')+'</button><button class="compare-toggle '+(compared?'selected':'')+'" data-compare="'+p.id+'" aria-pressed="'+compared+'">'+(compared?'✓ Comparing':'＋ Compare')+'</button></div><div class="detail-specs">'+properties.map(([label,k])=>'<details '+(k==='specs'?'open':'')+'><summary>'+label+'</summary><p>'+h(p[k]||'Not listed')+'</p></details>').join('')+'</div></div></section><section class="related"><div class="section-heading"><div><p class="eyebrow">Explore more</p><h2>You may also like.</h2></div></div><div class="grid">'+phones.filter(x=>x.id!==p.id).sort((a,b)=>(b.condition===p.condition)-(a.condition===p.condition)).slice(0,3).map(card).join('')+'</div></section>';
 $('#v').onchange=e=>location.hash='p'+e.target.value;
 if(p.available){$('#add').onclick=()=>add(p.id);$('#buy').onclick=()=>{sessionStorage.buy=p.id;location.hash='buy'}}
 let current=0;
 const selectImage=i=>{current=i;$('#gallery-image').src=p.images[i];m.querySelectorAll('[data-image]').forEach(b=>{const on=Number(b.dataset.image)===i;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))})};
 m.querySelectorAll('[data-image]').forEach(b=>b.onclick=()=>selectImage(Number(b.dataset.image)));
 if($('#zoom'))$('#zoom').onclick=()=>{
   const dialog=document.createElement('dialog');dialog.className='image-dialog';dialog.innerHTML='<button class="dialog-close" aria-label="Close image">×</button><img src="'+h(p.images[current])+'" alt="'+h(p.model)+'">';
   document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove());dialog.querySelector('button').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});dialog.showModal();
 };
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-saved],[data-compare],[data-clear-compare]');
 if(!button)return;
 if(button.hasAttribute('data-clear-compare')){set('compare',[]);if(location.hash==='#compare')comparePage();else{document.querySelectorAll('[data-compare]').forEach(b=>{b.classList.remove('selected');b.setAttribute('aria-pressed','false');b.textContent='＋ Compare'});refreshCompareTray()}return}
 const key=button.hasAttribute('data-saved')?'saved':'compare';
 toggleChoice(key,Number(button.dataset[key]));
});
const backTop=document.getElementById('back-top');
window.addEventListener('scroll',()=>{backTop.hidden=window.scrollY<900},{passive:true});
backTop.onclick=()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});

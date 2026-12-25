const m=document.getElementById('m'),$=s=>m.querySelector(s);
const h=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),rs=n=>'₹'+n.toLocaleString('en-IN');
const get=k=>{try{return JSON.parse(localStorage[k])}catch{return[]}},set=(k,v)=>localStorage[k]=JSON.stringify(v);
async function api(p,b){const r=await fetch('/api/'+p,b&&{method:'POST',headers:{'content-type':'application/json','X-CSRFToken':document.cookie.match(/csrftoken=(\w+)/)?.[1]},body:JSON.stringify(b)}),d=await r.json();if(!r.ok)throw Error(d.error);return d}
const run=f=>async e=>{e?.preventDefault();try{await f(e)}catch(x){alert(x.message)}};
let phones=[];
const card=p=>`<a class="card" href="#p${p.id}">${p.images[0]?`<img src="${h(p.images[0])}" alt="${h(p.model)}">`:'<p>Photo coming soon</p>'}<h3>${h(p.brand)} ${h(p.model)}</h3><p>${h(p.condition)} · ${h(p.storage)} · ${h(p.colour)}</p><p>${rs(p.price)}</p><u>Shop</u></a>`;
function catalogue(cond){
 const opts=(k,l)=>`<select id="${k}" aria-label="${l}"><option value="">${l}</option>${[...new Set(phones.map(p=>p[k]))].map(v=>`<option>${h(v)}</option>`).join('')}</select>`;
 m.innerHTML=`<h1>${cond?h(cond[0].toUpperCase()+cond.slice(1))+' phones':'Your next phone.'}</h1><div class="catalogue-filters" role="group" aria-label="Search and filter phones"><input id="s" type="search" aria-label="Search brand or model" placeholder="Search brand or model">${opts('condition','Condition')}${opts('storage','Storage')}${opts('colour','Colour')}<input id="max" type="number" min="0" inputmode="numeric" aria-label="Maximum price in rupees" placeholder="Max price ₹"><select id="sort" aria-label="Sort products"><option value="new">Newest</option><option value="lo">Price: low to high</option><option value="hi">Price: high to low</option></select></div><div class="grid" id="g"></div>`;
 if(cond)$('#condition').value=cond;
 const draw=()=>{const v=i=>$('#'+i).value,l=phones.filter(p=>(p.brand+' '+p.model).toLowerCase().includes(v('s').toLowerCase())&&['condition','storage','colour'].every(k=>!v(k)||p[k]===v(k))&&(!v('max')||p.price<=v('max')));
  l.sort((a,b)=>v('sort')==='lo'?a.price-b.price:v('sort')==='hi'?b.price-a.price:b.id-a.id);$('#g').innerHTML=l.map(card).join('')||'No phones found.'};
 m.oninput=draw;draw()}
function add(id){const b=get('bag'),i=b.find(i=>i.id===id);i?i.qty=Math.min(5,i.qty+1):b.push({id,qty:1});set('bag',b)}
function product(p){
 if(!p)return m.textContent='Phone not found.';
 const vars=phones.filter(x=>x.brand===p.brand&&x.model===p.model);
 m.innerHTML=`<div class="grid">${p.images.map(u=>`<img src="${h(u)}" alt="${h(p.model)}">`).join('')}</div><h1>${h(p.brand)} ${h(p.model)}</h1><select id="v">${vars.map(x=>`<option value="${x.id}" ${x===p?'selected':''}>${h(x.storage)} · ${h(x.colour)} · ${h(x.condition)} · ${rs(x.price)}</option>`).join('')}</select><h2>${rs(p.price)}</h2>${p.available?'<button id="buy">Buy now</button><button id="add">Add to bag</button>':'<b>Unavailable</b>'}<button id="save">Save</button>`+
 ['specs','warranty','returns','delivery',...(p.condition==='refurbished'?['grade','battery','defects','accessories']:[])].map(k=>`<p><b>${{specs:'Specifications',warranty:'Warranty',returns:'Return policy',delivery:'Delivery',grade:'Cosmetic grade',battery:'Battery health',defects:'Repairs or defects',accessories:'Included'}[k]}:</b> ${h(p[k])}</p>`).join('');
 $('#v').onchange=e=>location.hash='p'+e.target.value;
 $('#save').onclick=()=>{set('saved',[...new Set([...get('saved'),p.id])]);alert('Saved')};
 if(p.available){$('#add').onclick=()=>{add(p.id);location.hash='bag'};$('#buy').onclick=()=>{sessionStorage.buy=p.id;location.hash='buy'}}}
function login(then){
 m.innerHTML=`<h1>Sign in</h1><form id="f"><input name="username" placeholder="Username (new accounts)"><input name="email" type="email" placeholder="Email" required><input name="password" type="password" placeholder="Password" required><p><button value="login">Sign in</button><button value="register">Create account</button></p></form>`;
 $('#f').onsubmit=run(async e=>{await api(e.submitter.value,Object.fromEntries(new FormData(e.target)));then()})}
async function checkout(direct){
 let items=direct?[{id:+sessionStorage.buy,qty:1}]:get('bag');items=items.filter(i=>phones.some(p=>p.id===i.id));
 if(!items.length)return m.innerHTML='<h1>Your bag is empty.</h1>';
 const sub=items.reduce((s,i)=>s+phones.find(p=>p.id===i.id).price*i.qty,0);
 m.innerHTML=`<h1>${direct?'Checkout':'Bag'}</h1>${items.map(i=>{const p=phones.find(p=>p.id===i.id);return`<p>${h(p.brand)} ${h(p.model)} ${h(p.storage)} · ${rs(p.price)} ${direct?'':`<input type="number" min="0" max="5" value="${i.qty}" data-id="${i.id}"> (0 removes)`}</p>`}).join('')}<p>Subtotal ${rs(sub)} (incl. GST)</p><form id="f">${['name','mobile','line','city','pin'].map(n=>`<input name="${n}" required placeholder="${{name:'Name',mobile:'Mobile number',line:'Delivery address',city:'City',pin:'PIN code'}[n]}">`).join('')}<p><button>Checkout</button></p></form>`;
 m.onchange=e=>{if(e.target.dataset.id){set('bag',items.map(i=>i.id==e.target.dataset.id?{...i,qty:Math.min(5,Math.max(0,parseInt(e.target.value)||0))}:i).filter(i=>i.qty));route()}};
 let busy;
 $('#f').onsubmit=run(async e=>{
  const address=Object.fromEntries(new FormData(e.target)),form=e.target;
  if(!(await api('me')).username){const kids=[...m.childNodes];return login(()=>{m.replaceChildren(...kids);form.requestSubmit()})}
  if(busy)return;busy=1;
  try{const sig=JSON.stringify([items,address]);let k=JSON.parse(sessionStorage.key||'{}');if(k.sig!==sig){k={sig,id:crypto.randomUUID()};sessionStorage.key=JSON.stringify(k)}
  const o=await api('checkout',{items,address,key:k.id});
  if(!confirm(`Total ${rs(o.total)}, including delivery ${rs(o.shipping)} and GST. Pay now?`))return;
  new Razorpay({key:o.keyId,order_id:o.orderId,name:'Reunbox',handler:run(async r=>{const d=await api('verify',r);if(!direct)set('bag',[]);delete sessionStorage.key;show([d],'Order confirmed')})}).open()}finally{busy=0}})}
function show(list,title){
 m.innerHTML=`<h1>${title}</h1>`+(list.map(o=>{const n=['Payment confirmed','Preparing order','Dispatched','Out for delivery','Delivered'].indexOf(o.status)+1;return`<div class="card"><h3>${h(o.ref)} · ${h(o.status)}</h3>${n?`<progress max="5" value="${n}"></progress><p>Payment confirmed → Preparing order → Dispatched → Out for delivery → Delivered</p>`:''}<p>${o.items.map(i=>`${h(i.name)} × ${i.qty} (est. ${h(i.delivery)})`).join('<br>')}</p><p>${rs(o.total)} · ${h(o.address.line)}, ${h(o.address.city)} ${h(o.address.pin)}</p><p>Estimated: ${h(o.eta||'See above')} · Courier: ${h(o.courier||'-')} ${h(o.tracking)}</p>${o.history.map(x=>`<small>${new Date(x.at).toLocaleString('en-IN')}: ${h(x.status)}</small><br>`).join('')}</div>`}).join('')||'No orders found.')}
async function track(){
 if(!(await api('me')).username)return login(track);
 m.innerHTML='<h1>Track order</h1><form id="f"><input id="q" placeholder="Username or order reference" required><button>Track order</button></form>';
 $('#f').onsubmit=run(async()=>show(await api('track',{q:$('#q').value}),'Your orders'))}
const route=run(async()=>{const r=location.hash.slice(1);m.oninput=m.onchange=null;phones=await api('phones');
 if(r[0]==='p')return product(phones.find(p=>p.id==r.slice(1)));
 if(r==='bag'||r==='buy')return checkout(r==='buy');
 if(r==='track')return track();
 if(r==='saved')return m.innerHTML=`<h1>Saved</h1><div class="grid">${phones.filter(p=>get('saved').includes(p.id)).map(card).join('')||'Nothing saved yet.'}</div>`;
 catalogue(r)});
onhashchange=route;route();

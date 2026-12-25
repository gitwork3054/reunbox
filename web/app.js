const m=document.getElementById('m'),$=s=>m.querySelector(s);
const h=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),rs=n=>'₹'+n.toLocaleString('en-IN');
const get=k=>{try{const v=JSON.parse(localStorage[k]);return Array.isArray(v)?v:[]}catch{return[]}},set=(k,v)=>{try{localStorage[k]=JSON.stringify(v)}catch{};window.dispatchEvent(new Event('shopchange'))};
async function api(p,b){
 const cookie=()=>document.cookie.split(';').map(x=>x.trim()).find(x=>x.startsWith('csrftoken='))?.slice(10);
 const fresh=async()=>{const r=await fetch('/api/csrf',{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw Error('Could not start a secure session. Please refresh and try again.');return (await r.json()).token};
 const post=b!==undefined;
 const send=token=>fetch('/api/'+p,post?{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','X-CSRFToken':token},body:JSON.stringify(b)}:{credentials:'same-origin',cache:'no-store'});
 let r;
 try{r=await send(post?(cookie()||await fresh()):undefined);if(post&&r.status===403&&!r.headers.get('content-type')?.includes('application/json'))r=await send(await fresh());}
 catch(e){throw Error('Unable to connect. Please check your connection and try again.')}
 let d;try{d=await r.json()}catch{throw Error(r.status===403?'Your secure session expired. Refresh the page and try again.':'The server could not complete the request. Please try again.')}
 if(!r.ok)throw Error(d.error||'Please try again.');return d;
}

const run=f=>async e=>{e?.preventDefault();try{await f(e)}catch(x){alert(x.message)}};
let phones=[];
const PREVIEW=document.body.dataset.preview==="1";
function login(then){
 m.innerHTML=`<h1>Sign in</h1><form id="f"><input name="username" placeholder="Username (new accounts)"><input name="email" type="email" placeholder="Email" required><input name="password" type="password" placeholder="Password" required><p><button value="login">Sign in</button><button value="register">Create account</button></p></form>`;
 $('#f').onsubmit=run(async e=>{await api(e.submitter.value,Object.fromEntries(new FormData(e.target)));then()})}
async function checkout(direct){
 let items=direct?[{id:+sessionStorage.buy,qty:1}]:get('bag');items=items.filter(i=>phones.some(p=>p.id===i.id));
 if(!items.length)return m.innerHTML=emptyState('Your bag is empty','Explore the collection and add your favourite device.','Browse phones','#new');
 const sub=items.reduce((s,i)=>s+phones.find(p=>p.id===i.id).price*i.qty,0);
 m.innerHTML=`<div class="page-heading"><p class="eyebrow">Your selection</p><h1>${direct?'Checkout':'Your bag'}</h1></div><div class="checkout-layout"><section class="panel cart-list">${items.map(i=>{const p=phones.find(p=>p.id===i.id);return`<div class="cart-row"><a href="#p${p.id}" class="cart-image">${p.images[0]?'<img src="'+h(p.images[0])+'" alt="'+h(p.model)+'">':''}</a><div><a href="#p${p.id}"><strong>${h(p.brand)} ${h(p.model)}</strong></a><p>${h(p.storage)} · ${h(p.colour)}</p><strong>${rs(p.price*i.qty)}</strong></div>${direct?'':`<label>Qty<input aria-label="Quantity" type="number" min="0" max="5" value="${i.qty}" data-id="${i.id}"><small>0 removes</small></label>`}</div>`}).join('')}<a class="text-link" href="#new">Continue shopping →</a></section><section class="panel checkout-summary"><h2>Order summary</h2><div class="summary-line"><span>Subtotal (incl. GST)</span><strong>${rs(sub)}</strong></div><p class="muted">Delivery calculated at checkout.</p><h3>Delivery details</h3><form id="f">${['name','mobile','line','city','pin'].map(n=>`<label>${{name:'Name',mobile:'Mobile number',line:'Delivery address',city:'City',pin:'PIN code'}[n]}<input name="${n}" required></label>`).join('')}<button class="primary-btn">${PREVIEW?'Place demo order (no charge)':'Continue to checkout →'}</button>${PREVIEW?'<p class="muted">Fictional details only. No payment will be collected.</p>':''}</form></section></div>`;
 m.onchange=e=>{if(e.target.dataset.id){set('bag',items.map(i=>i.id==e.target.dataset.id?{...i,qty:Math.min(5,Math.max(0,parseInt(e.target.value)||0))}:i).filter(i=>i.qty));route()}};
 let busy;
 $('#f').onsubmit=run(async e=>{
  const address=Object.fromEntries(new FormData(e.target)),form=e.target;
  if(!(await api('me')).username){const kids=[...m.childNodes];return login(()=>{m.replaceChildren(...kids);form.requestSubmit()})}
  if(busy)return;busy=1;
  try{const sig=JSON.stringify([items,address]);let k=JSON.parse(sessionStorage.getItem('checkout-key')||'{}');if(k.sig!==sig){k={sig,id:crypto.randomUUID()};sessionStorage.setItem('checkout-key',JSON.stringify(k))}
  const o=await api('checkout',{items,address,key:k.id,...(PREVIEW?{demo:true}:{})});
  if(o.demo){if(!direct)set('bag',[]);sessionStorage.removeItem('checkout-key');show([o],'Demo order created');return}
  if(!confirm(`Total ${rs(o.total)}, including delivery ${rs(o.shipping)} and GST. Pay now?`))return;
  new Razorpay({key:o.keyId,order_id:o.orderId,name:'Reunbox',handler:run(async r=>{const d=await api('verify',r);if(!direct)set('bag',[]);sessionStorage.removeItem('checkout-key');show([d],'Order confirmed')})}).open()}finally{busy=0}})}
function show(list,title){
 m.innerHTML=`<div class="page-heading"><h1>${title}</h1></div>`+(list.map(o=>{const demo=o.ref.startsWith('RBDEMO'), n=['Payment confirmed','Preparing order','Dispatched','Out for delivery','Delivered'].indexOf(o.status)+1;return`<div class="card order-card"><h3>${h(o.ref)} · ${h(o.status)}</h3>${demo?'<p class="demo-order-note">Demo order · No payment collected</p>':n?`<progress max="5" value="${n}"></progress><p>Payment confirmed → Preparing order → Dispatched → Out for delivery → Delivered</p>`:''}<p>${o.items.map(i=>`${h(i.name)} × ${i.qty} (est. ${h(i.delivery)})`).join('<br>')}</p><p>${rs(o.total)} · ${h(o.address.line)}, ${h(o.address.city)} ${h(o.address.pin)}</p><p>Estimated: ${h(o.eta||'See above')} · Courier: ${h(o.courier||'-')} ${h(o.tracking)}</p>${o.history.map(x=>`<small>${new Date(x.at).toLocaleString('en-IN')}: ${h(x.status)}</small><br>`).join('')}</div>`}).join('')||'No orders found.')}
async function track(){
 if(!(await api('me')).username)return login(track);
 m.innerHTML='<section class="panel tracking-panel"><p class="eyebrow">Order status</p><h1>Track your order.</h1><p class="muted">Enter your username or order reference to see the latest status.</p><form id="f"><label>Order reference or username<input id="q" placeholder="e.g. RB123…" required></label><button class="primary-btn">Track order →</button></form></section>';
 $('#f').onsubmit=run(async()=>show(await api('track',{q:$('#q').value}),'Your orders'))}
let routeVersion=0;
const route=run(async()=>{const version=++routeVersion,r=location.hash.slice(1);m.oninput=m.onchange=null;const latest=await api('phones');if(version!==routeVersion)return;phones=latest;updateCounts();
 if(r[0]==='p')return product(phones.find(p=>p.id==r.slice(1)));
 if(r==='bag'||r==='buy')return checkout(r==='buy');
 if(r==='track')return track();
 if(r==='saved')return savedPage();
 if(r==='compare')return comparePage();
 catalogue(r)});
onhashchange=()=>{window.scrollTo({top:0,behavior:'instant'});route()};

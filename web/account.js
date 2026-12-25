(()=>{
const field=(name,label,value='',type='text')=>`<label>${label}<input name="${name}" type="${type}" value="${h(value)}" required></label>`;
const data=form=>Object.fromEntries(new FormData(form));
const names={name:'Name',mobile:'Mobile number',line:'Delivery address',city:'City',pin:'PIN code'};
async function navState(){
  const u=await api('me');
  const a=document.getElementById('acct');a.textContent=u.username?'My account':'Sign in';a.href=u.username?'#account':'#signin';
}
login=function(then,create){
  m.innerHTML=`<div class="auth panel"><p class="eyebrow">Reunbox account</p><h1>${create?'Create account':'Sign in'}</h1><form id="af">
    ${create?field('username','Username (3 to 20 letters or numbers)'):''}
    ${field('email','Email','','email')}${field('password','Password','','password')}
    <p class="error" role="alert"></p><button>${create?'Create account':'Sign in'}</button></form>
    <button class="link" id="swap">${create?'I already have an account':'Create a new account'}</button></div>`;
  $('#swap').onclick=()=>login(then,!create);
  $('#af').onsubmit=async e=>{
    e.preventDefault();
    try{await api(create?'register':'login',data(e.target));await navState();then()}
    catch(x){$('.error').textContent=x.message}
  };
};
async function account(){
  if(!(await api('me')).username)return login(account);
  const d=await api('account');
  m.innerHTML=`<h1>My account</h1><div class="profile">
  <aside class="panel"><h2>${h(d.full_name||d.username)}</h2><p>${h(d.username)}<br>${h(d.email)}</p>
    <button id="orders">My orders</button><button id="out" class="ghost">Sign out</button></aside>
  <div>
    <section class="panel"><h2>Personal details</h2><form data-action="profile" class="fields">
      ${field('full_name','Full name',d.full_name)}${field('mobile','Mobile number',d.mobile)}<button>Save details</button></form></section>
    <section class="panel"><h2>Saved addresses</h2>
      ${d.addresses.map(a=>`<div class="address"><p><b>${h(a.name)}</b> ${a.is_default?'(default)':''}<br>${h(a.line)}, ${h(a.city)} ${h(a.pin)}<br>${h(a.mobile)}</p>
        ${a.is_default?'':`<button class="ghost" data-do="default" data-id="${a.id}">Make default</button>`}<button class="ghost" data-do="delete" data-id="${a.id}">Remove</button></div>`).join('')||'<p>No saved addresses yet. Add one below.</p>'}
      <h3>Add an address</h3><form data-action="address" class="fields">${Object.entries(names).map(([k,v])=>field(k,v)).join('')}<button>Save address</button></form></section>
    <section class="panel"><h2>Change password</h2><form data-action="password" class="fields">
      ${field('old','Current password','','password')}${field('new','New password','','password')}<button>Change password</button></form></section>
  </div></div>`;
  m.querySelectorAll('form').forEach(f=>f.onsubmit=run(async()=>{
    await api('account',{action:f.dataset.action,...data(f)});
    toast('Changes saved');account();
  }));
  m.querySelectorAll('[data-do]').forEach(b=>b.onclick=run(async()=>{
    if(b.dataset.do==='delete'&&!confirm('Remove this address?'))return;
    await api('account',{action:b.dataset.do,id:b.dataset.id});account();
  }));
  $('#orders').onclick=run(async()=>show(await api('track',{q:d.username}),'My orders'));
  $('#out').onclick=run(async()=>{
    await api('account',{action:'logout'});
    sessionStorage.clear();await navState();location.hash='signin';
  });
}
const oldCatalogue=catalogue, oldCheckout=checkout;
catalogue=r=>r==='account'?account():r==='signin'?login(()=>location.hash='account'):oldCatalogue(r);
checkout=async direct=>{
  await oldCheckout(direct);
  const form=$('#f');
  if(!form||!form.closest('.checkout-summary'))return;
  form.insertAdjacentHTML('beforeend','<label class="check"><input type="checkbox" id="keep"> Save this address</label>');
  form.addEventListener('submit',run(async()=>{
    const a=data(form);
    if($('#keep')?.checked&&(await api('me')).username)await api('account',{action:'address',...a});
  }));
  if(!(await api('me')).username||!form.isConnected)return;
  const list=(await api('account')).addresses;
  if(!list.length||!form.isConnected)return;
  form.insertAdjacentHTML('beforebegin',`<label>Saved address <select id="pick">${list.map((a,i)=>`<option value="${i}">${h(a.name)}, ${h(a.line)}</option>`).join('')}</select></label>`);
  const fill=()=>Object.keys(names).forEach(k=>form.elements[k].value=list[$('#pick').value][k]);
  $('#pick').onchange=fill;fill();
};
addEventListener('hashchange',navState);
navState().catch(()=>{});route();
})();
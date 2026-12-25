(()=>{
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const scenes=[['New.','Sealed phones, sourced for you and delivered across Gujarat.'],['Again.','Refurbished phones with grade, battery health and repairs listed.'],['Yours.','Pick a phone, pay securely and track it to your door.']];
const main=document.getElementById('m');
let drag=0,from=null;
const letters=w=>[...w].map((c,i)=>`<span style="--i:${i}">${c}</span>`).join('');
function update(){
  const c=main.querySelector('.cine');
  if(!c)return;
  const top=document.querySelector('header').offsetHeight;
  c.style.setProperty('--top',top+'px');
  const stage=c.querySelector('.stage');
  const t=Math.min(1,Math.max(0,(top-c.getBoundingClientRect().top)/(c.offsetHeight-stage.offsetHeight||1)));
  const n=Math.min(2,Math.floor(t*3));
  stage.classList.toggle('dark',n===1);
  c.querySelectorAll('.word').forEach((w,i)=>w.classList.toggle('on',i===n));
  c.querySelector('.line span').textContent=scenes[n][1];
  c.querySelector('.bar').style.transform=`scaleX(${t})`;
  const a=(still?-25:-25+t*720)+drag, p=c.querySelector('.phone');
  p.style.transform=`rotateX(${still?0:8-t*14}deg) rotateY(${a}deg) rotateZ(${still?0:-8+t*16}deg) scale(${still?1:1+Math.sin(t*Math.PI)*.08})`;
  p.style.setProperty('--shine',(a%360)/3.6+'%');
}
function mount(){
  if(location.hash.slice(1)||main.querySelector('.cine'))return;
  const slices=Array.from({length:9},(_,i)=>`<i style="transform:translateZ(${i-4}px)"></i>`).join('');
  main.insertAdjacentHTML('afterbegin',`
  <section class="cine" aria-label="Reunbox introduction"><div class="stage">
    <div class="bar"></div>
    <div class="words">${scenes.map(s=>`<h2 class="word" aria-label="${s[0]}">${letters(s[0])}</h2>`).join('')}</div>
    <div class="scene" title="Drag to rotate"><div class="float"><div class="phone">${slices}
      <div class="face front"></div>
      <div class="face back">reunbox<b class="lens" style="top:4%"></b><b class="lens" style="top:18%"></b></div>
    </div></div></div>
    <p class="line"><span></span><a href="#new">Shop new phones</a><a href="#refurbished">Shop refurbished</a></p>
  </div></section>`);
  const s=main.querySelector('.scene');
  s.onpointerdown=e=>{from=e.clientX-drag;s.setPointerCapture(e.pointerId)};
  s.onpointermove=e=>{if(from!==null){drag=e.clientX-from;update()}};
  s.onpointerup=s.onpointercancel=()=>from=null;
  update();
}
new MutationObserver(mount).observe(main,{childList:true});
addEventListener('scroll',()=>requestAnimationFrame(update),{passive:true});
addEventListener('resize',update);
if(!still)addEventListener('pointermove',e=>{
  const c=e.target.closest?.('a.card');
  if(!c)return;
  const r=c.getBoundingClientRect();
  c.style.transform=`perspective(700px) rotateY(${((e.clientX-r.left)/r.width-.5)*10}deg) rotateX(${(.5-(e.clientY-r.top)/r.height)*10}deg)`;
  c.onpointerleave=()=>c.style.transform='';
});
mount();
})();
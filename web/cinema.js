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
  if(location.hash.slice(1)||main.querySelector('.cine')||!main.querySelector('#collection'))return;
  const slices=Array.from({length:9},(_,i)=>`<i style="transform:translateZ(${i-4}px)"></i>`).join('');
  main.insertAdjacentHTML('afterbegin',`
  <section class="cine restored-hero" aria-label="Reunbox introduction"><div class="stage">
    <div class="bar"></div>
    <div class="words">${scenes.map(s=>`<h2 class="word" aria-label="${s[0]}">${letters(s[0])}</h2>`).join('')}</div>
    <div class="scene" title="Drag to rotate"><div class="float"><div class="phone">${slices}
      <div class="face front"></div>
      <div class="face back">reunbox<b class="lens" style="top:4%"></b><b class="lens" style="top:18%"></b></div>
    </div></div></div>
    <p class="line"><span></span><a href="#new">Shop new phones</a><a href="#refurbished">Shop refurbished</a></p>
  </div></section><section class="benefit-strip"><a href="#new"><span class="benefit-icon">✧</span><span><strong>New devices</strong><small>Explore the latest selection</small></span><span>→</span></a><a href="#refurbished"><span class="benefit-icon">↻</span><span><strong>Refurbished</strong><small>Grade and battery details</small></span><span>→</span></a><a href="#compare"><span class="benefit-icon">≡</span><span><strong>Compare phones</strong><small>Find the right fit for you</small></span><span>→</span></a></section>`);
  const s=main.querySelector('.scene');
  s.onpointerdown=e=>{from=e.clientX-drag;s.setPointerCapture(e.pointerId)};
  s.onpointermove=e=>{if(from!==null){drag=e.clientX-from;update()}};
  s.onpointerup=s.onpointercancel=()=>from=null;
  update();
}
new MutationObserver(mount).observe(main,{childList:true});
addEventListener('scroll',()=>requestAnimationFrame(update),{passive:true});
addEventListener('resize',update);
mount();
})();

/* Subtle scroll reveals and a reading progress line without blocking content. */
(()=>{
 const root=document.documentElement,main=document.getElementById('m');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let raf=0;
 function progress(){raf=0;const total=Math.max(1,root.scrollHeight-innerHeight);root.style.setProperty('--page-progress',Math.min(1,Math.max(0,scrollY/total)))}
 addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(progress)},{passive:true});
 addEventListener('resize',progress);
 const revealed=new WeakSet();
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){if(!reduced.matches)e.target.classList.add('is-revealed');observer.unobserve(e.target)}}),{threshold:.12});
 const scan=()=>{main.querySelectorAll('.product-card,.benefit-strip>a,.section-heading').forEach((e,i)=>{if(revealed.has(e))return;revealed.add(e);e.style.setProperty('--reveal-delay',Math.min(i%5,4)*45+'ms');observer.observe(e)});progress()};
 new MutationObserver(scan).observe(main,{childList:true,subtree:true});
 scan();
})();

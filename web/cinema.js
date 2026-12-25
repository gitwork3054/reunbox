(()=>{
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const main=document.getElementById('m');
let drag=0,from=null,frame=0;
function update(){
 frame=0;
 const c=main.querySelector('.cine');if(!c)return;
 const rect=c.getBoundingClientRect();
 const t=Math.min(1,Math.max(0,-rect.top/Math.max(380,rect.height)));
 const a=motion.matches?-23:-23+t*150+drag, p=c.querySelector('.phone');
 p.style.transform='rotateX('+(motion.matches?0:9-t*15)+'deg) rotateY('+a+'deg) rotateZ('+(motion.matches?-4:-7+t*12)+'deg)';
 p.style.setProperty('--shine',((a%360)+360)%360/3.6+'%');
 c.style.setProperty('--hero-progress',t);
}
const request=()=>{if(!frame)frame=requestAnimationFrame(update)};
function mount(){
 if(location.hash.slice(1)||main.querySelector('.cine')||!main.querySelector('#collection'))return;
 const slices=Array.from({length:11},(_,i)=>'<i style="transform:translateZ('+(i-5)+'px)"></i>').join('');
 main.insertAdjacentHTML('afterbegin','<section class="cine premium-hero" aria-label="Reunbox introduction"><div class="hero-glow" aria-hidden="true"></div><div class="stage"><div class="hero-copy"><p class="hero-kicker"><span></span> New &amp; refurbished smartphones</p><h1>Upgrade.<br><span>Reimagine.</span></h1><p class="hero-description">Find the phone that feels right for you. Explore new devices and thoughtfully refurbished favourites.</p><div class="hero-actions"><button class="hero-primary" id="browse-collection">Explore collection <span>→</span></button><a class="hero-secondary" href="#refurbished">Shop refurbished →</a></div><div class="hero-note"><span></span> Delivering across Gujarat</div></div><div class="hero-visual"><div class="orbit one"></div><div class="orbit two"></div><div class="orbital-light"></div><div class="hero-number" aria-hidden="true">RE<span>.</span></div><div class="scene" aria-label="Interactive 3D phone — drag to rotate"><div class="float"><div class="phone">'+slices+'<div class="face front"><div class="screen-art"><div class="screen-ring r1"></div><div class="screen-ring r2"></div><div class="screen-ring r3"></div><div class="screen-ring r4"></div></div><span class="screen-brand">reunbox<span>.</span></span></div><div class="face back"><div class="camera"><b class="lens l1"></b><b class="lens l2"></b><b class="lens l3"></b><i class="flash"></i></div><span class="back-brand">reunbox.</span></div></div></div></div><span class="drag-label">↔ Drag to rotate</span></div></div><div class="hero-bottom"><span>Discover your next device</span><button id="hero-down" aria-label="Scroll to phones">↓</button></div></section><section class="benefit-strip"><a href="#new"><span class="benefit-icon">✧</span><span><strong>New devices</strong><small>Explore the latest selection</small></span><span>→</span></a><a href="#refurbished"><span class="benefit-icon">↻</span><span><strong>Refurbished</strong><small>Grade and battery details</small></span><span>→</span></a><a href="#compare"><span class="benefit-icon">≡</span><span><strong>Compare phones</strong><small>Find the right fit for you</small></span><span>→</span></a></section>');
 const scrollToCollection=()=>main.querySelector('#collection')?.scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'start'});
 main.querySelector('#browse-collection').onclick=scrollToCollection;
 main.querySelector('#hero-down').onclick=scrollToCollection;
 const s=main.querySelector('.scene');
 s.onpointerdown=e=>{from=e.clientX-drag;s.setPointerCapture(e.pointerId)};
 s.onpointermove=e=>{if(from!==null){drag=e.clientX-from;request()}};
 s.onpointerup=s.onpointercancel=()=>{from=null};
 update();
}
const observer=new MutationObserver(mount);observer.observe(main,{childList:true});
addEventListener('scroll',request,{passive:true});addEventListener('resize',request);motion.addEventListener('change',request);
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

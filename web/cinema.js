(()=>{
const main=document.getElementById('m'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const scenes=[
 ['Unbox.','A new beginning, beautifully packaged. Discover your next phone.'],
 ['Rediscover.','Find thoughtfully refurbished devices, with condition and battery details.'],
 ['Reunbox.','Choose your phone. Make it yours. Delivered across Gujarat.']
];
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const ease=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const letters=w=>[...w].map((c,i)=>`<span style="--i:${i}">${c}</span>`).join('');
const walls=(kind)=>`<div class="ub-box-face ub-${kind}-top"></div><div class="ub-box-face ub-${kind}-bottom"></div><div class="ub-box-wall ub-wall-left"></div><div class="ub-box-wall ub-wall-right"></div><div class="ub-box-wall ub-wall-end"></div><div class="ub-box-wall ub-wall-start"></div>`;
let active=null,raf=0;
function makeLiquid(canvas){
 let gl;try{gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false});}catch(_){return null}if(!gl)return null;
 const vs='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
 const fs=`
 precision mediump float;
 uniform vec2 res; uniform float time; uniform float progress; uniform vec2 pointer;
 float sm(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
 float ell(vec3 p,vec3 c,vec3 r){return (length((p-c)/r)-1.)*min(min(r.x,r.y),r.z);}
 float map(vec3 p){
   float a=time*.48; float wave=sin(a+p.y*3.2);
   float open=smoothstep(.05,.9,progress);
   vec3 q=p; q.x+=.16*sin(p.y*3.+a); q.z+=.10*sin(p.x*4.-a);
   float l=ell(q,vec3(-1.02+.15*sin(a),.20+.20*open,0.),vec3(.25,.76,.38));
   l=sm(l,ell(q,vec3(-.85+.12*cos(a),-.48,.02),vec3(.43,.27,.33)),.25);
   l=sm(l,ell(q,vec3(-.77,.77+.09*wave,.10),vec3(.37,.20,.28)),.22);
   float r=ell(q,vec3(1.01+.11*cos(a),-.02-.20*open,-.12),vec3(.24,.68,.34));
   r=sm(r,ell(q,vec3(.78,-.69+.09*sin(a),.07),vec3(.38,.21,.28)),.22);
   r=sm(r,ell(q,vec3(.89,.55+.10*cos(a),.01),vec3(.36,.27,.34)),.28);
   return min(l,r);
 }
 vec3 normal(vec3 p){vec2 e=vec2(.008,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
 vec3 env(vec3 r){
  float stripes=sin(r.x*8.+r.z*3.5)*.5+.5;
  float wide=smoothstep(.25,.75,r.y)*.58+.12;
  float bands=pow(max(0.,sin(r.x*10.+r.z*3.)),13.);
  float rim=pow(max(dot(r,normalize(vec3(-.5,.7,.75))),0.),8.);
  vec3 c=mix(vec3(.07,.085,.09),vec3(.70,.73,.72),wide);
  c=mix(c,vec3(.92,.88,.78),smoothstep(.67,.93,stripes)*.55);
  return c+vec3(.81,.82,.78)*bands+vec3(.7,.69,.6)*rim;
 }
 void main(){
  vec2 uv=(gl_FragCoord.xy-.5*res)/res.y*2.65;
  vec3 ro=vec3(pointer*.10,4.4), rd=normalize(vec3(uv,-4.1));
  float d=0.; bool hit=false;vec3 p;
  for(int i=0;i<56;i++){p=ro+rd*d;float f=map(p);if(f<.008){hit=true;break;}d+=max(.009,f*.76);if(d>7.)break;}
  if(!hit){gl_FragColor=vec4(0.);return;}
  vec3 n=normal(p),r=reflect(rd,n);
  float edge=pow(1.-max(dot(n,-rd),0.),3.);
  vec3 color=env(r)*(.80+.20*max(n.y,0.));
  color+=edge*.18; color=pow(clamp(color,0.,1.),vec3(.82));
  gl_FragColor=vec4(color,.92);
 }`;
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null;}return s}
 const v=shader(gl.VERTEX_SHADER,vs),f=shader(gl.FRAGMENT_SHADER,fs);if(!v||!f)return null;
 const program=gl.createProgram();gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 gl.useProgram(program);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 const u=Object.fromEntries(['res','time','progress','pointer'].map(n=>[n,gl.getUniformLocation(program,n)]));
 canvas.classList.add('ub-webgl');
 let last=-Infinity;
 return {
 draw(ms,t,x,y){
   if(gl.isContextLost()||ms-last<45)return;last=ms;
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   const scale=Math.min(1,620/w,420/h);
   const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);}
   gl.uniform2f(u.res,width,height);gl.uniform1f(u.time,ms/1000);gl.uniform1f(u.progress,t);gl.uniform2f(u.pointer,x,y);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 },dispose(){gl.deleteBuffer(b);gl.deleteProgram(program);gl.deleteShader(v);gl.deleteShader(f);}
 };
}
function schedule(){if(!raf)raf=requestAnimationFrame(render)}
function render(ms){
 raf=0;const a=active;if(!a||!a.root.isConnected)return;
 const {root,stage}=a,top=document.querySelector('header').offsetHeight;
 root.style.setProperty('--top',top+'px');
 const r=root.getBoundingClientRect();
 if(r.bottom<top-20||r.top>innerHeight+20)return;
 const isStill=reduce.matches;
 const target=isStill?1:clamp((top-r.top)/Math.max(1,root.offsetHeight-stage.offsetHeight));
 a.t=isStill?1:a.t+(target-a.t)*.18;
 if(Math.abs(target-a.t)<.001)a.t=target;
 const t=a.t,open=ease(.04,.47,t),lift=ease(.27,.82,t),final=ease(.65,1,t);
 const n=t<.31?0:t<.71?1:2;
 if(a.n!==n){a.n=n;a.words.forEach((el,i)=>{el.classList.toggle('on',i===n);el.setAttribute('aria-hidden',i===n?'false':'true')});a.copy.textContent=scenes[n][1];a.counter.textContent='0'+(n+1)+' / 03';a.steps.forEach((el,i)=>el.classList.toggle('on',i<=n));}
 a.progress.style.transform=`scaleX(${t})`;
 const mx=isStill?0:a.x,my=isStill?0:a.y;
 const float=isStill?0:Math.sin(ms*.0015)*4;
 const mobile=a.visual.clientWidth<430;
 const s=mobile?.57:1,depth=mobile?.68:1;
 const fit=mobile?clamp(a.visual.clientHeight/315,.76,1):1;
 const boxDrag=a.drag*(1-open);
 const hint=t>.82?'Explore the collection':'Scroll to unbox';if(a.hint.textContent!==hint)a.hint.textContent=hint;
 a.base.style.transform=`translate3d(${(-52*open-44*final+mx*8)*s}px,${(70*open+54*final+my*5+float)*s}px,${-26*open*depth}px) rotateX(${44+open*11-my*5}deg) rotateY(${-13+mx*7+boxDrag}deg) rotateZ(${-19-open*9}deg) scale(${(1-.19*final)*fit})`;
 a.lid.style.transform=`translate3d(${(-154*open-18*final+mx*8)*s}px,${(-30*open-26*final+my*5+float)*s}px,${26+114*open*depth}px) rotateX(${44+open*19-my*5}deg) rotateY(${-13-open*27+mx*7+boxDrag}deg) rotateZ(${-19-open*15}deg) scale(${(1-.27*final)*fit})`;
 a.phone.style.transform=`translate3d(${(15+84*lift+mx*12)*s}px,${(-4-40*lift+float+my*8)*s}px,${29+100*lift*depth}px) rotateX(${44*(1-lift)-8*lift-my*7}deg) rotateY(${-13+lift*35+final*323+a.drag+mx*12}deg) rotateZ(${-19+lift*24}deg) scale(${(.83+.25*lift)*fit})`;
 a.phone.style.opacity=String(ease(.11,.29,t));
 a.phone.style.setProperty('--ub-glint',`${(-36+170*t+mx*22+Math.sin(ms*.001)*12)}%`);
 a.visual.style.setProperty('--ub-halo',String(.35+.5*open));
 if(a.liquid)a.liquid.draw(isStill?0:ms,t,mx,my);
 if(!isStill)schedule();
}
function mount(){
 if(location.hash.slice(1)||main.querySelector('.ub-hero')||!main.querySelector('#collection')){if(active&&!active.root.isConnected){active.liquid?.dispose();active=null;}return;}
 const old=active;if(old)old.liquid?.dispose();
 main.insertAdjacentHTML('afterbegin',`
 <section class="cine ub-hero" aria-label="Reunbox animated unboxing"><div class="ub-stage">
   <div class="ub-progress"></div>
   <div class="ub-inner">
     <div class="ub-copy">
       <div class="ub-kicker"><span></span> THE REUNBOX EXPERIENCE</div>
       <div class="ub-words">${scenes.map((s,i)=>`<h2 class="ub-word${i===0?' on':''}" aria-label="${s[0]}">${letters(s[0])}</h2>`).join('')}</div>
       <p class="ub-description">${scenes[0][1]}</p>
       <div class="ub-scroll"><span class="ub-scroll-icon" aria-hidden="true">↓</span><span class="ub-hint">Scroll to unbox</span><span class="ub-counter">01 / 03</span></div>
     </div>
     <div class="ub-visual" tabindex="0" role="group" aria-label="Interactive three-dimensional phone and box. Drag or use the left and right arrow keys to rotate the phone.">
       <div class="ub-halo"></div><div class="ub-orbit ub-orbit-a"></div><div class="ub-orbit ub-orbit-b"></div>
       <div class="ub-liquid-fallback"><i></i><i></i></div><canvas class="ub-liquid" aria-hidden="true"></canvas>
       <div class="ub-floor"></div>
       <div class="ub-world" aria-hidden="true">
         <div class="ub-object ub-base">${walls('base')}<div class="ub-insert"><div class="ub-inset"></div></div></div>
         <div class="ub-object ub-phone"><div class="ub-device-edge"></div><div class="ub-device-back"><div class="ub-camera"><i></i><i></i><b></b></div><span>reunbox.</span></div><div class="ub-device-screen"><div class="ub-display-art"><i></i><i></i><i></i></div><div class="ub-device-notch"></div><div class="ub-screen-logo">reunbox<span>.</span></div></div></div>
         <div class="ub-object ub-lid">${walls('lid')}<div class="ub-lid-print"><small>reunbox<span>.</span></small><div class="ub-lid-mark"></div><em>Unbox something new.</em></div></div>
       </div>
       <div class="ub-drag">↔ Drag to rotate</div>
     </div>
     <div class="ub-steps" aria-hidden="true"><i class="on"></i><i></i><i></i></div>
   </div>
 </div></section><section class="benefit-strip"><a href="#new"><span class="benefit-icon">✧</span><span><strong>New devices</strong><small>Explore the latest selection</small></span><span>→</span></a><a href="#refurbished"><span class="benefit-icon">↻</span><span><strong>Refurbished</strong><small>Grade and battery details</small></span><span>→</span></a><a href="#compare"><span class="benefit-icon">≡</span><span><strong>Compare phones</strong><small>Find the right fit for you</small></span><span>→</span></a></section>`);
 const root=main.querySelector('.ub-hero'),q=s=>root.querySelector(s),visual=q('.ub-visual');
 const a=active={root,stage:q('.ub-stage'),visual,base:q('.ub-base'),lid:q('.ub-lid'),phone:q('.ub-phone'),copy:q('.ub-description'),hint:q('.ub-hint'),counter:q('.ub-counter'),words:[...root.querySelectorAll('.ub-word')],steps:[...root.querySelectorAll('.ub-steps i')],progress:q('.ub-progress'),t:0,n:-1,x:0,y:0,drag:0,from:null,liquid:null};
 a.liquid=makeLiquid(q('canvas'));if(a.liquid)visual.classList.add('has-liquid');q('canvas').addEventListener('webglcontextlost',()=>{visual.classList.remove('has-liquid');q('canvas').classList.remove('ub-webgl');a.liquid=null;});
 visual.addEventListener('pointermove',e=>{const b=visual.getBoundingClientRect();a.x=clamp((e.clientX-b.left)/b.width)*2-1;a.y=clamp((e.clientY-b.top)/b.height)*2-1;if(a.from!==null)a.drag=(e.clientX-a.from)*.75;schedule()});
 visual.addEventListener('pointerleave',()=>{a.x=a.y=0;schedule()});
 visual.addEventListener('pointerdown',e=>{a.from=e.clientX-a.drag/.75;visual.setPointerCapture(e.pointerId)});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])visual.addEventListener(name,()=>a.from=null);
 visual.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();a.drag+=e.key==='ArrowRight'?22:-22;schedule()}});
 schedule();
}
new MutationObserver(mount).observe(main,{childList:true});
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);reduce.addEventListener('change',schedule);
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

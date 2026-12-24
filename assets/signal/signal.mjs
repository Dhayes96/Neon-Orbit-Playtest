// THE SIGNAL. The story of the game as a film you move through on the beat.
// The words are in the page; this adds the pictures (filmed with the game's own giants), a small
// score in five parts, and the line at the bottom, which is the song itself: it thins out as the
// Wardens take their parts and comes back when the player answers.
const BPM=96,BEAT=60/BPM,BASE=new URL('./',import.meta.url).href;
const clamp=x=>x<0?0:x>1?1:x,out=x=>1-(1-clamp(x))**3;
// parts: t time, v voice, d thunder, c colour, n the last note. `cut`: what this chapter takes, a bar in.
const PLAN={beat:{p:'t'},worlds:{p:'tc'},five:{p:'tvdcn',join:1},stop:{p:'tvdcn',stop:1},time:{p:'tvdcn',cut:'t'},voice:{p:'vdcn',cut:'v'},thunder:{p:'dcn',cut:'d'},
 color:{p:'cn',cut:'c'},last:{p:'n',cut:'n'},quiet:{p:'',wind:1,cold:1},answer:{p:'h',ask:1},radio:{p:'',wind:.5,radio:1},you:{p:'tvdcn',bright:1}};
const FIVE=['cubex','hexatron','triarch','prism','eclipse'];
let S=null;
export function open(root,env){close();if(root.parentElement.classList.contains('hidden'))return;S=story(root,env)}
export function close(){S?.end();S=null}

function story(root,env){
 const $=q=>root.querySelector(q),all=q=>[...root.querySelectorAll(q)],chapters=all('.sg-ch'),film=$('.sg-film'),five=$('.sg-five'),air=$('.sg-air'),line=$('.sg-line canvas'),dots=$('.sg-line div'),ask=$('.sg-tap'),screen=root.parentElement;
 const still=env.still,calm=env.calm,off=[],timers=new Set(),on=(el,ev,f,o)=>{el.addEventListener(ev,f,o);off.push(()=>el.removeEventListener(ev,f,o))};
 let at=-1,alive=true,reel=null,wide=null,answered=false,wipe=null,flash=0,frozen=0,raf=0;
 env.begin();
 const later=(ms,f)=>{const n=at,h=setTimeout(()=>{timers.delete(h);if(alive&&n===at)f()},ms);timers.add(h)};

 // ------------------------------------------------------------------ clock
 const born=performance.now()/1000;let zero=null;
 const now=()=>{const c=env.ctx;if(c&&c.state==='running'){zero??=c.currentTime-(performance.now()/1000-born);return c.currentTime-zero}return performance.now()/1000-born};
 const beats=()=>now()/BEAT,toBar=()=>{const b=beats()%4;return (4-b)*BEAT*1000},toBeat=()=>{const b=beats()%1;return (1-b)*BEAT*1000};
 const score=createScore(env,()=>zero,BEAT);

 // --------------------------------------------------------------- pictures
 const store=new Map(),name=(c,ext)=>`${BASE}${c}-${wide?'l':'p'}.${ext}`;
 const clip=c=>{const k=name(c,'mp4');if(!store.has(k))store.set(k,fetch(k).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>URL.createObjectURL(new Blob([b],{type:'video/mp4'}))).catch(()=>null));return store.get(k)};
 const look=c=>{const i=new Image();i.src=name(c,'webp');return i};
 function show(c,cold){
  const el=document.createElement('div');el.className='sg-reel'+(cold?' cold':'');
  if(c){
   const i=document.createElement('img');i.alt='';i.decoding='async';i.src=name(c,'webp');el.append(i);
   if(!still)clip(c).then(u=>{if(!u||!alive||!el.isConnected)return;const v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.src=u;el.append(v);v.addEventListener('playing',()=>v.classList.add('on'),{once:true});if(!frozen)v.play().catch(()=>{});el.v=v});
  }
  const old=reel;reel=el;film.append(el);
  if(old&&!calm){ // the new picture opens inside a ring
   const w=root.clientWidth,h=root.clientHeight,x=w*(wide?.68:.5),y=h*(wide?.46:.36),r=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))+20;
   el.animate([{clipPath:`circle(0px at ${x}px ${y}px)`},{clipPath:`circle(${r}px at ${x}px ${y}px)`}],{duration:760,easing:'cubic-bezier(.45,.05,.3,1)',fill:'backwards'});
   wipe={x,y,r,t:performance.now()};
  }
  setTimeout(()=>drop(old),calm?0:800);
 }
 const drop=el=>{if(!el)return;if(el.v){el.v.pause();el.v.removeAttribute('src');el.v.load?.()}el.remove()};
 const hold=ms=>{frozen=performance.now()+ms;reel?.v?.pause();setTimeout(()=>{frozen=0;if(alive)reel?.v?.play().catch(()=>{})},ms)};

 // -------------------------------------------------------------- chapters
 chapters.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',`Chapter ${i+1}: ${c.querySelector('h3').textContent.trim()}`);on(b,'click',e=>{e.stopPropagation();if(i!==at){env.click();go(i)}});dots.append(b);
  const h=c.querySelector('h3');if(!h.dataset.cut){h.dataset.cut=1;h.setAttribute('aria-label',h.textContent.trim());const bits=[];for(const n of [...h.childNodes])for(const w of n.textContent.split(/\s+/).filter(Boolean))bits.push([w,n.nodeType===1]);
   h.textContent='';bits.forEach(([w,hot],k)=>{const s=document.createElement('i');s.setAttribute('aria-hidden','true');s.textContent=w;if(hot)s.className='hot';h.append(s);if(k<bits.length-1)h.append(' ')})}});
 all('.sg-mem').forEach(m=>{const free=env.beaten(m.dataset.boss);m.classList.toggle('free',free);m.textContent='';
  if(free){const s=document.createElement('span');s.textContent='What he remembers'.replace('he',m.dataset.boss==='vantaPrism'?'it':'he');m.append(s,'“'+m.dataset.memory+'”')}
  else{const b=document.createElement('b');b.textContent=`Stage ${m.dataset.stage}`;m.append('Win at ',b,' to hear what '+(m.dataset.boss==='vantaPrism'?'it':'he')+' remembers.')}});
 function go(n){
  n=Math.max(0,Math.min(chapters.length-1,n));if(n===at)return;at=n;for(const h of timers)clearTimeout(h);timers.clear();
  const c=chapters[n],id=c.dataset.id,plan=PLAN[id];frozen=0;answered=false;
  chapters.forEach(x=>{x.classList.toggle('on',x===c);x.classList.remove('read');x.querySelectorAll('i,.sg-stop,.sg-radio li').forEach(e=>e.classList.remove('in'))});
  root.style.setProperty('--hue',c.dataset.hue);[...dots.children].forEach((b,i)=>b.toggleAttribute('aria-current',i===n));
  $('#sgPrev').disabled=n===0;$('#sgNext').disabled=n===chapters.length-1;
  show(c.dataset.clip,plan.cold);five.classList.toggle('on',id==='five');ask.classList.remove('on');[...five.children].forEach(x=>x.classList.remove('in'));
  score.set(plan.join?'t':plan.p,plan);
  // the headline lands word by word, on the half beat
  const words=[...c.querySelectorAll('h3 i')],lead=calm?0:Math.max(260,toBeat());
  words.forEach((w,i)=>calm?w.classList.add('in'):later(lead+i*BEAT*500,()=>w.classList.add('in')));
  const done=calm?0:lead+words.length*BEAT*500;later(done,()=>c.classList.add('read'));
  if(plan.join)FIVE.forEach((_,i)=>later(calm?0:lead+i*BEAT*1000,()=>{five.children[i].classList.add('in');score.set('tvdcn'.slice(0,i+1),plan);kick(.35)}));
  if(plan.stop)later(calm?0:done+1100+toBarAfter(done+1100),()=>{c.querySelector('.sg-stop').classList.add('in');score.stop();hold(BEAT*4000);kick(1);env.buzz(40);later(BEAT*4000,()=>score.set('tvdcn',{far:1}))});
  if(plan.cut)later(calm?0:done+toBarAfter(done),()=>{score.take(plan.cut);cutAt=performance.now();hold(280);kick(.8);env.buzz(18)});
  if(plan.radio)c.querySelectorAll('.sg-radio li').forEach((l,i)=>later(calm?0:done+i*620,()=>{l.classList.add('in');burst=1;score.tick()}));
  if(plan.ask)later(calm?0:900,()=>ask.classList.add('on'));
  cutAt=0;const next=chapters[n+1]?.dataset;if(next?.clip){look(next.clip);if(!still)later(500,()=>clip(next.clip))}if(next?.id==='five')dress();
  if(id==='five')dress();
 }
 let cutAt=0;const toBarAfter=ms=>{const b=((now()+ms/1000)/BEAT)%4;return (4-b)*BEAT*1000};
 const dress=()=>FIVE.forEach((c,i)=>{const d=five.children[i];d.style.backgroundImage=`url("${name(c,'webp')}")`;if(wide){d.style.left=`${28+i*14.6}%`;d.style.top=''}else{d.style.left='';d.style.top=`${7+i*10.6}%`;d.style.height='12.4%'}});
 const kick=k=>{flash=calm?0:Math.max(flash,k)};
 // the one tap that brings it all back
 function answer(){
  answered=true;ask.classList.remove('on');env.tap();env.buzz(30);kick(1);wipe={x:root.clientWidth*(wide?.68:.5),y:root.clientHeight*(wide?.46:.36),r:Math.hypot(root.clientWidth,root.clientHeight),t:performance.now(),bright:1};
  'tvdcn'.split('').forEach((_,i,a)=>later(i*BEAT*1000,()=>{score.set(a.slice(0,i+1).join(''),{bright:1});kick(.3)}));
 }
 const step=d=>{if(PLAN[chapters[at].dataset.id].ask&&d>0&&!answered){answer();return}env.click();go(at+d)};

 // ------------------------------------------------------------------ hands
 on($('#sgPrev'),'click',e=>{e.stopPropagation();step(-1)});on($('#sgNext'),'click',e=>{e.stopPropagation();step(1)});on($('#sgPlay'),'click',e=>{e.stopPropagation();env.play()});
 let down=null;
 on(root,'pointerdown',e=>{down=e.target.closest('button,.lore-secret,.sg-bar')?null:[e.clientX,e.clientY,performance.now()]});
 on(root,'pointerup',e=>{if(!down)return;const dx=e.clientX-down[0],dy=e.clientY-down[1];down=null;
  if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.4){step(dx<0?1:-1);return}
  if(Math.hypot(dx,dy)>14)return;
  if(at===chapters.length-1&&e.clientX>root.clientWidth*.28)return;           // the last page is left by its own button
  step(e.clientX<root.clientWidth*.28&&at>0?-1:1)});
 on(window,'keydown',e=>{if(screen.classList.contains('hidden'))return;const k=e.key;
  if(k==='Escape'){e.preventDefault();e.stopPropagation();$('.sg-x').click()}else if(k==='ArrowRight'||(k===' '||k==='Enter')&&!e.target.closest?.('#sg button,.lore-secret')){e.preventDefault();e.stopPropagation();if(!e.repeat&&at<chapters.length-1)step(1)}else if(k==='ArrowLeft'){e.preventDefault();e.stopPropagation();if(at>0)step(-1)}},true);
 on(document,'visibilitychange',()=>{score.hush(document.hidden);if(!document.hidden&&!frozen)reel?.v?.play().catch(()=>{})});
 const seen=new MutationObserver(()=>{if(screen.classList.contains('hidden'))close()});seen.observe(screen,{attributes:true,attributeFilter:['class']});
 function fit(){const w=root.clientWidth,h=root.clientHeight,q=Math.min(2,devicePixelRatio||1),turn=w>=h;
  air.width=w*q;air.height=h*q;line.width=line.clientWidth*q;line.height=line.clientHeight*q;
  if(wide!==null&&wide!==turn){wide=turn;const c=chapters[at];show(c.dataset.clip,PLAN[c.dataset.id].cold);dress()}wide=turn}
 on(window,'resize',fit);

 // -------------------------------------------------------------------- air
 const stars=Array.from({length:150},(_,i)=>{const r=n=>{const x=Math.sin(i*127.1+n*311.7)*43758.5453;return x-Math.floor(x)};return {x:r(1),y:r(2),z:.3+r(3)*.7,d:Math.hypot(r(1)-.5,(r(2)-.4)*1.4),s:r(4)}});
 let level=0,burst=0;
 function draw(){
  raf=requestAnimationFrame(draw);const x=air.getContext('2d'),q=Math.min(2,devicePixelRatio||1),w=air.width/q,h=air.height/q,t=now(),b=beats(),f=1-(b%1),id=chapters[at].dataset.id,plan=PLAN[id],hue=chapters[at].dataset.hue,cx=w*(wide?.68:.5),cy=h*(wide?.46:.36),m=Math.min(w,h);
  x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,w,h);x.globalCompositeOperation='lighter';
  const age=(performance.now()-turnAt)/1000;if(lastAt!==at){lastAt=at;turnAt=performance.now()}
  // dust, or the very first stars, lit by each ring that passes them
  const first=id==='beat';
  for(const s of stars){let a=first?clamp((age/BEAT*.16-s.d)*5)*(.45+.55*f*f):id==='radio'?.5:.22;if(!first&&s.s>.45&&id!=='radio')continue;
   const y=calm?s.y:(s.y-t*.012*s.z+9)%1,X=s.x*w,Y=y*h,r=(first?1.5:1.1)*s.z;x.globalAlpha=a*s.z;x.fillStyle=s.s>.8?hue:'#fff';x.beginPath();x.arc(X,Y,r,0,7);x.fill()}
  if(first||id==='you'){for(let i=0;i<3;i++){const k=((b/2+i/3)%1),r=k*m*1.15;ring(x,cx,cy,r,hue,(1-k)**1.6*(first?.75:.32),2.4)}
   if(first){const r=m*(.035+.03*f*f*f);const g=x.createRadialGradient(cx,cy,0,cx,cy,r*5);g.addColorStop(0,'#fff');g.addColorStop(.16,hue);g.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=.55+.45*f*f;x.fillStyle=g;x.beginPath();x.arc(cx,cy,r*5,0,7);x.fill()}}
  // the ring that asks
  if(plan.ask&&!answered){const k=(b/2)%1,r=m*(.27+(1-k)*.55);ring(x,cx,cy,m*.27,'#fff',.55,2);ring(x,cx,cy,r,hue,.25+.75*k,3.4)}
  if(plan.radio){if(!calm){x.globalAlpha=.05;x.fillStyle='#bfffc0';for(let i=0;i<26;i++)x.fillRect(0,Math.random()*h,w,1)}
   // a dark round something, and what comes off it when it talks
   burst*=.955;const y0=wide?cy:h*.27,r0=m*(wide?.23:.21),T=calm?3:t;x.lineCap='round';
   for(let i=0;i<120;i++){const u=i/120*Math.PI*2,n=Math.abs(Math.sin(i*12.9898+Math.floor(T*11)*4.1)*43758.5)%1,v=Math.max(0,Math.sin(u*3+T*.7)*Math.sin(u*5-T*1.1)),L=r0*(.05+v*.34+n*n*(.09+burst*.75)),A=u+T*.05,C=Math.cos(A),S=Math.sin(A);
    x.globalAlpha=Math.min(.95,.22+v*.5+burst*.5);x.strokeStyle=n>.93&&burst>.2?'#fff':hue;x.lineWidth=2;x.beginPath();x.moveTo(cx+C*r0*1.07,y0+S*r0*1.07);x.lineTo(cx+C*(r0*1.07+L),y0+S*(r0*1.07+L));x.stroke()}
   ring(x,cx,y0,r0,hue,.4+burst*.5,1.6);for(let i=0;i<2;i++){const k=(T*.16+i/2)%1;ring(x,cx,y0,r0*(1.1+k*2.4),hue,(1-k)**2*.22,1.4)}}
  if(wipe){const k=(performance.now()-wipe.t)/(wipe.bright?1100:760);if(k>=1)wipe=null;else{const e=bez(k);ring(x,wipe.x,wipe.y,wipe.r*e,hue,(1-k)*.95,wipe.bright?9:5)}}
  flash*=.88;if(flash>.01){x.globalAlpha=flash*.32;x.fillStyle=hue;x.fillRect(0,0,w,h)}
  // the song, as one line. Its height is how much of the song is left.
  const l=line.getContext('2d'),W=line.width,H=line.height,N=chapters.length;l.clearRect(0,0,W,H);level+=(score.fullness()-level)*.09;
  const amp=i=>{const p=PLAN[chapters[i].dataset.id];const n=p.ask?(answered||at>i?.7:.12):(p.cut&&(at>i||at===i&&cutAt)?p.p.length-1:p.p.length)/5;return Math.max(.035,i===at?Math.max(level,.035):n)};
  l.lineJoin='round';for(const pass of [0,1]){l.beginPath();for(let X=0;X<=W;X+=2){const u=X/W*N,i=Math.min(N-1,Math.floor(u)),v=u-i,a=amp(i)*(1-v)+amp(Math.min(N-1,i+1))*v,here=Math.exp(-(((u-at-.5)/.62)**2)),z=u*6.2-(calm?0:t*5);const y=H/2+Math.sin(z)*Math.sin(z*.37+1)*a*H*.33*(1+here*.35*f);X?l.lineTo(X,y):l.moveTo(X,y)}
   if(!pass){l.strokeStyle='rgba(255,255,255,.34)';l.lineWidth=1.6*q;l.stroke()}else{const g=l.createLinearGradient((at-.35)/N*W,0,(at+1.35)/N*W,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.3,hue);g.addColorStop(.7,hue);g.addColorStop(1,'rgba(0,0,0,0)');l.strokeStyle=g;l.lineWidth=3.4*q;l.stroke()}}
 }
 let turnAt=performance.now(),lastAt=-1;const bez=k=>k*k*(3-2*k);
 function ring(x,cx,cy,r,c,a,w){if(r<=0||a<=.01)return;x.strokeStyle=c;x.globalAlpha=a*.28;x.lineWidth=w*4;x.beginPath();x.arc(cx,cy,r,0,7);x.stroke();x.globalAlpha=a;x.lineWidth=w;x.beginPath();x.arc(cx,cy,r,0,7);x.stroke()}
 fit();go(0);raf=requestAnimationFrame(draw);
 return {get at(){return at},go,score,end(){alive=false;cancelAnimationFrame(raf);seen.disconnect();for(const h of timers)clearTimeout(h);off.forEach(f=>f());score.end();drop(reel);film.textContent='';dots.textContent='';for(const p of store.values())p.then(u=>u&&URL.revokeObjectURL(u));env.end()}};
}

// ------------------------------------------------------------------- score
// Five parts, played live. Taking one away winds it down like a tape being stopped.
function createScore(env,zero,BEAT){
 let parts='',plan={},next=0,timer=0,G=null,muted=0;const HZ=n=>440*2**((n-69)/12),VOICE={t:null,v:null,d:null,c:null,n:null};
 const CH=[[57,60,64,69],[53,57,60,65],[48,55,60,64],[55,59,62,67]],LEAD=[76,0,0,72,74,0,76,0, 77,0,76,0,72,0,0,0, 79,0,0,76,74,0,72,0, 74,0,71,0,67,0,0,0];
 function build(){const c=env.ctx;if(!c||!env.bus||G)return !!G;
  const main=c.createGain(),tone=c.createBiquadFilter(),wet=c.createConvolver(),send=c.createGain();main.gain.value=.0001;main.gain.setTargetAtTime(Math.max(.0001,env.level),c.currentTime,.5);
  tone.type='lowpass';tone.frequency.value=9000;const len=c.sampleRate*2.4|0,b=c.createBuffer(2,len,c.sampleRate);for(let k=0;k<2;k++){const d=b.getChannelData(k);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len)**3.2}wet.buffer=b;
  send.gain.value=.34;tone.connect(main);send.connect(wet);wet.connect(main);main.connect(env.bus);
  const hiss=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const wind=c.createBufferSource(),wf=c.createBiquadFilter(),wg=c.createGain();wind.buffer=hiss;wind.loop=true;wf.type='bandpass';wf.frequency.value=320;wf.Q.value=.8;wg.gain.value=0;wind.connect(wf);wf.connect(wg);wg.connect(main);wind.start();
  G={c,main,tone,send,hiss,wg,wind,wf};for(const k in VOICE){const g=c.createGain();g.gain.value=1;g.connect(tone);g.connect(send);VOICE[k]=g}
  return true}
 const env1=(g,t,a,p,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
 function osc(k,type,f,t,a,p,d,to,cut){const c=G.c,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d*.7);env1(g,t,a,p,d);let e=o;if(cut){const q=c.createBiquadFilter();q.type='lowpass';q.frequency.setValueAtTime(cut,t);q.frequency.exponentialRampToValueAtTime(Math.max(120,cut*.3),t+d);o.connect(q);e=q}e.connect(g);g.connect(VOICE[k]);o.start(t);o.stop(t+a+d+.05)}
 function hit(k,t,p,d,f,q=1){const c=G.c,s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=G.hiss;b.type='bandpass';b.frequency.value=f;b.Q.value=q;env1(g,t,.002,p,d);s.connect(b);b.connect(g);g.connect(VOICE[k]);s.start(t,Math.random());s.stop(t+d+.05)}
 function play(s,t){const bar=s>>4,i=s%16,ch=CH[bar%4],has=k=>parts.includes(k),up=plan.bright?1:.8;
  if(has('t')){if(i%4===0)osc('t','sine',i%8?96:120,t,.003,.62,.30,40);if(i%2===0)hit('t',t,i%4?.10:.05,.05,7600,2)}
  if(has('h')&&i%8===0){osc('t','sine',70,t,.004,.42,.34,36);osc('t','sine',62,t+BEAT*.28,.004,.24,.3,34)}
  if(has('n')&&(i===0||i===6||i===10))osc('n','sawtooth',HZ(ch[0]-24),t,.012,.30,i?.42:.75,0,520);
  if(has('d')){if(i===8||i===0&&bar%2)hit('d',t,.40,.22,1500,.7);if([3,6,11,14,15].includes(i))osc('d','triangle',[150,120,150,110,92][[3,6,11,14,15].indexOf(i)],t,.003,.34,.26,52)}
  if(has('c')){if(i===0)for(const n of ch){osc('c','sawtooth',HZ(n)*1.003,t,.35,.040*up,BEAT*3.7,0,1500);osc('c','sawtooth',HZ(n)*.997,t,.35,.040*up,BEAT*3.7,0,1500)}
   osc('c','triangle',HZ(ch[[0,2,1,3,2,1,3,2][i%8]]+12),t,.004,.055*up,.22)}
  if(has('v')&&i%2===0){const n=LEAD[(bar%4)*8+i/2];if(n){osc('v','triangle',HZ(n),t,.02,.17*up,.62);osc('v','sine',HZ(n+12),t,.02,.045,.5);osc('v','triangle',HZ(n),t+BEAT*.75,.02,.05,.5)}}
 }
 function tick(){const c=env.ctx;if(!c||c.state!=='running'||muted||!build()||zero()===null)return;const q=BEAT/4,t=c.currentTime-zero();G.main.gain.setTargetAtTime(Math.max(.0001,env.level),c.currentTime,.2);if(next*q<t-.05)next=Math.ceil(t/q);
  while(next*q<t+.16){play(next,Math.max(c.currentTime+.004,zero()+next*q));next++}}
 timer=setInterval(tick,25);
 const glide=(p,v,s)=>{if(G)p.setTargetAtTime(v,G.c.currentTime,s)};
 return {set(p,o={}){parts=p;plan=o;if(!build())return;for(const k in VOICE){VOICE[k].gain.cancelScheduledValues(G.c.currentTime);glide(VOICE[k].gain,1,.03)}glide(G.tone.frequency,o.far?620:o.bright?12000:7000,.25);glide(G.wg.gain,(o.wind||0)*.16,.9)},
  take(k){parts=parts.replace(k,'');if(!build())return;const t=G.c.currentTime;glide(VOICE[k].gain,.0001,.09);// the tape winds down
   const o=G.c.createOscillator(),g=G.c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(330,t);o.frequency.exponentialRampToValueAtTime(28,t+.55);env1(g,t,.01,.12,.55);o.connect(g);g.connect(G.tone);o.start(t);o.stop(t+.7);plan={}},
  stop(){parts='';if(!build())return;for(const k in VOICE)glide(VOICE[k].gain,.0001,.012);const t=G.c.currentTime,o=G.c.createOscillator(),g=G.c.createGain();o.type='sine';o.frequency.setValueAtTime(74,t);o.frequency.exponentialRampToValueAtTime(26,t+1.4);env1(g,t,.004,.9,1.6);o.connect(g);g.connect(G.main);o.start(t);o.stop(t+1.8)},
  tick(){if(!build()||G.c.state!=='running')return;const g=G.c.createGain(),s=G.c.createBufferSource(),b=G.c.createBiquadFilter();s.buffer=G.hiss;b.type='highpass';b.frequency.value=2600;env1(g,G.c.currentTime,.004,.10,.16);s.connect(b);b.connect(g);g.connect(G.main);s.start();s.stop(G.c.currentTime+.2)},
  fullness:()=>parts==='h'?.12:parts.length/5,get parts(){return parts},hush(m){muted=m;if(G)glide(G.main.gain,m?.0001:Math.max(.0001,env.level),.08)},
  end(){clearInterval(timer);if(!G)return;const g=G;G=null;g.main.gain.cancelScheduledValues(g.c.currentTime);g.main.gain.setTargetAtTime(.0001,g.c.currentTime,.12);setTimeout(()=>{try{g.wind.stop();g.main.disconnect()}catch{}},900)}};
}

// THE SIGNAL. The Severance, told as a film you move through on the beat: a short opening, then the
// dossiers, which open one by one as the guardians fall. The words are in the page; this adds the
// pictures (filmed with the game's own worlds, ship and guardians), a small score in five parts,
// and the line at the bottom: the carrier wave of the call.
const BPM=96,BEAT=60/BPM,BASE=new URL('./',import.meta.url).href;
const clamp=x=>x<0?0:x>1?1:x,out=x=>1-(1-clamp(x))**3;
// parts: t the pulse, v a voice, d drums, c chords, n a high note, h a heartbeat. Each guardian has one of its own.
const PLAN={map:{p:'t',map:1},sealed:{p:'',wind:1},wake:{p:'h'},call:{p:'h',call:1,wind:.4},pulse:{p:'h',ask:1},five:{p:'tvdcn',join:1},stop:{p:'tvdcn',stop:1},you:{p:'tvdcn',bright:1,rest:1},
 cubex:{p:'t',own:1},hexatron:{p:'v',own:1},triarch:{p:'d',own:1},prism:{p:'c',own:1},eclipse:{p:'n',own:1},sealedfile:{p:'',wind:.8,lock:1},radio:{p:'',wind:.5,radio:1}};
const FIVE=['cubex','hexatron','triarch','prism','eclipse'];
let S=null;
export function open(root,env){close();if(root.parentElement.classList.contains('hidden'))return;S=story(root,env)}
export function close(){S?.end();S=null}

// The pages this pilot may see: the opening, every dossier already won, the next one still sealed, and the radio.
function pages(all,env){
 const next=all.find(c=>c.dataset.file&&!env.beaten(c.dataset.file)),lock=all.find(c=>c.dataset.id==='sealedfile');
 if(next){lock.dataset.clip=next.dataset.clip;lock.querySelector('.sg-st').textContent=next.dataset.stage}
 all.forEach(c=>c.classList.remove('on'));return all.filter(c=>c.dataset.file?env.beaten(c.dataset.file):c===lock?!!next:true);
}
function story(root,env){
 const $=q=>root.querySelector(q),all=q=>[...root.querySelectorAll(q)],chapters=pages(all('.sg-ch'),env),film=$('.sg-film'),five=$('.sg-five'),air=$('.sg-air'),line=$('.sg-line canvas'),dots=$('.sg-line div'),ask=$('.sg-tap'),screen=root.parentElement;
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
  const el=document.createElement('div');el.className='sg-reel'+(cold?' '+(cold===true?'cold':cold):'');
  if(c){
   const i=document.createElement('img');i.alt='';i.decoding='async';i.src=name(c,'webp');el.append(i);
   if(!still&&cold!=='lock')clip(c).then(u=>{if(!u||!alive||!el.isConnected)return;const v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.src=u;el.append(v);v.addEventListener('playing',()=>v.classList.add('on'),{once:true});if(!frozen)v.play().catch(()=>{});el.v=v});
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
 const hold=(ms,at)=>{frozen=performance.now()+ms;const v=reel?.v;if(v){v.pause();if(at&&v.readyState>1)v.currentTime=at}setTimeout(()=>{frozen=0;if(alive)reel?.v?.play().catch(()=>{})},ms)};

 // -------------------------------------------------------------- chapters
 chapters.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',`Chapter ${i+1}: ${c.querySelector('h3').textContent.trim()}`);on(b,'click',e=>{e.stopPropagation();if(i!==at){env.click();go(i)}});dots.append(b);
  const h=c.querySelector('h3');if(!h.dataset.cut){h.dataset.cut=1;h.setAttribute('aria-label',h.textContent.trim());const bits=[];for(const n of [...h.childNodes])for(const w of n.textContent.split(/\s+/).filter(Boolean))bits.push([w,n.nodeType===1]);
   h.textContent='';bits.forEach(([w,hot],k)=>{const s=document.createElement('i');s.setAttribute('aria-hidden','true');s.textContent=w;if(hot)s.className='hot';h.append(s);if(k<bits.length-1)h.append(' ')})}});
 const files=chapters.filter(c=>c.dataset.file).length,home=chapters.findIndex(c=>c.dataset.id==='you'),title=$('.sg-top p');
 $('#sgFiles').textContent=`Dossiers ${files}/5`;
 // lines nobody has earned yet are only noise
 all('.sg-radio li').forEach(l=>{const free=!l.dataset.after||env.beaten(l.dataset.after);l.dataset.said??=l.dataset.after?l.textContent:'';l.classList.toggle('lost',!free);if(l.dataset.after)l.textContent=free?l.dataset.said:'· · ·  no signal  · · ·'});
 function go(n){
  n=Math.max(0,Math.min(chapters.length-1,n));if(n===at)return;at=n;for(const h of timers)clearTimeout(h);timers.clear();
  const c=chapters[n],id=c.dataset.id,plan=PLAN[id];frozen=0;answered=false;
  chapters.forEach(x=>{x.classList.toggle('on',x===c);x.classList.remove('read');x.querySelectorAll('i,.sg-stop,.sg-radio li').forEach(e=>e.classList.remove('in'))});
  root.style.setProperty('--hue',c.dataset.hue);[...dots.children].forEach((b,i)=>b.toggleAttribute('aria-current',i===n));
  $('#sgPrev').disabled=n===0;$('#sgNext').disabled=n===chapters.length-1;title.textContent=n>home?'Dossiers':'The Signal';root.classList.toggle('file',!!c.dataset.file);
  show(c.dataset.clip,plan.lock?'lock':plan.cold);five.classList.toggle('on',id==='five');ask.classList.remove('on');[...five.children].forEach(x=>x.classList.remove('in'));
  score.set(plan.join?'t':plan.p,plan);
  // the headline lands word by word, on the half beat
  const words=[...c.querySelectorAll('h3 i')],lead=calm?0:Math.max(260,toBeat());
  words.forEach((w,i)=>calm?w.classList.add('in'):later(lead+i*BEAT*500,()=>w.classList.add('in')));
  const done=calm?0:lead+words.length*BEAT*500;later(done,()=>c.classList.add('read'));
  if(plan.join)FIVE.forEach((_,i)=>later(calm?0:lead+i*BEAT*1000,()=>{five.children[i].classList.add('in');score.set('tvdcn'.slice(0,i+1),plan);kick(.35)}));
  if(plan.stop)later(calm?0:done+1100+toBarAfter(done+1100),()=>{c.querySelector('.sg-stop').classList.add('in');score.stop();hold(BEAT*4000,wide?5:4); /* the eye, wide open */ kick(1);env.buzz(40);later(BEAT*4000,()=>score.set('tvdcn',{far:1}))});
  if(plan.own)later(calm?0:done,()=>kick(.4));
  if(plan.radio)c.querySelectorAll('.sg-radio li').forEach((l,i)=>later(calm?0:done+i*620,()=>{l.classList.add('in');burst=1;score.tick()}));
  if(plan.ask)later(calm?0:900,()=>ask.classList.add('on'));
  const next=chapters[n+1]?.dataset;if(next?.clip){look(next.clip);if(!still&&next.id!=='sealedfile')later(500,()=>clip(next.clip))}if(next?.id==='five')dress();
  if(id==='five')dress();
 }
 const toBarAfter=ms=>{const b=((now()+ms/1000)/BEAT)%4;return (4-b)*BEAT*1000};
 const dress=()=>FIVE.forEach((c,i)=>{const d=five.children[i];d.style.backgroundImage=`url("${name(c,'webp')}")`;if(wide){d.style.left=`${28+i*14.6}%`;d.style.top=''}else{d.style.left='';d.style.top=`${7+i*10.6}%`;d.style.height='12.4%'}});
 const kick=k=>{flash=calm?0:Math.max(flash,k)};
 // the one tap that brings it all back
 function answer(){
  answered=true;ask.classList.remove('on');env.tap();env.buzz(30);kick(1);wipe={x:root.clientWidth*(wide?.68:.5),y:root.clientHeight*(wide?.46:.36),r:Math.hypot(root.clientWidth,root.clientHeight),t:performance.now(),bright:1};
  'tvdcn'.split('').forEach((_,i,a)=>later(i*BEAT*1000,()=>{score.set(a.slice(0,i+1).join(''),{bright:1});kick(.3)}));
 }
 const step=d=>{if(PLAN[chapters[at].dataset.id].ask&&d>0&&!answered){answer();return}env.click();go(at+d)};

 // ------------------------------------------------------------------ hands
 on($('#sgPrev'),'click',e=>{e.stopPropagation();step(-1)});on($('#sgNext'),'click',e=>{e.stopPropagation();step(1)});on($('#sgPlay'),'click',e=>{e.stopPropagation();env.play()});on($('#sgFiles'),'click',e=>{e.stopPropagation();env.click();go(home+1)});
 let down=null;
 on(root,'pointerdown',e=>{down=e.target.closest('button,.lore-secret,.sg-bar')?null:[e.clientX,e.clientY,performance.now()]});
 on(root,'pointerup',e=>{if(!down)return;const dx=e.clientX-down[0],dy=e.clientY-down[1];down=null;
  if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.4){step(dx<0?1:-1);return}
  if(Math.hypot(dx,dy)>14)return;
  if((at===home||at===chapters.length-1)&&e.clientX>root.clientWidth*.28)return;           // these pages are left by their own buttons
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
  const age=(performance.now()-turnAt)/1000;if(lastAt!==at){lastAt=at;turnAt=performance.now();dark=lastTick=0}
  // dust, or the very first stars, lit by each ring that passes them
  if(plan.call)call(x,cx,wide?cy:h*.30,m,h,age,f,hue);
  if(plan.map)chart(x,cx,wide?cy:h*.31,m,w,h,age,f,hue);
  for(const s of stars){let a=id==='radio'||plan.map?.5:.22;if(s.s>.45&&id!=='radio'&&!plan.map)continue;
   const y=calm?s.y:(s.y-t*.012*s.z+9)%1,X=s.x*w,Y=y*h,r=1.1*s.z;x.globalAlpha=a*s.z;x.fillStyle=s.s>.8?hue:'#fff';x.beginPath();x.arc(X,Y,r,0,7);x.fill()}
  if(id==='you')for(let i=0;i<3;i++){const k=((b/2+i/3)%1);ring(x,cx,cy,k*m*1.15,hue,(1-k)**1.6*.32,2.4)}
  // the ring that asks
  if(plan.ask&&!answered){const k=(b/2)%1,r=m*(.27+(1-k)*.55);ring(x,cx,cy,m*.27,'#fff',.55,2);ring(x,cx,cy,r,hue,.25+.75*k,3.4)}
  if(plan.lock){const y0=wide?cy:h*.30,r0=m*(wide?.17:.15);ring(x,cx,y0,r0,hue,.75,2);x.globalAlpha=.9;x.strokeStyle='#dfe8f7';x.lineWidth=2.6;x.lineJoin='round';const u=r0*.42;x.beginPath();x.rect(cx-u*.62,y0-u*.12,u*1.24,u*.92);x.moveTo(cx-u*.38,y0-u*.12);x.lineTo(cx-u*.38,y0-u*.42);x.arc(cx,y0-u*.42,u*.38,Math.PI,0);x.lineTo(cx+u*.38,y0-u*.12);x.stroke();
   if(!calm){const k=(t*.12)%1;ring(x,cx,y0,r0*(1+k*1.5),hue,(1-k)**2*.3,1.4)}}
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
  const amp=i=>{const p=PLAN[chapters[i].dataset.id];const n=p.ask?(answered||at>i?.7:.12):p.own?.55:p.call?.4:p.p.length/5;return Math.max(.035,i===at?Math.max(level,.035):n)};
  l.lineJoin='round';for(const pass of [0,1]){l.beginPath();for(let X=0;X<=W;X+=2){const u=X/W*N,i=Math.min(N-1,Math.floor(u)),v=u-i,a=amp(i)*(1-v)+amp(Math.min(N-1,i+1))*v,here=Math.exp(-(((u-at-.5)/.62)**2)),z=u*6.2-(calm?0:t*5);const y=H/2+Math.sin(z)*Math.sin(z*.37+1)*a*H*.33*(1+here*.35*f);X?l.lineTo(X,y):l.moveTo(X,y)}
   if(!pass){l.strokeStyle='rgba(255,255,255,.34)';l.lineWidth=1.6*q;l.stroke()}else{const g=l.createLinearGradient((at-.35)/N*W,0,(at+1.35)/N*W,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.3,hue);g.addColorStop(.7,hue);g.addColorStop(1,'rgba(0,0,0,0)');l.strokeStyle=g;l.lineWidth=3.4*q;l.stroke()}}
 }
 // Forty-one worlds and the routes between them. An hour passes in eight seconds; then one point, far out, that was never on the chart.
 const WORLDS=[],ROUTES=[];{const r=(i,n)=>{const q=Math.sin(i*91.7+n*47.3)*24634.63;return q-Math.floor(q)};
  for(let i=0,n=0;WORLDS.length<41&&n<4000;n++){const a=r(n,1)*6.2832,d=.16+Math.sqrt(r(n,2))*.84,q=[Math.cos(a)*d,Math.sin(a)*d*.86];if(WORLDS.every(o=>Math.hypot(o[0]-q[0],o[1]-q[1])>.185-n*2e-5)){WORLDS.push([...q,1.5+r(n,3)*2.6,0]);i++}}
  WORLDS.map((o,i)=>[i,Math.hypot(o[0]+.55,o[1]-.3)+r(i,5)*.5]).sort((a,b)=>b[1]-a[1]).forEach(([i],k)=>{WORLDS[i][3]=k});
  WORLDS.forEach((o,i)=>WORLDS.map((q,k)=>[k,Math.hypot(o[0]-q[0],o[1]-q[1])]).sort((a,b)=>a[1]-b[1]).slice(1,4).forEach(([k])=>{if(!ROUTES.some(([a,b])=>a===i&&b===k||a===k&&b===i))ROUTES.push([i,k])}))}
 let dark=0,lastTick=0;
 // The call: a point past the last gate, and the figures it repeats.
 const FIG=['41·07·19·88','BEARING 212','DEPTH 9.4','PAST GATE 41','NO VOICE','NO NAME','REPEATING','FORBIDDEN'];
 function call(x,cx,cy,m,h,age,f,hue){
  const T=calm?99:age,R=Math.min(m*(wide?h<480?.32:.40:.43),h<480?1e4:(cy-80)/1.02),r0=R*.17,k=(age/1.25)%1;x.lineCap='round';
  for(let i=1;i<=4;i++){x.globalAlpha=.20;x.strokeStyle='#8fb2a6';x.lineWidth=1;x.setLineDash([3,7]);x.beginPath();x.arc(cx,cy,R*i/4,0,7);x.stroke()}x.setLineDash([]);
  if(!calm)for(let i=0;i<2;i++){const q=(k+i/2)%1;ring(x,cx,cy,r0*.3+q*R*1.05,hue,(1-q)**1.4*.6,2)}
  // a slow sweep, and the one bearing it always stops on
  const A=-.34,sw=calm?A:A+Math.max(0,1-T/3.2)**2*9;x.globalAlpha=.85;x.strokeStyle=hue;x.lineWidth=1.8;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(sw)*R,cy+Math.sin(sw)*R);x.stroke();
  const on=calm?1:clamp((T-3)/.5);if(on>0){const X=cx+Math.cos(A)*R*1.0,Y=cy+Math.sin(A)*R*1.0;x.globalAlpha=on;x.fillStyle='#fff';x.beginPath();x.arc(X,Y,3.2,0,7);x.fill();ring(x,X,Y,9+4*f,hue,on*.9,1.8);if(!calm)ring(x,X,Y,9+k*30,hue,(1-k)*on*.8,1.5)}
  x.font=`700 ${Math.max(11,m*.032)}px ui-monospace,SFMono-Regular,Menlo,monospace`;x.textBaseline='middle';
  FIG.forEach((t,i)=>{const a=clamp((T-.5-i*.42)/.25);if(a<=0)return;const jam=!calm&&Math.sin(Math.floor(age*9)*12.9+i*78.2)>.95,right=i%4>1,low=i>3,X=cx+(right?1:-1)*R*1.1,Y=cy+(low?1:-1)*R*(1.02-(i%2?low?0:.11:low?.11:0)),s=t.slice(0,Math.ceil(t.length*clamp((T-.5-i*.42)/.5)));x.textAlign=right?'right':'left';x.globalAlpha=a*(jam?.25:.86);x.fillStyle=i===3||i===7?'#fff':hue;x.fillText(s,X+(jam?4:0),Y)});
  const n=Math.floor(T/1.25);if(!calm&&n>lastTick){lastTick=n;score.tick()}
 }
 function chart(x,cx,cy,m,w,h,age,f,hue){
  const R=Math.min(m*(wide?.40:.47),w*.47),T=calm?99:age,from=2.2,span=7.4,lost=i=>clamp((T-from-WORLDS[i][3]/41*span)/.5),P=i=>[cx+WORLDS[i][0]*R,cy+WORLDS[i][1]*R],up=calm?1:out(T/1.2);
  const n=Math.min(41,Math.max(0,Math.floor((T-from)/span*41)));if(!calm&&n>dark&&n%5===1)score.tick();dark=n;
  x.lineCap='round';for(const [a,b]of ROUTES){const g=up*(1-Math.max(lost(a),lost(b)));if(g<=.01)continue;const A=P(a),B=P(b);x.strokeStyle=hue;x.globalAlpha=g*.34;x.lineWidth=1.1;x.beginPath();x.moveTo(...A);x.lineTo(...B);x.stroke();
   const k=(age*.42+a*.37)%1;x.globalAlpha=g*.9;x.fillStyle='#fff';x.beginPath();x.arc(A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k,1.25,0,7);x.fill()}
  WORLDS.forEach((o,i)=>{const g=lost(i),[X,Y]=P(i);if(g<1){const r=o[2]*(1+.25*f*f),q=x.createRadialGradient(X,Y,0,X,Y,r*4.6);q.addColorStop(0,'#fff');q.addColorStop(.2,hue);q.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=up*(1-g);x.fillStyle=q;x.beginPath();x.arc(X,Y,r*4.6,0,7);x.fill()}
   if(g>0){if(g<1&&!calm)ring(x,X,Y,4+g*20,'#ff6a5a',(1-g)*.9,1.4);x.globalAlpha=.34*g;x.strokeStyle='#93a2bd';x.lineWidth=1.2;x.beginPath();x.arc(X,Y,2.6,0,7);x.stroke()}});
  const late=calm?1:clamp((T-from-span-1.4)/1.2);if(late>0){const X=cx+R*(wide?1.02:.93),Y=cy-R*(wide?1.0:1.12),k=(age/1.875)%1;x.globalAlpha=late;x.fillStyle='#fff';x.beginPath();x.arc(X,Y,2.4,0,7);x.fill();if(!calm)ring(x,X,Y,3+k*26,'#c58bff',(1-k)*late,1.6)}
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
  stop(){parts='';if(!build())return;for(const k in VOICE)glide(VOICE[k].gain,.0001,.012);const t=G.c.currentTime,o=G.c.createOscillator(),g=G.c.createGain();o.type='sine';o.frequency.setValueAtTime(74,t);o.frequency.exponentialRampToValueAtTime(26,t+1.4);env1(g,t,.004,.9,1.6);o.connect(g);g.connect(G.main);o.start(t);o.stop(t+1.8)},
  tick(){if(!build()||G.c.state!=='running')return;const g=G.c.createGain(),s=G.c.createBufferSource(),b=G.c.createBiquadFilter();s.buffer=G.hiss;b.type='highpass';b.frequency.value=2600;env1(g,G.c.currentTime,.004,.10,.16);s.connect(b);b.connect(g);g.connect(G.main);s.start();s.stop(G.c.currentTime+.2)},
  fullness:()=>parts==='h'?.12:parts.length/5,get parts(){return parts},hush(m){muted=m;if(G)glide(G.main.gain,m?.0001:Math.max(.0001,env.level),.08)},
  end(){clearInterval(timer);if(!G)return;const g=G;G=null;g.main.gain.cancelScheduledValues(g.c.currentTime);g.main.gain.setTargetAtTime(.0001,g.c.currentTime,.12);setTimeout(()=>{try{g.wind.stop();g.main.disconnect()}catch{}},900)}};
}

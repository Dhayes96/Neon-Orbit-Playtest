import * as T from './vendor/three.module.min.js';
import {createSaucer} from './saucer.mjs';
import {duration,limits,sectors,newFlight,update} from './flight.mjs';
import {createWorlds,trainingFlight} from './worlds.mjs';
import {combatArt} from './rival-art.mjs';
import {combatSector,combat,touchDelta,stepFight,aimTarget} from './dogfight.mjs';
import {powers,coreStatus,triggerCore,stepCore,coreArt,coreCue,coreFlightCue} from './core-powers.mjs';
import {playLaserCue} from './laser-audio.mjs';
import {cinematicSound,dodgeSound} from './cinema-audio.mjs';
// Keep typed WebGL attributes and renderer in the same JavaScript realm.
// Input, lifecycle and frame admission still belong to the linked document.
if(document.documentElement.hasAttribute('data-linked')){
 const report=(type,data={})=>{ if(parent!==window) parent.postMessage({channel:'rv-hyperdrive-v2',type,...data},location.origin) };
 const rig=window.frameElement?.rvTraining;
 if(rig)rig.connect(window,report);else connect(window,report);
}
export function connect(window,report){
const {document,performance}=window;
const addEventListener=window.addEventListener.bind(window);
const requestAnimationFrame=window.requestAnimationFrame.bind(window);
const $=id=>document.getElementById(id), screen=$('screen');

// A linked approach can lend us its live WebGL world. The frame keeps the
// original input, camera, combat state, feedback, powers and flight clock.
const training=window.frameElement?.rvTraining;
let renderer;
try{renderer=training?.renderer||new T.WebGLRenderer({antialias:false,alpha:true,powerPreference:'high-performance'});init()}
catch(e){console.error('Hyperdrive startup',e);report('unavailable')}
function init(){
 if(training){
  document.documentElement.dataset.training='';
  screen.querySelector('.mini').textContent=training.course?.title||'Cubex • Academy';
 }else{
 renderer.setClearColor(0x04070c,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.34;
 renderer.domElement.setAttribute('aria-hidden','true');screen.prepend(renderer.domElement);
 }
 const rnd=(i)=>{const f=Math.sin(i*127.1+13.9)*43758.5453;return f-Math.floor(f)};
 function halo(stops){
  const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);stops.forEach(([x,v])=>g.addColorStop(x,v));ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c)
 }
 function originalScene(){
 const scene=new T.Scene();scene.fog=new T.FogExp2(0x171327,.011);
 const cam=new T.PerspectiveCamera(55,1,.35,260);
 const group=new T.Group();scene.add(group);
 const light=(hex,p,x,y,z)=>{const l=new T.DirectionalLight(hex,p);l.position.set(x,y,z);scene.add(l);return l};
 const ambient=new T.HemisphereLight(0xc3d7ef,0x57414e,1.36);scene.add(ambient);
 const keyLights=[light(0xffca96,2.88,-5,8,-9),light(0x82bbff,1.58,6,2,4)];light(0xe57f64,.28,-3,-5,8);
 const starG=new T.BufferGeometry(),sp=[],sc=[];
 for(let i=0;i<1500;i++){const x=(rnd(i*5)-.5)*258,y=(rnd(i*5+1)-.47)*155,z=-13-rnd(i*5+2)*228;sp.push(x,y,z);const k=rnd(i*5+3)*.68+.25;sc.push(k*.85,k*.91,k)}
 starG.setAttribute('position',new T.Float32BufferAttribute(sp,3));starG.setAttribute('color',new T.Float32BufferAttribute(sc,3));
 const stars=new T.Points(starG,new T.PointsMaterial({size:.17,vertexColors:true,transparent:true,opacity:.9,depthWrite:false,fog:false}));scene.add(stars);
 const haze=halo([[0,'rgba(238,114,81,.33)'],[.31,'rgba(167,89,112,.19)'],[.68,'rgba(85,75,149,.10)'],[1,'rgba(0,0,0,0)']]);
 const blue=halo([[0,'rgba(114,179,255,.27)'],[.42,'rgba(95,88,180,.16)'],[1,'rgba(0,0,0,0)']]);
 const clouds=[];
 for(let i=0;i<16;i++){const m=new T.SpriteMaterial({map:i%3===1?blue:haze,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.17+rnd(i+20)*.52,fog:false});
 const k=new T.Sprite(m),u=rnd(i*7+90);k.position.set(-62+124*u,13+(u-.5)*34+(rnd(i+17)-.5)*27,-135-i*.13);k.scale.set(42+54*rnd(i+7),18+51*rnd(i+10),1);scene.add(k);clouds.push(k)}
 const planet=new T.Mesh(new T.SphereGeometry(16.3,48,28),new T.MeshStandardMaterial({color:0x4e4c61,roughness:1,fog:false}));planet.position.set(-32,23,-108);scene.add(planet);
 const globe=new T.Mesh(new T.SphereGeometry(16.62,38,24),new T.ShaderMaterial({uniforms:{},vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),4.);gl_FragColor=vec4(.47,.55,1.,f*.27);}',transparent:true,depthWrite:false,blending:T.AdditiveBlending}));globe.position.copy(planet.position);scene.add(globe);
 const rockGeo=[];
 const color=new T.Color(),p=new T.Vector3(),n=new T.Vector3();
 function meshRock(seed){
  const g=new T.IcosahedronGeometry(1,9),a=g.getAttribute('position'),col=[];
  const pits=Array.from({length:11},(_,i)=>{const u=.99-1.98*rnd(111*i+seed),t=6.283*rnd(i*47+seed*6);return {x:Math.sqrt(1-u*u)*Math.cos(t),y:u,z:Math.sqrt(1-u*u)*Math.sin(t),w:.13+rnd(seed+i*32)*.25,d:.09+rnd(90*i+seed)*.17}});
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).normalize();const {x,y,z}=p;
   const base=.124*Math.sin(x*3.4+z*4.9+seed)*Math.cos(y*4.1-z*6)+.075*Math.sin(z*8.7+x*9.6+seed)*Math.cos(x*6+y*8.7)+.037*Math.sin(x*26+y*12+z*18+seed)*Math.cos(y*27-z*19)+.018*Math.cos(x*55+z*43+y*44);
   let dent=0,rim=0;
   pits.forEach(c=>{const u=Math.sqrt(Math.max(0,2-2*(c.x*x+c.y*y+c.z*z)))/c.w;dent+=c.d*Math.exp(-Math.pow(u*1.18,4));rim+=c.d*.22*Math.exp(-Math.pow((u-1.04)*6,2))});
   const h=1+base-dent+rim,grain=.17*Math.sin(x*53+y*31-z*29)*Math.sin(z*44-x*38)+base*.48-dent*.6+rim*1.8;
   a.setXYZ(i,x*h*(1.16+.14*Math.sin(seed)),y*h*(.84+.17*Math.sin(seed*5)),z*h*(.96+.14*Math.cos(seed*2)));
   color.setRGB(.222+grain*.52,.172+grain*.43,.154+grain*.37).multiplyScalar(.85+.22*Math.sin(seed));col.push(color.r,color.g,color.b);
  }
  // Average normals at shared positions to keep crater slopes and avoid a wire-like triangle grid.
  g.computeVertexNormals();const at=g.attributes.normal, map=new Map(), keys=[];
  for(let i=0;i<a.count;i++){const k=[a.getX(i),a.getY(i),a.getZ(i)].map(v=>Math.round(v*1e5)).join('/');keys[i]=k;n.fromBufferAttribute(at,i);if(map.has(k))map.get(k).add(n);else map.set(k,n.clone())}
  for(let i=0;i<a.count;i++){n.copy(map.get(keys[i])).normalize();at.setXYZ(i,n.x,n.y,n.z)}
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeBoundingSphere();return g
 }
 for(let i=0;i<4;i++)rockGeo.push(meshRock(10+i*7));
 const rockM=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,metalness:.08});
 function rock(k,x,r,parent=group){
  const m=new T.Mesh(rockGeo[k%4],rockM);m.position.x=x;m.scale.setScalar(r);parent.add(m);return m
 }
 group.visible=false;
 const {ship,animate}=createSaucer();scene.add(ship);
 const world=createWorlds(scene,rock,sectors.map(z=>z.route),halo,stars,clouds,planet,globe,keyLights,ambient);
  return {scene,cam,ship,animate,world,stars};
 }
 const {scene,cam,ship,animate,world,stars}=training?{
   ...training,world:trainingFlight(training.effects,sectors[2].route,training.advance,training.realm,training.terra)
 }:originalScene();
 const effects=training?.effects||scene;
 const renderCombat=combatArt(effects,halo,training?.realm,training?.terra),drawCore=coreArt(effects,cam,ship,training?.gear);
 const dustN=72,dustG=new T.BufferGeometry(),coords=new Float32Array(dustN*6),dustData=[];
 for(let i=0;i<dustN;i++)dustData.push([(i%2?1:-1)*(3.7+25*rnd(i+180)),(rnd(i*7+4)-.52)*24,rnd(i+315)*125]);
 dustG.setAttribute('position',new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage));
 const dust=new T.LineSegments(dustG,new T.LineBasicMaterial({color:0xb9e9ff,transparent:true,opacity:.22,depthWrite:false}));dust.frustumCulled=false;effects.add(dust);
 training?.rehearse?.();
 let audio=null,lastNote=-9,lastKills=0,lastStrike=-9,lastContact=-9,hitCount=0;
 let bridgePaused=false, bridgeSfx=true, compactQuality=false, combatAuto=false, entry=1, easyMotion=false, rendered=false;
 const cue=k=>{if(bridgeSfx)playLaserCue(audio,k)};
 const cinematicText=$('cinematicText');
 let stopCinema=null,lastDodge=null;
 const alerted=new WeakSet();
  let sector=0,s=newFlight(),fight=combat(0,sectors[0].route,{enemyCap:6}),state='ready',ax=0,ay=0,time=0,prev=performance.now(),pointer=null,px=0,py=0,lastHud=-9,camX=0,camY=0,landscape=false;
 let pixelRatio=1,slow=0,frameMean=.016; const compact=matchMedia('(pointer: coarse)').matches;const keys=new Set(),project=new T.Vector3();
 const clamp=(n,m)=>Math.max(-m,Math.min(m,n));
 function resize(){const w=screen.clientWidth,h=screen.clientHeight;cam.aspect=w/Math.max(1,h);landscape=cam.aspect>1.07;cam.fov=landscape?53:61;cam.updateProjectionMatrix();pixelRatio=Math.min(devicePixelRatio||1,compactQuality?.88:w*h>600000?1.13:1.36);if(training)training.resize(w,h,compactQuality);else {renderer.setPixelRatio(pixelRatio);renderer.setSize(w,h,false);}slow=0}
 addEventListener('resize',resize);resize();
 function select(i){
  stopCinema?.();stopCinema=null;lastDodge=null;
  sector=i;state='ready';s=newFlight();fight=combat(i,sectors[i].route,{enemyCap:compact?5:6,realm:training?.realm});ax=ay=camX=camY=0;pointer=null;keys.clear();time=0;
  world.select(i);screen.style.setProperty('--accent',training?.course?.accent||sectors[i].color);
  $('controls').classList.add('hidden');$('warning').classList.add('hidden');cinematicText.classList.add('hidden');hud();
 }
 function nudge(x,y){ax=clamp(ax+x,limits.x);ay=clamp(ay+y,limits.y);}
 for(const [id,d] of [['left',-1],['right',1]])$(id).addEventListener('click',()=>nudge(d*1.7,0));

 $('exit').addEventListener('click',()=>report('pause'));
 const tri=$('tri');
 let equipped='none';
 const getPower=()=>powers.find(p=>p.id===equipped)??powers[0];

 function activateTri(){
  if(state!=='playing'||parked||entry<.56||returnAt>=0||equipped==='none'||!triggerCore(fight,s,equipped))return;
  stopCinema?.();stopCinema=bridgeSfx?cinematicSound(audio,equipped):null;
  if(!stopCinema&&bridgeSfx)coreCue(audio,equipped);triUI();

 }
 function triUI(){
  const visible=state==='playing'&&combatSector(sector)&&equipped!=='none';
  tri.classList.toggle('hidden',!visible);
  if(!visible)return;
  const gauge=coreStatus(fight,s),ready=gauge.ready,p=getPower();
  const title=gauge.active?p.short+' · '+Math.ceil(gauge.remaining)+'s':ready?p.short+' ready':gauge.charges?'Core standby':'Core charging · '+Math.max(1,Math.ceil(gauge.next))+'s';
  tri.classList.toggle('active',!!gauge.active);
  if(tri.textContent!==title)tri.textContent=title;
  tri.disabled=!ready||!!gauge.active;
 }
 tri.addEventListener('click',activateTri);
 const mapped=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','a','d','w','s',' ','c','C'];
 addEventListener('keydown',e=>{if(state==='playing'&&(e.key==='Escape'||e.key.toLowerCase()==='p')){e.preventDefault();report('pause');return}
 if(state!=='playing'||bridgePaused||!mapped.includes(e.key))return;e.preventDefault();if(e.key.toLowerCase()==='c'){if(!e.repeat)activateTri();return}keys.add(e.key);});
 addEventListener('keyup',e=>keys.delete(e.key));addEventListener('blur',()=>{keys.clear();pointer=null});
 screen.addEventListener('pointerdown',e=>{if(state!=='playing'||e.target.closest('button,section')||pointer!==null)return;pointer=e.pointerId;px=e.clientX;py=e.clientY;screen.setPointerCapture(pointer)});
 screen.addEventListener('pointermove',e=>{if(state!=='playing'||pointer!==e.pointerId)return;
  const dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY;
  const ppu=screen.clientHeight/(2*(cam.position.z-2.7)*Math.tan(cam.fov*Math.PI/360));nudge(...touchDelta(dx,dy,Math.max(15,ppu)));
 });
 function end(e){if(e.pointerId===pointer)pointer=null}
 ['pointerup','pointercancel','lostpointercapture'].forEach(e=>screen.addEventListener(e,end));
 document.addEventListener('visibilitychange',()=>{prev=performance.now();pointer=null;keys.clear()});
 window.setFlightAuto=(on)=>{combatAuto=!!on;$('flightTip').textContent=combatAuto?'Drag to steer · Auto-fire':'Hold + drag to fire';};
 window.setFlightPaused=(next)=>{if(bridgePaused!==next){bridgePaused=next;pointer=null;keys.clear();prev=performance.now();if(next){stopCinema?.();stopCinema=null;}}};
 // The flight scene must have drawn once before the port opens. Sim and input
 // remain parked during a cold load, even if shader compilation took seconds.
 let parked=false,returnAt=-1,aperture=.345,noseWidth=30;
 const shiftPoint=new T.Vector3(),baseRotation=new T.Euler();
 const easeShot=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));
 window.receivePilot=()=>{
   if(state!=='playing'||!parked)return;
   parked=false;entry=training?.active?.() ? .56 : 0;prev=performance.now();
   screen.classList.remove('port-closed');
 };
 function showRoute(){
   if(training||easyMotion||state!=='playing')return false;
   const outbound=returnAt>=0;
   if(!outbound&&entry>=.56)return false;
   const k=outbound?easeShot(returnAt/.51):1-easeShot((entry-.055)/.505);
   const sweep=Math.sin(k*Math.PI),side=outbound?1:-1;
   // Interpret the 2D gate as a point on a plane in front of this exact
   // camera. This also works after a phone rotates during the shot.
   const half=Math.tan(cam.fov*Math.PI/360),depth=landscape?10:14;
   shiftPoint.set(0,(1-2*aperture)*depth*half,-depth).applyQuaternion(cam.quaternion).add(cam.position);
   const small=noseWidth*depth*half/(1.59*Math.max(1,screen.clientHeight));
   baseRotation.copy(ship.rotation);
   ship.position.lerp(shiftPoint,k);
   ship.position.x+=side*sweep*Math.min(.91,cam.aspect*1.45);
   ship.position.z+=sweep*1.18;
   ship.rotation.z+=side*.55*sweep;ship.rotation.x+=.36*sweep;
   ship.rotation.y+=side*.27*sweep;
   ship.scale.setScalar(1+(small-1)*k);
   return true;
 }
 window.enterRhythmFlight=(opt)=>{
  if(state==='playing')return false;
  audio=opt.audio;bridgeSfx=opt.sfx;compactQuality=opt.lite;combatAuto=opt.auto;easyMotion=opt.reduced;rendered=false;entry=0;
  parked=!!(training||opt.gateY);returnAt=-1;aperture=opt.gateY||.345;noseWidth=opt.noseWidth||30;
  screen.classList.toggle('port-closed',parked&&!easyMotion);
  select(Math.min(sectors.length-1,Math.max(0,opt.sector|0)));resize();
  equipped=opt.power;
  s=newFlight();fight=combat(sector,sectors[sector].route,{enemyCap:compactQuality?4:compact?5:6,realm:training?.realm});ax=ay=camX=camY=0;
  lastHud=lastNote=lastStrike=lastContact=-9;lastKills=hitCount=0;state='playing';
  $('controls').classList.remove('hidden');
  $('flightTip').innerHTML=combatAuto?'Drag to steer · Auto-fire':'Hold + drag to fire<span class="keyCue"><br>Keyboard: arrows + Space</span>';
  bridgePaused=false;time=0;prev=performance.now();hud();
  return true;
 };
 function finish(){
  state='done';stopCinema?.();stopCinema=null;
  report('finish',{hull:s.hull,kills:fight.kills,rocks:fight.rockKills||0,outcome:s.coreOutcome||null});
 }
 function hud(){
  triUI();
  $('clock').textContent=Math.max(0,duration-s.t).toFixed(1)+'s';$('hull').textContent='HULL '+s.hull+'%'+' · '+fight.kills+' DOWN'+(fight.rocks?.length?' · '+fight.rockKills+' BROKEN':'');$('bar').style.width=(s.t/duration*100)+'%';$('bar').style.background=training?.course?.accent||sectors[sector].color;
  const near=sectors[sector].route.find(([at,x,y,r],i)=>!fight.destroyed?.has(i)&&at-s.t>.1&&at-s.t<.78&&Math.abs(x-s.x)<r+.42&&Math.abs(y-s.y)<r+.28);
  const e=combatSector(sector)&&fight.enemies.some(o=>o.z<0);
  $('warning').textContent=fight.ace?.hp>0&&fight.enemies.includes(fight.ace)?'Ace on scope':e?'Rival on scope':sectors[sector].hazard;$('warning').classList.toggle('hidden',(!near&&!e)||state!=='playing');$('hurt').classList.toggle('on',s.t-s.hitAt<.15);
 }
 const lost=e=>{e.preventDefault();state='done';stopCinema?.();report('unavailable')};
 renderer.domElement.addEventListener('webglcontextlost',lost);
 if(training)window.releaseTraining=()=>{
  renderer.domElement.removeEventListener('webglcontextlost',lost);
  state='done';stopCinema?.();stopCinema=null;
 };
 select(0);report('ready');
 function tick(now){
  requestAnimationFrame(tick);
  const dt=Math.min(.22,Math.max(0,(now-prev)/1000));prev=now;if(document.hidden||bridgePaused||state==='done'||(parked&&rendered))return;
  // The shared world is visible before this frame loads. Do not paint
  // a second idle camera over its approach or start the sim during preload.
  if(training&&(state==='ready'||parked)){
    if(parked&&!rendered){rendered=true;report('rendered')}
    return;
  }
  time+=dt;
  frameMean+=.035*(dt-frameMean);slow=state==='playing'&&frameMean>.039?slow+dt:Math.max(0,slow-dt);
  if(slow>1.7){slow=0;if(!training&&pixelRatio>.82){pixelRatio=Math.max(.8,pixelRatio*.85);renderer.setPixelRatio(pixelRatio)}if(fight.enemyCap>4)fight.enemyCap=4;}
  if(state==='playing'&&!parked)entry+=dt;
  if(returnAt>=0){
    returnAt+=dt;
    if(returnAt>=.535){finish();return;}
  }else if(state==='playing'&&entry>.56){
   if(keys.size)nudge(9*dt*(+['ArrowRight','d'].some(x=>keys.has(x)) - +['ArrowLeft','a'].some(x=>keys.has(x))),7*dt*(+['ArrowUp','w'].some(x=>keys.has(x)) - +['ArrowDown','s'].some(x=>keys.has(x))));
   const steps=Math.max(1,Math.ceil(dt/.012)),real=dt/steps;
   for(let i=0;i<steps&&!s.done;i++){
    const cinematic=coreFlightCue(fight,s,easyMotion),own=real*cinematic.rate,game=own*cinematic.timeScale;
    if(!cinematic.freeze){
     update(s,game,ax,ay,sector,fight.destroyed,fight.protect);
     if(cinematic.finisher&&s.hull>0&&s.t>=duration)s.done=false;
     if(combatSector(sector))stepFight(fight,s,game,combatAuto||pointer!==null||keys.has(' '));
    }
    if(combatSector(sector))stepCore(fight,s,cinematic.freeze?0:game,own);
   }
   const cinema=coreFlightCue(fight,s);
   const visual=fight.core?.id;
   if(bridgeSfx&&cinema.dodge&&fight.core.dash!==lastDodge){lastDodge=fight.core.dash;dodgeSound(audio,lastDodge,easyMotion)}
   const message=visual==='eventHorizon'?(cinema.warp<.35?'TIME FRACTURE':'EVENT HORIZON'):visual==='starWarrior'&&cinema.freeze?'MOTHERSHIP EXTRACTION':cinema.dodge?(cinema.dodge.n?'DODGE ×'+(cinema.dodge.n+1):'PHANTOM STEP'):'';
   if(cinematicText.textContent!==message)cinematicText.textContent=message;
   cinematicText.classList.toggle('hidden',!message);cinematicText.classList.toggle('step',visual==='phantomStep');cinematicText.classList.toggle('again',!!cinema.dodge?.n);if(cinema.dodge)cinematicText.classList.toggle('left',cinema.dodge.side>0);$('warning').classList.toggle('aside',!!message);

   if(fight.at!==lastNote){cue(0);lastNote=fight.at}
   const score=fight.kills+(fight.rockKills||0),contacts=fight.hits||0;
   if(score!==lastKills){if(!cinema.freeze)cue(1);lastKills=score;lastContact=s.t}
   else if(contacts!==hitCount&&s.t-lastContact>.11){cue(3);lastContact=s.t}
   hitCount=contacts;
   if(!cinema.freeze)for(const enemy of fight.enemies){if((enemy.charge>.37||enemy.marked)&&!alerted.has(enemy)){alerted.add(enemy);cue(4)}}
   if(s.hitAt!==lastStrike){if(s.hitAt>=0)cue(2);lastStrike=s.hitAt}
   if(s.t-lastHud>.073||s.done){hud();lastHud=s.t}
   if(s.done){
    // The black hole and fleet already have their own extraction shots.
    if(training||s.coreOutcome||easyMotion){finish();return;}
    returnAt=0;pointer=null;keys.clear();screen.classList.add('port-closed');
    report('departing');
   }
  }
  const cinematics=coreFlightCue(fight,s);
  const t=state==='ready'?Math.min(.83,time*.18):s.t,y=landscape?4.5:5.1;
  const ease=k=>1-Math.exp(-dt*k);
  camX+=(s.x*.53-camX)*ease(6.3);camY+=(s.y*.41-camY)*ease(6.3);cam.position.set(camX,y+camY,landscape?11.2:15.5);cam.lookAt(camX*.90,.68+camY*.82,-10);
  if(!training&&state==='playing'&&entry<.88&&!easyMotion){
    const wash=(1-entry/.88)**2;
    cam.position.z+=3.9*wash;cam.position.y+=.48*wash;
    cam.lookAt(camX*.90,.68+camY*.82-.8*wash,-10);
    cam.rotateZ(.065*wash);
  }
  if(returnAt>=0){
    const turn=easeShot(returnAt/.5);
    cam.position.z-=turn*1.24;cam.position.y+=turn*.57;cam.rotateZ(-turn*.078);
  }
  ship.position.set(s.x,.65+s.y+Math.sin(time*1.9)*.041,2.7+Math.max(0,1-(s.t-fight.at)*25)*.11);
  ship.rotation.z+=(clamp(-s.v*.042,.53)-ship.rotation.z)*ease(13);
  ship.rotation.y+=(-s.v*.029-ship.rotation.y)*ease(11);
  ship.rotation.x+=(clamp(s.vy*.040,.36)+.03-ship.rotation.x)*ease(11);
  animate(easyMotion,state==='playing'?1:0,s.v,s.vy);
  world.animate(sector,t,camX,fight.destroyed,fight.core?.id==='eventHorizon'?cinematics.warp:0,fight.rocks,fight.core?.well);
  if(stars){stars.position.x=-camX*.11;stars.position.z=(t%20)*.33;}
  dust.visible=state==='playing'&&sector!==0&&!cinematics.freeze&&!(training&&easyMotion);
  if(dust.visible){dust.material.color.setHex([0xa6dafa,0xf7c591,0xff8759,0xb5a5ff][sector]);for(let i=0;i<dustN;i++){
   const [x,y,z]=dustData[i],zz=-((z-t*55+1800)%125)+8,k=i*6;
   coords[k]=x;coords[k+1]=y;coords[k+2]=zz;coords[k+3]=x;coords[k+4]=y;coords[k+5]=zz+(1+rnd(i+9)*3)*(1+Math.abs(s.v)*.021);
  }dustG.attributes.position.needsUpdate=true;}
  renderCombat(fight,s,state==='playing'&&combatSector(sector));drawCore(fight,s,state==='playing'&&returnAt<0,easyMotion);
  const ret=$('reticle'),active=combatSector(sector)&&state==='playing'&&!cinematics.freeze&&!cinematics.dodge;
  ret.style.display=active&&entry>.5?'block':'none';
  const portShot=showRoute();
  const plain=training?.draw?fx=>training.draw((state==='playing'&&!easyMotion?Math.min(1,Math.max(0,entry-.5)*1.4):0)*(fx?.rush??1),fx):()=>renderer.render(scene,cam);
  if(drawCore.render)drawCore.render(renderer,scene,cam,plain);else plain();
  if(portShot){ship.rotation.copy(baseRotation);ship.scale.setScalar(1);}
  if(state==='playing'&&!rendered){rendered=true;report('rendered')}
  if(state==='ready')bridgePaused=true;
  if(active){
   const aim=aimTarget(fight,s),depth=aim?.z??-12,lock=!!aim?.lock;
   project.set(s.x,.65+s.y,2.7+depth).project(cam);
   ret.style.left=(50+50*project.x)+'%';ret.style.top=(50-50*project.y)+'%';ret.classList.toggle('lined',lock);
  }
 }
 requestAnimationFrame(tick)
}
}

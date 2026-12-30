/* RIFT BREAK • Eclipse Sovereign side world. Session shuffle only. */
(() => {
'use strict';
if(!document.documentElement.hasAttribute('data-linked'))return;
const $=id=>document.getElementById(id), body=document.body, ds=body.dataset;
const qs=new URLSearchParams(location.search), embedded=window.parent!==window;
const wantsYard=true;
const A=window.RiftArt, canvas=$('stage'), g=canvas.getContext('2d',{alpha:wantsYard}), portrait=$('portrait');
let yard=null,frameStep=1/60,padUI=70,menuTime=-1;
ds.renderer=wantsYard?'loading':'2d';
const reduced=qs.get('reduced')==='1'||matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const {sin,cos,atan2,hypot,abs,min,max,PI,floor,round,random,exp}=Math,T=2*PI;
const sat=x=>max(0,min(1,x)),clip=(x,a,b)=>max(a,min(b,x)),smooth=x=>sat(x)**2*(3-2*sat(x));
const hash=n=>abs(Math.sin(n*929.871+34.756)*2319.947)%1,dist=(a,b)=>hypot(a.x-b.x,a.y-b.y),dir=(a,b)=>atan2(b.y-a.y,b.x-a.x);
const K='#080819',white='#fffcee',acid='#c9ff4f',aqua='#70fbff',pink='#ff3682',gold='#ffd14f',hot='#ff5859',lilac='#c195ff';
const colors=[lilac,'#ff924b',acid],powers=['Phantom Step','Basalt Spikes','Star Fleet'],weapons=['Ray gun','Scatter ray','Laser sword'];
const weaponHelp=['Rapid, precise shots at the nearest threat.','Five rays fan out. Get close for a bigger hit.','Sweep through crowds and swat away bolts.'];
const powerHelp=['Dodge shots and chain phantom strikes.','Strike up to three enemies with obsidian spikes.','Call in a trio of orbiting attack saucers.'];
// Shape, wave lineups and environmental threats are local to each destination.
const maps=[
 {name:'Graveyard Nine',color:'#ffc65c',geometry:[[.24,.29,24],[.73,.7,29],[.81,.31,18],[.18,.72,16]],roster:[0,0,1,2,0,3,1,0,2],hint:'Sidestep the salvage tether.'},
 {name:'Golden Gate Blackout',color:'#ff9679',geometry:[[.23,.34,21],[.77,.34,21],[.23,.69,21],[.77,.69,21]],roster:[1,0,1,2,1,3,0,1,2],hint:'Watch for traffic across the deck.'},
 {name:'Glass Trench',color:'#5de6ff',geometry:[[.48,.23,22],[.24,.51,17],[.78,.53,17],[.56,.79,24]],roster:[2,0,2,1,0,2,3,0],hint:'Stay clear of erupting vents.'},
 {name:'Cinder Relay',color:'#ff7750',geometry:[[.48,.23,26],[.28,.67,24],[.74,.66,24]],roster:[3,0,2,1,3,0,2,1],hint:'Slip between reactor sweeps.'}
];
const post=(type,reason)=>{if(embedded)parent.postMessage({type,reason},location.origin)};
const ink=new Image();ink.src='./art/portal.png';
let musicEnabled=qs.get('music')!=='0',fxEnabled=qs.get('sfx')!=='0';
const vol=Number(qs.get('volume')),level=qs.has('volume')&&Number.isFinite(vol)?sat(vol/100):.74;
let mute=!fxEnabled&&!(musicEnabled&&level>0);
const music=new Audio('../assets/void-metal-flight.mp3');music.loop=true;music.preload='none';music.volume=.43*level;
// Borrow the already unlocked page context on each trip, but never the host's
// music sequencer or gain nodes. Direct launches own and retire their context.
let ac=null,bus=null,borrowed=false,listening=false,entry=false;
let resumeAttempts=0,playAttempt=0,track='paused';
const voices=new Set();
const audible=()=>listening&&!mute&&!document.hidden;
const wantMusic=()=>audible()&&musicEnabled&&level>0;
const wantFX=()=>audible()&&fxEnabled;
function readAudio(){
 const fx=!fxEnabled||mute?'muted':!audible()?'paused':ac?.state==='running'&&bus?'running':'waiting';
 ds.sfx=fx;ds.music=!musicEnabled||!level||mute?'muted':!audible()?'paused':track;
 ds.audio=mute?'muted':!audible()?'paused':fx==='waiting'||ds.music==='waiting'?'waiting':
   fx==='running'||ds.music==='running'?'running':ds.music;
}
function clearVoices(){
 for(const o of voices){try{o.onended=null;o.stop();o.disconnect()}catch{}}
 voices.clear();
}
function releaseSynth(){
 const old=ac,owned=old&&!borrowed;
 clearVoices();
 try{old?.removeEventListener('statechange',synthState);bus?.disconnect()}catch{}
 ac=bus=null;borrowed=false;resumeAttempts=0;
 if(owned&&old.state!=='closed')try{old.close()?.catch(()=>{})}catch{}
}
function attachSynth(){
 if(ac&&ac.state!=='closed'&&bus)return;
 releaseSynth();
 if(embedded)try{ac=window.frameElement?.rvAudioContext?.()||null;borrowed=!!ac}catch{}
 try{
  if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();
  bus=ac.createGain();bus.gain.value=0;bus.connect(ac.destination);
  ac.addEventListener?.('statechange',synthState);
 }catch{releaseSynth()}
}
function synthState(){
 if(!ac)return;
 if(ac.state==='running'){
  resumeAttempts=0;
  if(entry&&wantFX()&&state==='portal'&&transition<.4)arrivalSound();
 }else{
  clearVoices();
  if(ac.state==='closed')releaseSynth();
  if(wantFX())wakeSynth(false);
 }
 readAudio();
}
function wakeSynth(gesture){
 attachSynth();if(!ac)return;
 // Music volume is NOT the effects master. Preserve the default .68 mix
 // even when the player turns down just the backing track.
 bus.gain.value=wantFX()?.136:0;
 if(ac.state==='running')return;
 // A blocked resume() can stay pending indefinitely. Allow one additional
 // trusted gesture, not one promise (or one muted shot) per animation frame.
 const bit=gesture?2:1;
 if(resumeAttempts&bit)return;
 resumeAttempts|=bit;
 const current=ac;
 const done=()=>{
   if(ac!==current)return;
   resumeAttempts&=~bit;
   if(ac.state==='running')synthState();else readAudio();
 };
 try{Promise.resolve(ac.resume()).then(done,done)}catch{done()}
}
function playTrack(){
 if(!wantMusic()||track==='starting'||(track==='running'&&!music.paused))return;
 const id=++playAttempt;track='starting';
 const done=status=>{if(playAttempt===id&&wantMusic()){track=status;readAudio()}};
 const denied=err=>done(err?.name==='NotSupportedError'?'unavailable':'waiting');
 try{Promise.resolve(music.play()).then(()=>done('running'),denied)}catch(err){denied(err)}
}
function sound(on){
 listening=on;
 if(!wantFX()){
  entry=false;clearVoices();
  if(bus)bus.gain.value=0;
 }else wakeSynth(false);
 music.muted=!wantMusic();
 if(wantMusic())playTrack();
 else{++playAttempt;track='paused';music.pause()}
 readAudio();
}
function shutAudio(){
 sound(false);releaseSynth();
}
function recoverAudio(e){
 if(!audible()||e.repeat||e.isTrusted===false)return;
 if(e.type==='pointerdown'&&e.pointerType!=='mouse')return; // touchend unlocks iOS
 if(wantFX()&&ac?.state!=='running')wakeSynth(true);
 if(wantMusic()&&(music.paused||track==='waiting')&&track!=='unavailable')playTrack();
 readAudio();
}
for(const name of ['keydown','pointerdown','touchend','click']){
 window.addEventListener(name,recoverAudio,{capture:true,passive:true});
}
window.addEventListener('pagehide',shutAudio);
if(embedded)try{if(window.frameElement?.rvAudioContext)window.frameElement.rvReleaseAudio=shutAudio}catch{}
function syncAudio(){
 readAudio();
 document.querySelectorAll('.sound').forEach(b=>{
  b.setAttribute('aria-label',mute?'Enable sound':'Mute');b.querySelector('use').setAttribute('href',mute?'#quiet':'#sound');
 });
}
function tone(f,to,d=.1,type='sine',v=.35,delay=0){
 if(!wantFX()||!bus||ac?.state!=='running'||voices.size>=48)return;
 let o;
 try{
  const t=ac.currentTime+delay,amp=ac.createGain();o=ac.createOscillator();
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(max(10,to),t+d);
  amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(v,t+.005);amp.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(amp);amp.connect(bus);
  voices.add(o);o.onended=()=>{voices.delete(o);o.disconnect();amp.disconnect()};
  o.start(t);o.stop(t+d+.01);
 }catch{if(o)voices.delete(o)}
}
function arrivalSound(){
 entry=false;
 tone(70,640,.59,'triangle',.7);tone(110,31,.66,'sine',1,.34);chime();
}
const hitSound=(bass)=>{tone(bass?115:198,31,bass?.32:.11,'triangle',bass?1.1:.6);if(bass)tone(240,43,.22,'sawtooth',.23)};
function chime(){[330,495,660,990].forEach((f,i)=>tone(f,f*1.002,.29,'sine',.37,i*.067))}
let state='loadout',gun=0,pow=0,world=null,p,viewW,viewH,dpr,scale,clock=0,transition=0,pausedFrom,deathTimer=0,ending=false;
let keys=new Set(),stick=null,wasMoving=false,lastFrame=0,lastDraw=0,cue=null,cin=null,focus=null,protection=0,freeze=0,shudder=0,superCut=0;
let bag=[],splatter=false;
try{splatter=sessionStorage.getItem('rv:rift:ink')==='1'}catch{}
function inkMode(toggle=false){
 if(toggle){
  splatter=!splatter;
  try{sessionStorage.setItem('rv:rift:ink',splatter?'1':'0')}catch{}
 }
 ds.splatter=splatter?'on':'off';
 document.querySelectorAll('.splatter').forEach(b=>{
   b.setAttribute('aria-checked',String(splatter));b.querySelector('b').textContent=splatter?'On':'Off';
 });
 if(world&&!splatter){
  world.marks=world.marks.filter(b=>!b.ink);world.particles=world.particles.filter(b=>!b.ink);
  if(state==='pause'&&pausedFrom==='play')drawArena();
 }
}
function mark(o,ink){
 const m=world,color=ink?['#ca69ff','#a2ff4c','#34fafa','#ffba32'][(m.map+o.kind)%4]:'#110e21';
 if(m.marks.length>=26)m.marks.shift();
 let b={x:o.x,y:o.y,r:o.r,color,ink,t:ink?5.4:20,seed:random()};
 m.marks.push(b);
 // Keep the readable silhouette in combat by leaving all splash art on the deck.
 if(ink)for(let i=0;i<(reduced?5:14);i++){
  const a=PI*2*random(),L=random()*160+76,life=.22+.14*random();
  particle({x:o.x,y:o.y,vx:L*cos(a),vy:L*sin(a),life,t:life,r:random()*3+2,c:color,ink:true});
 }
}
function drawMarks(){
 for(const b of world.marks){
  g.save();g.translate(b.x,b.y);g.globalAlpha=min(b.t,1)*(b.ink?.84:.71);
  dot(0,0,b.r*.71,b.color);
  for(let k=0;k<14;k++){
   const a=k*T/14,big=k%4===0,R=b.r*(.73+.65*hash(b.seed+k));
   const u=cos(a),v=sin(a),d=R*(big?1.41:1);
   if(b.ink){
    line(u*b.r*.4,v*b.r*.4,u*d,v*d,b.color,b.r*(big?.47:.25));
    dot(u*d*1.38,v*d*1.38,b.r*(big?.13:.065),b.color);
   }else{
    line(u*b.r*.52,v*b.r*.52,u*d,v*d,'#060712',1.9);
    poly([u*d,v*d,u*(d+5),v*(d+5),u*d+5,v*d+2],k%3?'#53455b':gold);
   }
  }
  g.restore()
 }
}
function breakCover(o,amt){
 if(!o||o.hp<=0)return;
 if(o.fixed){if(o.hurt<=0){o.hurt=.6;spark(o,aqua,3,74)}return}
 o.hp-=amt;o.hurt=1;spark(o,gold,4,119);
 if(o.hp<=0){
  world.obstacles=world.obstacles.filter(b=>b!==o);
  if(world.pin===o)world.pin=null;
  ds.cover=world.obstacles.length;hitSound(true);shudder=.10;
  spark(o,gold,17,235);spark(o,'#786b92',8,175);mark(o,false);
  if(yard&&o.kind==='gate'){
    world.cell={x:o.x,y:o.y,r:17};world.breached=true;ds.gate='open';
    cue={s:trips[world.map]?.breach||'SHORTCUT OPEN',age:0,life:1.06};
    tone(85,410,.32,'triangle',.65);spark(o,acid,16,189);
  }else fx(o.x,o.y,gold,.41,'CRACK!');
 }
}

// Graveyard Nine: a fixed simulation plane. The camera may move and turn;
// the collision deck never stretches, re-seeds or restores crates on resize.
const portNames={
 north:[480,83,'Slipway'], west:[57,383,'Salvage arm'], east:[903,398,'Dry dock'], south:[470,733,'Engine bay'],
 NW:[149,131,'Port gantry'], NE:[800,119,'Starboard gantry'], SW:[139,670,'Freight lift'], SE:[806,686,'Tow hook']
};
const yardProps=[
 ['gate',480,272,43,4],['hub',380,272,51,1],['hub',580,272,51,1],['hub',625,561,54,1],
 ['cargo',218,315,34,5],['cargo',215,376,25,4],['cargo',326,531,37,6],['cargo',268,578,31,5],
 ['cargo',700,604,30,4],['cargo',757,363,42,6],['cargo',782,298,27,4]
];
const validSlot=s=>/^[0-3]$/.test(String(s))?Number(s):0;
const arenaId=nextMap();
let outfit=0;
const stops=['north','west','east','south','NW','NE','SW','SE'];
const trips=[null,{
 deck:'bridge',enter:'Cross the bridge',gate:'SIGNAL',cell:'OVERRIDE',breach:'SIGNAL EXPOSED',
 buffName:'ROAD CLEAR',duration:8,objective:'Cut traffic for 8 seconds.',hazHint:'Dodge traffic or lead enemies into it.',
 portList:[[480,95,'Marin'],[53,430,'West span'],[907,430,'East span'],[480,709,'Fort Point'],
  [67,228,'Bay inbound'],[893,228,'Bay outbound'],[67,615,'Coast inbound'],[893,615,'Coast outbound']],
 props:[['gate',380,329,35,4],['hub',260,126,45,1],['hub',700,126,45,1],['hub',260,697,45,1],['hub',700,697,45,1],
  ['cargo',545,329,33,4],['cargo',610,329,27,4],['cargo',210,525,32,4],['cargo',276,525,30,4],['cargo',661,525,41,6],['cargo',782,330,25,4]],
 // Three express lanes. Cutouts between stranded vehicles permit fast
 // changes of lane; the four suspension feet anchor the recessed shoulders.
 nodes:[[76,99],[406,108],[550,119],[885,105],[79,226],[303,226],[488,224],[688,231],[873,226],
  [211,323],[463,318],[697,326],[69,432],[241,428],[415,433],[568,430],[794,432],[891,432],
  [121,523],[407,529],[210,608],[310,596],[390,627],[690,372],[657,401],[563,521],[787,523],[82,612],[324,610],[481,616],[677,616],[874,616],
  [106,716],[395,712],[567,720],[881,714]],
 waves:[
   {name:'WRONG WAY',orders:[['south',1,0],['NW',0,.16],['SE',0,.34],['east',1,.79],['west',1,1.48],['NE',2,1.85],['SW',0,2.41],['south',1,3.29],['west',0,3.67]]},
   {name:'RUSH HOUR',orders:[['NW',1,0],['SE',1,.02],['north',2,.47],['south',2,.51],['east',0,.8],['west',0,.84],['NE',1,1.45],['SW',1,1.49],['south',3,2.5],['west',1,3.23],['SE',0,3.3],['NE',0,4.28]]},
   {name:'SPAN BREAKER',orders:[['east',3,0],['NE',1,.05],['SE',1,.11],['west',2,.96],['NW',0,1.26],['SW',0,1.29],['north',1,2.12],['south',1,2.14],['east',2,2.95],['west',3,3.65],['SE',0,4.09],['NW',1,4.6],['NE',1,5.15],['SE',1,5.18]]}
 ]
},{
 deck:'trench',enter:'Dive into the trench',gate:'SHELL',cell:'TIDE PEARL',breach:'PEARL EXPOSED',
 buffName:'SLOW TIDE',duration:7,objective:'Slow enemies and incoming fire.',hazHint:'Sidestep the chain of three vents.',
 portList:[[479,93,'Seep'],[66,399,'West reef'],[895,420,'East reef'],[521,731,'Drop off'],
  [136,143,'Kelp bed'],[811,113,'Shallows'],[163,698,'Fissure'],[777,681,'Grotto']],
 props:[['gate',607,325,36,4],['hub',245,413,51,1],['hub',589,225,51,1],['hub',718,456,48,1],['hub',394,615,54,1],
  ['cargo',310,208,39,4],['cargo',356,244,25,3],['cargo',203,552,28,3],['cargo',629,615,37,4],['cargo',759,305,26,3]],
 // Spiral from the central pool to the reef edge without a sealed corner.
 nodes:[[76,97],[245,111],[443,110],[665,121],[875,106],[85,247],[215,259],[451,221],[688,217],[869,234],
  [140,310],[251,302],[141,342],[336,359],[482,404],[556,431],[856,374],[99,482],[133,514],[263,505],[320,476],[467,515],[604,489],[840,501],
  [95,598],[292,582],[520,600],[722,580],[848,659],[199,703],[396,717],[589,708],[763,704]],
 waves:[
   {name:'THE SHOAL',orders:[['north',2,0],['south',0,.08],['west',0,.31],['SE',2,1.06],['NW',0,1.15],['east',0,1.28],['south',2,2.54],['NE',1,3.05]]},
   {name:'UNDERTOW',orders:[['west',2,0],['east',2,.02],['SW',0,.24],['SE',0,.34],['north',1,.85],['south',3,1.56],['NE',2,2.14],['NW',2,2.17],['west',0,2.5],['SW',1,3.6],['east',0,3.66]]},
   {name:'TRENCH QUEEN',orders:[['south',3,0],['SE',2,.14],['SW',2,.22],['north',0,.88],['west',0,.98],['east',0,1.04],['NE',1,1.96],['NW',1,2.05],['north',3,2.73],['west',2,3.35],['east',2,3.39],['south',0,4.21],['NW',0,4.28],['SE',2,5.38]]}
 ]
},{
 deck:'cinder',enter:'Breach the relay',gate:'RELAY',cell:'CORE',breach:'CORE EXPOSED',
 buffName:'BEAMS YOURS',duration:7,objective:'Turn the beams against the swarm.',hazHint:'Hide behind towers when the beams sweep.',
 portList:[[500,91,'Intake'],[57,418,'Sluice'],[903,389,'Kiln'],[560,720,'Runoff'],
  [115,131,'Casting floor'],[780,114,'Crucible'],[190,677,'Spillway'],[853,671,'Foundry']],
 props:[['gate',349,433,36,4],['hub',480,305,60,1],['hub',260,482,44,1],['hub',691,540,46,1],
  ['cargo',256,252,32,4],['cargo',326,212,38,5],['cargo',653,218,42,5],['cargo',740,371,29,4],['cargo',406,597,30,4],['cargo',464,640,32,4]],
 // Three sightline breaks around the exposed rotating emitter. Shelter
 // contains orbit routes on either side of the saw-toothed slag mountains.
 nodes:[[80,101],[260,119],[487,96],[690,116],[877,115],[109,243],[430,189],[563,185],[778,232],
  [161,335],[325,329],[592,327],[865,334],[86,446],[204,397],[478,435],[636,417],[780,458],[868,521],
  [150,550],[317,554],[520,526],[587,596],[800,602],[73,686],[279,691],[369,707],[567,704],[712,671],[873,699]],
 waves:[
   {name:'HEAT SINK',orders:[['south',0,0],['east',3,.13],['SW',0,.57],['NW',1,.87],['SE',0,1.29],['west',2,1.92],['south',0,2.58],['NE',1,3.29]]},
   {name:'MELTDOWN',orders:[['west',3,0],['east',3,.12],['north',1,.34],['south',1,.49],['NE',0,1.18],['SW',0,1.29],['NW',2,1.68],['SE',2,1.81],['south',3,2.95],['west',1,3.47],['NW',0,4.2]]},
   {name:'THE SMELTER',orders:[['SW',3,0],['SE',3,.16],['north',0,.28],['NE',0,.59],['NW',0,.66],['east',1,1.35],['west',1,1.41],['south',2,2.26],['north',2,2.4],['SW',1,3.01],['east',0,3.56],['NE',3,4.57],['NW',1,4.69],['SE',0,5.23]]}
 ]
}];
for(const trip of trips)if(trip)trip.routes=trip.nodes.map(([x,y])=>({x,y}));
function tripLayout(m){
 const t=trips[m.map];
 Object.assign(m,{w:960,h:820,top:38,bottom:780,dpr:1,laidOut:true,deck:t.deck,ports:{},cell:null,breached:false,
   buff:0,serial:0,nextHaz:[0,2.5,2.4,2.3][m.map]});
 for(const [i,[x,y,tag]] of t.portList.entries())m.ports[stops[i]]={x,y,tag};
 m.obstacles=t.props.map(([kind,x,y,r,hp],id)=>({id,x,y,r,hp,maxHp:hp,hurt:0,kind,fixed:kind==='hub'}));
 ds.cover=m.obstacles.length;ds.gate='locked';ds.boost='off';
}
function setRunLabels(){
 const current=maps[arenaId],trip=trips[arenaId];
 $('riftMode').textContent=current.name+(yard?' · 3D':ds.renderer==='fallback'?' · 2D':'');
 if(!yard)return;
 $('start').textContent=trip?.enter||'Enter shipyard';
 const target=trip?.gate.toLowerCase()||'gold lock';
 const verb=gun===2?'Cut':input.type==='touch'?'Tap':actionKey()+' targets';
 const objective=trip?' Grab the '+['','override','pearl','core'][arenaId]+'.':'';
 write('movement',moveHelp()+' '+verb+' the '+target+'.'+objective);
}
function readChoices(){
 if(state!=='loadout')return;
 outfit=validSlot($('pilotFit').value);
 ds.arena=String(arenaId);ds.outfit=String(outfit);
 if(p&&yard)p.outfit=outfit;
 lastDraw=menuTime=-1;setRunLabels();
 window.dispatchEvent(new CustomEvent('rift:outfit',{detail:{outfit,map:arenaId}}));
}
function bindChoices(){
 $('pilotFit').addEventListener('change',readChoices);
 readChoices();
}
// The same single-tap interaction opens a different tactical option in
// each world. Active powers keep their own timers throughout an override.
function tripCell(m,b){
 const trip=trips[m.map];m.score+=250;m.buff=trip.duration;ds.boost=trip.deck;
 if(m.map===1){
   m.hazard=null;m.nextHaz=.24;
   for(const bolt of m.bullets)if(bolt.enemy&&!bolt.echo&&abs(bolt.y-p.y)<95){bolt.life=0;spark(bolt,acid,2)}
 }else if(m.map===3){
   m.hazard=null;m.nextHaz=-1;
 }
 cue={s:trip.buffName+'  /  '+trip.duration+'s',age:0,life:1.24};spark(b,acid,18,210);fx(b.x,b.y,acid,.45);chime();
}
function tripGuide(m){
 const trip=trips[m.map];
 let detail=m.buff>0?trip.buffName+' · '+Math.ceil(m.buff)+'s. ':m.cell?'Collect the '+trip.cell.toLowerCase()+'. ':m.breached?'':(gun===2?'Cut':input.type==='touch'?'Tap':'Use '+actionKey()+' to target')+' the '+trip.gate.toLowerCase()+'. ';
 return detail+(m.buff>0||!m.breached||m.cell?trip.objective+' ':'')+trip.hazHint;
}
function raiseHazard(m){
 const z={x:p.x,y:p.y,age:0,seq:m.serial++,friendly:false};
 if(m.map===1){
   z.wait=1.38;z.life=1.24;
   z.y=[228,430,615].reduce((a,b)=>abs(b-p.y)<abs(a-p.y)?b:a);
   z.dir=z.y===430?-1:1; // follow the lane arrows, even in a blackout
   z.pos=z.dir>0?-85:1045;z.x=z.pos;
 }else if(m.map===2){
   // A readable, stationary forecast, never a seeking damage circle.
   const a=dir(p,{x:480,y:403})+((z.seq%2===0?.52:-.52));
   z.wait=1.18;z.life=1.43;
   z.vents=[0,1,2].map((n)=>{
     const offset=n*121;
     let x=clip(p.x+cos(a)*offset,61,899),y=clip(p.y+sin(a)*offset,92,724);
     const vent={x,y,r:61,age:-.41*n,wait:z.wait,life:.61};
     for(const o of m.obstacles)repel(vent,o,o.r+15);
     vent.x=clip(vent.x,61,899);vent.y=clip(vent.y,93,724);return vent;
   });
 }else{
   z.friendly=m.buff>0;z.x=480;z.y=305;
   z.wait=z.friendly?.22:1.25;z.life=z.friendly?2.4:2.15;
   z.dir=z.seq%2===0?1:-1;z.a=dir(z,p)-z.dir*.6;z.rot=z.a;z.arms=[0,0];
 }
 if(!z.friendly){
   const sound=[0,185,680,285][m.map];tone(sound,sound*.93,.23,'triangle',.31);tone(sound,sound*.91,.21,'triangle',.29,.22);
 }
 return z;
}
function fireLane(m,z,t){
 z.x=z.pos=z.dir===1?-85+1130*t:1045-1130*t;
 if(abs(p.x-z.pos)<58&&abs(p.y-z.y)<32)takeHit(z);
 for(const e of m.foes){
   if(e.gone||e.carHit===z.seq||abs(e.y-z.y)>19+e.r||abs(e.x-z.pos)>45+e.r)continue;
   e.carHit=z.seq;damage(e,4,z.dir>0?0:PI,gold,true,false);
 }
}
function ventChain(m,z,dt){
 for(const vent of z.vents){
   vent.age+=dt;
   if(vent.age<vent.wait||vent.age>=vent.wait+vent.life)continue;
   if(dist(p,vent)<vent.r)takeHit(vent);
   for(const e of m.foes){
     if(e.gone||e.tideHit===z.seq||dist(e,vent)>vent.r)continue;
     e.tideHit=z.seq;damage(e,1.25,dir(vent,e),aqua,false,false);
   }
 }
}
function reactorSweep(m,z,t){
 z.rot=z.a+max(0,t)*PI*z.dir;
 // Solve the exact ray/obstacle intersection once for both the visible
 // beam and damage. The two cooling towers make moving pockets of shade.
 for(const i of [0,1]){
   const a=z.rot+PI*i,dx=cos(a),dy=sin(a);
   let end=min((dx>0?m.w-z.x:-z.x)/(dx||1e-10),(dy>0?m.bottom-z.y:m.top-z.y)/(dy||1e-10));
   if(abs(dx)<1e-8)end=(dy>0?m.bottom-z.y:m.top-z.y)/dy;
   if(abs(dy)<1e-8)end=(dx>0?m.w-z.x:-z.x)/dx;
   for(const o of m.obstacles){
     if(!o.fixed||o.id===1)continue;
     const x=o.x-z.x,y=o.y-z.y,dot=x*dx+y*dy,wide=abs(y*dx-x*dy);
     if(dot>0&&wide<o.r)end=min(end,dot-Math.sqrt(o.r*o.r-wide*wide));
   }
   z.arms[i]=end;
   if(t<0)continue;
   const touching=(o,r)=>{
     const x=o.x-z.x,y=o.y-z.y,project=x*dx+y*dy;
     return project>=50&&project<end&&abs(y*dx-x*dy)<r;
   };
   if(!z.friendly){if(touching(p,16))takeHit(z);continue}
   for(const e of m.foes)if(!e.gone&&e.beamHit!==z.seq&&touching(e,e.r+10)){
     e.beamHit=z.seq;damage(e,6.8,a,acid,true,false);
   }
 }
}
function tripHazard(m,dt){
 if(m.inter>0||(m.map===1&&m.buff>0)){m.hazard=null;return}
 m.nextHaz-=dt;
 if(m.nextHaz<=0&&!m.hazard)m.hazard=raiseHazard(m);
 const z=m.hazard;if(!z)return;
 if(z.friendly&&m.buff<=0){m.hazard=null;m.nextHaz=1.1;return}
 z.age+=dt;const t=(z.age-z.wait)/z.life;
 if(t>=1){
   m.hazard=null;m.nextHaz=z.friendly?.13:max(1.35,[0,3.25,3.35,3.02][m.map]-.18*m.wave);return;
 }
 if(m.map===1){if(t>=0)fireLane(m,z,t)}
 else if(m.map===2)ventChain(m,z,dt);
 else reactorSweep(m,z,t);
}

function yardLayout(m){
 if(m.map)return tripLayout(m);
 Object.assign(m,{w:960,h:820,top:38,bottom:780,dpr:1,laidOut:true,deck:'yard',ports:{},cell:null,breached:false});
 for(const [k,[x,y,tag]] of Object.entries(portNames))m.ports[k]={x,y,tag};
 m.obstacles=yardProps.map(([kind,x,y,r,hp],id)=>({id,x,y,r,hp,maxHp:hp,hurt:0,kind,fixed:kind==='hub'}));
 ds.cover=m.obstacles.length;ds.gate='locked';
}
// Each assault starts from a new approach, then folds around the fixed
// reactors. Later cycles layer arrivals instead of endlessly increasing count.
const assaults=[
 {name:'BOARDING PARTY',orders:[
  ['south',0,0],['east',0,.14],['west',1,.64],['NW',2,1.35],
  ['NE',0,1.52],['west',1,2.51],['SE',0,2.57],['east',2,3.58]]},
 {name:'CROSSFIRE',orders:[
  ['SW',2,0],['NE',2,.04],['south',0,.3],['north',0,.7],['east',1,1.2],
  ['west',1,1.23],['SE',3,2.12],['north',0,2.19],['SW',0,3.05],['NE',1,3.37],['NW',2,4.45]]},
 {name:'THE SALVAGE KING',orders:[
  ['north',3,0],['NW',0,.18],['NE',0,.22],['west',2,.92],['east',2,1.14],
  ['SW',1,2.07],['SE',1,2.12],['north',0,3],['south',3,3.82],['NW',0,4.25],
  ['east',1,4.72],['north',2,5.16],['west',0,6.41],['NE',1,6.54]]}
];
function yardSpawn(e,avoid=false){
 const m=world,source=m.ports[e.port];
 let at=source;
 // Don't re-target a portal once its warning is visible. When the pilot
 // occupies a landing pad before the tell, use its nearest clear neighbor.
 if(avoid&&dist(source,p)<175){
  let best=Infinity;
  for(const pt of Object.values(m.ports)){
    const score=dist(source,pt);
    if(dist(pt,p)>235&&score<best&&!m.queue.some(q=>q!==e&&q.delay<0&&dist(pt,q)<55)){at=pt;best=score}
  }
 }
 e.x=at.x;e.y=at.y;
}
function yardAssault(m){
 const cycle=floor((m.wave-1)/3),pattern=(trips[m.map]?.waves||assaults)[(m.wave-1)%3];
 const orders=pattern.orders.slice();
 for(let i=0;i<min(10,cycle*3);i++){
   let port=['west','east','NE','SW','north','south','NW','SE'][(i+cycle)%8];
   orders.push([port,[1,0,3,2][i%4],orders.at(-1)[2]+.52]);
 }
 for(const [id,[port,kind,when]] of orders.entries()){
   const elite=id===0&&m.wave%3===0;
   const e={id,port,kind,elite,map:m.map,r:elite?30:[15,17,16,22][kind],
    delay:.065+when*max(.68,1-.07*cycle),seed:random()*10};
   yardSpawn(e);m.queue.push(e);
 }
 m.assault=pattern.name;ds.assault=m.assault;write('map',m.assault);
 if(m.wave>1)cue={s:m.assault,age:0,life:1.3};
 syncHud();
}
function yardPickup(){
 const m=world;
 if(!m.cell||dist(p,m.cell)>p.r+m.cell.r)return;
 const b=m.cell;m.cell=null;ds.gate='salvaged';
 if(m.map)return tripCell(m,b);
 const hp=p.hp,boost=p.power>0,charged=p.charge>=1;
 p.hp=min(5,p.hp+1);
 if(boost)p.power=min(p.powMax,p.power+2.7);else p.charge=1;
 m.score+=250;
 let label=(p.hp>hp?'+1 HP  /  ':'')+(boost?'POWER EXTENDED':charged?'SALVAGE +250':'POWER READY');
 cue={s:label,age:0,life:1.24};spark(b,acid,18,215);fx(b.x,b.y,acid,.45);chime();
}
function pinCover(o){
 if(!o||o.fixed)return;
 world.pin=o;world.pinTime=2.1;
 if(yard&&gun===2&&dist(p,o)>104+o.r)cue={s:'MOVE CLOSER TO CUT',age:0,life:.95};
}
function yardSelect(loc){
 const base=yard.screenToWorld(loc.x,loc.y),top=yard.screenToWorld(loc.x,loc.y,33);
 let picked=null,best=Infinity;
 for(const o of world.obstacles){
   if(o.fixed)continue;
   const mid=yard.worldToScreen(o.x,o.y,17);
   const d=min(base?dist(base,o):Infinity,top?dist(top,o):Infinity);
   const dd=mid?dist(mid,loc):Infinity;
   if((d<o.r+8||dd<24)&&dd<best){best=dd;picked=o}
 }
 return picked;
}
function yardMove(x,y){
 // Map the virtual stick through the moving camera's ground plane.
 // Preserving stick length makes movement speed independent of aspect/zoom.
 const len=hypot(x,y);
 if(!len)return [0,0];
 const cx=viewW*.5,cy=viewH*.5,d=10/len;
 const a=yard.screenToWorld(cx,cy),b=yard.screenToWorld(cx+x*d,cy+y*d);
 if(!a||!b)return [x,y];
 const mag=dist(a,b);
 if(!Number.isFinite(mag)||mag<.00001)return [x,y];
 return [(b.x-a.x)*len/mag,(b.y-a.y)*len/mag];
}
// Sized sight graph, not steering directly into the wall. The center point
// becomes connected the instant the blast lock opens. Rebuild only when the
// set of surviving obstacles changes, not every simulation tick.
const routes=[
 [76,98],[258,125],[480,118],[684,126],[876,110],
 [82,281],[294,273],[480,272],[666,281],[882,300],
 [75,423],[317,412],[486,411],[655,406],[882,439],
 [177,508],[467,554],[782,517],[886,575],
 [76,664],[306,700],[462,699],[627,697],[861,693]
].map(([x,y])=>({x,y}));
function yardPath(e){
 const m=world;
 if(!m.graph||m.graph.count!==m.obstacles.length)m.graph={count:m.obstacles.length,cache:[]};
 const radius=e.r,margin=radius-.5;
 let graph=m.graph.cache[radius];
 if(!graph){
  const nodes=(trips[m.map]?.routes||routes).filter(pt=>!m.obstacles.some(o=>dist(pt,o)<o.r+radius+1)).map(pt=>({...pt,links:[]}));
  for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
    const a=nodes[i],b=nodes[j];
    if(blocked(a.x,a.y,b.x,b.y,margin))continue;
    const d=dist(a,b);a.links.push([b,d]);b.links.push([a,d]);
  }
  graph=m.graph.cache[radius]={nodes,deadline:0};
 }
 if(!graph.goal||graph.deadline<=m.time||dist(graph.goal,p)>63){
   graph.goal={x:p.x,y:p.y};graph.deadline=m.time+.19;
   for(const o of m.obstacles)repel(graph.goal,o,o.r+radius+.1);
   for(const a of graph.nodes){a.done=false;a.cost=blocked(a.x,a.y,graph.goal.x,graph.goal.y,margin)?Infinity:dist(a,graph.goal)}
   for(;;){
    let best=null;
    for(const a of graph.nodes)if(!a.done&&a.cost<(best?.cost??Infinity))best=a;
    if(!best)break;
    best.done=true;
    for(const [n,d] of best.links)if(!n.done&&n.cost>best.cost+d)n.cost=best.cost+d;
   }
 }
 // Larger walkers can approach a wall-hugging pilot even when their center
 // cannot physically occupy the pilot's last few pixels.
 if(!blocked(e.x,e.y,graph.goal.x,graph.goal.y,margin-1.1))return graph.goal;
 if(!e.route||e.routeDeadline<m.time||dist(e,e.route)<14||e.obCount!==m.obstacles.length){
   const from={x:e.x,y:e.y};for(const o of m.obstacles)repel(from,o,o.r+radius+.1);
   let waypoint=null,score=Infinity;
   for(const a of graph.nodes){
     const d=dist(a,from);
     if(d<5||a.cost+d>=score||blocked(from.x,from.y,a.x,a.y,margin))continue;
     score=a.cost+d;waypoint=a;
   }
   e.route=waypoint&&{x:waypoint.x,y:waypoint.y};
   e.routeDeadline=m.time+.14;e.obCount=m.obstacles.length;
 }
 return e.route;
}
function yardWatch(){
 const m=world,w=viewW,h=viewH,top=padUI,cx=w*.5,cy=h*.5;
 // One badge per sector keeps groups readable in portrait. A hot arrow
 // tracks a body, a hollow one a portal about to open.
 const edge=[];
 for(const items of [m.foes,m.queue])for(const e of items){
   if(e.gone||e.delay>0)continue;
   const s=yard.worldToScreen(e.x,e.y,22);
   if(!s||!Number.isFinite(s.x+s.y))continue;
   if(s.x>9&&s.x<w-9&&s.y>top-16&&s.y<h-12&&!(s.x>w-101&&s.y>h-120))continue;
   const u=s.x-cx,v=s.y-cy,a=atan2(v,u),L=hypot(u,v);
   const i=(round(a*12/T)+12)%12;
   const weight=L+(items===m.queue?1e4:0);
   if(edge[i]&&edge[i].weight<weight)continue;
   const n=min((cx-17)/max(.01,abs(u)),(cy-(v<0?top+10:22))/max(.01,abs(v)));
   let x=cx+u*n,y=cy+v*n;
   if(x>w-108&&y>h-127){if(abs(u)>abs(v))y=h-132;else x=w-113}
   edge[i]={x,y,a,weight,color:e.elite?gold:hot,waiting:items===m.queue};
 }
 for(const mark of edge)if(mark){
   g.save();g.translate(mark.x,mark.y);g.rotate(mark.a);g.globalAlpha=mark.waiting?.77:.94;
   poly([10,0,-6,-8,-4,0,-6,8],K);poly([7,0,-4,-5,-2,0,-4,5],mark.color);
   if(!mark.waiting)dot(-6,0,2,mark.color);
   g.restore();
 }
 const gate=m.obstacles.find(o=>o.kind==='gate');
 if(gate&&!m.pin&&m.time<4.2&&superCut<=0){
   const s=yard.worldToScreen(gate.x,gate.y,49);
   const edge=m.map?30:76; if(s&&s.y>top+15&&s.x>edge&&s.x<w-edge){
     g.save();g.globalAlpha=sat((4.2-m.time)/.5);
     const tag=trips[m.map]?.gate||'LOCK';
     const text=gun===2?'CUT '+tag+' UP CLOSE':input.type==='touch'?'TAP '+tag:tag+'  /  '+actionKey();
     caption(text,m.map?clip(s.x,gun===2?80:52,w-(gun===2?80:52)):s.x,s.y-6,12,gold,0,.37,m.map?148:1e4);g.restore();
   }
 }
 if(m.cell){
   const s=yard.worldToScreen(m.cell.x,m.cell.y,48);
   if(s&&s.y>top+5&&s.y<h-12&&s.x>44&&s.x<w-44)caption(trips[m.map]?.cell||'SALVAGE',s.x,s.y,12,acid,0,.3);
 }
 for(const b of m.particles){
   if(!b.label)continue;
   const q=sat(b.t/b.life),s=yard.worldToScreen(b.x,b.y,42+(1-q)*39);
   if(!s||s.x<-8||s.x>w+8||s.y<top-5||s.y>h)continue;
   g.save();g.globalAlpha=sat(q*2);
   caption(b.label,clip(s.x,42,w-42),max(top+13,s.y),clip(w*.046,16,22)+5*q,b.c,-.105);
   g.restore();
 }
}
function drawYard(){
 const w=viewW,h=viewH,m=world;
 yard.draw({world:m,p,outfit,spikePose,clock,cin,shudder,superCut,pow,gun,splatter,reduced,dt:frameStep,state,transition});
 g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);g.clearRect(0,0,w,h);
 if(state==='loadout')return;
 if(state==='portal'||(state==='pause'&&pausedFrom==='portal'))return drawPortal();
 if(cin&&!reduced){
   const q=cin.age/cin.life,em=smooth(q/.22)*(1-smooth((q-.5)/.5));
   runningLines(w,h,w*.5,h*.5,em*.61,cin.crit?gold:lilac);
 }
 yardWatch();
 if(superCut>0)specialPanel();
 if(p.hurt>.04){g.save();g.globalAlpha=p.hurt*2.5;g.strokeStyle=hot;g.lineWidth=9;g.strokeRect(0,0,w,h);g.restore()}
 if(cue){
   g.save();g.globalAlpha=sat(cue.age/.14)*sat((cue.life-cue.age)/.24);
   caption(cue.s,w*.5,padUI+20,min(w*.053,26),cue.s==='WAVE CLEAR'?acid:gold,-.04,.24,w*.8);
   g.restore();
 }
 if(stick){
   g.save();g.globalAlpha=.67;
   dot(stick.x,stick.y,38,'#080819bf');arc(stick.x,stick.y,38,white,1.6);
   dot(stick.x+stick.dx*.82,stick.y+stick.dy*.82,15,white);g.restore();
 }else if(!wasMoving&&m.time<4.1){
   g.save();g.globalAlpha=sat((4.1-m.time)/.55);
   caption(steerCue(),w*.435,h-52,min(w/27,17),white,0,.3,w*.59);
   g.restore();
 }
}
function yardPreview(){
 const m=makeWorld(arenaId);yardLayout(m);
 world=m;p=makePilot(m);p.a=.49;
 drawArena();
}
const interrupted='3D was interrupted. Resume on the 2D deck or exit to Rhythm Void.';
function yardUnavailable(){
 if(ds.renderer==='fallback')return;
 ds.renderer='fallback';
 const old=yard;yard=null;
 try{old?.dispose()}catch{}
 $('yardView').hidden=true;
 $('riftMode').textContent=maps[arenaId].name+' · 2D';
 $('start').textContent='Open in 2D';$('start').disabled=false;
 $('movement').textContent='3D is unavailable in this browser. The 2D version is ready to play.';
 // Dropping context mid-session must never reroll enemies, save a score,
 // reset lives or send the player back to the host. Reframe on the 2D deck.
 if(world&&state!=='loadout'){
   const m=world;m.laidOut=false;m.buff=0;m.obstacles=[];m.cell=null;m.pin=null;p.lunge=null;
   fit();$('map').textContent=maps[arenaId].name+' · 2D';$('zone').textContent=maps[arenaId].name+' · 2D';
   if(state==='play'||state==='portal')pause();
   if(state==='pause')write('guide',interrupted);
   drawArena();
 }else world=null;
 if(input.waitStart)takeFocus();
}
let yardPending=false;
async function initYard(){
 if(yardPending)return;
 yardPending=true;
 ds.renderer='loading';
 setRunLabels();
 $('start').textContent='Loading 3D…';$('start').disabled=true;
 const surface=$('yardView');
 let timeout;
 try{
   const module=await Promise.race([
     import('./graveyard3d.mjs'),
     new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('3D load timeout')),16000)})
   ]);
   if(ending)return;
   surface.hidden=false;
   const ready=await module.createGraveyard({canvas:surface,reduced,map:arenaId,outfit});
   if(!ready||ending){ready?.dispose();if(!ending)yardUnavailable();return}
   yard=ready;
   surface.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!ending)yardUnavailable()});
   yard.resize(viewW,viewH,dpr);
   yardPreview();
   if(!yard)return;
   ds.renderer='webgl';
   setRunLabels();$('start').disabled=false;if(input.waitStart)takeFocus();
   lastDraw=-1;
 }catch(err){
   console.warn('Rift Break: using the 2D deck.',err);yardUnavailable();
 }finally{yardPending=false;clearTimeout(timeout)}
}

function nextMap(){
 let last=-1;
 try{const st=JSON.parse(sessionStorage.getItem('rv:rift:bag')||'null');if(st&&Array.isArray(st.q)&&st.q.length<=4&&st.q.every(i=>Number.isInteger(i)&&maps[i])){bag=st.q;last=st.last}}catch{}
 if(!bag.length){bag=[0,1,2,3];for(let i=3;i>0;i--){let j=floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
  if(bag[0]===last)[bag[0],bag[1]]=[bag[1],bag[0]];
 }
 let k=bag.shift();try{sessionStorage.setItem('rv:rift:bag',JSON.stringify({q:bag,last:k}))}catch{}
 return k;
}
function setState(s){
 state=ds.state=s;$('loadout').hidden=s!=='loadout';$('hud').hidden=s!=='play';$('dialog').hidden=!['pause','death'].includes(s);
 canvas.tabIndex=s==='play'?0:-1;
 if(s!=='play')releaseInputs();
 $('pauseControls').hidden=s!=='pause';
}
function moveHelp(){
 return input.type==='gamepad'?'Stick / D-pad move. A/✕ power. Menu pauses.':input.type==='keyboard'?'WASD / arrows move. Space power. Esc pauses.':'Drag to move. Tap your power.';
}
function setHelp(){
 write('movement',moveHelp()+' Auto-attack is on.'+(input.type==='touch'?'':(' '+actionKey()+' targets cover.')));
}
function choose(key,num){
 if(state!=='loadout')return;
 if(key==='gun')gun=num;else pow=num;
 document.querySelectorAll('[data-'+key+']').forEach(b=>{if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(+b.dataset[key]===num))});
 ds[key]=num;
 if(yard&&arenaId)setRunLabels();
 $('gunNote').textContent=weaponHelp[gun];$('powNote').textContent=powerHelp[pow];
 lastDraw=-1;
}
function fit(){
 viewW=max(1,innerWidth);viewH=max(1,innerHeight);
 dpr=min(devicePixelRatio||1,2,Math.sqrt(2500000/(viewW*viewH)));
 canvas.width=round(viewW*dpr);canvas.height=round(viewH*dpr);
 const short=min(viewW,viewH);scale=short/clip(short,390,600);
 let w=viewW/scale,h=viewH/scale;
 let a=portrait.getBoundingClientRect();
 if(a.width){portrait.width=round(a.width*dpr);portrait.height=round(a.height*dpr)}
 if(wantsYard)padUI=max(59,(parseFloat(getComputedStyle($('hud')).paddingTop)||10)+55);
 if(yard){
   stick=null;lastDraw=menuTime=-1;
   try{yard.resize(viewW,viewH,dpr)}catch{yardUnavailable();return}
   if(world&&state!=='loadout')drawArena();
   return;
 }
 if(world){
  const m=world,mx=w/m.w,my=h/m.h;
  for(const b of [p,...m.foes,...m.bullets,...m.queue,...m.particles,...m.marks]){b.x*=mx;b.y*=my}
  layout(m,w,h);m.hazard=null;m.nextHaz=max(2,m.nextHaz);m.ghosts=[];m.beams=[];cin=null;stick=null;
  clampActor(p);for(const e of m.foes)clampActor(e);
 }
 lastDraw=-1;
}
function layout(m,w,h){
 m.w=w;m.h=h;m.dpr=scale*dpr;
 m.top=clip((+parseFloat(getComputedStyle($('hud')).paddingTop)||10)/scale+48/scale,41,h*.21);
 m.bottom=h-max(15,21/scale);
 const scaleProp=min(1.25,min(w,h)/405);
 let old=m.obstacles;
 m.obstacles=maps[m.map].geometry.map(([a,b,r],id)=>{
  const prev=old?.find(o=>o.id===id);
  if(m.laidOut&&!prev)return null;
  const o=prev||{id,hp:5,maxHp:5,hurt:0};
  return Object.assign(o,{x:w*a,y:h*b,r:r*scaleProp});
 }).filter(Boolean);m.laidOut=true;ds.cover=m.obstacles.length;
}
function clampedPoint(o){
 let m=world,corner=105/scale;
 o.x=clip(o.x,o.r+6,m.w-o.r-6);o.y=clip(o.y,m.top+o.r,m.bottom-o.r);
 // No landing underneath the power button, including narrow phones.
 if(o===p&&!yard){
  const cx=m.w-54/scale,cy=m.h-65/scale,R=clip(48/scale,31,59)+p.r;
  if(hypot(o.x-cx,o.y-cy)<R){
   if(o.x<cx-R*.4||o.y>cy)o.x=cx-R;else o.y=cy-R;
  }
 }
}
function repel(o,a,r){
 const d=dist(o,a);if(d<r){const z=dir(a,o);o.x=a.x+cos(z)*r;o.y=a.y+sin(z)*r;return true}return false;
}
function clampActor(o){
 clampedPoint(o);let bump=false;
 for(const b of world.obstacles)if(repel(o,b,o.r+b.r-1))bump=true;
 clampedPoint(o);return bump;
}
function blocked(x,y,tx,ty,add=0){
 let dx=tx-x,dy=ty-y,L=dx*dx+dy*dy||1;
 for(const c of world.obstacles){
   const k=sat(((c.x-x)*dx+(c.y-y)*dy)/L);
   if(hypot(x+dx*k-c.x,y+dy*k-c.y)<c.r+add)return c;
 }
 return null;
}
function makeWorld(map){
 return {map,w:0,h:0,mapName:maps[map].name,obstacles:[],marks:[],pinTime:0,clock:0,time:0,wave:1,kills:0,score:0,foes:[],queue:[],bullets:[],particles:[],ghosts:[],beams:[],hazard:null,nextHaz:6.35,inter:0,arc:0,after:0};
}
function makePilot(m){
 return {outfit:yard?outfit:0,x:m.w/2,y:yard?430:m.h*.53,r:21,hitR:13,a:-.2,facing:1,gun,hp:5,hurt:0,move:0,fire:0,cd:0,inv:0,charge:1,power:0,powMax:[4.9,4.7,7.5][pow],special:0,dodge:0,hand:0,motion:0,critCD:4,turns:0};
}
function start(){
 if(state!=='loadout'||ds.renderer==='loading')return;
 if(wantsYard)readChoices();
 const map=wantsYard?arenaId:nextMap();
 const m=world=makeWorld(map);
 if(yard)yardLayout(m);else layout(m,viewW/scale,viewH/scale);
 p=makePilot(m);clampActor(p);
 ds.moved=ds.moving='no';ds.map=map;ds.gun=gun;ds.power=pow;ds.dodges=0;ds.crits=0;
 $('map').textContent=ds.renderer==='fallback'?maps[arenaId].name+' · 2D':m.mapName;$('super').querySelector('use').setAttribute('href','#pow'+pow);
 $('super').style.setProperty('--sup',colors[pow]);$('super').setAttribute('aria-label','Activate '+powers[pow]);
 $('zone').textContent=wantsYard?$('riftMode').textContent:m.mapName;
 wasMoving=false;focus=cin=cue=null;freeze=shudder=superCut=0;transition=0;lastFrame=0;syncHud();
 setState('portal');canvas.focus({preventScroll:true});sound(true);
 if(ac?.state==='running')arrivalSound();else entry=wantFX();
}
function line(a,b,x,y,color,width=2){g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.strokeStyle=color;g.lineWidth=width;g.stroke()}
function arc(x,y,r,color,l=2,f=0,end=T){g.beginPath();g.arc(x,y,max(.05,r),f,end);g.strokeStyle=color;g.lineWidth=l;g.stroke()}
function dot(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,T);g.fill()}
function poly(v,c){g.fillStyle=c;g.beginPath();g.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);g.closePath();g.fill()}
function caption(s,x,y,size,c,a=0,l=.18,maxWidth=1e4){
 g.save();g.translate(x,y);g.rotate(a);g.font='italic 900 '+size+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.strokeStyle=K;g.lineWidth=size*l;g.lineJoin='round';g.strokeText(s,0,0,maxWidth);g.fillStyle=c;g.fillText(s,0,0,maxWidth);g.restore()
}
function drawPoster(t){
 const w=portrait.width/dpr,h=portrait.height/dpr;if(!w||!h)return;
 const c=portrait.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
 const side=w/h<1.91&&viewW/viewH>=1.25&&viewW>600,X=w*(side?.52:.745),Y=h*(side?.54:.515),r=min(h*.345,w*(side?.24:.118));
 const turn=reduced?0:t; c.save();c.translate(X,Y);c.rotate(sin(turn*.5)*.045);
 const fade=c.createRadialGradient(0,0,r*.44,0,0,r*1.68);fade.addColorStop(0,'#ff4078');fade.addColorStop(.58,'#7435e1');fade.addColorStop(1,'#4729b800');
 c.fillStyle=fade;c.fillRect(-r*1.7,-r*1.7,r*3.4,r*3.4);
 c.lineCap='round';
 for(let i=0;i<61;i++){
  const a=T*hash(i+10)+turn*.023,L=(1.16+.68*hash(i+48))*r;
  const d=min(L,abs(h*.45/(sin(a)||.0001)));
  c.strokeStyle=[aqua,'#9639ed',gold,pink][i%4];c.globalAlpha=.35+.47*hash(i);c.lineWidth=i%8===0?3:1.3;c.beginPath();c.moveTo(cos(a)*r*.8,sin(a)*r*.8);c.lineTo(d*cos(a),d*sin(a));c.stroke();
 }
 c.globalAlpha=1;c.fillStyle=K;c.strokeStyle=gold;c.lineWidth=2.5;c.beginPath();c.arc(0,0,r*1.1,0,T);c.fill();c.stroke();
 c.strokeStyle='#fffdbd';c.lineWidth=4;c.beginPath();c.arc(0,0,r*1.11,turn*.8,turn*.8+1.25);c.stroke();c.restore();
 A.hero(c,{x:X,y:Y+r*.18,r,outfit:yard?outfit:0,a:gun===2?-2.87:-2.96,facing:-1,gun,fire:0,move:0,hurt:0},turn);
}
function beginWave(){
 let m=world,n=m.wave;
 if(yard)return yardAssault(m);
 const total=min(32,5+floor(n*1.9)),boss=n%3===0;
 for(let i=0;i<total;i++){
  let k=(i+(n-1)*2)%maps[m.map].roster.length;
  let kind=maps[m.map].roster[k];if(i===0&&boss)kind=3;
  let e={kind,map:m.map,r:[15,17,16,22][kind],elite:i===0&&boss};
  if(e.elite)e.r=30;
  e.delay=(i<2?i*.31:.4+(i-2)*max(.27,.67-n*.026))+.3;
  if(i===0)e.delay=.08;
  e.seed=random()*10;e.id=i;
  placeEnemy(e,i);
  m.queue.push(e);
 }
 if(n>1)cue={s:'WAVE '+n+(boss?'  /  ELITE':''),age:0,life:1.15};
 syncHud();
}
function placeEnemy(e,i){
 if(yard)return yardSpawn(e,true);
 let m=world,mx=e.r+14,my=m.top+e.r+10;
 for(let j=0;j<20;j++){
  let edge=(m.map===1&&j<8)?(i%2?0:2):floor(random()*4);
  let x=mx+random()*(m.w-2*mx),y=my+random()*(m.bottom-mx-my);
  if(edge===0)y=my;if(edge===2)y=m.bottom-mx;if(edge===1)x=mx;if(edge===3)x=m.w-mx;
  e.x=x;e.y=y;
  if(dist(p,e)>156&&!(x>m.w-105/scale&&y>m.h-125/scale)&&!m.obstacles.some(o=>dist(o,e)<o.r+e.r+4))break;
 }
 clampActor(e);
}
function spawn(e){
 const n=world.wave;
 e.hp=e.maxHp=([2,3,3,7][e.kind]+floor((n-1)*.34))*(e.elite?2.4:1);
 e.a=dir(e,p);e.speed=([77,70,54,45][e.kind]+min(57,(n-1)*6))*(e.elite?1.18:1);
 if(yard){
   e.speed*=e.kind===0?1.33:e.kind===1?1.24:e.kind===2?1.18:1.36;
   // Paired scouts pressure the flanks; gunners wait behind their rush.
   if(e.kind===0&&n<3)e.hp=e.maxHp=2;
   if(world.map===1&&e.kind===1)e.speed*=1.22;
   if(world.map===2){e.speed*=e.kind===2?1.22:.95;e.driftSign=e.id%2?-1:1}
   if(world.map===3&&e.kind===3)e.speed*=1.13;
   if(e.elite)e.hp=e.maxHp=18+min(19,n*1.4);
 }
 e.cool=(e.kind===2?.24:.59)+random()*.43;e.wind=0;e.hurt=0;e.dash=0;e.age=0;e.vx=e.vy=0;
 world.foes.push(e);spark(e,hot,7,135);
}
function particle(b){
 let a=world.particles;if(a.length<(reduced?60:132))a.push(b);
}
function spark(o,c,k=6,v=136,angle=null){
 let n=reduced?min(3,k):k;
 for(let j=0;j<n;j++){
  const a=angle==null?random()*T:angle+(random()-.5)*2.4,u=(.35+.72*random())*v;
  let life=.13+random()*.24;
  particle({x:o.x,y:o.y,vx:cos(a)*u,vy:sin(a)*u,life,t:life,r:1.4+random()*2.3,c:j%4?c:white});
 }
}
function fx(x,y,c,r=.3,s=0){
 particle({x,y,c,t:r,life:r,vx:0,vy:0,r:0,label:s||null,ring:s?0:1});
}
function fire(x,y,a,s,c,dmg,enemy=false,life=1.28,r=3){
 const m=world;if(m.bullets.length>=110)return;
 m.bullets.push({x,y,vx:s*cos(a),vy:s*sin(a),dmg,enemy,life,r,c});
}
function target(x=p,limit=Infinity,clear=true){
 let best=null;
 for(const e of world.foes)if(!e.gone){
  const d=dist(e,x);if(d<limit&&(!clear||!blocked(x.x,x.y,e.x,e.y,1))){best=e;limit=d}
 }
 return best;
}
function addScore(pts){
 world.score+=pts;world.kills++;
 if(p.power<=0)p.charge=min(1,p.charge+.05);
 syncHud();
}
function zoom(o,crit){
 if(reduced||cin)return;
 const m=world,cx=(p.x+o.x)*.5,cy=(p.y+o.y)*.5;
 const mult=min(crit?1.63:1.52,m.w/(abs(p.x-o.x)+135),m.h/(abs(p.y-o.y)+172));
 if(mult<1.05)return;
 cin={x:cx,y:cy,a:(p.facing||1)*(crit?-.062:.052),age:0,life:crit?.47:.37,mult,crit};
}
function damage(e,amt,a,col,hard=false,eligible=true){
 if(e.gone||e.hp<=0)return;
 const crit=eligible&&p.critCD<=0&&world.kills>2&&random()<.12;
 if(crit){p.critCD=12.5;ds.crits=+ds.crits+1;amt*=2;zoom(e,true);hitSound(true);fx(e.x,e.y-24,gold,.61,'CRIT!')}
 e.hp-=amt;e.hurt=.17;e.vx+=cos(a)*(hard?135:46);e.vy+=sin(a)*(hard?135:46);
 spark(e,col,hard?8:3,hard?190:106,a);
 if(e.hp<=0){
   e.gone=true;if(splatter)mark(e,true);spark(e,e.elite?gold:col,e.elite?19:10,225);fx(e.x,e.y,col,.23);
   if(!crit&&(e.elite||world.kills%4===1))fx(e.x,e.y-20,white,.43,e.elite?'SMASH!':['ZAP!','POW!','KRAK!'][floor(random()*3)]);
   hitSound(e.elite||hard);addScore(e.elite?800:[85,130,145,205][e.kind]+world.wave*15);
   if(hard||e.elite){freeze=max(freeze,.035);shudder=.10}
 }else if(hard){hitSound(true);freeze=.022}
}
function takeHit(o){
 if(p.inv>0||p.hp<=0||state!=='play'||(p.power>0&&pow===0))return;
 p.hp--;p.inv=1.17;p.hurt=.24;shudder=.18;
 let a=dir(o,p);p.x+=cos(a)*15;p.y+=sin(a)*15;clampActor(p);
 tone(231,58,.26,'sawtooth',.29);spark(p,hot,11,155);syncHud();
 if(!p.hp)die();
}
function autoWeapon(dt){
 if(p.power>0&&pow===0)return;
 p.cd-=dt;
 // Give the approach time to read on a phone. The old all-deck range
 // vaporized scouts before they were ever on camera. A deliberate lock
 // still reaches beyond the automatic target radius.
 const reach=gun===2?105:yard?(gun===1?224:248):Infinity;
 const near=target(p,reach),nearest=near||target(p,yard&&gun!==2?reach:Infinity,false);
 let cover=world.pin;
 if(cover&&gun===2&&(yard?dist(p,cover)>=104+cover.r:dist(p,cover)>109+cover.r))cover=null;
 if(yard&&gun===2&&!near&&!cover)cover=world.obstacles.find(o=>o.kind==='gate'&&dist(o,p)<104+o.r);
 if(!cover&&!near&&nearest)cover=blocked(p.x,p.y,nearest.x,nearest.y,2);
 if(cover?.fixed||(yard&&gun!==2&&cover?.kind==='gate'&&cover!==world.pin))cover=null;
 if(cover||nearest){p.a=dir(p,cover||nearest);p.facing=cos(p.a)<0?-1:1}
 if(p.cd>0)return;
 if(gun===2){
  const danger=world.bullets.find(b=>b.enemy&&dist(p,b)<82);
  if(!near&&!danger&&(!cover||dist(p,cover)>109+cover.r))return;
  if(!cover&&!near&&danger)p.a=dir(p,danger);
  p.cd=.36;p.fire=1;world.arc=.215;world.arcAngle=p.a;
  for(let e of world.foes)if(!e.gone&&dist(p,e)<104+e.r&&!blocked(p.x,p.y,e.x,e.y)){
   const a=dir(p,e);if(cos(a-p.a)>-.45||dist(p,e)<51)damage(e,3.5,a,pink,true);
  }
  for(let o of world.obstacles)if(dist(p,o)<104+o.r&&cos(dir(p,o)-p.a)>-.45)breakCover(o,3);
  for(let b of world.bullets)if(b.enemy&&dist(p,b)<102){b.life=0;spark(b,pink,3)}
  tone(890,121,.2,'triangle',.7);tone(190,440,.10,'sine',.33);
 }else if(near||cover){
  p.cd=gun===1?.48:.185;p.fire=1;
  const r=16;
  for(let i=gun===1?-2:0;i<=(gun===1?2:0);i++){
   const a=p.a+.156*i;
   fire(p.x+cos(a)*r,p.y+sin(a)*r,a,gun?540:720,gun?gold:aqua,gun?1.16:1,false,gun?.63:2.2,gun?3.5:3);
  }
  if(gun===1){tone(196,40,.19,'triangle',.93);tone(560,155,.12,'sawtooth',.19)}
  else tone(1130,275,.096,'triangle',.43);
 }
}
function enemyTurn(e,dt){
 let m=world,d=dist(e,p),a=dir(e,p);
 e.age+=dt;e.hurt=max(0,e.hurt-dt);e.cool-=dt;
 if(e.dash>0){
   e.dash-=dt;e.x+=cos(e.a)*dt*365;e.y+=sin(e.a)*dt*365;
   if(clampActor(e))e.dash=0;
 }else if(e.wind>0){
   e.wind=min(1,e.wind+dt/(e.kind===1?.61:.69));
   if(e.wind>=1){
    if(e.kind===1)e.dash=min(.79,(d+44)/365);
    else {
      let n=e.elite?10:e.kind===3?7:yard&&e.kind===2?(m.wave>=2?3:2):m.map===2?3:m.map===1?2:1;
      const radial=e.kind===3;
      for(let j=0;j<n;j++){
       const ang=e.a+(radial?T*j/n:(j-(n-1)/2)*.20)+(yard&&e.elite&&e.salvo%2?PI/n:0);
       fire(e.x,e.y,ang,(e.kind===3?110:148)+min(56,m.wave*4),hot,1,true,4.4,5.4);
      }
      if(yard)e.salvo=(e.salvo||0)+1;
      tone(420,256,.13,'triangle',.35);
    }
    e.wind=0;e.cool=(e.kind===1?1.32:e.kind===3?1.87:1.34)+random()*.36;
   }
 }else{
   e.a=a;
   if(e.kind!==0&&e.cool<=0&&d<(e.kind===1?283:e.kind===3?282:465)&&!blocked(e.x,e.y,p.x,p.y,e.kind===1?e.r:1))e.wind=.001;
   let speed=e.speed;
   if(e.kind===2&&d<206&&!blocked(e.x,e.y,p.x,p.y,3)){a+=PI*(d<120?.88:.53)*(e.seed>5?1:-1);speed*=.87}
   else{
    const o=blocked(e.x,e.y,p.x,p.y,e.r+3);
    const waypoint=yard&&o&&d>e.r+p.r+7?yardPath(e):null;
    if(waypoint)a=dir(e,waypoint);
    else if(o&&dist(e,o)<o.r+e.r+46){
     let angle=dir(e,o);
     const sign=sin(a-angle)>=0?1:-1;
     a=angle+sign*(1.42-.35*sat((dist(e,o)-e.r-o.r)/32));
    }else if(e.kind===0)a+=.42*sin(e.seed+e.age*5);
    if(yard&&m.map===2&&!o&&d>130)a+=.49*e.driftSign*sin(e.age*2.7+e.seed);
   }
   e.x+=cos(a)*dt*speed;e.y+=sin(a)*dt*speed;
 }
 e.x+=e.vx*dt;e.y+=e.vy*dt;e.vx*=exp(-dt*8);e.vy*=exp(-dt*8);
 for(const b of m.foes)if(b!==e&&!b.gone)repel(e,b,(e.r+b.r)*.87);
 clampActor(e);if((!yard||e.age>.19)&&dist(e,p)<p.hitR+e.r*.89)takeHit(e);
}
function tickBullets(dt,foeDt){
 const m=world;
 for(const b of m.bullets){
  if(b.life<=0)continue;
  const step=b.enemy?foeDt:dt;
  b.life-=step;b.x+=b.vx*step;b.y+=b.vy*step;
  if(b.x<-8||b.y<0||b.x>m.w+8||b.y>m.h+8)b.life=0;
  else if(!b.echo&&m.obstacles.some(o=>dist(o,b)<o.r+b.r)){
   let o=m.obstacles.find(o=>dist(o,b)<o.r+b.r);b.life=0;breakCover(o,b.enemy?1:gun===1?2.6:b.dmg);
  }
  else if(b.enemy){
   if(dist(p,b)<p.hitR+b.r){
     if(!b.echo&&!(p.power>0&&pow===0)){b.life=0;takeHit(b)}
   }
  }else for(const e of m.foes)if(!e.gone&&dist(e,b)<e.r+b.r+1){
    b.life=0;damage(e,b.dmg,atan2(b.vy,b.vx),b.c);break;
  }
 }
 m.bullets=m.bullets.filter(b=>b.life>0);
}
function trigger(){
 if(state!=='play'||p.power>0||p.charge<1)return;
 p.charge=0;p.power=p.powMax;p.special=0;p.motion=0;p.turns=0;p.dodge=0;p.inv=max(.53,p.inv);
 superCut=reduced?0:.50;shudder=.09;freeze=reduced?0:.037;
 spark(p,colors[pow],16,170);fx(p.x,p.y,colors[pow],.36);syncHud();
 tone(102,815,.34,'triangle',.84);tone(184,72,.31,'sine',.54,.08);
 if(pow===0){p.gun=3;p.bait=.065;p.special=.32;p.nextCut=.56}
}
function echo(x,y,a,ttl=.27){
 if(reduced)return;let gs=world.ghosts;if(gs.length>10)gs.shift();
 gs.push({...p,x,y,a,life:ttl,t:ttl});
}
function drift(x,y){
 let u=p.x,v=p.y,a=p.a;
 p.x=x;p.y=y;clampActor(p);
 for(let k=0;k<5;k++)echo(u+(p.x-u)*k*.2,v+(p.y-v)*k*.2,a,.17+k*.031);
 world.beams.push({x:u,y:v,u:p.x,v:p.y,c:lilac,life:.15,t:.15});
}
function phantom(dt){
 const m=world;p.dodge-=dt;p.motion-=dt;
 if(yard&&p.lunge){
    const way=p.lunge,e=way.target;
    if(e.gone||p.power<dt){
      p.lunge=null;clampActor(p);return;
    }
    way.age+=dt;
    const f=sat(way.age/way.life),k=smooth(f),bend=sin(f*PI)*way.curve;
    const x=p.x,y=p.y,phase=way.a;
    p.x=way.x+(e.x-way.x-cos(phase)*way.stop)*k-sin(phase)*bend;
    p.y=way.y+(e.y-way.y-sin(phase)*way.stop)*k+cos(phase)*bend;
    clampedPoint(p);p.a=dir(p,e);p.motion=.19*(1-f);p.facing=cos(p.a)<0?-1:1;
    if(f>=way.trail){
      way.trail+=.18;echo(x,y,p.a,.21);
      m.beams.push({x,y,u:p.x,v:p.y,c:lilac,life:.11,t:.11});
    }
    if(f===1){p.lunge=null;clampActor(p);strikePhantom(e)}
    return;
 }
 // A Rift counter-volley makes even the first activation a bullet-time duel.
 // Summoned violet projectiles can only exist during Phantom Step.
 p.bait-=dt;
 if(p.bait<=0&&p.power>.69){
   p.bait=1.36;
   const mark=target(p,Infinity,false),a=mark?dir(p,mark):dir(p,{x:m.w/2+18,y:m.h*.42});
   let x=p.x+cos(a)*102,y=p.y+sin(a)*102;
   if(x<20||x>m.w-20||y<m.top||y>m.bottom-20){
     x=p.x-cos(a)*102;y=p.y-sin(a)*102;
   }
   const angle=dir({x,y},p);
   for(const k of [-1,0,1]){
    fire(x,y,angle+.18*k,330,lilac,0,true,.74,5);
    let bolt=m.bullets.at(-1);if(bolt&&bolt.dmg===0)bolt.echo=true;
   }
   fx(x,y,lilac,.24);
 }
 const hostile=m.bullets.find(b=>b.enemy&&b.life>0&&dist(p,b)<68&&((p.x-b.x)*b.vx+(p.y-b.y)*b.vy)>0);
 if(hostile&&p.dodge<=0){
   const a=atan2(hostile.vy,hostile.vx)+PI*.5;
   const sign=(m.w*.5-p.x)*cos(a)+(m.h*.55-p.y)*sin(a)<0?-1:1;
   let px=p.x,py=p.y;p.a=dir(p,hostile);
   drift(px+cos(a)*sign*71,py+sin(a)*sign*71);
   if(hypot(p.x-px,p.y-py)<34)drift(px-cos(a)*sign*60,py-sin(a)*sign*60);
   p.dodge=.62;p.motion=.19;p.special=max(p.special,.19);ds.dodges=+ds.dodges+1;
   fx(px,py-32,lilac,.38,'SLIP!');tone(500,1510,.16,'sine',.35);
   if(!protection){zoom(hostile,false);protection=1.7}
   return;
 }
 if(p.special>0||p.motion>0)return;
 const e=target(p,Infinity,false);if(!e)return;
 if(yard&&!reduced&&dist(p,e)>145&&p.power>.32){
   p.lunge={x:p.x,y:p.y,a:dir(p,e),age:0,life:clip(dist(p,e)/2250,.12,.27),
    trail:0,stop:e.r+p.r,curve:(p.turns%2?-1:1)*min(43,dist(p,e)*.11),target:e};
   return;
 }
 strikePhantom(e);
}
function strikePhantom(e){
 const m=world;
 let a=dir(p,e)+(p.turns%2===0?.55:-.55),d=e.r+p.r*.94;
 drift(e.x-d*cos(a),e.y-d*sin(a));
 if(dist(p,e)>70)drift(e.x+d*cos(a),e.y+d*sin(a));
 p.a=dir(p,e);p.facing=cos(p.a)<0?-1:1;p.moveType=p.turns%3;p.fire=1;
 if(!protection&&p.turns%3===0){zoom(e,false);protection=1.6}
 p.special=yard?.31:.41;p.turns++;
 m.arc=.18;m.arcAngle=p.a;m.arcColor=lilac;
 damage(e,2.9,p.a,lilac,true);
 for(let b of m.foes)if(b!==e&&!b.gone&&dist(p,b)<67)damage(b,1.5,dir(p,b),lilac,true,false);
 tone(360,77,.105,'triangle',.8);
}
function flyer(i){
 const a=world.time*2.6+i*T/3;
 return {x:p.x+cos(a)*55,y:p.y+sin(a)*46-6};
}
function superTick(dt){
 if(p.power<=0){p.charge=min(1,p.charge+dt*.065);return;}
 p.power=max(0,p.power-dt);p.special-=dt;
 if(!p.power){if(p.lunge){p.lunge=null;clampActor(p)}world.bullets=world.bullets.filter(b=>!b.echo);p.gun=gun;p.inv=max(.6,p.inv);p.cd=0;p.fire=0;fx(p.x,p.y,colors[pow]);return}
 if(pow===0)phantom(dt);
 else if(pow===1&&p.special<=0){
   const sorted=world.foes.filter(e=>!e.gone).sort((a,b)=>dist(p,a)-dist(p,b));
   if(!sorted.length)return;
   p.special=.115;
   for(let i=0;i<3;i++){
    const e=sorted[i],a=e?dir(p,e):dir(p,sorted[0])+(i===1?-.51:.51);
    let x=e?e.x:p.x+cos(a)*max(world.w,world.h),y=e?e.y:p.y+sin(a)*max(world.w,world.h);
    world.beams.push({x:p.x,y:p.y,u:x,v:y,life:.14,t:.14});
    const o=blocked(p.x,p.y,x,y,0);if(o)breakCover(o,1.5);
    if(e)damage(e,1.05,a,colors[pow],false,false);
   }
   tone(814,602,.128,'sine',.27)
 }else if(pow===2&&p.special<=0){
   p.special=.34;
   for(let i=0;i<3;i++){
    let pos=flyer(i),e=target(pos,Infinity,true);
    if(e)fire(pos.x,pos.y,dir(pos,e),630,acid,1.28,false,1.8,3.3)
   }
   if(world.foes.length)tone(620,325,.16,'triangle',.45);
 }
}
function hazardTick(dt){
 let m=world;
 if(yard&&m.map)return tripHazard(m,dt);
 if(m.inter>0){m.hazard=null;return}
 m.nextHaz-=dt;
 if(!m.hazard&&m.nextHaz<0){
   const z={x:p.x,y:p.y,age:0,wait:1.25,life:[.46,.76,.71,1.28][m.map],a:random()*T};
   if(m.map===0){z.x=yard?z.x:clip(z.x,63,m.w-63);z.a=(m.wave%2?1:-1)*.23}
   if(m.map===3){z.x=m.w*.5;z.y=m.h*.5;z.a=dir(z,p)-.44}
   m.hazard=z;
   tone(262,261,.28,'triangle',.34);tone(262,261,.23,'triangle',.34,.23);
 }
 const z=m.hazard;if(!z)return;
 z.age+=dt;const t=(z.age-z.wait)/z.life;
 if(t>=1){m.hazard=null;m.nextHaz=max(2.3,5-m.wave*.27);return}
 z.rot=z.a+max(0,t)*1.41;z.pos=(m.w+166)*t-83;
 const impact=m.map===0?abs(p.x-z.x-(p.y-z.y)*z.a)<22:
  m.map===1?(abs(p.x-z.pos)<59&&abs(p.y-z.y)<32):m.map===2?dist(z,p)<66:
  abs(cos(z.rot)*(p.y-z.y)-sin(z.rot)*(p.x-z.x))<18;
 if(t>=0&&impact)takeHit(z);
}
function run(dt){
 const m=world;
 if(protection>0)protection=max(0,protection-dt);
 if(cin){cin.age+=dt;if(cin.age>=cin.life)cin=null}
 if(freeze>0){freeze-=dt;return}
 if(superCut>0)superCut=max(0,superCut-dt);
 const real=dt;
 dt*=superCut>.15?.21:cin&&cin.age<cin.life*.63?.34:1;
 if(yard&&m.buff>0&&m.inter<=0){
   m.buff=max(0,m.buff-dt);
   if(!m.buff)ds.boost='off';
 }
 const slowTide=yard&&m.map===2&&m.buff>0;
 const enemyDt=(p.power>0&&pow===0?.56:1)*(slowTide?.48:1)*dt;
 m.time+=dt;m.clock+=enemyDt;
 m.marks=m.marks.filter(b=>(b.t-=dt)>0);
 for(let o of m.obstacles)o.hurt=max(0,o.hurt-dt*5.7);
 if((m.pinTime-=dt)<=0)m.pin=null;
 shudder=max(0,shudder-real);p.critCD-=dt;p.inv=max(0,p.inv-dt);p.hurt=max(0,p.hurt-dt);
 p.fire=max(0,p.fire-dt*6);m.arc=max(0,m.arc-dt);if(!m.arc)m.arcColor=null;
 let x=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
 let y=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
 if(stick){x+=stick.dx/38;y+=stick.dy/38}
 else if(!keys.size){x=input.x;y=input.y}
 if(yard&&(x||y))[x,y]=yardMove(x,y);
 const length=hypot(x,y),move=min(length,1);
 const previousX=p.x,previousY=p.y;
 p.move=move;if(move>.05&&!p.lunge){wasMoving=true;p.x+=x/max(1,length)*dt*237;p.y+=y/max(1,length)*dt*237;
 if(!m.foes.length){p.a=atan2(y,x);p.facing=x<0?-1:1}clampActor(p)}
 setMoving(previousX!==p.x||previousY!==p.y);
 if(yard&&m.cell)yardPickup();
 if(m.inter>0){m.inter-=dt;if(m.inter<=0){m.wave++;m.nextHaz=yard&&m.map?(m.map===3&&m.buff>0?0:1.9):3.3;beginWave()}}
 else {
   const limit=min(14,4+m.wave);
   for(const e of m.queue){
    if(m.foes.length>=limit)break;
    let old=e.delay;e.delay-=slowTide?enemyDt/.48:enemyDt;
    if(old>0&&e.delay<=0&&dist(e,p)<(yard?175:132))placeEnemy(e,m.foes.length);
    if(e.delay<-.8&&!e.in){e.in=true;spawn(e)}
   }
   m.queue=m.queue.filter(e=>!e.in);
 }
 superTick(dt);autoWeapon(dt);
 for(let e of m.foes)if(!e.gone)enemyTurn(e,enemyDt);
 tickBullets(dt,enemyDt);hazardTick(enemyDt);
 m.foes=m.foes.filter(e=>!e.gone);
 if(state!=='play')return;
 if(!m.foes.length&&!m.queue.length&&m.inter<=0){
   if(yard&&m.wave%3===0&&m.breached&&!m.cell){
      const [,x,y]=(trips[m.map]?.props||yardProps)[0];m.cell={x,y,r:17};ds.gate='open';spark(m.cell,acid,12,155);
   }
   m.inter=1.82;p.hp=min(5,p.hp+1);m.bullets=[];p.charge=min(1,p.charge+.2);cue={s:'WAVE CLEAR',age:0,life:1.48};chime();
 }
 if(cue){cue.age+=dt;if(cue.age>=cue.life)cue=null}
 for(const b of m.particles){b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=exp(-3*dt);b.vy*=exp(-3*dt)}
 m.particles=m.particles.filter(b=>b.t>0);
 m.ghosts=m.ghosts.filter(b=>(b.t-=dt)>0);
 m.beams=m.beams.filter(b=>(b.t-=dt)>0);
 if(p.charge===1&&!p.power&&ds.super==='charging')chime();
 syncHud();
}
function write(id,value){let b=$(id),s=String(value);if(b.textContent!==s)b.textContent=s}
function syncHud(){
 const m=world;
 if(ds.hp!==String(p.hp)){
  ds.hp=p.hp;[...$('hp').children].forEach((v,i)=>v.classList.toggle('off',i>=p.hp));
  $('hp').setAttribute('aria-label',p.hp+' of 5 hearts');
 }
 if(ds.kills!==String(m.kills))ds.kills=m.kills;
 if(ds.wave!==String(m.wave))ds.wave=m.wave;
 if(yard&&m.map)write('map',m.buff>0?trips[m.map].buffName+' · '+Math.ceil(m.buff)+'s':m.assault||m.mapName);
 write('score',m.score.toLocaleString('en-US'));write('round','Wave '+m.wave);
 let status=p.power>0?'active':p.charge<1?'charging':'ready';
 if(status!==ds.super){ds.super=status;$('super').disabled=status!=='ready'}
 const pct=floor((p.power>0?p.power/p.powMax:p.charge)*100)+'%';
 if(p.lastPct!==pct){$('super').style.setProperty('--pct',pct);p.lastPct=pct}
 write('powerStatus',status==='active'?Math.ceil(p.power)+'s':status==='charging'?pct:input.type==='gamepad'?'A/✕':input.type==='touch'?'Ready':'Space');
}
function exit(reason){
 if(ending)return;
 ending=true;setState('exit');shutAudio();
 if(embedded)post('rv-rift-exit',reason);
 else location.href='../index.html';
}
function die(){
 if(state!=='play')return;
 p.hp=0;syncHud();deathTimer=2.75;
 setState('death');sound(false);
 write('pauseTitle','Rift closed');write('summary','Wave '+world.wave+' • '+world.kills+' cleared • '+world.score.toLocaleString('en-US')+' pts');
 write('guide',embedded?'Returning to Rhythm Void…':yard?'Try another loadout.':'Try another destination.');$('resume').hidden=embedded;write('resume','Play again');
 $('exit').focus({preventScroll:true});
}
function pause(){
 if(!['play','portal'].includes(state))return;
 pausedFrom=state;setState('pause');sound(false);write('pauseTitle','Paused');
 write('summary','Wave '+world.wave+' • '+world.score.toLocaleString('en-US')+' pts');
 pauseGuide();
 $('resume').hidden=false;write('resume','Resume');$('resume').focus({preventScroll:true});
}
function pauseGuide(){
 write('guide',weapons[gun]+' + '+powers[pow]+'. '+(yard&&world.map?tripGuide(world):yard?
   (world.cell?'Collect the mint cell in the north gap to refill your power.':!world.breached?
   (gun===2?'Move close and cut the gold lock.':input.type==='touch'?'Tap the gold lock to open the shortcut.':actionKey()+' targets the gold lock.'):'Use the reactor hubs for cover.')+
   ' Sidestep the red tether.':maps[world.map].hint+(input.type==='touch'?' Tap cover to break it.':' '+actionKey()+' targets the nearest cover.')));
}
function resume(){
 if(state==='death'&&!embedded){freshLoadout();return}
 if(state!=='pause')return;
 setState(pausedFrom);lastFrame=0;sound(true);canvas.focus({preventScroll:true});
}
// Keyboard, touch and standard gamepads share one simulation input. Focus is
// handed over by the host AFTER its loading curtain ceases to be inert.
const input={
 type:touch?'touch':'keyboard',controller:typeof navigator.getGamepads==='function'?'waiting':'unavailable',
 x:0,y:0,active:-1,pads:new Map(),next:0,serial:0,dir:'',nextDir:0,
 arm:false,suspended:false,waitStart:false,moving:false,menuKeys:new Set()
};
ds.input=input.type;ds.controller=input.controller;
const actionKey=()=>input.type==='gamepad'?'X/□':input.type==='keyboard'?'F':'';
const steerCue=()=>input.type==='gamepad'?'LEFT STICK OR D-PAD':input.type==='keyboard'?'WASD OR ARROWS':'DRAG TO MOVE';
function inputHelp(){
 const pad=input.type==='gamepad',key=input.type==='keyboard';
 const connected=input.controller==='ready';
 const hint=$('inputHelp');
 hint.hidden=!pad&&!key&&!connected;
 const text=pad?'Stick / D-pad to move  ·  A/✕ select  ·  Menu launch':
   key?'Arrows to navigate  ·  Enter select  ·  Esc back':'Controller ready  ·  Use the stick or D-pad';
 write('inputHelp',text);
 const moves=pad?'Stick / D-pad move  ·  A/✕ power  ·  X/□ target  ·  Menu pause':
   key?'WASD / arrows move  ·  Space power  ·  F target  ·  Esc pause':'Drag to move. Tap your power to use it.';
 write('pauseControls',moves);
 if(state==='loadout'){
   if(yard)setRunLabels();
   else if(ds.renderer!=='fallback')setHelp();
 }
 if(state==='pause'&&$('guide').textContent!==interrupted)pauseGuide();
}
function method(name){
 if(input.type===name)return;
 input.type=ds.input=name;inputHelp();
}
function focusTarget(){
 if(state==='loadout')return $('start');
 if(state==='pause')return $('resume');
 if(state==='death')return $('exit');
 return canvas;
}
function panel(){
 if(state==='loadout')return $('loadout');
 if(state==='pause'||state==='death')return $('dialog');
 return null;
}
function ownControl(){
 const box=panel(),a=document.activeElement;
 return box&&a&&a!==box&&box.contains?.(a)&&!a.disabled&&a.matches?.('button,summary')?a:null;
}
function takeFocus(){
 if(ending||document.hidden)return;
 input.suspended=false;input.next=0;
 if(ownControl())return;
 const target=focusTarget();
 if(target.disabled){input.waitStart=true;return}
 input.waitStart=false;
 target.focus({preventScroll:true});
}
function setMoving(flag){
 if(input.moving===flag)return;
 input.moving=flag;ds.moving=flag?'yes':'no';
 if(flag&&ds.moved==='no')ds.moved='yes';
}
function releaseInputs(){
 if(stick)try{canvas.releasePointerCapture?.(stick.id)}catch{}
 keys.clear();input.menuKeys.clear();input.nextDir=0;stick=null;input.arm=!!(input.x||input.y);input.x=input.y=0;input.dir='';setMoving(false);
}
function loseFocus(){
 releaseInputs();input.suspended=true;input.pads.clear();input.active=-1;
}
function focusMenu(direction){
 const box=panel();if(!box)return;
 const list=[];
 for(const el of box.querySelectorAll('button,summary')){
   if(el.disabled||el.hidden)continue;
   const b=el.getBoundingClientRect();if(!b.width||!b.height)continue;
   list.push({el,x:b.left+b.width/2,y:b.top+b.height/2,w:b.width,h:b.height});
 }
 if(!list.length)return;
 let from=list.findIndex(it=>it.el===document.activeElement);
 if(from<0)from=list.findIndex(it=>it.el===focusTarget());
 const base=list[from]||list[0],x=direction==='left'?-1:direction==='right'?1:0,y=direction==='up'?-1:direction==='down'?1:0;
 let dest=null,best=Infinity;
 // Resolve actual button rectangles only when navigating. The card deck
 // switches between 2 and 4 columns, with or without a wardrobe drawer.
 if(x||y)for(const item of list){
   const major=x?(item.x-base.x)*x:(item.y-base.y)*y;
   if(major<5)continue;
   const lateral=x?abs(item.y-base.y):abs(item.x-base.x);
   const gap=x?lateral-(item.h+base.h)*.5:lateral-(item.w+base.w)*.5;
   const score=major+lateral*.28+max(0,gap)*2.4;
   if(score<best){best=score;dest=item}
 }
 const backwards=x<0||y<0||direction==='prev';
 if(!dest)dest=list[(max(0,from)+(backwards?-1:1)+list.length)%list.length];
 dest.el.focus({preventScroll:true});
 dest.el.scrollIntoView?.({block:'nearest',inline:'nearest',behavior:'instant'});
}
function menuAccept(){
 const el=ownControl()||focusTarget();
 if(!el.disabled&&!el.hidden)el.click();
}
function togglePause(){
 if(state==='pause')resume();else if(state==='portal'||state==='play')pause();
}
function goBack(){
 if(state==='loadout')exit('exit');
 else if(state==='death')exit('death');
 else togglePause();
}
function aimCover(){
 if(state!=='play')return;
 let best=null,range=Infinity;
 for(const o of world.obstacles){
   if(o.fixed)continue;
   if(o.kind==='gate'){best=o;break}
   const d=dist(o,p);if(d<range){range=d;best=o}
 }
 pinCover(best);
}
const keyDir={w:'up',a:'left',s:'down',d:'right',arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right'};
function keyName(e){
 const c=String(e.code||'').toLowerCase();
 if(/^key[wasdefp]$/.test(c))return c[3];
 if(c==='numpadenter')return 'enter';
 if(/^(arrow(up|down|left|right)|space|escape|enter|tab)$/.test(c))return c;
 const k=String(e.key||'').toLowerCase();
 return k===' '||k==='spacebar'?'space':k==='esc'?'escape':k;
}
function keyInput(e,down,relayed=false){
 const k=keyName(e);
 if(!down){keys.delete(k);input.menuKeys.delete(k);return}
 if(ending||document.hidden||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName))return;
 const direction=Object.hasOwn(keyDir,k)&&keyDir[k];
 if(!direction&&!['escape','p','enter','space','tab','f','e'].includes(k))return;
 input.suspended=false;
 if(relayed)takeFocus();
 method('keyboard');
 if(k==='tab')return; // real document tab order & native controls
 const eat=()=>e.preventDefault?.();
 if(k==='escape'||k==='p'){
   eat();if(!e.repeat){if(k==='escape')goBack();else togglePause()}return;
 }
 if(panel()){
   if(direction){
     // A key held during play must not scroll the pause sheet to Exit.
     eat();if(e.repeat&&!input.menuKeys.has(k))return;
     input.menuKeys.add(k);
     if(!e.repeat||clock>=input.nextDir){focusMenu(direction);input.nextDir=clock+.095}
   }else if(k==='enter'||k==='space'){
     if(e.repeat){eat();return}
     // Native Enter and Space also activate summary elements and switches.
     if(!relayed&&ownControl()&&e.target===document.activeElement)return;
     eat();menuAccept();
   }
   return;
 }
 if(direction){
   eat();if(!e.repeat||keys.has(k))keys.add(k);return;
 }
 if(k==='space'||k==='e'||k==='f'){
   eat();if(state==='play'&&!e.repeat){if(k==='f')aimCover();else trigger()}
 }
}
function padPressed(buttons,i){
 const b=buttons[i];return b===1||b===true||!!b?.pressed||b?.value>.5;
}
function padStatus(label){
 if(label===input.controller)return;
 input.controller=ds.controller=label;inputHelp();
}
function unplug(){
 input.active=-1;input.x=input.y=0;input.arm=false;input.dir='';
 if(input.type==='gamepad'){
   method(touch?'touch':'keyboard');
   if(state==='play'||state==='portal')pause();
 }
}
function pollPad(){
 if(input.suspended||document.hidden||clock<input.next||input.controller==='unavailable')return;
 let pads;
 try{pads=navigator.getGamepads()}catch{
   unplug();padStatus('unavailable');return;
 }
 const serial=++input.serial;
 let count=0;
 for(let i=0;i<(pads?.length||0);i++){
   const pad=pads[i];if(!pad||pad.connected===false||!pad.buttons||!pad.axes)continue;
   if(pad.mapping!=='standard'&&(pad.mapping||pad.buttons.length<10||pad.axes.length<2))continue;
   count++;
   const buttons=pad.buttons;
   let bits=0;
   for(let b=0;b<16;b++)if(padPressed(buttons,b))bits|=1<<b;
   let x=Number(!!(bits&32768))-Number(!!(bits&16384)),y=Number(!!(bits&8192))-Number(!!(bits&4096));
   if(!x&&!y){
     x=Number(pad.axes[0])||0;y=Number(pad.axes[1])||0;
     const r=hypot(x,y),gain=r>.19?sat((r-.19)/.79)/r:0;
     x*=gain;y*=gain;
   }
   const move=!!(x||y);
   let rec=input.pads.get(i);
   if(!rec){
     // A held button that opened the iframe must not also start a run.
     rec={bits,hold:move};input.pads.set(i,rec);
   }
   if(!move)rec.hold=false;
   rec.edge=bits&~rec.bits;rec.bits=bits;rec.serial=serial;
   rec.x=rec.hold?0:x;rec.y=rec.hold?0:y;
   if(rec.edge||((rec.x||rec.y)&&!rec.moving))input.active=i;
   rec.moving=!!(rec.x||rec.y);
 }
 if(input.pads.size!==count)for(const [idx,rec] of input.pads)if(rec.serial!==serial)input.pads.delete(idx);
 const active=input.pads.get(input.active);
 if(input.active>=0&&active?.serial!==serial)unplug();
 padStatus(count?'ready':'waiting');
 if(!count){input.next=clock+.24;return}
 if(!active||active.serial!==serial){input.arm=false;return}
 const {edge,x,y}=active;
 if(edge||(x||y)&&!stick&&!keys.size)method('gamepad');
 if(edge&512){
   if(state==='loadout'&&!$('start').disabled)start();else togglePause();
   return;
 }
 if(edge&2){goBack();return}
 if(panel()){
   const dir=abs(x)<.44&&abs(y)<.44?'':abs(x)>abs(y)?(x>0?'right':'left'):(y>0?'down':'up');
   if(!dir){input.arm=false;input.dir=''}
   if(edge&48)focusMenu(edge&16?'prev':'next');
   else if(!input.arm&&dir&&(dir!==input.dir||clock>=input.nextDir)){
     input.nextDir=clock+(dir===input.dir ? .15 : .37);input.dir=dir;focusMenu(dir);
   }
   if(edge&1)menuAccept();
   return;
 }
 input.x=x;input.y=y;
 if(state==='play'){
   if(edge&1)trigger();
   if(edge&4)aimCover();
 }
}
// A direct arena lives beyond a navigation when the browser freezes it in
// its back/forward cache. Keep exactly one RAF owner; never re-bind listeners.
let frameId=null,parked=false;
function scheduleFrame(){
 if(frameId===null&&!parked&&!ending)frameId=requestAnimationFrame(tick);
}
function parkPage(){
 parked=true;
 if(frameId!==null){window.cancelAnimationFrame?.(frameId);frameId=null}
 loseFocus();
 if(!ending)pause();
}
function foreground(){
 if(parked||ending||document.hidden)return;
 input.suspended=false;input.next=0;
 // In an embedded run the host owns the initial focus transfer, not an
 // invisible document beneath its curtain or another active dialog.
 if(!embedded||document.hasFocus?.())takeFocus();
}
function freshLoadout(){
 ending=false;pausedFrom=null;transition=deathTimer=lastFrame=0;
 world=p=focus=cin=cue=null;protection=freeze=shudder=superCut=0;
 wasMoving=false;lastDraw=menuTime=-1;
 loseFocus();setState('loadout');
 ds.moved=ds.moving='no';
 for(const name of ['boost','gate','cover','super','hp','kills','wave','dodges','crits','assault','map'])delete ds[name];
 fit();
 if(wantsYard&&!yard&&ds.renderer==='loading')initYard();
 inputHelp();foreground();
}
function restorePage(e){
 if(!parked&&!e.persisted)return;
 parked=false;lastFrame=0;
 if(ending){
   if(embedded)return; // the host is already dismissing that frame
   freshLoadout();
 }else{
   // A suspended live wave resumes only after an explicit Resume gesture.
   loseFocus();pause();foreground();
 }
 scheduleFrame();
}
function bindInput(){
 inputHelp();
 window.addEventListener('keydown',e=>keyInput(e,true));
 window.addEventListener('keyup',e=>keyInput(e,false));
 window.addEventListener('blur',loseFocus);
 window.addEventListener('focus',foreground);
 window.addEventListener('pagehide',parkPage);
 window.addEventListener('pageshow',restorePage);
 window.addEventListener('gamepadconnected',()=>{input.next=0});
 window.addEventListener('gamepaddisconnected',e=>{
   input.pads.delete(e.gamepad.index);input.next=0;
   if(input.active===e.gamepad.index)unplug();
 });
 document.addEventListener('pointerdown',e=>{
   input.suspended=false;
   if(e.pointerType==='touch'||e.pointerType==='pen')method('touch');
 },true);
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){loseFocus();pause()}else foreground()
 });
 window.addEventListener('message',e=>{
   if(!embedded||e.source!==parent||e.origin!==location.origin||ending)return;
   const d=e.data;
   if(d?.type==='rv-rift-pause'){releaseInputs();pause()}
   else if(d?.type==='rv-rift-focus')takeFocus();
   else if(d?.type==='rv-rift-key'&&typeof d.down==='boolean')keyInput(d,d.down,true);
 });
}

function bind(){
 inkMode();document.querySelectorAll('.splatter').forEach(b=>b.onclick=()=>inkMode(true));
 $('start').onclick=start;$('back').onclick=()=>exit('exit');$('exit').onclick=()=>exit(state==='death'?'death':'exit');
 $('resume').onclick=resume;$('pause').onclick=pause;$('super').onclick=trigger;
 document.querySelectorAll('.sound').forEach(b=>b.onclick=()=>{
   mute=!mute;
   if(!mute&&!fxEnabled&&!(musicEnabled&&level)){fxEnabled=true;if(level)musicEnabled=true}
   syncAudio();sound(state==='play'||state==='portal');
 });
 for(let key of ['gun','power'])document.querySelectorAll('button[data-'+key+']').forEach(b=>b.onclick=()=>choose(key,+b.dataset[key]));
 const point=e=>{const a=canvas.getBoundingClientRect();if(yard)return {x:e.clientX-a.left,y:e.clientY-a.top};return {x:(e.clientX-a.left)*world.w/a.width,y:(e.clientY-a.top)*world.h/a.height}};
 canvas.addEventListener('pointerdown',e=>{
  if(state!=='play'||stick||e.button>0)return;
  const loc=point(e);
  const chosen=yard?yardSelect(loc):world.obstacles.find(o=>dist(o,loc)<o.r+12);
  if(chosen&&!yard)pinCover(chosen);
  stick={...loc,dx:0,dy:0,id:e.pointerId,pending:yard?chosen:null};
  try{canvas.setPointerCapture(e.pointerId)}catch{}
  e.preventDefault();
 });
 canvas.addEventListener('pointermove',e=>{
  if(stick&&e.pointerId===stick.id){const pt=point(e);let x=pt.x-stick.x,y=pt.y-stick.y,L=hypot(x,y),s=min(1,47/(L||1));
    if(L>9)stick.pending=null;
    stick.dx=x*s;stick.dy=y*s;
    if(L>47){stick.x=pt.x-stick.dx;stick.y=pt.y-stick.dy}
    e.preventDefault();
  }
 });
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{if(stick?.id===e.pointerId){
   if(ev==='pointerup'&&stick.pending?.hp>0&&state==='play')pinCover(stick.pending);
   stick=null;
  }});
 bindInput();
 window.addEventListener('resize',fit);
}
function runningLines(w,h,cx,cy,q,c){
 if(reduced||q<=.001)return;
 const s=min(w,h);
 g.save();
 for(let i=0;i<62;i++){
  const r=(.38+hash(i+74)*.45)*s,a=T*hash(i*1.859+1),k=r+hash(i+63)*.62*s;
  g.globalAlpha=q*(.24+.63*hash(i*3+14));
  line(cx+r*cos(a),cy+r*sin(a),cx+k*cos(a),cy+k*sin(a),i%4===0?c:white,i%5===1?3:.9);
 }
 g.restore();
}
function drawPortal(){
 const m=world,w=yard?viewW:m.w,h=yard?viewH:m.h,s=min(w,h),t=transition;
 const logo=maps[m.map].name.toUpperCase();
 const fade=smooth((t-1.55)/.31);
 if(reduced){g.save();g.globalAlpha=1-fade;caption(logo,w/2,h*.32,37,white,0,.2,w-32);g.restore();return}
 const entry=smooth(t/.76),R=20+entry*hypot(w*.53,h*.53);
 g.save();g.translate(w*.5,h*.53);
 g.fillStyle=K;g.beginPath();g.rect(-w,-h,w*2,h*2);g.arc(0,0,R,0,T,true);g.fill('evenodd');
 for(let i=0;i<4;i++)arc(0,0,R+7*i,[gold,white,lilac,pink][i],9-i*1.5,1.5*i+entry*2,1.5*i+entry*2+5.1);
 g.restore();
 runningLines(w,h,w*.5,h*.53,1-smooth((t-.47)/.43),lilac);
 if(t<1.05){
   const size=1+4.1*(1-smooth((t-.18)/.84));
   g.save();if(yard)g.globalAlpha=1-smooth((t-.26)/.54);g.translate(yard?w/2:p.x,yard?h*.53:p.y);g.rotate(-.22*(size-1));A.hero(g,{...p,x:0,y:0,r:p.r*size},t);g.restore();
 }
 g.save();g.globalAlpha=1-fade;
 const alpha=smooth((t-.31)/.32),x=w*.5-(1-alpha)*w+fade*w;
 g.translate(x,h*.285);g.rotate(-.05);
 poly([-w*.5,26,-w*.49,-19,w*.5,-27,w*.5,28,w*.13,37,-w*.48,28],K);
 poly([-w*.5,-20,w*.50,-33,w*.5,-23,-w*.5,-16],maps[m.map].color);
 caption(logo,0,0,clip(w/15,23,46),white,0,.12,w*.91);
 caption('WAVE 01',0,-42,20,maps[m.map].color);g.restore();
 g.save();g.globalAlpha=alpha*(1-fade);
 caption(yard?(trips[m.map]?.hazHint||'Sidestep the red tether.'):maps[m.map].hint,w*.5,h*.72,18,white,0,.27,w*.92);
 g.restore();
}
function danger(){
 const m=world,z=m.hazard;if(!z)return;
 const on=z.age>=z.wait,t=sat(z.age/z.wait);
 g.save();
 if(m.map===2){
   dot(z.x,z.y,54,on?'#ff504e94':'#ff2d4b34');arc(z.x,z.y,55,hot,on?5:2.6);
   arc(z.x,z.y,64-60*t,white,1.5);
   if(on)for(let k=0;k<16;k++){let q=(k*.68+m.time*1.2)%1;arc(z.x+cos(k*33)*42*q,z.y-q*86,3+9*q,white,1)}
   else caption('!',z.x,z.y,32,gold);
 }else{
   let x=z.x,y=z.y,a=0,r=20;
   if(m.map===0)a=atan2(1,z.a);
   if(m.map===1)x=m.w/2,r=41;
   if(m.map===3)a=z.rot,r=16;
   g.translate(x,y);g.rotate(a);const L=m.w+m.h;
   g.fillStyle=on?'#ff323e83':'#fe344338';g.fillRect(-L,-r/2,2*L,r);
   if(on&&m.map!==1){
    line(-L,0,L,0,hot,r*.59);line(-L,0,L,0,white,r*.28)
   }else{
    g.setLineDash([11,9]);g.lineDashOffset=15-30*t;
    line(-L,-r/2,L,-r/2,hot,2);line(-L,r/2,L,r/2,hot,2);
    if(on&&m.map===1){
     g.translate(z.pos-m.w/2,0);
     poly([-100,-4,0,-11,0,11,-100,7],'#ffde718c');
     poly([-48,-15,27,-15,48,-7,48,10,27,16,-48,16],K);
     poly([-38,-12,25,-12,45,-4,45,8,25,12,-38,12],hot);
     poly([-30,-9,32,-9,38,-2,38,7,-30,7],'#56164e');line(-25,-6,16,-6,gold,3);line(34,-5,34,5,aqua,3);
    }else{g.setLineDash([]);caption('!',-38,0,24,gold,-a)}
   }
 }
 g.restore();
}
function enemyCues(){
 let m=world;
 for(const e of m.queue){
  if(e.delay>0)continue;
  const t=sat(-e.delay/.8),r=e.r*(2.17-1.05*t),a=t*1.2;
  dot(e.x,e.y,r,'#f03e6526');for(let i=0;i<4;i++)arc(e.x,e.y,r,hot,2.4,a+i*PI/2,a+i*PI/2+1.13);
  caption('!',e.x,e.y,17,white);
 }
 for(const e of m.foes){
  if(!e.wind)continue;
  let l=e.kind===1?280:125;
  if(e.kind===3){arc(e.x,e.y,e.r+7+12*e.wind,hot,1.25);continue}
  g.save();g.globalAlpha=.45+e.wind*.54;
  g.setLineDash([5,6]);line(e.x,e.y,e.x+l*cos(e.a),e.y+l*sin(e.a),hot,e.kind===1?2.5:1.5);
  g.setLineDash([]);dot(e.x+cos(e.a)*e.r,e.y+sin(e.a)*e.r,2+4*e.wind,white);g.restore();
 }
}
// Flight of the three wedges is purely visual. The original strike resolves
// immediately in superTick, including its cover test and damage.
function spikePose(b){
 const dx=b.u-b.x,dy=b.v-b.y,d=hypot(dx,dy)||1,u=dx/d,v=dy/d;
 const reach=min(220,d),start=min(59,reach),length=min(46,reach*.63);
 const k=reduced?.72:smooth((1-b.t/b.life)*1.28),travel=start+(reach-start)*k;
 const x=b.x+u*travel,y=b.y+v*travel;
 const point=(back,side)=>[x-length*(back*u+side*v),y-length*(back*v-side*u)];
 return {tip:[x,y],ridge:point(.72,0),left:point(1,-.31),right:point(1,.31)};
}
function lashes(){
 let m=world;
 // The .14 s tracers overlap slightly. Draw the newest volley only.
 for(let i=pow===1?max(0,m.beams.length-3):0;i<m.beams.length;i++){
  const b=m.beams[i];
  g.save();g.globalAlpha=sat(b.t/b.life*1.6);
  if(pow===1){
   const {tip,ridge,left,right}=spikePose(b);
   poly([...tip,...left,...right],'#14111f');
   poly([...tip,...left,...ridge],'#463544');
   poly([...left,...ridge,...right],'#857788');
   line(...left,...right,'#d8c3c3',1.4);
   line(...left,...tip,'#e46a38',1.1);line(...right,...tip,'#b93525',1.1);
   line(...ridge,...tip,'#ff5b22',2.8);line(...ridge,...tip,'#ffcc73',1);
   dot(...tip,2,white);
  }else{
   line(b.x,b.y,b.u,b.v,b.c,8);line(b.x,b.y,b.u,b.v,white,3);
  }
  g.restore();
 }
 if(m.arc>0){
  const q=sat(m.arc/.215),a=m.arcAngle,k=m.arcColor?52:94;
  g.save();g.globalAlpha=q;
  for(let j=0;j<14;j++){
   const t=j/14;
   arc(p.x,p.y,k*(.89+t*.13),j<10?(m.arcColor||pink):white,2.3,a-1.72+.55*t,a+1.4-q*.51+.65*t);
  }
  g.restore()
 }
}
function projectiles(){
 const m=world;
 for(let b of m.bullets){
  let f=b.enemy?.077:.021;
  line(b.x,b.y,b.x-b.vx*f,b.y-b.vy*f,b.enemy?'#ff327981':b.c+'85',b.r*1.39);
  if(b.enemy){
   dot(b.x,b.y,b.r+2.3,K);dot(b.x,b.y,b.r+.5,b.c);dot(b.x,b.y,b.r*.59,white);
  }else{
   line(b.x,b.y,b.x-b.vx*f*.68,b.y-b.vy*f*.68,b.c,b.r*1.62);
   line(b.x,b.y,b.x-b.vx*f*.64,b.y-b.vy*f*.64,white,b.r*.75);
  }
 }
}
function drawHero(){
 let m=world,t=m.time;
 if(p.power>0&&pow===0){
   for(let b of m.ghosts){g.save();g.globalAlpha=.42*sat(b.t/b.life);A.hero(g,b,t);g.restore()}
   arc(p.x,p.y+8,23,lilac,2.4,t*6,t*6+4.4);
 }
 for(const e of m.foes)A.enemy(g,{...e,hurt:sat(e.hurt*6.2)},t);
 if(p.inv>.05){arc(p.x,p.y,30,p.hurt>0?hot:white,1.85,t*3,t*3+2.8)}
 const q=p.power>0&&pow===0&&p.motion>0?sin(PI*p.motion/.19):0;
 if(q&&!reduced){
  g.save();g.translate(p.x,p.y);
  g.rotate(-q*.86*p.facing);g.scale(1+q*.25,1-q*.17);
  A.hero(g,{...p,x:0,y:0},t);g.restore();
 }else A.hero(g,{...p,hurt:p.hurt*4},t);
 if(p.power>0&&pow===2)for(let i=0;i<3;i++){
   const pos=flyer(i);
   g.save();g.translate(pos.x,pos.y);g.rotate(.16*sin(t*6+i));
   dot(0,-2,7,K);dot(0,-2,5,aqua);poly([-16,1,-7,-4,7,-4,16,1,12,6,-12,6],K);
   line(-12,1,12,1,acid,3.2);line(-7,4.5,7,4.5,lilac,1.3);g.restore();
 }
}
function motes(){
 const m=world;
 for(const b of m.particles){
  const q=sat(b.t/b.life);g.save();g.globalAlpha=sat(q*1.8);
  if(b.ink){dot(b.x,b.y,b.r*q,b.c);dot(b.x,b.y-1,b.r*q*.26,white)}
  else if(b.label)caption(b.label,clip(b.x,44,m.w-44),max(m.top+16,b.y-26*(1-q)),22+5*q,b.c,-.12);
  else if(b.ring)arc(b.x,b.y,12+(1-q)*36,b.c,q*5);
  else line(b.x,b.y,b.x-b.vx*.054,b.y-b.vy*.054,b.c,q*b.r);
  g.restore()
 }
}
function specialPanel(){
 const m=world,w=yard?viewW:m.w,h=yard?viewH:m.h,t=.50-superCut;
 let k=smooth(t/.09)*(1-smooth((t-.30)/.20)),c=colors[pow],R=min(w,h)*.19;
 g.save();g.translate((k-1)*w*.55,(yard?padUI:m.top)+R*.79);g.rotate(-.065);g.globalAlpha=k;
 const aimY=R*1.04;
 poly([-20,-R*.48,w+30,-R*.72,w+40,R*.71,-20,R*.53],K);
 poly([-20,R*.44,w+40,R*.52,w+40,R*.61,-20,R*.49],c);
 g.save();
 poly([0,-R*.32,w*.44,-R*.42,w*.36,R*.53,-10,R*.38],c);g.clip();
 if(ink.complete&&ink.naturalWidth)g.drawImage(ink,140,266,610,216,-8,-R*.45,w*.45,R*1.06);
 else A.hero(g,{...p,r:R*.91,x:w*.175,y:R*.52},m.time);
 g.restore();
 caption(powers[pow].toUpperCase(),w*.68,0,30,c,-.035,.19,w*.53);
 g.restore();
}
function drawArena(){
 if(yard){
   try{drawYard()}catch(err){console.warn('Rift Break: recover on 2D deck.',err);yardUnavailable()}
   return;
 }
 let m=world,w=m.w,h=m.h,t=m.time;
 g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
 g.fillStyle=K;g.fillRect(0,0,w,h);g.save();
 let emphasis=0;
 if(cin&&!reduced){
  let q=cin.age/cin.life;
  emphasis=smooth(q/.22)*(1-smooth((q-.5)/.5));
  let z=1+emphasis*(cin.mult-1);
  // Shift toward the action only as far as the zoom's extra picture allows.
  const ox=clip((cin.x-w*.5)*z,-(z-1)*w*.47,(z-1)*w*.47),oy=clip((cin.y-h*.5)*z,-(z-1)*h*.47,(z-1)*h*.47);
  g.translate(w*.5-ox,h*.5-oy);g.rotate(cin.a*emphasis);g.scale(z,z);g.translate(-w*.5,-h*.5);
 }
 if(shudder>0&&!reduced)g.translate(17*shudder*sin(t*173),16*shudder*sin(t*219));
 A.stage(g,m,reduced?0:t);g.lineCap='round';g.lineJoin='round';
 if(state==='portal'){
  if(transition>=1.05||reduced)A.hero(g,p,t);
  g.restore();drawPortal();return;
 }
 drawMarks();
 if(m.pin){
   arc(m.pin.x,m.pin.y,m.pin.r+4,gold,2);arc(m.pin.x,m.pin.y,m.pin.r+7,white,2,t*5,t*5+1.25)
 }
 danger();enemyCues();lashes();drawHero();projectiles();motes();
 g.restore();
 if(emphasis>0){
   runningLines(w,h,w*.5,h*.5,emphasis*.65,cin.crit?gold:lilac);
   const c=cin.crit?gold:lilac;
   poly([0,h-18*emphasis,w*.37,h,0,h],c);poly([w*.63,m.top-15,w,m.top-15,w,m.top-15+18*emphasis],c);
 }
 if(superCut>0)specialPanel();
 if(p.hurt>.04){g.save();g.globalAlpha=p.hurt*2.5;g.strokeStyle=hot;g.lineWidth=10;g.strokeRect(0,0,w,h);g.restore()}
 if(cue){const a=sat(cue.age/.14)*sat((cue.life-cue.age)/.24);g.save();g.globalAlpha=a;
  caption(cue.s,w*.5,m.top+46,min(w*.071,32),cue.s==='WAVE CLEAR'?acid:gold,-.055,.23,w*.82);g.restore()}
 if(stick){
  g.save();g.globalAlpha=.62;
  dot(stick.x,stick.y,38,'#080819c0');arc(stick.x,stick.y,38,white,1.65);dot(stick.x+stick.dx*.82,stick.y+stick.dy*.82,15,white);g.restore();
 }else if(!wasMoving&&t<4.4){
  let msg=steerCue();
  caption(msg,w*.43,h-49/scale,min(w/26,18),white,0,.28,w*.58);
 }
}
function reportFrameError(){
   if(embedded)post('rv-rift-error');
}
window.addEventListener('error',reportFrameError);
function tick(ms){
 frameId=null;
 if(parked||ending)return;
 let dt=lastFrame?clip((ms-lastFrame)/1000,0,.06):1/60;
 lastFrame=ms;clock+=dt;frameStep=dt;
 pollPad();if(ending)return;
 if(state==='loadout'){
   if(yard&&(menuTime<0||lastDraw<0)){
     if(!world||world.time>0)yardPreview();
     else{p.gun=gun;drawArena()}menuTime=clock;
   }
   if(lastDraw<0||(!reduced&&clock-lastDraw>1/30)){drawPoster(clock);lastDraw=clock}
 }else if(state==='portal'){
   transition+=dt;
   if(transition>=1.9){setState('play');beginWave()}
   drawArena();
 }else if(state==='play'){
   const ticks=Math.ceil(dt*85)||1;
   for(let j=0;j<ticks&&state==='play';j++)run(dt/ticks);
   drawArena();
 }else if(state==='death'&&embedded){
   deathTimer-=dt;if(deathTimer<=0)exit('death');
 }
 scheduleFrame();
}
setState('loadout');bind();syncAudio();setHelp();choose('gun',gun);choose('power',pow);fit();scheduleFrame();
if(wantsYard){bindChoices();initYard()}
if(!embedded)takeFocus();
post('rv-rift-ready');
})();

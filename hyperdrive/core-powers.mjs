import {impact,combatSector} from './dogfight.mjs';
import {sweepAngle,sawPosition} from './tri-laser.mjs';
export {coreArt} from './core-art.mjs';

// Same IDs, Hyperdrive aliases, colours, lifetimes and charge clock as
// Rhythm Void's HYPER_CORES. Both late-game variants can be auditioned here.
export const powers=[
 {id:'triLaser',name:'Basalt Spikes',short:'Basalt Spikes',dur:3,col:'#ff7138',desc:'Steer three spinning obsidian spikes through the wave.'},
 {id:'hexSaw',name:'Hex Saw',short:'Saw Volley',dur:1.7,col:'#00f5ff',desc:'Launch three spinning cutters across the flight path.'},
 {id:'quantize',name:'Quantize',short:'Lock Grid',dur:5,col:'#a6ff3d',desc:'Line up a rival or rock to box it in and blast it.'},
 {id:'prismGuard',name:'Black Prism',short:'Prism Shield',dur:8,col:'#b06bff',desc:'Catch incoming fire in a crystal shield and send it back.'},
 {id:'eventHorizon',name:'Event Horizon',short:'Black Tide',dur:5.3,col:'#72efff',desc:'Freeze the flight and warp the whole field into a growing black hole.'},
 {id:'phantomStep',name:'Phantom Step',short:'Phase Dash',dur:4,col:'#e6f6ff',desc:'A close call briefly slows time and shows an escape lane, without taking your controls.'},
 {id:'starWarrior',name:'Star-Fleet Command',short:'Fleet Extraction',dur:6.7,col:'#7dff3b',desc:'Six escorts clear the route. The mothership extracts you and grants one Perfect shield.'}
];
const byID=new Map(powers.map(p=>[p.id,p]));
const cycle=12;
function recharge(f,t){
 f.coreCharges??=1;f.coreNext??=cycle;
 if(t>=f.coreNext){
  const n=1+Math.floor((t-f.coreNext)/cycle);
  f.coreCharges=Math.min(2,f.coreCharges+n);f.coreNext+=cycle*n;
 }
}
export function coreStatus(f,s){
 recharge(f,s.t);
 const remaining=f.core?Math.max(0,f.core.dur-f.core.age):0;
 return {charges:f.coreCharges,ready:!s.done&&combatSector(f.sector)&&f.coreCharges>0&&!remaining,
  active:remaining>0,remaining,next:Math.max(0,f.coreNext-s.t)};
}
const ahead=o=>o.hp>0&&!o.passed&&o.z<0&&o.z>=-52;
const distance=(o,s)=>Math.hypot(o.x-s.x,o.y-s.y);
export function triggerCore(f,s,id='triLaser'){
 const p=byID.get(id);
 if(!p||!coreStatus(f,s).ready)return false;
 const first=f.enemies.concat(f.rocks).filter(ahead).sort((a,b)=>b.z-a.z)[0];
 // Prime a spoke toward a nearby threat, then free-run the rotating triad.
 const angle=first?Math.atan2(first.y-s.y,first.x-s.x)-.19:Math.PI/2;
 f.coreCharges--;
 f.core={id,age:0,dur:p.dur,at:s.t,until:s.t+p.dur,x:s.x,y:s.y,angle,fx:[],marks:[],history:[],next:s.t,turn:0,flash:s.t,
  well:{x:s.x*.20,y:s.y*.22+.85,z:-72},seen:new Set(),dashNext:0};
 // Keep the free-flight Core burst's 2.5s protection and projectile clear.
 const shield=id==='prismGuard'||id==='starWarrior'?p.dur:2.5;
 if(id!=='phantomStep'&&id!=='eventHorizon'){
  s.coreUntil=s.t+shield;f.protect=Math.max(f.protect,s.coreUntil);
  if(f.bolts.length&&id==='prismGuard')f.core.reflect=true;
  f.bolts.length=0;
 }
 stepCore(f,s,0);
 return true;
}
function strike(f,c,o,t,damage=Infinity,side=0){
 if(!ahead(o))return;
 c.fx.push({t,age:c.age,x:o.x,y:o.y,z:o.z,r:o.r||.87,side});
 o.hp=Math.max(0,o.hp-damage);
 impact(f,o,t,o);
}
function orbit(f,c,s,age,targets){
 const phase=sweepAngle(c,age);
 for(const o of targets){
  const x=o.x-s.x,y=o.y-s.y;
  // A rotating three-spoke plane extends into the field. The front grows
  // during ignition so the flash and the cut arrive together.
  if(-o.z>52*(1-Math.max(0,1-age/.22)**3))continue;
  const a=Math.atan2(y,x)-phase,offset=Math.atan2(Math.sin(a*3),Math.cos(a*3))/3;
  if(Math.abs(Math.sin(offset))*Math.hypot(x,y)<(o.r||.76)+.33)
   strike(f,c,o,s.t,Infinity,Math.round(a*3/(Math.PI*2)));
 }
}
function lock(f,c,s,targets){
 c.marks=c.marks.filter(({o,at})=>{
  if(!ahead(o))return false;
  if(s.t-at<.19&&o.z<-1.9)return true;
  strike(f,c,o,s.t);return false;
 });
 for(const o of targets){
  if(!o.hp||o.z< -32||c.marks.some(m=>m.o===o))continue;
  if(Math.abs(o.x-s.x)<1.66+(o.r||.7)&&Math.abs(o.y-s.y)<1.1+(o.r||.45))c.marks.push({o,at:s.t});
 }
}
function shield(f,c,s,targets){
 f.bolts=f.bolts.filter(b=>{
  if(b.z>=-2.3&&b.z<.1&&distance(b,s)<2.55){c.reflect=true;return false}
  return true;
 });
 for(const o of targets)if(o.z>-2.6&&distance(o,s)<2.2+(o.r||.65)){
  strike(f,c,o,s.t);c.reflect=true;
 }
 if(c.reflect){
  c.flash=s.t;c.reflect=false;
  const back=targets.find(ahead);
  if(back)strike(f,c,back,s.t);
 }
}
const clamp01=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const u=clamp01(x);return u*u*(3-2*u)};
const fleetSides=[-3,3,-2,2,-1,1];
// How fast the clock on the wall runs through a dodge. It slows the flight and
// the power by the same amount, so a dodge is as long as it ever was in the
// game's own time and only takes longer to watch: the first of each power is
// held for a frame or two, then lasts; those that follow are quicker.
const pace=(d,k)=>d.n?1-.32*smooth(k/.14)*(1-smooth((k-.70)/.30)):k<.055?.34:1-.52*smooth((k-.04)/.08)*(1-smooth((k-.76)/.24));
export function coreFlightCue(f,s,reduced=false){
 const c=f.core,u=c?c.age/c.dur:0,horizon=c?.id==='eventHorizon',fleet=c?.id==='starWarrior';
 const k=c?.dash?clamp01((c.age-c.dash.at)/(c.dash.until-c.dash.at)):0,dodge=c?.dash&&c.age<c.dash.until?{...c.dash,k,amount:Math.sin(Math.PI*k)}:null;
 return {timeScale:dodge?1-.58*dodge.amount:1,rate:dodge&&!reduced?pace(c.dash,k):1,freeze:!!(horizon||(fleet&&u>=.66)),finisher:!!(horizon||fleet),
   warp:horizon?smooth(u/.5):fleet?smooth((u-.66)/.32):0,dodge,outcome:s.coreOutcome??null,returnShield:s.returnShield??0};
}
function consume(f,c,s,dt){
 const age=c.age,u=age/c.dur,w=c.well;
 w.z=-72+57*smooth(u/.98);
 if(u<.25)return;
 const suction=smooth((u-.25)/.7),mix=1-Math.exp(-dt*(1+8*suction));
 for(const list of [f.enemies,f.rocks,f.bolts,f.shots])for(const o of list??[]){
  if(o.dead||o.passed||o.hp===0)continue;
  o.x+=(w.x-o.x)*mix;o.y+=(w.y-o.y)*mix;o.z+=(w.z-o.z)*mix;
  if(u>=.94||Math.hypot(o.x-w.x,o.y-w.y,o.z-w.z)<.75){
   if(o.hp>0){o.hp=0;impact(f,o,s.t,o);}
   else o.dead=true;
   c.fx.push({t:s.t,age,x:w.x,y:w.y,z:w.z,r:1});
  }
 }
 for(const k of ['bolts','shots'])if(f[k]?.some(o=>o.dead))f[k]=f[k].filter(o=>!o.dead);
}
function dodgeWindow(f,c,s){
 if(c.age<c.dashNext)return;
 const candidates=[];
 for(const o of f.bolts){
  const impactTime=o.vz>0?-o.z/o.vz:Infinity;
  if(impactTime>=0&&impactTime<.29&&!c.seen.has(o)){
   const x=o.x+o.vx*impactTime,y=o.y+o.vy*impactTime;
   if(Math.hypot(x-s.x,y-s.y)<1.10)candidates.push({o,x,y,z:o.z});
  }
 }
 for(const o of [...f.enemies,...f.rocks])if(ahead(o)&&o.z> -6.6&&!c.seen.has(o)){
  if(distance(o,s)<(o.r??.82)+.85)candidates.push({o,x:o.x,y:o.y,z:o.z});
 }
 const d=candidates.sort((a,b)=>b.z-a.z)[0];
 if(!d)return;
 const side=s.x-d.x>.06?1:d.x-s.x>.06?-1:s.x>0?-1:1;
 const room=side*s.x>3.25?-side:side;
 c.dash={at:c.age,until:c.age+.64,side:room,x:Math.max(-4.85,Math.min(4.85,s.x+room*1.55)),y:s.y,n:c.dashes=(c.dashes??-1)+1,shot:d.o};
 c.seen.add(d.o);c.dashNext=c.age+.79;
 // Guard this close call until it is over and the road is back in view: a shot may
 // still be .29 s away when it is called, and nothing lands on a craft that is being
 // shown stepping out of its way. Directional guidance never forces movement.
 f.protect=Math.max(f.protect,s.t+.52);
 s.coreUntil=Math.max(s.coreUntil??-9,s.t+.52);
}
export function stepCore(f,s,dt,realDt=dt){
 recharge(f,s.t);
 const c=f.core,t=s.t;
 if(!c||s.done)return;
 c.age+=realDt;
 const age=c.age;
 if(age>=c.dur&&c.id!=='eventHorizon'&&c.id!=='starWarrior'){f.core=null;return}
 c.fx=c.fx.filter(v=>age-(v.age??0)<.78);
 const targets=f.enemies.concat(f.rocks).filter(ahead).sort((a,b)=>b.z-a.z);
 switch(c.id){
  case 'triLaser': orbit(f,c,s,age,targets);break;
  case 'hexSaw':{
   // The three discs cover adjacent lanes. Slice through at the actual wavefront.
   const front=-sawPosition(c,age,0).z;
   for(const o of targets)if(-o.z<=front+.86&&-o.z>front-1.4-100*dt){
    const lane=Math.max(-1,Math.min(1,Math.round((o.x-c.x*.5)/3.5)));
    strike(f,c,o,t,Infinity,lane);
   }
   break;
  }
  case 'quantize':lock(f,c,s,targets);break;
  case 'prismGuard':shield(f,c,s,targets);break;
  case 'eventHorizon':
   consume(f,c,s,realDt);
   if(age>=c.dur*.98){s.coreOutcome='eventHorizon';s.done=true;}
   break;
  case 'phantomStep':
   if(age>=(c.trailNext??0)){c.history.unshift({x:s.x,y:s.y,roll:Math.max(-.5,Math.min(.5,-s.v*.042))});c.history.length=Math.min(6,c.history.length);c.trailNext=age+.071}
   dodgeWindow(f,c,s);
   break;
  case 'starWarrior':
   if(age<c.dur*.66&&age>=(c.fleetNext??0)&&targets.length){
    c.fleetNext=age+.16;
    const side=fleetSides[c.turn++%fleetSides.length];
    const o=targets.find(a=>Math.sign(a.x-s.x)===Math.sign(side))??targets[0];
    strike(f,c,o,t,2,side);
   }
   if(age>=c.dur*.66){f.bolts.length=0;f.protect=Math.max(f.protect,t+.3);}
   if(age>=c.dur*.985){s.returnShield=1;s.coreOutcome='starWarrior';s.done=true;}
   break;
 }
 if(f.enemies.some(o=>!o.hp))f.enemies=f.enemies.filter(o=>o.hp>0);
}

// Short tuned attacks rather than another backing loop. Do not control the
// music clock or interfere with the normal hold-fire sound.
export function coreCue(ctx,id){
 if(!ctx||ctx.state!=='running')return;
 const cues={
  triLaser:[880,659,440],hexSaw:[330,494,660],quantize:[523,659,784,1047],
  prismGuard:[1047,1319,1568,2093],eventHorizon:[392,196,98],phantomStep:[1175,784,523],
  starWarrior:[587,880,1175]
 };
 const notes=cues[id]||cues.triLaser;
 function tone(delay,freq,end,len,vol,type){
  const t=ctx.currentTime+delay,osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.type=type;
  osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+len*.66);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.009);
  gain.gain.exponentialRampToValueAtTime(.0001,t+len);
  osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+len+.015);
 }
 tone(0,165,55,.46,.072,'sine');
 notes.forEach((freq,i)=>tone(i*.048,freq,freq*(id==='triLaser'?.48:.97),.27,.032,'triangle'));
}

export const combatSector=i=>Number.isInteger(i)&&i>=0&&i<4;
export const drift=(axis,velocity,target,dt,k=13)=>{
 const d=axis-target,v=velocity+k*d,e=Math.exp(-k*dt);
 return [target+(d+v*dt)*e,(velocity-k*v*dt)*e];
};
export const touchDelta=(dx,dy,scale)=>[1.3*dx/scale,-1.3*dy/scale];

// Three ships to a formation. The captain takes the forward lane while
// escorts peel away at different depths. The first pass teaches the rhythm,
// then staggered flanks and a committed dive punish predictable cruising.
// Each flight path, fan and charge is deterministic at any display rate.
const cadence=[1.87,1.78,1.97,1.81],exitTime=[2.55,2.21,2.74,2.35];
const depth=[-12,-11,-15,-12.5],windup=[1.26,1.19,1.15,1.07];
const leaders=[
 [[-1.6,.34],[1.45,1.1],[.05,0],[-1.8,.74],[1.68,-1.2],[-.54,.12],[1.9,.7],[-1.3,-1.3],[.22,.1]],
 [[-1.3,.65],[1.42,.85],[0,-.1],[1.6,-1.4],[-1.5,1.35],[-.2,.17],[1.08,1.4],[-1.5,-1.35],[.07,.19]],
 [[-1.7,.15],[1.95,-1.45],[.1,-.18],[1.5,1.7],[-1.6,.3],[.15,.05],[-1.8,1.35],[1.45,-.65],[.15,.3]],
 [[1.46,.23],[-1.35,-1.25],[.18,.18],[1.25,1.6],[-1.25,.3],[1.7,-1.18],[-1.55,1.52],[-.12,.12],[1.17,1.55]]
];
const waves=leaders.map((pilots,sector)=>{
 const plan=[],step=cadence[sector];
 for(let n=0;n<11;n++){
  const at=.38+n*step;if(at>18.95)break;
  const [x,y]=pilots[n%pilots.length],side=x>0?-1:1;
  const heavy=(n+sector)%3===2?1:0;
  plan.push([at,x,y,heavy,0]);
  // Alternate high/low V, rising and descending echelon. The nearer
  // escort crosses on the opposite side of the lead to leave a clear lane.
  const height=y>0?-1:1,fan=n%3===0;
  plan.push([at+.18,side*2.84,height*(fan?1.67:2.28),0,1]);
  plan.push([at+.43,-side*3.31,height*(fan?1.78:-1.68),0,2]);
 }
 return plan;
});
const maxRivals=6,maxShots=10,maxBolts=4,maxBursts=14;
const cap=value=>Number.isFinite(value)?Math.max(4,Math.min(maxRivals,Math.floor(value))):maxRivals;
const types=['manta','diver','sentry','ghost'];
const sizes=[[.96,.43,.54],[.92,.425,.54],[.88,.37,.51],[.93,.48,.47]];
const clamp=a=>Math.min(1,Math.max(0,a));
const smooth=a=>{a=clamp(a);return a*a*(3-2*a)};
const shotSpeed=65,reach=50,muzzle=.29;
function rock([at,x,y,r,k],index){
 const seed=10+7*k,noise=Math.sin(k*11*167.11+2.6)*41758.6;
 const maxHp=r>1.9?5:r>1.5?3:2;
 // Same base silhouette, tumble and seed as the crater mesh in the scene.
 const shape=[r*(1.16+.14*Math.sin(seed)),r*(.84+.17*Math.sin(seed*5)),r*(.96+.14*Math.cos(seed*2))];
 const spin=(.16+(noise-Math.floor(noise))*.34)*(k%2?1:-1);
 const o={index,at,x,y,z:-at*34,r,k,hp:maxHp,maxHp,hit:-9,spin,shape};
 poseRock(o,0);
 return o;
}
export function combat(i,route=[],options={}){
 return {sector:i,tri:null,enemyCap:cap(options.enemyCap),spawned:0,lastBolt:-9,volleys:0,rounds:0,dives:0,active:[],aim:{z:0,lock:false},plan:waves[i]||[],next:0,enemies:[],shots:[],bolts:[],bursts:[],
  rocks:i===0||i===3?route.map(rock):[],destroyed:new Set(),rockKills:0,hits:0,
  kills:0,evades:0,at:-9,protect:0,uid:0};
}
function poseRock(o,t){
 o.px=o.x;o.py=o.y;o.pz=o.z;o.z=(t-o.at)*34;
 if(o.z>=-82&&o.z<0){
  const a=o.spin*t;
  shapeBasis(o,a+.7*o.k,.56*o.k+a*.7,a*.29);
 }
}
function spawn(f,order){
 const [start,x,y,k,slot=0]=f.plan[order],sector=f.sector,scale=k?1.14:1;
 const limit=cap(f.enemyCap),wave=Math.floor(order/3);
 // At lower caps keep intact pairs. No despawn when a slow device
 // changes tiers, and no backlog to pop into existence all at once.
 if(f.enemies.length>=limit||slot===2&&(limit===4||limit===5&&wave%2))return;
 const next=slot===2&&!wave?Infinity:start+windup[sector]+cadence[sector]*(wave?slot/3:slot/2)-(slot===2?.43:slot*.18);
 const maxHp=(slot?1+(slot===1&&wave>=3?1:0):2)+k+(sector===2?1:0);
 const attack=pattern(sector,wave,slot);
 const diving=wave>0&&slot===1;
 const e={id:f.uid++,sector,type:types[sector],order,start,baseX:x,baseY:y,x,y,z:-43,k,
  hp:maxHp,maxHp,hit:-9,slot,next,charge:0,phase:0,bank:0,wave,attack,diving,dive:0,marked:false,
  shape:sizes[sector].map(v=>scale*v)};
 poseEnemy(f,e,0);
 f.enemies.push(e);f.spawned++;
}
function poseEnemy(f,e,a){
 const side=Math.sign(e.baseX)||(e.order%2?1:-1),enter=1-smooth(a/.97);
 const exit=exitTime[e.sector],d=Math.max(0,a-exit);
 const u=clamp(a/1.25),hold=depth[e.sector]-e.slot*3.15;
 e.px=e.x;e.py=e.y;e.pz=e.z;
 e.z=hold+(-43-hold)*(1-u)**2+(21+e.slot*3.15)*d*d;
 switch(e.sector){
  case 0:{
   // Mantas ride the current, pitching around reef debris.
   e.x=e.baseX+side*(3.2*enter+1.27*Math.sin(a*2.62+.48));
   e.y=e.baseY+.72*Math.sin(a*3.1+e.slot*.58);
   for(const o of f.rocks){
    // Ease out of a weave when the rock shatters. Dropping the detour in a
    // single frame would teleport the manta and create phantom hits.
    const t=e.start+a,weight=o.hp?1:1-smooth((t-o.hit)/.55);
    if(!weight)continue;
    const near=1-smooth((Math.abs((t-o.at)*34-e.z)-o.r-1)/16);
    if(!near)continue;
    const cross=1-smooth((Math.abs(o.x-e.x)-o.r-.75)/1.5);
    const dir=e.baseY>=o.y?1:-1;
    e.y+=dir*weight*near*cross*Math.max(0,o.r+.86-dir*(e.y-o.y));
   }
   e.bank=-side*.46*Math.cos(a*2.62+.48);
   break;
  }
  case 1:
   // Dive out of the sun, level out, then skim the formation on the way out.
   e.x=e.baseX+side*(2.7*enter+.53*Math.sin(a*2.31-.21)-1.05*smooth(d/.78));
   e.y=e.baseY+(e.slot?3.1:4.9)*enter-.44*Math.sin(a*2.57-.46)-.54*smooth(d/.82);
   e.bank=side*(.44*enter-.25*Math.sin(a*2.9)+.26*smooth(d/.55));
   break;
  case 2:
   // The sentry snaps to one rail, fires from rest, then shifts across a bay.
   e.x=e.baseX+side*(3.6*enter-(e.slot?.79:1.72)*smooth((a-1.31)/.54));
   e.y=e.baseY+.12*Math.sin(a*3.85)+.62*(1-smooth((a-.48)/.41));
   e.bank=side*(.16*enter-.17*Math.sin(Math.PI*clamp((a-1.31)/.54)));
   break;
  case 3:{
   // A luminous afterimage through the crossing. Always hittable; reappears
   // in full before the next charge and stays solid through the final flyby.
   const shift=clamp((a-1.16)/.62);
   e.phase=Math.max(1-smooth(a/.57),Math.sin(Math.PI*shift));
   e.x=e.baseX+side*(3.15*enter-(e.slot?1.84:3.28)*smooth(shift)+.31*Math.sin(a*3.4));
   e.y=e.baseY+.43*Math.cos(3.92*a)+side*.94*Math.sin(Math.PI*shift);
   e.bank=side*(.32*Math.sin(4.6*a)-.12*e.phase);
   break;
  }
 }
 if(e.marked){
  const p=smooth((a-exit+.7)/1.03);
  e.x+=(e.markX-e.x)*p;e.y+=(e.markY-e.y)*p;
  e.bank*=1-.8*p;e.dive=p;
 }
 shapeBasis(e,0,0,e.bank);
}

// Inverse model rotation, scaled to the hull ellipsoid plus the luminous
// shot radius. One transform per moving object; no per-shot geometry or raycasts.
function shapeBasis(o,x,y,z){
 const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),g=Math.sin(z);
 const [w,h,l]=o.shape,rx=1/(w+.13),ry=1/(h+.13),rz=1/(l+.13);
 const m=o.basis??=new Float32Array(9);
 m[0]=c*e*rx;m[1]=(a*g+b*d*e)*rx;m[2]=(b*g-a*d*e)*rx;
 m[3]=-c*g*ry;m[4]=(a*e-b*d*g)*ry;m[5]=(b*e+a*d*g)*ry;
 m[6]=d*rz;m[7]=-b*c*rz;m[8]=a*c*rz;
}
// Return the first contact fraction on the relative-motion segment. The
// reticle uses the same test against the current pose instead of the last step.
function sweep(o,x,y,z0,z1,preview=false){
 // A finisher can pull distant scenery into view before its first physics tick.
 if(!o.basis)return Infinity;
 const pz=preview?o.z:o.pz;
 if(z0<pz||z1>o.z+(o.r?o.r*1.4+.14:1.42))return Infinity;
 const px=preview?o.x:o.px,py=preview?o.y:o.py,m=o.basis;
 const ax=x-px,ay=y-py,az=z0-pz,dx=px-o.x,dy=py-o.y,dz=z1-z0+pz-o.z;
 let a=0,b=0,c=-1;
 for(let i=0;i<9;i+=3){
  const p=m[i]*ax+m[i+1]*ay+m[i+2]*az,v=m[i]*dx+m[i+1]*dy+m[i+2]*dz;
  a+=v*v;b+=p*v;c+=p*p;
 }
 if(c<=0)return 0;
 const disc=b*b-a*c;
 if(b>=0||disc<0)return Infinity;
 const u=(-b-Math.sqrt(disc))/a;
 return u<=1?u:Infinity;
}
const inbound=o=>o.hp>0&&!o.passed&&o.z<-.85;
function targets(f,range){
 const out=f.active??=[];out.length=0;
 for(const o of f.enemies)if(inbound(o)&&o.z>=-range)out.push(o);
 for(const o of f.rocks)if(inbound(o)&&o.z>=-range)out.push(o);
 return out;
}
export function aimTarget(f,s){
 if(f.core?.id==='eventHorizon')return null;
 let near=-Infinity,aligned=-Infinity;
 for(const o of targets(f,reach)){
  near=Math.max(near,o.z);
  if(sweep(o,s.x-muzzle,s.y,-.55,-reach,true)<=1||sweep(o,s.x+muzzle,s.y,-.55,-reach,true)<=1)
   aligned=Math.max(aligned,o.z);
 }
 if(near===-Infinity)return null;
 const aim=f.aim??={};aim.z=aligned===-Infinity?near:aligned;aim.lock=aligned!==-Infinity;return aim;
}
export function impact(f,o,t,point){
 o.hit=t;f.hits++;
 const rock=o.index!=null;
 if(!o.hp){
  if(rock){f.destroyed.add(o.index);f.rockKills++}else f.kills++;
 }
 const {x,y,z}=o.hp?point:o;
 if(f.bursts.length>=maxBursts)f.bursts.shift();
 const fxAge=f.core?.id==='eventHorizon'?f.core.age:undefined;
 f.bursts.push({id:f.uid++,t,fxAge,x,y,z,kind:o.hp?'hit':rock?'rock':'enemy',rockIndex:rock?o.index:null,r:o.r||(o.k?1.14:1)});
}
// Stable compaction keeps the hot-loop arrays reusable across substeps.
function keep(rows,predicate,t){
 let n=0;
 for(let i=0;i<rows.length;i++)if(predicate(rows[i],t))rows[n++]=rows[i];
 rows.length=n;
}
const alive=e=>e.hp>0&&e.z<9,visibleShot=b=>!b.dead,visibleBolt=b=>b.z<2.65,freshBurst=(e,t)=>t-e.t<.55;
function moveShots(f,t,dt){
 if(!f.shots.length)return;
 const active=targets(f,reach+5);
 for(const b of f.shots){
  // Follow the front tip of the rendered capsule instead of its trailing glow.
  const z0=b.fresh?b.z:b.z-.8,z1=Math.max(-reach,b.z-dt*shotSpeed-.8);
  let nearest=null,first=Infinity;
  for(const o of active){
   if(!o.hp)continue;
   const u=sweep(o,b.x,b.y,z0,z1);
   if(u<first){first=u;nearest=o}
  }
  if(nearest){
   nearest.hp--;b.dead=true;
   impact(f,nearest,t,{x:b.x,y:b.y,z:z0+(z1-z0)*first});
  }
  b.fresh=false;b.z=z1+.8;
  if(z1<=-reach)b.dead=true;
 }
 keep(f.shots,visibleShot);
}
// Enemy symbols: dart (point), fork (two), fan (horizontal), spine
// (vertical), slash / backslash (diagonal). The lights in rival-art use
// exactly these offsets. Only the long-axis pattern changes from wave to wave.
const patterns=[
 ['fork','slash','fan','backslash'],
 ['fan','fork','fan','slash'],
 ['spine','fan','spine','fork'],
 ['slash','backslash','fork','slash']
];
function pattern(sector,wave,slot){
 if(!wave||slot===1||slot===2&&wave<4)return 'dart';
 if(slot===2)return 'fork';
 return patterns[sector][(wave-1)%4];
}
export const spread={
 dart:[0,0,1],fork:[1.12,0,2],fan:[2.05,0,3],
 spine:[0,1.47,3],slash:[1.55,1.03,3],backslash:[1.55,-1.03,3]
};
const limit=(v,m)=>Math.min(m,Math.max(-m,v));
function volley(f,e,s){
 const [dx,dy,count]=spread[e.attack];
 const space=maxBolts-f.bolts.length;
 if(space<count)return;
 // The charge commits to a line at launch. Nothing turns after release.
 const pressure=smooth((s.t-2)/11),travel=.88-.245*pressure+(e.slot===2?.05:0);
 const lead=e.slot===1?.43:e.slot===2?.12:.24;
 const x=limit(s.x+limit((s.v||0)*lead,1.72),5.03),y=limit(s.y+limit((s.vy||0)*lead,1.35),4.08);
 const z=e.z+.1;
 for(let j=0;j<count;j++){
  const side=count===1?0:count===2?2*j-1:j-1;
  const tx=x+side*dx,ty=y+side*dy;
  f.bolts.push({id:f.uid++,x:e.x,y:e.y,z,vx:(tx-e.x)/travel,vy:(ty-e.y)/travel,vz:-z/travel,tx,ty,at:s.t,travel});
 }
 f.rounds+=count;f.volleys++;f.lastBolt=s.t;e.next=Infinity;e.charge=0;e.fired=true;
}
export function stepFight(f,s,dt,holding){
 const t=s.t;
 const hit=damage=>{
  if(t<f.protect||t-s.hitAt<.70)return;
  f.protect=t+.8;s.hull=Math.max(0,s.hull-damage);s.hitAt=t;if(!s.hull)s.done=true;
 };
 for(const o of f.rocks)if(o.hp)poseRock(o,t);
 while(f.next<f.plan.length&&t>=f.plan[f.next][0])spawn(f,f.next++);
 if(holding&&!s.done&&t-f.at>=.115&&f.shots.length<maxShots){
  f.at=t;
  f.shots.push({id:f.uid++,x:s.x+(s.shots%2?muzzle:-muzzle),y:s.y,z:-.55,fresh:true});
  s.shots++;
 }
 for(const e of f.enemies){
  const age=t-e.start;
  if(e.diving&&!e.marked&&age>=exitTime[e.sector]-.7){
   // The warning stays on one lane. A quick sidestep always beats this pass.
   e.markX=limit(s.x+limit((s.v||0)*.26,1.2),4.9);
   e.markY=limit(s.y+limit((s.vy||0)*.26,.95),4);
   e.marked=true;f.dives++;
  }
  poseEnemy(f,e,age);
 }
 moveShots(f,t,dt);
 for(const e of f.enemies){
  if(!e.hp)continue;
  e.charge=clamp(1-(e.next-t)/.53);
  if(t>=e.next&&e.z< -5&&t-f.lastBolt>=.54)volley(f,e,s);
  if(e.z>=-5)e.charge=0;
  if(e.z>-.85&&!e.passed){
   e.passed=true;
   if(Math.hypot((e.x-s.x)/1.38,(e.y-s.y)/.78)<1)hit(e.marked?16:12);else f.evades++;
  }
 }
 for(const b of f.bolts){
  const nz=b.z+dt*b.vz;
  if(b.z<0&&nz>=0){
   const d=-b.z/b.vz;
   if(Math.hypot((b.x+b.vx*d-s.x)/1.04,(b.y+b.vy*d-s.y)/.64)<1)hit(11);
  }
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.z=nz;
 }
 keep(f.enemies,alive);keep(f.bolts,visibleBolt);keep(f.bursts,freshBurst,t);
}

// A charge is never spent against an empty lane. Keep one heavy asteroid in
// the selection if present, then fill any remaining rays with nearby threats.
export const triReady=f=>combatSector(f.sector)&&!f.tri&&targets(f,reach).length>0;
export function triggerTriLaser(f,s){
 if(s.done||!triReady(f))return false;
 const candidates=targets(f,reach).sort((a,b)=>b.z-a.z);
 const primary=candidates.find(o=>o.r>1.9)||candidates[0];
 const selected=[primary,...candidates.filter(o=>o!==primary).slice(0,2)].sort((a,b)=>a.x-b.x);
 const ends=[selected[0],selected.length===3?selected[1]:primary,selected[selected.length-1]];
 f.tri={at:s.t,count:selected.length,ends:ends.map(({x,y,z})=>({x,y,z}))};
 for(const o of selected){o.hp=0;impact(f,o,s.t,o)}
 keep(f.enemies,alive);
 f.bolts.length=0;
 return true;
}

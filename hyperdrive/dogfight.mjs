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
// ------------------------------------------------------------ the campaign's pilots
// Three hulls to a realm. Leads hold the lane and trade volleys, wings sweep and
// swap sides, drones come straight down it, and one ace waits near the end.
// Everything is announced: a charge gathers before a volley, a lance draws its
// line before it burns, a ram marks its lane. Nothing turns after it commits.
const CLASS={
 lead:{hp:5,shape:[1.80,.66,.74],hold:-13.2,stay:4.1},
 wing:{hp:2,shape:[1.32,.62,.70],hold:-12,stay:3.3},
 drone:{hp:1,shape:[.98,.98,.5],hold:0,stay:9},
 ace:{hp:17,shape:[2.6,.98,1.0],hold:-15.5,stay:8.9}
};
// pace of the volleys, flight time of a bolt, extra hull, speed of a drone, nerve
const TEMPER={
 home:{pace:1,bolt:1,hp:0,drone:25,jink:.34,ace:0},
 hexatron:{pace:1.08,bolt:.95,hp:0,drone:28,jink:.30,ace:2},
 triarch:{pace:1.16,bolt:.90,hp:1,drone:29,jink:.27,ace:4},
 vantaPrism:{pace:1.22,bolt:.87,hp:1,drone:30,jink:.24,ace:6},
 eclipseSovereign:{pace:1.30,bolt:.83,hp:1,drone:32,jink:.21,ace:8},
 metronox:{pace:1.30,bolt:.85,hp:1,drone:30,jink:.22,ace:8},
 kagero:{pace:1.14,bolt:.92,hp:0,drone:31,jink:.24,ace:8},
 nullstar:{pace:1.38,bolt:.81,hp:1,drone:32,jink:.19,ace:11},
 mothership:{pace:1.44,bolt:.79,hp:2,drone:34,jink:.19,ace:13}
};
const SCRIPT={
 home:[[.4,'pair',0,.6],[2.3,'vee',-1.2,.6],[4.7,'line',1.4,-.4,3],[6.1,'vee',1.5,-.5],[8.5,'pincer',0,.8],[10.4,'lance',-.8,1],[12.0,'wall',0,0,4],[13.4,'vee',.4,.9],[15.7,'ace',0,1],[18.0,'line',-2.2,.6,3],[19.9,'pincer',0,-.7],[21.6,'wall',.6,.3,4]],
 hexatron:[[.4,'line',0,.4,3],[1.8,'vee',1.3,.7],[4.2,'ring',0,0,5],[5.8,'pincer',0,.9],[7.6,'lance',1.4,.4],[9.2,'wall',-1,.2,4],[10.5,'vee',-1.4,.9],[12.9,'ring',.8,.3,5],[14.6,'pair',0,-.8],[16.0,'ace',0,1.1],[18.2,'ring',-.6,0,5],[20.2,'wall',1.2,.4,4],[21.8,'line',0,0,4]],
 triarch:[[.4,'pincer',0,.7],[2.2,'lance',-1.5,.5],[3.6,'vee',1.2,.9],[6.0,'pair',0,-.6],[7.4,'lance',1.3,.9],[8.7,'line',-1.8,-.4,4],[10.1,'vee',-.9,1],[12.4,'pincer',0,.2],[13.8,'ring',0,.2,5],[15.5,'ace',0,1],[17.6,'pincer',0,-.6],[19.6,'wall',0,.3,4],[21.4,'pair',0,.8]],
 vantaPrism:[[.4,'vee',0,.8],[2.7,'ring',-1,.2,5],[4.2,'lance',1.2,.8],[5.5,'pincer',0,-.5],[7.2,'vee',-1.4,.6],[9.4,'wall',.8,0,4],[10.6,'pair',0,1.1],[12.0,'lance',-1.3,.4],[13.3,'ring',1,.4,6],[15.2,'ace',0,1.1],[17.3,'line',2,.5,4],[19.0,'pincer',0,.7],[20.8,'ring',0,0,6]],
 eclipseSovereign:[[.3,'pincer',0,.8],[1.9,'vee',1.4,.7],[4.1,'lance',-1.3,1],[5.3,'ring',0,.1,6],[6.9,'vee',-1.3,-.3],[9.0,'pincer',0,-.7],[10.3,'lance',1.4,.5],[11.6,'wall',0,.2,5],[12.9,'pair',0,.9],[14.6,'ace',0,1.1],[16.6,'pincer',0,.3],[18.4,'line',-1.6,.2,5],[20.0,'ring',.6,.3,6],[21.7,'pair',0,-.4]],
 // clockwork: rings that turn a step at a time, and volleys on the count
 metronox:[[.3,'tick',0,.2,6],[1.9,'vee',1.2,.8],[4.0,'pair',0,-.5],[5.4,'tick',-.8,.2,6],[7.0,'lance',1.3,.9],[8.3,'vee',-1.3,.5],[10.4,'wall',0,.2,4],[11.6,'tick',.8,.1,6],[13.0,'pincer',0,.6],[14.7,'ace',0,1.1],[16.8,'tick',0,.2,6],[18.4,'lance',-1.2,.8],[19.8,'vee',1.0,.4],[21.7,'line',0,.2,4]],
 // the drowned: they are in one lane, and then they are in another
 kagero:[[.3,'step',0,.6],[2.0,'vee',-1.2,.8],[4.1,'line',1.4,.2,4],[5.4,'step',0,-.4],[7.0,'lance',1.3,.9],[8.2,'pincer',0,.5],[9.9,'step',0,.9],[11.4,'wall',0,.2,4],[12.6,'vee',1.2,-.2],[14.7,'ace',0,1.1],[16.7,'step',0,.3],[18.2,'pincer',0,-.6],[19.8,'step',0,.8],[21.4,'line',-1.0,.3,5]],
 // whatever comes, comes in on a spiral
 nullstar:[[.3,'spiral',0,.2,6],[2.0,'vee',1.3,.7],[4.1,'lance',-1.2,1],[5.4,'spiral',.6,0,6],[7.0,'pincer',0,.7],[8.7,'vee',-1.2,-.2],[10.8,'spiral',-.4,.3,6],[12.3,'lance',1.3,.6],[13.5,'pair',0,.8],[14.9,'ace',0,1.1],[16.9,'spiral',0,.2,6],[18.5,'pincer',0,-.6],[20.0,'spiral',.5,.2,6],[21.7,'pair',0,-.4]],
 // the Fleet: line abreast, one gun after the other
 mothership:[[.3,'abreast',0,.9],[2.3,'vee',1.3,.6],[4.3,'wall',0,.2,5],[5.6,'pincer',0,.8],[7.2,'abreast',0,-.5],[9.2,'lance',-1.3,1],[10.4,'ring',0,.1,6],[11.8,'vee',-1.2,.6],[13.8,'pair',0,1],[15.1,'ace',0,1.1],[17.1,'abreast',0,.8],[19.0,'wall',.5,.3,5],[20.2,'pincer',0,-.5],[21.8,'line',0,.2,5]]
};
const VOLLEYS={home:['twin','fan','slash','fan'],hexatron:['fan','cross','spine','twin'],triarch:['twin','slash','backslash','fan'],vantaPrism:['spine','cross','fan','halo'],eclipseSovereign:['slash','halo','backslash','cross'],
 metronox:['spine','halo','twin','cross'],kagero:['slash','backslash','slash','cross'],nullstar:['halo','spine','halo','fan'],mothership:['twin','fan','cross','fan']};
function squadrons(realm){
 const q=TEMPER[realm],out=[],v=VOLLEYS[realm];let k=0;
 const add=(at,cls,x,y,o={})=>out.push({at,cls,x,y,side:Math.sign(x)||(out.length%2?1:-1),path:'hold',...o});
 for(const [at,kind,x,y,n]of SCRIPT[realm]){
  k++;const shot=v[k%4],d=1/q.pace;
  if(kind==='vee'){
   add(at,'lead',x,y,{seq:[[1.25*d,shot],[2.25*d,'twin'],[3.2*d,v[(k+1)%4]]]});
   for(const s of[-1,1])add(at+.24+(s>0?.16:0),'wing',x+s*2.7,y-s*1.25,{seq:[[1.5*d+(s>0?.34:0),'dart'],[2.55*d+(s>0?.3:0),'dart']],ram:s===(k%2?1:-1)});
  }else if(kind==='pair')for(const s of[-1,1])add(at+(s>0?.2:0),'wing',s*2.5,y+s*.55,{path:'swap',seq:[[1.05*d+(s>0?.3:0),'dart'],[1.95*d+(s>0?.3:0),k>4?'twin':'dart']],ram:k>3&&s>0});
  else if(kind==='step')for(const s of[-1,1])add(at+(s>0?.16:0),'wing',s*2.6,y+s*.5,{path:'step',seq:[[1.0*d+(s>0?.42:0),'dart'],[2.0*d+(s>0?.55:0),s>0?shot:'dart']],ram:k>4&&s<0});
  else if(kind==='abreast')for(let i=0;i<4;i++)add(at+i*.10,'wing',(i-1.5)*2.35,y+(i%2?.35:-.35),{path:'hold',seq:[[1.15*d+i*.24,'dart'],[2.35*d+(3-i)*.24,'dart']],ram:i===(k%4)});
  else if(kind==='pincer')for(const s of[-1,1])for(let i=0;i<2;i++)add(at+i*.42+(s>0?.22:0),'wing',s*4,y+(i?-1.5:.9)*s,{path:'sweep',side:s,seq:[[.95+i*.05,'dart'],[1.35+i*.05,'dart'],[1.75+i*.05,'dart']]});
  else if(kind==='lance')add(at,'lead',x,y,{path:'post',seq:[[1.75*d+.25,'lance'],[3.2*d+.25,'lance']]});
  else if(kind==='ace')add(at,'ace',x,y,{path:'ace',seq:null});
  else for(let i=0;i<n;i++){
   const a=i/n*6.2832+.5,p=kind==='line'?[x+(i-(n-1)/2)*.35,y+(i%2?.5:-.5),i*.36]:kind==='wall'?[x+((i%2)*2-1)*1.75+(i>3?-.0:0),y+(i>1&&i<4?-1.25:1.1)*(i>3?0:1),(i>1)*.22]:[x+Math.cos(a)*2.1,y+Math.sin(a)*1.55,i*.06];
   add(at+p[2],'drone',p[0],p[1],{path:kind,a0:a,cx:x,cy:y});
  }
 }
 return out.sort((a,b)=>a.at-b.at);
}
export function combat(i,route=[],options={}){
 if(i===2&&TEMPER[options.realm])return {...combat(i,[]),realm:options.realm,temper:TEMPER[options.realm],plan:squadrons(options.realm),enemyCap:cap(options.enemyCap),room:cap(options.enemyCap)+3,beams:[],later:[],lances:0,ace:null};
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
 f.bursts.push({id:f.uid++,t,fxAge,x,y,z,kind:o.hp?'hit':rock?'rock':'enemy',rockIndex:rock?o.index:null,r:o.r||(o.cls==='ace'?2.3:o.cls==='lead'?1.35:o.cls==='drone'?.8:o.k?1.14:1),cls:o.cls,vx:o.vx||0,vy:o.vy||0});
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
// Volleys of the campaign, as offsets around the lane they are aimed at. A halo
// leaves its middle open: the way out is to stay where you are.
export const VOLLEY={dart:[[0,0]],twin:[[-1.15,0],[1.15,0]],fan:[[-2.05,0],[0,0],[2.05,0]],spine:[[0,-1.5],[0,0],[0,1.5]],slash:[[-1.6,-1.05],[0,0],[1.6,1.05]],backslash:[[-1.6,1.05],[0,0],[1.6,-1.05]],
 cross:[[0,0],[-1.7,-1.15],[1.7,-1.15],[-1.7,1.15],[1.7,1.15]],halo:[0,1,2,3,4,5].map(i=>[Math.cos(i*Math.PI/3+.5)*2.15,Math.sin(i*Math.PI/3+.5)*1.55]),lance:[[0,0]]};
const TELL={dart:.44,twin:.5,fan:.56,spine:.56,slash:.56,backslash:.56,cross:.68,halo:.72,lance:.95};
export const tell=a=>TELL[a]||.53;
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
function enlist(f,u){
 const c=CLASS[u.cls],q=f.temper;
 if(u.cls!=='ace'&&f.enemies.length>=f.room)return;
 if(u.cls==='drone'&&f.enemyCap<5&&f.uid%4===3)return;
 const hp=c.hp+(u.cls==='ace'?q.ace:u.cls==='drone'?0:q.hp);
 const e={id:f.uid++,cls:u.cls,sector:2,type:u.cls,start:u.at,u,path:u.path,side:u.side,baseX:u.x,baseY:u.y,x:u.x,y:u.y,z:-90,k:u.cls==='lead'||u.cls==='ace'?1:0,
  hp,maxHp:hp,hit:-9,slot:0,seq:u.seq,si:0,next:Infinity,charge:0,attack:'dart',phase:0,bank:0,wave:1,marked:false,dive:0,ox:0,oy:0,jx:0,jy:0,seen:0,cool:0,vx:0,vy:0,shape:c.shape};
 if(u.cls==='ace'){f.ace=e;e.round=0;e.next=u.at+1.7;e.attack='fan'}
 else if(e.seq){e.next=u.at+e.seq[0][0];e.attack=e.seq[0][1]}
 steer(f,e,0,0,null);e.px=e.x;e.py=e.y;e.pz=e.z;f.enemies.push(e);f.spawned++;
}
function steer(f,e,a,dt,s){
 const c=CLASS[e.cls],side=e.side,x0=e.x,y0=e.y;e.px=x0;e.py=y0;e.pz=e.z;
 const u=clamp(a/1.05),far=(1-u)*(1-u),t=e.start+a;let x=e.baseX,y=e.baseY,z=c.hold;
 e.ox+=(e.jx-e.ox)*(1-Math.exp(-dt*10));e.oy+=(e.jy-e.oy)*(1-Math.exp(-dt*10));
 const late=a-c.stay;
 if(e.cls==='drone'){
  // They spin up out of the haze, close on the pilot, and commit at the mark.
  z=-86+f.temper.drone*a;const round=e.path==='ring'||e.path==='tick'||e.path==='spiral';
  if(round){
   // a clock's ring moves on the step; a spiral starts wide, and winds in
   const q=t*2.6,i=Math.floor(q),coil=e.path==='spiral'?1-smooth(a/2.35):0,w=e.path==='tick'?e.u.a0+(i+smooth((q-i)*3.2))*.5236:e.u.a0+(e.path==='spiral'?5.2*coil+t*1.7:t*1.5),r=(1-.35*smooth(a/3))*(1+1.7*coil);
   x=e.u.cx+Math.cos(w)*2.15*r;y=e.u.cy+Math.sin(w)*1.6*r}
  if(s&&z<-15){const k=dt*(round?1.1:1.7);if(round){e.u.cx+=limit(s.x-e.u.cx,1)*k;e.u.cy+=limit(s.y-e.u.cy,1)*k}else{e.baseX+=limit(s.x-e.baseX,1.2)*k*(1+(e.id%3)*.25);e.baseY+=limit(s.y-e.baseY,1)*k}}
  else if(s&&!e.marked){e.marked=true;e.markX=x;e.markY=y;f.dives++}
  if(e.marked){x=e.markX;y=e.markY;e.dive=smooth((z+15)/13)}
 }else if(e.path==='sweep'){
  // In from the flank, across the bow, and gone.
  const w=clamp((a-.15)/2.35);x=side*(11-22*w);y=e.baseY+.8*Math.sin(w*Math.PI)*(e.baseY>0?-1:1);z=-12.5-6*Math.cos(w*Math.PI)*.4;
  if(a>2.6)z+=(a-2.6)**2*30;
 }else if(e.path==='ace'){
  x=2.9*Math.sin(a*.95+.6)*smooth(a/1.6);y=.75+1.15*Math.sin(a*1.9+.3);z=c.hold+1.6*Math.sin(a*.7);
 }else{
  // Leads step from lane to lane between volleys; wings weave, or trade places.
  if(e.path==='step'){
   // gone from one lane and there in the next, with nothing in between but where it was
   const w=smooth((a-1.42)/.09)-smooth((a-2.30)/.09)+smooth((a-3.05)/.09);x=e.baseX*(1-2*w);y=e.baseY*(1-w)+(e.baseY*-.4+side*.6)*w;e.step=[1.42,2.30,3.05].reduce((m,q)=>a>q&&a<q+.42?1-(a-q)/.42:m,0);e.stepX=a>3.05?e.baseX:a>2.30?-e.baseX:e.baseX;if(e.step<=0)e.step=0}
  else if(e.path==='swap'){const w=smooth((a-1.35)/.62)-smooth((a-2.45)/.62);x=e.baseX*(1-2*w);y=e.baseY+Math.sin(w*Math.PI)*side*.9}
  else if(e.cls==='lead'){x=e.baseX-side*1.9*smooth((a-(e.path==='post'?2.35:1.55))/.5)+side*2.4*smooth((a-2.6)/.5)*(e.path==='post'?0:1);y=e.baseY+.28*Math.sin(a*2.2)}
  else{x=e.baseX+.85*Math.sin(a*2.4+e.id);y=e.baseY+.5*Math.sin(a*3+e.id*2)}
 }
 if(e.path!=='sweep'&&e.cls!=='drone'){
  z=z+(-88-z)*far;x+=side*far*(e.cls==='ace'?0:9);y+=far*(e.cls==='ace'?16:e.id%2?7:-4);
  if(late>0&&!e.marked){z+=late*late*26;y+=late*late*(e.id%2?5.5:-3.2);x+=side*late*late*3}
 }
 if(e.u.ram&&s&&!e.marked&&late>-.62){e.markX=limit(s.x+limit((s.v||0)*.22,1.2),4.9);e.markY=limit(s.y+limit((s.vy||0)*.22,.95),4);e.marked=true;e.ramAt=t;e.rx=x+e.ox;e.ry=y+e.oy;f.dives++}
 x+=e.ox;y+=e.oy;
 if(e.ramAt!=null){const p=smooth((t-e.ramAt)/.60),w=Math.max(0,t-e.ramAt-.34);x=e.rx+(e.markX-e.rx)*p;y=e.ry+(e.markY-e.ry)*p;z=c.hold+w*w*46;e.dive=p}
 e.x=x;e.y=y;e.z=z;
 if(dt>0){const k=1-Math.exp(-dt*9);e.vx+=((x-x0)/dt-e.vx)*k;e.vy+=((y-y0)/dt-e.vy)*k}
 e.bank=limit(-e.vx*.095,1.0);shapeBasis(e,0,0,e.bank);
}
// A pilot who has been in the sights too long breaks away.
function nerve(f,e,s,dt){
 const c=e.cls;if(c==='drone'||e.path==='sweep'||e.marked||e.z<-32||e.charge>.35)return;
 const on=Math.abs(e.x-s.x)<e.shape[0]*.9&&Math.abs(e.y-s.y)<e.shape[1]*1.3;
 e.seen=on?e.seen+dt:Math.max(0,e.seen-dt*2);e.cool-=dt;
 const limit_=f.temper.jink*(c==='ace'?1.5:c==='lead'?1.25:1);
 if(e.seen>limit_&&e.cool<=0){
  const d=(e.x+e.vx*.1>s.x?1:-1)*(Math.abs(e.x)>3.4?-Math.sign(e.x)*Math.sign(e.x+e.vx*.1>s.x?1:-1):1);
  e.jx=limit(e.jx+d*(c==='wing'?2.2:1.8),3.2);e.jy=limit(e.jy+((e.id+f.volleys)%2?1:-1)*.9,1.4);e.seen=0;e.cool=c==='ace'?1.25:1.05;
 }
}
function open_fire(f,e,s){
 const t=s.t,q=f.temper,kind=e.attack;
 const pressure=smooth((t-2)/13),travel=(.92-.22*pressure)*q.bolt*(e.cls==='ace'?.94:1)*(kind==='halo'||kind==='cross'?1.08:1);
 const lead=kind==='dart'?.30:.20;
 const x=limit(s.x+limit((s.v||0)*lead,1.6),5),y=limit(s.y+limit((s.vy||0)*lead,1.25),4);
 if(kind==='lance'){f.beams.push({id:f.uid++,e,x:e.lockX??x,y:e.lockY??y,at:t,until:t+.36});f.lances++;f.volleys++;f.lastBolt=t}
 else{
  const z=e.z+.6;for(const [dx,dy]of VOLLEY[kind])f.bolts.push({id:f.uid++,x:e.x,y:e.y,z,vx:(x+dx-e.x)/travel,vy:(y+dy-e.y)/travel,vz:-z/travel,tx:x+dx,ty:y+dy,at:t,travel,turn:kind==='slash'?.58:kind==='backslash'?-.58:kind==='spine'?1.57:kind==='dart'?(e.id%2?.7:-.7):0});
  f.rounds+=VOLLEY[kind].length;f.volleys++;f.lastBolt=t;
 }
 e.lockX=e.lockY=undefined;e.charge=0;e.fired=true;
 if(e.cls==='ace'){
  const hurt=e.hp<e.maxHp*.5,list=[VOLLEYS[f.realm][e.round%4],'lance',VOLLEYS[f.realm][(e.round+2)%4],'cross'];e.round++;
  e.attack=list[e.round%4];e.next=t-e.start>7.6?Infinity:t+Math.max(tell(e.attack)+.1,(hurt?1.05:1.35)/q.pace);
 }else{e.si++;const n=e.seq[e.si];e.next=n?Math.max(t+tell(n[1])*.8,e.start+n[0]):Infinity;if(n)e.attack=n[1]}
}
function squad(f,s,dt,holding,hit){
 const t=s.t;
 while(f.next<f.plan.length&&t>=f.plan[f.next].at)enlist(f,f.plan[f.next++]);
 if(holding&&!s.done&&t-f.at>=.115&&f.shots.length<maxShots){f.at=t;f.shots.push({id:f.uid++,x:s.x+(s.shots%2?muzzle:-muzzle),y:s.y,z:-.55,fresh:true});s.shots++}
 for(const e of f.enemies){nerve(f,e,s,dt);steer(f,e,t-e.start,dt,s)}
 moveShots(f,t,dt);
 if(f.ace&&!f.ace.hp&&!f.aceDown){f.aceDown=t}
 for(const e of f.enemies){
  if(!e.hp)continue;
  const T_=tell(e.attack);e.charge=e.next===Infinity?0:clamp(1-(e.next-t)/T_);
  if(e.attack==='lance'&&e.charge>.42&&e.lockX===undefined){e.lockX=limit(s.x+limit((s.v||0)*.16,1),5);e.lockY=limit(s.y+limit((s.vy||0)*.16,.8),4)}
  if(t>=e.next&&e.z<-5&&e.z>-34){
   // Two volleys never land as one wall.
   if(t-f.lastBolt<.21||f.bolts.length>12)e.next=t+.09;else open_fire(f,e,s);
  }
  if(e.z>=-5){e.charge=0;e.next=Infinity}
  if(e.z>-.85&&!e.passed){e.passed=true;if(Math.hypot((e.x-s.x)/(e.cls==='drone'?1.22:1.5),(e.y-s.y)/(e.cls==='drone'?1.0:.86))<1)hit(e.cls==='drone'?12:16);else f.evades++}
 }
 for(const b of f.beams){if(b.e.hp<=0)b.until=Math.min(b.until,t);else if(!b.spent&&t-b.at>.03&&Math.abs(s.x-b.x)<.92&&Math.abs(s.y-b.y)<.66){b.spent=true;hit(17)}}
 for(const b of f.bolts){const nz=b.z+dt*b.vz;if(b.z<0&&nz>=0){const d=-b.z/b.vz;if(Math.hypot((b.x+b.vx*d-s.x)/1.02,(b.y+b.vy*d-s.y)/.63)<1)hit(11)}b.x+=b.vx*dt;b.y+=b.vy*dt;b.z=nz}
 keep(f.enemies,alive);keep(f.bolts,visibleBolt);keep(f.bursts,freshBurst,t);keep(f.beams,burning,t);
}
const burning=(b,t)=>t<b.until;
export function stepFight(f,s,dt,holding){
 const t=s.t;
 const hit=damage=>{
  if(t<f.protect||t-s.hitAt<.70)return;
  f.protect=t+.8;s.hull=Math.max(0,s.hull-damage);s.hitAt=t;if(!s.hull)s.done=true;
 };
 if(f.realm)return squad(f,s,dt,holding,hit);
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

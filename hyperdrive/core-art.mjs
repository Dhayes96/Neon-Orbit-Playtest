import {movies} from './core-cinema.mjs';
import * as T from './vendor/three.module.min.js';
import {drawTri,lightBatch,sawPosition,sweepAngle,TAU,unit} from './tri-laser.mjs';

// Faceted solids share one stream: saw teeth, crystal faces and escort hulls.
// These are real depth-tested surfaces. The separate light pass rides on top.
function solids(group){
 const geometry=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(3456),3);
 const colors=new T.BufferAttribute(new Float32Array(3456),3),color=new T.Color();
 geometry.setAttribute('position',positions.setUsage(T.DynamicDrawUsage));
 geometry.setAttribute('color',colors.setUsage(T.DynamicDrawUsage));
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,
  forceSinglePass:true,fog:false,toneMapped:false});
 const o=new T.Mesh(geometry,mat);o.frustumCulled=false;o.renderOrder=6;group.add(o);
 let n=0;
 function tri(a,b,c,col){
  color.setHex(col);
  for(const v of [a,b,c]){
   positions.setXYZ(n,...v);colors.setXYZ(n++,color.r,color.g,color.b);
  }
 }
 function end(alpha){
  geometry.setDrawRange(0,n);o.visible=n>0;mat.opacity=alpha;
  if(n){positions.needsUpdate=true;colors.needsUpdate=true}
  n=0;
 }
 return {tri,end};
}
// The parts the powers were taken as (titans/trophies.mjs), flown in depth. Each
// one falls back to the solid it replaces until its picture is ready.
function gear(group){
 const made=new Map(),pool=[];let n=0;
 // a stand-alone flight runs in its own frame; the shelf is in the game's
 const shelf=()=>{try{return (window.RVCubex||window.parent.RVCubex)?.trophies}catch{return null}};
 function skin(id){
  let k=made.get(id);if(k)return k;
  const p=shelf()?.part(id);if(!p)return null;
  const map=new T.CanvasTexture(p.img);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  k={w:p.w,h:p.h,mat:new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false,fog:false,toneMapped:false,forceSinglePass:true})};made.set(id,k);return k;
 }
 const card=new T.PlaneGeometry(1,1);
 return {
  put(id,x,y,z,k,a=0,rx=0,ry=0){
   const s=skin(id);if(!s)return false;
   let m=pool[n];if(!m){m=new T.Mesh(card,s.mat);m.frustumCulled=false;m.renderOrder=6;group.add(m);pool.push(m)}n++;
   m.visible=true;m.material=s.mat;m.position.set(x,y,z);m.rotation.set(rx,ry,a,'XYZ');m.scale.set(s.w*k,s.h*k,1);return true;
  },
  end(alpha){for(let i=n;i<pool.length;i++)pool[i].visible=false;n=0;for(const k of made.values())k.mat.opacity=alpha}
 };
}
const teal=0x00e7ff,lime=0x9dff18;
const spectrum=[0xff3b44,0xff981f,0xffdb33,0x48ff76,0x0dc9ff,0xb160ff];
// Each of the three existing discs has six steel shoes around a hollow
// centre. The small inward teeth and rivets ride the same depth as the rim.
function saw({line,ring,flare,tri,put,reduced},c,s,t){
 for(let j=-1;j<=1;j++){
  const {x,y,z}=sawPosition(c,t,j),a=(reduced?0:8*t)*(j===0?-1:1)+.7*j,r=.38+1.37*unit(t*4);
  const point=(d,k,h=0)=>[x+r*k*Math.cos(d),y+.84*r*k*Math.sin(d),z+.34*r*k*Math.sin(d)+h];
  if(put('disc',x,y,z,r*.98,a*1.6,.38)){
   for(let i=0;i<3;i++){const d=a*2.2+i*TAU/3;for(let q=0;q<5;q++)line(...point(d-q*.12,1.04,.05),...point(d-q*.12-.12,1.04,.05),.085,q?teal:0xeaffff,.9-q*.17)}
   flare(x,y,z+.1,r*.9,teal,.34);continue;
  }
  for(let i=0;i<6;i++){
   const d=a+TAU*i/6;
   const A=point(d,.95),B=point(d+.52,1),C=point(d+1.047,.95);
   const D=point(d+.09,.73,.1),E=point(d+.52,.77,.15),F=point(d+.96,.73,.1);
   tri(A,B,E,0x283542);tri(A,E,D,0x141b2c);
   tri(B,E,C,0x495c69);tri(C,E,F,0x192636);
   line(...A,...B,.046,0x9acfea,.74);line(...B,...C,.043,0x6499b8,.86);
   line(...D,...E,.095,teal);line(...E,...F,.095,teal);
   for(let k=0;k<6;k++){
    const m=d+.076+k*.149;
    const l=point(m,.78,.13),tooth=point(m+.1,.60,.12);
    tri(l,tooth,point(m+.142,.78,.13),k%2?0x13dbef:0x00b5da);
    line(...tooth,...l,.049,teal,.91);
   }
   const pin=point(d,.84,.13);
   ring(...pin,.09*r,.081*r,.052,0xb8e4f8,.67,0,7);
   flare(...pin,.10*r,teal,.99);
  }
 }
 for(const o of c.fx){
  const k=unit((s.t-o.t)/.24);if(k>=1)continue;
  const p=sawPosition(c,o.t-c.at,o.side);
  line(p.x,p.y,p.z,o.x,o.y,o.z,.21,teal,.76*(1-k));
  flare(o.x,o.y,o.z,.62,0xafffff,1-k);
  if(!reduced)for(let i=0;i<9;i++){
   const a=i*2.4,dx=Math.cos(a),dy=Math.sin(a),r=(.55+(i%3)*.28)*k;
   line(o.x+dx*r,o.y+dy*r,o.z,o.x+dx*(r+.38),o.y+dy*(r+.38),o.z+.22,.054,i%3?teal:0xffae48,1-k);
  }
 }
}
function grid({line,flare,tri,put,reduced,worn},c,s,t){
 function box(x,y,z,r,alpha,scope=false){
  for(let j=0;j<4;j++){
   const dx=j<2?1:-1,dy=j%2?1:-1,X=x+dx*r,Y=y+dy*r;
   const depth=r*.73;
   line(X,Y,z+depth,X,Y,z-depth,.066,lime,.91*alpha);
   for(const dz of [-1,1]){
    const Z=z+dz*depth;
    // Lighter lines span the cage. The eight illuminated corner pads
    // lock to targets without washing out the flight reticle.
    if(dx===1)line(X,Y,Z,x-r,Y,Z,.057,lime,.48*alpha);
    if(dy===1)line(X,Y,Z,X,y-r,Z,.057,lime,.48*alpha);
    line(X,Y,Z,X-dx*r*.28,Y,Z,.087,lime,alpha);
    line(X,Y,Z,X,Y-dy*r*.28,Z,.087,lime,alpha);
    flare(X,Y,Z,.245,lime,.83*alpha);
    if(dz===1&&!scope){const k=r*.62,q=[[-1,1],[1,1],[1,-1],[-1,-1]].findIndex(e=>e[0]===dx&&e[1]===dy);if(put('corner',X-dx*k*.5,Y-dy*k*.5,Z,k,-q*Math.PI/2))continue}
    if(scope)continue;
    const pad=(xx,yy)=>[X+xx,Y+yy,Z],size=.046*r;
    const a=pad(-size,-size),b=pad(size,-size),d=pad(-size,size),e=pad(size,size);
    tri(a,b,e,0xb8fc25);tri(e,d,a,0xfcff91);
   }
   if(scope||reduced)continue;
   for(let k=0;k<6;k++){
    const u=(t*1.12+k*.17+j*.31)%1;
    const a=X+dx*.53*u,b=Y+Math.sin(k*5+j)*u*.46;
    const step=.078*(1-u);
    line(a-step,b,z+depth,a+step,b,z+depth,.091,lime,1-u);
   }
  }
 }
 if(!worn)box(s.x,s.y,-.3,1.78,.8);
 for(const m of c.marks)box(m.o.x,m.o.y,m.o.z,(m.o.r||1)*(2.05-unit((s.t-m.at)*5.2)),1,true);
 for(const o of c.fx){
  const u=unit((s.t-o.t)/.29);if(u>=1)continue;
  box(o.x,o.y,o.z,o.r*(1+u),1-u,true);
  line(s.x,s.y+.56,-.37,o.x,o.y,o.z,.16,lime,1-u,t*4);
 }
}
function prism({line,flare,tri,put,reduced},c,s,t){
 const x=s.x,y=s.y,z=.12,r=2.09*unit(t*4+.24);
 const angle=reduced?0:t*.47;
 // Open crown, with light passing through a cut edge instead of an
 // opaque face over the ship. Each splinter has its own depth and bevel.
 for(let i=0;i<10;i++){
  const a=angle+i*TAU/10,dx=Math.cos(a),dy=Math.sin(a);
  const point=(h,b,d)=>[x+r*(h*dx-b*dy),y+r*(h*dy+b*dx)*.79,z+d+.57*Math.sin(2*a)];
  const A=point(.89,-.23,-.12),B=point(1.04,.014,.18),C=point(.84,.26,-.32);
  const tip=point(i%2?1.25:1.14,.33,-.22),D=point(.76,.14,.02);
  const P=point(i%2?1.12:1.0,0,0);if(put('shard'+i%2,...P,r*(i%2?.46:.38),Math.atan2(dy*.79,dx)-Math.PI/2+(i%2?.10:-.12),.25*dy,.35*dx)){flare(...P,.62,0x8d46ff,.30);continue}
  tri(A,tip,B,0x544180);tri(B,tip,C,0x160e32);tri(A,D,B,0x120928);tri(B,D,C,0x6433a8);
  line(...A,...tip,.04,0x9857ff,.81);
  line(...tip,...B,.068,i%3?0xb667ff:0xffc7a2,.83);
  line(...D,...C,.077,0xe18aff,.86);
  flare(...B,.31,0x8d46ff,.65);
 }
 const u=unit((s.t-c.flash)/.5);
 if(u<1){
  const q=c.fx.at(-1),X=q?.x??x,Y=q?.y??y+2.7,Z=q?.z??-25;
  const edge=x+(X<x?-1:1)*r*.91;
  // Keep the reflected fan at the reflecting edge. It converges on the
  // struck target, with an orange-white glint at the point of contact.
  for(let i=0;i<6;i++){
   const d=i-2.5;
   line(edge,y+.45,z,X+d*.73,Y+d*.91,Z,.195,spectrum[i],.89*(1-u));
  }
  flare(edge,y+.45,z,.93,0xffca89,.94*(1-u));
  flare(edge,y+.45,z,1.1,0xffdea8,.74*(1-u),.074);
 }
}

// How each rig is worn in flight, where the way ahead has to stay open.
const under=new T.Vector3();
const WORN={
 quantize:{set(p){p.size=.82}},
 prismGuard:{set(p){p.size=.66}},
 starWarrior:{set(p,c,s,t,reduced,centre){p.free=centre;p.wing=[]}},
 triLaser:{set(p,c,s,t){p.turn=sweepAngle(c,t)-Math.PI/2;p.size=1.04}},
 hexSaw:{rig:'sawVolley',set(p,c,s,t,reduced,centre){p.free=centre;const lit=1-unit((t-1.25)/.45);
  p.blades=[-1,0,1].map(j=>{const q=sawPosition(c,t,j),hot=c.fx.filter(o=>o.side===j).at(-1),d=reduced?0:t;return {x:q.x,y:q.y,z:q.z,r:.55+1.25*unit(t*4),from:-.4,tip:-.62+.10*Math.sin(d*5+j),lean:.16*j,spin:(j?1:-1)*d*13,k:lit*unit(t*9),heat:hot?1-unit((s.t-hot.t)/.28):0}})}},
 phantomStep:{set(p,c,s,t,reduced,centre){p.flat=under.set(centre.x+s.x,centre.y+s.y-.10,centre.z);p.size=.80;if(c.dash)p.dodge={since:t-c.dash.at,dx:c.dash.side,dy:0}}}
};
const draw={triLaser:drawTri,hexSaw:saw,quantize:grid,prismGuard:prism};
export function coreArt(scene,cam,ship,armour=null){
 const group=new T.Group();scene.add(group);group.position.set(0,.65,2.7);group.visible=false;
 const lights=lightBatch(group),bodies=solids(group),parts=gear(group),fx={...lights,tri:bodies.tri,put:parts.put};
 const cinema=movies(group,ship),centre=new T.Vector3(0,.65,2.7);let dress=null;
 function frame(f,s,playing,reduced=false){
  fx.reduced=reduced;fx.wide=cam.aspect>1.07;fx.worn=false;
  const c=f.core;
  group.visible=!!(playing&&c&&c.age<c.dur);dress=null;
  if(!group.visible){parts.end(1);cinema.frame(f,s,false,fx);return}
  const t=c.age,fade=unit((c.dur-t)*5.6),kit=armour&&WORN[c.id],rig=kit&&(kit.rig||c.id);
  if(rig){armour.want(rig);if(armour.ready(rig))fx.worn=true}
  if(fx.worn){
   // what the rig needs to know: the same words the road uses (see powerState in index.html)
   const last=c.fx.at(-1),since=Math.min(last?t-(last.age??t):9,c.id==='prismGuard'&&c.flash>c.at?s.t-c.flash:9),b=(c.at+t)*2.15;
   const p={id:rig,t:c.at+t,age:t,left:c.dur-t,beat:b%1,step:Math.floor(b),since,hit:Math.exp(-since*7)};kit.set?.(p,c,s,t,reduced,centre);
   dress=()=>armour.pose(scene.parent,cam,ship,p,reduced);fx.wing=p.wing;
  }else fx.wing=null;
  fx.put=fx.worn?()=>true:parts.put;
  lights.begin(fade);
  if(t<.43&&!reduced&&c.id!=='triLaser'){
   const u=t/.43,r=1.15+4*u;
   lights.ring(s.x,s.y,0,r,r,.14,c.id==='eventHorizon'?0xffbb54:0xb7eaff,.84*(1-u),0,42);
  }
  cinema.frame(f,s,true,fx);draw[c.id]?.(fx,c,s,t);
  parts.end(fade);bodies.end(fade*(c.id==='prismGuard'?.84:.96));lights.end();
 }
 frame.render=(renderer,world,eye,plain)=>cinema.render(renderer,world,eye,look=>{if(dress)dress();else armour?.hide();plain(look)});
 return frame;
}

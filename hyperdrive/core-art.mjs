import {movies} from './core-cinema.mjs';
import * as T from './vendor/three.module.min.js';
import {drawTri,lightBatch,sawPosition,TAU,unit} from './tri-laser.mjs';

// Faceted solids share one stream: saw teeth, crystal faces and escort hulls.
// These are real depth-tested surfaces. The separate light pass rides on top.
function solids(group){
 const geometry=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(3000),3);
 const colors=new T.BufferAttribute(new Float32Array(3000),3),color=new T.Color();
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
const sky=0x93eaff,frost=0xddeeff,teal=0x00e7ff,gold=0xffb139,lime=0x84ff35;
const spectrum=[0xff3b44,0xff981f,0xffdb33,0x48ff76,0x0dc9ff,0xb160ff];
function saw({line,ring,flare,tri},c,s,t){
 for(let j=-1;j<=1;j++){
  const {x,y,z}=sawPosition(c,t,j),a=24*t*(j===0?-1:1)+.7*j,r=.38+1.37*unit(t*4);
  const point=(d,k,h=0)=>[x+r*k*Math.cos(d),y+.84*r*k*Math.sin(d),z+.34*r*k*Math.sin(d)+h];
  for(let i=0;i<10;i++){
   const d=a+TAU*i/10,A=point(d,.47),B=point(d+.46,1),C=point(d+.58,.54),D=point(d+.3,.24,.06);
   tri(A,B,C,i%2?0x1d6390:0x2e7b93);tri(A,D,C,0x0c2c5f);
   line(...A,...B,.15,teal);line(...B,...C,.055,0xd4ffff);
   line(...B,...point(d+.05,.97),.09,teal,.42);
  }
  ring(x,y,z+.08,.52*r,.44*r,.11,teal,1,a,24,.17*r);
  ring(x,y,z+.12,.27*r,.224*r,.09,0xe6ffff,.77,a,6,.09*r);
  flare(x,y,z+.13,.7*r,teal,.76);
  line(x,y,z,x+j*.33,y,z+Math.min(5,23*t),.38,teal,.35);
 }
 for(const o of c.fx){
  const k=unit((s.t-o.t)/.24);if(k>=1)continue;
  const p=sawPosition(c,o.t-c.at,o.side);
  line(p.x,p.y,p.z,o.x,o.y,o.z,.28,teal,1-k);
 }
}
function grid({line,flare},c,s,t){
 function box(x,y,z,r,alpha){
  for(let j=0;j<4;j++){
   const a=j*TAU/4+Math.PI/4,dx=Math.sign(Math.cos(a)),dy=Math.sign(Math.sin(a));
   for(const dz of [-1,1]){
    const X=x+dx*r,Y=y+dy*r,Z=z+dz*r*.62;
    line(X,Y,Z,X-dx*r*.56,Y,Z,.074,lime,alpha);
    line(X,Y,Z,X,Y-dy*r*.56,Z,.074,lime,alpha);
    line(X,Y,Z,X,Y,Z-dz*r*.42,.065,lime,alpha);
    flare(X,Y,Z,.19,lime,.7*alpha);
   }
  }
 }
 box(s.x,s.y,-.3,1.71+.08*Math.cos(t*7),.65);
 const k=(t*1.31)%1;
 box(s.x,s.y,-19*k,1.66+.4*k,.42*(1-k));
 for(const m of c.marks)box(m.o.x,m.o.y,m.o.z,(m.o.r||1)*(2.05-unit((s.t-m.at)*5.2)),1);
 for(const o of c.fx){
  const u=unit((s.t-o.t)/.29);if(u>=1)continue;
  box(o.x,o.y,o.z,o.r*(1+u),1-u);
  line(s.x,s.y+.56,-.37,o.x,o.y,o.z,.21,lime,1-u,t*4);
 }
}
function prism({line,flare,tri,ring},c,s,t){
 const x=s.x,y=s.y,z=.12,r=1.96*unit(t*4+.24);
 const top=[x,y+1.08*r,z],bottom=[x,y-.85*r,z];
 const rim=i=>[x+Math.cos(i*TAU/6+t*.84)*r,y+.04,z+Math.sin(i*TAU/6+t*.84)*r*.77];
 for(let i=0;i<6;i++){
  const a=rim(i),b=rim(i+1);
  tri(a,b,top,i%2?0x451a73:0x060223);tri(a,b,bottom,i%2?0x0c0925:0x321362);
  line(...a,...b,.083,0x67ffac,.9);
  line(...a,...top,.056,0xc392ff,.89);line(...a,...bottom,.055,0x9257ff,.67);
  const w=t*1.43+i*TAU/6,X=x+Math.cos(w)*r*1.18,Y=y+.26*Math.sin(w*2),Z=z+Math.sin(w)*r*.98;
  line(X-.09,Y,Z,X,Y+.22,Z,.09,0xcf9bff);line(X+.09,Y,Z,X,Y+.22,Z,.09,0xb360ff);
  flare(X,Y,Z,.29,0xa74aff);
 }
 ring(x,y+.035,z,r,.13,.086,0x996aff,.46,t,38,r*.76);
 const u=unit((s.t-c.flash)/.53);
 if(u<1){
  const q=c.fx.at(-1),X=q?.x??x,Y=q?.y??y+2.7,Z=q?.z??-25;
  for(let i=0;i<6;i++){
   const d=i-2.5;
   line(x,y+.48,-.23,X+d*(1.27+u),Y+Math.cos(i)*.7,Z,.27,spectrum[i],.93*(1-u),t*5);
  }
  flare(x,y+.33,z+1.3,1.3,0xe6baff,.75*(1-u));
 }
}

const draw={triLaser:drawTri,hexSaw:saw,quantize:grid,prismGuard:prism};
export function coreArt(scene,cam,ship){
 const group=new T.Group();scene.add(group);group.position.set(0,.65,2.7);group.visible=false;
 const lights=lightBatch(group),bodies=solids(group),fx={...lights,tri:bodies.tri};
 const cinema=movies(group,ship);
 function frame(f,s,playing){
  const c=f.core;
  group.visible=!!(playing&&c&&c.age<c.dur);
  if(!group.visible){cinema.frame(f,s,false,fx);return}
  const t=c.age,fade=unit((c.dur-t)*5.6);
  lights.begin(fade);
  if(t<.43){
   const u=t/.43,r=1.15+4*u;
   lights.ring(s.x,s.y,0,r,r,.14,c.id==='triLaser'?0xff3549:0xb7eaff,.84*(1-u),0,42);
  }
  cinema.frame(f,s,true,fx);draw[c.id]?.(fx,c,s,t);
  bodies.end(fade*(c.id==='prismGuard'?.3:.96));lights.end();
 }
 frame.render=cinema.render;
 return frame;
}

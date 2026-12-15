// Four readable attack silhouettes per world. The signal color is shared,
// not the hull. A red emitter always points down the simulation's attack line.
import * as T from '../../hyperdrive/vendor/three.module.min.js';
import {kit,metal,TAU,sat,INK,CARBON,IRON,SILVER,CREAM,GOLD,ORANGE,MINT,CYAN,RED,LIME,VIOLET} from './alloy.mjs';
const {PI,sin,cos,max}=Math,H=PI*.5;
function blackout(k,n){
 let {B,E,C,ring,beam,rock,group}=k;
 const verm=0xe63829,siren=0xff5b34,pearl=0xdde0c9;
 if(n===0){
  // A road flea on two enormous exposed tread-wheels.
  B(0,10,0,13,11,22,0x6a1c2e);B(0,16,-3,12,6,13,verm);
  B(0,14,9,12,6,7,INK);B(0,15,13,8,3,2,GOLD,0,0,0,1);
  for(const s of [-1,1]){
   C(10*s,9,-1,9.3,9.3,7,CARBON,12,0,0,H);
   C(14*s,9,-1,6.6,6.6,2,verm,10,0,0,H);
   C(15*s,9,-1,3,3,2,CREAM,8,0,0,H,.91);
   B(8*s,10,11,3.5,4,12,ORANGE,-.34,s*.21);
  }
 }else if(n===1){
  // A split fairing and blazing tail give the lane-hopper its dart profile.
  E(0,14,-2,6,5,11,CARBON);B(0,19,-2,4,1,11,RED,0,0,0,1);
  for(const s of [-1,1]){
   C(7*s,14,-1,.4,5.3,35,verm,5,H,-s*.29,.24);
   beam(2*s,14,14,13*s,18,-11,3.4,3,GOLD,.53);
   C(10*s,13,-11,3.3,4,7,IRON,8,H);
   C(10*s,13,-15,2.8,2.8,2,ORANGE,8,H,0,0,1);
  }
 }else if(n===2){
  // Three-blade searchlight drone.
  E(0,17,1,9,8,9,pearl);E(0,17,8,7.4,7,5,INK);E(0,18,12,5,4.8,2.7,RED,0,0,0,1);
  for(let i=0;i<3;i++)group(0,0,0,0,(i+.5)*TAU/3,0,()=>{
    B(0,19,10,4,4,10,0xa83c24);
    ring(0,18,15,5.6,1.6,siren,H,0,0,.51,9);
    C(0,18,15,2.2,2.2,4.5,IRON,7);
  });
 }else{
  // Span Breaker, an articulated demolition cab with a rotating beacon.
  B(0,15,0,32,22,30,0xd76827);B(0,21,10,27,13,14,0x352536);
  B(0,23,18,16,4,2,RED,0,0,0,1);B(0,29,0,28,5,24,GOLD);
  C(0,34,0,6,7,6,RED,8,0,0,0,1);
  for(let s of [-1,1]){
   B(18*s,9,-2,10,17,30,CARBON);B(18*s,18,-2,9,4,27,0xf49c39);
   beam(13*s,15,7,17*s,9,21,6,6,IRON);
   B(10*s,9,20,21,11,4,0xefd099,.38,.18*s);
   for(let j=-1;j<=1;j++)B(18*s,20,j*8,8,2,3,CARBON,0,.4);
  }
 }
}
function trench(k,n){
 const {B,E,C,beam,group,ring,rock}=k;
 const coral=0xff5c84,plum=0x813076,salmon=0xf66059,rose=0xffafce;
 if(n===0){
  // Wide-clawed reef crawler.
  E(0,9,0,12,7.4,10,coral);E(0,13,-2,9,5,8,plum);
  for(let s of [-1,1]){
    E(4.4*s,13,7,3.2,3.3,3.3,INK);E(4.4*s,13,9,1.8,2.2,2.1,GOLD,0,0,0,.88);
    for(let j=0;j<3;j++)beam(s*7,9,j*4-8,s*(15+j),1,j*7-12,3,2.9,rose);
    beam(8*s,8,2,s*14,12,9,4.7,3.6,plum);
    E(13*s,12,11,4.6,4.5,6.7,coral,0,-.26*s);C(9*s,15,14,.1,2.8,8,rose,5,H,-.56*s);
  }
 }else if(n===1){
  // A glass-winged ray with long venom tail.
  E(0,13,1,8,5,14,plum,.03);E(0,17,5,4,3,7,coral);
  for(let s of [-1,1]){
    C(10*s,12,-1,1,7,25,0xc24fc0,4,H,-s*.94,.3);
    beam(0,17,9,20*s,12,-7,2,2,rose,.88);
    E(4*s,15,10,2.3,2.3,2.3,RED,0,0,0,1);
  }
  C(0,13,-18,2,.1,16,coral,7,H);
 }else if(n===2){
   // Pulsing bell, bioluminescent eye, trailing tentacles.
   E(0,23,-1,14,10,13,0x98237a);
   C(0,21,-1,12,15,6,0xec58b9,13,0,0,0,.7);
   E(0,22,10,7,6.5,4.4,INK);E(0,22,13,5,4.7,3,RED,0,0,0,1);
   for(let j=0;j<7;j++)group(0,0,0,0,j*TAU/7,0,()=>{
     beam(0,19,10,3,9,11,3.2,3.2,coral,.36);
     beam(3,9,11,1,1,9,1.7,1.7,rose,.71);
   });
 }else{
   // Trench Queen: armored shell, spined crown, grasping coral.
   E(0,18,0,19,17,19,0x752355);C(0,22,0,16,23,9,0xce476e,9);
   E(0,19,15,10,9,7,INK);E(0,21,19,7,7,5,RED,0,0,0,.99);
   for(let j=0;j<8;j++)group(0,0,0,0,j*PI/4,0,()=>{
     C(0,31,14,.3,6,21,j%2?0xfad580:coral,5,.34);
     beam(0,15,13,5,10,24,6,6,plum);beam(5,10,24,9,4,25,3,4,rose,.48);
   });
   E(0,33,0,6,6,6,GOLD,0,0,0,.82);
 }
}
function cinder(k,n){
 const {B,E,C,beam,group,ring,rock}=k;
 const ash=0x46243c,bronze=0xce6b3d,ember=0xff6527,whitehot=0xffde80;
 if(n===0){
  // Ember hound.
  rock(0,12,-2,10,10,14,ash);rock(0,15,9,9,8,8,bronze);
  B(0,15,15,12,2.6,3,RED,0,0,0,1);
  C(0,20,-4,1,5,15,ORANGE,5,-.44,0,0,.84);
  for(let s of [-1,1]){
    C(6*s,21,6,.1,3.7,12,whitehot,5,-.56,0,-s*.38);
    for(let j of [-1,1])beam(6*s,11,7*j,10*s,1,10*j,5,4,0x923743);
  }
 }else if(n===1){
  // Three rotating slag spikes orbit a blazing flint.
  C(0,15,0,0,10,34,0xa63530,7,H);C(0,15,2,1,6,35,ember,6,H,0,0,.78);
  for(let j=0;j<3;j++)group(0,15,0,0,0,j*TAU/3,()=>{
    C(0,8,-1,1,5,24,ash,5,H-.34);
    beam(0,5,14,0,13,-12,3.6,2.2,whitehot,.78);
  });
 }else if(n===2){
  // Open furnace visor floating above clinker shards.
  rock(0,19,0,13,13,13,ash);ring(0,21,0,14,2.3,GOLD,H+.48,.23,0,.69,14);
  E(0,20,9,6,6.5,6,RED,0,0,0,.97);
  E(0,21,13,3,3,3,whitehot,0,0,0,1);
  for(let s of [-1,1]){
    C(9*s,29,0,0,4,14,bronze,5,0,0,-s*.44);
    rock(8*s,6,0,3,4,5,0xc73432);
  }
 }else{
  // The Smelter: single molten face under a horned basalt mantle.
  C(0,16,0,19,13,27,ash,8);C(0,20,0,19,19,5,ORANGE,8,0,0,0,.9);
  C(0,29,0,13,18,11,bronze,8);B(0,29,14,16,7,8,INK);B(0,29,18,12,3,3,whitehot,0,0,0,.86);
  C(0,37,0,.5,10,11,GOLD,6);
  for(let s of [-1,1]){
    rock(s*16,20,-2,12,13,12,0x6b293b,.42,.2,s*.29);
    C(s*19,33,-2,0,6,24,whitehot,6,-.18,0,-s*.54);
    B(s*20,13,8,12,15,16,0x953929);B(s*20,15,16,11,7,3,ember,0,0,0,.92);
    B(s*11,5,0,12,10,19,ash);
  }
 }
}
export function faction(scene,id){
 const palette=[0,ORANGE,0xff58ba,ORANGE][id];
 const hulls=[0,1,2,3].map(n=>{
   let k=kit();[null,blackout,trench,cinder][id](k,n);return k.finish();
 }),pool=[];
 return (foes,t,slow,fx,glow)=>{
   for(let i=0;i<max(foes.length,pool.length);i++){
    const e=foes[i];let m=pool[i];if(!e){m.visible=false;continue}
    if(!m){m=pool[i]=new T.Mesh(hulls[e.kind],metal(.37));scene.add(m)}
    let k=e.kind,A=slow?0:sin(e.age*4.9+e.seed),w=e.wind||0;
    m.geometry=hulls[k];m.visible=true;m.scale.setScalar((e.elite?1.38:1.04)*(slow?1:.61+.39*sat(e.age*5)));
    m.position.set(e.x,(k===0||k===3?.55:id===2?3.5:2.1)*A,e.y);
    m.rotation.set(.19*w+(e.dash>0?.22:0),H-e.a,A*(k===1?.26:.084),'YXZ');
    m.material.uniforms.hit.value=sat(e.hurt*5.3)+.12*w;
    if(k===1){
      let u=cos(e.a),v=sin(e.a),r=e.dash>0?62:30;
      glow.strip(e.x-9*u,14,e.y-9*v,e.x-r*u,12,e.y-r*v,13,palette,.76,.04);
    }
    if(k===2||id===3)glow.quad(e.x,12,e.y,29,27,palette,.44+.09*A,1,1);
    if(e.hp<e.maxHp*.5)glow.quad(e.x,20,e.y,24,24,ORANGE,.51+.07*A,1,1);
    if(e.elite)for(let j=0;j<5;j++)fx.ring(e.x,54,e.y,20,2.6,GOLD,.95,j*TAU/5+t*.54,.87,9);
   }
 };
}

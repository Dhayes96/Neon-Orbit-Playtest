// The pilot, his equipment and the salvage crews. All models use +Z forward.
// These are solid assemblies; body pivot, face, hands and gait animate separately.
import * as T from '../../hyperdrive/vendor/three.module.min.js';
import {kit,metal,sat,mix,TAU,INK,CARBON,IRON,SILVER,CREAM,GOLD,ORANGE,MINT,CYAN,RED,LIME,VIOLET} from './alloy.mjs';
import {headwear, jacket, greave, glove, trail} from './wardrobe.mjs';
const {sin,cos,PI,atan2,abs,max,min}=Math,HALF=PI/2;
const BLACK=0x080919,LEMON=0xd8ff84,TEAL=0x1c7682;
function part(parent,G,M,x=0,y=0,z=0){let mesh=new T.Mesh(G,M);mesh.position.set(x,y,z);parent.add(mesh);return mesh}
function head(outfit=0){
 let k=kit(), {B,E,C,beam,group,stamp,finish}=k;
 const skin=new T.SphereGeometry(1,28,18),pos=skin.attributes.position;
 for(let i=0;i<pos.count;i++){
   let v=pos.getY(i),q=1+Math.min(v,0)*.38;
   pos.setX(i,q*pos.getX(i));pos.setZ(i,pos.getZ(i)+.14*v*v);
 }
 skin.computeVertexNormals();stamp(skin,0,0,0,16,14.5,14.6,LIME,0,0,0,.18);
 // Each eye is a convex lens with sharp ends and a raised graphite gasket.
 for(let s of [-1,1]){
   group(s*7.15,-1.62,12.35,-.15,s*.51,s*.735,()=>{
     for(let lid of [1,0]){
       let lens=new T.SphereGeometry(1,18,12),p=lens.attributes.position;
       for(let i=0;i<p.count;i++){
         let x=p.getX(i),y=p.getY(i);p.setY(i,y*(1-.69*abs(x)**1.45));p.setZ(i,p.getZ(i)-.52*x*x);
       }
       lens.computeVertexNormals();
       stamp(lens,0,0,lid?-.55:0,lid?8.2:7.6,lid?5.5:4.8,2.4,lid?0x207a48:BLACK,0,0,0,lid?0:.39);
     }
     E(-1*s,1.65,2.23,2,1,.3,0xbbffcf,0,0,-s*.16,.85);
     E(2*s,1.05,2.31,.55,.5,.28,CREAM,0,0,0,1);
     E(1*s,-2.55,1.8,2.9,.41,.25,0x396e70,0,0,s*.08,.35);
   });
   if(!outfit)group(15.05*s,-1.36,-1.4,.08,0,-s*.03,()=>{
     C(0,0,0,6.2,6.2,3.5,INK,8,0,0,HALF);
     C(s*2.1,0,0,5.16,5.16,1.3,0xd89542,8,0,0,HALF);
     B(s*2.8,.5,0,1,6.4,2.6,MINT,-.28,0,0,1);
   });
   // recessed cheek marks
   for(let j=0;j<3;j++)E(s*(8+j),-7.1+j*.76,10.1-j*.43,.43,.46,.41,0x197847);
 }
 beam(-3,-8,12.94,-.35,-8.36,13.28,.54,.56,0x125034);
 beam(-.35,-8.36,13.28,3.23,-7.49,13.28,.58,.56,0x125034);
 for(let s of [-1,1])E(s*1.18,-5.43,13.77,.32,.78,.37,0x28703b,0,0,s*.23);
 E(-5.3,11.58,6.3,4,1.14,1.16,LEMON,-.48,.05,.24,.35);
 if(outfit)headwear(outfit,k);
 return finish();
}
function coat(){
 const {B,E,C,beam,finish}=kit();
 C(0,10,0,10.2,7.3,14,CARBON,9);C(0,5,0,9,8.5,4,INK,10);
 C(0,16,0,9.2,11,5,IRON,9);C(0,18,0,8,8,3,TEAL,11);
 B(0,5,8,6,3,2,GOLD);B(0,5,9.3,3,1.6,.6,INK);
 B(0,10,-8,12,15,6,INK,.15);B(0,10,-11,9,11,2,IRON,.15);
 for(let s of [-1,1]){
   beam(s*7,15,6.5,0,9,9,1.85,1.8,0xa9713d);
   B(s*3.4,11,-12,1,8,1,MINT,.13,0,0,1);
   B(7.5*s,6,3,3.8,5,5,0x7f4b33,0,-.26*s,0);
   C(9.5*s,15,-.5,5.1,6.2,6,0xd6903c,7,.11,0,-s*.21);
   B(9.9*s,16,1.8,7,3.2,5,0xffd889,.15,-s*.23,.07*s);
   B(10.72*s,14,4.08,6,1.8,2,0x5b4f46,.1,.15,-.12*s);
   B(10.15*s,13,4.53,4.7,1.1,1,MINT,.1,.15,-.12*s,1);
 }
 C(0,13,9,4.1,4.1,2,GOLD,12,HALF);C(0,13,10.3,3.4,3.4,1,INK,10,HALF);C(0,13,11.2,1.75,1.75,1,MINT,10,HALF,0,0,1);
 return finish();
}
function boot(){
 let {B,C,finish}=kit();
 C(0,-3,0,3.8,3.3,6,IRON,8);B(0,-6,0,6.6,4.5,6,INK,.08);B(0,-9,1,8,5,11,0x53607a,-.085);
 B(0,-10.4,1,8.5,2.6,12,INK);B(0,-8.4,6,6.8,1.12,1.7,MINT,0,0,0,.9);
 B(0,-7.1,2,7.2,1.4,7.5,0xab7842);return finish();
}
function mitt(){
 let {B,C,finish}=kit();
 B(0,-1,4,6,6.4,9,IRON,-.16);B(0,0,8,7.6,7.5,6.1,INK,-.1);
 C(0,.25,8,4.6,4.6,1.35,MINT,9,HALF,0,0,.87);
 B(0,.6,12.2,6.75,6,5.2,0x35455b,-.1);B(0,2,13,6.15,3.45,5.2,0x172135);
 return finish();
}
function held(i){
 let {B,C,E,group,finish}=kit();
 if(i===0){
   B(0,2,15,9,7,11,INK);B(0,3,15,8,6.2,11,0x3ac5c5);
   E(0,3,20,4.8,4.8,4.3,IRON);C(0,3,20,5.6,5.6,2,GOLD,10,HALF);
   C(0,3,24,2.1,2.1,8,0x54889b,8,HALF);
   for(let j=0;j<3;j++)C(0,3,23+j*3,4.9-j*.76,4.35-j*.72,1.63,MINT,10,HALF,0,0,1);
   E(0,3,30,2,2.2,1.2,CREAM,0,0,0,1);
 }else if(i===1){
   B(0,3,17,11,8,17,INK);B(0,4,17,10.3,7,17,0xa32246);B(0,7.6,18,7,.9,6,GOLD,0,0,0,.38);
   C(0,3,21,6.6,6.6,2,GOLD,8,HALF);
   for(let j of [-1,1]){
     C(j*3.55,3,28,3.5,3.4,9,CARBON,8,HALF);C(j*3.55,3,32.6,3.95,3.95,2,GOLD,8,HALF);C(j*3.55,3,33.6,2.41,2.41,1,ORANGE,8,HALF,0,0,1);
   }
 }else if(i===2){
   group(0,2,12,-.29,.22,-.1,()=>{
     C(0,0,0,2.45,2.4,17,CARBON,9,HALF);B(0,0,8.6,17,4,2.6,GOLD);
     C(0,0,11,3,4,6,0x574163,8,HALF);B(0,0,11,7,2,4,0xffbfe5,0,0,0,1);
     C(0,0,31,.36,3.55,39,0xff3b92,7,HALF,0,0,1);B(0,.88,31,1.58,1.15,35,0xffe4fc,0,0,0,1);
   });
 }
 return finish();
}
function baseScarf(){
 const cloth=kit();
 cloth.beam(-1,0,0,-6,-1,-13,7,2,TEAL);cloth.beam(-6,-1,-13,-3,1,-22,4.2,1.6,0x44bfc1);
 cloth.beam(2,0,0,7,-4,-16,4,1.6,0x299d9b);cloth.beam(7,-4,-16,10,-3,-20,3,1.2,0x21726e);
 return cloth.finish();
}
export function pilot(scene,outfit=0){
 let suit=metal(.55),group=new T.Group();scene.add(group);
 const body=part(group,coat(),suit,0,11.9,0),skull=part(group,head(),suit,0,39.5,.6);
 const legs=[-1,1].map(i=>part(group,boot(),suit,i*5,11.9,0));
 const arm=[-1,1].map(i=>part(group,mitt(),suit,i*10.5,24,0));
 const gear=[0,1,2].map(i=>part(arm[1],held(i),suit,0,0,0));
 const scarf=part(group,baseScarf(),suit,-2,28,-8);
 let equipped=0;
 // Rebind only when the outfit changes. None of these changes affect collision,
 // HUD or stats. The same joint transforms and shader are shared by every suit.
 function wear(id){
   id=[1,2,3].includes(+id)?+id:0;
   if(id===equipped)return;
   const replace=(mesh,geo)=>{mesh.geometry.dispose();mesh.geometry=geo};
   replace(body,id?jacket(id):coat());
   replace(skull,head(id));
   for(const foot of legs)replace(foot,id?greave(id):boot());
   for(const hand of arm)replace(hand,id?glove(id):mitt());
   replace(scarf,id?trail(id):baseScarf());
   scarf.position.x=id?0:-2;
   equipped=id;
 }
 // Re-use the pilot's silhouette for a bounded, translucent motion trail.
 const afterGeo=kit();
 for(const m of [body,skull,...legs,...arm])afterGeo.stamp(m.geometry,m.position.x,m.position.y,m.position.z,1,1,1,VIOLET);
 const echoGeo=afterGeo.finish(),shades=[];
 for(let i=0;i<8;i++){
   let shade=part(scene,echoGeo,new T.MeshBasicMaterial({color:0x9f72fb,transparent:true,opacity:.42,depthWrite:false,blending:T.AdditiveBlending}));
   shade.visible=false;shade.renderOrder=3;shades.push(shade);
 }
 wear(outfit);
 return (p,world,pow,gun,reduced,glow,sigils,t)=>{
   if(p.outfit!==undefined&&p.outfit!==equipped)wear(p.outfit);
   let ghost=pow===0&&p.power>0,move=p.move||0,lean=ghost&&p.motion>0&&!reduced?sin(PI*p.motion/.19):0;
   let gait=reduced?0:sin(t*14.5)*move,hop=reduced?0:abs(gait)*2+.64*sin(t*3.3);
   let a=HALF-p.a,fire=p.fire||0,side=p.facing||1;
   let blend=ghost&&p.moveType===2?fire:0;
   group.position.set(p.x,hop+lean*5,p.y);group.rotation.set(-lean*.42+fire*.052,a+blend*.56,-lean*.88*side+.086*gait,'YXZ');
   group.scale.setScalar(1.06);suit.uniforms.hit.value=sat(p.hurt*4);
   body.rotation.y=-.11+.17*gait;body.rotation.x=.105*move;
   // Keep the face readable while the torso and hands can rotate fully to aim.
   let headBias=atan2(sin(a),cos(a)+1.34);
   skull.rotation.set(-.38-.045*move+fire*.08,headBias-a-.56*blend,.036*sin(t*2)-lean*.21,'YXZ');
   skull.position.y=39.6+.39*hop;
   if(equipped===3)scarf.rotation.set(-.075+(reduced?0:.09*sin(t*5)),.13*gait,-.1*gait);
   else if(equipped===2)scarf.rotation.copy(body.rotation);
   else scarf.rotation.set(-.13+.16*sin(t*7),.23*sin(t*5)+.34*gait,.1);
   legs[0].rotation.x=gait*.76;legs[1].rotation.x=-gait*.76;
   legs[1].position.z=ghost&&p.moveType===1?fire*10:0;
   legs[1].rotation.x-=ghost&&p.moveType===1?fire*1.1:0;
   arm[0].rotation.set(ghost?-.13+.5*fire:.89+.38*gait,ghost?.35:.08,.15);
   arm[0].position.z=ghost&&p.moveType===2?fire*15:0;
   arm[1].rotation.set(ghost?-.13:-fire*.15,gun===2?-.18+fire*1.49:-.18,.22);
   arm[1].position.z=ghost?fire*15:-fire*2.5;
   for(let i=0;i<3;i++)gear[i].visible=i===gun&&!ghost;
   for(let j=0;j<shades.length;j++){
     const echo=shades[j],b=world.ghosts[world.ghosts.length-1-j];echo.visible=!!b&&!reduced;
     if(echo.visible){echo.position.set(b.x,0,b.y);echo.rotation.y=HALF-b.a;echo.material.opacity=.32*sat(b.t/b.life)}
   }
   if(ghost){
     glow.quad(p.x,22,p.y,69,69,VIOLET,.49,1,1);
     for(let i=0;i<4;i++)sigils.ring(p.x,2+i*5,p.y,24+i*4,1.6,VIOLET,.85,t*5+i*1.6,1.9,16);
   }
   if(fire&&!ghost&&gun!==2){
     const ax=cos(p.a),az=sin(p.a),x=p.x+ax*29+az*5,z=p.y+az*29-ax*5;
     glow.quad(x,26,z,26,26,gun?GOLD:MINT,fire*.9,1,1);
     glow.strip(x,26,z,x+ax*15,26,z+az*15,5.4,CREAM,.89*fire,.1);
   }
 };
}
function hull(kind){
 const {C,B,E,beam,group,ring,rock,finish}=kit();
 if(kind===0){
   // Jaw skitter: articulated-looking fork, meaty flank plates, cyan-stripped pincers.
   E(0,11,-2,10,8,12,0x9f2634);C(0,16,0,5.5,7.5,6,0x411634,8);
   E(0,18,2,4.1,3,6,RED,0,0,0,.86);
   for(let s of [-1,1]){
     rock(7*s,13,-1,5,6,11,0xf05b39,.3,-s*.12,.5);
     for(let j=-1;j<=1;j++){
       beam(s*7,8,j*6,s*(15-abs(j)*1.4),11,j*8,3.2,3,0xcc5339);
       beam(s*(15-abs(j)*1.4),11,j*8,s*(16-abs(j)*2),1,j*12+4,2,2.4,0xe99959);
     }
     C(s*6,10,12,.1,3.2,11,CREAM,6,HALF,s*-.28,0,.19);
     B(s*4.7,12.5,8,5,2,3,0xffbd38,0,0,s*.28,1);
   }
 }else if(kind===1){
   // A dart with a broken arrowhead profile.
   C(0,13,0,2.3,10.7,31,0x743254,7,HALF);C(0,14,0,1,6,38,0xff4068,6,HALF);
   E(0,19,-3,5,4,8,0x3b1438);B(0,22,-.2,4,1,6,0xffb174,0,0,0,1);
   for(let s of [-1,1]){
     C(9.7*s,14,-1,1,6,28,0xd55289,5,HALF,-s*.46,.17);
     beam(5*s,16,10,17*s,17,-13,2.2,2.3,0xff8aa1,.62);
     C(11*s,14,-8,3.8,3.8,10,INK,7,HALF);C(11*s,14,-13.3,2.6,2.6,1.5,RED,7,HALF,0,0,1);
   }
 }else if(kind===2){
   // A white porcelain artillery eye in a segmented capture harness.
   E(0,17,0,11,12,10,0xb4bdca);E(0,17,5,9,9,8,INK);
   E(0,18,10,5.7,6,4,RED,0,0,0,.98);E(0,20,12,2.6,2.9,1.9,CREAM,0,0,0,1);
   B(0,27,0,4,3,9,ORANGE,.18,0,0,1);C(0,6,0,6.2,2,8,0x855069,7);
   for(let s of [-1,1]){
     B(12*s,16,1,6,16,11,0x6b2639,-.28,0,s*.21);
     B(13.6*s,18.7,1,4.4,14.5,9,0xffe1ba,-.26,0,s*.21);
     B(13*s,18,7,3,8,2.4,RED,-.3,0,s*.18,.95);
     beam(s*11,17,-3,s*17,25,-11,3.6,3.2,0xee5c32);
   }
 }else{
   // Heavy four-lobed mining bell. Radial lights echo its radial attack.
   C(0,13,0,20,16,15,0x882f39,8);C(0,20,0,12,18,7,0xba5641,8);
   C(0,23,0,12,12,3,INK,8);C(0,27,0,5,9,6,GOLD,8,0,0,0,.74);
   E(0,26,2,5,6,5,ORANGE,0,0,0,1);
   for(let i=0;i<8;i++)group(0,0,0,0,i*PI/4,0,()=>{
     if(i%2){
       B(0,13,17,13,20,12,0x4e283b,-.14);B(0,21,18,11,9,13,0xe18334,-.19);B(0,22,24,8,3.3,2,CREAM,0,0,0,1);
       B(0,5,19,9,7,7,IRON);
     }else{C(0,16,18,3.8,3.8,11,CARBON,6,HALF);C(0,16,24,3,3,2,RED,6,HALF,0,0,1)}
   });
 }
 return finish();
}
export function invaders(scene){
 const hulls=[0,1,2,3].map(hull),pool=[];
 return (foes,t,reduced,fx,glow)=>{
   for(let i=0;i<Math.max(foes.length,pool.length);i++){
     let e=foes[i],m=pool[i];
     if(!e){m.visible=false;continue}
     if(!m){m=pool[i]=part(scene,hulls[e.kind],metal(.32))}
     const k=e.kind,u=sat(e.age*5),w=e.wind||0,A=(reduced?0:sin(e.age*5+e.seed));
     m.visible=true;m.geometry=hulls[k];m.position.set(e.x,(k===0?.8:k===3?1:2)*A+(e.dash>0?3:0),e.y);
     m.rotation.set(w*.23+(e.dash>0?.27:0),HALF-e.a,A*(k===1?.21:.1),'YXZ');
     m.scale.setScalar((e.elite?1.42:1.08)*(reduced?1:.64+.36*u));
     m.material.uniforms.hit.value=sat(e.hurt*5.5)+.13*w;
     if(k===2)glow.quad(e.x,8,e.y,22,23,RED,.57,1,1);
     if(k===1){
       let x=e.x-12*cos(e.a),z=e.y-12*sin(e.a);
       glow.strip(x,11,z,x-cos(e.a)*(e.dash>0?49:19),12,z-sin(e.a)*(e.dash>0?49:19),10,0xf64284,.74,.07);
     }
     if(e.elite){for(let j=0;j<5;j++)fx.ring(e.x,41,e.y,18,2.5,GOLD,.96,j*TAU/5+t*.5,.87,9)}
     if(e.hp<e.maxHp*.5){glow.quad(e.x,19,e.y,25,25,ORANGE,.57+.18*A,1,1)}
   }
 };
}
export function fleet(scene){
 const {C,E,B,group,finish}=kit();
 C(0,0,0,16,12,4,0x454564,14);C(0,2.6,0,8,16,3,0x86a4a5,14);C(0,0,0,16.5,16.5,1.4,LIME,16,0,0,0,1);
 E(0,4,0,7,5,7,0x24657d);E(0,6,0,5,3.4,5,MINT,0,0,0,.49);
 for(let j=0;j<6;j++)group(0,0,0,0,j*TAU/6,0,()=>B(0,3.4,11.2,4,1.3,3.3,CREAM,0,0,0,.86));
 const shape=finish(),m=metal(.25);
 let ships=[0,1,2].map(()=>part(scene,shape,m));
 return (p,on,t,glow)=>{
   for(let i=0;i<3;i++){
     let u=ships[i];u.visible=on;if(!on)continue;
     const a=t*2.6+i*TAU/3,x=p.x+cos(a)*55,z=p.y+sin(a)*46-6;
     u.position.set(x,28+4*sin(t*4+i),z);u.rotation.set(.21*cos(a),t*.63,.22*sin(a));
     glow.quad(x,24,z,31,26,LIME,.57,1,1);glow.quad(x,1,z,17,17,LIME,.43,1);
   }
 };
}

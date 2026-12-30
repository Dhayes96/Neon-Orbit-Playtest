// Moving parallax layers for three specific places. There are no floating
// obstacles in the playable rectangle: all of this architecture is outside it.
import * as T from '../../hyperdrive/vendor/three.module.min.js';
import {kit,metal,hash,TAU,sat,INK,CARBON,IRON,SILVER,CREAM,GOLD,ORANGE,MINT,CYAN,RED,LIME,VIOLET} from './alloy.mjs';
const {sin,cos,hypot,PI,max,abs}=Math,H=PI/2;
export function place(scene,g,m,x=0,y=0,z=0){let o=new T.Mesh(g,m);o.position.set(x,y,z);scene.add(o);return o}
function atmosphere(scene,id){
 const a=new Uint8Array(65536);for(let i=0;i<a.length;i++)a[i]=hash(i+87)*255;
 const tex=new T.DataTexture(a,256,256,T.RedFormat);tex.magFilter=tex.minFilter=T.LinearFilter;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true;
 const mat=new T.ShaderMaterial({uniforms:{dust:{value:tex},time:{value:0}},depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
 fragmentShader:`varying vec2 v;uniform sampler2D dust;uniform float time;
 float n(vec2 p){return texture2D(dust,p/256.).r;}
 float fb(vec2 p){return .52*n(p)+.255*n(p*2.1)+.128*n(p*4.5)+.061*n(p*9.9)+.034*n(p*18.1);}
 void main(){
  vec2 p=v;float t=time;
  float b=fb(p*vec2(13.,15.)+vec2(t*.097,-t*.03));
  float v2=fb(p*vec2(25.,56.)+vec2(-t*.06,0.));
  vec3 sky;
  `+(id===1?`
   vec3 water=vec3(.056,.088,.19)+vec3(.16,.21,.31)*pow(v2,2.);
   float sunBand=1.-smoothstep(.0,.14,abs(p.y-.86));
   vec3 dusk=mix(vec3(.79,.35,.31),vec3(.134,.118,.247),smoothstep(.8,1.08,p.y+b*.073));
   sky=mix(water,dusk,smoothstep(.74,.89,p.y+.09*b));
   sky+=vec3(.9,.45,.18)*sunBand*(.12+.35*pow(b,2.));
   sky+=vec3(.6,.38,.12)*exp(-abs(p.x-.65)*8.)*smoothstep(.56,1.,p.y)*n(p*vec2(15.,255.));
  `:id===2?`
   float shaft=pow(max(.0,sin(p.x*53.-p.y*23.+1.9*b+t*.17)),5.);
   sky=mix(vec3(.007,.024,.116),vec3(.005,.445,.557),pow(p.y,1.35));
   sky+=vec3(.064,.266,.25)*b+vec3(.12,.28,.28)*p.y*(.22+b*.78)*shaft;
   sky+=vec3(.16,.43,.29)*pow(p.y,7.)*v2;
  `:`
   vec3 floor=vec3(.23,.041,.058)+vec3(.99,.33,.016)*pow(v2,2.);
   sky=mix(floor,vec3(.18,.046,.087)+vec3(.66,.19,.085)*pow(b,1.39),smoothstep(.5,.8,p.y));
   sky+=vec3(.48,.16,.016)*exp(-abs(p.y-.8)*5.)*(.3+b);
   sky+=vec3(.31,.083,.011)*sin(p.y*8.+b)*v2;
  `)+`
  gl_FragColor=vec4(sky,1.);
 }`});
 const sky=place(scene,new T.PlaneGeometry(2,2),mat);sky.renderOrder=-999;sky.frustumCulled=false;
 return t=>mat.uniforms.time.value=t;
}
function span(scene,frame){
 const {B,C,E,beam,group,rock,finish}=kit();const OR=0xba432a,oxide=0x7f2a24,edge=0xf3703b;
 // A second suspension span. The angled cantilever on each tower and strands
 // on separate depth planes give a readable silhouette above the road in mobile.
 const base=-100,pier=244;
 for(let i=0;i<53;i++){
   let x=-1170+i*60,h=36+hash(i)*162+44*sin(i*.28),z=-565+hash(i*2)*175;
   B(x,base+h/2,z,63,h,61,i%3?0x26344d:0x354561);
   for(let n=0;n<4;n++)for(let j=0;j<4;j++)if(hash(661+i*12+n*3+j)>.48){
     B(x-22+n*14,base+h-8-j*12,z+31,7,4,2,i%2?0xffbd6e:0x8eddef,0,0,0,.78);
   }
   if(i===25||i===31){C(x,base+h+52,z,3,35,111,0x636777,4);B(x,base+h+100,z,4,40,4,CREAM,0,0,0,.7)}
   else B(x,base+h+9,z,29,19,41,0x445373);
 }
 for(let i=0;i<24;i++)rock(i*110-780,-168,-347,155,99+hash(i)*63,100,0x344363,0,.5,.1);
 for(let j=0;j<2;j++){
   let x=185+j*590;
   for(let z of [-123,-215]){
     B(x,-20,z,75,147,58,0x3c4152);
     B(x,112,z,34,259,39,OR);B(x,195,z,28,124,35,OR);
     for(let s of [-1,1])B(x+s*14,127,z+19,4.5,250,5,edge);
     for(let s of [19,80,135,194,235])B(x,s,z,37,6.5,45,oxide);
     B(x,257,z,31,8,40,edge);B(x,265,z,9,9,10,RED,0,0,0,1);
   }
   for(let y of [36,78,119,159,198,235])B(x,y,-169,24,9,78,OR);
 }
 for(let z of [-120,-215]){
   B(480,1,z,2230,31,14,oxide);
   for(let [start,end,y1,y2,dip] of [[-437,185,35,249,99],[185,775,249,249,181],[775,1397,249,35,99]]){
     const N=26;
     let X=start,Y=y1;
     for(let j=1;j<=N;j++){
       let q=j/N,x=start+q*(end-start),y=y1+q*(y2-y1)-4*q*(1-q)*dip;
       beam(X,Y,z,x,y,z,5.4,5.4,edge);
       if(j<N){B(x,y/2,z,1.88,y,2.1,OR);if(j%2===0)B(x,y+1,z,4.1,4.1,5.1,CREAM,0,0,0,1)}
       X=x;Y=y;
     }
   }
   for(let i=0;i<35;i++){
     let x=-541+59*i;
     beam(x,-10,z,x+25,13,z,3,3,edge);beam(x+25,13,z,x+59,-10,z,3,3,edge);
     B(x,18,z,22,2,3,0xffb251,0,0,0,1);
   }
 }
 B(480,4,-165,2380,10,98,0x171b2b);
 // Flanges, lot lights, service rails and low beam housings outer lanes.
 for(let z of [15,805]){
   B(480,-30,z,2260,61,29,oxide);B(480,4,z,2260,11,14,OR);
   B(480,13,z,2260,3.5,7,edge);B(480,18,z,2260,3,7,0xff9450);
   for(let i=0;i<39;i++){
     let x=-392+46*i;B(x,8,z,6,24,11,OR);B(x,20,z,5,3,7,i%3?GOLD:CREAM,0,0,0,.83);
     if(z===15&&i%5===1){
       C(x,65,z,1.9,3.8,130,oxide,7);beam(x,129,z,x+23,144,z,4,4,0x984737);
       B(x+31,144,z,25,3,7,0x3a3747);B(x+31,142,z,18,3,6,CREAM,0,0,0,1);
     }
   }
 }
 for(let [x,s] of [[0,-1],[960,1]]){
   B(x+310*s,-27,409,620,49,745,0x232432);
   for(let y of [145,325,521,680])B(x+310*s,-1,y,620,1,6,0xa28046);
   for(let j=0;j<12;j++){
     const X=x+s*(30+j*56);
     for(let z of [228,430,615]){
       B(X,-1,z,34,1,2.7,0x6d7487);
       if(j>3&&hash(j*z)>.48){
         B(X,12,z,52,16,27,j%2?0x50607d:0x9b4629);B(X,23,z,26,11,23,0x253645);
         B(X-s*26,13,z,2,4,26,GOLD,0,0,0,1);
       }
     }
   }
   for(let j=0;j<48;j++){
     let z=45+j*15.3;B(x-s*1.5,1.4,z,3,2,8,j%2?0x7d8995:0xffae45,0,0,0,.6);
   }
 }
 // Broken sodium reflection under the bridge.
 for(let j=0;j<68;j++){
   let x=hash(j)*1570-281,z=-122+hash(j+1)*96;
   B(x,-88+hash(j+7)*15,z,18+hash(j+31)*68,1.8,2,0xd16d53,0,0,0,.6);
 }
 place(scene,finish(),frame);
 return (t,fx,glow,slow,m)=>{
   for(let i=0;i<7;i++)glow.quad(-315+230*i,143,16,63,67,0xffb156,.67+.1*sin(i+t*2),1,1);
   for(let x of [185,775])glow.quad(x,265,-121,35,35,RED,.7+.2*sin(t*4),1,1);
   if(!slow)for(let j=0;j<55;j++){
     let q=(t*1.91+hash(j+8))%1,x=hash(j*8+5)*998-18-q*19,z=hash(j+110)*805,h=(1-q)*130;
     fx.strip(x,h,z,x+3,h+13,z,1.2,0xa9c6ff,.32*sin(PI*q),.15);
     if(q>.78)fx.ring(x,.9,z,(q-.78)*38,1,0xc4ddfa,(1-q)*1.4,0,TAU,8);
   }
   if(m.buff>0)for(let z of [228,430,615])for(let dy of [-40,40])glow.strip(0,1,z+dy,960,1,z+dy,3,MINT,.51);
 };
}
function fan(K,x,y,z,Ht,col,spin=0){
 K.group(x,y,z,0,spin,0,()=>{
  let {beam,E,C}=K;
  C(0,10,0,3,7,22,col,6);
  for(let i=-2;i<=2;i++){
    let a=i*.35,q=Ht*(.69+hash(x+i*3)*.38),u=q*sin(a),v=q*cos(a),zz=5*i;
    beam(0,11,0,u*.73,v*.6,zz,5,5,col);beam(u*.73,v*.6,zz,u,v,zz,3.7,3.7,col);
    beam(u*.73,v*.6,zz,u+9,v*.78,zz,2.8,2.8,col);
    C(u,v,zz,1.9,2.5,5,0xffbdd9,6,0,0,0,.82);
  }
 });
}
function basin(scene,frame){
 const K=kit(),{B,C,E,beam,group,rock,ring,finish}=K;
 const sea=0x0c4c6b,reef=0x28677f,ion=0x76ffdf,pink=0xf062a1;
 // A drowned leviathan's fossil. Its open rib cage is now a reef.
 for(let i=0;i<39;i++){
   let x=i*55-472,z=-119-hash(i+22)*107;
   rock(x,-76,z,79,65+hash(i)*173,74,i%2?0x245577:0x163659,0,hash(i),.42);
   if(!(i%2))fan(K,x,-15,z,48+hash(i+5)*84,i%4?0x947edf:0x31bfa6,i*.17);
 }
 group(454,63,-118,-.15,-.19,-.045,()=>{
   const bone=0x6a9b9d,lip=0xb2d5ba;
   for(let i=0;i<=10;i++){
     let x=-21+i*49,d=1-i*.057;
     group(x,sin(i*.7)*22,-i*14+.67*i*i,0,-.14,.16*sin(i),()=>{
       rock(0,49,0,37,22,20,bone);
       C(0,77,0,1,10,47,lip,6,0,.02,.41);
       for(let j of [-1,1]){
         beam(0,43,0,-6,23,67*j,16,14,bone);
         beam(-6,23,67*j,-12,-19,88*j,12,15,lip);
         beam(-12,-19,88*j,1,-70,60*j,11,12,bone);
       }
     },d);
   }
   group(-95,23,1,.015,-.95,.04,()=>{
     rock(0,11,0,108,76,83,0x587486,.12,.45,.12);
     rock(0,-16,59,80,32,57,bone);
     rock(0,-70,52,74,14,62,0x80aa9a);
     for(let i of [-1,1]){
       E(41*i,29,53,33,29,19,0x092a46,.12,.4*i,i*.19);
       E(41*i,26,69,11,14,6,ion,.1,.4*i,i*.23,.85);
       C(73*i,65,3,0,24,112,bone,7,-.39,.02,-.49*i);
       C(46*i,-48,88,11,.1,43,lip,6);
       C(63*i,-45,63,12,.1,49,lip,6);
       beam(9*i,37,73,62*i,62,56,15,15,lip);
       for(let j=0;j<3;j++)C(i*(6+j*11),-42,107-j*2,6,.1,24+j*5,lip,6);
     }
   });
 });
 // Clusters of vent chimneys, axial coral fans and luminous shelf mushrooms.
 for(let j=0;j<61;j++){
   let x=j<23?j*46-25:j%2?-18:981,z=j<23?-12:39+(j-23)*20.6;
   let q=hash(j),r=23+q*29,h=17+hash(21+j)*49;
   rock(x,-8,z,r,h,r*.8,j%2?reef:sea,.2,q,.3);
   if(j%3===1)fan(K,x,h*.39,z,36+q*46,j%2?pink:VIOLET,q);
   for(let i=0;i<3;i++){
     let X=x-11+i*10,Z=z+q*11-11,sz=hash(i*7+j)*23+14;
     C(X,sz*.46,Z,4,7,sz,0x175179,7);
     C(X,sz,Z,5,4,3.8,i%2?0x72e4fc:0xb461d6,7,0,0,0,.51);
     C(X,sz+2,Z,3.2,3,1,0x162c46,7);
   }
 }
 for(let i=0;i<32;i++)rock(i*32-12,-8,807,23,19+hash(i)*17,17,sea,.2,hash(i),.3);
 for(let i=0;i<37;i++){
   let q=i*2.363;
   const x=480+cos(q)*(609+hash(i)*312),z=401+sin(q)*(548+hash(i+1)*231);
   rock(x,-392,z,90,110+hash(i+3)*211,147,i%3?0x0c4c6b:0x0e264a,.1,q,.51);
 }
 place(scene,finish(),frame);
 const K2=kit();
 for(let j=0;j<20;j++){
   const x=hash(j*3)*242-134,y=hash(j+5)*81,z=hash(j+73)*65;
   K2.rock(x,y,z,10,4,3,j%3?0x54c6cc:0x80dcba,-.05,.12,-.13,.13);
   K2.C(x-11,y,z,4,0,7,0x539db4,4,0,0,H);
 }
 const school=place(scene,K2.finish(),frame);
 let J=kit();
 J.E(0,0,0,37,19,35,0x9651b7,.03,0,0,.17);J.C(0,-10,0,26,39,13,0xb983e2,14,0,0,0,.53);
 J.ring(0,-16,0,38,2.2,0xdda1ff,H,0,0,.87,18);
 for(let j=0;j<9;j++){
   let a=j*TAU/9,x=cos(a)*22,z=sin(a)*22;
   J.beam(x,-12,z,x-5,-41,z,2.4,2.4,0x9564ca,.8);J.beam(x-5,-41,z,x+5,-55-hash(j)*27,z+5,1.6,1.6,0x6dc8ef,.8);
 }
 const bell=J.finish();
 const jellies=[0,1,2].map(()=>place(scene,bell,frame));
 return (t,fx,glow,slow,m)=>{
   school.position.set(((t*30+572)%1710)-272,112+14*sin(t*.46),-45);school.rotation.y=.29*sin(.51*t);
   for(let i=0;i<jellies.length;i++){
     let j=jellies[i],x=266+i*221+27*cos(t*.21+i),y=141+24*sin(t*.86+i*4);
     j.position.set(x,y,-54-i*12);j.rotation.z=.11*sin(t+i);j.scale.set(.78+.04*cos(t),.81+.1*sin(t+i),.8);
     glow.quad(x,y,-28,82,82,VIOLET,.46,1,1);
   }
   for(let j=0;j<(slow?0:48);j++){
     let q=(hash(j)+t*.22)%1,x=hash(j+311)*1010-26+6*sin(q*TAU+2*j),z=hash(j+56)*820,y=q*108;
     let r=1.8+hash(j+32)*3.4;
     fx.quad(x,y,z,r,r,ion,.41*sin(q*PI),.75,1);
     if(j%4===0)glow.quad(x,y,z,13,13,CYAN,.3*sin(q*PI),1,1);
   }
   if(m.buff>0)for(let j=0;j<4;j++){
     const r=50+((t*110+140*j)%560);
     glow.ring(480,1.5,430,r,10,MINT,.29*(1-r/621),0,TAU,46);
   }
 };
}
function crucible(scene,frame){
 const {B,C,E,beam,group,rock,ring,finish}=kit();
 const obs=0x251931,rust=0x814136,ember=0xeb551f;
 // A furnace cut into a range of hexagonal basalt. Three hanging chains
 // and the eclipsed star over its mouth are the arena's distant landmark.
 for(let j=0;j<49;j++){
   let x=j*43-545,h=55+hash(j+61)*279;
   if(abs(x-480)<147)h*=.23;
   C(x,-105+h*.5,-251,38,55,h,0x482037,6,.13,.01,.18);
   if(j%3===1)C(x,-79+h*.5,-199,4,9,h*.76,0xbe3920,5,.19,-.02,.17,.53);
 }
 for(let i=0;i<38;i++){
   let x=i*33-103,h=52+hash(i+51)*88,z=-34-hash(i+7)*23;
   if(abs(x-480)<110)h*=.41;
   C(x,-57+h/2,z,18,27,h,obs,6,.09,.11,.06);
   C(x,h-57,z,16,18,5,i%2?0x86362d:0x5e3141,6,.06,.11,.06);
   if(i%4===0)C(x,-26+h/2,z,4,7,h,ORANGE,6,.09,.11,.06,.77);
 }
 for(let s of [-1,1]){
   group(480+176*s,0,-59,0,0,-s*.12,()=>{
     C(0,98,0,18,45,215,0x422039,7);
     C(0,215,0,1,24,69,0x1e172e,7);
     for(let i of [50,97,142,186]){
       C(0,i,0,41-i*.087,42-i*.087,8,rust,8);
       C(0,i+6,0,41-i*.087,41-i*.087,4,GOLD,8,0,0,0,.59);
     }
     B(0,110,28,5,130,4,ORANGE,.084,0,0,.85);
   });
   for(let j=0;j<23;j++){
    let f=j/22,x=480+s*(191+480*f),y=178-128*sin(f*PI)+49*f;
    ring(x,y,-73,12,3.2,j%2?0x5e3e3f:0x916248,0,j%2?.97:.1,.4,.08,9);
   }
   for(let i=0;i<21;i++){
     let z=i*41,x=480+s*(497+hash(i+15)*7),h=30+hash(i+3)*66;
     C(x,-44,z,23,35,h+109,0x31132c,6);
     C(x,(h+13)*.5,z,24,23,4,ember,6,0,0,0,.81);
     C(x,(h+24)*.5,z,19,24,9,0x60343c,6);
   }
 }
 for(let j=0;j<23;j++){
   let x=22+j*42;
   C(x,-49,810,26,32,114,0x382039,6);C(x,8,810,25,25,4,ORANGE,6,0,0,0,.73);
 }
 for(let j=0;j<46;j++){
   let v=hash(j+60),a=j*2.43,x=480+(620+v*320)*cos(a),z=410+(579+v*301)*sin(a);
   C(x,-248,z,66*hash(j+88),99,270+v*173,0x341539,6,-.11,-.03,.17);
   C(x,-94+v*74,z,33,43,9,ORANGE,6,0,0,0,.76);
 }
 place(scene,finish(),frame);
 const disc=kit();
 disc.C(0,0,0,121,128,12,0x1e1024,48,H);disc.C(0,0,8,104,111,4,0x120e1f,40,H);
 for(let j=0;j<44;j++)disc.group(0,0,0,0,0,j*TAU/44,()=>{
   let sz=j%4?8+hash(j)*16:38;disc.C(0,124+sz*.5,2,.1,j%4?5:9,sz,j%2?ember:0xffae32,5,0,0,-.19,.91);
 });
 disc.ring(0,0,8,120,6.7,ORANGE,0,0,0,1,40);disc.ring(0,0,11,116,2.6,GOLD,0,0,0,1,42);
 const discM=metal();discM.fragmentShader=discM.fragmentShader.replace('haze*.81','haze*.24');
 const sun=place(scene,disc.finish(),discM,480,164,-151);
 return (t,fx,glow,slow,m)=>{
   sun.rotation.z=-.057*t;sun.rotation.x=-.28;
   for(let j=0;j<17;j++){
     let a=j*TAU/17-.057*t;
     glow.quad(480+120*cos(a),164+117*sin(a),-131-31*sin(a),123,113,ORANGE,.58+.07*sin(t*2+j),1,1);
   }
   for(let i=0;i<(slow?0:73);i++){
     let q=(hash(i)+t*.3)%1,x=hash(i+42)*1000-9+11*sin(i+q*2.9),z=hash(i+60)*820,h=q*108;
     fx.strip(x,h,z,x+2,h-7,z-2,1+hash(i+4)*2,i%2?ORANGE:GOLD,.72*sin(q*PI),.05);
     glow.quad(x,h,z,11,11,ORANGE,.39*sin(q*PI),1,1);
   }
   for(let j=0;j<6;j++)glow.quad(77+j*166,17,10,101,97,ORANGE,.38+.1*sin(j+t*3),1,1);
 };
}
export function vista(scene,map){
 const sky=atmosphere(scene,map),mat=metal(.07);
 mat.fragmentShader=mat.fragmentShader.replace('vec3(.104,.132,.246)',['','vec3(.21,.16,.28)','vec3(.04,.24,.34)','vec3(.36,.07,.063)'][map]);
 const draw=[null,span,basin,crucible][map](scene,mat);
 return (t,fx,glow,slow,m)=>{sky(t);draw(t,fx,glow,slow,m)};
}

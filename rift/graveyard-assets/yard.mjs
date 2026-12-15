// STAGE 50 / GRAVEYARD NINE  •  Only the simulation is authoritative about cover.
// The dock and its broken sister vessel are a handful of merged, static meshes.
import * as T from '../../hyperdrive/vendor/three.module.min.js';
import {kit,metal,sat,mix,TAU,hash,INK,CARBON,IRON,SILVER,CREAM,GOLD,ORANGE,MINT,CYAN,RED,LIME,VIOLET} from './alloy.mjs';
import {dockPlate} from './plate.mjs';
const {sin,cos,PI,abs,hypot,max,min}=Math,H=PI/2,STEEL=0x53677e,BRASS=0xa86b33,RUST=0xad462d,BRIGHT=0x87e5ff;
function place(scene,geo,mat,x=0,y=0,z=0){
 let m=new T.Mesh(geo,mat);scene.add(m);m.position.set(x,y,z);return m;
}
function storm(scene){
 // Project a storm-lit planet and its shear bands across the deep-space gaps.
 const l=256,a=new Uint8Array(l*l);for(let i=0;i<a.length;i++)a[i]=hash(i+26)*255;
 let tex=new T.DataTexture(a,l,l,T.RedFormat);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
 const m=new T.ShaderMaterial({uniforms:{dust:{value:tex},time:{value:0}},depthWrite:false,depthTest:false,
   vertexShader:`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,1.,1.);}`,
   fragmentShader:`
   varying vec2 uv0;uniform sampler2D dust;uniform float time;
   float noise(vec2 p){return texture2D(dust,p/256.).r;}
   float neb(vec2 p){return noise(p)*.49+noise(p*2.07)*.26+noise(p*4.35)*.14+noise(p*9.92)*.08+noise(p*19.85)*.03;}
   float stars(vec2 p){
     vec2 b=floor(p);float v=noise(b+.5);
     vec2 c=vec2(noise(b+67.5),noise(b-91.5));float r=length(fract(p)-.5-.8*(c-.5));
     return smoothstep(.76,.94,v)*(1.-smoothstep(.002,.082,r));
   }
   void main(){
     vec2 p=uv0; p.x*=1.55;vec2 drift=vec2(.002*time,0.);float n=neb(p*vec2(6.,12.)+drift);
     float aur=pow(max(.0,1.-abs(p.y-.84+p.x*.17+(n-.5)*.27)),5.);
     vec3 c=vec3(.009,.016,.051)+pow(n,2.4)*vec3(.22,.135,.45);
     c+=vec3(.20,.036,.38)*aur*neb(p*44.)+vec3(.025,.19,.36)*n*n;
     c+=vec3(.82,.95,1.)*(.70*stars(p*95.)+.4*stars(p*180.)+.21*stars(p*240.));
     float d=length(p-vec2(1.51,.214))-.676;
     float cloud=neb(vec2(p.y*25.,p.x*32.)+neb(p*48.)*2.);
     vec3 planet=vec3(.024,.041,.103)+vec3(.066,.19,.46)*cloud*cloud;
     planet+=vec3(.105,.38,.58)*exp(-abs(d)*24.);
     c=mix(planet,c,smoothstep(-.001,.001,d));c+=vec3(.34,.78,1.)*exp(-abs(d)*193.);
     vec2 sun=p-vec2(1.115,.754);c+=vec3(.96,.39,.11)*(.52*exp(-length(sun)*16.)+exp(-length(sun)*112.));
     gl_FragColor=vec4(c,1.);
   }`});
 const sky=place(scene,new T.PlaneGeometry(2,2),m);sky.frustumCulled=false;sky.renderOrder=-999;
 return t=>m.uniforms.time.value=t;
}
function carrier(){
 const {B,E,C,beam,ring,group,rock,finish}=kit();
 // A gutted orbital carrier listing across the far end of the dock. Exposed
 // transverse ribs, torn armor, coolant conduits and a warm, ruptured intake.
 group(406,-48,-236,-.06,-.12,.095,()=>{
   B(-86,29,-87,1510,147,167,0x162238,.02);
   for(let i=0;i<27;i++){
    let n=i-13,u=n*52,V=hash(i+8),Z=hash(i+2),L=117+V*152;
    if(i<15||i>18){
      B(u,29+V*18,-25,48,136+Z*28,95,IRON,.14,.01,.01);
      B(u,59,27,45,58,14,i%4===0?RUST:STEEL,-.23);
      B(u,49,34,46,24,6,0x1a2638,-.23);
      B(u,17,44,41,25,18,0x0d1425,.21);
      for(let j=-1;j<=1;j++)B(u+j*13,17,54,9,3,2,i%4===1?GOLD:BRIGHT,0,0,0,.8);
      B(u,106,-49,42,8,L*.64,0x53657d,.045,0,.02);
      if(i%3===0){B(u,117,-46,30,24,104,0x475668);B(u,126,-51,27,5,73,0x839298)}
    }
    if(i<10||i>19){
      B(u-24,60,34,7,181,23,0x152438,.1);B(u-25,119,20,6,80,12,0x877366,.1);
      for(let j=0;j<3;j++)B(u,92+j*4,26,46,2,3,0x222837);
    }else{
      beam(u,76,33,u-35*V,117+Z*104,-43,9,11,0x46566e);
      beam(u,76,33,u+41,106+Z*52,32,8,11,0x897363);
      B(u-8,76,17,37,8,69,0x394356,V*.6,Z*.53);
    }
   }
   for(let j=0;j<15;j++){
    let x=-610+j*79;
    B(x,138,-112,4,110*hash(j*5+18)+17,4,STEEL);
    if(j>3&&j<7){B(x,154,-75,61,18,33,0x272d3c);B(x,154,-56,56,6,3,0x6ba5bf,0,0,0,.45)}
   }
   group(125,73,16,-.24,-.21,.24,()=>{
    // Cracked circular engine cowl and luminous core.
    C(0,0,4,91,109,85,0x202b43,18,H);C(0,0,49,82,89,7,0x101329,18,H);
    for(let j=0;j<19;j++){
      let a=TAU*j/20;
      if(j===2||j===6||j===3)continue;
      group(0,0,0,0,0,a,()=>{
       let d=hash(j);
       B(0,93,54,25,21,28+12*d,j%5?0x5e6371:0xcf6938,.18*d,.1*d);
       B(0,84,66,17,4,8,0xffad4a,0,0,0,j%3===0?1:.3);
       B(0,64,55,5,29,6,RUST,0,0,.18);
      });
    }
    ring(0,0,55,55,3,0xff581c,0,0,0,.82,28);ring(0,0,56,44,1.6,GOLD,0,0,0,1,28);
    C(0,0,58,31,28,8,0x4e2933,12,H);C(0,0,63,12,21,6,ORANGE,12,H,0,0,.87);
    E(0,0,68,9,9,7,CREAM,0,0,0,1);
   });
 });
 // Open elevator gantries sweep upward into negative space without crossing the walk mesh.
 for(const [x,z,S] of [[-89,105,1],[1033,201,-1],[-95,533,1],[1060,572,-1],[76,-69,1],[884,-82,-1]]){
  group(x,-8,z,0,S>0?0:PI,0,()=>{
   C(0,13,0,38,45,43,CARBON,10);C(0,37,0,37,39,9,BRASS,10);
   for(let a of [-1,1]){
    B(0,104,18*a,18,134,15,0x906235);B(0,175,18*a,26,20,17,0xc08a4c);
    beam(-7,179,18*a,-160,214,18*a,10,11,0x98703d);
    beam(-7,143,18*a,-160,193,18*a,9,9,0x734b36);
    beam(-8,158,18*a,-42,189,18*a,6,6,0xb79055);
    beam(-105,183,18*a,-118,204,18*a,6,6,0xb79055);
    for(let j=0;j<4;j++)B(-10,60+j*16,a*18,2,4,12,0xffb656,0,0,0,.71);
   }
   B(0,152,0,23,9,54,STEEL);B(-147,206,0,19,22,53,STEEL);
   C(-145,122,0,2,2,168,0x111629,6);B(-145,41,0,19,14,17,ORANGE);
   C(0,190,0,4,6,8,RED,7,0,0,0,1);
  });
 }
 // Broken ship fragments and floating slabs to either side of the accessible hull.
 for(let i=0;i<118;i++){
   let x=i%3?i%2?-107-hash(i)*530:1057+hash(i)*620:-430+hash(i)*1842;
   let y=-350-hash(i+2)*560,z=i%3?-239+hash(i+311)*1379:-636+hash(i+12)*513;
   let sz=9+hash(i+44)**3*95;
   rock(x,y,z,sz*1.6,sz*.95,sz,i%3?0x42526c:0x28304c,hash(i+45)*2,hash(i+100)*3,.6);
   if(i%5===0){B(x+sz,y,z,2*sz,sz*.22,sz*.5,0x7c5a53,.2,.4,.5);B(x+sz,y+6,z,sz*.6,3,6,GOLD,.2,.4,.5,.7)}
 }
 return finish();
}
function shell(){
 const {B,E,C,beam,group,ring,finish}=kit();
 // Irregular perimeter with nested service conveyors, exposed orange umbilicals.
 for(let side of [1,-1]){
   const x=side>0?961:-1;
   for(let j=0;j<17;j++){
     let z=25+j*48,k=j%4;
     B(x+side*20,-32,z,40,59,45,j%3?IRON:0x685747);
     B(x+side*23,-2,z,32,10,42,k===0?BRASS:STEEL);
     B(x+side*33,-8,z,10,21,44,CARBON);
     B(x+side*14,2,z,6,3,26,k===2?GOLD:BRIGHT,0,0,0,.84);
     if(j%4!==2){
       B(x+side*42,-63,z,35,119,8,0x293144);
       beam(x+side*7,-102,z,x+side*79,-24,z,7,7,0x4a5f70);
     }
     if(j%4===1){
       B(x+side*48,8,z,40,41,22,0x556272);
       B(x+side*44,28,z,39,8,23,BRASS);
       B(x+side*42,33,z,30,2,11,CREAM,0,0,0,1);
     }
   }
   for(let i=0;i<4;i++)C(x+side*(44+10*i),-26-i*8,409,5,5,818,i===2?0x985132:STEEL,7,H);
 }
 for(let z of [8,809])for(let j=0;j<20;j++){
   let x=j*48+24;
   B(x,-62,z,46,111,47,IRON);B(x,1,z,45,7,21,j%3?STEEL:BRASS);
   if(j%3===0)B(x,5,z,31,2,5,GOLD,0,0,0,1);
   if(z<100&&j!==9&&j!==10){
     let h=16+hash(j*5)*51;
     B(x,h*.48,-12,37,h,17,0x2d394a);B(x,h,-12,39,9,19,0x555767);
     B(x,h*.6,-2,24,4,3,0xffa14a,0,0,0,j%3===2?.41:.92);
     B(x,h*.33,-7,24,7,13,0x1e2737);
   }
 }
 // Visible docking nodes and apron lamps outlining the grounded play surface.
 for(let [x,z] of [[480,83],[57,383],[903,398],[470,733],[149,131],[800,119],[139,670],[806,686]]){
   for(let i=0;i<4;i++)group(x,0,z,0,i*H+.785,0,()=>{
    B(0,1,38,16,2,4,0x4a646e);B(0,2.2,38,9,.6,2.4,MINT,0,0,0,.41);
   });
 }
 // Sunken turbine bay and flush laminated glass seams. Real depth and parallax.
 C(480,-77,430,101,101,9,0x101833,36);
 for(let j=0;j<32;j++){
   group(480,0,430,0,j*TAU/32,0,()=>{
    B(0,-37,91,18.7,77,4,0x182739);
    B(0,-34,87,6,69,5,j%4?0x2b4252:0x3a6978);
    B(0,-25,84,2,36,1,CYAN,0,0,0,j%4===1?.9:.19);
   });
 }
 for(let j=0;j<8;j++)group(480,0,430,0,j*PI/4,0,()=>{
   B(0,-1,57,3,2,65,0x435a68);B(0,0,72,1,.52,18,0x5a9eaa);
 });
 for(let y of [-6,-36,-72])ring(480,y,430,86,1.9,y===-36?0x3477c0:0x38b1c6,H,0,0,.56,42);
 C(480,-8,430,27,29,15,0x142639,20);C(480,-1,430,25,26,2,0x253c52,20);
 ring(480,.3,430,22,1.4,0x70cce3,H,0,0,.45,22);
 return finish();
}
function turbine(){
 let {C,B,group,ring,finish}=kit();
 for(let j=0;j<12;j++)group(0,0,0,0,j*TAU/12,0,()=>{
   B(0,-3,56,18,4,58,0x254d66,.1,-.29,-.31);
   B(8,-1,53,1.6,2,54,0x43718e,.11,-.29,.11);
   B(4,.6,65,3.4,1.3,17,0x52b7ce,.11,-.29,.11,.6);
 });
 C(0,0,0,31,32,15,0x3b6178,24);ring(0,6,0,26,2.1,MINT,H,0,0,.84,24);
 return finish();
}
function hub(){
 let {B,E,C,ring,beam,group,finish}=kit();
 // A weathered salvage coil. Its chamfered drum follows the blocking circle.
 C(0,3,0,49,51,6,0x0a1224,16);C(0,7,0,44,49,5,STEEL,16);
 C(0,21,0,41,41,25,CARBON,14);C(0,12,0,43,42,3,BRASS,16);
 C(0,26,0,41,41,5,0x247898,16,0,0,0,.47);C(0,41,0,35,39,28,0x26344a,15);
 for(let j=0;j<12;j++)group(0,0,0,0,j*PI/6,0,()=>{
   B(0,27,39,12,38,7,0x465d70,-.09);
   B(0,36,42,9,12,4,j%3?SILVER:BRASS,-.09);
   B(0,19,43.3,5.2,8,1,0x060d1b);B(0,19,44,2.6,6,1,MINT,0,0,0,.74);
   if(j%3===0){B(0,22,45,8,30,5,0x73503b,-.07);B(0,12,48,10,6,4,STEEL)}
 });
 C(0,47,0,40,43,6,0x1e2b37,16);C(0,50,0,35,39,4,0x627188,16);
 C(0,53,0,31,32,3,0x0a1828,18);C(0,57,0,15,19,18,0x173c55,12);
 C(0,60,0,15,15,8,0x62dbe6,12,0,0,0,.74);C(0,67,0,18,18,6,0x3f586c,12);
 C(0,70,0,13,13,2,0x1c2943,12);C(0,71.5,0,7,7,1,MINT,12,0,0,0,.94);
 for(let j=0;j<8;j++)group(0,0,0,0,j*PI/4,0,()=>{
   B(0,59,26,12.4,13,13,j%2?0x536778:0x90704d,-.08);
   B(0,65,26,8,4,11,j%2?0x708596:0xc78d4b,-.08);
   B(0,67.6,26,5,1,4,CARBON,-.08);
 });
 return finish();
}
function cargo(a){
 const {B,C,beam,group,finish}=kit();
 const primary=[0xa04d2e,0x23697b,0x78506a][a],highlight=[0xe08c48,0x38a7aa,0xb58378][a];
 C(0,4,0,32,34,8,0x131d2c,8);C(0,20,0,31.5,31.5,24,primary,8);
 for(let i=0;i<8;i++)group(0,0,0,0,PI/8+i*PI/4,0,()=>{
   B(0,20,29.4,20,18,2,a===1?0x205061:0x6e3937);
   B(10.2,19,30.2,3,29,3.1,0x414652);
   B(-1,20,30,13,3,1.5,0x151828);
   B(0,20,31.3,7,1.5,1,i%2?0xffb647:CREAM,0,0,0,.76);
   B(0,32,28.8,23,5.8,4,highlight);
 });
 C(0,33,0,31,32,5,IRON,8);C(0,36,0,28,30,3,primary,8);C(0,38,0,24,25,1,0x293247,8);
 for(let j of [-1,1]){
   B(j*17,39,0,3.6,3,34,highlight);B(0,40,0,4.6,2,40,highlight,0,j*.7);
   B(0,41,j*14,11,1.2,3.3,SILVER);
 }
 B(0,42,0,9,3,9,INK,0,.785);B(0,43.8,0,4,1.3,4,GOLD,0,.785,0,.82);
 return finish();
}
function gate(){
 const {B,C,group,beam,finish}=kit();
 C(0,2,0,42,43,4,INK,10);
 for(let s of [-1,1]){
   B(20*s,17,0,34,32,36,0x8c4e29);
   B(21*s,32,0,32,5,36,0xe59933);B(35*s,21,0,8,40,30,0xbe6b2a);
   B(35*s,38,0,9,4,22,0x4f392b);
   for(let i=-1;i<=1;i++){
     B(22*s,17+i*8,18.2,20,4,2,0x42293a,.04,0,-s*.19);
     B(22*s,19+i*8,19.4,19,2.5,1.9,0xffb631,.04,0,-s*.19,.78);
     B(23*s,35,i*9,15,1.8,3,0x593826,0,s*.25);
   }
   B(10*s,19,0,3.1,34,38,GOLD,0,0,0,.92);
 }
 // Recessed physical lock with white diamond glyph.
 C(0,21,18,15,15,6,0xffb637,8,H);C(0,21,22,11,11,3,INK,8,H);
 B(0,21,24,10,10,2,GOLD,0,0,.785,1);
 B(0,21,25.4,4.5,4.5,1,CREAM,0,0,.785,1);
 C(0,35,0,10,13,4,CARBON,8);B(0,38,0,9,1,9,GOLD,0,.785,0,.9);
 return finish();
}
function cell(){
 const {C,ring,finish}=kit();
 C(0,7,0,.45,11,14,0xb3ffbf,6,0,0,0,.73);C(0,-8,0,11,.5,16,0x18fbb0,6,0,0,0,.91);
 ring(0,0,0,13,.92,CREAM,H,.08,.07,.88,12);return finish();
}
export function yard(scene){
 let meteor=storm(scene),base=metal();
 const full=dockPlate(),tex=new T.CanvasTexture(full);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
 const plane=place(scene,new T.PlaneGeometry(960,820),new T.MeshBasicMaterial({map:tex,toneMapped:false,alphaTest:.46}),480,0,410);plane.rotation.x=-H;
 const hull=place(scene,carrier(),base),apron=place(scene,shell(),base),fan=place(scene,turbine(),base,480,-20,430);
 const pane=place(scene,new T.CircleGeometry(90,60),new T.MeshBasicMaterial({color:0x0b2844,transparent:true,depthWrite:false,opacity:.45,toneMapped:false}),480,.18,430);
 pane.rotation.x=-H;pane.renderOrder=0;
 const hubs=hub(),boxes=[cargo(0),cargo(1),cargo(2)],lock=gate(),mint=place(scene,cell(),metal(.4));mint.visible=false;
 const props=new Map();
 function draw(world,p,t,fx,glow,slow){
   meteor(t);fan.rotation.y=t*.36;
   for(const [id,m] of props)m.visible=false;
   for(const o of world.obstacles){
     const {id,x,y:z,r,kind}=o,isHub=kind==='hub',isGate=kind==='gate',h=isHub?73:isGate?40:r*1.23;
     let object=props.get(id);
     if(!object){
       let G=isHub?hubs:isGate?lock:boxes[id%3],mat=metal(isGate?.3:0);
       object=place(scene,G,mat,x,0,z);props.set(id,object);
       object.rotation.y=isGate?0:isHub?.25+id*.375:(hash(id*5)-.5)*.87;
       object.scale.setScalar(isHub?r/51:isGate?1:r/34);
     }
     object.visible=true;object.material.uniforms.hit.value=sat(o.hurt);
     // Occluders break into stipple only when the local pilot goes behind them.
     const dz=z-p.y,dx=abs(p.x-x);
     const occlude=dz>0&&dz<r+1.5*h&&dx<r+15?sat((dz/(.47*r)))*sat((r+18-dx)/16)*sat((r+1.5*h-dz)/25):0;
     object.material.uniforms.clipper.value=.78*occlude;
     object.position.y=o.hurt*1.4;
     fx.quad(x+7,.55,z+4,r*1.9,r*1.72,0x020519,.85,1);
     fx.quad(x+10,.58,z+9,r*1.52,r*1.35,0x03071a,.79,.78);
     if(isHub){
       glow.quad(x,47,z,49,50,MINT,.38,1,1);
       glow.quad(x,74,z,21,21,MINT,.59,1,1);
       for(let i=0;i<4;i++)fx.ring(x,54,z,36.3,2,CYAN,.8,t*.86+i*H,.74,8);
       fx.ring(x,.8,z,r+2,1.2,CYAN,.42);
     }else{
       glow.quad(x,1.2,z+6,r*2.1,r*2.1,GOLD,.39,1);
       if(isGate){
         glow.quad(x,26,z+27,49,49,GOLD,.57+.12*sin(t*3.8),1,1);
         glow.quad(x,40,z,49,49,GOLD,.29,1,1);
         for(let i=0;i<3;i++){
           const off=34+((t*14+12*i)%36),alpha=1-(off-34)/36;
           for(let s of [-1,1])fx.strip(x+s*9,1,z+off+6,x,1,z+off,2.7,GOLD,alpha*.78);
         }
       }
       if(o.hp<o.maxHp){
         let hits=1-o.hp/o.maxHp;
         for(let j=0;j<7*hits;j++){
           let a=j*2.32+id*.23;
           let X=x+.7*r*cos(a),Z=z+.7*r*sin(a);
           fx.strip(x,h+2,z,X,h+2,Z,1.8,INK,1,.4);glow.quad(X,h+2,Z,9,8,ORANGE,.7,1,1);
         }
       }
       if(world.pin===o)for(let i=0;i<4;i++){
         let a=t*2+i*H;
         fx.ring(x,h+5,z,r*.81,3.4,CREAM,1,a,1.02,11);glow.ring(x,h+5,z,r*.81,8,GOLD,.46,a,1.02,11);
       }
     }
   }
   mint.visible=!!world.cell;
   if(mint.visible){
     let {x,y:z}=world.cell;mint.position.set(x,22+sin(t*4)*3,z);mint.rotation.set(.22,t*2,.07);
     glow.quad(x,22,z,56,56,0x45ff9a,.96,1,1);glow.quad(x,1,z,68,68,0x1deeab,.76,1);
     for(let i=0;i<3;i++)fx.ring(x,1+i*4,z,14+i*4,1.8,MINT,1,t*4+i*2,2,10);
   }
   // The salvage lamp is kept low. Clear hazard lines and the mint pilot always win.
   glow.quad(504,56,-127,204,204,ORANGE,.62+.1*sin(t*4),1,1);
   for(let [x,z] of [[35,141],[814,61],[919,257],[758,735],[244,742],[109,614],[50,292]]){
     glow.quad(x,1,z,102,115,GOLD,.23+.035*sin(t*4.2+x),1);
   }
   for(let x of [15,946])for(let z=86;z<770;z+=144)glow.quad(x,4,z,43,82,CYAN,.29,1);
   // Hot filings drifting past the lens; sparse and time-locked to the simulation.
   if(!slow)for(let j=0;j<42;j++){
     let k=(hash(j)+t*.15)%1,x=hash(j+81)*995-12+17*sin(j+k*4),z=hash(j+97)*800,h=k*94;
     let s=sin(k*PI),c=j%4===0?MINT:GOLD;
     if(j%5===0)glow.quad(x,h,z,9,9,c,s*.45,1,1);
     fx.strip(x,h,z,x-.8,h-4,z+1.8,1.2,c,s*.58,.23);
   }
 }
 return draw;
}

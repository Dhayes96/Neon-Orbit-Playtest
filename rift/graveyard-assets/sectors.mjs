import * as T from '../../hyperdrive/vendor/three.module.min.js';
import {kit,metal,hash,TAU,sat,INK,CARBON,IRON,SILVER,CREAM,GOLD,ORANGE,MINT,CYAN,RED,LIME,VIOLET} from './alloy.mjs';
import {oceanMesh} from './terrain.mjs';
import {vista,place} from './backlot.mjs';
const {sin,cos,PI,max,min,abs}=Math,H=PI/2;
function road(k,kind,id){
 const {B,E,C,beam,group,ring}=k;
 const ruby=0xda482e,edge=0xfd7942;
 if(kind==='hub'){
   C(0,6,0,46,50,11,0x494653,10);C(0,14,0,41,45,7,0x8e8175,10);
   C(0,22,0,39,37,12,0x80282b,8);
   B(0,44,0,45,50,47,0x9b2929);
   for(let i of [-1,1])for(let s of [-1,1]){
     B(23*i,45,s*23,11,56,11,ruby);B(23*i,45,s*28,5,55,2,edge);
     B(23*i,72,s*23,12,3,12,0x7d252a);
   }
   for(let j of [31,56,66])B(0,j,0,57,4,58,j===66?edge:ruby);
   C(0,72,0,15,17,9,IRON,10);C(0,79,0,10,12,6,0xff4f30,10,0,0,0,.89);
   B(0,45,24,25,12,3,INK);B(0,45,26,17,3,1,0xffde93,0,0,0,.86);
 }else if(kind==='gate'){
   C(0,4,0,35,36,8,IRON,8);
   B(0,20,0,54,27,32,0x80542e);B(0,26,0,52,26,29,GOLD);
   B(0,26,16,48,20,5,INK);B(0,38,0,53,5,34,0xffcf62);
   for(let j=-1;j<=1;j++){
     C(j*15,26,20,5.2,5.2,3,j<0?RED:j===0?GOLD:0x24998b,10,H,0,0,.89);
     B(j*14,41,0,6,2,26,0x361f36,0,.49);
   }
   for(let j of [-1,1]){B(j*24,42,5,5,14,6,IRON);E(j*24,51,5,4,5,4,GOLD,0,0,0,1)}
 }else{
   const coat=[0xbd4036,0x267790,0xac733d][id%3];
   B(0,10,0,55,15,36,0x131725);B(0,16,0,56,13,34,coat);
   B(-4,25,0,30,12,30,0x192036);B(-6,32,0,26,4,31,coat);
   B(12,25,0,6,12,30,0x46759b,0,0,.64);B(-21,25,0,4,12,29,0x313951,0,0,-.57);
   for(let s of [-1,1]){
     for(let x of [-19,18]){C(x,9,s*17,8.2,8.2,6,0x0f1421,10,H);C(x,9,s*20.4,4,4,1,SILVER,8,H)}
     B(28,17,s*12,2,4,8,CREAM,0,0,0,.86);B(-28,17,s*12,2,4,7,RED,0,0,0,.91);
     B(-7,26,s*15,2,11,2,coat);B(1,15,s*17,12,2,2,0xd6ab7c);
   }
   B(-3,35,0,8,1.4,8,0xffba45,0,.785);
 }
}
function reef(k,kind,id){
 const {B,E,C,rock,group,beam,ring}=k;
 const pink=0xf772af,aqua=0x5ddddc;
 if(kind==='hub'){
   rock(0,13,0,49,24,45,0x25587c,.1,.4,.07);rock(1,25,-2,37,27,38,0x236587,-.1,.13,.19);
   for(let j=0;j<10;j++)group(0,0,0,0,j*TAU/10,0,()=>{
     const c=j%3===0?pink:j%3===1?0x32b3ac:0x8c70c5,st=hash(j*7+id)*24+40;
     beam(0,13,27,0,st*.73,36,7,7,c);beam(0,st*.62,34,8,st*.86,40,4.4,4.4,c);
     beam(0,st*.65,34,-2,st,36,4,4,c);beam(0,st*.62,34,-8,st*.86,36,4,4,c);
     E(-2,st,36,3.5,3.5,3.5,0xffc7f6,0,0,0,.79,6);
     C(0,st*.43,22,7,4,st*.55,c,7,0,0,.25);
     C(0,st*.69,22,6,6.5,2,0x8bc4de,7);
   });
   for(let j=0;j<5;j++){let a=j*TAU/5;
     C(cos(a)*14,53,sin(a)*14,1,9,31+j*5,j%2?0x10c8b7:0x5da6fa,6,.17*cos(a),a,.19,.57);
   }
   E(0,55,0,14,13,14,0x93fdff,0,0,0,.55);
 }else if(kind==='gate'){
   E(0,10,-1,35,12,31,0x9b6376,.13);
   for(let j=-4;j<=4;j++){
     const a=j*.32;
     E(sin(a)*18,9+cos(a)*13,cos(a)*8,6.4,6.1,22,0xf0a551,.26,.31*j,0,.35,8);
     E(sin(a)*18,26+cos(a)*5,-12,6.3,23,6.5,j%2?0xea777c:0xffbc5e,-.46,.01,-.26*j,.23,8);
   }
   E(0,26,8,14,14,14,0xffecaa,0,0,0,.86,14);E(-4,34,14,5,4,4,CREAM,0,0,0,1);
 }else{
   let col=[0x6645a1,0x1a8eb7,0x4c76c0][id%3];
   C(0,7,0,28,33,13,0x1d4563,7);
   for(let j=0;j<6;j++)group(0,0,0,0,j*TAU/6,0,()=>{
     let l=16+12*hash(id*17+j);
     C(0,l*.5+6,20,7,10,l,col,5,.32);C(0,l+8,23,0,7,10,aqua,5,.32,0,0,.7);
   });
   rock(0,23,0,21,19,21,col,.22,.5,.27,.35);
   C(0,34,0,9,12,8,0xbd95ff,6,0,0,0,.56);
   C(0,40,0,0,7,9,0xc8fdfd,6,0,0,0,.78);
 }
}
function slag(k,kind,id){
 const {C,B,E,group,ring,beam,rock}=k;
 let stone=0x352538,trim=0x986044;
 if(kind==='hub'){
   const center=id===1;
   C(0,7,0,43,50,14,stone,8);C(0,14,0,43,43,4,ORANGE,8,0,0,0,.85);
   C(0,28,0,38,43,23,0x39263c,8);C(0,39,0,42,38,6,trim,8);
   for(let j=0;j<8;j++)group(0,0,0,0,j*PI/4,0,()=>{
     C(0,26,38,6,9,38,j%2?0x682f31:0x4b3240,5,-.03);
     B(0,27,45,2.5,24,2,ORANGE,0,0,0,.86);
     C(0,49,31,1,8,25+9*(j%2),0x1b1523,5,.23);
   });
   if(center){
     C(0,43,0,26,27,4,0xff6934,12,0,0,0,.74);
     E(0,57,0,17,18,17,ORANGE,0,0,0,.97);
     ring(0,57,0,23,2.4,GOLD,H+.25,0,0,1,18);ring(0,57,0,29,2.8,trim,H-.34,0,0,.42,20);
     E(0,69,3,10,7,11,CREAM,0,0,0,.98);
   }else{
     C(0,53,0,19,26,27,stone,8);C(0,67,0,18,19,5,0xc47d57,8);
     C(0,69.5,0,15,15,2,0x1d172b,8);C(0,71,0,10,11,1.8,0x85bbd3,8,0,0,0,.52);
   }
 }else if(kind==='gate'){
   C(0,6,0,31,36,13,stone,8);C(0,13,0,28,29,3,GOLD,8,0,0,0,1);
   for(let j=0;j<6;j++)group(0,0,0,0,j*TAU/6,0,()=>{
     C(0,24,23,3,9,31,0xb06037,6,.28);C(0,34,25,1,5,14,GOLD,5,.26,0,0,1);
   });
   C(0,28,0,14,4,28,GOLD,6,0,0,0,.96);C(0,45,0,.1,14,16,CREAM,6,0,0,0,1);
   ring(0,30,0,19,2,0xffc241,H,0,0,1,18);
 }else{
   C(0,6,0,30,34,10,stone,6);C(0,18,0,21,25,23,0x5b3543,6);
   C(0,21,0,25,26,4,0xe94d21,6,0,0,0,.88);C(0,30,0,20,25,11,0x412739,6);
   C(0,36,0,15,20,3,trim,6);
   for(let j=0;j<6;j++)group(0,0,0,0,j*TAU/6,0,()=>rock(0,16,23,7,20,7,0x27182c,.18,.06,.02));
   C(0,38,0,10,13,3,0xff6931,6,0,0,0,.78);
 }
}
function roadCar(){
 const {B,C,E,beam,finish}=kit();
 B(0,14,0,110,17,53,0xbb2737);B(0,19,0,104,8,57,0xe44729);B(-9,30,0,53,18,50,0x1b293e);
 B(-15,41,0,44,5,47,0xdb542e);B(15,31,0,13,24,49,0x3e596c,0,0,.56);B(-38,30,0,8,21,49,0x394455,0,0,-.3);
 B(-12,46,0,8,5,33,INK);B(-12,48.6,0,6,2,28,0xffb637,0,0,0,1);
 for(let s of [-1,1]){
   B(54,20,s*19,4,8,14,CREAM,0,0,0,1);B(-55,17,s*18,4,8,17,RED,0,0,0,1);B(36,24,s*7,31,1,4,0xffd589);
   for(let x of [-34,34]){C(x,11,26*s,11,11,8,INK,10,H);C(x,11,30*s,6,6,2,SILVER,9,H)}
   B(0,16,29*s,36,4,2,CREAM);B(-10,30,25*s,3,20,2,0xe46236);
 }
 B(55,13,0,4,7,27,INK);B(56,7,0,3,4,49,SILVER);return finish();
}
function hazard(m,t,fx,glow,car){
 const z=m.hazard,map=m.map;
 if(car)car.visible=false;
 if(!z)return;
 const live=z.age>=z.wait,q=sat(z.age/z.wait);
 if(map===1){
   let y=z.y,X=z.pos,d=z.dir;
   fx.strip(0,1,y,960,1,y,64,RED,live?.18:.1+.1*q);
   for(let j=0;j<37;j++){
     let x=j*26+(t*60%26)*d;
     for(let s of [-1,1])fx.strip(x,1.5,y+s*32,x+16,1.5,y+s*32,2.6,RED,.89);
     if(j%5===0)for(let s of [-1,1])fx.strip(x-10*d,2,y+s*12,x+6*d,2,y,4,CREAM,.42+.53*q);
   }
   if(live){
     car.visible=true;car.position.set(X,0,y);car.rotation.y=d===1?0:PI;
     fx.quad(X+6,.7,y+8,91,46,0x040318,.9,.7);
     for(let s of [-1,1]){
       glow.strip(X+d*48,7,y+19*s,X+d*199,1,y+19*s,8,0xffb451,.31,6.7);
       glow.strip(X-d*50,13,y+19*s,X-d*145,7,y+21*s,10,RED,.71,.1);
       glow.quad(X+d*54,18,y+19*s,28,27,CREAM,.91,1,1);
     }
     glow.quad(X-10*d,49,y,40,37,GOLD,.92,1,1);
   }
 }else if(map===2){
   for(let b of z.vents){
     if(b.age<0||b.age>b.wait+b.life)continue;
     let {x,y,r}=b,on=b.age>=b.wait,Q=sat(b.age/b.wait);
     fx.ring(x,1.5,y,r,3,RED,.89);fx.ring(x,2,y,r*(1-.92*Q),2.5,CREAM,.86);
     glow.quad(x,2,y,99,99,0xff1471,.71*Q,1);
     if(on){
       for(let k=0;k<21;k++){
         let a=k*TAU/21,u=cos(a),v=sin(a),d=hash(k+2)*43,sz=42+(1+sin(k*.63+t*9))*27;
         fx.strip(x+u*d,2,y+v*d,x+u*(d+14),sz,y+v*(d+14),5,k%2?0x91ffff:0xff66b9,.81,.18);
         glow.quad(x+u*d,sz,y+v*d,14,15,CYAN,.59,1,1);
       }
       for(let k=0;k<3;k++)fx.ring(x,5+k*15,y,r-8*k,4,0xadeaff,.66,t+k,4.65,24);
     }else{
       fx.quad(x,13,y,2.2,7.1,WHITE,.97,0,1);fx.quad(x,4,y,2,2,WHITE,.96,0,1);
     }
   }
 }else{
   const C=z.friendly?MINT:RED;
   for(let i=0;i<2;i++){
     const a=z.rot+i*PI,d=z.arms[i];if(d<52)continue;
     let u=cos(a),v=sin(a),x=z.x+u*50,y=z.y+v*50,X=z.x+u*d,Y=z.y+v*d;
     fx.strip(x,1.5,y,X,1.5,Y,32,C,live?.31:.19);
     if(live){
       glow.strip(x,13,y,X,13,Y,32,C,.81);fx.strip(x,14,y,X,14,Y,11,C,1);
       fx.strip(x,14.5,y,X,14.5,Y,4.2,CREAM,.93);glow.quad(X,12,Y,49,49,C,.97,1,1);
     }else for(let j=0;j<d-52;j+=24){
       let h=min(d-50,j+14);
       fx.strip(x+j*u,2,y+j*v,x+h*u,2,y+h*v,3.3,C,.72+.24*q);
     }
   }
 }
}
const WHITE=0xfffbf2;
export function sector(scene,map,w){
 let floor=oceanMesh(scene,map,w),backdrop=vista(scene,map);
 let props=new Map();
 for(let o of w.obstacles){
   let k=kit();[null,road,reef,slag][map](k,o.kind,o.id);
   let obj=place(scene,k.finish(),metal(o.kind==='gate'?.4:0),o.x,0,o.y);
   obj.scale.setScalar(o.r/(o.fixed?50:o.kind==='gate'?36:34));
   obj.rotation.y=o.kind==='gate'?0:(hash(o.id)-.5)*(map===1?.45:1.5);props.set(o.id,obj);
 }
 let cell=kit();
 if(map===2)cell.E(0,0,0,12,12,12,0x86ffdb,0,0,0,.68,14);
 else{cell.C(0,7,0,.01,10,15,0xbdff94,6,0,0,0,.92);cell.C(0,-7,0,10,.01,14,0x36eeb9,6,0,0,0,.92)}
 cell.ring(0,0,0,16,1.2,CREAM,H+.42,0,0,1,18);
 let bonus=place(scene,cell.finish(),metal(.38)),car=map===1?place(scene,roadCar(),metal(.22)):null;
 return (m,p,t,fx,glow,slow)=>{
   floor(t);backdrop(t,fx,glow,slow,m);
   for(let obj of props.values())obj.visible=false;
   for(let o of m.obstacles){
     let {x,y:z,r,id}=o,obj=props.get(id);if(!obj)continue;
     let h=o.fixed?78:o.kind==='gate'?48:36;
     obj.visible=true;obj.position.y=o.hurt*1.62;obj.material.uniforms.hit.value=sat(o.hurt);
     let dx=abs(x-p.x),dz=z-p.y;
     obj.material.uniforms.clipper.value=.78*sat(dz/(r*.47))*sat((r+18-dx)/16)*sat((r+1.6*h-dz)/29);
     fx.quad(x+6,.55,z+7,r*1.86,r*1.52,0x050418,.89,.79);
     if(o.fixed){
       let hue=map===1?RED:map===2?CYAN:id===1&&m.buff>0?MINT:ORANGE;
       if(map===1){
         glow.quad(x,72,z,42,42,m.buff>0?MINT:RED,.51+.27*sin(t*3+id),1,1);
       }else if(map===2)glow.quad(x,55,z,62,62,CYAN,.43+.13*sin(t*2+id),1,1);
       else{
          glow.quad(x,1.4,z,r*2,r*2,hue,.63,1);glow.quad(x,74,z,54,54,id===1?hue:CYAN,.52,1,1);
          if(id===1)for(let i=0;i<4;i++)fx.ring(x,70,z,43,2.4,hue,.91,t*1.8+i*H,.84,10);
       }
     }else{
       if(o.kind==='gate'){
         glow.quad(x,31,z+12,61,61,GOLD,.53+.13*sin(t*2.2),1,1);
         for(let j=0;j<4;j++)fx.ring(x,1.7,z,r+4,1.75,GOLD,.91,t+j*H,1.14,12);
       }
       if(o.hp<o.maxHp)for(let i=0;i<6*(1-o.hp/o.maxHp);i++){
         let a=i*2.372+id;glow.quad(x+cos(a)*r*.55,h,z+sin(a)*r*.55,12,12,ORANGE,.78,1,1);
       }
       if(m.pin===o)for(let i=0;i<4;i++){
         let a=i*H+t*3;fx.ring(x,h+6,z,r*.74,3.2,CREAM,1,a,1.03,10);glow.ring(x,h+6,z,r*.74,8,GOLD,.45,a,1.03,10);
       }
     }
   }
   bonus.visible=!!m.cell;
   if(m.cell){
     let {x,y:z}=m.cell;bonus.position.set(x,22+3*sin(t*3),z);bonus.rotation.y=2*t;
     glow.quad(x,22,z,57,57,MINT,.88,1,1);glow.quad(x,1,z,71,71,MINT,.81,1);
     fx.ring(x,1.8,z,26,2,MINT,.94,t,5.96);
   }
   if(m.buff>0)for(let j=0;j<3;j++){
     fx.ring(p.x,6,p.y,27,2,MINT,.92,j*TAU/3+t*3,1.52,11);
     glow.quad(p.x+24*cos(j*TAU/3+t*3),14,p.y+24*sin(j*TAU/3+t*3),15,15,MINT,.8,1,1);
   }
   hazard(m,t,fx,glow,car);
 };
}

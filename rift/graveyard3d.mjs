/* Rift Break / Graveyard Nine • isolated Stage 50 3-D view.
   Sim X,Y maps to Three X,Z. Height never leaks into combat or the save.
   All sprites, props, models and plate art are original procedural assets. */
import * as T from '../hyperdrive/vendor/three.module.min.js';
import {Traces,TAU,hash,sat,smooth,mix,CREAM,MINT,GOLD,INK,ORANGE,LIME,RED,VIOLET,CYAN} from './graveyard-assets/alloy.mjs';
import {faction} from './graveyard-assets/factions.mjs';
import {sector} from './graveyard-assets/sectors.mjs';
import {yard} from './graveyard-assets/yard.mjs';
import {pilot,invaders,fleet} from './graveyard-assets/cast.mjs';
const {min,max,sin,cos,tan,PI,hypot,abs,exp,sqrt,atan2}=Math;
const bound=(a,b,q)=>min(b,max(a,q)),color=c=>typeof c==='number'?c:parseInt(c.slice(1,7),16);
const WHITE=0xfffced,PINK=0xff388a;
function perspective(camera){
 let focusX=480,focusZ=430,first=true,prior=null;
 const focus=new T.Vector3();
 return (s,w,h,dt)=>{
   const {p,world,cin,superCut,shudder,pow,state,reduced}=s;
   const ratio=w/h,portrait=ratio<.95,scope=bound(415,1045,ratio*321+303);
   const long=scope/ratio,high=portrait?.867:.816;
   let pitch=high,head=0,range=1,slope=0,roll=0,t=world.time;
   const opening=state==='portal'&&!reduced?1-smooth((s.transition||0)/1.48):0;
   const idle=state==='loadout';
   const warp=pow===0&&p.power>0;
   // Position lead stays modest so controls always map to the same plane.
   if(first||world!==prior||!dt||reduced||idle){focusX=p.x;focusZ=p.y;first=false;prior=world}
   const f=1-exp(-dt*(warp?34:12));
   focusX=mix(focusX,p.x,f);focusZ=mix(focusZ,p.y,f);
   focusX=bound(p.x-scope*.115,p.x+scope*.115,focusX);
   focusZ=bound(p.y-long*.097,p.y+long*.097,focusZ);
   let x=focusX,z=focusZ-long*(portrait?.074:.088);
   if(!reduced&&cin){
     const q=cin.age/cin.life,em=smooth(q/.24)*(1-smooth((q-.47)/.53));
     // Cross-camera on a rare crit or a passing hostile. Keep the pilot inside
     // the frame even when the victim's world-space coordinates are distant.
     x=mix(x,bound(p.x-scope*.085,p.x+scope*.085,cin.x),em*.76);
     z=mix(z,bound(p.y-long*.14,p.y+long*.035,cin.y),em*.72);
     pitch-=em*.24;head=(cin.a||0)*em*3.4;roll=(cin.a||0)*em*.57;
     range/=1+em*min(.54,(cin.mult||1)-1);
   }
   if(!reduced){
     if(warp&&p.motion>0){let q=sin(sat(p.motion/.19)*PI);range*=1-.056*q;pitch-=.061*q;roll+=.021*q*p.facing}
     if(shudder>0){x+=shudder*12*sin(t*102.1+.7);z+=shudder*9*cos(t*81.2+.2)}
     if(superCut>0){let pulse=sin(TAU*superCut);range*=1-.1*pulse;pitch-=.08*pulse}
     if(opening>0){range*=1+.29*opening;pitch-=.217*opening;head+=.30*opening;z-=opening*34}
   }
   if(idle){pitch=.645;head=-.24;range*=.82}
   const fov=portrait?43:38;
   const dist=long*range/(2*tan(fov*PI/360));
   if(camera.fov!==fov||camera.aspect!==ratio){camera.aspect=ratio;camera.fov=fov;camera.updateProjectionMatrix()}
   camera.position.set(x+dist*cos(pitch)*sin(head),dist*sin(pitch),z+dist*cos(pitch)*cos(head));
   focus.set(x,0,z);camera.lookAt(focus);
   if(roll)camera.rotateZ(roll);
   camera.updateMatrixWorld(true);
 };
}
function cue(e,t,fx,glow){
   let q=sat(-e.delay/.8),r=e.r*(2.2-1.08*q),c=e.elite?GOLD:RED;
   glow.quad(e.x,1.2,e.y,62,62,c,.27+.59*q,1);
   for(let j=0;j<4;j++)fx.ring(e.x,1.5,e.y,r,2.6,c,.92,t*3+j*PI/2,1.13,7);
   fx.ring(e.x,1.6,e.y,r*.64,1.4,CREAM,.28+.62*q,0,TAU,18);
   fx.quad(e.x,12,e.y,1.8,6,WHITE,.98,0,1);fx.quad(e.x,5,e.y,1.5,1.5,WHITE,.98,0,1);
}
function danger(z,fx,glow){
 if(!z)return;
 const hot=z.age>=z.wait,q=sat(z.age/z.wait),x=y=>z.x+(y-z.y)*z.a;
 const A=x(38),B=x(780),k=hot?42:18+21*q;
 fx.strip(A,.92,38,B,.92,780,k,0xff203e,hot?.41:.16+.12*q);
 for(let s of [-1,1])for(let j=0;j<35;j++){
   let y=38+j*21,w=k/2*s;
   fx.strip(x(y)+w,1,y,x(y+13)+w,1,y+13,1.8,RED,.56+.44*q);
 }
 if(hot){
   glow.strip(A,6,38,B,6,780,48,0xf71d48,.49);
   glow.strip(A,9,38,B,9,780,16,0xff332b,.7);
   fx.strip(A,10,38,B,10,780,9,RED,.94);fx.strip(A,10.5,38,B,10.5,780,4,WHITE,1);
   for(let i=0;i<12;i++){
     let v=(hash(i)+z.age*2.7)%1,y=38+v*733;
     glow.quad(x(y),9,y,30,30,ORANGE,.68,1,1);
   }
 }else{
   for(let i=80;i<770;i+=91){
     let w=x(i);
     fx.strip(w,2,i-7,w,2,i+3,3.5,CREAM,.87);fx.quad(w,2,i+7,1.8,1.85,CREAM,.94);
   }
 }
}
function telemetry(s,fx,glow,front,t){
 const {world:m,p,pow,reduced}=s;
 // Floor-bound shadow patches for independent units (including motion).
 for(let e of m.foes){
   const r=e.r;
   fx.quad(e.x+3,.62,e.y+4,r*1.54,r*1.3,0x010312,.94,.81);
   fx.quad(e.x,.67,e.y,r*1.02,r*.91,0x020518,.87,.62);
   if(e.wind>0){
     if(e.kind===3){
       fx.ring(e.x,1.8,e.y,r+8+e.wind*26,2.3,RED,.88);
       for(let j=0;j<(e.elite?10:7);j++){
         let a=e.a+j*TAU/(e.elite?10:7)+(e.elite&&e.salvo%2?PI/10:0),u=cos(a),v=sin(a);
         fx.strip(e.x+u*r,3,e.y+v*r,e.x+u*(r+35),3,e.y+v*(r+35),3.3,RED,e.wind*.91,.24);
       }
     }else{
       let n=e.kind===1?22:12,shots=e.kind===2?(m.wave>=2?3:2):1;
       for(let k=0;k<shots;k++){
       let a=e.a+(k-(shots-1)/2)*.20,u=cos(a),v=sin(a);
       for(let j=1;j<n;j++){
         let d=j*13;
         fx.strip(e.x+u*d,2,e.y+v*d,e.x+u*(d+8),2,e.y+v*(d+8),2.6,RED,.39+.58*e.wind);
       }
       }
     }
     glow.quad(e.x,22,e.y,r*2.3,r*2.3,RED,.45+.62*e.wind,1,1);
   }
 }
 for(let e of m.queue)if(e.delay<=0)cue(e,t,fx,glow);
 for(let b of m.marks){
   if(b.ink&&!s.splatter)continue;
   let col=color(b.color),r=b.r,a=sat(b.t)*(b.ink?.86:.78);
   fx.quad(b.x,.56,b.y,r*1.47,r*1.34,col,a,b.ink?.91:.62);
   for(let j=0;j<14;j++){
     let d=r*(.72+.75*hash(b.seed+j)),ang=j*TAU/14,u=cos(ang),v=sin(ang),big=j%4===0;
     fx.strip(b.x+u*r*.4,.64,b.y+v*r*.4,b.x+u*d,.64,b.y+v*d,b.ink?r*(big?.56:.29):2.1,col,a,.32);
     if(b.ink)fx.quad(b.x+u*d*1.32,.7,b.y+v*d*1.32,r*(big?.22:.11),r*.16,col,a,.55);
   }
 }
 fx.quad(p.x+5,.72,p.y+4,31,24,0x03081c,.96,.71);
 fx.quad(p.x,.74,p.y,18,13,0x010313,.86,.51);
 const hue=p.power>0?[VIOLET,ORANGE,LIME][pow]:p.hurt>0?RED:p.inv>0?CREAM:MINT;
 glow.quad(p.x,1,p.y,47,47,hue,.34,1);
 for(let j=0;j<3;j++)fx.ring(p.x,1.65,p.y,21.7,1.52,hue,.9,t*.84+j*TAU/3,1.55,12);
 if(p.inv>.05)fx.ring(p.x,2,p.y,29,2.15,hue,.86,t*4,3.12,19);
 if(!m.map)danger(m.hazard,fx,glow);
 for(let i=pow===1?max(0,m.beams.length-3):0;i<m.beams.length;i++){
   const b=m.beams[i],q=sat(b.t/b.life*1.6);
   if(pow===1){
     // Three faces per shard, batched with other effects. The ridge
     // rises above the two shoulders, catching the ember reflection.
     const {tip:[x,z],ridge:[u,v],left:[a,r],right:[bX,bZ]}=s.spikePose(b);
     fx.v(a,22,r,0x645568,q);fx.v(u,31,v,0x371925,q);fx.v(x,23,z,0x170e19,q);
     fx.v(bX,22,bZ,0x2f2639,q);fx.v(u,31,v,0x211424,q);fx.v(x,23,z,0x090715,q);
     fx.v(a,22,r,0xb8a8b1,q);fx.v(u,31,v,0x5c4554,q);fx.v(bX,22,bZ,0x948798,q);
     fx.strip(a,22,r,bX,22,bZ,1.5,0xffe1d5,q);
     fx.strip(a,22,r,x,23,z,1.15,0xff7638,q);
     fx.strip(bX,22,bZ,x,23,z,1.15,0xca3f1f,q);
     fx.strip(u,31,v,x,23,z,3.1,ORANGE,q,.43);
     fx.strip(u,31,v,x,23,z,1.15,CREAM,q,.48);
     glow.quad(x,23,z,10,10,ORANGE,q*.81,1,1);
     continue;
   }
   const c=color(b.c),h=pow===0?14:22;
   glow.strip(b.x,h,b.y,b.u,h,b.v,27,c,q*.27);
   fx.strip(b.x,h,b.y,b.u,h,b.v,7.3,c,q*.85);
   fx.strip(b.x,h+.4,b.y,b.u,h+.4,b.v,2.3,CREAM,q*.94);
   glow.quad(b.u,h,b.v,32,32,c,q*.66,1,1);
 }
 if(m.arc>0){
   let q=sat(m.arc/.215),a=m.arcAngle,r=m.arcColor?54:94,c=m.arcColor?VIOLET:PINK;
   let left=a-1.92+(1-q)*1.31,len=2.14+q*1.64;
   glow.ring(p.x,16,p.y,r*.94,26,c,q*.62,left,len);
   fx.ring(p.x,16,p.y,r*.91,13,c,q*.63,left,len);
   fx.ring(p.x,16.5,p.y,r*.98,4,WHITE,q,left+.08,len-.08);
   fx.ring(p.x,19,p.y,r*1.02,1.5,c,q,left+.31,len-.3);
   for(let j=0;j<9;j++){
     const ang=left+len*j/9,d=r*(.4+.38*hash(j+43));
     fx.strip(p.x+r*cos(ang),16,p.y+r*sin(ang),p.x+d*cos(ang-.43),11,p.y+d*sin(ang-.43),2.1,CREAM,q*.63,.25);
   }
 }
 // Red hostile heads remain legible even if a nearby reactor masks the floor.
 for(let b of m.bullets){
   const c=color(b.c),H=b.enemy?16:21,d=b.enemy?.087:.032,X=b.x-b.vx*d,Z=b.y-b.vy*d;
   glow.quad(b.x,1.25,b.y,21,21,c,.4,1);
   glow.quad(b.x,H,b.y,20,20,c,.88,1,1);
   fx.strip(b.x,H,b.y,X,H,Z,b.r*2,c,.91,.17);
   if(b.enemy){
     let r=b.r+1.35;
     front.quad(b.x,H,b.y,r*1.7,r*1.7,INK,.93,.78,1);
     front.quad(b.x,H,b.y,r*1.54,r*1.54,c,1,.71,1);
     front.quad(b.x,H,b.y,r*.64,r*.64,CREAM,1,.81,1);
     front.ring(b.x,H,b.y,r*.91,1.72,c,1,0,TAU,15);
   }else{
     glow.strip(b.x,H,b.y,X,H,Z,b.r*4,c,.48,.25);
     fx.strip(b.x,H+.1,b.y,X,H+.1,Z,b.r*.88,WHITE,.92,.35);
   }
 }
 for(let b of m.particles){
   if(b.label||b.ink&&!s.splatter)continue;
   let q=sat(b.t/b.life),c=color(b.c),h=12+sin(q*PI)*14;
   if(b.ring){
     let r=9+(1-q)*37;
     fx.ring(b.x,3,b.y,r,q*5,c,q,0,TAU,22);glow.quad(b.x,17,b.y,44,44,c,q*.7,1,1);
   }else if(b.ink){
     fx.quad(b.x,h*q,b.y,b.r*q,b.r*q,c,q,.39,1);
   }else{
     let a=sat(q*1.78);
     fx.strip(b.x,h,b.y,b.x-b.vx*.053,h-3,b.y-b.vy*.053,b.r*q,c,a,.21);
     if(!reduced)glow.quad(b.x,h,b.y,b.r*4,b.r*4,c,.49*a,1,1);
   }
 }
}
export function createGraveyard({canvas,reduced=false,map=0,outfit=0}){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance',stencil:false,preserveDrawingBuffer:false});
 renderer.setClearColor(0x090c20,1);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,9,5300);
 const steer=perspective(camera),hero=pilot(scene,outfit),drones=fleet(scene);
 let deck=null,active=-1,station=null,hostiles=null;
 function mount(world){
   const target=world.map??map;
   if(active===target)return;
   if(deck){scene.remove(deck);release(deck)}
   deck=new T.Group();scene.add(deck);active=target;
   station=active===0?yard(deck):sector(deck,active,world);
   hostiles=active===0?invaders(deck):faction(deck,active);
 }
 const fx=new Traces(scene,false,24576,2),glow=new Traces(scene,true,11208,3),front=new Traces(scene,false,12480,4,true);
 const temp=new T.Vector3(),ray=new T.Raycaster(),ndc=new T.Vector2(),floor=new T.Plane(new T.Vector3(0,1,0),0);
 let width=1,height=1,pixels=1,closed=false;
 function resize(w,h,dpr=1){
   width=max(w,1);height=max(h,1);pixels=min(dpr,2,sqrt(1670000/(width*height)));
   renderer.setPixelRatio(pixels);renderer.setSize(width,height,false);
   camera.aspect=width/height;camera.updateProjectionMatrix();
 }
 function worldToScreen(x,y,up=0){
   temp.set(x,up,y).project(camera);
   return {x:(.5+.5*temp.x)*width,y:(.5-.5*temp.y)*height};
 }
 function screenToWorld(x,y,up=0){
   floor.constant=-up;ndc.set(x*2/width-1,1-y*2/height);ray.setFromCamera(ndc,camera);
   const q=ray.ray.intersectPlane(floor,temp);return q?{x:q.x,y:q.z}:null;
 }
 function draw(s){
   if(closed)return;
   const {world,p,pow,gun}=s,slow=s.reduced??reduced;
   const dt=bound(0,.067,s.dt||0),t=slow?0:world.time;
   mount(world);steer(s,width,height,dt);station(world,p,t,fx,glow,slow);hero(p,world,pow,gun,slow,glow,fx,t);
   hostiles(world.foes,t,slow,fx,glow);drones(p,pow===2&&p.power>0,t,glow);
   telemetry(s,fx,glow,front,t);
   fx.flush();glow.flush();front.flush();
   renderer.render(scene,camera);
 }
 function release(tree){
   const mats=new Set(),geo=new Set(),textures=new Set();
   tree.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)mats.add(o.material)});
   for(const m of mats){
     if(m.map)textures.add(m.map);
     if(m.uniforms)for(const u of Object.values(m.uniforms))if(u.value?.isTexture)textures.add(u.value);
     m.dispose();
   }
   for(const g of geo)g.dispose();for(const t of textures)t.dispose();
   tree.clear();
 }
 function dispose(){
   if(closed)return;closed=true;release(scene);renderer.dispose();
 }
 return {draw,resize,worldToScreen,screenToWorld,dispose};
}

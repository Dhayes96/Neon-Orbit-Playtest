import * as T from './vendor/three.module.min.js';
import {spread} from './dogfight.mjs';
import {createRivals} from './rivals.mjs';

// Bake the plates and their luminous inlays separately. Even the heavy variants
// cost just two hull draws, and never rebuild a mesh when another wing arrives.
function hull(sector,heavy,realm){
 const layers=[{pos:[],norm:[],rgb:[]},{pos:[],norm:[],rgb:[]}];
 const c=new T.Color(),p=new T.Vector3(),n=new T.Vector3(),o=new T.Object3D(),normal=new T.Matrix3();
 function add(g,color,x,y,z,sx=1,sy=1,sz=1,rz=0,lit=false){
  const data=layers[+lit];c.setHex(color);
  o.rotation.z=rz;o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.updateMatrix();
  normal.getNormalMatrix(o.matrix);
  const {position,normal:ns}=g.attributes;
  for(let i=0;i<(g.index?.count??position.count);i++){
   const j=g.index?g.index.getX(i):i;
   p.fromBufferAttribute(position,j).applyMatrix4(o.matrix);
   n.fromBufferAttribute(ns,j).applyNormalMatrix(normal);
   data.pos.push(p.x,p.y,p.z);data.norm.push(n.x,n.y,n.z);data.rgb.push(c.r,c.g,c.b);
  }
 }
 const orb=new T.SphereGeometry(1,14,8),box=new T.BoxGeometry(),facet=new T.OctahedronGeometry(1);
 function plate(sign,path,z,d,color,lit=false,bevel=.018){
  const shape=new T.Shape(path.map(([x,y])=>new T.Vector2(sign*x,y)));
  const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:!lit,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel});
  add(g,color,0,0,z,1,1,1,0,lit);
 }
 const dark=0x171934,iron=0x4c5065;
 if(sector===0){
  // Reef manta: twin light organs, crescent cephalic fins, dark wing
  // membranes and a luminous shoreline. Heavy rays have an extra dorsal sail.
  add(orb,0x0b3445,0,.02,.05,.365,.26,.46);
  add(orb,0x218587,0,-.115,.08,.34,.146,.39);
  add(facet,0x5affbf,0,-.069,.455,.136,.065,.08,0,true);
  for(const i of [-1,1]){
   plate(i,[[.13,.17],[.36,.25],[.63,.16],[.8,.02],[.94,-.26],[.72,-.14],[.52,-.13],[.28,-.20],[.13,-.11]],-.21,.32,0x117277);
   plate(i,[[.2,.16],[.36,.20],[.6,.12],[.77,-.02],[.85,-.16],[.59,-.05],[.31,-.076]],.129,.042,0x102544);
   plate(i,[[.22,.17],[.37,.22],[.6,.146],[.79,-.012],[.9,-.21],[.72,-.004],[.56,.079],[.35,.139],[.23,.09]],.185,.013,0x6effbc,true);
   plate(i,[[.14,-.09],[.28,-.069],[.32,-.29],[.21,-.408],[.23,-.265]],.1,.26,0x367e79);
   add(facet,0xff9227,i*.208,.062,.402,.107,.059,.055,i*.21,true);
   for(let j=0;j<3;j++)add(facet,0x6de7bb,i*(.36+j*.105),-.006,.188,.03,.044-j*.007,.018,i*.51,true);
   if(heavy)plate(i,[[.39,.13],[.64,.32],[.6,.195],[.53,.108]],-.29,.18,0x307d86);
  }
  plate(1,[[-.132,.2],[0,heavy?.411:.339],[.122,.2]],-.29,.36,0x268d8f);
 }else if(sector===1){
  // The solar disc and upward sickle wings read clearly against bright sand.
  const gold=0xe7a33d;
  add(orb,0x152442,0,-.056,-.03,.59,.23,.47);
  add(orb,gold,0,-.20,.06,.46,.125,.41);
  for(const i of [-1,1]){
   plate(i,[[.08,-.05],[.41,.016],[.68,.155],[.9,.40],[.86,.14],[.75,-.07],[.51,-.24],[.24,-.31],[.07,-.25]],-.18,.36,gold);
   plate(i,[[.23,-.077],[.55,.008],[.79,.2],[.70,.008],[.5,-.145],[.23,-.219]],.2,.032,0x106279);
   plate(i,[[.21,-.2],[.5,-.146],[.7,.012],[.52,-.196],[.21,-.26]],.254,.015,0xffc642,true);
   if(heavy)plate(i,[[.16,.12],[.5,.38],[.45,.16],[.23,.03]],-.25,.21,gold);
   add(orb,0x6dfcef,.39*i,-.116,.29,.095,.034,.045,i*.28,true);
  }
  add(orb,0x0d5463,0,.03,.16,.246,.29,.335);
  add(orb,gold,0,.259,.188,.155,.155,.126);
  add(orb,0xffb529,0,.26,.29,.114,.114,.048,0,true);
  add(facet,gold,0,-.09,.397,.149,.306,.128);
  add(facet,0x5bfff1,0,.02,.513,.125,.088,.032,0,true);
 }else if(sector===2&&realm&&realm!=='home'){
  // Retain the sentry's hit volume, forward charge tell and two draw calls.
  // Each crossing has its own wing profile, with a second tier on the leader.
  const forge=realm==='hexatron',blade=realm==='triarch',ice=realm==='vantaPrism';
  const trim=forge?0xff493e:blade?0xff8135:ice?0xf7eaff:0xdb6eff;
  const metal=forge?0x505d72:blade?0x833134:ice?0x91dcff:0xb97b36;
  const wings=forge?[[.1,.12],[.32,.24],[.88,.32],[.69,.04],[.93,-.13],[.39,-.16],[.17,-.29]]:
    blade?[[.12,.17],[.38,.14],[.94,-.32],[.56,-.18],[.35,-.32],[.17,-.16]]:
    ice?[[.1,.05],[.37,.31],[.9,.41],[.53,.06],[.72,-.33],[.31,-.25]]:
    [[.12,.14],[.3,.29],[.69,.34],[.96,.48],[.72,.07],[.49,-.06],[.33,-.3],[.2,-.13]];
  add(facet,dark,0,0,0,.44,.386,.52);
  for(const i of [-1,1]){
   plate(i,wings,-.25,.36,metal);
   plate(i,wings.map(([x,y])=>[x*.91,y*.77]),.12,.064,ice?0x334288:dark);
   const [x,y]=wings[2];
   plate(i,[[.16,.07],[.35,.155],[x*.91,y*.79],[.38,.028]],.19,.01,trim,true);
   add(facet,metal,i*.245,-.025,.22,.117,.23,.134,.36*i);
   add(orb,0xffae36,i*.15,.068,.383,.091,.041,.056,.17*i,true);
   if(heavy)plate(i,[[.14,.04],[.27,.34],[.57,.46],[.37,.03]],-.32,.23,metal);
  }
  add(facet,trim,0,-.036,.451,.108,.137,.098,0,true);
 }else if(sector===2){
  // Faceted interceptor with offset armour and paired amber running lights.
  plate(1,[[-.35,.1],[-.18,.33],[.18,.33],[.35,.1],[.21,-.26],[0,-.34],[-.21,-.26]],-.42,.76,0x32518a);
  add(box,dark,0,.04,.37,.507,.2,.093);
  add(box,0xffae30,0,.04,.43,.4,.064,.05,0,true);
  for(const i of [-1,1]){
   plate(i,[[.13,.055],[.35,.245],[.83,.28],[.86,.092],[.66,.013],[.52,-.20],[.21,-.21]],-.25,.34,0x6c93ca);
   plate(i,[[.31,.14],[.57,.17],[.68,-.22],[.58,-.34],[.39,-.3]],.10,.19,0x123266);
   add(box,0x4ebaff,.632*i,.178,.12,.378,.063,.057,.095*i,true);
   add(box,0xff9a36,i*.525,-.12,.321,.092,.203,.058,.25*i,true);
   if(heavy)plate(i,[[.52,-.16],[.82,.004],[.82,-.30],[.68,-.34]],-.4,.41,0x3463ae);
  }
  add(facet,0xa1bfe2,0,-.128,.37,.178,.17,.139);
 }else{
  // Two pairs of separated glass vanes on an almost skeletal phase drive.
  add(facet,0x7943c3,0,0,0,.42,.29,.46);
  for(const i of [-1,1]){
   for(const j of [-1,1]){
    const length=j>0?.92:.78;
    plate(i,[[.12,0],[.37,j*.28],[length,j*.46],[.61,j*.154],[.39,j*.065]],-.12,.23,j>0?0x994ad6:0x534298);
    plate(i,[[.15,0],[.39,j*.19],[length*.91,j*.402],[.51,j*.13]],.14,.017,j>0?0xff7eea:0xae82ff,true);
   }
   if(heavy)add(facet,0xcab6ff,i*.55,0,0,.195,.05,.196,0,true);
  }
  add(orb,0x23193d,0,0,.24,.225,.34,.181);
  add(facet,0xf298ff,0,0,.361,.128,.272,.12,0,true);
 }
 return layers.map(d=>{
  const g=new T.BufferGeometry();
  for(const [name,data] of [['position',d.pos],['normal',d.norm],['color',d.rgb]])g.setAttribute(name,new T.Float32BufferAttribute(data,3));
  g.computeBoundingSphere();return g;
 });
}

const clamp=x=>Math.min(1,Math.max(0,x));
const heat=[0x42ffd2,0xffbd32,0xff9536,0xeb78ff];
const rnd=n=>{const a=43758.534*Math.sin(n*123.83+.93);return a-Math.floor(a)};

export function combatArt(scene,halo,realm,terra){
 const root=new T.Group();scene.add(root);root.name='Patrols';
 const designs=new Map(),ships=[],matrix=new T.Object3D(),tint=new T.Color();
 const glow=halo([[0,'rgba(255,255,255,1)'],[.16,'rgba(255,255,255,.84)'],[.46,'rgba(255,255,255,.25)'],[1,'rgba(255,255,255,0)']]);
 const additive={blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false,toneMapped:false};
 // Two instanced billboard passes, independent of the number of escorts,
 // incoming bolts or explosions. Only direct impact glints ignore depth.
 function lightBatch(contact,size){
  const material=new T.ShaderMaterial({...additive,depthTest:!contact,uniforms:{glow:{value:glow}},
   vertexShader:`varying vec2 coords;
    varying vec4 tint;
    void main(){
     coords=uv;
     tint=vec4(instanceColor,instanceMatrix[2].z);
     vec4 p=modelViewMatrix*instanceMatrix[3];
     p.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
     gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`varying vec2 coords;
    varying vec4 tint;
    uniform sampler2D glow;
    void main(){
     gl_FragColor=vec4(tint.rgb,tint.a*texture2D(glow,coords).a);
     #include <colorspace_fragment>
    }`
  });
  const b=batch(new T.PlaneGeometry(),material,size);
  b.renderOrder=contact?4:1;return b;
 }
 const flares=lightBatch(false,terra?190:66),contacts=lightBatch(true,20);
 function flare(x,y,z,color,size,opacity=1,ratio=1,contact=false){
  const b=contact?contacts:flares;
  if(b.count>=b.instanceMatrix.count)return;
  // Store alpha in the unused Z scale; the camera-facing quad has no depth.
  matrix.matrix.makeScale(size,size*ratio,opacity).setPosition(x,y,z);
  b.setMatrixAt(b.count,matrix.matrix);b.setColorAt(b.count++,tint.setHex(color));
 }
 function batch(g,m,capacity){
  const b=new T.InstancedMesh(g,m,capacity);b.frustumCulled=false;b.instanceMatrix.setUsage(T.DynamicDrawUsage);b.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3);root.add(b);return b;
 }
 const basic=new T.MeshBasicMaterial({toneMapped:false});
 const ordnance=batch(new T.SphereGeometry(1,9,5),basic,terra?170:96);
 const sparks=batch(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(additive),terra?420:192);
 // splinters of plate, not pebbles
 const splinter=new T.BoxGeometry(2,1.2,.34);if(terra){const a=splinter.attributes.position;for(let i=0;i<a.count;i++)if(a.getX(i)>0)a.setY(i,a.getY(i)*.35+.2);splinter.computeVertexNormals()}
 const fragments=batch(terra?splinter:new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({roughness:terra?.5:.84,metalness:terra?.45:0,flatShading:true}),terra?170:90);
 // a ring of pressure that opens where something large lets go
 const waves=terra?batch(new T.RingGeometry(.93,1,64),new T.MeshBasicMaterial({...additive,side:T.DoubleSide}),8):null;
 const batches=[ordnance,sparks,fragments,flares,contacts,...(waves?[waves]:[])];
 function particle(b,x,y,z,sx,sy,sz,r,color,tilt=0){
  if(b.count>=b.instanceMatrix.count)return;
  matrix.position.set(x,y,z);matrix.scale.set(sx,sy,sz);matrix.rotation.set(0,tilt,r,'ZYX');matrix.updateMatrix();
  b.setMatrixAt(b.count,matrix.matrix);b.setColorAt(b.count++,tint.setHex(color));
 }
 function design(sector,heavy){
  const key=sector*2+(heavy?1:0);
  if(!designs.has(key))designs.set(key,hull(sector,heavy,realm));
  return designs.get(key);
 }
 function rival(e,i,sector,t,frozen){
  const isGhost=sector===3,geo=design(sector,e.k);
  if(!ships[i]){
   const group=new T.Group(),shell=new T.Mesh(geo[0],new T.MeshStandardMaterial({metalness:.42,roughness:.34,vertexColors:true,emissive:0xffdbb2})),
    lines=new T.Mesh(geo[1],new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false}));
   group.add(shell,lines);root.add(group);ships.push({group,shell,lines});
  }
  const {group,shell,lines}=ships[i],x=e.x,y=.65+e.y,z=2.7+e.z;
  shell.geometry=geo[0];lines.geometry=geo[1];group.visible=true;
  const dmg=clamp(1-e.hp/(e.maxHp||(e.k?5:3))),hit=clamp(1-(t-(e.hit??-9))/.14);
  const phase=isGhost?clamp(e.phase||0):0,charge=frozen?0:clamp(e.charge||0),scale=e.k?1.14:1;
  const bank=e.bank??(.17*Math.sin(e.id+t*2.3)),wobble=Math.sin(t*43+e.id);
  group.position.set(x,y,z);group.scale.setScalar(scale);
  group.rotation.set(-.092+.076*Math.sin(e.id+t*2),-.21*bank,bank+.06*hit*wobble,'ZYX');
  shell.material.transparent=isGhost;shell.material.opacity=1-phase*.49;
  shell.material.emissiveIntensity=hit**2*2.35+.04*phase;
  const flutter=dmg>0&&Math.sin(65*t+e.id)+Math.cos(37*t+e.id)>1.2?.42:1;
  const current=sector===0?.19*Math.sin(t*6+e.id):0;
  lines.material.color.setScalar((1+current-.28*phase)*flutter+.84*hit+.55*charge);
  flare(x,y+.04,z+.51*scale,heat[sector],(.58+.77*charge)*scale,.34*flutter+.61*charge,1-.64*charge);
  if(charge>.04){
   // The line of orange beads previews the direction and count of a volley.
   const [dx,dy,count]=spread[e.attack]||spread.dart;
   for(let j=0;j<count;j++){
    const dir=count===1?0:count===2?2*j-1:j-1,r=.064+charge*.072;
    const u=x+dx*dir*.48,v=y+.04+dy*dir*.59,w=z+.62*scale;
    particle(ordnance,u,v,w,r,r,r,0,charge>.78?0xffe9ac:0xff5426);
    flare(u,v,w+.116,0xff4019,charge*.6+.37,.49+.42*charge);
   }
  }
  if(e.marked&&!e.passed&&!frozen){
   // Tapered red chevrons close around the committed dive lane. These
   // are geometry, not HUD elements: they go behind the player's saucer.
   const mx=e.markX,my=.65+e.markY,mz=1.5,r=1.31-e.dive*.45;
   for(let j=-1;j<=1;j+=2){
    for(let k=-1;k<=1;k+=2){
     particle(ordnance,mx+j*r,my+k*.115,mz,.198,.042,.038,j*k*.71,0xff5627);
    }
    flare(mx+j*r,my,mz,0xff4a15,.53,.65);
   }
   for(let j=0;j<5;j++){
    const a=(t*1.7+j*.2)%1;
    particle(sparks,x+(mx-x)*a,y+(my-y)*a,z+(mz-z)*a,.032,.032,.15,0,0xff6a2a);
   }
  }
  if(sector===0){
   for(let j=-1;j<=1;j+=2){
    const a=(t*1.9+e.id*.71+j*.19)%1,r=.044*(1-a*.84);
    particle(sparks,x+.8*j,y+.4*a+.8*j*bank,z-.8*a,r,r,r,0,0x5effd4);
   }
  }
  // Each wounded ship vents from one side, attached to its bank, not the HUD.
  if(dmg>0){
   const side=e.id%2?1:-1,dx=side*scale*.53;
   const px=x+Math.cos(bank)*dx,py=y+Math.sin(bank)*dx;
   flare(px,py,z+.29,0xff4b14,.57*flutter,.86);
   for(let j=0;j<6;j++){
    const age=(t*2.25+j/6)%1;
    const ox=px+age*(.22*side+.13*Math.sin(j*31+e.id)),oy=py+age*(.55+.7*dmg),oz=z+.25-age*1.47;
    const width=(1-age)*(.04+.052*dmg);
    particle(sparks,ox,oy,oz,width,width*.93,width*3,j,age>.48?0xff4424:0xffbe5b);
   }
  }
 }
 const pilots=terra?createRivals(root,realm,terra,{flare,particle,ordnance,sparks}):null,paint=pilots?.paint;
 function burst(b,t){
  if(pilots&&b.kind!=='hit')return blast(b,t);
  const minor=b.kind==='hit',stone=b.kind==='rock',u=clamp((t-b.t)/(minor?.19:.55));
  if(u>=1)return;
  const fade=1-u,spread=1-fade**2,R=minor?.43:stone?Math.min(2.1,b.r||1.15):1;
  const x=b.x,y=.65+b.y,z=2.7+b.z,hot=minor?0x8cffff:stone?0xff9937:0xff562b;
  // A contact sprite sits exactly on the simulation impact and stays visible
  // on uneven rock faces, even if their relief covers the collision surface.
  flare(x,y,z,hot,R*(1.9+2.4*spread),fade*.96,1,minor);
  flare(x,y,z,0xfff8dc,R*(.99+2.2*spread),fade**2,.26,minor);
  const count=minor?6:14;
  for(let j=0;j<count;j++){
   const seed=b.id*31+j,a=6.283*j/count+rnd(seed+6)*.48;
   const radius=R*(.16+spread*(.76+rnd(seed)*1.33)),w=.041*fade*R;
   const px=x+Math.cos(a)*radius,py=y+Math.sin(a)*radius,pz=z+(rnd(seed+20)-.3)*spread*R;
   particle(sparks,px,py,pz,w*6,w,w,a,j%2?hot:0xffefbd);
   if(!minor&&j<(stone?11:6)){
    const size=(.07+.195*rnd(seed+5))*fade*R;
    particle(fragments,px,py,pz,size,size*.62,size*.74,a+u*4,stone?0x906452:0x656481,u*5);
   }
  }
 }
 // Fire first, then smoke lit from inside, plates on their own way, one ring.
 function blast(b,t){
  const u=clamp((t-b.t)/.55);if(u>=1)return;const rock=b.kind==='rock',R=b.r||1,fade=1-u,out=1-fade**3,x=b.x+b.vx*.02*u,y=.65+b.y,z=2.7+b.z,hot=rock?0xffb060:paint.shot;
  flare(x,y,z,0xfff4dc,R*(1.2+3.0*Math.min(1,u*5))*fade,Math.max(0,1-u*2.4));
  flare(x,y,z,hot,R*(2.2+3.4*out),fade*.75);flare(x,y,z,0xff7a1e,R*(1.5+2.6*out),fade*.7);
  for(let j=0;j<9;j++){const a=rnd(b.id*7+j)*6.283,e=(rnd(b.id*3+j*5)-.5)*2,d=R*(.2+1.35*out*(.5+rnd(b.id+j*11)*.7)),k=clamp(u*1.35-rnd(j+b.id)*.3);flare(x+Math.cos(a)*d,y+Math.sin(a)*d*.8,z+e*out*R,k<.35?0xffd890:k<.65?0xff7a24:0x8a2c14,R*(.7+1.1*out),(1-k)*.62)}
  const n=R>1.8?34:R>1.2?20:12;
  for(let j=0;j<n;j++){const h=b.id*31+j,a=rnd(h)*6.283,e=(rnd(h+9)-.45)*1.6,v=R*(1.2+2.6*rnd(h+4)),d=out*v,w=(.028+.03*rnd(h+2))*fade*R;particle(sparks,x+Math.cos(a)*d,y+Math.sin(a)*d,z+e*d,w*(5+9*(1-u)),w,w,a,j%3?0xffb040:0xfff0c8)
   if(j<n*.8){const c=(.05+.13*rnd(h+5))*R*(1-.6*u);particle(fragments,x+Math.cos(a+1)*d*.62,y+Math.sin(a+1)*d*.62-u*u*.8,z+e*d*.7+u*2.2,c,c*(.5+rnd(h+3)*.6),c,a+u*9*(rnd(h+7)-.5),j%4?paint.plate:0x3a3840,u*7)}}
  if(R>1.2&&waves&&waves.count<8){const r=R*(.5+3.6*out);matrix.position.set(x,y,z);matrix.rotation.set(.5*Math.sin(b.id),.5*Math.cos(b.id),0);matrix.scale.set(r,r,r);matrix.updateMatrix();waves.setMatrixAt(waves.count,matrix.matrix);waves.setColorAt(waves.count++,tint.setHex(hot).multiplyScalar(fade*fade*.34))}
 }
 // Whatever burns out there lights the walls it passes.
 function glare(f,t,quiet){
  const u=terra.u;let i=1;for(let j=f.bursts.length-1;j>=0&&i<4;j--){const b=f.bursts[j],k=1-clamp((t-b.t)/.5);if(b.kind==='hit'||k<=0)continue;u.lampP.value[i].set(b.x,.65+b.y,2.7+b.z,9+7*b.r);tint.setHex(0xffa050);u.lampC.value[i].set(tint.r,tint.g,tint.b).multiplyScalar(2.6*k*k*b.r);i++}
  for(const b of quiet?[]:f.beams||[]){if(i>3)break;u.lampP.value[i].set(b.x*.5+b.e.x*.5,.65+(b.y+b.e.y)*.5,-3,16);tint.setHex(paint.shot);u.lampC.value[i].set(tint.r,tint.g,tint.b).multiplyScalar(1.6);i++}
  for(;i<4;i++)u.lampP.value[i].w=0;
 }
 return (f,s,show)=>{
  root.visible=!!show;
  // On the route menu, build both models before flight begins.
  if(!show){if(pilots)pilots.hide();else if(Number.isInteger(f?.sector)){design(f.sector,0);design(f.sector,1)}return}
  for(const b of batches)b.count=0;
  const freeze=f.core?.id==='eventHorizon'?f.core.age:0;
  if(pilots){pilots.draw(f,s,s.t+freeze,!!freeze);glare(f,s.t,!!freeze)}
  else{for(let i=0;i<f.enemies.length&&i<6;i++)rival(f.enemies[i],i,f.sector,s.t+freeze,!!freeze);
  for(let i=f.enemies.length;i<ships.length;i++)ships[i].group.visible=false;}
  for(const a of f.shots){
   const y=.65+a.y,z=2.7+a.z;
   particle(ordnance,a.x,y,z,.079,.079,.79,0,0xbfffff);
   particle(ordnance,a.x,y,z+.61,.055,.055,.62,0,0x30baff);
   flare(a.x,y,z+.40,0x35caff,.63,.74);
  }
  for(const a of f.bolts){
   const y=.65+a.y,z=2.7+a.z;
   if(a.slug){flare(a.x,y,z-.75,pilots?paint.shot:0xff4823,.95,.9);continue}   // seen for what it is (bullet-time.mjs)
   if(pilots){                                            // a bolt of the realm's own colour, white at the heart
    const how=paint.bolt,turn=a.turn||0;
    if(how==='blade'){            // one stroke of a sword: the line of it, thin and wide
     const c=Math.cos(turn),n=Math.sin(turn),age=Math.min(1,(s.t-(a.at??s.t))*6),l=.30+.62*age;
     for(let j=-2;j<=2;j++){const u=j/2,b=(1-u*u)*.16;particle(ordnance,a.x+c*u*l-n*b,y+n*u*l+c*b,z-.10*Math.abs(j),l*.34,.055*(1.15-.4*Math.abs(u)),.17,turn-u*.42,j?paint.shot:0xffffff)}
     flare(a.x,y,z+.15,paint.shot,1.7,.85);flare(a.x,y,z+.2,paint.pale,.7,.9);continue;
    }
    if(how==='void'){             // a drop of the dark with its rim alight
     const p=1+.10*Math.sin(s.t*26+a.id);flare(a.x,y,z-.1,paint.shot,1.75*p,.95);particle(ordnance,a.x,y,z+.05,.215,.215,.215,0,0x01020a);
     for(let j=0;j<7;j++){const w=j*.8976+s.t*9*(a.id%2?1:-1);particle(sparks,a.x+Math.cos(w)*.27,y+Math.sin(w)*.27,z+.1,.10,.026,.026,w+1.57,j%2?paint.pale:paint.shot)}continue;
    }
    const long=how==='lance'?1.25:how==='hand'?.95:.78,slim=how==='lance'?.095:.135;
    particle(ordnance,a.x,y,z,slim,slim,long,0,paint.shot);particle(ordnance,a.x,y+.02,z+.16,slim*.56,slim*.56,long*.8,0,0xffffff);if(how==='hand')particle(ordnance,a.x,y,z-.35,.30,.05,.05,s.t*9+a.id,paint.shot);
    const k=Math.min(s.t-(a.at??s.t),.05);particle(sparks,a.x-k*a.vx,y-k*a.vy,z-k*a.vz-.5,.10,.10,1.0,0,paint.shot);flare(a.x,y,z+.25,paint.shot,1.25,.95);continue;
   }
   // A short afterglow shows motion even head-on with a busy background.
   particle(ordnance,a.x,y,z,.218,.218,.236,0,0xff4323);
   for(let i=1;i<=3;i++){
    const k=Math.min(s.t-(a.at??s.t),i*.021),r=.14-i*.029;
    if(k>0)particle(sparks,a.x-k*a.vx,y-k*a.vy,z-k*a.vz,r,r,r*2.5,0,0xff613a);
   }
   particle(ordnance,a.x,y+.035,z+.105,.138,.138,.14,0,0xffffc6);
   flare(a.x,y,z+.2,0xff4823,1.12,.95);
  }
  for(const b of f.bursts)burst(b,s.t+freeze-(b.fxAge||0));
  for(const b of batches){b.visible=b.count>0;if(b.visible){b.instanceMatrix.needsUpdate=true;b.instanceColor.needsUpdate=true}}
 };
}

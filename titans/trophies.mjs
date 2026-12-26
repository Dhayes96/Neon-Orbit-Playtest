// TROPHIES. What you took off them. Every core and every power is a piece of
// the boss it came from, cut from the same metal with the same tools. They are
// photographed once, off stage, so a phone only ever draws a picture.
import {turn} from '../hyperdrive/stagehand.mjs';
import {T,V,PI,TAU,clamp,mix,ease,rng,hex,Forge,ngon,inset,sector,alloy,brushed,plating,studio,neon,halo,grow,once,rest} from './kit.mjs';

const LIME=0xb4ff2a,CYAN=0x2ff0ff,EMBER=0xff5a20,VIOLET=0xb070ff,SUN=0xffc45a,ICE=0x52e6ff,ACID=0x9dff3a,DAWN=0xffe2a0;
const M=(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(s,s,s));
const polar=(r,a)=>[Math.cos(a)*r,Math.sin(a)*r];
const ccw=p=>T.ShapeUtils.area(p.map(q=>new T.Vector2(...q)))>0?p:[...p].reverse();
// One set of metals for every picture of the shop they are photographed in: the game's own lens, and
// the cabin, where a core is held in the hand.
const sets=new Map();
async function metals(renderer){
 if(sets.has(renderer))return sets.get(renderer);
 const drop=await grow([['n',256,4,6,4],['n',256,64,3,6],['n',256,4,6,9],['n',256,64,3,11],['n',512,8,6,26],['n',512,64,3,32]]);
 let env,mats;try{
 env=studio(renderer,{sky:0x3a4866,ground:0x1c1420,power:1.0,blur:.03,panels:[[0xf4f8ff,7,[-.5,1,.6],4,2.6],[0xffffff,4,[.8,.7,.5],2,4],[0x86b8ff,3.4,[-1,-.1,.1],1.6,6],[0xffb27a,2.8,[.9,-.5,.2],3,4],[0xffffff,1.3,[0,.2,1],6,.7]]}).texture;await turn();
 brushed(4);await turn();brushed(9);await turn();plating(23,{cells:3});await turn();
 }finally{drop()}
 const A=(o,r)=>alloy({envMap:env,fog:false,...o},r);
 mats={
  steel:A({plate:brushed(4),envMapIntensity:1.0,roughness:.72,metalness:.92},{rim:0xbfe0ff,rimPower:.22,rimWidth:2.6,rimDir:[-.3,.8,.1]}),
  dark:A({plate:brushed(9),envMapIntensity:.85,roughness:.62,metalness:.85},{rim:0x9cc4ff,rimPower:.20,rimWidth:2.6,rimDir:[-.3,.8,.1]}),
  hull:A({plate:plating(23,{cells:3}),envMapIntensity:.9,roughness:1,metalness:.6},{rim:0x9dffb0,rimPower:.2,rimWidth:3,rimDir:[.5,.6,0]}),
  gold:A({plate:brushed(4),color:0xffe2ae,envMapIntensity:1.7,roughness:.46,metalness:.86,emissive:0x8a5210,emissiveIntensity:.42},{rim:0xffe0a0,rimPower:.30,rimWidth:2.4,rimDir:[0,.8,.1]})};
 for(const q of Object.values(mats))q.userData.shared=true;Object.defineProperty(mats,'env',{value:env});sets.set(renderer,mats);return mats;
}
// ------------------------------------------------------------- shared shapes
// One of Hexatron's six shields, ground down to a cutting edge.
function shoe(f,g,L,a,{r0,r1,teeth=4,tooth=.13,lift=0}){
 const w=TAU/6*.94,p=(r,u)=>polar(r,a+(u-.5)*w),q=(r,u)=>polar(r,a+(u-.5)*w*.74),flat=(r,u)=>{const c=Math.cos((u-.5)*w);return polar(r*Math.cos(w*.5)/Math.max(.5,c),a+(u-.5)*w)};
 f.extrude(ccw([p(r0,.07),flat(r1,.0),flat(r1,.5),flat(r1,1),p(r0,.93)]),-.075+lift,.055+lift,{bevel:.030,backBevel:.02,cap:0x66788a,lip:0xd4e6f2,side:0x141c28});
 g.extrude(ccw([q(mix(r0,r1,.26),.10),q(mix(r0,r1,.66),.02),q(mix(r0,r1,.66),.98),q(mix(r0,r1,.26),.90)]),.045+lift,.068+lift,{bevel:.012,cap:0x0c1119,lip:0x3c4d5e,side:0x05080d});
 for(let i=0;i<5;i++){const u=.16+i*.17;g.extrude(ccw([q(mix(r0,r1,.31),u),q(mix(r0,r1,.61),u-.02),q(mix(r0,r1,.61),u+.055),q(mix(r0,r1,.31),u+.055)]),.060+lift,.082+lift,{bevel:.006,cap:0x4a5a6a,lip:0x93a8ba,side:0x05080d})}
 // teeth: hooked, all leaning the way it turns
 const e=u=>flat(r1-.012,u);for(let i=0;i<teeth;i++){const u=(i+.06)/teeth,v=(i+.94)/teeth,A=e(u),B=e(v),t=polar(tooth,a+(v-.5)*w+.42),n=[B[0]+t[0],B[1]+t[1]],h=[mix(A[0],B[0],.42)+t[0]*.34,mix(A[1],B[1],.42)+t[1]*.34];
  f.extrude(ccw([A,h,n,B]),-.030+lift,.030+lift,{bevel:.014,backBevel:.012,cap:0xb8c8d4,lip:0xffffff,side:0x3a4654})}
 for(const u of[.10,.90]){const [x,y]=p(mix(r0,r1,.84),u);g.rod(V(x,y,.05+lift),V(x,y,.082+lift),.026,8,{col:0x1c2430})}
 L.push({points:[...[.10,.3,.5,.7,.90].map(u=>flat(mix(r0,r1,.80),u))].map(([x,y])=>V(x,y,.064+lift)),width:1.15,color:CYAN});
}
const arc=(r,a,b,z,n=40)=>Array.from({length:n+1},(_,i)=>{const t=mix(a,b,i/n);return V(Math.cos(t)*r,Math.sin(t)*r,z)});
// The harness every core sits in: what you built to hold something like that.
function harness(color,m){
 const g=new T.Group(),f=new Forge(1.6),h=new Forge(1.8),L=[];
 for(let i=0;i<3;i++){const a=PI/2+i*TAU/3,s=.30,e=TAU/3-.30;
  sector(f,.985,1.075,a+s,a+e,-.085,.085,14,{bevel:.022,cap:0x4a5160,lip:0xaab6c8,side:0x171b24});
  sector(h,1.055,1.115,a+s+.12,a+e-.12,-.045,.045,10,{bevel:.014,cap:0x232936,lip:0x6c7a90,side:0x0d1018});
  L.push({points:arc(1.03,a+s+.10,a+e-.10,.092),width:1});
  // a clamp, and the claw that reaches in from it
  f.at(...polar(1.05,a),0,0,0,a-PI/2);f.box(0,0,0,.34,.17,.25,{bevel:.034,cap:0x5b6475,lip:0xc8d4e4,side:0x1a1f2a});h.at(...polar(1.05,a),0,0,0,a-PI/2);h.box(0,.005,.125,.20,.085,.03,{bevel:.012,cap:0x10141c,lip:0x5a6880,side:0x05070b});
  h.box(0,-.115,0,.16,.10,.13,{bevel:.022,cap:0x2a3140,lip:0x8a98b0,side:0x0d1018});for(const s2 of[-1,1])f.extrude(ccw([[s2*.045,-.15],[s2*.085,-.13],[s2*.075,-.235],[s2*.030,-.285]]),-.030,.030,{bevel:.010,cap:0x8592a6,lip:0xe2ecf8,side:0x1a1f2a});f.at();h.at();
  const c=polar(1.05,a),u=[-Math.sin(a),Math.cos(a)];L.push({points:[V(c[0]-u[0]*.065,c[1]-u[1]*.065,.148),V(c[0]+u[0]*.065,c[1]+u[1]*.065,.148)],width:1.3});
 }
 g.add(f.mesh(m.steel),h.mesh(m.dark));const n=neon(L,{width:.040,core:.34,power:1.05,color});g.add(n);return g;
}
// ------------------------------------------------------------------ the cores
const cores={
 // Cubex's own head, still furious about it.
 quantize:{color:LIME,async build(m){
  const g=new T.Group(),f=new Forge(1.6),h=new Forge(1.6),b=new Forge(1.4),L=[],S=.50;b.box(0,0,0,S*1.80,S*1.80,S*1.80,{side:0x0a0d10,cap:0x0a0d10});
  for(let k=0;k<6;k++){const R=new T.Matrix4().makeRotationFromEuler(k<4?new T.Euler(0,k*PI/2,0):new T.Euler(k===4?PI/2:-PI/2,0,0));
   f.set(R);h.set(R);
   for(const [x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]])f.extrude(ccw([[x*S,y*S],[x*S*.24,y*S],[x*S*.10,y*S*.78],[x*S*.44,y*S*.44],[x*S*.78,y*S*.10],[x*S,y*S*.24]]),S-.09,S,{bevel:.030,cap:k===0?0x7b8794:0x566270,lip:0xd6e2ee,side:0x12161b});
   if(k===0){
    h.extrude(ccw([[-.36,-.02],[.36,-.02],[.36,.24],[-.36,.24]]),S-.12,S-.07,{bevel:.010,cap:0x07090b,lip:0x2a3036,side:0x050607});
    for(const s of[-1,1]){f.extrude(ccw([[s*.05,.10],[s*.40,.265],[s*.40,.36],[s*.05,.205]]),S-.04,S+.055,{bevel:.020,cap:0xd8cda8,lip:0xfff6d8,side:0x4a4430});L.push({points:[[.075,.035],[.335,.185],[.33,.020],[.075,.035]].map(([x,y])=>V(s*x,y,S-.036)),width:.8,color:0xffd05a})}
    h.box(0,-.235,S-.03,.30,.075,.05,{bevel:.014,cap:0x0a0c0e,lip:0x59646e,side:0x050607});L.push({points:[V(-.11,-.235,S+.004),V(.11,-.235,S+.004)],width:1.1,color:0xffb52a});
   }else{h.box(0,0,S-.05,.30,.30,.06,{bevel:.022,cap:0x20262c,lip:0x76838f,side:0x0a0c0f});for(let i=0;i<3;i++)L.push({points:[V(-.09,(i-1)*.075,S-.012).applyMatrix4(R),V(.09,(i-1)*.075,S-.012).applyMatrix4(R)],width:.7,color:LIME})}
   const e=S+.012;L.push({points:[[-e,-e],[e,-e],[e,e],[-e,e]].map(([x,y])=>V(x,y,e).applyMatrix4(R)),closed:true,width:1.15,color:LIME})}
  const eye=new Forge();for(const s of[-1,1]){const q=[[.075,.035],[.33,.020],[.335,.185]].map(([x,y])=>V(s*x,y,S-.040));eye.face(s>0?q:q.reverse(),0xff9a14)}
  g.add(b.mesh(m.dark),f.mesh(m.steel),h.mesh(m.dark),neon(L,{width:.034,core:.34,power:1}),eye.mesh(new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})));for(const s of[-1,1]){const o=halo(0xff9418,.40,.75,{x:1.4,y:.8});o.position.set(s*.21,.08,S+.06);g.add(o)}
  g.rotation.set(.26,-.46,0);return g}},
 hexSaw:{color:CYAN,async build(m){const g=sawBlade(m,{hub:true});g.scale.setScalar(.80);g.rotation.set(-.34,.44,.16);return g}},
 // Three of Triarch's razors round the ember they were fed from.
 triLaser:{color:EMBER,async build(m){
  const {blade}=await import('./triarch.mjs'),g=new T.Group(),f=new Forge(1.6),L=[];
  for(let i=0;i<3;i++){const a=PI/2+i*TAU/3,b=blade(m.env),h=new T.Group();h.rotation.z=a-PI/2;b.position.set(0,.17,0);b.scale.setScalar(.90);h.add(b);g.add(h);
   f.at(...polar(.22,a+PI/3),0,0,0,a+PI/3-PI/2);f.box(0,0,0,.30,.15,.24,{bevel:.034,cap:0x5b4a4a,lip:0xc09a8a,side:0x1c1315});f.at();L.push({points:[V(...polar(.12,a+PI/3-.6),.13),V(...polar(.29,a+PI/3),.13),V(...polar(.12,a+PI/3+.6),.13)],width:.8})}
  f.extrude(ngon(6,.25),-.14,.11,{bevel:.04,cap:0x2a1c1e,lip:0xa0685a,side:0x140c0e});
  const e=new T.Mesh(new T.IcosahedronGeometry(.17,1),new T.MeshBasicMaterial({color:0xffa030,toneMapped:false}));e.position.z=.10;e.scale.z=.6;
  g.add(f.mesh(m.steel),neon(L,{width:.036,core:.34,power:1,color:0xff6a24}),e);const o=halo(0xff6a20,1.05,.8);o.position.z=.30;g.add(o);g.rotation.set(-.22,.40,0);return g}},
 // The black crystal, whole.
 prismGuard:{color:VIOLET,async build(m){
  const {gem}=await import('./prism.mjs'),g=new T.Group(),f=new Forge(1),r=rng(12),top=V(.04,.92,0),bot=V(-.03,-.92,0),n=7,ring=(y,k,o)=>Array.from({length:n},(_,i)=>{const a=(i+o)/n*TAU,q=k*(.92+.16*r());return V(Math.cos(a)*q,y+(r()-.5)*.07,Math.sin(a)*q*.92)}),A=ring(.30,.46,0),B=ring(-.22,.52,.5),E=[];
  const c=()=>{const k=.55+.75*r();return new T.Color(k*.94,k*.86,k*1.1)};
  for(let i=0;i<n;i++){const j=(i+1)%n;f.tri(A[j],A[i],top,c());f.tri(A[i],A[j],B[i],c());f.tri(B[i],A[j],B[j],c());f.tri(B[i],B[j],bot,c());E.push([top,A[i]],[A[i],A[j]],[A[i],B[i]],[A[j],B[i]],[B[i],bot]);}
  const shell=gem({opacity:.30,scale:1.6}),heart=gem({mode:'heart'}),k=f.mesh(heart);heart.uniforms.charge.value=.9;k.scale.setScalar(.985);
  const body=f.mesh(shell);body.renderOrder=2;g.add(k,body);g.add(neon(E.map(p=>({points:p})),{width:.030,core:.34,power:1,color:0xb884ff}));
  // the light it lets go of
  const fan=[0xff4a4a,0xff9a2e,0xffe14d,0x62ff6b,0x38c8ff,0x9a6bff].map((q,i)=>({points:[V(.20,.05,.36),V(.66+.02*i,.46-.105*i,.30)],width:1.5-.05*i,color:q}));g.add(neon(fan,{width:.038,core:.24,power:.95,additive:true}));const o=halo(0xffffff,.42,.9);o.position.set(.20,.05,.42);g.add(o);
  g.rotation.set(.10,.30,-.16);return g}},
 // The Sovereign's eye. It has not looked away yet.
 eventHorizon:{color:SUN,async build(m){
  const {eyeball,bezel,band}=await import('./eclipse.mjs'),g=new T.Group(),R=.58/.93,s=new T.Group();s.scale.setScalar(R);
  const ball=new T.Mesh(new T.SphereGeometry(.92,48,32),alloy({roughness:.34,metalness:.7,envMap:m.env,envMapIntensity:.8,color:0x1a1024,fog:false},{rim:0xa050ff,rimPower:.7,rimWidth:2.6,rimDir:[0,.3,.1]}));const e=eyeball(),u=e.material.uniforms;if(u.wake)u.wake.value=1.1;if(u.pupil)u.pupil.value=1;
  s.add(ball,e,bezel(m.gold));g.add(s);
  const a=band(.90,.25,2.5,.075,.045,m.gold,{taper:.7}),b=band(.90,3.3,5.6,.075,.045,m.gold,{taper:.7}),q=new T.Group();q.add(a,b);q.rotation.set(1.12,0,.34);g.add(q);const c=band(.78,-1.3,1.9,.045,.030,m.gold,{taper:.7}),w=new T.Group();w.add(c);w.rotation.set(1.42,0,-.62);g.add(w);
  const o=halo(0xa040ff,1.9,.42);o.position.z=-.5;g.add(o);g.rotation.set(.06,-.24,0);return g}},
 // Kagero's own face, in the ring that stood behind him.
 phantomStep:{color:ICE,async build(m){
  const [{maskGeometry},{hatGeometry},{ink,band,lamp}]=await Promise.all([import('./mask.mjs'),import('./drape.mjs'),import('./relic.mjs')]),g=new T.Group(),{plates,eye}=maskGeometry(),k=new T.Group();await rest();
  k.add(new T.Mesh(plates,m.steel),new T.Mesh(eye,lamp(0xff6a1c,2.0)));k.scale.setScalar(.385);k.position.set(0,-.14,.02);g.add(k);
  const r=new T.Group(),rim=new T.Mesh(once('ring-rim',()=>[hatGeometry().rim])[0],m.steel),e=lamp(0x58ecff,1.6);rim.rotation.x=PI/2;r.add(rim,...[1.004,.778].map((R,i)=>{const o=new T.Mesh(new T.TorusGeometry(R,i?.008:.014,6,72),e);o.position.z=.03;return o}));
  const w=new T.Mesh(band(.806,.962,96),ink(0x58ecff,{n:26,seed:61,power:1.2}));w.position.z=.032;w.material.uniforms.t.value=1.1;r.add(w);r.scale.setScalar(.86);r.position.set(0,.02,-.34);g.add(r);
  const a=halo(0xff3020,1.5,.42),b=halo(0xff8a30,.62,.55,{x:1.7,y:.5}),c=halo(0x58ecff,2.1,.26);a.position.z=-.2;b.position.set(0,-.05,.50);c.position.z=-.6;g.add(a,b,c);g.rotation.set(-.08,.34,0);return g}},
 // Metronox's heart. Not a core: it is what makes every core run faster.
 overclock:{color:0xffb03c,async build(m){
  const g=new T.Group(),f=new Forge(1.5),cog=(n,R,r,t,z0,z1,c,lip)=>{const o=[];for(let i=0;i<n;i++){const a=i/n*TAU,w=TAU/n;for(const [q,k]of[[R,.02],[R+t,.12],[R+t,.38],[R,.48]])o.push(polar(q,a+w*k));o.push(polar(R,a+w*.75))}const k=o.length;f.frame(o,Array.from({length:k},(_,i)=>{const [x,y]=o[i],l=Math.hypot(x,y);return [x/l*r,y/l*r]}),z0,z1,{bevel:.014,cap:c,lip,side:0x2a1a0c,wall:0x1a1008})};
  cog(18,.74,.60,.10,-.06,.05,0xb07a3c,0xffdca0);for(let i=0;i<6;i++){const [x,y]=polar(.42,i*TAU/6),[u,v]=polar(.63,i*TAU/6);f.rod(V(x,y,-.01),V(u,v,-.01),.026,8,{col:hex(0xc89048)})}cog(12,.40,.30,.055,-.07,.075,0x8a93a6,0xe8f2ff);
  for(let i=0;i<12;i++){const a=PI/2-i*TAU/12;f.at(...polar(.505,a),.02,0,0,a);f.box(0,0,0,i%3?.05:.085,i%3?.014:.026,.03,{bevel:.004,cap:i%3?0xf0d8a8:0xffffff,side:0x2a1a0c})}f.at();g.add(f.mesh(m.steel));
  // the hands, stopped at the hour it kept
  const h=new Forge(1.5);for(const [a,l,w]of[[PI/2+.55,.56,.030],[PI/2-.95,.40,.040]]){h.at(0,0,.10,0,0,a-PI/2);h.extrude([[-w,-.08],[w,-.08],[w*.55,l*.8],[0,l],[-w*.55,l*.8]],-.012,.016,{bevel:.008,cap:0xfff2d0,lip:0xffffff,side:0x6a4a20})}h.at();g.add(h.mesh(m.steel));
  const e=new T.Mesh(new T.SphereGeometry(.205,28,18),new T.MeshBasicMaterial({color:hex(0xffb040).multiplyScalar(1.6),toneMapped:false}));e.scale.z=.6;e.position.z=.02;g.add(e,neon([{points:Array.from({length:49},(_,i)=>V(...polar(.555,i/48*TAU),.055))}],{width:.030,core:.34,power:1,color:0x58e6ff}));for(const [c,k,p]of[[0xffa030,1.3,.9],[0xfff0d0,.5,.9]]){const o=halo(c,k,p,{order:16});o.position.z=.22;g.add(o)}
  g.rotation.set(-.22,.40,0);return g}},
 // A star with Nullstar's blades still closed round it.
 bigBang:{color:DAWN,async build(m){
  const [{glass,blade},{spiral}]=await Promise.all([import('./forms/blackstar.mjs'),import('./nullstar.mjs')]),K=glass(m.env),g=new T.Group(),f=new Forge(1.5);
  f.frame(ngon(16,.56,PI/16),ngon(16,.45,PI/16),-.07,.06,{bevel:.022,cap:0x2a3150,lip:0xa8bcec,side:0x12162a,wall:0x0a0c18});for(let i=0;i<8;i++){const a=i*PI/4+PI/8;f.at(...polar(.505,a),.05,0,0,a);f.box(0,0,0,.09,.13,.06,{bevel:.014,side:0x12162a,cap:0x3a4364,lip:0x9fb6e8})}f.at();g.add(f.mesh(K.plate));
  for(let i=0;i<8;i++){const b=blade(K,{L:i%2?.30:.42,w:i%2?.072:.090,red:false}),a=PI/2+i*PI/4;b.position.set(...polar(.55,a),0);b.rotation.z=a-PI/2;b.edge.power(1);g.add(b)}
  const s=spiral({arms:2,tint:[.62,.74,1],core:[1,.88,.60],twist:4.6,size:.62,order:3});s.position.z=.05;s.material.uniforms.power.value=1.9;s.material.uniforms.time.value=2;g.add(s);
  const star=new T.Mesh(new T.SphereGeometry(.145,24,16),new T.MeshBasicMaterial({color:0xfff8e6,toneMapped:false}));star.position.z=.08;g.add(star);for(const [c,k,p]of[[0xffd890,1.25,.95],[0xffffff,.55,1]]){const o=halo(c,k,p,{order:16});o.position.z=.22;g.add(o)}
  g.rotation.set(-.30,.36,.08);return g}},
 // The Mothership's reactor in the prow of one of its own.
 starWarrior:{color:ACID,async build(m){
  const g=new T.Group(),f=new Forge(1.9),h=new Forge(1.9),L=[],q=(F,p,c,z0,z1,b=.03)=>F.extrude(ccw(p),z0,z1,{bevel:b,backBevel:.016,cap:c,lip:hex(c).multiplyScalar(2.1),side:0x141a12});
  for(const s of[-1,1]){const S=p=>p.map(([x,y])=>[s*x,y]);q(f,S([[.10,.50],[.30,.12],[.92,-.38],[.86,-.60],[.40,-.34],[.16,-.42]]),0x5c6455,-.07,.05);q(f,S([[.26,.02],[.56,-.20],[.50,-.36],[.24,-.24]]),0x7e8874,.04,.11,.022);q(h,S([[.62,-.24],[.88,-.44],[.83,-.55],[.60,-.40]]),0x2a3024,.04,.085,.014);
   L.push({points:[V(s*.33,.075,.062),V(s*.90,-.375,.062)],width:1.1},{points:[V(s*.44,-.33,.062),V(s*.84,-.565,.062)],width:.7},{points:[V(s*.30,-.075,.122),V(s*.48,-.21,.122)],width:.8,color:0xe8ff9a})}
  q(f,[[0,.94],[.13,.52],[.20,.02],[.15,-.50],[0,-.62],[-.15,-.50],[-.20,.02],[-.13,.52]],0x6e7866,-.09,.14,.045);q(h,[[0,.70],[.055,.44],[0,.30],[-.055,.44]],0x10150d,.12,.165,.012);
  f.at(0,-.10,.10).frame(ngon(8,.215,PI/8),ngon(8,.150,PI/8),0,.12,{bevel:.026,cap:0x8b957e,lip:0xe6f0d0,side:0x1a2016,wall:0x5a8a1a});f.at();
  const e=new T.Mesh(new T.SphereGeometry(.140,24,16),new T.MeshBasicMaterial({color:0xd8ff80,toneMapped:false}));e.position.set(0,-.10,.13);e.scale.z=.6;g.add(f.mesh(m.hull),h.mesh(m.dark),neon(L,{width:.034,core:.34,power:1,color:ACID}),e);const o=halo(0x8cff2a,.95,.9);o.position.set(0,-.10,.34);g.add(o);g.rotation.set(-.42,.40,.12);return g}}};
// The whole blade: Hexatron's six shields closed into a wheel.
function sawBlade(m,{hub=false,eyes=true,r0=.56,r1=.90,teeth=4,tooth=.17}={}){
 const g=new T.Group(),f=new Forge(1.6),h=new Forge(1.8),L=[];for(let i=0;i<6;i++)shoe(f,h,L,PI/2+i*TAU/6,{r0,r1,teeth,tooth});
 // the ring they ride on, and its pins
 sector(f,r0-.10,r0+.035,0,TAU,-.06,.030,48,{bevel:.016,cap:0x2c3644,lip:0x7f93a6,side:0x0c1118});for(let i=0;i<6;i++){const a=i*TAU/6+PI/2+PI/6,[x,y]=polar(r0-.02,a);h.rod(V(x,y,.0),V(x,y,.085),.046,10,{col:0xa37034});h.rod(V(x,y,.08),V(x,y,.10),.022,8,{col:0x12100c})}
 L.push({points:arc(r0-.075,0,TAU,.038,64),width:.9,color:CYAN});
 if(hub){const k=new Forge(1.5);k.extrude(ngon(6,r0-.085,0),-.10,.075,{bevel:.07,cap:0x0d7c8a,lip:0x35d6e4,side:0x05222a});const n=V(0,0,.16),O=ngon(6,r0-.17,0).map(([x,y])=>V(x,y,.078));for(let i=0;i<6;i++)k.tri(O[i],O[(i+1)%6],n,[0x0f98a8,0x0a6a78,0x064c58,0x07606c,0x0d8492,0x19b8c6][i]);g.add(k.mesh(m.steel));
  if(!eyes){h.rod(V(0,0,.10),V(0,0,.20),.115,18,{col:0x46545f});h.rod(V(0,0,.19),V(0,0,.225),.060,6,{col:0xd29a4a,smooth:false});L.push({points:arc(.150,0,TAU,.150,32),width:.9,color:CYAN})}
  const e=new Forge();if(eyes)for(const s of[-1,1]){const q=[[.045,-.055],[.215,-.035],[.255,.075]].map(([x,y])=>V(s*x,y,.150));e.face(s>0?q:q.reverse(),0xffa81e);L.push({points:[V(s*.035,-.005,.165),V(s*.275,.115,.165)],width:1.2,color:0x04181e})}if(eyes)g.add(e.mesh(new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})));}
 g.add(f.mesh(m.steel),h.mesh(m.dark),neon(L,{width:.036,core:.36,power:1.05,color:CYAN}));return g;
}
// -------------------------------------------------- the parts the powers use
const parts={
 saw:{size:1.12,px:640,build:m=>sawBlade(m,{r0:.62,r1:.90,teeth:5,tooth:.15})},
 disc:{size:1.14,px:420,build:m=>sawBlade(m,{hub:true,eyes:false,r0:.50,r1:.88,teeth:4,tooth:.19})},
 // Triarch's razor, point along +x.
 razor:{w:1.06,h:.46,px:520,async build(m){const {blade}=await import('./triarch.mjs'),g=new T.Group(),b=blade(m.env);b.position.set(-.98,0,0);b.rotation.set(0,.42,-PI/2,'ZYX');b.scale.setScalar(2.32);g.add(b);const o=halo(0xff5020,.7,.5);o.position.set(-.94,0,.3);g.add(o);return g}},
 // One corner of Cubex's armour: the top-left one.
 corner:{size:.62,px:300,build(m){const g=new T.Group(),f=new Forge(1.7),h=new Forge(1.7),L=[],Q=[[-.50,.50],[-.50,-.42],[-.36,-.52],[-.24,-.42],[-.24,.06],[-.06,.24],[.42,.24],[.52,.36],[.42,.50]];
  f.extrude(ccw(Q),-.13,.10,{bevel:.05,backBevel:.03,cap:0x57616d,lip:0xc6d4e0,side:0x12161b});h.extrude(ccw([[-.44,.44],[-.44,.02],[-.31,-.06],[-.31,.12],[-.12,.31],[.06,.31],[-.02,.44]]),.09,.135,{bevel:.018,cap:0x14191e,lip:0x6d7a86,side:0x07090b});
  h.box(-.375,.375,.15,.10,.10,.05,{bevel:.014,cap:0x9aff20,lip:0xeaffc0,side:0x26400a});L.push({points:[V(.50,.505,.06),V(-.505,.505,.06),V(-.505,-.45,.06)],width:1.35},{points:[V(-.235,-.38,.10),V(-.235,.06,.10),V(-.06,.235,.10),V(.38,.235,.10)],width:.7},{points:[V(-.375,.24,.146),V(-.375,.08,.146)],width:.8,color:0xffb52a},{points:[V(-.24,.375,.146),V(-.08,.375,.146)],width:.8,color:0xffb52a});
  g.add(f.mesh(m.steel),h.mesh(m.dark),neon(L,{width:.040,core:.34,power:1.1,color:LIME}));return g}},
 // Two cuts of black crystal, point up.
 ...Object.fromEntries([3,8].map((seed,n)=>['shard'+n,{w:.42,h:.80,px:360,async build(){const {gem}=await import('./prism.mjs'),g=new T.Group(),f=new Forge(1),r=rng(seed),E=[],ring=(y,k)=>Array.from({length:5},(_,i)=>{const a=i/5*TAU+.4+n,q=k*(.8+.4*r());return V(Math.cos(a)*q,y+(r()-.5)*.08,Math.sin(a)*q)}),A=ring(.10,.24),B=ring(-.34,.27),t=V(n?.07:-.05,.74,0),b=V(.02,-.70,0),c=()=>{const k=.5+.8*r();return new T.Color(k*.92,k*.84,k*1.12)};
  for(let i=0;i<5;i++){const j=(i+1)%5;f.tri(A[j],A[i],t,c());f.tri(A[i],A[j],B[i],c());f.tri(B[i],A[j],B[j],c());f.tri(B[i],B[j],b,c());E.push([t,A[i]],[A[i],A[j]],[A[i],B[i]],[B[i],b])}
  const q=gem({mode:'heart'});q.uniforms.charge.value=1;const h=f.mesh(q);h.scale.setScalar(.985);const s=f.mesh(gem({opacity:.26,scale:2}));s.renderOrder=2;g.add(h,s,neon(E.map(p=>({points:p})),{width:.032,core:.34,power:1,color:0xb884ff}));g.rotation.y=.5;return g}}])),
 // One of Nullstar's blades, point up; and the ring it left.
 fang:{w:.24,h:.62,px:380,async build(m){const {glass,blade}=await import('./forms/blackstar.mjs'),b=blade(glass(m.env),{L:1.10,w:.155,red:false}),g=new T.Group();b.position.y=-.52;b.edge.power(1.1);g.add(b);g.add(neon([{points:[V(0,-.34,.13),V(0,.20,.09),V(0,.48,.02)],width:1,color:0xffd890}],{width:.030,core:.34,power:1.1}));g.rotation.y=.30;return g}},
 girdle:{size:1.08,px:560,async build(m){const {glass}=await import('./forms/blackstar.mjs'),K=glass(m.env),g=new T.Group(),f=new Forge(1.5);f.frame(ngon(24,1.0,PI/24),ngon(24,.86,PI/24),-.07,.06,{bevel:.030,cap:0x222946,lip:0x9fb6e8,side:0x12162a,wall:0x0a0c18});for(let i=0;i<8;i++){const a=i*PI/4+PI/8;f.at(...polar(.93,a),.05,0,0,a);f.box(0,0,0,.13,.20,.08,{bevel:.020,side:0x12162a,cap:0x3a4364,lip:0xb8ccf8})}f.at();g.add(f.mesh(K.plate),neon([{points:arc(.850,0,TAU,.05,96),width:1,color:0xbfd8ff},...Array.from({length:8},(_,i)=>({points:arc(.955,i*PI/4+PI/8+.12,i*PI/4+PI/8+PI/4-.12,.065,10),width:.6,color:0xffd890}))],{width:.030,core:.36,power:1.1}));return g}},
 // A segment of the Mothership's hangar collar, centred on straight up.
 collar:{w:.72,h:.26,px:460,build(m){const g=new T.Group(),f=new Forge(2.2),h=new Forge(2.2),L=[],R=1.12,o=-R+.03,Y=p=>p.map(([x,y])=>[x,y+o]),S=(F,a,b,c,d,z0,z1,q)=>{F.at(0,o,0);sector(F,a,b,PI/2+c,PI/2+d,z0,z1,Math.max(2,Math.round((d-c)*14)),q);F.at()};void Y;
  S(f,R-.085,R+.085,-.50,.50,-.09,.06,{bevel:.026,cap:0x6e7866,lip:0xd4e2be,side:0x1a2016});for(let i=0;i<5;i++)S(f,R+.02,R+.115,-.46+i*.19,-.46+i*.19+.15,.03,.105,{bevel:.018,cap:[0x8b957e,0x59624f][i%2],lip:0xe6f0d0,side:0x1a2016});S(h,R-.060,R-.015,-.44,.44,.05,.085,{bevel:.010,cap:0x10150d,lip:0x5a6a44,side:0x070a05});
  for(const s of[-1,1]){const a=PI/2+s*.50,[x,y]=polar(R,a);f.at(x,y+o,0,0,0,a-PI/2);f.box(0,0,0,.10,.25,.22,{bevel:.028,cap:0x4b5442,lip:0xb6c89a,side:0x12170f});f.at()}
  L.push({points:arc(R-.038,PI/2-.42,PI/2+.42,.092).map(v=>v.add(V(0,o,0))),width:1.4});for(let i=0;i<4;i++){const a=PI/2-.33+i*.22,[x,y]=polar(R+.068,a);L.push({points:[V(x-.03,y+o,.112),V(x+.03,y+o,.112)],width:1,color:0xf0ffb0})}
  g.add(f.mesh(m.hull),h.mesh(m.dark),neon(L,{width:.034,core:.34,power:1.1,color:ACID}));return g}},
 // Half of the Sovereign's broken ring, seen face on: the left side.
 orbit:{size:1.14,px:620,build(m){const g=new T.Group(),f=new Forge(1.6),h=new Forge(1.7),L=[];for(let i=0;i<9;i++){const a=PI/2+.16+i*.315,b=a+.285,w=(i%3===1?.115:.080)*(1-.35*Math.abs(i-4)/4);sector(f,.93-w,.93+w,a,b,-.07,.06,7,{bevel:.026,cap:[0xd8a24c,0xb8822e,0xe8b85c][i%3],lip:0xfff0c0,side:0x4a2f0c});sector(h,.93-w*.45,.93+w*.45,a+.05,b-.05,.055,.085,5,{bevel:.010,cap:0x1c0f26,lip:0x7a4aa8,side:0x0a0510});L.push({points:arc(.93,a+.08,b-.08,.094,8),width:1})}
  g.add(f.mesh(m.gold),h.mesh(m.dark),neon(L,{width:.034,core:.34,power:1.05,color:VIOLET}));return g}}};

export {metals,parts,cores,sawBlade};
export const forgetMetals=renderer=>sets.delete(renderer);
// ------------------------------------------------------------ the photograph
export function createTrophies(renderer,{slow=false}={}){
 const shelf=new Map(),jobs=[],scene=new T.Scene(),cam=new T.PerspectiveCamera(22,1,.1,40);let busy=false,off=false;const making=new Set();
 const key=new T.DirectionalLight(0xffffff,2.6),fill=new T.DirectionalLight(0x9cc0ff,1.5),kick=new T.DirectionalLight(0xffb890,1.4);key.position.set(-3,6,6);fill.position.set(5,1,4);kick.position.set(2,-5,2);scene.add(new T.HemisphereLight(0xcfe0ff,0x2c2430,.9),key,fill,kick);
 const D=9;
 function shoot(w,h,px){
  const py=Math.round(px*h/w);cam.aspect=w/h;cam.fov=2*Math.atan(h/D)*180/PI;cam.position.set(0,0,D);cam.updateProjectionMatrix();
  const shot=new T.WebGLRenderTarget(px,py,{samples:4,generateMipmaps:false});shot.isXRRenderTarget=true;shot.texture.internalFormat='RGBA8';shot.texture.colorSpace=T.SRGBColorSpace;
  const was=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),tint=renderer.getClearColor(new T.Color());
  const take=c=>{const b=new Uint8Array(px*py*4);renderer.setRenderTarget(shot);renderer.setClearColor(c,1);renderer.clear();renderer.render(scene,cam);renderer.readRenderTargetPixels(shot,0,0,px,py,b);return b};
  let a,b;try{a=take(0x000000);b=take(0xffffff)}finally{renderer.setRenderTarget(was);renderer.setClearColor(tint,alpha);shot.dispose()}
  // black and white plates give the picture back its own edges and its own light
  const c=document.createElement('canvas');c.width=px;c.height=py;const g=c.getContext('2d'),img=g.createImageData(px,py),o=img.data;
  for(let y=0;y<py;y++)for(let x=0;x<px;x++){const i=4*((py-1-y)*px+x),j=4*(y*px+x),A=Math.max(255-b[i]+a[i],255-b[i+1]+a[i+1],255-b[i+2]+a[i+2]),q=Math.min(255,A);o[j+3]=q;if(q)for(let k=0;k<3;k++)o[j+k]=Math.min(255,a[i+k]*255/q)}
  g.putImageData(img,0,0);return c;
 }
 const free=root=>root.traverse(o=>{o.geometry?.dispose();for(const x of[o.material].flat())if(x&&!x.userData.shared)x.dispose()});
 const pause=()=>slow?new Promise(go=>setTimeout(go,30)):turn();
 // Nothing is photographed while a song is being played, not even the rest of a
 // roll already begun. A picture the song itself needs goes first.
 async function clear(id){while(!off&&api.hold?.(id)){const i=jobs.findIndex(j=>!api.hold(j));if(i>=0)await make(jobs.splice(i,1)[0]);else await new Promise(go=>setTimeout(go,180))}}
 // Shaders are built off to the side, so the first picture is not a stutter.
 const proof=new T.WebGLRenderTarget(4,4,{samples:4});proof.isXRRenderTarget=true;proof.texture.internalFormat='RGBA8';proof.texture.colorSpace=T.SRGBColorSpace;
 async function rehearse(root){scene.add(root);root.visible=true;const was=renderer.getRenderTarget();let done;try{renderer.setRenderTarget(proof);done=renderer.compileAsync(scene,cam)}finally{renderer.setRenderTarget(was);root.visible=false;scene.remove(root)}await done}
 const FRAMES=13,SWAY=.46;
 async function core(id){
  const m=await metals(renderer),spec=cores[id],model=await spec.build(m),rack=new T.Group(),ring=harness(spec.color,m);rack.add(model,ring);ring.rotation.set(-.16,.10,0);const y0=model.rotation.y,x0=model.rotation.x;
  const frames=[],n=slow?1:FRAMES;await pause();await clear(id);await rehearse(rack);scene.add(rack);
  for(let i=0;i<n;i++){await clear(id);const u=n>1?i/(n-1)*2-1:0;rack.visible=true;model.rotation.y=y0+u*SWAY;model.rotation.x=x0+.05*Math.sin(u*3);ring.rotation.y=.10-u*.20;frames.push(shoot(1.34,1.34,slow?160:224));rack.visible=false;await pause()}
  scene.remove(rack);free(rack);const q=hex(spec.color).getHexString();return {frames,size:1.34,color:'#'+q,rgb:[0,2,4].map(i=>parseInt(q.slice(i,i+2),16))};
 }
 async function part(id){
  const m=await metals(renderer),s=parts[id],g=await s.build(m),w=s.w||s.size,h=s.h||s.size;await pause();await clear(id);await rehearse(g);await clear(id);g.visible=true;scene.add(g);const c=shoot(w,h,slow?Math.round(s.px*.6):s.px);scene.remove(g);free(g);
  const out={img:c,w:w*2,h:h*2};
  if(id==='saw'||id==='disc'){ // the same blade, too quick to see
   const k=document.createElement('canvas');k.width=k.height=c.width;const q=k.getContext('2d');q.translate(c.width/2,c.width/2);const n=14;for(let i=0;i<n;i++){q.save();q.rotate(i/n*TAU/6);q.globalAlpha=1/(i+1);q.drawImage(c,-c.width/2,-c.width/2);q.restore()}out.blur=k}
  return out;
 }
 async function make(id){
  making.add(id);try{shelf.set(id,await (cores[id]?core:part)(id))}catch(e){shelf.set(id,null);console.warn('A trophy keeps its drawn picture.',id,e)}
  making.delete(id);await pause();
 }
 async function work(){
  if(busy||off)return;busy=true;
  while(jobs.length&&!off){
   if(api.hold?.(jobs[0])){await new Promise(go=>setTimeout(go,180));continue}       // never while a song is being played
   await make(jobs.shift());
  }busy=false;
 }
 const GEAR={quantize:['corner'],hexSaw:['saw'],triLaser:['razor'],prismGuard:['shard0','shard1'],eventHorizon:['orbit'],phantomStep:[],bigBang:['girdle','fang'],starWarrior:['collar']};
 const api={hold:null,GEAR,
  // ask for something to be ready; the first asked for is the first made
  want(...ids){for(const id of ids){if(!id||shelf.has(id)||making.has(id)||jobs.includes(id)||!(cores[id]||parts[id]))continue;jobs.push(id)}work()},
  rush(...ids){for(const id of [...ids].reverse()){if(!id||shelf.has(id)||making.has(id)||!(cores[id]||parts[id]))continue;const i=jobs.indexOf(id);if(i>=0)jobs.splice(i,1);jobs.unshift(id)}work()},
  core:id=>shelf.get(id)||null,part:id=>shelf.get(id)||null,has:id=>shelf.has(id),get pending(){return jobs.length+(busy?1:0)},
  stop(){off=true;jobs.length=0}};
 return api;
}

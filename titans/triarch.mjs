// TRIARCH, the Razor Emperor. A steel-framed prism with a crimson mask, three
// ruby blades on powered joints and the three blade-moons it has claimed.
import {T,V,PI,TAU,clamp,mix,ease,out,back,rng,hex,Forge,ngon,inset,alloy,plating,brushed,studio,neon,halo,motes,mist,burst,normals,dataMap,noiseField,once,rest} from './kit.mjs';
import {gather,land,release} from './fury.mjs';
import {terrain,fang,mesa,basalt,magma,sky,fbm,ridge,value} from './land.mjs';

const crimson=0x7d1420,wine=0x4a0c16,steel=0x8d9099,iron=0x2b2a31,soot=0x17161b,amber=0xffa63c;
const clip=(r,k)=>ngon(3,r).flatMap((p,i,a)=>{
 const q=a[(i+2)%3],n=a[(i+1)%3];return [[mix(p[0],q[0],k),mix(p[1],q[1],k)],[mix(p[0],n[0],k),mix(p[1],n[1],k)]];
});
function craters(){
 return once('craters',()=>{
  const n=512,h=noiseField(n,6,6,51),r=rng(66);
  for(let i=0;i<190;i++){
   const x=r()*n,y=r()*n,s=3+r()**4*46,d=(.10+.12*r())*Math.min(1,s/12);
   for(let b=-s*1.4|0;b<s*1.4;b++)for(let a=-s*1.4|0;a<s*1.4;a++){
    const q=Math.hypot(a,b)/s;if(q>1.4)continue;
    const k=((y+b+n)%n|0)*n+((x+a+n)%n|0);h[k]+=q<1?d*(q*q-1)*1.05+(q>.8?(q-.8)*d*1.6:0):d*.34*(1.4-q)/.4*(1-(q-1));
   }
  }
  return {normalMap:normals(h,n,9),map:dataMap(n,(x,y,i)=>{const k=.52+.66*h[i];return [k,k*1.01,k*1.03]},true)};
 });
}
// Lens-profiled crescent. Tips close to a point and the belly carries relief.
export function crescent(R,half,thick,mat){
 const N=72,M=12,p=[],n=[],u=[],c=[],idx=[];
 for(let i=0;i<=N;i++){
  const s=i/N*2-1,a=s*half,w=thick*Math.pow(1-Math.abs(s)**2.2,.92);
  for(let j=0;j<=M;j++){
   const v=j/M*2-1,rr=R-w*(.5-.5*v),z=w*.42*Math.sqrt(Math.max(0,1-v*v));
   p.push(Math.sin(a)*rr,Math.cos(a)*rr,z);
   const q=V(Math.sin(a)*v,Math.cos(a)*v,Math.sqrt(Math.max(.02,1-v*v))*1.1).normalize();
   n.push(q.x,q.y,q.z);u.push(a*R*1.05,rr*1.05);const k=.55+.45*(v*.5+.5);c.push(k,k,k);
  }
 }
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;idx.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx.flatMap((_,i)=>i%3?[]:[idx[i],idx[i+2],idx[i+1]]));
 return new T.Mesh(g,mat);
}
export function blade(env){
 const g=new T.Group(),f=new Forge(1.2),L=.80;
 // [along, half width, half depth, jitter]; a central seam splits the ruby
 const keys=[[0,.052,.05],[.07,.095,.075],[.18,.134,.098],[.36,.115,.09],[.58,.077,.064],[.8,.038,.034],[1,.0025,.0025]];
 const rings=side=>keys.map(([u,w,d],k)=>{
  const j=[0,.012,-.01,.013,-.006,.004,0][k]*side,y=u*L,s=side,W=w+j;
  return [V(s*.006,y,d*.86),V(s*.006,y,-d*.8),V(s*W*.55,y,-d),V(s*W,y+(k&&k<6?.018:0),0),V(s*W*.52,y+(k&&k<6?.03:0),d)];
 });
 const cols=[0xc01428,0x40050e,0x54080f,0x8a0c1c,0xa81024];
 for(const s of[-1,1]){
  const R=rings(s);f.loft(s>0?R.map(r=>[...r].reverse()):R,{col:(k,i)=>{const q=s>0?4-i:i;return hex(cols[clamp(q,0,4)|0]).multiplyScalar(.52+.48*((k*7+i*5+(s>0?3:0))%5)/4)}});
 }
 const ruby=alloy({roughness:.24,metalness:.42,envMap:env,envMapIntensity:.5,emissive:0x5a0310,emissiveIntensity:.5},{rim:0xff2a48,rimPower:.34,rimWidth:2.6,rimDir:[0,.4,.2]});
 g.add(f.mesh(ruby));
 const k=new Forge();k.box(0,L*.36,0,.014,L*.62,.17,{side:soot,cap:soot});
 k.box(0,-.01,0,.095,.06,.11,{bevel:.014,side:iron,cap:0x504c55});
 for(const s of[-1,1])k.box(s*.06,.045,.055,.035,.055,.04,{bevel:.006,side:0x6b2a25,cap:0x9a8077});
 g.add(k.mesh(alloy({roughness:.42,metalness:.8,envMap:env,envMapIntensity:1})));
 const lines=[];
 for(const s of[-1,1])lines.push({points:keys.slice(1).map(([u,w],i)=>V(s*(w+.002+[.012,-.01,.013,-.006,.004,0][i]*s),u*L+(i<5?.018:0),0)),width:1,color:0xff2440});
 const edge=neon(lines,{width:.024,core:.34,power:.85});g.add(edge);g.edge=edge;g.ruby=ruby;
 return g;
}
export async function create({renderer}){
 const rt=studio(renderer,{sky:0x1c2236,ground:0x3a0f18,power:1.1,blur:.03,panels:[
  [0xdfe8ff,7,[-.55,1,.55],7,3],[0xffffff,5,[.75,.8,.5],2.4,5],[0xff5a38,5.5,[0,-1,.35],9,3.2],[0xff3355,2.6,[1,-.2,-.35],3,6],[0x7f9cff,2.6,[-1,.15,-.4],3,6],[0xffffff,1.6,[0,.12,1],4,1.2]]});
 const env=rt.texture,boss=new T.Group(),body=new T.Group(),glow=[];boss.add(body);
 const plate=brushed(4),fine=brushed(9),works=plating(23,{cells:2});
 const metal=alloy({plate,color:0xffffff,envMap:env,envMapIntensity:.72,roughness:1,metalness:.92},{rim:0xaebcff,rimPower:.12,rimWidth:3.2,rimDir:[-.4,.8,.1]});
 const mask=alloy({plate:fine,envMap:env,envMapIntensity:.7,roughness:.94,metalness:.5},{rim:0xff5a3a,rimPower:.16,rimWidth:2,rimDir:[0,-1,.2]});
 await rest();
 // ---- chassis
 const z1=.2,z0=-.26,outer=clip(.80,.065),inner=clip(.60,.03);
 const f=new Forge(1.4);
 f.frame(outer,inner,z0,z1,{bevel:.034,cap:0x77767c,lip:0xa3a2a8,side:0x4a4246,wall:0x2c1d20});
 await rest();
 // a second, darker shoulder behind the frame
 f.extrude(clip(.765,.05),z0-.055,z0,{backBevel:.05,side:0x2b2529,cap:0x2b2529});
 body.add(f.mesh(metal));
 await rest();
 // side machinery: stepped plates, ducts and amber slits, one set per edge
 const s=new Forge(1.8),slits=[];
 for(let e=0;e<3;e++){
  const a=-PI/2+e*TAU/3+PI/3*0,na=PI/2+PI/3+e*TAU/3,nx=Math.cos(na),ny=Math.sin(na),r=rng(50+e*9);
  const m=new T.Matrix4().makeBasis(V(-ny,nx,0),V(0,0,-1),V(nx,ny,0)).setPosition(nx*.4,ny*.4,0);
  s.set(m);
  for(let i=0;i<7;i++){
   const x=-.52+i*.173,w=.15,hh=.12+.05*r(),lift=.012+.03*r();
   s.box(x,-.11+.02*r(),lift,w,hh*1.15,.05,{bevel:.012,side:0x2a1f22,cap:[0x5b3a35,0x3d3437,0x6d2620][i%3],lip:0x8f7a70});
   s.box(x+.01,.13-.01*r(),lift*.7,w*.86,.17,.05,{bevel:.01,side:0x221b1f,cap:0x47393a,lip:0x7a625a});
   if(i%2===0)slits.push([V(x-w*.3,-.095,lift+.029),V(x+w*.3,-.095,lift+.029)].map(v=>v.applyMatrix4(m)));
   if(i%3===1)slits.push([V(x-w*.26,.09,lift*.7+.028),V(x+w*.26,.09,lift*.7+.028)].map(v=>v.applyMatrix4(m)));
  }
  s.box(0,0,.035,.2,.33,.05,{bevel:.018,side:0x2c2023,cap:0x6e3029,lip:0xa28a7c});
 }
 body.add(s.mesh(alloy({plate:works,envMap:env,envMapIntensity:.8,roughness:1,metalness:.8})));
 const vents=neon(slits,{width:.02,core:.42,power:.9,color:0xff8a35});body.add(vents);glow.push([vents,.62,.7]);
 await rest();
 // ---- the face. Plates float a few millimetres apart over a dark bed.
 const face=new Forge(1.5),zf=.115;
 face.extrude(inset(inner,-.004),zf-.06,zf-.028,{cap:0x120d10,side:0x120d10,rear:false});
 const P=(pts,h,cap,lip,b=.007)=>face.extrude(pts,zf-.03,zf+h,{bevel:b,cap,lip,side:0x16090c,rear:false});
 const red=0x7c2028,deep=0x571019,dark=0x282227,wm=x=>x.map(([a,b])=>[-a,b]).reverse();
 const top=[[-.004,.548],[-.004,.42],[-.108,.232],[-.165,.268]],mid=[[-.004,.405],[-.004,.012],[-.196,.088],[-.108,.219]];
 const cheek=[[-.177,.247],[-.119,.215],[-.206,.094],[-.262,.095]],jaw=[[-.27,.081],[-.222,.081],[-.174,-.084],[-.158,-.292],[-.488,-.292]],chin=[[-.004,-.292],[-.147,-.292],[-.164,-.088],[-.004,-.066]];
 await rest();
 // counter-clockwise for the left half as listed; mirror for the right
 for(const [q,h,c,l]of[[top,.004,deep,0x9b4a48],[mid,.018,red,0xb25a55],[cheek,.0,dark,0x6a5a5d],[jaw,.008,red,0xa9504c],[chin,-.004,dark,0x5d5255]]){
  const ccw=T.ShapeUtils.area(q.map(p=>new T.Vector2(...p)))>0?q:[...q].reverse();P(ccw,h,c,l);P(wm(ccw),h,c,l);
 }
 await rest();
 // brow: a single dark mask that overhangs both sockets
 const brow=[[0,.0],[.2,.102],[.268,.092],[.226,.062],[.036,-.036],[0,-.052],[-.036,-.036],[-.226,.062],[-.268,.092],[-.2,.102]];
 P([...brow].reverse(),.042,0x1c1519,0x5b3b3a,.008);
 const sock=[[-.232,.072],[-.022,-.044],[-.052,-.094],[-.18,-.094]];
 for(const q of[sock,wm(sock)]){const c=T.ShapeUtils.area(q.map(p=>new T.Vector2(...p)))>0?q:[...q].reverse();face.frame(inset(c,-.012),inset(c,.007),zf-.02,zf+.03,{bevel:.005,cap:0x17100f,lip:0x6b4a2a,side:0x100b0d})}
 body.add(face.mesh(mask));
 const eyes=new Forge();
 for(const q of[sock,wm(sock)]){
  const c=T.ShapeUtils.area(q.map(p=>new T.Vector2(...p)))>0?q:[...q].reverse(),i=inset(c,.004);
  const pts=i.map(p=>V(p[0],p[1],zf+.012));
  const hi=hex(0xffd21f),lo=hex(0xff9a08);
  for(let k=1;k<pts.length-1;k++)eyes.tri(pts[0],pts[k],pts[k+1],(pts[0].y+pts[k].y+pts[k+1].y)/3>-.05?hi:lo);
 }
 const eyeMat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false});
 body.add(eyes.mesh(eyeMat));
 const stare=[-1,1].map(x=>{const h=halo(0xff9d18,.42,.5,{x:1.5,y:.8});h.position.set(x*.125,-.03,zf+.1);body.add(h);return h});
 const ring=neon([{points:inset(inner,.012).map(p=>V(p[0],p[1],z1-.012)),closed:true}],{width:.036,core:.26,power:1,color:0xff6a18});
 body.add(ring);glow.push([ring,.92,.45]);
 await rest();
 // ---- joints and blades
 const arms=[],lamps=[];
 for(let i=0;i<3;i++){
  const a=PI/2+i*TAU/3,hub=new T.Group();hub.position.set(Math.cos(a)*.8,Math.sin(a)*.8,0);hub.rotation.z=a-PI/2;body.add(hub);
  const j=new Forge(2);
  j.box(0,-.01,0,.2,.11,.3,{bevel:.02,side:0x2d2529,cap:0x5d5258,lip:0x8a7f82});
  j.rod(V(-.12,.03,-.04),V(.12,.03,-.04),.05,14,{col:0x4d4549});
  j.rod(V(-.135,.03,.07),V(-.075,.03,.07),.036,12,{col:0x7c7277});j.rod(V(.075,.03,.07),V(.135,.03,.07),.036,12,{col:0x7c7277});
  j.box(0,.045,.13,.105,.105,.07,{bevel:.014,side:0x211a1d,cap:0x463b3f,lip:0x9d6a49});
  for(const x of[-1,1]){j.rod(V(x*.05,.03,-.1),V(x*.035,.14,-.03),.016,8,{col:0x8d8488});j.box(x*.085,-.03,.12,.035,.09,.06,{bevel:.008,side:0x2b2125,cap:0x6d4038})}
  hub.add(j.mesh(metal));
  const lamp=new T.Mesh(new T.PlaneGeometry(.052,.052),new T.MeshBasicMaterial({color:0xffc070,toneMapped:false,fog:false}));lamp.position.set(0,.046,.168);hub.add(lamp);
  const h=halo(0xff8a30,.34,.75);h.position.set(0,.046,.2);hub.add(h);lamps.push(h);
  const b=blade(env);b.position.y=.115;hub.add(b);arms.push({hub,b,a});
 }
 const moons=new T.Group(),mm=craters();boss.add(moons);
 const moonMat=new T.MeshStandardMaterial({vertexColors:true,map:mm.map,normalMap:mm.normalMap,roughness:.95,metalness:0,color:0x8f99ac,emissive:0x5f6f90,emissiveMap:mm.map,emissiveIntensity:.30,fog:false});
 moonMat.normalScale.setScalar(2.3);
 const M=[[1.10,1.10,.17,0,.63,.02],[.50,1.34,.145,-1.03,.36,.86],[.50,1.34,.145,1.06,.33,-.86]].map(([R,h,w,x,y,rot])=>{const o=crescent(R,h,w,moonMat);o.position.set(x,y,-.95);o.rotation.z=rot;moons.add(o);return {o,x,y,rot}});
 const sparks=motes(46,{size:[2.6,2.2,.8],color:0xff5a3c,color2:0xffc27a,px:.055,speed:.5,seed:3,power:.8});boss.add(sparks);
 boss.traverse(o=>{if(o.isMesh&&o.material.fog!==undefined&&!o.material.isShaderMaterial)o.material.fog=false});

 await rest();
 // ---- setting: a slab over the lava canyon, mesas and splintered fangs
 await rest();
 const world=new T.Group(),slab=basalt({env,envPower:.55,glow:0xff3428,power:2.6,slab:true,normal:1.5}),
  lit=basalt({env,envPower:.34,glow:0xff3034,power:2.6}),bare=basalt({env,envPower:.3,glow:0xff2c34,power:3,heat:1,normal:1.7,under:[0xd01a30,-5,-34,1.5]});
 const heavens=sky({top:0x05070f,mid:0x10131f,low:0x262230,glow:0x6e1c30,glowY:-.035,glowW:.05,cloud:0x4a4e62,cloudPower:1,cloudY:.13,band:.10,stars:.9});world.add(heavens);
 const rim=x=>-3.2+2.6*(fbm(x*.13+3,1.7,4)-.5)*2+1.5*(value(x*.62,9)-.5)-Math.max(0,3-Math.abs(x)*.3);
 world.add(terrain({x0:-34,x1:34,z0:19,z1:-17,nx:110,nz:76,uv:.115,material:slab,
  shape:(x,z)=>{const d=z-rim(x),w=Math.abs(x);let y=-.1+.34*(fbm(x*.34,z*.34,4)-.5);
   y+=ease(1.6,.2,Math.abs(d-.5))*(.1+.75*Math.max(0,value(x*.8,3)-.42))*(d>-.4?1:0);   // chipped lip
   y-=Math.floor(Math.max(0,w-9.5-2*value(z*.3,4))/5.5)*.55;
   return d<0?y-ease(0,1.1,-d)*7-Math.max(0,-d)*3.4:y},
  paint:(x,y,z,s,c)=>{const d=z-rim(x),k=.62+.38*s;c.set(0x4b4956).multiplyScalar(k*(d<0?.5:1));return ease(6,11,Math.abs(x))*.9+ease(1.6,0,Math.abs(d))*.35}}));
 const cliffs=new Forge(.055),pillars=new Forge(.07),falls=[],r=rng(404);
 const block=(x,z,w,d,top,seed,n=0,o={})=>{const m=mesa(cliffs,x,z,w,d,top,-64,seed,{col:0x534c58,crown:0x55515e,...o});
  const L=m.rings.length-1,N=m.rings[0].length;for(let i=0,k=0;i<N&&k<n;i++){const p=m.rings[L][i];if(p.z<z+d*.18||((i*7+seed)%3))continue;k++;const pts=[];for(let l=L;l>=1;l--){const q=m.rings[l][i].clone();q.z+=.35;q.x+=(r()-.5)*1.2;pts.push(q)}falls.push({points:pts.flatMap((p,j)=>j<pts.length-1?[p,p.clone().lerp(pts[j+1],.5).add(V((r()-.5)*1.7,0,.2))]:[p]),width:.45+.6*r(),color:0xff2c36})}return m};
 block(-32,-40,33,22,-4.6,31,3);block(33,-41,33,24,-4.3,37,3);
 block(-24,-96,33,40,-6.2,43,4);block(-62,-88,34,44,-2.0,44,1);block(26,-104,34,44,-6.0,47,4);block(66,-90,36,48,-1.6,48,1);
 block(-46,-190,80,40,-7.4,53,3);block(52,-196,86,46,-6.6,59,3);block(6,-250,130,40,-8.2,61,5,{points:40});block(-140,-250,120,60,-3,67,2);block(150,-262,130,70,-2,71,2);
 for(const [x,y,z,h,w,s,l]of[[-46,-16,-84,41,8,1,.12],[-60,-8,-74,47,9,2,-.1],[-37,-12,-118,28,5,3,.1],[44,-12,-92,33,6.5,4,.1],[66,-16,-78,66,12,5,.05],[80,-10,-110,52,10,6,.1],[-86,-14,-120,58,12,7,.1],[-22,-14,-150,20,4,8,.1],[25,-14,-160,24,4.4,9,.1],[-68,-12,-190,38,8,10,.1],[72,-12,-210,46,9,11,.1],[-26,-10,-236,17,4,12,.1],[33,-10,-240,20,4,13,.1],[-8,-10,-262,13,3,14,.1],[104,-16,-190,70,13,15,.1],[-116,-16,-200,72,14,16,.1]])fang(pillars,x,y,z,h,w,900+s*13,{lean:l,col:0x5c5563,sides:8});
 for(let i=0;i<26;i++){const s=i%2?1:-1,d=280+r()*520;fang(pillars,s*(30+r()*(130+d*.4)),-14,-d,(16+r()*46)*(1+d*.0012),(5+6*r())*(1+d*.001),300+i,{lean:.13,col:0x4d4553})}
 for(let i=0;i<16;i++){const s=i%2?1:-1;fang(pillars,s*(9+i*1.5+r()*2),-.6,rim(s*(9+i*1.5))-r()*1.2,.5+r()*1.6,.5+r()*.8,70+i,{lean:.3,col:0x5c5662,sides:6})}
 world.add(cliffs.mesh(bare),pillars.mesh(bare));
 const lavafall=neon(falls,{width:1.0,core:.34,power:.8});lavafall.renderOrder=6;lavafall.material.fog=false;world.add(lavafall);
 world.add(terrain({x0:-700,x1:700,z0:-300,z1:-1500,nx:90,nz:60,uv:.02,material:lit,
  shape:(x,z)=>-20+ridge(x*.008+4,z*.008,5)**1.5*(30+Math.abs(x)*.16)*ease(20,160,Math.abs(x-Math.sin(z*.01)*40)),
  paint:(x,y,z,s,c)=>{c.set(0x55495a).multiplyScalar(.4+.6*s);return 1.5*ease(10,-22,y)}}));
 const lava=magma({w:900,l:560,col:[.86,.12,.16],hot:[1,.62,.46],skin:[.26,.025,.06],scale:.03});lava.position.set(0,-46,-260);world.add(lava);
 const hazes=[[0,-46,-58,190,40,0xe02c3a,.62,5],[0,-44,-150,300,46,0xe0303f,.7,8],[0,-30,-300,700,46,0xa8233c,.5,4],[-52,-34,-56,90,34,0xb02c40,.36,2],[56,-34,-60,90,34,0xb02c40,.32,6]].map(([x,y,z,w,h,c,p,s])=>{const o=mist({w,h,color:c,power:p,seed:s,scale:[2.4,.7]});o.position.set(x,y+h*.5,z);world.add(o);return o});
 const glowBed=halo(0xc81e38,230,.42,{x:1.3,y:.5});glowBed.position.set(0,-34,-205);world.add(glowBed);
 const ash=motes(150,{size:[80,40,100],color:0xff4a2c,color2:0xffa868,px:1.5,speed:.34,seed:21,power:.9});ash.position.set(0,12,-46);world.add(ash);

 const boom=burst([...arms.map(a=>a.hub),...M.map(m=>m.o)],17),flare=halo(0xff7a4a,4.6,1);flare.position.z=.5;boss.add(flare);
 const base=metal.emissive.clone();
 return {boss,world,env:rt,fog:{color:0x321a26,density:.0028},
  light:{hemi:[0xaebce0,0x42202a,.95],key:[0xb8c6ee,2.1,-4,9,-3],fill:[0xe6ecff,2.5,3.5,6,8],kick:[0xff3a3a,.9,-1,-6,3]},depth:58,tilt:.105,fit:.90,bloom:1.05,strikes:true,
  frame(s){
   const {t,arrive:k,phase,flash,thump,heat,rage}=s,m=s.motion;
   heavens.tick(t);lava.tick(t,1+.12*thump);hazes.forEach(h=>h.tick(t));ash.tick(t);sparks.tick(t);
   if(s.dead!=null){
    const d=s.dead;boom(d);body.rotation.z+=0;const v=Math.max(0,1-d*1.2);
    flare.power(Math.max(0,1.25*Math.exp(-d*3.4)));
    for(const [n,a]of glow)n.power(a*v);arms.forEach(a=>a.b.edge.power(v));eyeMat.color.setScalar(v*.9+.02);stare.forEach(h=>h.power(v*.4));lamps.forEach(h=>h.power(v));
    body.position.y=-d*d*.34;body.rotation.x=-.23-d*.5;metal.emissive.setRGB(1,.30,.14);metal.emissiveIntensity=.34*Math.exp(-d*1.6);mask.emissive.setRGB(1,.16,.06);mask.emissiveIntensity=.30*Math.exp(-d*1.2);return;
   }
   flare.power(0);body.position.y=-.06+(1-out(.02,.5,k))*2.3+(m?.028*Math.sin(t*1.25):0);
   const lock=1-back(.36,.74,k),lean=m?.06*Math.sin(t*.52):0,R=razors(s),look=s.look?.[0]||0;
   // it squares up to you as the blades leave, throws its weight behind each fall
   body.rotation.set(-.23+(m?.045*Math.sin(t*.71):0)+heat*.10-flash*.05-R.hang*.10+R.hit*.34,mix(.54+lean+(1-out(.05,.62,k))*2.6,look*.20,R.hang*.82),-.055+(m?.03*Math.sin(t*.43):0)-look*.05*R.hang);
   body.position.y+=R.hang*.05-R.hit*.13;body.position.z=R.hit*.34-R.hang*.08;
   body.scale.setScalar(1+thump*.012+heat*.02);
   arms.forEach(({hub,b,a},i)=>{
    const reach=back(.30+i*.11,.58+i*.11,k),snap=m?.018*thump+.012*Math.sin(t*2.1+i*2.1):0;
    const broken=phase>i;                       // one blade splits at each phase, never the mask
    b.position.y=.115-(1-reach)*.62+snap+heat*.055;b.scale.set(.25+.75*reach,.15+.85*reach,.25+.75*reach);
    b.rotation.set(0,(m?.12*Math.sin(t*.9+i*2):0)+(1-reach)*4+heat*.4,broken?.05*Math.sin(t*9+i)*.4+.035:0);
    b.edge.power((.72+.28*Math.sin(t*2.4+i*2.1)+heat*.9+thump*.25)*reach*(broken?.55+.45*(Math.sin(t*17+i*5)>.1):1));
    b.ruby.emissiveIntensity=.45+heat*1.4+flash*.8+(broken?.45:0);
    const f=R.blades[i];if(f&&f.out>0){release(boss,b,f.at,f.dir,f.out,1.05);b.edge.power((.9+f.fall*1.2)*Math.max(.2,f.threat));b.ruby.emissiveIntensity=.5+f.fall*1.8}
    lamps[i].power((.75+.25*thump+heat*.5)*ease(.3+i*.1,.5+i*.1,k));
   });
   const wake=ease(.72,.9,k),anger=1+heat*.45+rage*.12;
   eyeMat.color.setRGB(Math.min(1.1,wake*anger),Math.min(1.1,wake*(anger-.12*rage)),wake*(.9+flash*3));
   stare.forEach(h=>h.power(wake*(.7+heat*1.5+flash+.12*thump)));
   for(const [n,a,b]of glow)n.power((a+b*(heat+flash*.8)+thump*.12)*ease(.42,.7,k)*(phase>2?.8+.2*Math.sin(t*23):1));
   metal.emissive.setRGB(1,.5,.38);metal.emissiveIntensity=flash*0.132;mask.emissive.setRGB(1,.16,.08);mask.emissiveIntensity=flash*0.180+heat*.07+rage*.04;
   moons.rotation.z=m?.035*Math.sin(t*.21):0;
   M.forEach(({o,x,y,rot},i)=>{const q=out(.0+i*.08,.6+i*.08,k);o.position.set(x*(2.2-1.2*q),y+(1-q)*.9*(i?0:1)+(m?.018*Math.sin(t*.6+i*2):0),-.95);o.rotation.z=rot+(1-q)*(i===2?1.6:-1.6)});
  },
  dispose(){rt.dispose()}};
 // The three blades are the attack. They leave their joints, stand over the
 // row, one is called home, and the others fall on the strike.
 function razors(s){
  const a=s.act,none={blades:[],hang:0,hit:0};if(!a||s.dead!=null)return none;
  const L=a.strikes,next=L.find(e=>!e.done),last=[...L].reverse().find(e=>e.done),end=L[L.length-1];
  const go=ease(0,.62,a.call)*(end&&end.to<0?1-ease(.10,.55,-end.to):1);if(go<=0)return none;
  let hit=0;const blades=[1,0,2].map((arm,lane)=>{
   let fall=0,lift=0,threat=.55;const struck=last&&last.aim&&last.aim.includes(lane)?-last.to:9;
   if(next&&next.aim){const span=Math.max(.05,next.to+next.age),kr=clamp(next.age/span);if(next.aim.includes(lane)){fall=kr**3;threat=1}else{lift=ease(0,.35,next.age);threat=.4*(1-lift)}}
   else if(next&&next.pre&&a.phase>=1&&lane===(a.side?0:2))lift=.04*Math.sin(s.t*26);          // the decoy twitch
   if(struck<.34){const q=1-ease(.08,.34,struck);if(q>fall){fall=q;threat=1}hit=Math.max(hit,1-ease(0,.34,struck))}
   hit=Math.max(hit,fall**4);
   const at=s.reach(lane,1.55),up=s.reach(lane,1.15);up.y+=1.36;/* never across its own face */if(Math.abs(up.x)<.6)up.y=Math.min(up.y,-.56);const y=mix(up.y+lift*.55,at.y+.62,fall),p=up.lerp(at,fall);p.y=y;p.x*=mix(.97,1,fall);
   const out=go*(1-ease(.35,1,lift)*.96),bob=s.motion?.03*Math.sin(s.t*2.4+lane*2)*(1-fall):0;p.y+=bob;
   // a live wire back to the joint it left
   if(out>.05){const j=arms[arm].hub.getWorldPosition(new T.Vector3()),w=boss.localToWorld(p.clone());s.fury.beam(j,w,{w0:a.size*.10,w1:a.size*.12,power:out*(.30+.5*fall)*Math.min(1,threat),color:0xff3148,core:.36})}
   return {arm,at:p,dir:new T.Vector3((lane-1)*.06*(1-fall),-1,.10+.18*fall).normalize(),out,fall,threat};
  });
  s.from(body,new T.Vector3(0,-.03,.2));land(s,{color:0xff4a3a,size:a.size*2.5});const by=[];blades.forEach(b=>{by[b.arm]=b});return {blades:by,hang:go,hit};
 }
}

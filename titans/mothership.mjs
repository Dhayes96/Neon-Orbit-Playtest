// THE MOTHERSHIP. Two kilometres of scarred plate over three open hangars.
// Its fighters launch from the real bays and return to them.
import {T,V,PI,TAU,clamp,mix,ease,out,back,rng,hex,Forge,sector,alloy,brushed,plating,studio,neon,halo,motes,mist,noiseField,once,pin,rest} from './kit.mjs';
import {swing,gather,land} from './fury.mjs';
import {planet,sky,mirrorFloor,mirrored,fbm,value} from './land.mjs';
import {stone} from './kit.mjs';

const G0=0x686b65,G1=0x50544e,G2=0x7c7f78,G3=0x353931,DK=0x1e211e,ACID=0xb4ff2a,RED=0xff2a1c;
const M=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),V(1,1,1));
export async function create({renderer,low}){
 const rt=studio(renderer,{sky:0x24362e,ground:0x0e1a10,power:.9,blur:.03,panels:[[0xe0ffe8,6,[.8,.9,-.15],3,3],[0xd8e8dc,3.0,[-.4,1,.5],5,2],[0x9cff3a,.8,[0,-1,.3],8,3],[0x6fd08a,1.6,[1,-.1,.2],2,6],[0xffffff,.9,[0,.3,1],8,.8]]});
 const env=rt.texture,boss=new T.Group(),body=new T.Group(),ship=new T.Group();boss.add(body);body.add(ship);
 const pl=plating(23,{cells:3}),pl2=plating(8,{cells:3});
 const armour=alloy({plate:pl,envMap:env,envMapIntensity:.85,roughness:1,metalness:.55,fog:false},{rim:0x9dffb0,rimPower:.16,rimWidth:3,rimDir:[.6,.5,-.2]});
 const guts=alloy({plate:pl2,envMap:env,envMapIntensity:.45,roughness:1,metalness:.6,fog:false});
 await rest();
 // ---- hull. Built in slabs along x; every slab is a separate piece of armour.
 const r=rng(2207),f=new Forge(3.4),g=new Forge(4.2),glow=[],reds=[];
 const L=2.35,taper=x=>1-.34*ease(.7,L,x)-.10*ease(-1.2,-L,x),deck=x=>.30*taper(x),lipY=x=>-.015+.01*Math.sin(x*3);
 await rest();
 // core beam and belly
 g.box(0,.04,-.16,L*2,.26,.60,{bevel:.05,side:DK,cap:0x2a2e29});g.box(0,-.24,-.56,L*1.9,.50,.30,{bevel:.05,side:DK,cap:0x252923});
 for(const [a,b,y0,y1,z]of[[-L,-1.13,-.36,.0,.20],[-.60,-.12,-.44,.0,.22],[.54,.75,-.46,.0,.22],[1.12,L,-.34,.0,.13]])g.box((a+b)/2,(y0+y1)/2,z-.36,b-a,y1-y0,.72,{bevel:.03,side:DK,cap:0x30352e,lip:0x5c6456});
 for(const [a,b,y]of[[-1.12,-.60,-.385],[-.14,.56,-.475],[.74,1.12,-.395]])g.box((a+b)/2,y-.045,-.08,b-a,.10,.68,{bevel:.025,side:DK,cap:0x343a30,lip:0x6a745e});
 await rest();
 // sloped roof: overlapping plates over a machinery trench
 const slope=.86;let x=-L;while(x<L){
  const w=.13+.20*r(),cx=x+w/2,k=taper(cx),big=cx>.10&&cx<.86,m=M(cx,.155*k,.13*k,-slope,0,0);
  f.set(m);g.set(m);const len=.62*k;
  g.box(0,0,-.055,w*1.02,len*1.05,.05,{bevel:.006,side:DK,cap:0x2b2f2a});
  for(let i=0;i<7;i++)g.box((r()-.5)*w*.85,(r()-.5)*len*.8,-.018,.02+.05*r(),.02+.07*r(),.03+.02*r(),{bevel:.004,side:G3,cap:[G1,G3,G0][i%3]});
  if(!big){const n=1+(r()*2.6|0);let y=-len*.5;for(let i=0;i<n;i++){const h=len/n*(.62+.30*r()),c=[G0,G1,G2][(r()*3)|0];f.box((r()-.5)*.01,y+h/2+.008,.008+.018*r(),w*(.90+.09*r()),h,.045,{bevel:.0045,side:G3,cap:c,lip:hex(c).multiplyScalar(1.6)});for(let j=0;j<3;j++){const pw=w*(.18+.3*r()),ph=h*(.12+.25*r());f.box((r()-.5)*(w-pw)*.8,y+h*(.2+.6*r()),.036+.018*r(),pw,ph,.014,{bevel:.003,side:G3,cap:[G1,G2,G0][j],lip:0x9ca094})}y+=len/n}
   if(r()<.55)for(let i=0;i<3;i++)glow.push({points:[V((r()-.5)*w*.7,(r()-.5)*len*.7,.012),V(0,0,0)].map((v,j,a)=>j?a[0].clone().add(V(.018+.02*r(),0,0)):v).map(v=>v.applyMatrix4(m)),width:.7})}
  x+=w+.012;
 }
 f.set(new T.Matrix4());g.set(new T.Matrix4());
 await rest();
 // the great shield over the centre bay: five long plates that jut past the lip
 for(let i=0;i<5;i++){const cx=.16+i*.148,m=M(cx,.085-.006*i,.235,-slope+.05,0,.02),c=[G2,0x868980,G0,G2,G1][i];f.set(m);f.box(0,-.05+.02*(i%2),.05+.006*(i%2),.1475,.52,.085,{bevel:.004,side:G3,cap:c,lip:hex(c).multiplyScalar(1.5)});f.box(0,-.29,.02,.1475,.10,.12,{bevel:.006,side:G3,cap:hex(c).multiplyScalar(.8),lip:hex(c).multiplyScalar(1.3)});for(let j=0;j<5;j++){const pw=.03+.05*r(),ph=.03+.09*r();f.box((r()-.5)*(.13-pw),-.24+.42*r(),.098,pw,ph,.012,{bevel:.003,side:G3,cap:[G0,G2,G1][j%3],lip:0xa8aca0})}}
 f.set(new T.Matrix4());
 await rest();
 // front lip and under-chamfer
 x=-L;while(x<L){const w=.11+.16*r(),cx=x+w/2,k=taper(cx);if(!(cx>.05&&cx<.88)){const c=[G0,G1,G2][(r()*3)|0];f.set(M(cx,-.045*k,.345*k,.28+.2*r(),0,0));f.box(0,0,0,w*.96,.13+.05*r(),.10,{bevel:.005,side:G3,cap:c,lip:hex(c).multiplyScalar(1.5)});f.set(M(cx,-.145*k,.285*k,.72,0,0));f.box(0,0,0,w*.94,.15,.07,{bevel:.010,side:DK,cap:hex(c).multiplyScalar(.55),lip:hex(c).multiplyScalar(.9)})}x+=w+.008}
 f.set(new T.Matrix4());
 await rest();
 // ---- three hangars: thick octagonal collars round a lit volume
 const bays=[];const bay=(cx,cy,w,h,z,d)=>{
  const oct=(a,b,k)=>[[-a+k,-b],[a-k,-b],[a,-b+k],[a,b-k],[a-k,b],[-a+k,b],[-a,b-k],[-a,-b+k]],q=Math.min(w,h)*.30;
  f.set(M(cx,cy,0));f.frame(oct(w+.075,h+.070,q*1.25),oct(w,h,q),z-.10,z,{bevel:.016,cap:G1,lip:0x9aa290,side:G3,wall:0x3a4a22});f.frame(oct(w+.030,h+.026,q*1.1),oct(w-.012,h-.012,q*.96),z-.03,z+.022,{bevel:.007,cap:0x3a3f36,lip:0xb6c49a,side:DK,wall:0x5a7a20});f.set(new T.Matrix4());
  const room=new Forge(2.2),I=oct(w,h,q),n=8,cz=z-.09,zb=z-d;
  for(let i=0;i<n;i++){const a=I[i],b=I[(i+1)%n],c=[0x3c4a22,0x4c5e2a,0x465628,0x3c4a22,0x55692e,0x3c4a22,0x465628,0x4c5e2a][i],S=4;for(let j=0;j<S;j++){const z0=mix(cz,zb,j/S),z1=mix(cz,zb,(j+1)/S),k=1.0-.13*j;room.face([V(cx+b[0],cy+b[1],z0),V(cx+a[0],cy+a[1],z0),V(cx+a[0],cy+a[1],z1),V(cx+b[0],cy+b[1],z1)],hex(c).multiplyScalar(k*2.0))}}
  room.face(I.map(p=>V(cx+p[0],cy+p[1],zb)),hex(0x5c7a28).multiplyScalar(1.0));
  for(let i=0;i<10;i++){const s=i%2?1:-1,px=cx+s*(w*.62+w*.3*r()),hh=h*(.4+1.1*r());room.box(px,cy-h+hh/2,zb+.05+.28*r()*d,.03+.05*r(),hh,.04,{bevel:.004,side:0x2a3418,cap:0x4a5c24,lip:0x9ab850})}
  for(let i=0;i<5;i++){const px=cx+(i-2)*w*.34;room.box(px,cy-h+.022,z-.16-.07*(i%2),.075,.020,.08,{bevel:.006,side:0x2a2f22,cap:0x6e7a52,lip:0xb8c890});room.box(px,cy-h+.040,z-.17-.07*(i%2),.028,.018,.05,{bevel:.006,side:0x2a2f22,cap:0x5a6644})}
  room.box(cx,cy-h-.006,z-.05,w*1.7,.026,.14,{bevel:.006,side:0x2c3322,cap:0x4a5434,lip:0xa8bc70});
  const roomMat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false});const rm=room.mesh(roomMat);ship.add(rm);
  const strip=[];for(let j=0;j<4;j++)for(let i=0;i<4;i++)strip.push({points:[V(cx+(i-1.62)*w*.42,cy+h-.012,cz-.02-j*d*.2),V(cx+(i-1.62)*w*.42+w*.24,cy+h-.012,cz-.02-j*d*.2)],color:0xe8ff7a,width:1.1-.12*j});for(const s of[-1,1])for(let j=0;j<4;j++)strip.push({points:[V(cx+s*(w-.012),cy-h*.45,cz-.03-j*d*.2),V(cx+s*(w-.012),cy+h*.42,cz-.03-j*d*.2)],color:0xb8f040,width:.6});
  const st=neon(strip,{width:.030,core:.42,power:1});ship.add(st);
  const air=halo(0x9ad82a,Math.max(w,h)*3.4,.62,{x:1.2,y:.86});air.position.set(cx,cy,z+.05);ship.add(air);
  const spill=mist({w:w*1.05,h:.52,color:0x9ad030,power:.5,seed:cx*3+4,scale:[1.2,.2],speed:.02,fade:.02});spill.geometry.rotateX(PI);spill.position.set(cx,cy-h-.24,z-.02);ship.add(spill);
  bays.push({roomMat,st,air,spill,cx,cy,w,h,z});
 };
 bay(.21,-.305,.292,.170,.31,.62);bay(-.86,-.265,.215,.118,.30,.5);bay(.93,-.305,.142,.092,.245,.42);
 await rest();
 // buttresses between the bays
 for(const [bx,w,h,ry,z,y]of[[-.20,.13,.46,.28,.32,-.27],[-.36,.10,.36,.1,.30,-.25],[.635,.13,.44,-.30,.32,-.27],[-.55,.12,.30,.24,.31,-.24],[-1.18,.14,.30,-.2,.30,-.22],[-1.36,.12,.26,.1,.29,-.20],[1.16,.12,.24,-.25,.23,-.25],[-1.62,.16,.28,.1,.28,-.20],[-1.9,.16,.26,.0,.27,-.19],[1.38,.14,.20,.1,.2,-.2],[1.62,.14,.18,-.1,.18,-.17]]){f.set(M(bx,y,z,.05,ry,ry*.22));f.box(0,0,0,w,h,.12,{bevel:.020,side:G3,cap:G0,lip:0x98a08e});f.box(0,h*.14,.052,w*.62,h*.5,.05,{bevel:.012,side:G3,cap:G2,lip:0xa8b09e});f.box(0,-h*.40,.02,w*1.2,h*.18,.13,{bevel:.016,side:DK,cap:G1,lip:0x7a8272})}
 f.set(new T.Matrix4());
 for(let i=0;i<230;i++){const px=-L+r()*L*2,k=taper(px),py=-.13-.30*r()*k;if(bays.some(b=>Math.abs(px-b.cx)<b.w+.09&&Math.abs(py-b.cy)<b.h+.09))continue;g.box(px,py,.20*k+.05*r(),.03+.10*r(),.02+.06*r(),.05,{bevel:.005,side:DK,cap:[G3,G1,0x3c4038][i%3]});if(r()<.30)glow.push({points:[V(px,py,.27*k),V(px+.014+.03*r(),py,.27*k)],width:.55})}
 await rest();
 // pipes along the undercut
 for(let i=0;i<9;i++){const y=-.10-.02*(i%3),x0=-L+i*.5;g.rod(V(x0,y,.275*taper(x0)),V(x0+.42,y-.006,.275*taper(x0+.42)),.010,6,{col:G3})}
 await rest();
 // ---- the bridge: a red visor under stepped armour
 const br=(x0,x1,y0,y1,z,c=G0,d=.26)=>f.box((x0+x1)/2,(y0+y1)/2,z,x1-x0,y1-y0,d,{bevel:.018,side:G3,cap:c,lip:hex(c).multiplyScalar(1.6)});
 br(-.42,.92,.235,.315,-.02,G1,.40);br(-.36,.86,.375,.425,-.06,G2,.36);br(.08,.58,.41,.475,-.08,G0,.30);br(.16,.50,.465,.525,-.10,G1,.24);br(.235,.42,.515,.575,-.11,G2,.18);br(.29,.345,.565,.640,-.11,G0,.12);br(.37,.40,.555,.615,-.11,G1,.08);br(.18,.21,.515,.565,-.10,G1,.08);br(-.20,.02,.415,.450,-.09,G1,.22);br(.62,.80,.415,.448,-.09,G1,.22);
 for(const [px,w,rz]of[[-.10,.09,.0],[.115,.075,.45],[.56,.075,-.45],[.78,.09,0],[-.36,.08,0]]){f.set(M(px,.345,.13,-.5,0,rz));f.box(0,0,0,w,.17,.07,{bevel:.014,side:G3,cap:G0,lip:0x9aa290})}f.set(new T.Matrix4());
 g.box(.25,.345,-.02,1.18,.075,.30,{bevel:.008,side:0x140504,cap:0x2a0806});
 for(const [a,b,y,w]of[[-.33,.03,.350,1],[.14,.53,.352,2.0],[.61,.84,.340,1],[.17,.50,.332,.8],[.17,.50,.372,.8]])reds.push({points:[V(a,y,.150),V(b,y-.006,.150)],width:w});
 for(let i=0;i<5;i++)g.rod(V(.0+i*.13,.42,-.12),V(.0+i*.13,.52+.12*r(),-.12),.004,4,{col:G1});
 ship.add(f.mesh(armour),g.mesh(guts));
 const windows=neon(glow,{width:.018,core:.5,power:.85,color:ACID}),visor=neon(reds,{width:.020,core:.36,power:1,color:RED});ship.add(windows,visor);
 const dread=halo(0xff2a18,.8,.42,{x:1.5,y:.42});dread.position.set(.335,.35,.24);ship.add(dread);
 const maw=halo(0xc8ff50,.9,0);maw.position.set(.21,-.32,.42);ship.add(maw);const lance=neon([[V(.21,-.36,.36),V(.0,-2.6,.9)]],{width:.20,core:.32,power:0,color:0xb8ff40,additive:true});ship.add(lance);
 const guns=[-.66,-.36,.60,1.12].map(gx=>{const h=halo(0xd8ff70,.44,0);h.position.set(gx,-.10,.46);ship.add(h);return h});
 const fires=Array.from({length:7},(_,i)=>{const h=halo([0xff7a20,0xffb040][i%2],.36+.2*r(),0);h.position.set(-1.1+i*.36+.1*r(),.02-.2*r(),.42);ship.add(h);return h});
 await rest();
 // ---- fighters
 const dart=new Forge(3);{const A=[V(0,0,.62),V(-.20,.055,.10),V(.20,.055,.10),V(-.62,-.02,-.42),V(.62,-.02,-.42),V(0,.13,-.12),V(0,.06,-.50),V(0,-.07,-.10)];const c=[0x8c9486,0xa8b0a0,0x5a6156,0x3a3f38];dart.tri(A[0],A[5],A[1],hex(c[1]));dart.tri(A[0],A[2],A[5],hex(c[0]));dart.tri(A[1],A[5],A[3],hex(c[0]));dart.tri(A[2],A[4],A[5],hex(c[2]));dart.tri(A[3],A[5],A[6],hex(c[2]));dart.tri(A[5],A[4],A[6],hex(c[2]));dart.tri(A[0],A[1],A[7],hex(c[3]));dart.tri(A[0],A[7],A[2],hex(c[3]));dart.tri(A[1],A[3],A[7],hex(c[3]));dart.tri(A[2],A[7],A[4],hex(c[3]));dart.tri(A[3],A[6],A[7],hex(c[3]));dart.tri(A[6],A[4],A[7],hex(c[3]))}
 const wing=[];for(let i=0;i<11;i++){const h=new T.Group(),m=new T.Mesh(dart.geometry(),armour),tr=neon([{points:[V(-.16,.0,-.46),V(-.16,0,-1.9)],color:0xa8ff30},{points:[V(.16,.0,-.46),V(.16,0,-1.9)],color:0xa8ff30}],{width:.13,core:.24,power:.85,additive:true});m.renderOrder=1;h.add(m,tr);const e=halo(0xb8ff40,.7,.8);e.position.z=-.52;h.add(e);boss.add(h);wing.push({h,tr,e,b:i%3,p:i/11,s:.125+.05*r(),side:i%2?1:-1,y:r(),far:i>7})}

 await rest();
 // ---- setting: the flight deck of a ring dock under a green world
 await rest();
 const world=new T.Group(),set=new T.Group();world.add(set);
 const dome=sky({top:0x040807,mid:0x081310,low:0x16302a,glow:0x2c5a48,glowY:-.02,glowW:.18,cloud:0x18302a,cloudPower:.55,cloudY:.10,band:.16,stars:.8});world.add(dome);
 const globe=planet({r:760,day:0x5f9a5c,shade:0x0a1a12,cloud:0xb8e0a0,air:0x8cffa8,airPower:1.25,sun:[.80,.50,.22],ambient:.10,scale:1.3,seed:.2});globe.rotation.z=.5;world.add(globe);
 const steel=alloy({plate:pl,envMap:env,envMapIntensity:.5,roughness:1,metalness:.6}),d=new Forge(.16),q=rng(77),lit=[];
 await rest();
 // kerb machinery
 const kerbs=[-1,1].map(s=>{const k=new Forge(.4),l=[],h=new T.Group();for(let i=0;i<20;i++){const z=9-i*6.4;k.box(s*.9,.42,z,1.5,.85,5.9,{bevel:.10,side:0x262a26,cap:0x3e443c,lip:0x7a8274});k.box(s*1.9,.62,z,1.2,1.24,5.9,{bevel:.12,side:0x22261f,cap:0x343a32,lip:0x656d5e});if(i%3===0){k.box(s*1.35,1.05,z,2.3,2.1,2.4,{bevel:.26,side:0x2e332c,cap:0x565d52,lip:0x949c8c});k.box(s*1.1,1.1,z+1.24,1.5,1.3,.2,{bevel:.06,side:0x22261f,cap:0x444a40})}else l.push({points:[V(s*.12,.50,z-1.9),V(s*.12,.50,z+1.9)]});k.rod(V(s*.55,.98,z-2.9),V(s*.55,.98,z+2.9),.09,8,{col:0x4a5046})}
  h.add(k.mesh(steel),neon(l,{width:.26,core:.42,power:.95,color:0xd0ff50}));world.add(h);return {h,s}});
 await rest();
 // ring bridge sweeping behind the deck
 const R=108,cz=-24;for(let i=0;i<44;i++){const a=mix(-1.24,1.24,i/44),b=mix(-1.24,1.24,(i+1)/44),m=(a+b)/2,px=Math.sin(m)*R,pz=cz-Math.cos(m)*R,w=R*(b-a)*1.02;d.set(M(px,9.6,pz,0,-m,0));d.box(0,0,0,w,2.2,4.4,{bevel:.18,side:0x23271f,cap:0x343a33,lip:0x5e665a});d.box(0,1.7,1.6,w,.9,1.0,{bevel:.12,side:0x23271f,cap:0x3c423a,lip:0x6e7668});d.box(0,-1.8,.6,w*.92,1.2,2.6,{bevel:.12,side:0x1c201a,cap:0x2a2f28});if(i%4===1){d.box(0,-8.6,0,5.4,14.2,4.6,{bevel:.4,side:0x20241e,cap:0x323830,lip:0x586052});d.box(0,-2.6,1.4,7.4,2.6,5,{bevel:.3,side:0x262b24,cap:0x3c423a,lip:0x687062});for(let j=0;j<5;j++)lit.push({points:[V(-1.8+q()*3,-6-j*1.7,2.5),V(-1.3+q()*3,-6-j*1.7,2.5)].map(v=>v.applyMatrix4(d.m)),width:.9})}for(let j=0;j<4;j++)if(q()<.75){const lx=(q()-.5)*w*.8;lit.push({points:[V(lx,.3-.6*(j%2),2.32),V(lx+.5+q(),.3-.6*(j%2),2.32)].map(v=>v.applyMatrix4(d.m)),width:.8})}if(i%5===2)d.rod(V(0,2,0),V(0,6+5*q(),0),.12,5,{col:0x4a5046})}
 d.set(new T.Matrix4());
 await rest();
 // the gantry hoops to port
 for(const [hx,hy,hz,rad,ry,w]of[[-66,40,-84,50,.62,4.6],[-62,46,-110,44,.5,3.8],[-46,50,-140,32,.35,2.8]])for(let i=0;i<34;i++){const a=i/34*TAU,b=(i+1)/34*TAU,m=M(hx,hy,hz,0,ry,0);d.set(m);sector(d,rad-w*.5,rad+w*.5,a,b-.012,-w*.45,w*.45,2,{bevel:.2,cap:0x2e342d,side:0x1c201b,lip:0x586052});if(i%2){const t=(a+b)/2;for(const k of[-.22,.22])lit.push({points:[V(Math.cos(t)*(rad+k*w),Math.sin(t)*(rad+k*w),w*.48),V(Math.cos(t+.05)*(rad+k*w),Math.sin(t+.05)*(rad+k*w),w*.48)].map(v=>v.applyMatrix4(m)),width:1.3})}}
 d.set(M(-50,38,-92,0,.35,-.10));for(let i=0;i<9;i++){d.box(-22+i*6,0,0,5.8,3.2,3.6,{bevel:.24,side:0x23281f,cap:0x3a4037,lip:0x687062});d.box(-22+i*6,2.6,.4,5.4,1.2,2.4,{bevel:.16,side:0x1e221c,cap:0x30362e});if(i%2)lit.push({points:[V(-23+i*6,.4,1.9),V(-20.6+i*6,.4,1.9)].map(v=>v.applyMatrix4(d.m)),width:1})}
 d.set(new T.Matrix4());set.add(d.mesh(steel));const lamps=neon(lit,{width:.36,core:.44,power:.85,color:0xb8f23a});lamps.renderOrder=5;set.add(lamps);
 const twin=low?null:mirrored(set);if(twin)world.add(twin);
 const floor=mirrorFloor({deep:[.060,.066,.062],sheen:[.20,.24,.225],far:[.085,.15,.13],farRange:[-74,-128],clear:.40,map:stone(5).map,gold:[.7,1,.25],body:`
   vec2 u=p*vec2(.20,.115);float tile=max(seam(u.x+.5,.010),seam(u.y,.010));vec2 id=floor(u+vec2(.5,.5));float h=fract(sin(dot(id,vec2(12.9,78.2)))*43758.5);c*=(.78+.44*h)*(1.-.62*tile);
   c+=vec3(.55,.60,.56)*smoothstep(.50,.78,t.r)*f*.20;c*=1.-.35*smoothstep(.55,.72,t2.r);see*=.55+.9*smoothstep(.4,.65,t.r);
   float dash=step(.5,fract(p.y*.11));float l=line(abs(p.x)-3.1,.045)*dash*.45;c+=vec3(.34,.36,.33)*l*smoothstep(-90.,0.,p.y);
   c+=gold*haze(p.x-1.6,4.)*smoothstep(6.,-46.,p.y)*(.10+.12*charge);`});world.add(floor);
 const hazes=[[0,-1,-92,300,30,0x4f9a78,.34,4],[0,-1,-120,340,44,0x3f8a68,.36,7]].map(([x,y,z,w,h,c,p,s])=>{const o=mist({w,h,color:c,power:p,seed:s,scale:[2.4,.6],speed:.018});o.position.set(x,y+h*.5,z);world.add(o);return o});
 const dust=motes(120,{size:[60,44,80],color:0xa8ff60,color2:0xd8ffe0,px:1.1,speed:.12,seed:23,power:.75});dust.position.set(0,18,-36);world.add(dust);
 const nova=halo(0xe4ffa0,5.4,1);nova.position.z=.7;boss.add(nova);const blasts=Array.from({length:16},(_,i)=>{const h=halo([0xffc070,0xff7a28,0xfff0b0][i%3],.7+.5*r(),0);h.position.set(-1.7+3.3*r(),-.4+.7*r(),.4);ship.add(h);return h});
 const P=V(),Q=V(),q0=new T.Quaternion(),mm=new T.Matrix4(),up=V(0,1,0);
 const course=(w,u,o)=>{const b=bays[w.b];const a=u*u;o.set(b.cx+(w.side*(.3+1.9*w.y)-b.cx*.2)*a,b.cy-.05-.22*Math.sin(Math.min(1,u*1.5)*PI)-(w.y-.55)*.55*a+(w.far?.12:0)*u,b.z-.25+1.5*u*(w.far?.2:1)+.2);return o};
 return {boss,world,env:rt,fog:{color:0x1c3a30,density:.0062},light:{hemi:[0xc4d8cc,0x3a4634,1.0],key:[0xe8fff0,2.6,7,8,-2],fill:[0xdce6de,2.7,-4,4,9],kick:[0xb0ff50,.45,0,-7,4]},depth:92,tilt:.105,fit:.96,bloom:1,vignette:.32,low:-.55,
  strikes:true,
  frame(s){
   const {t,arrive:k,phase,flash,thump,heat,rage}=s,m=s.motion,L2=s.extra||{};
   dome.tick(t);globe.tick(t);pin(globe,s.cam,s.aspect<.8?.62:.62,s.aspect<.8?.17:.20,s.aspect<.8?3000:1743);dust.tick(t);hazes.forEach(o=>o.tick(t));floor.tick(t,thump*.5+heat);lamps.power(.76+.1*thump);
   const e=s.aspect<.8?5.2:s.aspect<1.2?9:14;kerbs.forEach(({h,s:q})=>h.position.x=q*e);
   const down=out(0,.86,k),dd=s.dead;
   ship.position.set(0,(1-down)*2.3+(m?.018*Math.sin(t*.5):0)+flash*.012-(dd!=null?dd*dd*.10:0),(1-down)*-1.2-(dd!=null?dd*.5:0));
   ship.rotation.set(.075+(m?.012*Math.sin(t*.37):0),-.20+(m?.03*Math.sin(t*.23):0),-.045+(m?.010*Math.sin(t*.31):0)+(1-down)*.12+(dd!=null?dd*.10:0));
   const live=dd!=null?Math.max(0,1-dd*.55)*(Math.sin(dd*47)>-.3?1:.25):1,on=ease(.50,.80,k)*live,hurt=phase>1?(Math.sin(t*17)*Math.sin(t*5.3)>-.35?1:.5):1;
   bays.forEach((b,i)=>{const q=on*(i===1&&phase>2?.35:1)*(i===0?1:hurt);b.roomMat.color.setScalar(.16+1.0*q*(1+heat*.5+thump*.06));b.st.power((.95+heat*.4)*q);b.air.power((.55+.12*thump+heat*.7*(i===0))*q);b.spill.tick(t);b.spill.material.uniforms.power.value=(.42+.1*thump)*q});
   windows.power(.8*on*hurt);visor.power((.82+.25*thump+heat*.5+rage*.2)*ease(.62,.84,k)*live);dread.power((.5+.22*thump+heat*.4+rage*.3)*ease(.62,.84,k)*live);
   const charge=L2.cannon??heat;maw.power(charge*1.5);lance.power(0);guns.forEach(h=>h.power(0));if(s.act&&dd==null)salvo(s,charge);
   fires.forEach((h,i)=>h.power(dd==null&&i<phase*2+1&&phase>0?.45+.35*Math.sin(t*(7+i)+i*2)*Math.sin(t*3.1+i):0));
   blasts.forEach((h,i)=>{const a=dd!=null?dd-i*.13:-1;h.power(a>0&&a<.7?(1-a/.7)*1.7:0)});nova.power(dd!=null?Math.max(0,1-Math.abs(dd-2.35)/.5)*1.0:0);
   wing.forEach((w,i)=>{const u=((m?t*.105:0)+w.p)%1,show=ease(.02,.10,u)*(1-ease(.93,1,u))*on*(dd!=null?0:1);w.h.visible=show>.02;if(!w.h.visible)return;course(w,u,P);course(w,Math.min(1.02,u+.02),Q);w.h.position.copy(P);Q.sub(P).normalize();mm.lookAt(Q,V(0,0,0),up);w.h.quaternion.setFromRotationMatrix(mm);w.h.rotateZ(-w.side*u*.55);w.h.scale.setScalar(w.s*(w.far?.6:1)*(.6+.4*u));w.tr.power(.8*show);w.e.power(.6*show)});
   armour.emissive.setRGB(.85,1,.7);armour.emissiveIntensity=flash*0.053;
  },
  dispose(){rt.dispose()}};
 // Three weapons, each from the part of the hull that carries it.
 function salvo(s,charge){
  const {act,fury,t}=s,z=act.size,W=swing(act,null,{draw:.9,snap:.10,rest:.5}),g=gather(act),kick=W.blow;
  if(act.kind==='broadside'){ // the gun deck: a tracer per spot, rolling along the row
   for(const e of act.strikes)if(e.aim)for(const l of e.aim){const gun=guns[(e.i+(act.side?2:0))%4],from=s.from(gun),to=act.at[l],fly=.26;gun.power(Math.max(gun.visible?0:0,e.to>0&&e.to<.6?(1-e.to/.6)*.6:0)+(e.to<=fly&&e.to>fly-.18?1.7*(1-(fly-e.to)/.18):0));
    if(e.to<=fly&&e.to>=0){const u=1-e.to/fly;fury.beam(from,to,{w0:z*.16,w1:z*.50,head:u,tail:Math.max(0,u-.38),power:1.2,color:0xa8ff3c,core:.42})}}
   ship.position.z-=kick*.05;ship.rotation.x+=kick*.03;land(s,{color:0xb4ff4a,size:z*2.5});return;
  }
  if(act.kind==='tractor'){
   const e=act.strikes[0],l=e?.aim?.[0]??act.side,from=s.from(ship,V(.08,-.34,.36)),to=act.at[l],on=ease(0,.5,act.call)*(e&&e.to<0?1-ease(0,.25,-e.to):1);
   const end=to.clone().addScaledVector(to.clone().sub(from).normalize(),z*.6);fury.beam(from,end,{w0:z*.35,w1:z*(1.45+.10*Math.sin(t*12)),power:on*(.26+.26*g),color:0x4cf02c,core:.0});fury.beam(from,end,{w0:z*.12,w1:z*.55,power:on*(.16+.22*g),color:0xa0ff70,core:.0});fury.glow(from,{size:z*3.2,power:on*.8,color:0x8cff50});
   if(e?.aim){const gun=guns[l?3:0],a=s.from(gun),fly=.24;if(e.to<=fly&&e.to>=0){const u=1-e.to/fly;fury.beam(a,to,{w0:z*.16,w1:z*.55,head:u,tail:Math.max(0,u-.4),power:1.2,color:0xffa040,core:.42})}gun.power(e.to>0&&e.to<.5?1-e.to/.5:0)}
   ship.rotation.z+=(l-1)*.05*on;s.from(ship,V(.08,-.34,.36));land(s,{color:0xb4ff4a,size:z*2.6});return;
  }
  // the main cannon: six beats of gathering, then the deck drops with the recoil
  const from=s.from(maw);for(const e of act.strikes)if(e.aim)for(const l of e.aim){const to=act.at[l],end=to.clone().addScaledVector(to.clone().sub(from).normalize(),z*1.2),a=-e.to;
   if(e.to>0)fury.beam(from,to,{w0:z*.05,w1:z*.09,power:.18+.6*ease(1.6,0,e.to),color:0xc8ff50,core:.5});else if(a<.46){const v=ease(.22,.46,a);fury.beam(from,end,{w0:z*.7,w1:z*1.55,tail:v*.97,power:1.1,color:0x8cf52c,core:.26});fury.beam(from,end,{w0:z*1.2,w1:z*2.3,tail:v*.97,power:.42,color:0x50d020,core:0})}}
  fury.glow(from,{size:z*(1.2+4.4*charge),power:.2+charge*1.0,color:0xc8ff60});const shiver=s.motion?charge**3*.008*Math.sin(t*61):0;ship.position.x=shiver;ship.position.y+=shiver+kick*.05;ship.position.z-=kick*.10;ship.rotation.x-=kick*.05;land(s,{color:0xb4ff4a,size:z*3.4,life:.44});
 }
}

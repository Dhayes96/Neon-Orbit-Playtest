// VORAXIS, the Star-Eater. One living armature drives every plate, rib and
// spine; the coils behind it are the same animal, half a kilometre long.
import {T,V,PI,TAU,clamp,mix,ease,out,back,rng,hex,Forge,alloy,brushed,plating,studio,neon,halo,motes,mist,noiseField,once,rest} from './kit.mjs';
import {swing,gather,now} from './fury.mjs';
import {magma,sky,basalt,fbm,value} from './land.mjs';

// One vertebra. x = flank, y = dorsal, z = toward the head, radius 1.
export function vertebra(kind){
 const f=new Forge(.55),g=new Forge(.5),r=rng(kind*77+5);
 const at=(th,rad,z)=>V(Math.sin(th)*rad,Math.cos(th)*rad,z);
 const N=12;for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU;f.face([at(a,.80,.42),at(b,.80,.42),at(b,.84,-.62),at(a,.84,-.62)],0x241b20)}
 const scale=(th,w,len,lift,col,rr=.88)=>{
  const h=w/2,z0=.40,P=(da,rad,z)=>at(th+da,rad,z);
  const fl=P(-h*.72,rr,z0),fr=P(h*.72,rr,z0),ml=P(-h,rr+lift*.35,z0-len*.42),mr=P(h,rr+lift*.35,z0-len*.42),tip=P(0,rr+lift*1.15,z0-len),rf=P(0,rr+.10,z0),rm=P(0,rr+.15+lift*.5,z0-len*.44);
  const c=hex(col),lo=c.clone().multiplyScalar(.62),hi=c.clone().multiplyScalar(1.22),edge=c.clone().multiplyScalar(1.7);
  f.tri(fl,rm,ml,lo);f.tri(fl,rf,rm,lo);f.tri(rf,mr,rm,hi);f.tri(rf,fr,mr,hi);f.tri(ml,rm,tip,lo.clone().multiplyScalar(.82));f.tri(rm,mr,tip,c);
  // rolled lip and underside
  const k=.955,sl=ml.clone().multiplyScalar(k),sr=mr.clone().multiplyScalar(k),st=tip.clone();st.x*=k;st.y*=k;
  f.face([ml,tip,st,sl],0x1a1115);f.face([tip,mr,sr,st],0x33161a);
  f.face([rf.clone().add(V(0,0,.02)),fr.clone().add(V(0,0,.02)),fr.clone().multiplyScalar(.95).add(V(0,0,.05)),fl.clone().multiplyScalar(.95).add(V(0,0,.05)),fl.clone().add(V(0,0,.02))],edge.multiplyScalar(.5));
 };
 const red=[0x8a1716,0x761414,0x981d18,0x681214],grey=[0x3a3339,0x463c42,0x2d272c];
 const pick=i=>((i*5+kind*3)%7)<4?red[(i+kind)%4]:grey[i%3];
 const off=kind?.20:0;
 for(const [i,th]of[-1.62,-1.06,-.50,.06,.62,1.18,1.70].entries())scale(th+off*.9-.06,.86,1.42+.34*r(),.24,pick(i));
 // belly: overlapping ribs with furnace light between them
 for(const s of[-1,1]){
  f.face([at(s*2.80,.92,.36),at(s*3.14,.97,.36),at(s*3.14,.94,-.5),at(s*2.80,.92,-.5)][s>0?'slice':'reverse'](),0x35191c);
  for(let j=0;j<3;j++){
   const a=1.92+j*.30,b=a+.17,rr=.93;const q=[at(s*a,rr,.36),at(s*b,rr,.36),at(s*(b+.05),rr+.02,-.42),at(s*(a+.05),rr+.02,-.42)];if(s<0)q.reverse();g.face(q,j===1?0xffb02a:0xff7c12);
  }
  for(let j=0;j<4;j++){const a=1.80+j*.30;const q=[at(s*(a-.03),.92,.42),at(s*(a+.09),1.0,.42),at(s*(a+.14),1.03,-.58),at(s*(a+.01),.92,-.58)];if(s<0)q.reverse();f.face(q,0x4a2424)}
 }
 return [f.geometry(),g.geometry()];
}
export function spine(){ // a swept dorsal blade, base at the origin
 const f=new Forge(.6),k=[[0,0,.26,.085],[.16,-.34,.24,.075],[.34,-.78,.17,.055],[.42,-1.26,.09,.032],[.36,-1.72,.004,.003]];
 const rings=k.map(([y,z,w,t])=>[V(0,y+w*.5,z+w*.1),V(-t,y,z),V(0,y-w*.6,z-.02),V(t,y,z)]);
 f.loft(rings,{col:(l,i)=>hex([0xc62a20,0x7d1417,0x2c1a1e,0xa01d1a][i<0?0:i%4]).multiplyScalar(.8+.1*l)});return f.geometry();
}
// Tapered horn along a bezier, triangular section.
export function horn(f,a,b,c,d,w,cols,n=9,flat=.6){
 const P=u=>{const v=1-u;return V().addScaledVector(a,v*v*v).addScaledVector(b,3*v*v*u).addScaledVector(c,3*v*u*u).addScaledVector(d,u*u*u)};
 const rings=[];for(let i=0;i<=n;i++){const u=i/n,p=P(u),t=P(Math.min(1,u+.02)).sub(P(Math.max(0,u-.02))).normalize(),s=V(0,0,1).cross(t).normalize(),q=t.clone().cross(s),ww=w*(1-u)**.8*(1+.12*Math.sin(u*26))+.002;
  rings.push([p.clone().addScaledVector(s,ww),p.clone().addScaledVector(q,ww*flat),p.clone().addScaledVector(s,-ww*.8),p.clone().addScaledVector(q,-ww*flat)].reverse())}
 f.loft(rings,{col:(l,i)=>hex(cols[i<0?0:i%cols.length]).multiplyScalar(1-.045*l)});
}
function skull(mat,hot){
 const head=new T.Group(),f=new Forge(1.6),R=[0xa81d1b,0x7f1518,0xc4281f,0x5c1417],G=[0x4b4147,0x332b31];
 const sec=(x,w,top,bot,mid=.35)=>[V(x,top,0),V(x,mix(bot,top,.72),w*.72),V(x,mix(bot,top,mid),w),V(x,bot,w*.62),V(x,bot-.005,0),V(x,bot,-w*.62),V(x,mix(bot,top,mid),-w),V(x,mix(bot,top,.72),-w*.72)];
 const up=[sec(-.30,.19,.17,-.20),sec(-.12,.25,.25,-.17),sec(.10,.265,.275,-.115),sec(.30,.235,.235,-.085),sec(.50,.165,.150,-.07),sec(.72,.130,.105,-.075),sec(.90,.105,.070,-.095),sec(1.02,.055,-.015,-.135),sec(1.07,.012,-.115,-.15)];
 f.loft(up,{col:(l,i)=>hex(i===0||i===7?R[2]:i===1||i===6?R[l%2?0:1]:i===2||i===5?(l<3?G[0]:R[1]):0x2a1a1e).multiplyScalar(.85+.3*((l*3+i)%4)/4)});
 for(const s of[-1,1]){
  // brow ridge, cheek blades, nostril plates
  horn(f,V(.56,.13,s*.10),V(.42,.25,s*.20),V(.18,.33,s*.27),V(-.12,.40,s*.33),.062,[0xd2331f,0x8d191a,0x3a1b1f,0xa01c1a],8,.8);
  horn(f,V(.36,.02,s*.20),V(.16,-.01,s*.31),V(-.14,.02,s*.37),V(-.62,.16,s*.40),.078,[0xb5221d,0x74151a,0x2c191d,0x8d191a],8,.5);
  horn(f,V(.26,-.06,s*.20),V(.06,-.10,s*.30),V(-.20,-.13,s*.33),V(-.50,-.10,s*.33),.052,[0x9c1c1b,0x5c1417,0x24151a,0x7f1518],8,.5);
  horn(f,V(.12,-.12,s*.17),V(-.05,-.20,s*.24),V(-.24,-.27,s*.26),V(-.46,-.28,s*.25),.045,[0x6f1a1c,0x4b1518,0x1e1317,0x5c1417],7,.5);
  // the crown: long S-curved horns
  horn(f,V(.06,.22,s*.13),V(-.30,.50,s*.26),V(-.62,.34,s*.34),V(-1.26,.86,s*.40),.112,[0x6d5a60,0x3f343b,0x241d22,0x54474e],13,.75);
  horn(f,V(.16,.24,s*.08),V(-.08,.62,s*.16),V(-.46,.58,s*.21),V(-.86,1.18,s*.23),.096,[0xc22a20,0x7d1417,0x2c1a1e,0x9c1a1a],12,.7);
  horn(f,V(-.04,.17,s*.20),V(-.40,.34,s*.35),V(-.84,.12,s*.43),V(-1.44,.46,s*.50),.092,[0xb0201c,0x6d1217,0x2a171c,0x8d1719],12,.7);
  horn(f,V(.24,.22,s*.10),V(.16,.40,s*.14),V(.02,.44,s*.15),V(-.12,.66,s*.15),.044,[0xc62a20,0x7d1417,0x2c1a1e,0x9c1a1a],8,.7);
  // nose spikes
  horn(f,V(.62,.12,s*.06),V(.66,.22,s*.07),V(.60,.30,s*.07),V(.50,.42,s*.07),.030,[0x8a7378,0x4a3c42,0x2a2024,0x5c4b52],7,.8);
  horn(f,V(.88,.06,s*.05),V(.93,.15,s*.055),V(.88,.23,s*.055),V(.80,.32,s*.05),.024,[0x9a8085,0x4a3c42,0x2a2024,0x5c4b52],7,.8);
  f.set(new T.Matrix4());
  const nose=[V(.94,-.005,s*.088),V(.88,.035,s*.108),V(.84,.0,s*.120)];f.face(s>0?nose:nose.reverse(),0x0c0607);
 }
 const upper=f.mesh(mat);head.add(upper);
 const jaw=new T.Group(),j=new Forge(1.6);jaw.position.set(-.02,-.13,0);
 const lo=[sec(-.10,.17,.03,-.15,.5),sec(.12,.175,.005,-.145,.5),sec(.36,.135,-.015,-.125,.5),sec(.60,.095,-.01,-.11,.5),sec(.78,.065,.015,-.085,.5),sec(.90,.02,.06,-.03,.5)];
 j.loft(lo,{col:(l,i)=>hex(i===0||i===7?0x571016:i===1||i===6?0x7a1719:i===2||i===5?0x46393f:0x2a2024).multiplyScalar(.8+.3*((l+i)%3)/3)});
 for(const s of[-1,1]){horn(j,V(.30,-.10,s*.09),V(.22,-.17,s*.11),V(.14,-.22,s*.12),V(.0,-.27,s*.12),.034,[0x7f1518,0x5c1417,0x241519,0x6d1217],6,.6);horn(j,V(.62,-.08,s*.05),V(.60,-.15,s*.06),V(.55,-.20,s*.06),V(.46,-.26,s*.06),.03,[0x7f1518,0x5c1417,0x241519,0x6d1217],6,.6)}
 horn(j,V(.80,-.06,0),V(.84,-.13,0),V(.82,-.20,0),V(.75,-.29,0),.032,[0x7f1518,0x5c1417,0x241519,0x6d1217],6,.6);
 // teeth
 const fang=(q,x,y,z,h,w,dir,lean=0)=>{const a=V(x,y,z);q.loft([Array.from({length:4},(_,i)=>V(x+Math.cos(i/4*TAU)*w,y,z+Math.sin(i/4*TAU)*w*.8*(dir>0?-1:1))),Array.from({length:4},()=>V(x+lean,y+h*dir,z*.97))],{capA:false,capB:false,col:(l,i)=>hex(0xd9b48c).multiplyScalar(.45+.35*(i%3))})};
 const tk=new Forge(2);
 for(const s of[-1,1]){for(const [x,h,w]of[[.96,.12,.024],[.86,.185,.030],[.75,.095,.022],[.66,.08,.02],[.57,.09,.02],[.48,.07,.018],[.40,.075,.018],[.32,.055,.016]])fang(tk,x,-.085-(x>.8?.03:0),s*mix(.135,.052,clamp((x-.4)/.6)),h,w,-1,-.02)}
 head.add(tk.mesh(mat));
 const tl=new Forge(2);for(const s of[-1,1])for(const [x,h,w]of[[.86,.13,.02],[.76,.155,.026],[.65,.08,.02],[.55,.085,.018],[.45,.065,.017],[.36,.07,.017]])fang(tl,x,.0,s*mix(.105,.03,clamp((x-.4)/.5)),h,w,1,-.015);
 jaw.add(j.mesh(mat),tl.mesh(mat));head.add(jaw);
 // furnace: gullet walls and tongue of fire
 const t=new Forge();t.loft([[-.26,.10],[.0,.115],[.24,.10],[.46,.075],[.62,.03]].map(([x,w],k)=>Array.from({length:8},(_,i)=>{const a=i/8*TAU;return V(x,-.115-.012*k+Math.sin(a)*w*.8,-Math.cos(a)*w*-1)})),{col:(l,i)=>hex([0xff9a30,0xff7a18,0xf0560e,0xc83408,0x7a1804][clamp(l,0,4)|0])});
 const gullet=t.mesh(hot);head.add(gullet);
 const eyes=new Forge();for(const s of[-1,1]){const e=[V(.36,.045,s*.232),V(.43,.055,s*.215),V(.475,.075,s*.192),V(.42,.112,s*.198),V(.33,.105,s*.225)];const q=e.map(v=>v.add(V(0,0,s*.012)));eyes.face(s>0?q:q.reverse(),0xffb82a)}
 const lens=eyes.mesh(new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false,side:T.DoubleSide}));head.add(lens);
 const glare=[-1,1].map(s=>{const h=halo(0xff9a20,.42,.8,{x:1.5,y:.7});h.position.set(.41,.08,s*.24);head.add(h);return h});
 const breath=halo(0xff7a1a,.95,.9);breath.position.set(.34,-.17,.12);head.add(breath);
 // throat pouches behind the jaw
 const gills=new Forge();for(const s of[-1,1])for(const [x,y,w,h]of[[-.30,.03,.17,.05],[-.27,-.085,.15,.048]]){const q=[V(x-w,y-h*.4,s*.245),V(x+w,y-h,s*.262),V(x+w*1.05,y+h*.5,s*.262),V(x-w*.6,y+h,s*.250)];gills.face(s>0?q:q.reverse(),0xff9a1e)}
 head.add(gills.mesh(hot));
 return {head,jaw,lens,glare,breath,gullet};
}
const NODES=[[.54,.42,.30],[.36,.48,.27],[.10,.485,.17],[-.30,.425,.05],[-.63,.245,-.02],[-.755,-.03,.02],[-.60,-.29,.10],[-.28,-.425,.14],[.10,-.50,.15],[.46,-.62,.17],[.72,-.83,.14],[.80,-1.16,.06],[.70,-1.6,-.05]];
const DORSAL=[[-.1,.98,.0],[0,.98,.04],[0,.96,.10],[-.35,.86,.24],[-.80,.32,.42],[-.62,.12,.74],[-.10,.66,.70],[.10,.92,.32],[.16,.94,.22],[.42,.84,.28],[.80,.44,.34],[.94,.1,.3],[.94,0,.3]];
export async function create({renderer,low}){
 const rt=studio(renderer,{sky:0x5a1030,ground:0xb02a12,power:1.0,blur:.03,panels:[[0xffd0c0,6,[-.4,1,.5],6,2.4],[0xff8a50,5,[0,-1,.3],10,4],[0xff4a5a,3,[1,.2,-.4],3,6],[0xff9ab0,2.6,[-1,.3,.2],2,5],[0xffffff,2.4,[.3,.5,1],2.4,1.2]]});
 const env=rt.texture,boss=new T.Group(),body=new T.Group();boss.add(body);body.position.set(-.07,-.03,0);
 const armour=alloy({plate:brushed(4),envMap:env,envMapIntensity:.62,roughness:.92,metalness:.5},{rim:0xff4a3c,rimPower:.34,rimWidth:2.6,rimDir:[0,.8,-.1]});
 armour.fog=false;
 const hot=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false,side:T.DoubleSide});
 const COUNT=28,kinds=[vertebra(0),vertebra(1)],fin=spine();
 const plates=kinds.map(([g])=>{const m=new T.InstancedMesh(g,armour,COUNT);m.frustumCulled=false;body.add(m);return m}),fires=kinds.map(([,g])=>{const m=new T.InstancedMesh(g,hot,COUNT);m.frustumCulled=false;body.add(m);return m}),fins=new T.InstancedMesh(fin,armour,COUNT);fins.frustumCulled=false;body.add(fins);
 const sk=skull(armour,hot);body.add(sk.head);const jet=await import('./breath.mjs'),mouth=new T.Object3D();mouth.position.set(.78,-.20,0);sk.head.add(mouth);
 const curve=new T.CatmullRomCurve3(NODES.map(p=>V(...p)),false,'centripetal'),seatAt=NODES.map(p=>V(...p)),dors=DORSAL.map(p=>V(...p));
 const m4=new T.Matrix4(),X=V(),Y=V(),Z=V(),P=V(),A=V(),B=V(),hide=new T.Matrix4().makeScale(0,0,0),tint=new T.Color();
 for(let i=0;i<COUNT;i++){const k=.82+.36*((i*7)%5)/5;plates.forEach(m=>m.setColorAt(i,tint.setScalar(k)));fins.setColorAt(i,tint.setScalar(k))}
 const LEN=curve.getLength();
 function seat(points,t,o){ // write the whole spine from the live curve
  let a=[0,0];const used=o.used,step=used/COUNT;
  for(let i=0;i<COUNT;i++){
   const u=clamp((i+.2)*step/1,0,1),k=i%2,j=u*(dors.length-1),q=Math.min(dors.length-2,Math.floor(j));
   curve.getPoint(u,P);curve.getTangent(u,Z).multiplyScalar(-1);
   Y.copy(dors[q]).lerp(dors[q+1],j-q);X.crossVectors(Y,Z).normalize();Y.crossVectors(Z,X).normalize();
   const r=mix(.150,.238,ease(0,.52,u))*(1+o.swell*Math.sin(t*2.2-u*17)*.035);
   const s=o.shed?Math.max(0,o.shed-u*1.1):0;
   if(s>0){A.set(Math.sin(i*2.4),Math.cos(i*1.7)*.8+.3,Math.sin(i*3.1)*.6).multiplyScalar(s*(1-Math.exp(-s*2))*1.2);P.add(A);P.y-=s*s*.35;const w=s*(i%2?2.4:-2);X.applyAxisAngle(Z,w);Y.applyAxisAngle(Z,w)}
   m4.makeBasis(X.clone().multiplyScalar(r),Y.clone().multiplyScalar(r),Z.clone().multiplyScalar(r*1.02)).setPosition(P);
   plates[k].setMatrixAt(a[k],m4);fires[k].setMatrixAt(a[k],m4);
   const h=(i%2?.60:1)*mix(1.9,1.0,ease(.04,.45,u))*(1+.35*((i*5)%3===0));
   m4.makeBasis(X.clone().multiplyScalar(r*.95),Y.clone().multiplyScalar(r*.86*h),Z.clone().multiplyScalar(r*.86*h)).setPosition(P.addScaledVector(Y,r*.82));fins.setMatrixAt(i,i<2?hide:m4);a[k]++;
  }
  for(const l of[...plates,...fires]){l.count=COUNT>>1;l.instanceMatrix.needsUpdate=true}fins.instanceMatrix.needsUpdate=true;
 }
 await rest();
 // ---- setting: the forge at the bottom of the world
 await rest();
 const world=new T.Group();
 world.add(new T.Group());const dome=sky({top:0x3a0a26,mid:0x74163c,low:0x9c1c40,glow:0xc22a3c,glowY:-.02,glowW:.12,cloud:0x6a1430,cloudPower:.55,cloudY:.16,band:.12,stars:0});world.add(dome);
 const steel=alloy({plate:plating(23,{cells:2}),envMap:env,envMapIntensity:.42,roughness:1,metalness:.7}),rockM=basalt({env,envPower:.32,glow:0xff4a1a,power:2.2,normal:1.4,under:[0xff3a14,-.5,-3.0,1.3],heat:.35});
 const f=new Forge(.22),r=rng(71),lamps=[],W=2.7;
 for(let j=0;j<27;j++)for(let i=-13;i<=13;i++){
  const x=i*W+(j%2?W*.5:0),z=11-j*W,w=Math.abs(x),lane=w<7.4+1.8*value(z*.12,3);
  if(!lane&&r()<.42+.014*Math.max(0,w-12))continue;
  if(j>17&&r()<(j-17)*.09)continue;
  const y=(lane?-.06*r():-.35-r()*.9+(w>15?r()*2.6*ease(14,26,w):0)),h=3.2;
  f.box(x+(r()-.5)*.1,y-h/2,z+(r()-.5)*.1,W*.965,h,W*.965,{bevel:.10,side:0x3a2c33,cap:hex(0x4a3f48).multiplyScalar(.75+.5*r()),lip:0x6a5660});
  if(!lane&&w>13&&r()<.18){const hh=1.2+r()*3.6;f.box(x,y+hh/2,z,W*.8,hh,W*.8,{bevel:.12,side:0x33262d,cap:0x4d4049,lip:0x6a5660});if(r()<.7)lamps.push({points:[V(x-W*.3,y+hh*.7,z+W*.41),V(x+W*.3,y+hh*.7,z+W*.41)],color:0xff8a2a,width:1})}
 }
 world.add(f.mesh(rockM));
 const sea=magma({w:900,l:700,col:[1,.30,.06],hot:[1,.82,.38],skin:[.28,.02,.03],scale:.045,flow:.05});sea.position.set(0,-2.6,-300);world.add(sea);
 await rest();
 // foundry silhouettes
 const b=new Forge(.1),panes=[];
 const stack=(x,z,h,w)=>{b.rod(V(x,-3,z),V(x,h,z),w,12,{r2:w*.72,col:0x3a2230});for(let i=1;i<5;i++)b.rod(V(x,h*i/5,z),V(x,h*i/5+w*.4,z),w*(1.18-.05*i),12,{col:0x55303c});panes.push({points:[V(x-w*.7,h+.1,z+w*.4),V(x+w*.7,h+.1,z+w*.4)],color:0xff8a30,width:1.6})};
 const plumes=[];for(const [x,z,h,w]of[[-33,-66,33,2.3],[-41,-84,21,2.2],[-26,-104,15,1.6],[20,-128,20,1.6],[12,-130,17,1.3],[37,-80,24,2.0],[45,-60,12,2.2],[-17,-140,13,1.4]]){stack(x,z,h,w);const o=mist({w:w*5.4,h:h*.62+13,color:0xe0a6a4,power:.42,seed:x+50,scale:[.8,1.3],speed:.03,additive:false,fade:.55});o.position.set(x+w,h+(h*.62+13)*.5-1,z);world.add(o);plumes.push(o)}
 const truss=(x0,x1,y,z,h)=>{b.box((x0+x1)/2,y,z,x1-x0,1.1,3,{bevel:.1,side:0x3c2430,cap:0x4d3040});b.box((x0+x1)/2,y+h,z,x1-x0,.7,2.6,{bevel:.1,side:0x3c2430,cap:0x4d3040});const n=Math.round((x1-x0)/6);for(let i=0;i<=n;i++){const x=mix(x0,x1,i/n);b.rod(V(x,y,z+1),V(x,y+h,z+1),.26,6,{col:0x4a2c3a});if(i<n)b.rod(V(x,y+(i%2?h:0),z+1),V(x+(x1-x0)/n,y+(i%2?0:h),z+1),.22,6,{col:0x4a2c3a});panes.push({points:[V(x+1,y+.7,z+1.6),V(x+2.6,y+.7,z+1.6)],color:0xffa040,width:.8});if(i%3===0){b.box(x,y*.5-1.5,z,2.2,y,2.2,{bevel:.1,side:0x33202b,cap:0x452b38});for(let k=0;k<5;k++)b.rod(V(x-1.4,y*k/5,z+1.3),V(x+1.4,y*(k+1)/5,z+1.3),.18,5,{col:0x55333f})}}};
 truss(-14,58,14,-118,3.2);truss(-62,-10,10.5,-150,2.6);truss(10,70,7.4,-150,2.2);
 for(const [x,y,z,w,h,d]of[[-46,8,-72,26,20,16],[-56,18,-92,30,42,20],[45,7,-86,24,9,12],[58,14,-104,28,40,22],[62,6,-70,26,16,16],[-38,3,-54,14,9,12]]){b.box(x,y,z,w,h,d,{bevel:.5,side:0x2f1c27,cap:0x3c2532,lip:0x5a3642});for(let i=0;i<w*h*.05;i++){const px=x-w*.42+r()*w*.84,py=y-h*.4+r()*h*.8;panes.push({points:[V(px-.5,py,z+d/2+.1),V(px+.5+r(),py,z+d/2+.1)],color:r()<.2?0xff9a40:0xff5a18,width:.6+r()*.7})}for(let i=0;i<4;i++)b.box(x+(r()-.5)*w,y+h*.5+r()*2,z+(r()-.5)*d,3+r()*5,3+r()*7,4,{bevel:.2,side:0x2f1c27,cap:0x3c2532})}
 await rest();
 // the glazed crane-house on the right
 for(let i=0;i<7;i++)panes.push({points:[V(34.5+i*3.4,6.2,-79.8),V(37+i*3.4,6.2,-79.8)],color:0xffa838,width:3.2});
 world.add(b.mesh(steel));const windows=neon([...panes,...lamps],{width:.40,core:.4,power:.7});windows.renderOrder=5;world.add(windows);
 await rest();
 // far coils of the same serpent
 const FAR=30,coilA=kinds.map(([g],k)=>{const m=new T.InstancedMesh(g,armour.clone(),FAR);m.material.fog=true;m.material.onBeforeCompile=armour.onBeforeCompile;m.material.customProgramCacheKey=armour.customProgramCacheKey;m.frustumCulled=false;world.add(m);return m}),coilF=kinds.map(([,g])=>{const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({vertexColors:true,color:0xd06038,toneMapped:false,side:T.DoubleSide}),FAR);m.frustumCulled=false;world.add(m);return m});
 const loops=[[-21,-6,-74,15.5,15.5,3.4,1],[6,-6.5,-92,24,12,3.8,-1]];
 function coil(t){const n=[0,0];loops.forEach(([x,y,z,rx,ry,rad,dir],l)=>{for(let i=0;i<FAR;i++){const a=PI*(1.08*((i+(t*.25*1)%2)/FAR)-.04),k=i&1;P.set(x-Math.cos(a)*rx*dir,y+Math.sin(a)*ry,z);Z.set(-Math.sin(a)*rx*dir,-Math.cos(a)*ry,0).normalize();Y.set(-Math.cos(a)*dir,Math.sin(a),.75).normalize();X.crossVectors(Y,Z).normalize();Y.crossVectors(Z,X).normalize();m4.makeBasis(X.clone().multiplyScalar(rad),Y.clone().multiplyScalar(rad),Z.clone().multiplyScalar(rad)).setPosition(P);if(n[k]<FAR){coilA[k].setMatrixAt(n[k],m4);coilF[k].setMatrixAt(n[k],m4);n[k]++}}});for(const m of[...coilA,...coilF])m.instanceMatrix.needsUpdate=true}
 const hazes=[[0,-3,-60,190,24,0xff3a2a,.55,3],[0,-3,-112,300,34,0xe02c3c,.6,6],[-24,-2,-28,60,13,0xff4a24,.30,8],[24,-2,-28,60,13,0xff4a24,.30,9]].map(([x,y,z,w,h,c,p,s])=>{const o=mist({w,h,color:c,power:p,seed:s,scale:[2.2,.6]});o.position.set(x,y+h*.5,z);world.add(o);return o});
 const embers=motes(240,{size:[62,46,80],color:0xff5a18,color2:0xffc060,px:1.9,speed:.5,seed:12,power:1.1});embers.position.set(0,19,-32);world.add(embers);
 const flare=halo(0xffa050,4,1);boss.add(flare);flare.position.z=.6;
 const flame=neon([[V(.35,-.16,.05),V(2.0,-.95,.7)]],{width:.30,core:.3,power:0,color:0xff7a18,additive:true});sk.head.add(flame);
 return {boss,world,env:rt,fog:{color:0x7a1a34,density:.0068},light:{hemi:[0xffb0a8,0x7a2010,1.0],key:[0xffcfc0,2.1,-3,9,5],fill:[0xff8a5a,1.5,3,-4,7],kick:[0xff4060,1.6,5,4,-7]},depth:54,tilt:.105,fit:.95,bloom:1.0,vignette:.3,strikes:true,
  frame(s){
   const {t,arrive:k,phase,flash,thump,heat,rage}=s,m=s.motion;
   dome.tick(t);sea.tick(t,1+.12*thump);plumes.forEach(o=>o.tick(t));hazes.forEach(o=>o.tick(t));embers.tick(t);coil(m?t:0);windows.power(.62+.12*thump);
   const rise=out(.04,.72,k),lash=heat*.12,d=s.dead;
   curve.points.forEach((p,i)=>{
    const u=i/(seatAt.length-1),q=seatAt[i],w=m?1:0,ph=t*1.05-u*5.2;
    p.set(q.x+w*(.030*Math.sin(ph)+.014*Math.sin(t*2.3-u*9))*(1-u*.3),q.y+w*(.034*Math.cos(ph*.9+.6))*(1-u*.55)-(1-rise)*(2.6-u*.9),q.z+w*.05*Math.sin(ph*1.2)+(1-u)**3*(lash*2.2+thump*.02));
    if(i<4){p.x+=(1-i/4)*((s.look?.[0]||0)*.07+lash*.6-flash*.07);p.y+=(1-i/4)*(-lash*1.1+flash*.06)}
   });
   curve.updateArcLengths?.();
   seat(null,t,{used:1,swell:m?1:0,shed:d!=null?d*.95:0});
   // head rides the first tangent, looks at the pilot, and rears on a hit
   curve.getPoint(0,P);curve.getTangent(0,Z).multiplyScalar(-1);
   const H=sk.head;H.position.copy(P).addScaledVector(Z,.02);
   // in a fight it turns to face the ship, and the breath leaves from its jaws
   const act=s.act,W=swing(act,null,{draw:.75,snap:.16,rest:.42}),wind=W.wind*(1-W.blow),blow=W.blow,turn=act?ease(0,.5,act.call)*(act.done&&act.strikes.length?1-ease(.05,.5,-act.strikes[act.strikes.length-1].to):1):0;
   if(act){H.position.x+=-.10*wind+.04*blow;H.position.y+=.12*wind-.14*blow;H.position.z+=-.10*wind+.50*blow}
   const yaw=mix(-.50-(s.look?.[0]||0)*.2-heat*.24,-1.20-(s.look?.[0]||0)*.22,turn)+(m?.05*Math.sin(t*.7):0),pitch=-.10-(m?.045*Math.sin(t*1.1+.6):0)-heat*.24+flash*.18+(1-rise)*.5;
   H.rotation.set((m?.03*Math.sin(t*.9):0),yaw,pitch,'YZX');H.scale.setScalar(.60*(1+thump*.012));
   const roar=ease(.62,.8,k)*(1-ease(.92,1,k)),gape=.40+heat*.32+wind*.20+blow*.35+roar*.36+rage*.08+(m?.05*Math.sin(t*1.7):0)+thump*.03;
   sk.jaw.rotation.z=-gape;sk.gullet.rotation.z=-gape*.36;
   const live=d!=null?Math.max(0,1-d*1.6):1,burn=(.86+.14*Math.sin(t*3.1)+thump*.16+heat*.7+flash*.6)*live*ease(.2,.6,k);
   hot.color.setRGB(Math.min(1.25,burn*1.02),Math.min(1.2,burn*(.92+heat*.25)),burn*.92);
   sk.glare.forEach(h=>h.power((.5+heat*.9+thump*.15+roar*.8)*live));sk.breath.power((.34+heat*1.3+thump*.2+roar*1.1)*live);sk.lens.material.color.setScalar(live*(1+heat*.3));
   flame.power(d!=null?0:roar*1.1);if(act&&d==null)jet.breathe(s,[mouth],()=>0);
   armour.emissive.setRGB(1,.22,.10);armour.emissiveIntensity=flash*0.05+heat*.05+(phase>2?.07+.05*Math.sin(t*11):0)+(d!=null?Math.exp(-d*2)*.10:0);
   if(d!=null){flare.power(1.15*Math.exp(-d*2.6));H.position.y-=d*d*.9;H.position.z+=d*.5;H.rotation.z-=d*1.4;H.rotation.x+=d*.9}else flare.power(0);
  },
  dispose(){rt.dispose()}};
}

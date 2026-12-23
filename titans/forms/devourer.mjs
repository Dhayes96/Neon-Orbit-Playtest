// NULLSTAR, the higher form: the Devourer. The black hole is its open mouth.
// Four hands of broken moon come out of the dark: two hold the sky open, and two
// are there to put you in it.
import {T,V,PI,TAU,clamp,mix,ease,out,back,rng,hex,Forge,alloy,brushed,neon,halo,motes,burst,panel,bedface,pair,ngon,rest} from '../kit.mjs';
import {swing,gather,land,now} from '../fury.mjs';
import {well,spiral} from '../nullstar.mjs';
import {glass,BLOOD,PALE,NIGHT} from './blackstar.mjs';
import {lance,tide} from '../lance.mjs';

const EDGE=0xff8a98,DIM=0xc83a58;                                   // the light it gives now is what it has eaten
export async function build({env,low}){
 const group=new T.Group(),M=glass(env,true),rig=new T.Group();group.add(rig);const MY=-.20,R=.47;
 // ---- the mouth
 const maw=new T.Group();maw.position.set(0,MY,-.06);rig.add(maw);const W=well(R);W.hole.scale.z=.55;W.near.material.uniforms.c.value.set(1,.20,.22);W.wide.material.uniforms.c.value.set(.62,.08,.14);W.photon.material.uniforms.gain.value.set(1.6,.62,.46);maw.add(W.hole,W.near,W.wide,W.photon);
 const heart=spiral({arms:5,tint:[.92,.07,.22],core:[1,.62,.66],twist:6.6,size:.36,order:9,fine:1});heart.material.depthTest=false;heart.position.z=.28;maw.add(heart);const ember=halo(BLOOD,.60,.45,{order:8});ember.position.z=.28;ember.material.depthTest=false;maw.add(ember);
 const throat=new T.Object3D();throat.position.z=.34;maw.add(throat);await rest();
 // ---- jaws. Two arcs of broken ring, each hung with splinters of it.
 const jaw=up=>{const g=new T.Group(),f=new Forge(1.5),h=new Forge(1.4),b=new Forge(1.5),L=[],n=9,a0=up?PI*.02:PI*1.04,a1=up?PI*.98:PI*1.96;g.position.copy(maw.position);
  for(let i=0;i<n;i++){const a=mix(a0,a1,(i+.06)/n),c=mix(a0,a1,(i+.94)/n),r1=.72+.05*Math.sin(i*2.7),q=(r,x,z)=>V(Math.cos(x)*r,Math.sin(x)*r,z);
   const pale=(i*5+(up?1:3))%4===0;panel(pale?b:f,[q(.525,a,.20),q(.525,c,.20),q(r1,c,.06),q(r1,a,.06)],{h:.04,deep:.09,bevel:.016,gap:.004,cap:pale?PALE:[0x14172a,0x0b0d18,0x1e2238][i%3],lip:EDGE,side:0x080a14,heart:V(0,0,-.6)});
   const mid=(a+c)/2,len=(.20+.10*((i*7)%5)/4)*(i===0||i===n-1?.6:1),w=.052,o=q(.535,mid,.19),T1=V(-Math.sin(mid),Math.cos(mid),0),IN=V(-Math.cos(mid),-Math.sin(mid),0);
   const ringPts=k=>[o.clone().addScaledVector(T1,w*k),o.clone().add(V(0,0,.045*k)),o.clone().addScaledVector(T1,-w*k),o.clone().add(V(0,0,-.045*k))];const tipP=o.clone().addScaledVector(IN,len).add(V(0,0,.10));const A=ringPts(1);
   h.loft([A,Array.from({length:4},()=>tipP)].map(r=>[...r]),{capA:false,capB:false,col:(l,k)=>hex([0xf4f7ff,0xa8b4d0,0x6b7694,0xd6deef][k%4])});h.loft([A,Array.from({length:4},()=>tipP)].map(r=>[...r].reverse()),{capA:false,capB:false,col:(l,k)=>hex([0xf4f7ff,0xa8b4d0,0x6b7694,0xd6deef][k%4])});
   if(i<n-1)L.push({points:[q(.545,c+.006,.225),q(r1-.02,c+.006,.10)],width:.8,color:i%3===1?BLOOD:DIM});}
  L.push({points:Array.from({length:25},(_,i)=>{const a=mix(a0,a1,i/24);return V(Math.cos(a)*.522,Math.sin(a)*.522,.235)}),width:1,color:EDGE});
  g.add(f.mesh(M.shard),b.mesh(M.bone),h.mesh(M.bone));const line=neon(L,{width:.028,core:.34,power:1});g.add(line);rig.add(g);return {g,line,s:up?1:-1}};
 const jaws=[jaw(true),jaw(false)];await rest();
 // ---- brow and eyes: what is left of a face, held in place by the pull
 const face=new T.Group();face.position.set(0,.46,.02);rig.add(face);const L=[];{
  const f=new Forge(1.5),b=new Forge(1.5),bed=new Forge(1.4);
  for(const s of[-1,1]){const q=(pts,cap,F=f,o={})=>panel(F,pair(pts,s),{h:.035,deep:.05,bevel:.013,cap,lip:EDGE,side:0x080a14,heart:V(0,-.2,-.7),...o});
   bedface(bed,pair([[0,.44,.02],[0,-.02,.24],[.44,.02,.10],[.62,.30,-.14]],s),0x05060c,V(0,-.2,-.7));
   q([[.008,.0,.255],[.008,.42,.05],[.17,.34,.05],[.10,.03,.235]],s>0?PALE:NIGHT,s>0?b:f);q([[.12,.04,.23],[.185,.335,.05],[.40,.34,-.04],[.36,.20,.09]],0x161c38);
   q([[.38,.215,.085],[.42,.34,-.05],[.66,.36,-.20],[.60,.12,-.06]],s>0?0xc3cee4:0x171a2e,s>0?b:f);
   // the brow, a single hooked slab
   q([[.02,-.05,.33],[.03,.07,.30],[.40,.23,.13],[.72,.26,-.10],[.42,.10,.17]],0x0e1226,f,{h:.05,bevel:.015,gap:0});
   q([[.30,-.11,.19],[.52,.03,.06],[.70,-.10,-.08],[.60,-.34,-.04],[.50,-.18,.08]],s>0?0xd4ddef:0x14172a,s>0?b:f);
   L.push({points:[V(s*.06,.40,.085),V(s*.12,.22,.17),V(s*.09,.09,.265)],width:.7,color:s>0?DIM:BLOOD},{points:[V(s*.34,-.10,.215),V(s*.50,-.15,.115),V(s*.60,-.31,.0)],width:.7,color:DIM});}
  L.push({points:[V(0,.43,.08),V(.015,.28,.165),V(-.012,.14,.245),V(.004,.02,.305)],width:1.3,color:BLOOD});face.add(bed.mesh(M.plate),f.mesh(M.shard),b.mesh(M.bone));}
 const veins=neon(L,{width:.026,core:.36,power:1});face.add(veins);
 const e=new Forge();for(const s of[-1,1]){const p=pair([[.08,-.055,.275],[.42,.095,.135],[.45,.015,.115],[.20,-.085,.225]],s);for(const [a,b,c]of[[0,1,2],[0,2,3]]){e.tri(p[a],p[b],p[c],0xffffff);e.tri(p[c],p[b],p[a],0xffffff)}}
 const iris=new T.MeshBasicMaterial({color:0xbfe0ff,toneMapped:false,fog:false});face.add(e.mesh(iris));const stare=[-1,1].map(s=>{const o=halo(0xff4a64,.66,.9,{x:1.7,y:.7});o.position.set(s*.27,.0,.28);face.add(o);return o});
 // ---- the crown: a ring it broke to get out, still standing over it
 const crown=new T.Group();crown.position.set(0,.34,-.22);rig.add(crown);const rays=[];{const f=new Forge(1.3);for(const [x,l,w]of[[0,.62,.085],[.26,.54,.080],[.52,.50,.075],[.80,.42,.065]])for(const s of x?[-1,1]:[1]){const a=V(s*x*.62,.42-.22*x*x-x*.08,0),b=V(s*(x*.92+.04*x),.42+l-.52*x*x,-.16),u=b.clone().sub(a).normalize(),n=V(-u.y,u.x,0).normalize();const ringP=(k,o)=>[o.clone().addScaledVector(n,w*k),o.clone().add(V(0,0,w*k*.7)),o.clone().addScaledVector(n,-w*k),o.clone().add(V(0,0,-w*k*.6))].reverse(),mid=a.clone().lerp(b,.28);
   f.loft([ringP(.6,a),ringP(1,mid),Array.from({length:4},()=>b)],{col:(l1,i)=>hex([0x4a5478,0x0a0c16,0x181c2e,0x2c3452][i<0?0:i%4])});rays.push({points:[a.clone().addScaledVector(n,-w*.6*s),mid.clone().addScaledVector(n,-w*s),b],width:1,color:EDGE});}crown.add(f.mesh(M.shard))}
 const spikes=neon(rays,{width:.026,core:.34,power:.9});crown.add(spikes);await rest();
 // ---- the hands. Nothing joins the pieces but the pull of the mouth.
 const hand=s=>{const g=new T.Group(),f=new Forge(1.6),b=new Forge(1.6),H=V(0,0,-.5);
  panel(f,[V(-.16,-.15,.05),V(.16,-.15,.05),V(.20,.13,.06),V(-.20,.13,.06)],{h:.06,deep:.13,bevel:.03,cap:0x14172a,lip:EDGE,side:0x07080f,heart:H});panel(b,[V(-.09,-.10,.115),V(.09,-.10,.115),V(.12,.07,.12),V(-.12,.07,.12)],{h:.025,bevel:.014,cap:PALE,lip:EDGE,heart:H});
  for(let i=0;i<3;i++)f.at(s*.02*i,-.27-i*.15,-.03-i*.05).box(0,0,0,.23-i*.045,.10,.17-i*.03,{bevel:.028,side:0x0d1122,cap:i%2?0x1e2238:0x0f1120,lip:0xc86a80});f.at();
  g.add(f.mesh(M.shard),b.mesh(M.bone));const bone0=(l,w,tip)=>{const q=new Forge(1.7),K=tip?[[0,.8],[.25,1],[1,.02]]:[[0,.75],[.18,1],[.82,.86],[1,.6]];q.loft(K.map(([u,k])=>[V(w*k,u*l,0),V(0,u*l,w*k*.9),V(-w*k,u*l,0),V(0,u*l,-w*k*.7)].reverse()),{col:(r,i)=>hex(tip?[0xf4f7ff,0x7e8aa8,0xa8b4d0,0xd6deef][i<0?0:i%4]:[0x8a6470,0x1a1016,0x2c1a24,0x5a3a46][i<0?0:i%4])});return q.mesh(tip?M.bone:M.plate)};
  const fingers=[[-.155,.15,.17,.046,.10],[-.055,.17,.20,.050,.03],[.052,.17,.19,.049,-.03],[.150,.14,.155,.043,-.11],[s*-.215,-.02,.15,.050,s*.95]].map(([x,y,l,w,r],i)=>{const a=new T.Group(),c=new T.Group(),z=new T.Group();a.position.set(x,y,.02);a.rotation.z=r;a.add(bone0(l,w));c.position.y=l+.025;c.add(bone0(l*.85,w*.9));z.position.y=l*.85+.02;z.add(bone0(l*1.35,w*.85,true));a.add(c);c.add(z);g.add(a);return {a,c,z,r,i}});
  const n=neon([{points:[V(-.20,.135,.12),V(.20,.135,.12)],width:1},{points:[V(0,-.09,.155),V(0,.06,.155)],width:.9,color:BLOOD},{points:[V(-.11,-.27,.075),V(.11,-.27,.075)],width:.8}],{width:.028,core:.34,power:1,color:EDGE});g.add(n);const h=halo(0xff4a64,.95,.45);h.position.z=.1;g.add(h);group.add(g);
  return {g,n,h,s,curl(k,sp){fingers.forEach(({a,c,z,r,i})=>{const q=i===4?.7:1;a.rotation.set(-k*.55*q+.10,0,r*(1+sp*.9));c.rotation.x=-k*.85*q-.10;z.rotation.x=-k*.70*q-.14})}}};
 const hands=[hand(-1),hand(1)];await rest();
 // the other two never come for you. They have hold of the edges of the sky.
 const upper=[hand(-1),hand(1)];await rest();
 // what is left of the worlds it has already had, going round and in
 const N=low?26:54,crumb=new T.IcosahedronGeometry(1,0);{const p=crumb.attributes.position;for(let i=0;i<p.count;i++){const k=.72+.5*Math.abs(Math.sin(Math.round(p.getX(i)*9)*3.1+Math.round(p.getY(i)*9)*5.7+Math.round(p.getZ(i)*9)*1.9));p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*.8,p.getZ(i)*k)}crumb.computeVertexNormals();const c=new Float32Array(p.count*3).fill(.55);crumb.setAttribute('color',new T.BufferAttribute(c,3))}
 const belt=new T.InstancedMesh(crumb,M.plate,N);belt.frustumCulled=false;rig.add(belt);const rb=rng(77),bits=Array.from({length:N},()=>({u:rb(),a:rb()*TAU,s:.018+.050*rb()**2.2,z:(rb()-.5)*.5,w:rb()*6})),m4=new T.Matrix4(),qq=new T.Quaternion(),e3=new T.Euler(),P=V();
 const sparks=motes(low?50:120,{size:[3.6,3.6,1.2],color:0xff7a90,color2:0xffd0c0,px:.05,speed:.8,mode:2,seed:8,power:1});sparks.rotation.x=PI/2;group.add(sparks);
 const nova=halo(0xffd0d8,5.6,1),nova2=halo(0xff6a8a,3,1);group.add(nova,nova2);const B=V(),C=V(),tgt=V();
 return {group,fit:.78,low:-1.35,frame(s){
  const {t,arrive:k,flash,thump,heat,rage,act,phase}=s,m=s.motion?1:0,d=s.dead,look=s.look?.[0]||0,T0=m?t:0;sparks.tick(T0);
  for(const o of[W.near,W.wide]){o.material.uniforms.time.value=T0;o.material.uniforms.charge.value=heat+thump*.16+flash*.5}heart.material.uniforms.time.value=T0*(.6+rage*.7);
  if(d!=null){const c=ease(0,.62,d);nova.power(d<.62?c*.8:Math.max(0,1.15*Math.exp(-(d-.62)*1.35)));nova2.power(d<.62?c*1.6:1.2*Math.exp(-(d-.62)*1.1));rig.scale.setScalar(Math.max(.02,1-c*c*.97));rig.rotation.z=d*d*2.5;rig.visible=d<.66;belt.visible=d<.5;[...hands,...upper].forEach(h=>{h.g.position.multiplyScalar(1-c*.22);h.g.scale.setScalar(Math.max(.02,1-c));h.g.rotation.z+=.2;h.g.visible=d<.62});return}
  nova.power(0);nova2.power(0);rig.visible=true;rig.scale.setScalar(1);
  const g=gather(act),pull=act&&act.kind==='pull',first=now(act),drag=pull&&first?ease(0,1,1-clamp(first.to/(act.beat*2.2))):0;
  const S=[0,1,2].map(i=>swing(act,i,{draw:.72,snap:.15,rest:.50})),lw=i=>S[i].wind*(1-S[i].blow),wind=Math.max(...[0,1,2].map(lw)),blow=Math.max(...S.map(x=>x.blow)),bite=pull?S[1].blow:0,spit=pull?0:lw(1);
  const born=back(.08,.44,k),wake=ease(.60,.78,k),shut=ease(.44,.70,k);
  rig.position.set(m*.03*Math.sin(t*.6),-.17+m*.035*Math.sin(t*1.05)+wind*.05-blow*.07,-.16*wind+.24*blow+drag*.2-flash*.05);rig.rotation.set(.03-wind*.08+blow*.12+m*.025*Math.sin(t*.7),look*.20+m*.04*Math.sin(t*.43),m*.025*Math.sin(t*.37),'YXZ');
  const gape=clamp(.10+.05*m*Math.sin(t*1.3)+thump*.05+spit*.75+drag*1.0+rage*.10+(!pull?S[1].blow*.8:0))*(1-bite*1.15);
  maw.scale.setScalar(Math.max(.02,born)*(1+drag*.16+spit*.05-bite*.18));heart.material.uniforms.power.value=(.95+.25*thump+heat*.6+spit*1.2+drag)*wake;heart.rotation.z=T0*(.1+drag*2);ember.power((.34+.14*thump+spit*1.4+S[1].blow*1.4+drag*.9)*wake);W.photon.power((.8+.2*thump+heat*.5+drag*.7)*born);W.near.material.uniforms.power.value=.85*born+drag*.7;W.wide.material.uniforms.power.value=.45*born+drag*.45;W.hole.material.uniforms.hurt.value=flash;W.hole.material.uniforms.charge.value=heat+drag;
  jaws.forEach(({g:j,line,s:q})=>{j.position.y=MY+q*(gape*.20-.05)+q*(1-shut)*1.2;j.position.z=-.06+gape*.05;j.rotation.x=-q*gape*.34;j.scale.setScalar(Math.max(.02,shut));line.power(shut*(.75+.25*thump+wind*.6+drag*.6+flash*.4))});
  face.position.y=.46+gape*.12+(1-shut)*.7;face.rotation.set(.06-wind*.10+blow*.12,look*.12,0);face.scale.setScalar(Math.max(.02,shut));const lit=clamp(g*.4+wind*.6+blow*.8);iris.color.setRGB(wake*(1.12+lit*.1),wake*(.70+lit*.3),wake*(.62+lit*.3));stare.forEach(h=>h.power(wake*(.65+lit*.9+flash)));veins.power(wake*(.8+lit*.8+thump*.2)*(phase>2?.82+.18*Math.sin(t*21):1));
  crown.scale.setScalar(Math.max(.02,back(.50,.76,k)));crown.position.y=.34+gape*.10+m*.015*Math.sin(t*.8);spikes.power(shut*(.7+.2*thump+lit*.7));M.shard.emissiveIntensity=.3+lit*.8+flash*1.2;for(const x of[M.plate,M.bone]){x.emissive.setRGB(1,.5,.55);x.emissiveIntensity=flash*.16}
  upper.forEach((h,j)=>{const q=h.s,o=out(.56+j*.06,.86+j*.06,k),tug=wind*.10+drag*.22;
   h.g.position.set(q*(1.34+.03*m*Math.sin(t*.7+j*2)-tug*.8+(1-o)*1.6),1.02+.04*m*Math.sin(t*.9+j)-tug*.6,-.18);h.g.rotation.set(.35+.05*m*Math.sin(t*.8+j)+tug,q*-.35,q*PI*(.70+.02*m*Math.sin(t*.6+j*2)-tug*.12),'ZYX');h.g.scale.setScalar(Math.max(.02,o)*1.12);h.curl(clamp(.42+.10*m*Math.sin(t*1.1+j*2.4)+tug*1.6),.35);h.n.power(o*(.55+.15*thump+wind*.5+drag*.6));h.h.power(o*(.22+drag*.4))});
  belt.visible=born>.5;bits.forEach((b,i)=>{const u=(b.u+T0*.035*(1+heat*.6+drag*3))%1,r=mix(1.62,.44,u**1.25),a=b.a+T0*.10+u*u*5.2,w=b.s*ease(0,.10,u)*(1-ease(.88,1,u))*wake;P.set(Math.cos(a)*r,MY+Math.sin(a)*r*.86,b.z*(1-u)-.12);m4.compose(P,qq.setFromEuler(e3.set(b.w+T0*.8,b.w*2+T0*.5,0)),V(w,w,w));belt.setMatrixAt(i,m4)});belt.instanceMatrix.needsUpdate=true;
  group.updateMatrixWorld();
  hands.forEach((h,j)=>{const lane=j?2:0,q=h.s,w=lw(lane),b=S[lane].blow,grab=pull?Math.max(drag,bite):0,o=out(.50+j*.06,.80+j*.06,k);
   C.set(q*(1.12+m*.04*Math.sin(t*.9+j*2)),-.42+m*.06*Math.sin(t*1.25+j*2.2)+w*.66-(1-o)*2.2,.42-w*.30);
   if(b>0&&act){s.reach(lane,1.55,B);B.y+=.34;B.x-=q*.05;C.lerp(B,b)}
   if(grab&&act){s.reach(lane,1.2,B);s.reach(1,1.6,tgt);tgt.x+=q*.30;tgt.y+=.08;B.y+=.12;B.lerp(tgt,bite?1:drag*drag*.55);C.lerp(B,bite?Math.max(bite,.0):ease(.0,.7,drag))}
   h.g.position.copy(C);const slam=Math.max(b,bite);const up=w*(1-grab);
   // hanging: knuckles down. Raised: claws up and tipped toward you. Falling: over the lane.
   h.g.rotation.set(PI*(-.04+up*.16+slam*.30+grab*.20*(1-bite))+m*.06*Math.sin(t*1.1+j),q*(-.30+up*.25+slam*.25),q*PI*mix(.88,.14,up)+q*slam*.10+m*.05*Math.sin(t*.8+j*1.3),'ZYX');h.g.scale.setScalar(Math.max(.02,o)*(.92+slam*.24));
   h.curl(clamp(.34+m*.10*Math.sin(t*1.5+j*1.9)-w*.5+b*.55+grab*.2+bite*.6,-.1,1.25),clamp(w*1.2+drag*.8-slam*.4));h.n.power(o*(.8+.2*thump+w*.9+b*1.1+grab*.6));h.h.power(o*(.35+w*.8+slam*1.0+grab*.5));});
  const low1=act&&act.kind==='undertow'?act.strikes.find(e=>!e.done):null;
  if(act){if(low1){const u=clamp(1-(low1.to-.1)/(act.beat*2.6));if(u>0)tide(s,ease(0,.5,u),group,{want:low1.aim[0],color:0xff6a80})}const mid={...act,strikes:act.strikes.map(e=>({...e,aim:e.aim&&e.aim.includes(1)?[1]:null}))};
   if(!pull)lance({...s,act:mid},throat);else s.from(throat);if(pull)tide(s,drag,group,{color:0xff8a9c});land(s,{color:pull?0xffb0bc:0xff7088,size:act.size*(pull?3.8:2.7)});}
 }};
}

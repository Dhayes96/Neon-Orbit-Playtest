// ARCHON, the first form: the Executioner. The same judge, stepped down from the
// stair and filling the hall: helm, shoulders and two live arms. One carries
// the staff of judgement. The other was taken from someone else's machine.
import {T,V,PI,TAU,clamp,mix,ease,out,back,hex,Forge,alloy,brushed,neon,halo,motes,burst,panel,bedface,pair,rest} from '../kit.mjs';
import {swing,gather,land,elbow,now} from '../fury.mjs';
import {metals,visage,IVORY,IRON,DARK,GOLD,ICE,STEEL} from './tribunal.mjs';

const RUST=0xc24f1c,RUST2=0x8c3312;
const UP=V(0,1,0),Q=new T.Quaternion(),MX=new T.Matrix4(),A1=V(),A2=V(),A3=V();
// Lay a part along a bone: its own +y runs from a to b, its +z leans to `face`.
function bone(g,a,b,face,k){const y=A1.copy(b).sub(a),l=y.length();y.normalize();const x=A2.copy(y).cross(face).normalize(),z=A3.copy(x).cross(y).normalize();g.position.copy(a);MX.makeBasis(x,y,z);g.quaternion.setFromRotationMatrix(MX);g.scale.set(1,k?l/k:1,1)}
const ringed=(f,list,col,n=8)=>f.loft(list.map(([y,w,d,x=0,z=0])=>Array.from({length:n},(_,i)=>{const a=(i+.5)/n*TAU;const c=Math.cos(a),s=Math.sin(a),k=1/Math.max(Math.abs(c),Math.abs(s))*.62+.38;return V(x+c*w*k,y,z+s*d*k)}).reverse()),{col});
export async function build({env,low}){
 const group=new T.Group(),M=metals(env),rust=alloy({plate:brushed(9),envMap:env,envMapIntensity:.7,roughness:.8,metalness:.45,fog:false},{rim:0xffa060,rimPower:.16,rimWidth:2.4,rimDir:[.3,.7,.1]}),rig=new T.Group(),glows=[];group.add(rig);
 const line=(o,pts,w=.026,p=.9,c=ICE)=>{const n=neon(pts,{width:w,core:.34,power:p,color:c});o.add(n);glows.push([n,p]);return n};
 // ---- the helm
 const F=visage(M,{crest:1});F.head.scale.setScalar(.92);rig.add(F.head);await rest();
 // ---- chest: iron hull, ivory breastplates, a square heart
 const chest=new T.Group();rig.add(chest);{
  const f=new Forge(1.5),p=new Forge(1.5),h=new Forge(1.7),L=[];
  f.loft([[-.86,.10,.10],[-.66,.20,.17],[-.40,.29,.22],[-.10,.52,.28],[.06,.56,.26],[.16,.36,.20]].map(([y,w,d])=>[[w,.35],[w*.55,1],[-w*.55,1],[-w,.35],[-w*.8,-1],[w*.8,-1]].map(([x,z])=>V(x,y,z*d-.10)).reverse()),{col:(l,i)=>hex([0x23272f,0x3b404b,0x23272f,0x1a1d24,0x14161b,0x1a1d24][i<0?0:i%6])});
  for(const s of[-1,1]){
   const q=(pts,cap,lip,F0=p,o={})=>panel(F0,pair(pts,s),{h:.045,deep:.06,bevel:.014,cap,lip,side:0x14161b,heart:V(0,-.2,-.6),...o});
   q([[.03,.04,.265],[.05,.13,.20],[.42,.13,.13],[.57,.02,.12],[.50,-.20,.14],[.21,-.27,.24]],IVORY,GOLD);
   q([[.215,-.295,.235],[.495,-.225,.135],[.40,-.42,.10],[.20,-.48,.18]],0xcfc8bb,GOLD);
   q([[.19,-.505,.165],[.375,-.445,.09],[.25,-.68,.06],[.14,-.70,.12]],IRON,STEEL,f);
   q([[.02,-.50,.175],[.165,-.52,.165],[.12,-.71,.12],[.02,-.72,.13]],0xbdb6a9,GOLD);
   L.push([V(s*.25,.055,.255),V(s*.46,.035,.185)],[V(s*.27,-.335,.265),V(s*.40,-.30,.195)]);
   // collar horns
   h.box(s*.33,.19,.02,.20,.11,.18,{bevel:.026,side:0x7a531c,cap:0xe2b05c,lip:0xffe0a0});
  }
  h.frame([[-.155,-.42],[.155,-.42],[.155,-.11],[-.155,-.11]],[[-.10,-.365],[.10,-.365],[.10,-.165],[-.10,-.165]],.12,.285,{bevel:.022,cap:0xe2b05c,lip:0xffe6b0,side:0x7a531c,wall:0x5a3a10});
  f.box(0,-.265,.16,.21,.21,.06,{side:0x0a0c10,cap:0x0a0c10});
  for(let i=0;i<4;i++)f.box(0,-.80-i*.085,-.06,.17-i*.03,.055,.16-i*.025,{bevel:.014,side:0x1d2027,cap:0x4a505d,lip:0x8a93a4});
  chest.add(f.mesh(M.iron),p.mesh(M.ivory),h.mesh(M.gold));line(chest,L,.028);
 }
 const heart=new T.Group();heart.position.set(0,-.265,.225);chest.add(heart);{const f=new Forge();f.box(0,0,0,.13,.13,.05,{bevel:.012,side:0x1688c8,cap:0xc8f4ff,lip:0x5fd0ff});heart.add(f.mesh(new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false})))}
 const pulse=halo(ICE,.85,.9);pulse.position.set(0,-.265,.32);chest.add(pulse);const thrust=halo(ICE,.9,.7,{x:.55,y:1.5});thrust.position.set(0,-1.22,-.05);chest.add(thrust);await rest();
 // ---- shoulders: blocks of law, square as a sentence
 const pads=[-1,1].map(s=>{const g=new T.Group(),f=new Forge(1.6),p=new Forge(1.6),h=new Forge(1.8),q=s<0?M.ivory:rust;
  f.box(0,0,0,.46,.42,.44,{bevel:.045,side:0x1d2027,cap:0x2c3038,lip:0x646c7b});
  panel(p,[V(-.185,-.165,.22),V(.185,-.165,.22),V(.185,.165,.22),V(-.185,.165,.22)],{h:.035,bevel:.02,cap:s<0?IVORY:RUST,lip:s<0?GOLD:0xffb070,side:0x14161b,heart:V()});
  panel(p,[V(-.18,.21,-.17),V(.18,.21,-.17),V(.18,.21,.17),V(-.18,.21,.17)],{h:.035,bevel:.02,cap:s<0?0xf0ebe0:RUST,lip:s<0?GOLD:0xffb070,side:0x14161b,heart:V()});
  panel(p,[V(s*.23,-.16,-.17),V(s*.23,-.16,.17),V(s*.23,.16,.17),V(s*.23,.16,-.17)],{h:.035,bevel:.02,cap:s<0?0xb9b2a5:RUST2,lip:s<0?GOLD:0xd07a40,side:0x14161b,heart:V()});
  for(const [x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]])h.box(x*.205,y*.185,.20,.075,.075,.10,{bevel:.014,side:0x7a531c,cap:0xe2b05c,lip:0xffe0a0});
  // a blade off the corner
  const a=V(s*.16,.24,-.04),b=V(s*.44,.70,-.20),n=V(-(b.y-a.y),b.x-a.x,0).normalize().multiplyScalar(.085);p.loft([[V(a.x+n.x,a.y+n.y,a.z),V(a.x,a.y,a.z+.075),V(a.x-n.x,a.y-n.y,a.z),V(a.x,a.y,a.z-.075)],Array.from({length:4},()=>b)].map(r=>n.x*s>0?r:r),{col:(l,i)=>hex(s<0?[IVORY,0x9a9488,0x6a665e,0xf4efe4][i<0?0:i%4]:[RUST,RUST2,0x4a1c0a,0xe07a3a][i<0?0:i%4])});
  g.add(f.mesh(M.iron),p.mesh(q),h.mesh(M.gold));line(g,[{points:[V(-.12,-.02,.262),V(.12,-.02,.262)],width:1.2},{points:[V(-.07,-.075,.262),V(.07,-.075,.262)],width:.8}],.03,.9,s<0?ICE:0xff9a40);rig.add(g);return g});
 pads.forEach((p,i)=>p.traverse(o=>{if(o.material?.side!==undefined&&o.isMesh&&!o.material.isShaderMaterial)o.material.side=T.DoubleSide}));await rest();
 // ---- arms. L1, L2 are the bones; the forearm of the left one runs on rails.
 const L1=.50,L2=.52,arm=s=>{const mat=s<0?M.ivory:rust,c=s<0?[IVORY,0xcfc8bb]:[RUST,RUST2],lip=s<0?GOLD:0xffb070;
  const up=new T.Group(),lo=new T.Group(),hub=new T.Group();{const f=new Forge(2),p=new Forge(1.7);
   ringed(f,[[0,.085,.085],[L1*.5,.070,.070],[L1,.080,.080]],(l,i)=>hex([0x4a505d,0x23272f][i&1]));ringed(p,[[.10,.10,.10],[.18,.135,.13],[.34,.125,.12],[.40,.085,.085]],(l,i)=>hex(c[i&1]).multiplyScalar(.86+.14*((i*3)%4)/3));up.add(f.mesh(M.iron),p.mesh(mat));}
  {const f=new Forge(2);f.rod(V(-.13,0,0),V(.13,0,0),.105,16,{col:0x4a505d});f.rod(V(-.145,0,0),V(.145,0,0),.06,14,{col:0xb98434});hub.add(f.mesh(M.iron))}
  {const f=new Forge(2),p=new Forge(1.6),h=new Forge(1.8);
   ringed(f,[[0,.075,.075],[L2,.07,.07]],(l,i)=>hex([0x3b404b,0x1d2027][i&1]));ringed(p,[[.05,.10,.10],[.13,.185,.175],[.34,.175,.165],[.44,.135,.13],[.47,.10,.10]],(l,i)=>hex(c[i&1]).multiplyScalar(.84+.16*((i*3)%4)/3));
   panel(p,[V(-.085,.14,.17),V(.085,.14,.17),V(.075,.40,.145),V(-.075,.40,.145)],{h:.04,bevel:.014,cap:s<0?0xf4efe4:0xd8662a,lip,side:0x14161b,heart:V(0,.27,0)});
   h.box(0,.445,0,.27,.045,.26,{bevel:.012,side:0x7a531c,cap:0xe2b05c,lip:0xffe0a0});
   // elbow blade
   p.loft([[V(.05,.10,-.13),V(-.05,.10,-.13),V(-.05,.24,-.16),V(.05,.24,-.16)],[V(.035,-.02,-.24),V(-.035,-.02,-.24),V(-.03,.10,-.27),V(.03,.10,-.27)],Array.from({length:4},()=>V(0,-.24,-.34))],{col:(l,i)=>hex([c[0],c[1],0x6a665e,c[1]][i<0?0:i%4])});
   lo.add(f.mesh(M.iron),p.mesh(mat),h.mesh(M.gold));line(lo,[[V(-.03,.18,.225),V(-.03,.36,.205)],[V(.03,.18,.225),V(.03,.36,.205)]],.026,.9,s<0?ICE:0xff9a40)}
  // piston rods: the only thing showing when a fist leaves home
  const rod=new Forge(2);for(const x of[-.045,.045])rod.rod(V(x,0,0),V(x,1,0),.022,8,{col:0x8a93a4});const rods=rod.mesh(M.iron);
  rig.add(up,lo,hub,rods);return {up,lo,hub,rods}};
 const aL=arm(-1),aR=arm(1);await rest();
 // fists: +y is the way the forearm points, +z the back of the hand
 const fist=s=>{const g=new T.Group(),f=new Forge(2),p=new Forge(1.8),c=s<0?IVORY:RUST;f.box(0,.09,0,.24,.19,.20,{bevel:.03,side:0x1d2027,cap:0x3b404b,lip:0x646c7b});
  panel(p,[V(-.095,.02,.10),V(.095,.02,.10),V(.085,.165,.10),V(-.085,.165,.10)],{h:.03,bevel:.012,cap:c,lip:s<0?GOLD:0xffb070,heart:V(0,.09,0)});
  for(let i=0;i<4;i++){const x=-.09+i*.06;f.box(x,.205,.045,.052,.085,.10,{bevel:.014,side:0x23272f,cap:0x4a505d,lip:0x8a93a4});f.box(x,.195,-.055,.050,.075,.10,{bevel:.014,side:0x1d2027,cap:0x3b404b,lip:0x646c7b})}
  f.box(-s*.135,.10,-.02,.06,.13,.10,{bevel:.016,side:0x23272f,cap:0x4a505d,lip:0x8a93a4});g.add(f.mesh(M.iron),p.mesh(s<0?M.ivory:rust));rig.add(g);return g};
 const fL=fist(-1),fR=fist(1);const spark=halo(0xff9a40,.8,.8);spark.position.y=.22;fR.add(spark);await rest();
 // ---- the staff of judgement: a gavel at the head, a lance beyond it, and the
 // two pans still weighing you from the crossbar. +y runs to the head.
 const staff=new T.Group(),REACH=.98;rig.add(staff);{const f=new Forge(2.2),p=new Forge(1.8),h=new Forge(2);
  f.rod(V(0,-.92,0),V(0,.92,0),.036,12,{col:0x23272f});for(let i=0;i<9;i++)h.rod(V(0,-.80+i*.155,0),V(0,-.775+i*.155,0),.046,12,{col:0xd9a24c});
  h.loft([[V(.05,-.90,0),V(0,-.90,.05),V(-.05,-.90,0),V(0,-.90,-.05)],Array.from({length:4},()=>V(0,-1.14,0))].map(r=>[...r]),{col:0xe2b05c});
  f.box(0,REACH,0,.50,.27,.27,{bevel:.04,side:0x1d2027,cap:0x3b404b,lip:0x8a93a4});
  for(const s of[-1,1]){p.box(s*.285,REACH,0,.12,.33,.33,{bevel:.036,side:IVORY,cap:IVORY,lip:GOLD});h.box(s*.215,REACH,0,.035,.31,.31,{bevel:.01,side:0xd9a24c,cap:0xe2b05c,lip:0xffe0a0})}
  panel(h,[V(-.12,REACH-.09,.135),V(.12,REACH-.09,.135),V(.12,REACH+.09,.135),V(-.12,REACH+.09,.135)],{h:.02,bevel:.012,cap:0xe2b05c,lip:0xffe6b0,heart:V(0,REACH,0)});
  p.loft([[V(.075,REACH+.15,0),V(0,REACH+.15,.06),V(-.075,REACH+.15,0),V(0,REACH+.15,-.06)],[V(.10,REACH+.27,0),V(0,REACH+.27,.05),V(-.10,REACH+.27,0),V(0,REACH+.27,-.05)],Array.from({length:4},()=>V(0,REACH+.66,0))].map(r=>[...r].reverse()),{col:(l,i)=>hex([0xf2ede2,0x9f998d,0x7e786d,0xd2cbbe][i<0?0:i%4])});
  h.rod(V(-.33,.62,0),V(.33,.62,0),.018,8,{col:0xd9a24c});
  staff.add(f.mesh(M.iron),p.mesh(M.ivory),h.mesh(M.gold));
  line(staff,[{points:[V(-.085,REACH-.055,.162),V(.085,REACH-.055,.162),V(.085,REACH+.055,.162),V(-.085,REACH+.055,.162)],closed:true},{points:[V(0,REACH+.20,.062),V(0,REACH+.60,.010)],width:1.1},{points:[V(-.348,REACH-.10,.10),V(-.348,REACH+.10,.10)],width:.9},{points:[V(.348,REACH-.10,.10),V(.348,REACH+.10,.10)],width:.9}],.028,1)}
 const verdict=halo(ICE,1.25,.8);verdict.position.y=REACH;staff.add(verdict);
 const pans=[-1,1].map(s=>{const g=new T.Group(),f=new Forge(2.5);for(const a of[.4,2.5,4.6])f.rod(V(0,0,0),V(Math.sin(a)*.085,-.20,Math.cos(a)*.085),.0045,5,{col:0xd9a24c});f.at(0,-.20,0).lathe([[1e-4,-.045],[.045,-.040],[.085,-.016],[.105,.008],[.098,.012],[.06,-.014],[1e-4,-.024]],20,{col:0xe2b05c});g.add(f.mesh(M.gold));const h=halo(ICE,.24,.9,{x:1.3,y:.7});h.position.y=-.20;g.add(h);rig.add(g);return {g,s}});
 // ---- a halo of law, turned slowly behind the helm
 const crown=new T.Group();crown.position.set(0,.42,-.36);rig.add(crown);{const f=new Forge(1.4),n=26;for(let i=0;i<n;i++){const a=i/n*TAU;if(Math.sin(a)<-.55)continue;const l=i%2?.12:.22;f.at(Math.cos(a)*.60,Math.sin(a)*.60,0,0,0,a-PI/2);f.box(0,l*.5,0,.075,l,.05,{bevel:.012,side:0x7a531c,cap:i%2?0xb98434:0xe8b660,lip:0xffe6b0})}crown.add(f.mesh(M.gold))}
 const aura=halo(0x9fdcff,2.8,.24);aura.position.set(0,.2,-.7);rig.add(aura);const dust=motes(40,{size:[2.6,2.4,1],color:0xbfe8ff,color2:0xffe2b0,px:.05,speed:.35,seed:9,power:.7});group.add(dust);
 const nova=halo(0xd8efff,4.6,1);nova.position.z=.6;group.add(nova);
 const all=[F.head,chest,...pads,aL.up,aL.lo,aR.up,aR.lo,fL,fR,staff,crown],SL=V(-.72,.10,.02),SR=V(.72,.10,.02),hL=V(),hR=V(),eL=V(),eR=V(),dir=V(),tip=V(),W1=V(),W2=V(),face=V(0,0,1);let seat=null,fell=null;
 const toRig=v=>rig.worldToLocal(group.localToWorld(v));
 return {group,fit:.80,low:-1.30,frame(s){
  const {t,arrive:k,flash,thump,heat,rage,act,phase}=s,m=s.motion?1:0,d=s.dead,look=s.look?.[0]||0;dust.tick(t);F.head.visible=!s.shed;
  if(d!=null){if(!fell){fell=burst(all,31)}const v=Math.max(0,1-d*1.3);fell(Math.max(0,d-.12));nova.power((s.shed?.5:1.3)*Math.exp(-d*2.6));F.live({wake:v,flicker:.6+.4*(Math.sin(d*50)>0)});glows.forEach(([n,p])=>n.power(p*v));pulse.power(v);thrust.power(v);spark.power(v);verdict.power(v);aura.power(v*.5);for(const o of[aL.hub,aR.hub,aL.rods,aR.rods,...pans.map(p=>p.g)])o.visible=d<.12;return}
  fell=null;for(const o of[aL.hub,aR.hub,...pans.map(p=>p.g)])o.visible=true;nova.power(0);
  // Which arm answers which lane: the staff is the first word, the fist the second.
  const blows=[];if(act)act.strikes.forEach((e,i)=>{if(!e.aim)return;if(e.aim.length>1){const far=e.aim.includes(0)?0:1;blows.push({e,arm:0,lane:e.aim[0]},{e,arm:1,lane:e.aim[1]});void far}else blows.push({e,arm:e.aim[0]===2?1:e.aim[0]===0?0:i%2,lane:e.aim[0]})});
  const part=a=>{const list=blows.filter(b=>b.arm===a),w=swing(act?{strikes:list.map(b=>({...b.e,aim:[0]}))}:null,0,{draw:a?.62:.80,snap:.14,rest:a?.46:.54});let L=null,best=9;for(const b of list){const q=b.e.to>=0?b.e.to:-b.e.to*1.6;if(q<best){best=q;L=b.lane}}return {...w,lane:L??1}};
  const S=part(0),P=part(1),g=gather(act),wS=S.wind*(1-S.blow),wP=P.wind*(1-P.blow),hitx=((S.lane-1)*S.blow+(P.lane-1)*P.blow),push=Math.max(S.blow,P.blow),pull=Math.max(wS,wP);
  const rise=out(0,.50,k),slam=ease(.58,.66,k)*(1-ease(.72,.96,k)),breath=m*Math.sin(t*1.2);
  rig.position.set(hitx*.05,-(1-rise)*3.0+.022*breath+pull*.05-push*.10,push*.30-pull*.18-flash*.05);
  rig.rotation.set(push*.16-pull*.10+m*.01*Math.sin(t*.8),look*.09+(wS-wP)*.24-(S.blow-P.blow)*.30,(wS-wP)*-.05+m*.010*Math.sin(t*.55));
  F.head.position.set(look*.025,.34+.010*breath-push*.04+pull*.02,.14+push*.08);F.head.rotation.set(.10-pull*.12+push*.14+heat*.05-flash*.08+m*.02*Math.sin(t*.7),look*.34-rig.rotation.y*.8,-look*.04+m*.015*Math.sin(t*.5),'YXZ');
  pads[0].position.set(-.76,.24+.012*breath+wS*.14-S.blow*.06,-.02+S.blow*.12);pads[0].rotation.set(-.05-wS*.3+S.blow*.35,.24,-.10-wS*.22+S.blow*.10);
  pads[1].position.set(.76,.24+.012*breath+wP*.10-P.blow*.05,-.02+P.blow*.14);pads[1].rotation.set(-.05-wP*.25+P.blow*.4,-.24,.10+wP*.2-P.blow*.10);
  group.updateMatrixWorld();
  // ---- the staff arm. Rest: planted at its side. Wind: up over the shoulder.
  // Blow: the head comes over in an arc and lands on the lane.
  const open=back(.42,.74,k),restHand=W1.set(-1.00+m*.02*Math.sin(t*.9),-.46+.03*breath+(1-open)*-.5,.34),restDir=dir.set(-.05+m*.02*Math.sin(t*.8),1,.05).normalize();
  const swingUp=ease(0,1,wS),drive=S.blow;tip.copy(restHand).addScaledVector(restDir,REACH);
  const upHand=V(-.50,.42,.10),upDir=V(.30,.80,-.55).normalize(),target=toRig(s.reach?act?s.reach(S.lane,1.15,V()):V(0,-2,1.1):V(0,-2,1.1));
  const hitDir=target.clone().sub(V(-.34,.10,.70)).normalize(),hitHand=target.clone().addScaledVector(hitDir,-REACH-.02);
  hL.copy(restHand).lerp(upHand,swingUp);const aim=restDir.clone().lerp(upDir,swingUp).normalize();
  if(drive>0){const arc=Math.sin(drive*PI)*.28;hL.lerp(hitHand,drive);hL.y+=arc;hL.z+=arc*.6;aim.lerp(hitDir,drive).normalize()}
  elbow(SL,hL,L1,L2,W2.set(-.8,-.5,-.35),eL);
  bone(aL.up,SL,eL,face);aL.hub.position.copy(eL);aL.hub.quaternion.copy(aL.up.quaternion);bone(aL.lo,eL,hL,face);fL.position.copy(hL);fL.quaternion.copy(aL.lo.quaternion);aL.rods.visible=false;
  staff.position.copy(hL).addScaledVector(A1.copy(aim).multiplyScalar(0),1);bone(staff,hL,V().copy(hL).add(aim),face);
  // the fist closes round the pole, not along the arm
  Q.setFromUnitVectors(UP,V(0,0,1));fL.quaternion.copy(staff.quaternion).multiply(Q);fL.translateY(-.09);
  pans.forEach(({g:o,s:q})=>{o.position.set(q*.31,.62,0).applyQuaternion(staff.quaternion).add(staff.position);o.rotation.set(m*.10*Math.sin(t*1.5+q)+drive*.6,0,m*.14*Math.sin(t*1.7+q*1.3)-aim.x*.2)});
  // ---- the other arm. Rest: open guard. Wind: cocked back. Blow: it leaves.
  const guard=V(.98+m*.03*Math.sin(t*1.05+1),-.42+.03*breath+m*.03*Math.sin(t*1.7),.46),cock=V(.92,.04,-.18),fly=toRig(act&&s.reach?s.reach(P.lane,1.5,V()):V(.6,-2,1.4));
  hR.copy(guard).lerp(cock,ease(0,1,wP)).lerp(fly,P.blow);hR.y-=(1-open)*.4;const home=hR.clone();elbow(SR,home,L1,L2,W2.set(.8,-.45,-.45),eR);
  bone(aR.up,SR,eR,face);aR.hub.position.copy(eR);aR.hub.quaternion.copy(aR.up.quaternion);bone(aR.lo,eR,home,face);
  const gap=hR.distanceTo(home);aR.rods.visible=gap>.02;if(gap>.02){bone(aR.rods,home,hR,face,1)}fR.position.copy(hR);fR.quaternion.copy(aR.lo.quaternion);if(gap>.02){bone(fR,hR,V().copy(hR).add(hR.clone().sub(home)),face)}fR.scale.setScalar(1+P.blow*.18);
  if(!P.blow){fR.rotateX(-.25+m*.1*Math.sin(t*1.3))}
  const wake=ease(.70,.84,k),light=clamp(g*.45+pull*.6+push*.8),fl=phase>2?.82+.18*Math.sin(t*23):1;F.live({wake,light,flash,rage,flicker:fl});glows.forEach(([n,p],i)=>n.power(p*ease(.40+i%5*.05,.56+i%5*.05,k)*(.72+.2*thump+light*.7+flash*.4)*fl));
  heart.scale.setScalar(1+thump*.10+light*.2);heart.rotation.z=m*t*.4;pulse.power(wake*(.55+.3*thump+light*.8));thrust.power(rise*(.7+.2*Math.sin(t*7)*m+.2*thump));spark.power(wP*1.2+P.blow*1.3);verdict.power((.30+.2*thump)*wake+wS*1.1+S.blow*1.4);aura.power(.7+light*.8+slam);crown.rotation.z=m*t*.05;
  if(act){s.from(S.wind+S.blow>=P.wind+P.blow?staff:fR,S.wind+S.blow>=P.wind+P.blow?V(0,REACH,0):V(0,.2,0));land(s,{color:0x7fdcff,size:act.size*2.7})}
 }};
}

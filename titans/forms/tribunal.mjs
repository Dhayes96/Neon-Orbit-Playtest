// ARCHON, the higher form: the Tribunal. The body is gone; the judge has become
// the scales. A blackened helm burns under its own beam inside a sun of swords,
// with a weight for each side of the row and the staff of judgement driven
// straight down the middle.
import {T,V,PI,TAU,clamp,mix,ease,out,back,hex,Forge,alloy,brushed,plating,neon,halo,motes,burst,panel,bedface,pair,inset,rest} from '../kit.mjs';
import {swing,gather,land} from '../fury.mjs';

export const IVORY=0xe4ded2,IRON=0x2c3038,DARK=0x171a20,GOLD=0xd9a24c,ICE=0x49d2ff,STEEL=0x7e8594;
const BURN=0xff3a1e;
export function metals(env,wrath=false){
 // what the light left when it went out: soot over gold, and a red edge
 if(wrath)return {iron:alloy({plate:brushed(4),envMap:env,envMapIntensity:.62,roughness:.62,metalness:.95,fog:false},{rim:0xff5a30,rimPower:.34,rimWidth:2.4,rimDir:[-.3,.8,.1]}),
  ivory:alloy({plate:brushed(9),envMap:env,envMapIntensity:.46,roughness:.66,metalness:.35,color:0x6e6670,fog:false},{rim:0xff6a3a,rimPower:.32,rimWidth:2.2,rimDir:[0,.7,.1]}),
  gold:alloy({plate:brushed(4),envMap:env,envMapIntensity:1.0,roughness:.50,metalness:1,emissive:0x7a3006,emissiveIntensity:.55,fog:false})};
 return {iron:alloy({plate:brushed(4),envMap:env,envMapIntensity:.95,roughness:.72,metalness:.9,fog:false},{rim:0xaadcff,rimPower:.16,rimWidth:2.6,rimDir:[-.3,.8,.1]}),
  ivory:alloy({plate:brushed(9),envMap:env,envMapIntensity:.62,roughness:.82,metalness:.12,fog:false},{rim:0xbfe8ff,rimPower:.18,rimWidth:2.4,rimDir:[0,.7,.1]}),
  gold:alloy({plate:brushed(4),envMap:env,envMapIntensity:1.0,roughness:.58,metalness:1,emissive:0x5a3408,emissiveIntensity:.42,fog:false})};
}
// The judge's face. Iron helm, ivory mask, and a stare that has already decided.
export function visage(M,{crest=1,wrath=false}={}){
 const head=new T.Group(),bed=new Forge(1.5),mask=new Forge(1.6),helm=new Forge(1.6),trim=new Forge(1.8),lines=[];
 const P={a:[0,.46,.10],b:[.23,.44,.04],c:[.33,.30,-.06],d:[.345,.08,-.06],e:[.30,-.20,-.04],f:[.17,-.42,.06],g:[0,-.47,.13],h:[0,.20,.22],i:[.10,.215,.20],j:[.255,.245,.06],k:[.245,.115,.085],l:[.085,.045,.19],m:[0,-.04,.265],n:[0,-.17,.235],o:[.10,-.19,.19],p:[.215,-.13,.10],q:[.12,-.36,.135]},Q=(...n)=>n.map(x=>P[x]);
 for(const s of[-1,1]){
  for(const q of[Q('a','h','i','b'),Q('b','i','j','c'),Q('c','j','k','d'),Q('h','m','l','i'),Q('i','l','k','j'),Q('m','n','o','l'),Q('l','o','p','k'),Q('k','p','e','d'),Q('p','o','q','f','e'),Q('n','g','f','q','o')])bedface(bed,pair(q,s),0x0e1014);
  const plate=(q,h,cap,lip,F=mask,o={})=>panel(F,pair([...q].reverse(),s),{h,cap,lip,side:0x14161b,...o});
  plate(Q('a','h','i','b'),.030,IVORY,GOLD);plate(Q('b','i','j','c'),.022,0xcfc8bb,GOLD);plate(Q('c','j','k','d'),.020,IRON,STEEL,helm);
  plate(Q('h','m','l','i'),.012,IRON,STEEL,helm);plate(Q('l','o','p','k'),.030,IVORY,GOLD);plate(Q('m','n','o','l'),.026,0xd8d1c4,GOLD);plate(Q('k','p','e','d'),.024,IRON,STEEL,helm);
  plate(Q('p','o','q','f','e'),.026,0xc9c2b5,GOLD);
  // brow: one slab of iron a side, tipped in
  panel(helm,pair([[.012,.135,.31],[.012,.235,.27],[.27,.345,.09],[.355,.30,-.01],[.27,.215,.115]],s),{h:.045,deep:.05,bevel:.012,cap:0x232730,lip:GOLD,side:0x0e1014,gap:0});
  // mouth: a grille, never opened
  for(let i=0;i<3;i++)lines.push({points:[V(s*(.022+i*.034),-.225-i*.010,.262-i*.022),V(s*(.022+i*.030),-.385+i*.006,.215-i*.020)],width:.9});
  lines.push({points:[V(s*.262,.05,.10),V(s*.232,-.10,.125),V(s*.125,-.165,.215)],width:.75});
  // helm: cheek guards and swept fins
  panel(helm,pair([[.34,.34,-.10],[.46,.40,-.22],[.47,.02,-.24],[.37,-.24,-.12],[.355,.05,-.06]].reverse(),s),{h:.05,deep:.05,bevel:.014,cap:IRON,lip:STEEL});
  if(crest)for(const [x,y,l,w]of[[.30,.42,.40,.075],[.40,.30,.30,.055]]){const a=V(s*x,y,-.10),b=V(s*(x+.13+w),y+l,-.34),u=b.clone().sub(a),n=V(-u.y,u.x,0).normalize();mask.loft([[V(a.x+n.x*w,a.y+n.y*w,a.z),V(a.x,a.y,a.z+w*.9),V(a.x-n.x*w,a.y-n.y*w,a.z),V(a.x,a.y,a.z-w)],Array.from({length:4},()=>b)].map(r=>[...r].reverse()),{col:(r,i)=>hex([IVORY,0x9a9488,0x6a665e,0xf4efe4][i<0?0:i%4]).multiplyScalar(.9)})}
 }
 // crown blade
 if(crest){mask.loft([[V(.055,.42,.10),V(0,.44,.20),V(-.055,.42,.10),V(0,.40,-.06)],[V(.045,.66,-.02),V(0,.68,.05),V(-.045,.66,-.02),V(0,.62,-.16)],Array.from({length:4},()=>V(0,.98,-.22))].map(r=>[...r].reverse()),{col:(r,i)=>hex([IVORY,0xa39c90,0x6a665e,0xf4efe4][i<0?0:i%4])});lines.push({points:[V(0,.47,.205),V(0,.67,.058),V(0,.93,-.18)],width:.8})}
 head.add(bed.mesh(M.iron),mask.mesh(M.ivory),helm.mesh(M.iron));
 const e=new Forge();for(const s of[-1,1]){const q=pair([[.075,.085,.235],[.245,.205,.105],[.235,.125,.115],[.115,.050,.205]].reverse(),s);e.tri(q[0],q[1],q[2],wrath?0xffc88a:0x9aeaff);e.tri(q[0],q[2],q[3],wrath?0xff3a14:0x2fb4ff)}
 const iris=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false,side:T.DoubleSide});head.add(e.mesh(iris));
 const stare=[-1,1].map(s=>{const o=halo(wrath?0xff3a18:0x42c4ff,wrath?.58:.42,wrath?.9:.7,{x:1.6,y:.75});o.position.set(s*.165,.12,.30);head.add(o);return o});
 const glow=neon(lines,{width:.024,core:.36,power:.9,color:wrath?BURN:ICE});head.add(glow);
 return {head,live({wake=1,light=0,flash=0,rage=0,flicker=1}){if(wrath)iris.color.setRGB(wake*(1.05+light*.2),wake*(.95+light*.25+flash*.4),wake*(.9+flash*.6));else iris.color.setRGB(Math.min(1.1,wake*(.80+light*.35+rage*.2)),Math.min(1.15,wake*(1+light*.2)),Math.min(1.2,wake*(1.05+flash)));stare.forEach(o=>o.power(wake*(.6+light*1.1+flash)));glow.power(wake*flicker*(.70+light*.8+flash*.4))}};
}
export async function build({env,low}){
 const group=new T.Group(),M=metals(env,true),rig=new T.Group();group.add(rig);
 const F=visage(M,{crest:1,wrath:true});F.head.scale.setScalar(1.16);F.head.position.set(0,-.06,.16);rig.add(F.head);await rest();
 // ---- the court it speaks from: a square frame round the face, like a door
 const court=new T.Group();rig.add(court);const edges=[];{
  const f=new Forge(1.5),g=new Forge(1.6),h=new Forge(1.7),O=[[-.60,-.64],[.60,-.64],[.60,.46],[.46,.60],[-.46,.60],[-.60,.46]],I=[[-.44,-.50],[.44,-.50],[.44,.36],[.34,.46],[-.34,.46],[-.44,.36]];
  f.extrude(inset(O,.05),-.34,-.20,{bevel:.03,cap:0x14161b,side:0x101217});
  f.frame(O,I,-.26,.02,{bevel:.034,cap:0x3b404b,lip:0x8a93a4,side:0x1d2027,wall:0x14161b});
  for(const s of[-1,1]){
   for(let i=0;i<4;i++)g.box(s*.525,-.44+i*.245,.035,.13,.20,.06,{bevel:.018,side:0x5d574c,cap:i%2?0xcfc8bb:IVORY,lip:GOLD});
   h.box(s*.53,.55,-.05,.20,.20,.28,{bevel:.03,side:0x7a531c,cap:0xe2b05c,lip:0xffe0a0});h.box(s*.53,-.62,-.05,.17,.14,.26,{bevel:.026,side:0x7a531c,cap:0xe2b05c,lip:0xffe0a0});
   edges.push({points:[V(s*.452,-.49,.025),V(s*.452,.355,.025),V(s*.345,.468,.025)],width:1.1});
  }
  g.box(0,.535,.035,.60,.10,.06,{bevel:.018,side:0x5d574c,cap:IVORY,lip:GOLD});
  court.add(f.mesh(M.iron),g.mesh(M.ivory),h.mesh(M.gold));edges.push([V(-.335,.468,.025),V(.335,.468,.025)]);
 }
 const frame=neon(edges,{width:.034,core:.32,power:1,color:BURN});court.add(frame);await rest();
 // ---- halo of law behind it
 const crown=new T.Group();crown.position.set(0,.30,-.42);rig.add(crown);{const f=new Forge(1.4);const n=22;for(let i=0;i<=n;i++){const a=PI*(-.08+1.16*i/n),b=i%2?.90:1.02,c=Math.cos(a),s=Math.sin(a);f.at(c*.74,s*.74,0,0,0,a-PI/2);f.box(0,(b-.74)*.5,0,.085,b-.74+.04,.06,{bevel:.012,side:0x7a531c,cap:i%2?0xb98434:0xe8b660,lip:0xffe6b0})}crown.add(f.mesh(M.gold))}
 // ---- the swords of every sentence it ever passed, standing round it like a sun
 const swords=[],SW=9;{for(let i=0;i<SW;i++){const a=PI*(-.02+1.04*i/(SW-1)),big=i%2===0,g=new T.Group(),f=new Forge(1.5),p=new Forge(1.6),h=new Forge(1.8),L=big?1.10:.82,w=big?.088:.070,sec=(y,k,d)=>[V(w*k,y,0),V(0,y,d),V(-w*k,y,0),V(0,y,-d)].reverse();
   f.loft([sec(0,.72,.030),sec(L*.10,1,.040),sec(L*.72,.78,.032),sec(L*.86,.95,.026),Array.from({length:4},()=>V(0,L,0))],{col:(l,i)=>hex([0x9a94a0,0x1c191f,0x141217,0x5c5662][i<0?0:i%4])});
   h.box(0,-.03,0,w*4.2,.055,.075,{bevel:.014,side:0x7a531c,cap:0xe2b05c,lip:0xffe0a0});p.rod(V(0,-.06,0),V(0,-.26,0),.024,8,{col:0x2c2024});h.rod(V(0,-.26,0),V(0,-.31,0),.040,8,{col:0xe2b05c});
   g.add(f.mesh(M.iron),h.mesh(M.gold),p.mesh(M.iron));const n=neon([{points:[V(0,L*.06,.040),V(0,L*.90,.020)],width:1.1},{points:[V(w*.76,L*.02,0),V(w*1.0,L*.10,0),V(w*.80,L*.72,0),V(w*.96,L*.86,0),V(0,L,0)],width:.7},{points:[V(-w*.76,L*.02,0),V(-w*1.0,L*.10,0),V(-w*.80,L*.72,0),V(-w*.96,L*.86,0),V(0,L,0)],width:.7}],{width:.030,core:.32,power:.9,color:BURN});g.add(n);g.position.set(0,.24,-.50);rig.add(g);swords.push({g,n,a,big,i})}}await rest();
 const aura=halo(0xff5a2a,3.4,.34);aura.position.set(0,.2,-.6);rig.add(aura);
 // ---- the beam and its pivot
 const beam=new T.Group();beam.position.set(0,.80,.06);rig.add(beam);{
  const f=new Forge(1.5),g=new Forge(1.7),h=new Forge(1.7);
  for(const s of[-1,1]){f.loft([[.12,.11,.10],[.62,.085,.085],[1.02,.060,.070]].map(([x,hh,d])=>[V(s*x,hh,d),V(s*x,-hh,d),V(s*x,-hh,-d),V(s*x,hh,-d)]).map(r=>s>0?[...r].reverse():r),{col:(l,i)=>hex([0x4a505d,0x1a1d24,0x23272f,0x646c7b][i<0?0:i%4])});
   for(const x of[.30,.52,.74])g.box(s*x,0,.085,.13,.115-.04*x,.05,{bevel:.014,side:0x5d574c,cap:IVORY,lip:GOLD});
   h.box(s*1.04,0,0,.13,.17,.21,{bevel:.03,side:0x7a531c,cap:0xe2b05c,lip:0xffe0a0});}
  f.box(0,0,0,.30,.28,.28,{bevel:.04,side:0x1d2027,cap:0x3b404b,lip:0x8a93a4});h.rod(V(0,0,.13),V(0,0,.20),.085,20,{col:0xe8b660});
  beam.add(f.mesh(M.iron),g.mesh(M.ivory),h.mesh(M.gold));}
 const eye=halo(BURN,.42,.9);eye.position.set(0,.80,.32);rig.add(eye);await rest();
 // ---- three weights. Bells of iron and ivory for the scales, and the staff.
 const bell=()=>{const g=new T.Group(),f=new Forge(1.7),p=new Forge(1.7),h=new Forge(1.8),sq=(w,y)=>[V(w,y,w),V(w,y,-w),V(-w,y,-w),V(-w,y,w)].reverse();
  f.loft([sq(.075,.30),sq(.115,.25),sq(.150,.06),sq(.215,-.10),sq(.235,-.24),sq(.190,-.29)],{col:(l,i)=>hex([0x3b404b,0x23272f,0x1a1d24,0x2c3038][i<0?0:i%4])});
  for(let i=0;i<4;i++){const a=i*PI/2,w=(x,y,z)=>V(x*Math.cos(a)+z*Math.sin(a),y,-x*Math.sin(a)+z*Math.cos(a));panel(p,[w(-.125,.04,.158),w(-.190,-.095,.215),w(.190,-.095,.215),w(.125,.04,.158)],{h:.022,cap:i%2?0xcfc8bb:IVORY,lip:GOLD,side:0x14161b,heart:V()});panel(h,[w(-.20,-.125,.226),w(-.215,-.225,.236),w(.215,-.225,.236),w(.20,-.125,.226)],{h:.016,cap:0xd9a24c,lip:0xffe0a0,side:0x5a3a10,heart:V()})}
  h.at(0,.30,0).lathe([[1e-4,.06],[.05,.055],[.062,.02],[.05,-.01]],16,{col:0xe2b05c});
  g.add(f.mesh(M.iron),p.mesh(M.ivory),h.mesh(M.gold));
  const n=neon([{points:[V(-.186,-.292,.186),V(.186,-.292,.186),V(.186,-.292,-.186),V(-.186,-.292,-.186)],closed:true},{points:[V(-.10,-.01,.195),V(.10,-.01,.195)],width:.8}],{width:.032,core:.32,power:1,color:BURN});g.add(n);const u=halo(BURN,.85,.8,{x:1.3,y:.7});u.position.y=-.32;g.add(u);return {g,n,u,hang:.36}};
 const staff=()=>{const g=new T.Group(),f=new Forge(2),h=new Forge(2),p=new Forge(1.8);h.rod(V(0,.05,0),V(0,.13,0),.055,12,{col:0xd9a24c});
  h.box(0,.02,0,.30,.10,.16,{bevel:.022,side:0x7a531c,cap:0xe2b05c,lip:0xffe0a0});p.box(0,-.10,0,.17,.15,.17,{bevel:.03,side:0x5d574c,cap:IVORY,lip:GOLD});
  p.loft([[V(.085,-.17,0),V(0,-.17,.085),V(-.085,-.17,0),V(0,-.17,-.085)],[V(.115,-.26,0),V(0,-.26,.075),V(-.115,-.26,0),V(0,-.26,-.075)],Array.from({length:4},()=>V(0,-.72,0))].map(r=>[...r]),{col:(l,i)=>hex([0xf2ede2,0x9f998d,0x7e786d,0xd2cbbe][i<0?0:i%4])});
  for(const s of[-1,1]){f.loft([[V(s*.14,.06,.03),V(s*.14,-.02,.03),V(s*.14,-.02,-.03),V(s*.14,.06,-.03)],[V(s*.27,.0,.02),V(s*.27,-.09,.02),V(s*.27,-.09,-.02),V(s*.27,.0,-.02)],Array.from({length:4},()=>V(s*.24,-.30,0))].map(r=>s>0?[...r].reverse():r),{col:0x3b404b})}
  g.add(f.mesh(M.iron),h.mesh(M.gold),p.mesh(M.ivory));const n=neon([{points:[V(0,-.24,.085),V(0,-.66,.012)],width:1},{points:[V(-.07,-.10,.095),V(.07,-.10,.095)],width:.9}],{width:.03,core:.32,power:1,color:BURN});g.add(n);const u=halo(BURN,.6,.8);u.position.y=-.70;g.add(u);return {g,n,u,hang:0}};
 // its shaft runs out of the helm as far as the blow needs
 const pf=new Forge(2);pf.rod(V(0,0,0),V(0,1,0),.034,12,{col:0x4a505d});for(let i=0;i<5;i++)pf.rod(V(0,.12+i*.19,0),V(0,.15+i*.19,0),.044,12,{col:0xb98434});const pole=pf.mesh(M.iron);rig.add(pole);
 const arms=[bell(),staff(),bell()],HOME=[V(-1.04,-.12,.16),V(0,-.92,.34),V(1.04,-.12,.16)];await rest();
 const link=new Forge(2.2);link.lathe([[.030,-.036],[.036,-.02],[.036,.02],[.030,.036]],8,{col:0xb98434});const chainG=link.geometry(),LINKS=26,chain=new T.InstancedMesh(chainG,M.gold,LINKS*2);chain.frustumCulled=false;rig.add(chain);arms.forEach(a=>rig.add(a.g));
 const dust=motes(40,{size:[2.4,2.4,1],color:0xff7a3a,color2:0xffd08a,px:.05,speed:.35,seed:9,power:.7});group.add(dust);const nova=halo(0xffd8b0,4.6,1);nova.position.z=.6;group.add(nova);
 const parts=burst([court,F.head,beam,crown,...arms.map(a=>a.g),...swords.map(q=>q.g)],23),m4=new T.Matrix4(),A=V(),B=V(),C=V(),q=new T.Quaternion(),Y=V(0,1,0),Z=V(0,0,1);
 return {group,fit:.78,low:-1.35,frame(s){
  const {t,arrive:k,flash,thump,heat,rage,act,phase}=s,m=s.motion?1:0,d=s.dead,look=s.look?.[0]||0;dust.tick(t);
  if(d!=null){const v=Math.max(0,1-d*1.3);parts(Math.max(0,d-.12));nova.power(1.3*Math.exp(-d*2.6));F.live({wake:v,flicker:.6+.4*(Math.sin(d*50)>0)});frame.power(v);eye.power(v);aura.power(v*.5);arms.forEach(a=>{a.n.power(v);a.u.power(v)});swords.forEach(q=>q.n.power(v));chain.visible=d<.1;pole.visible=false;return}
  nova.power(0);chain.visible=true;const g=gather(act),W=arms.map((_,i)=>swing(act,i,{draw:.70,snap:.13,rest:.52})),L=W[0],R=W[2],S=W[1];
  // it is lowered into the hall, then lets the weights fall to the ends of their chains
  const held=s.carry||0,drop=s.carry!=null?1:out(0,.44,k),hang=i=>back(.40+i*.09,.70+i*.09,k),slam=ease(.60,.66,k)*(1-ease(.70,.95,k));
  const lean=(R.pose-L.pose)*.10,push=Math.max(L.blow,R.blow,S.blow),pull=Math.max(L.wind*(1-L.blow),R.wind*(1-R.blow),S.wind*(1-S.blow));
  rig.position.set((R.blow-L.blow)*.05,(1-drop)*2.6+m*.026*Math.sin(t*1.1)+pull*.07-push*.09,push*.26-pull*.16-flash*.05);rig.rotation.set(.02+push*.10-pull*.07+m*.012*Math.sin(t*.8),look*.10+lean*.6,-lean*.35+m*.012*Math.sin(t*.55));
  beam.rotation.z=m*.05*Math.sin(t*.9)+(L.wind*(1-L.blow)-R.wind*(1-R.blow))*-.16+(L.blow-R.blow)*.20+rage*.04*Math.sin(t*.4);
  F.head.position.set(look*.03,-.06-pull*.02,.16+push*.10);F.head.rotation.set(.06+heat*.05+push*.10-pull*.08-flash*.06,look*.30+(R.blow-L.blow)*.14,-look*.03);
  swords.forEach(({g:o,n,a,big,i})=>{const q=back(.30+Math.abs(i-(SW-1)/2)*.055,.58+Math.abs(i-(SW-1)/2)*.055,k),turn=a+m*.025*Math.sin(t*.5+i),r=(big?.96:.90)+m*.025*Math.sin(t*1.3+i*1.9)+pull*.10+push*.05-(1-q)*.9;o.position.set(Math.cos(turn)*r,.16+Math.sin(turn)*r,-.50);o.rotation.set(.10+pull*.10,0,turn-PI/2+(1-q)*(i<(SW-1)/2?-2:2));o.scale.setScalar(Math.max(.02,Math.min(1,q)));n.power(q*(.55+.25*thump+pull*.8+push*.9+.12*Math.sin(t*2+i)))});
  if(held){F.head.position.lerp(V(look*.025,.36,.16),held);F.head.scale.setScalar(mix(1.16,1.04,held));court.scale.setScalar(Math.max(.02,back(.10,.42,k)));court.rotation.z=(1-ease(.05,.42,k))*1.6;beam.scale.setScalar(Math.max(.02,back(.22,.48,k)));crown.scale.setScalar(Math.max(.02,back(.18,.5,k)))}else{court.scale.setScalar(1);court.rotation.z=0;beam.scale.setScalar(1);crown.scale.setScalar(1);F.head.scale.setScalar(1.16)}
  const wake=held?1:ease(.66,.80,k),light=clamp(g*.5+pull*.6+push*.8);F.live({wake,light,flash,rage,flicker:phase>2?.82+.18*Math.sin(t*23):1});frame.power(ease(.36,.6,k)*(.75+.2*thump+light*.7+flash*.4));eye.power(wake*(.6+light*.9+.15*thump));aura.power(.7+light*.8+slam);crown.rotation.z=m*.03*Math.sin(t*.3);
  let n=0;arms.forEach((a,i)=>{
   const w=W[i],h=HOME[i],x=i-1,lift=w.wind*(1-w.blow),hk=hang(i);
   A.copy(h);if(x){A.set(Math.cos(beam.rotation.z*x)*1.04*x,.80+Math.sin(beam.rotation.z*x)*1.04-.92+m*.02*Math.sin(t*1.4+i),h.z);A.x+=m*.05*Math.sin(t*1.25+i*2.4)}
   else A.y+=m*.02*Math.sin(t*1.7);
   A.y+=lift*(x?.42:.30);A.z-=lift*.25;A.x+=x*lift*.10;A.y+=(1-hk)*(x?.80:.9);
   if(w.blow>0&&act){group.updateMatrixWorld();s.reach(i,1.35,B);rig.worldToLocal(group.localToWorld(B));B.y+=x?.30:.66;A.lerp(B,w.blow)}
   a.g.position.copy(A);a.g.rotation.set(-lift*.35+w.blow*.12,x*(.35+m*.15*Math.sin(t*.7+i))*(1-w.blow),x*lift*.32+(x?m*.05*Math.sin(t*1.25+i*2.4):0));a.g.scale.setScalar((x?1:.92)*(1+w.blow*.12)*Math.max(.02,Math.min(1,hk*1.2)));
   const p=Math.min(1,hk)*(.65+.25*thump+lift*1.1+w.blow*1.2);a.n.power(p);a.u.power(p*.8);
   if(!x){B.set(0,-.60,.12);C.copy(A);C.y+=.06*a.g.scale.y;pole.position.copy(C);pole.quaternion.setFromUnitVectors(Y,B.sub(C).normalize());B.set(0,-.60,.12);pole.scale.set(1,Math.max(.02,B.distanceTo(C)),1);pole.visible=hk>.02}
   if(x){ // the chain, link by link, from the beam's end to the bell
    B.set(Math.cos(beam.rotation.z)*1.04*x,.80+Math.sin(beam.rotation.z)*1.04*x-.08,.06);C.copy(A);C.y+=a.hang*a.g.scale.x;const len=B.distanceTo(C),dir=C.clone().sub(B).normalize();q.setFromUnitVectors(Y,dir);for(let j=0;j<LINKS;j++){const u=(j+.5)/LINKS;m4.compose(B.clone().lerp(C,u),q.clone().multiply(new T.Quaternion().setFromAxisAngle(Y,j%2?PI/2:0)),V(1,Math.max(.4,len/LINKS/.055),j%2?.5:1));chain.setMatrixAt(n++,m4)}}
  });chain.instanceMatrix.needsUpdate=true;
  if(act){const j=W.map((w,i)=>[w.wind+w.blow,i]).sort((a,b)=>b[0]-a[0])[0][1];s.from(arms[j].g,V(0,-.3,0));land(s,{color:0xff8a4a,size:act.size*2.7})}
 }};
}

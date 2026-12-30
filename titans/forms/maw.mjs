// VORAXIS, the first form: the Furnace Maw. The Star-Eater has turned its head.
// A black-iron dragon's face crowned with burning horns, looking straight at
// you, with the furnace it breathes from between its jaws.
import {T,V,PI,TAU,clamp,mix,ease,out,back,rng,hex,Forge,alloy,brushed,plating,neon,halo,motes,burst,panel,bedface,pair,rest} from '../kit.mjs';
import {swing,gather,now} from '../fury.mjs';
import {breathe} from '../breath.mjs';
import {vertebra,spine,horn} from '../voraxis.mjs';

const RED=0xa3201f,DEEP=0x701419,IRON=0x2c272d,SOOT=0x171318,LIP=0xb8564a,STEEL=0x6d666f;
// One dragon's head, seen from the front. `crown` picks how much horn it wears.
export function dragon({env,crown=2,seed=1}){
 const head=new T.Group(),metal=alloy({plate:brushed(4),envMap:env,envMapIntensity:.72,roughness:.95,metalness:.82,fog:false},{rim:0xff6a4a,rimPower:.26,rimWidth:2.6,rimDir:[0,.7,-.1]});
 const mask=alloy({plate:brushed(9),envMap:env,envMapIntensity:.66,roughness:.9,metalness:.5,fog:false},{rim:0xff4a2c,rimPower:.22,rimWidth:2.2,rimDir:[0,-.8,.2]});
 const hot=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false,side:T.DoubleSide});
 const bed=new Forge(1.4),f=new Forge(1.5),g=new Forge(1.5),seams=[];
 const ember=[0x7d1417,0x4a0d12,0x241519,0x9c1a1a];
 const P={C:[0,.50,-.10],F:[0,.33,.16],N:[0,.05,.46],T:[0,-.17,.72],U:[0,-.33,.70],
  c2:[.27,.50,-.14],f2:[.20,.30,.17],b1:[.095,.13,.38],b2:[.47,.37,.06],t:[.64,.25,-.16],t2:[.56,.46,-.22],
  e1:[.115,.075,.40],e2:[.45,.215,.15],e3:[.44,.065,.17],e4:[.19,-.035,.38],k1:[.60,.02,-.02],k2:[.55,-.24,-.04],
  s1:[.15,-.10,.62],s2:[.19,-.24,.62],l1:[.17,-.35,.62],l2:[.41,-.37,.18],l3:[.30,-.12,.42],l4:[.44,-.13,.18]};
 const Q=(...k)=>k.map(n=>P[n]);
 for(const s of[-1,1]){
  // dark bed under every plate
  for(const q of[Q('C','F','f2','c2'),Q('c2','f2','b2','t2'),Q('F','N','b1','f2'),Q('f2','b1','b2'),Q('t2','b2','t'),Q('b2','e2','t'),Q('t','e2','k1'),Q('e2','e3','k1'),Q('k1','e3','l4','k2'),Q('l4','l2','k2'),Q('N','T','s1','e1'),Q('N','e1','b1'),Q('e1','s1','l3','e4'),Q('e4','l3','l4','e3'),Q('T','U','l1','s2','s1'),Q('s1','s2','l3'),Q('s2','l1','l2','l3'),Q('l3','l2','l4')]){
   bedface(bed,pair(q,s),0x120c0f);
  }
  const plate=(q,h,cap,lip,o={})=>panel(o.iron?g:f,pair([...q].reverse(),s),{h,cap,lip,side:0x16090c,...o});
  plate(Q('C','F','f2','c2'),.022,RED,LIP);plate(Q('c2','f2','b2','t2'),.030,IRON,STEEL,{iron:1});plate(Q('F','N','b1','f2'),.018,DEEP,0x9b4a44);
  plate(Q('t2','b2','t'),.024,DEEP,0x9b4a44);plate(Q('t','e2','k1'),.020,IRON,STEEL,{iron:1});plate(Q('k1','e3','l4','k2'),.026,RED,LIP);plate(Q('l4','l2','k2'),.018,IRON,STEEL,{iron:1});
  plate(Q('N','T','s1','e1'),.024,RED,LIP);plate(Q('e1','s1','l3','e4'),.016,DEEP,0x9b4a44);plate(Q('e4','l3','l4','e3'),.012,IRON,STEEL,{iron:1});
  plate(Q('T','U','l1','s2','s1'),.020,IRON,STEEL,{iron:1});plate(Q('s2','l1','l2','l3'),.026,DEEP,LIP);
  // brow: a heavy blade over the eye, the thing that makes it angry
  const top=pair([[.045,.105,.47],[.10,.215,.40],[.50,.44,.10],[.66,.42,-.04],[.47,.275,.20],[.13,.095,.475]],s);panel(g,[...top].reverse(),{h:.045,deep:.05,bevel:.012,cap:0x241d22,lip:0xa2604e,side:0x120b0e,gap:0});
  // nostrils and the vents along the snout
  for(const [a,b]of[[[.055,-.215,.735],[.12,-.235,.70]],[[.21,.06,.375],[.33,.035,.29]],[[.50,-.02,.105],[.555,-.17,.02]]])seams.push({points:[V(s*a[0],a[1],a[2]),V(s*b[0],b[1],b[2])],width:.9});
  seams.push({points:[V(s*.012,.31,.20),V(s*.012,.07,.475),V(s*.012,-.14,.735)],width:.8});
  seams.push({points:[V(s*.30,.505,-.13),V(s*.235,.305,.175),V(s*.115,.15,.405)],width:.55});
 }
 head.add(bed.mesh(metal),f.mesh(mask),g.mesh(metal));
 // ---- horns. A black sun: it wears the rays of the star it ate.
 const h=new Forge(1.6),k2=new Forge(1.6),edge=[],ruby=[0xb01624,0x4a0710,0x5e0912,0x8a0c1c],bone=[0x57505a,0x2b262d,0x1a161b,0x7a7078];
 // A cleaved blade: broad at the root, a hard ridge down its face, hooked tip.
 const ray=(q,a,b,w,hook,cols,lit)=>{
  const d=b.clone().sub(a),L=d.length();d.normalize();const x=d.clone().cross(V(0,0,1)).normalize(),z=x.clone().cross(d).normalize(),keys=[[0,.55,.9],[.10,1,1],[.30,.86,.92],[.55,.60,.66],[.80,.30,.36],[1,.004,.004]];
  const at=(u,p,r)=>a.clone().addScaledVector(d,u*L).addScaledVector(x,(p+hook*u*u)*w).addScaledVector(z,r*w-u*u*w*1.3);
  const R=keys.map(([u,p,r])=>[at(u,0,r*.62),at(u,p,.02),at(u,0,-r*.5),at(u,-p*.8,.02)]);
  q.loft(R,{col:(l,i)=>hex(cols[i<0?0:i%4]).multiplyScalar(.78+.30*((l*3+i)%4)/4)});
  if(lit)edge.push({points:keys.slice(1).map(([u,p])=>at(u,p*Math.sign(hook||1)*(Math.sign(hook||1)>0?1:.8),.05)),width:1,color:0xff5a20});
 };
 const H=[[[.15,.46,-.12],[.34,1.24,-.40],.120,ruby],[[.40,.45,-.14],[.98,1.10,-.46],.135,bone],[[.57,.27,-.14],[1.34,.62,-.44],.125,ruby],[[.58,.02,-.12],[1.16,.02,-.34],.088,bone],[[.53,-.20,-.08],[.98,-.52,-.18],.075,ruby]];
 for(const s of[-1,1])H.slice(0,crown>1?5:crown?3:2).forEach(([a,b,w,col])=>ray(col===bone?k2:h,V(a[0]*s,a[1],a[2]),V(b[0]*s,b[1],b[2]),w,s*.9,s>0?col:[col[0],col[3],col[2],col[1]],col===ruby));
 ray(h,V(0,.47,-.04),V(0,.98,-.26),.080,0,ruby,false);ray(h,V(0,.34,.17),V(0,.56,.06),.048,0,ruby,false);
 const gem=alloy({roughness:.24,metalness:.42,envMap:env,envMapIntensity:.55,emissive:0x5a0310,emissiveIntensity:.45,fog:false},{rim:0xff3a30,rimPower:.32,rimWidth:2.6,rimDir:[0,.4,.2]});
 head.add(h.mesh(gem),k2.mesh(metal));
 // ---- eyes
 const e=new Forge();for(const s of[-1,1]){const q=pair([[.125,.062,.425],[.445,.205,.185],[.425,.085,.20],[.215,-.018,.375]],s);const p=[...q].reverse();e.tri(p[0],p[1],p[2],0xffc21f);e.tri(p[0],p[2],p[3],0xff8a08)}
 const iris=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false,side:T.DoubleSide}),lens=e.mesh(iris);head.add(lens);
 const stare=[-1,1].map(s=>{const o=halo(0xff9a18,.50,.6,{x:1.5,y:.8});o.position.set(s*.30,.08,.42);head.add(o);return o});
 // ---- jaws: the lower one splits down the middle when it means it
 const tooth=(k,x,y,z,l,w,dir,lean=0)=>{const n=4,r=Array.from({length:n},(_,i)=>V(x+Math.cos(i/n*TAU)*w,y,z+Math.sin(i/n*TAU)*w));k.loft([dir>0?r.reverse():r,Array.from({length:n},()=>V(x+lean,y+l*dir,z+.02))],{capA:false,capB:false,col:(_,i)=>hex(0xe2c39a).multiplyScalar(.5+.3*(i%3))})};
 const up=new Forge(2);for(const s of[-1,1])for(const [x,z,l,w]of[[.05,.67,.10,.020],[.135,.62,.21,.032],[.21,.51,.12,.024],[.265,.42,.10,.022],[.315,.34,.085,.02],[.355,.26,.07,.018]])tooth(up,s*x,-.33,z,l,w,-1,-s*.012);
 head.add(up.mesh(metal));
 const jaws=[-1,1].map(s=>{
  const j=new T.Group(),k=new Forge(1.5),d=new Forge(1.5),t=new Forge(2);j.position.set(0,-.30,.02);
  const J={a:[.012,-.10,.60],b:[.012,-.30,.52],c:[.13,-.08,.54],d:[.145,-.27,.44],e:[.40,-.03,.10],f:[.36,-.27,.06],g:[.46,.10,-.10],h:[.44,-.16,-.14]},q=(...n)=>n.map(i=>J[i]);
  for(const p of[q('a','b','d','c'),q('c','d','f','e'),q('e','f','h','g')]){bedface(d,pair(p,s),0x120c0f)}
  panel(k,pair(q('a','b','d','c').reverse(),s),{h:.026,cap:DEEP,lip:LIP,side:0x16090c});panel(k,pair(q('c','d','f','e').reverse(),s),{h:.030,cap:RED,lip:LIP,side:0x16090c});panel(d,pair(q('e','f','h','g').reverse(),s),{h:.02,cap:IRON,lip:STEEL});
  horn(k,V(s*.05,-.28,.50),V(s*.06,-.36,.52),V(s*.05,-.42,.50),V(s*.04,-.54,.40),.045,ember,6,.8);horn(k,V(s*.27,-.26,.24),V(s*.32,-.34,.22),V(s*.34,-.42,.16),V(s*.36,-.54,.04),.04,[0x4a4148,0x2b252b,0x191519,0x6a5a60],6,.8);
  for(const [x,z,l,w]of[[.06,.55,.17,.026],[.13,.50,.11,.022],[.20,.40,.13,.022],[.265,.29,.09,.02],[.32,.19,.075,.018]])tooth(t,s*x,-.06,z,l,w,1,-s*.01);
  j.add(d.mesh(metal),k.mesh(mask),t.mesh(metal));j.add(neon([{points:[V(s*.03,-.31,.525),V(s*.155,-.285,.45),V(s*.37,-.285,.07)],width:.8}],{width:.026,core:.3,power:.8,color:0xff5a18}));head.add(j);return {j,s};
 });
 // ---- the furnace: burning rings down the throat
 const t=new Forge(),cols=[0x5a0f04,0xc23406,0xff7a14,0xffc04a,0xfff0c0],rr=[[.36,.20,.12],[.30,.17,-.02],[.225,.135,-.14],[.14,.09,-.24],[.06,.04,-.30]];
 for(let i=0;i<rr.length-1;i++)for(let k=0;k<18;k++){const a=k/18*TAU,b=(k+1)/18*TAU,A=(r,q)=>V(Math.cos(q)*r[0],-.44+Math.sin(q)*r[1],r[2]);t.face([A(rr[i],a),A(rr[i],b),A(rr[i+1],b),A(rr[i+1],a)],hex(cols[i+(k%3===0?0:1)]).multiplyScalar(k%3===0?.75:1))}
 t.face(Array.from({length:18},(_,k)=>V(Math.cos(k/18*TAU)*.062,-.44+Math.sin(k/18*TAU)*.042,-.295)),0xfff6d8);
 head.add(t.mesh(hot));
 const breath=halo(0xff7a1a,1.15,.9);breath.position.set(0,-.42,.42);head.add(breath);
 const veins=neon(seams,{width:.028,core:.36,power:.85,color:0xff6a1c}),rays=neon(edge,{width:.034,core:.28,power:.85});head.add(veins,rays);
 const gape=new T.Object3D();gape.position.set(0,-.42,.40);head.add(gape);
 return {head,gem,jaws,iris,stare,hot,breath,veins,rays,gape,metal,mask,
  // open 0..1, light 0..1+, wake 0..1
  live({open,light,wake=1,flash=0,rage=0,t=0,flicker=1}){
   jaws.forEach(({j,s})=>{j.rotation.set(.10+open*.62,s*open*.10,s*open*.30);j.position.x=s*open*.045});
   const b=wake*flicker*(.62+light*.9+flash*.3);hot.color.setRGB(Math.min(1.3,b*1.1),Math.min(1.15,b*(.80+light*.2)),Math.min(1,b*(.62+light*.35)));
   breath.power(wake*(.22+open*.35+light*1.25));veins.power(wake*(.62+light*.7+rage*.2+flash*.3)*flicker);rays.power(wake*(.55+light*.9+.12*Math.sin(t*2.2+seed)+flash*.4)*flicker);
   iris.color.setRGB(Math.min(1.15,wake*(1+light*.25)),Math.min(1.1,wake*(1+light*.1-rage*.14)),wake*(.9+flash*2));stare.forEach(o=>o.power(wake*(.65+light*.9+flash)));
   gem.emissiveIntensity=.35+light*.55+flash*.5+rage*.15;
   for(const [m,g]of[[metal,.3],[mask,.16]]){m.emissive.setRGB(1,g+.05,g*.35);m.emissiveIntensity=flash*.13+light*.025+rage*.03}
  }};
}
// The neck: the same live vertebrae the classic serpent is made of.
export function neck({env,count=16,fins=true}){
 const mat=alloy({plate:brushed(4),envMap:env,envMapIntensity:.62,roughness:.92,metalness:.6,fog:false},{rim:0xff4a3c,rimPower:.34,rimWidth:2.6,rimDir:[0,.8,-.1]}),fire=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false,side:T.DoubleSide});
 const group=new T.Group(),kinds=[vertebra(0),vertebra(1)],mk=(g,m,n)=>{const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;group.add(o);return o};
 const plates=kinds.map(([g])=>mk(g,mat,count)),fires=kinds.map(([,g])=>mk(g,fire,count)),blades=fins?mk(spine(),mat,count):null;
 const m4=new T.Matrix4(),X=V(),Y=V(),Z=V(),P=V(),tint=new T.Color();for(let i=0;i<count;i++){const k=.8+.36*((i*7)%5)/5;plates.forEach(m=>m.setColorAt(i,tint.setScalar(k)));blades?.setColorAt(i,tint.setScalar(k))}
 return {group,mat,fire,set(curve,r0,r1,{up=V(0,1,.2),shed=0,from=.02}={}){
  const n=[0,0];for(let i=0;i<count;i++){const u=clamp(from+(i+.2)/count*(1-from),0,1),k=i&1;curve.getPoint(u,P);curve.getTangent(u,Z).multiplyScalar(-1);X.crossVectors(up,Z).normalize();Y.crossVectors(Z,X).normalize();
   const r=mix(r0,r1,u),d=Math.max(0,shed-u*.8);if(d){P.x+=Math.sin(i*2.4)*d*.9;P.y+=Math.cos(i*1.7)*d*.5-d*d*.7;P.z+=Math.sin(i*3.1)*d*.6;X.applyAxisAngle(Z,d*(k?2:-2));Y.applyAxisAngle(Z,d*(k?2:-2))}
   m4.makeBasis(X.clone().multiplyScalar(r),Y.clone().multiplyScalar(r),Z.clone().multiplyScalar(r)).setPosition(P);plates[k].setMatrixAt(n[k],m4);fires[k].setMatrixAt(n[k],m4);n[k]++;
   if(blades){const h=r*(k?.6:.95);m4.makeBasis(X.clone().multiplyScalar(r*.9),Y.clone().multiplyScalar(h),Z.clone().multiplyScalar(h)).setPosition(P.addScaledVector(Y,r*.8));blades.setMatrixAt(i,m4)}}
  plates.forEach((o,k)=>{o.count=fires[k].count=n[k];o.instanceMatrix.needsUpdate=fires[k].instanceMatrix.needsUpdate=true});if(blades)blades.instanceMatrix.needsUpdate=true;
 }};
}
export async function build({env,low}){
 const group=new T.Group(),D=dragon({env}),N=neck({env,count:20});await rest();
 group.add(D.head,N.group);
 const pts=[[0,-.02,-.30],[.10,.02,-.62],[.62,.10,-1.05],[1.10,-.22,-1.55],[.98,-.86,-1.95],[.30,-1.42,-2.3],[-.6,-1.9,-2.7]].map(p=>V(...p)),seat=pts.map(p=>p.clone()),curve=new T.CatmullRomCurve3(pts,false,'centripetal');
 const sparks=motes(70,{size:[2.4,2.4,1.4],color:0xff5a18,color2:0xffc060,px:.06,speed:.7,seed:5,power:.9});group.add(sparks);
 const flare=halo(0xffa050,4.4,1);flare.position.z=.6;group.add(flare);const A=V(),B=V();
 return {group,fit:1.0,low:-1.25,frame(s){
  const {t,arrive:k,flash,thump,heat,rage,act}=s,m=s.motion?1:0,d=s.dead,H=D.head;sparks.tick(t);H.visible=!s.shed;
  const rise=out(.04,.62,k),roar=ease(.60,.76,k)*(1-ease(.92,1,k)),look=s.look?.[0]||0;
  const q=now(act),g=gather(act),spit=act&&(act.kind==='meteor'||act.kind==='starEater'&&q&&!q.burn);
  const W=swing(act,null,{draw:.75,snap:.16,rest:.40});
  // which way the head is thrown: at the lane it is burning, or at you
  let aim=0,sum=.0001;if(act)for(const e of act.strikes)if(e.aim){const w=Math.max(0,1-Math.abs(e.to)/(e.to>0?1.1:.5));for(const i of e.aim){aim+=(i-1)*w;sum+=w}}
  const side=mix(look,aim/sum,clamp(sum*1.4)*.85),wind=W.wind*(1-W.blow),blow=W.blow;
  H.position.set(side*(.10*wind+.20*blow)+m*.03*Math.sin(t*.7),.02+(1-rise)*-2.6+.20*wind-.16*blow+roar*.12+m*.035*Math.sin(t*1.15),-.45*wind+1.25*blow+roar*.5-flash*.10);
  H.rotation.set(.16-.34*wind+.24*blow-roar*.28-(1-rise)*.5+flash*-.07+m*.03*Math.sin(t*.93),side*(.42+.16*blow)+m*.05*Math.sin(t*.61),-side*.10*(1+wind)+m*.03*Math.sin(t*.47),'YXZ');
  H.scale.setScalar(.86*(1+thump*.012));
  const burning=act?act.strikes.some(e=>e.to<.10&&-e.to<.34):0;
  const open=clamp(.16+heat*.10+rage*.08+m*.03*Math.sin(t*1.6)+roar*.8+wind*.34+(burning?1:0)*.55+blow*.35),light=clamp(g*.55+wind*.45+(burning?.9:0)+roar*.9,0,1.5);
  pts.forEach((p,i)=>{const u=i/(pts.length-1),e=seat[i],f=(1-u)**2;p.set(e.x+m*.05*Math.sin(t*1.1-u*5)*u+H.position.x*f,e.y+m*.05*Math.cos(t*.9-u*4)*u+H.position.y*f-(1-rise)*u*1.5,e.z+H.position.z*f)});
  N.set(curve,.20,.40,{shed:d!=null?d:0});
  if(d!=null){const v=Math.max(0,1-d*1.4);D.live({open:.9*Math.exp(-d*.6),light:v*1.4,wake:v,t,flicker:.6+.4*(Math.sin(t*40)>0)});N.fire.color.setScalar(v);H.position.y-=d*d*.8;H.position.z+=d*.3;H.rotation.x+=d*.5;H.rotation.z+=d*.7;flare.power((s.shed?.6:1.25)*Math.exp(-d*2.6));return}
  flare.power(0);const wake=ease(.30,.56,k);D.live({open,light,wake,flash,rage,t,flicker:s.phase>2?.82+.18*Math.sin(t*23):1});N.fire.color.setScalar(wake*(.8+.14*Math.sin(t*3)+light*.4));
  if(act)breathe(s,[D.gape],()=>0);
 }};
}

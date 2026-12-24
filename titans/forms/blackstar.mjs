// NULLSTAR, the first form: the Black Star. The horizon has grown a face. Eight
// blades of dead light stand round a mask of void glass, and three of them are
// for you.
import {T,V,PI,TAU,clamp,mix,ease,out,back,rng,hex,Forge,alloy,brushed,neon,halo,motes,burst,panel,bedface,pair,ngon,rest} from '../kit.mjs';
import {swing,gather,land,now} from '../fury.mjs';
import {lance,tide} from '../lance.mjs';
import {well,spiral} from '../nullstar.mjs';

export const VOID=0x07080f,NIGHT=0x12152a,EDGE=0x86b8ff,BLOOD=0xff2a50,PALE=0xe6ecf8;
export function glass(env,wrath=false){const rim=wrath?0xff5a72:0x7aa8ff;return {
 shard:alloy({roughness:.13,metalness:.72,envMap:env,envMapIntensity:.95,color:0xc8ccd8,emissive:wrath?0x2a0612:0x0a1230,emissiveIntensity:.3,fog:false},{rim,rimPower:.42,rimWidth:3.0,rimDir:[0,.5,.2]}),
 plate:alloy({plate:brushed(4),envMap:env,envMapIntensity:.9,roughness:.55,metalness:.85,fog:false},{rim,rimPower:.30,rimWidth:2.6,rimDir:[-.2,.8,.1]}),
 bone:alloy({plate:brushed(9),envMap:env,envMapIntensity:.45,roughness:.8,metalness:.08,fog:false},{rim,rimPower:.30,rimWidth:2.2,rimDir:[0,.8,.1]})}}
// One blade, root at the origin, point along +y.
export function blade(M,{L=.9,w=.13,red=true}={}){
 const g=new T.Group(),f=new Forge(1.3),lines=[],keys=[[0,.42,.5],[.08,.80,.8],[.22,1,1],[.45,.74,.78],[.75,.36,.42],[1,.01,.01]],R=keys.map(([u,p,d])=>[V(p*w,u*L,0),V(0,u*L,d*w*.75),V(-p*w,u*L,0),V(0,u*L,-d*w*.6)].reverse());
 f.loft(R,{col:(l,i)=>hex([0x2c3350,0x0a0c16,0x181c2e,0x515c80][i<0?0:i%4]).multiplyScalar(.75+.4*((l*3+i)%4)/4)});g.add(f.mesh(M.shard));
 for(const s of[-1,1])lines.push({points:keys.map(([u,p])=>V(s*p*w*1.01,u*L,0)),width:1,color:EDGE});if(red)lines.push({points:[.16,.34,.55,.80].map(u=>V((u*37%1-.5)*w*.18,u*L,w*.74*(u<.22?1:1-(u-.22)*1.05))),width:.8,color:BLOOD});
 const edge=neon(lines,{width:.026,core:.34,power:.9});g.add(edge);g.edge=edge;
 const h=new Forge(2);h.box(0,-.01,0,w*1.5,.10,w*1.35,{bevel:.018,side:0x1b2036,cap:0x3a4364,lip:0x8ea2d0});h.box(0,.055,0,w*1.05,.06,w*1.0,{bevel:.014,side:0x141828,cap:0x2a3150,lip:0x6f83b4});g.add(h.mesh(M.plate));return g;
}
// The face. Void glass over pale bone, split by something that got out.
function mask(M){
 const head=new T.Group(),bed=new Forge(1.4),f=new Forge(1.5),b=new Forge(1.5),L=[];
 const P={a:[0,.50,.06],b:[.20,.40,.05],c:[.40,.28,-.08],d:[.46,.04,-.12],e:[.36,-.18,-.06],f:[.18,-.42,.06],g:[0,-.58,.12],h:[0,.24,.20],i:[.12,.18,.19],j:[.33,.20,.03],k:[.31,.05,.055],l:[.09,-.02,.185],m:[0,.02,.235],n:[0,-.22,.225],o:[.13,-.16,.165],p:[.10,-.38,.14]},Q=(...n)=>n.map(x=>P[x]);
 for(const s of[-1,1]){
  for(const q of[Q('a','h','i','b'),Q('b','i','j','c'),Q('c','j','k','d'),Q('h','m','l','i'),Q('i','l','k','j'),Q('m','n','o','l'),Q('l','o','e','d','k'),Q('o','p','f','e'),Q('n','g','f','p','o')])bedface(bed,pair(q,s),0x05060c);
  const plate=(q,h,cap,lip,F=f)=>panel(F,pair(q,s),{h,cap,lip,side:0x080a14});
  plate(Q('a','h','i','b'),.03,s>0?PALE:NIGHT,EDGE,s>0?b:f);plate(Q('b','i','j','c'),.024,s>0?0xc9d3e8:0x141a34,EDGE,s>0?b:f);plate(Q('c','j','k','d'),.018,NIGHT,0x6f8fd0);
  plate(Q('h','m','l','i'),.014,0x10142a,0x6f8fd0);plate(Q('m','n','o','l'),.024,s>0?PALE:NIGHT,EDGE,s>0?b:f);plate(Q('l','o','e','d','k'),.022,s>0?0xb7c3dd:0x14172b,EDGE,s>0?b:f);
  plate(Q('o','p','f','e'),.018,s>0?0xa2afcc:0x10142a,0x6f8fd0,s>0?b:f);plate(Q('n','g','f','p','o'),.026,s>0?0xd4ddef:0x10131f,EDGE,s>0?b:f);
  panel(f,pair([[.02,.10,.27],[.03,.20,.245],[.33,.32,.07],[.45,.25,-.03],[.32,.17,.09]],s),{h:.045,deep:.05,bevel:.012,cap:0x0e1226,lip:EDGE,side:0x05060c,gap:0});
  L.push({points:[V(s*.32,.045,.095),V(s*.20,-.14,.175),V(s*.15,-.34,.155)],width:.7,color:s>0?0x5f94ff:BLOOD});
 }
 head.add(bed.mesh(M.plate),f.mesh(M.shard),b.mesh(M.bone));
 // the crack: from the crown, past the brow, out through the jaw
 L.push({points:[V(.015,.49,.105),V(-.02,.36,.17),V(.018,.25,.245),V(-.012,.12,.275),V(.02,.0,.29),V(-.018,-.14,.275),V(.012,-.30,.235),V(-.004,-.56,.165)],width:1.5,color:BLOOD});
 const e=new Forge();for(const s of[-1,1]){const q=[[.060,.040,.245],[.355,.185,.050],[.300,.070,.090],[.120,-.008,.205]];const p=pair(q,s),flip=s<0?p:[...p].reverse(),z=flip;for(const [a,b,c]of[[0,1,2],[0,2,3]]){e.tri(z[a],z[b],z[c],0xffffff);e.tri(z[c],z[b],z[a],0xffffff)}}
 const iris=new T.MeshBasicMaterial({color:0xbfe0ff,toneMapped:false,fog:false});head.add(e.mesh(iris));
 const stare=[-1,1].map(s=>{const o=halo(0x7ab4ff,.46,.7,{x:1.6,y:.7});o.position.set(s*.20,.08,.28);head.add(o);return o});
 const lines=neon(L,{width:.026,core:.36,power:1});head.add(lines);
 // the red spiral still burns, now behind the brow
 const third=spiral({arms:5,tint:[.95,.08,.24],core:[1,.62,.66],twist:6.2,size:.17,order:18,fine:1});third.position.set(0,.335,.235);head.add(third);const ember=halo(BLOOD,.42,.8);ember.position.set(0,.335,.26);head.add(ember);
 const gem=new T.Object3D();gem.position.set(0,.335,.27);head.add(gem);
 return {head,iris,stare,lines,third,ember,gem};
}
export async function build({env,low}){
 const group=new T.Group(),M=glass(env),rig=new T.Group();group.add(rig);
 const W=well(.60),back0=new T.Group();back0.position.z=-.46;W.hole.scale.z=.34;back0.add(W.hole,W.near,W.wide,W.photon);rig.add(back0);await rest();
 const F=mask(M);F.head.position.z=.14;rig.add(F.head);await rest();
 // ---- the ring the blades ride on
 const hub=new T.Group();hub.position.z=-.10;rig.add(hub);{const f=new Forge(1.5);f.frame(ngon(16,.70,PI/16),ngon(16,.60,PI/16),-.08,.06,{bevel:.022,cap:0x2a3150,lip:0x8ea2d0,side:0x12162a,wall:0x0a0c18});for(let i=0;i<8;i++){const a=i*PI/4+PI/8;f.at(Math.cos(a)*.65,Math.sin(a)*.65,.05,0,0,a);f.box(0,0,0,.10,.16,.06,{bevel:.016,side:0x12162a,cap:0x3a4364,lip:0x9fb6e8})}f.at();hub.add(f.mesh(M.plate))}
 const band=neon([{points:Array.from({length:49},(_,i)=>V(Math.cos(i/48*TAU)*.605,Math.sin(i/48*TAU)*.605,.075))}],{width:.032,core:.3,power:1,color:EDGE});hub.add(band);
 const N=8,blades=Array.from({length:N},(_,i)=>{const long=i%2===0,b=blade(M,{L:long?.86:.60,w:long?.125:.10,red:true}),a=PI/2-i*TAU/N;rig.add(b);return {b,a,long,i}});await rest();
 // the three that answer the row: lower left, straight down, lower right
 const LANE=[5,4,3];const sparks=motes(low?50:110,{size:[3.4,3.4,1.2],color:0x9cc4ff,color2:0xff8aa8,px:.05,speed:.7,mode:2,seed:8,power:1});sparks.rotation.x=PI/2;group.add(sparks);
 const nova=halo(0xcfe2ff,5.6,1),nova2=halo(0xff6a8a,3,1);group.add(nova,nova2);
 const Y=V(0,1,0),A=V(),B=V(),qa=new T.Quaternion(),qb=new T.Quaternion(),X=V(),Zz=V(),mx=new T.Matrix4();
 const point=(dir,out)=>{Zz.set(0,0,1).addScaledVector(dir,-dir.z).normalize();X.copy(dir).cross(Zz).normalize();return out.setFromRotationMatrix(mx.makeBasis(X,dir,Zz))};
 return {group,fit:.82,low:-1.35,frame(s){
  const {t,arrive:k,flash,thump,heat,rage,act,phase}=s,m=s.motion?1:0,d=s.dead,look=s.look?.[0]||0,T0=m?t:0;sparks.tick(T0);
  for(const o of[W.near,W.wide]){o.material.uniforms.time.value=T0;o.material.uniforms.charge.value=heat+thump*.16+flash*.5}F.third.material.uniforms.time.value=T0*(.8+rage);
  const g=gather(act),pull=act&&act.kind==='pull'?1:0,first=now(act),drag=pull&&first?ease(0,1,1-clamp(first.to/(act.beat*2.2))):0,snapd=pull&&act.strikes.some(e=>e.to<=0&&e.to>-.4)?1-ease(0,.4,Math.min(...act.strikes.filter(e=>e.to<=0).map(e=>-e.to))):0;
  const ray=act&&(act.kind==='gaze'||act.kind==='split'||act.kind==='signal');
  const S=[0,1,2].map(i=>swing(act&&!ray?act:null,i,{draw:.64,snap:.14,rest:.46})),all=swing(act,null,{draw:.7,snap:.12,rest:.4}),wind=all.wind*(1-all.blow),blow=all.blow;
  if(d!=null){const c=ease(0,.62,d),v=Math.max(0,1-d*1.2);nova.power(d<.62?c*.8:Math.max(0,1.15*Math.exp(-(d-.62)*1.35)));nova2.power(d<.62?c*1.6:1.2*Math.exp(-(d-.62)*1.1));rig.scale.setScalar(Math.max(.02,1-c*c*.97));rig.rotation.z=d*d*3;rig.visible=d<.66;F.lines.power(1+c);band.power(v);return}
  nova.power(0);nova2.power(0);rig.visible=true;rig.scale.setScalar(1);
  const born=back(.10,.48,k),wake=ease(.62,.80,k),fan=i=>back(.34+i*.035,.60+i*.035,k);
  rig.position.set(m*.03*Math.sin(t*.6),m*.035*Math.sin(t*1.05)+wind*.06-blow*.08,-.22*wind+.30*blow-flash*.05);rig.rotation.set(.05+wind*-.10+blow*.14+m*.03*Math.sin(t*.7),look*.22+m*.05*Math.sin(t*.43),m*.03*Math.sin(t*.37),'YXZ');
  back0.scale.setScalar(Math.max(.02,born)*(1+thump*.02+drag*.30+wind*.05));W.hole.material.uniforms.hurt.value=flash;W.hole.material.uniforms.charge.value=heat+drag;W.near.material.uniforms.power.value=.80*born+drag*.6;W.wide.material.uniforms.power.value=.42*born+drag*.4;W.photon.power((.9+.24*thump+heat*.5+drag*.6)*born);
  F.head.scale.setScalar(Math.max(.02,back(.40,.70,k)));F.head.rotation.set(.06-wind*.16+blow*.18+m*.02*Math.sin(t*.9),look*.20,-look*.05,'YXZ');F.head.position.set(look*.03,0,.14+blow*.14);
  const lit=clamp(g*.4+wind*.6+blow*.8);F.iris.color.setRGB(wake*(.70+rage*.3+lit*.15),wake*(.88-rage*.25),wake*1.1);F.stare.forEach(h=>h.power(wake*(.65+lit*.9+flash)));F.lines.power(wake*(.8+lit*.8+thump*.2+rage*.3)*(phase>2?.82+.18*Math.sin(t*21):1));F.third.material.uniforms.power.value=wake*(.8+lit*.9+(ray?g:0));F.ember.power(wake*(.35+.15*thump+lit*.8+(ray?g*.9:0)));F.third.rotation.z=T0*.3;
  const turn=m*.10*Math.sin(t*.31)+(pull?drag*1.2:0);hub.rotation.z=turn*.6+(1-born)*2;hub.scale.setScalar(Math.max(.02,born));band.power((.8+.3*thump+lit*.6)*born);
  group.updateMatrixWorld();
  blades.forEach(({b,a,long,i})=>{
   const lane=LANE.indexOf(i),q=lane<0?{wind:0,blow:0}:S[lane],w=q.wind*(1-q.blow),ang=a+(lane<0||!w&&!q.blow?turn:turn*(1-q.wind)*(1-q.blow)),o=fan(i),ph=i*1.7;
   const seat=.60+.035*thump+m*.02*Math.sin(t*1.7+ph)-w*.16+(1-o)*-.5-drag*.26+snapd*-.10+(long?0:.02);
   A.set(Math.cos(ang),Math.sin(ang),0);b.position.copy(A).multiplyScalar(seat);b.position.z=-.06+(lane<0?0:w*.10);
   // a drawn blade tips toward you; a loosed one leaves the ring altogether
   B.copy(A);B.z+=.05+m*.06*Math.sin(t*.9+ph)+wind*.22+drag*.7+(lane>=0?w*.5:0);point(B.normalize(),qa);b.quaternion.copy(qa);
   if(q.blow>0&&act){s.reach(lane,1.7,B);rig.worldToLocal(group.localToWorld(B));const dir=X.clone().copy(B).sub(b.position).normalize(),L=long?.86:.60;B.addScaledVector(dir,-L*1.30+.06);point(dir,qb);b.position.lerp(B,q.blow);b.quaternion.slerp(qb,Math.min(1,q.blow*1.6))}
   b.scale.setScalar(Math.max(.02,o)*(1+q.blow*.30));b.edge.power(o*(.70+.25*Math.sin(t*2.2+ph)*m+lit*.6+(lane<0?0:q.wind*.9+q.blow*1.1)+thump*.2));
  });M.shard.emissiveIntensity=.3+lit*.9+flash*1.2;for(const x of[M.plate,M.bone]){x.emissive.setRGB(.5,.7,1);x.emissiveIntensity=flash*.16}
  if(act){
   if(ray){lance(s,F.gem)}else s.from(blades[LANE[act.strikes.find(e=>!e.done)?.aim?.[0]??1]].b,V(0,.6,0));
   if(pull)tide(s,drag,group);
   land(s,{color:pull?0xa8c8ff:ray?0xff4a6e:0x8ab8ff,size:act.size*(pull?3.6:2.6)});
  }
 }};
}

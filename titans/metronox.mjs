// METRONOX, the Clockwork Heart. A crenellated bronze wheel the size of a
// keep, keeping its own time through the storm it was built to outlast.
import {T,V,PI,TAU,clamp,mix,ease,out,back,rng,hex,Forge,sector,alloy,brushed,plating,studio,neon,halo,motes,mist,burst,noiseField,dataMap,normals,once,rest} from './kit.mjs';
import {swing,gather,land} from './fury.mjs';
import {runway,sky,fbm,aboveGround} from './land.mjs';
import {stone} from './kit.mjs';

const BR=[0x9a7850,0x8a6a44,0xa8865c,0x7a5a38],ST=[0x6d727b,0x5a5f68,0x7d828b],DK=0x2a2521,CY=0x28d8ff;
export function wheel(f,r0,r1,teeth,h,w,z,{cap,side,lip,spokes=0,skew=0,bevel=.012,hub=0}={}){
 const n=6,P=(r,a)=>[Math.cos(a)*r,Math.sin(a)*r];
 for(let i=0;i<teeth;i++){
  const a=i/teeth*TAU,b=(i+1)/teeth*TAU,m=(a+b)/2,q=(b-a)*.5*w;
  sector(f,r0,r1,a-.002,b+.002,-z,z,2,{bevel,cap,side,lip});
  const tp=[P(r1-.01,m-q),P(r1-.01,m+q),P(r1+h,m+q*.62+skew),P(r1+h,m-q*.62+skew)];f.extrude([tp[0],tp[3],tp[2],tp[1]].reverse(),-z*.82,z*.82,{bevel:bevel*.7,cap,side,lip});
 }
 for(let i=0;i<spokes;i++){const a=i/spokes*TAU+.2,c=Math.cos(a),s=Math.sin(a),x=-s,y=c,t=(r1-r0)*.42;f.extrude([[c*hub+x*t*1.5,s*hub+y*t*1.5],[c*hub-x*t*1.5,s*hub-y*t*1.5],[c*r0*1.02-x*t*.8,s*r0*1.02-y*t*.8],[c*r0*1.02+x*t*.8,s*r0*1.02+y*t*.8]],-z*.6,z*.6,{bevel:bevel*.6,cap,side,lip})}
}
export async function create({renderer,low}){
 const rt=studio(renderer,{sky:0x243246,ground:0x0a0c12,power:1.0,blur:.03,panels:[[0xffe2b8,7,[-.7,1,.45],3.4,2.6],[0xdce8ff,4,[.7,.9,.4],2.4,3.4],[0x3fd4ff,3.2,[-1,-.1,.2],1.4,6],[0x3fb4ff,2.6,[1,.0,-.2],2,6],[0xffc88a,2.0,[.1,-.5,.9],9,1.2],[0xffffff,1.3,[0,.25,1],7,.5]]});
 const env=rt.texture,boss=new T.Group(),body=new T.Group();boss.add(body);
 const hammered=once('bronze',()=>{const n=512,a=noiseField(n,6,7,8),b=noiseField(n,28,4,15),h=new Float32Array(n*n);const r=rng(3);for(let i=0;i<h.length;i++)h[i]=a[i]*.22+b[i]*.08;for(let k=0;k<26;k++){const v=r()<.5,q=(r()*n)|0,s=(r()*n)|0,l=(60+r()*150)|0;for(let i=0;i<l;i++)for(let w=0;w<2;w++){const x=v?(q+w)%n:(s+i)%n,y=v?(s+i)%n:(q+w)%n;h[y*n+x]-=.13}}
  return {normalMap:normals(h,n,3),orm:dataMap(n,(x,y,i)=>[1,clamp(.36+.20*(a[i]-.35)+.22*(b[i]-.5)),clamp(1.0-.2*(a[i]-.4))]),map:dataMap(n,(x,y,i)=>{const k=.86+.24*(a[i]-.5)+.16*(b[i]-.5);return [k,k*mix(1,.96,a[i]),k*mix(1,.90,a[i])]},true)}});
 const metal=alloy({plate:hammered,envMap:env,envMapIntensity:1.15,roughness:.96,metalness:.95,fog:false},{rim:0x58c8ff,rimPower:.22,rimWidth:3,rimDir:[-.8,-.1,.1]});
 await rest();
 // ---- the keep: twelve merlons outside, a broken inner rampart
 const ring=new T.Group();body.add(ring);const blocks=[],r=rng(27);
 const COUNT=12;for(let i=0;i<COUNT;i++){
  const a=i/COUNT*TAU+.12,b=a+TAU/COUNT,g=new T.Group(),f=new Forge(1.5),steel=[0,1,2,8,9].includes(i),C=steel?ST:BR,c=C[i%C.length],mid=(a+b)/2;
  const cx=Math.cos(mid)*.9,cy=Math.sin(mid)*.9;f.at(-cx,-cy,0);const o=(k,l=1.5)=>({cap:hex(k),lip:hex(k).multiplyScalar(l),side:hex(k).multiplyScalar(.5)});
  sector(f,.815,.965,a,b-.006,-.15,.11,7,{bevel:.014,...o(c)});
  sector(f,.835,.905,a+.01,b-.016,.105,.150,7,{bevel:.012,...o(hex(c).multiplyScalar(1.12))});
  sector(f,.955,1.100+(i%3)*.012,a+.02,a+.02+(b-a)*(.60+.05*(i%2)),-.17,.150,5,{bevel:.018,...o(hex(c).multiplyScalar(1.05))});
  sector(f,.955,1.005,a+(b-a)*.6,b-.01,-.10,.05,3,{bevel:.012,...o(hex(c).multiplyScalar(.6))});
  if([0,1,2,3,10,11].includes(i))sector(f,.675,.825,a+.03,a+.03+(b-a)*.50,-.13,.135,4,{bevel:.016,...o(hex(c).multiplyScalar(1.02))});
  else if([4,8,9].includes(i))sector(f,.735,.825,a+.05,a+.05+(b-a)*.46,-.13,.12,4,{bevel:.014,...o(hex(c).multiplyScalar(.9))});
  for(const [rr,t]of[[.93,.16],[.93,.84],[1.07,.18]]){const q=mix(a,b,t);f.m.multiply(new T.Matrix4().makeRotationX(0));f.rod(V(Math.cos(q)*rr,Math.sin(q)*rr,.10),V(Math.cos(q)*rr,Math.sin(q)*rr,.128+(rr>1?.03:0)),.010,8,{col:hex(c).multiplyScalar(.7)})}
  g.position.set(cx,cy,0);g.add(f.mesh(metal));ring.add(g);blocks.push({g,p:g.position.clone(),mid,i});
 }
 const track=new Forge(1.5);for(let i=0;i<40;i++){const a=i/40*TAU;sector(track,.695,.735,a,a+TAU/40+.002,-.06,.035,1,{bevel:.006,cap:0x8a5a2c,lip:0xe0a868,side:0x3a2716});sector(track,.755,.812,a,a+TAU/40+.002,-.10,-.01,1,{bevel:.004,cap:0x2a221c,lip:0x57483a,side:0x1a1512})}
 const inner=track.mesh(metal);body.add(inner);
 const arc=(a,b,R=.748,z=.03)=>Array.from({length:61},(_,i)=>{const t=mix(a,b,i/60);return V(Math.cos(t)*R,Math.sin(t)*R,z)});
 const pulse=neon([{points:arc(1.05,4.72)}],{width:.046,core:.42,power:1,color:CY}),pulse2=neon([{points:arc(4.9,7.2)}],{width:.028,core:.4,power:.45,color:CY});body.add(pulse,pulse2);
 await rest();
 // ---- escapement and rotor
 const esc=new T.Group();body.add(esc);{const f=new Forge(1.8);wheel(f,.375,.425,18,.105,.42,.022,{cap:0x868b94,side:0x3a3d44,lip:0xc0c5ce,spokes:6,skew:.075,bevel:.006,hub:.10});for(let i=0;i<24;i++){const a=i/24*TAU;sector(f,.225,.255,a,a+TAU/24+.002,-.018,.018,1,{bevel:.004,cap:0x7a7f88,lip:0xb0b5be,side:0x34373e})}esc.add(f.mesh(metal));esc.position.z=-.06}
 const gear2=new T.Group();body.add(gear2);{const f=new Forge(1.8);wheel(f,.18,.245,14,.05,.5,.03,{cap:0x4a4038,side:0x1e1a17,lip:0x86725c,bevel:.006});gear2.add(f.mesh(metal));gear2.position.z=-.15}
 const rotor=new T.Group();body.add(rotor);{const f=new Forge(1.8);
  for(let i=0;i<3;i++){const a=PI/2+i*TAU/3;f.at(0,0,.05,0,0,a-PI/2);
   const L=.575,o=[[-.115,.09],[-.060,.17],[-.034,.30],[-.030,.46],[-.062,.53],[-.070,L],[-.045,L+.062],[0,L+.082],[.045,L+.062],[.070,L],[.062,.53],[.030,.46],[.034,.30],[.060,.17],[.115,.09]];
   f.extrude([...o].reverse(),-.028,.034,{bevel:.010,cap:0x9c784a,lip:0xe0be88,side:0x4a3420,backBevel:.008});
   f.extrude([[-.026,.185],[0,.255],[.026,.185]].reverse(),.030,.0355,{cap:0x0c0a09,side:0x0c0a09});
   for(const [R0,z,c]of[[.052,.060,0x6d727b],[.036,.085,0x9a9fa8],[.018,.100,0x4a4e56]])f.rod(V(0,L,.02),V(0,L,z),R0,20,{r2:R0*.92,col:c});}
  f.set(new T.Matrix4());
  for(const [R0,z,c]of[[.175,.085,0x8a5a2c],[.150,.115,0x3a3d44],[.128,.165,0x6d727b],[.108,.215,0xb08c5c],[.016,.224,0x1a1410]])f.rod(V(0,0,.0),V(0,0,z),R0,40,{r2:R0*.965,col:c});
  rotor.add(f.mesh(metal))}
 const lamps=[0,1,2].map(i=>{const a=PI/2+i*TAU/3,h=halo(CY,.26,.5);h.position.set(Math.cos(a)*.575,Math.sin(a)*.575,.18);rotor.add(h);return h});
 // ---- the pendulum. It keeps the boss's own time, and it comes down on yours.
 const arm=new T.Group();arm.position.z=.42;boss.add(arm);const bob=new T.Group();arm.add(bob);{const f=new Forge(1.8),r=new Forge(1.8);
  r.box(0,-.5,0,.075,1,.06,{bevel:.014,side:0x4a3018,cap:0xb8823c,lip:0xffd890});for(const x of[-.075,.075])r.box(x,-.5,0,.022,1,.03,{bevel:.006,side:0x2b2320,cap:0x6a5a4c});
  arm.rod=r.mesh(metal);arm.add(arm.rod);const h=new Forge(2);h.rod(V(0,0,-.05),V(0,0,.09),.13,20,{col:0xc89048});h.rod(V(0,0,.09),V(0,0,.12),.07,16,{col:0x3a2a1c});arm.add(h.mesh(metal));
  const o=[],i=[];for(let k=0;k<=18;k++){const a=PI*(1.06+.88*k/18);o.push([Math.cos(a)*.40,Math.sin(a)*.40+.12])}o.push([.30,.16],[.09,.10],[.08,.22],[-.08,.22],[-.09,.10],[-.30,.16]);
  f.extrude(o,-.05,.05,{bevel:.022,cap:0xb8823c,lip:0xffe0a0,side:0x5a3a1c,backBevel:.022});f.at(0,.02,.05).lathe([[1e-4,.0],[.11,.0],[.11,.02],[.07,.05],[1e-4,.055]],20,{col:0x3a2a1c});bob.add(f.mesh(metal));
  const edge=neon([{points:o.slice(0,19).map(([x,y])=>V(x,y,.03)),width:1.2},{points:Array.from({length:25},(_,k)=>V(Math.cos(k/24*TAU)*.13,Math.sin(k/24*TAU)*.13+.02,.075)),closed:false,width:.8}],{width:.034,core:.34,power:1,color:0x3fe0ff});bob.add(edge);bob.edge=edge;}
 const heart=halo(0xffb860,.62,.4);heart.position.z=.3;body.add(heart);
 await rest();
 // ---- the captured bolt
 const bolt=[];{const q=rng(44);for(let k=0;k<4;k++){const p=[];for(let i=0;i<=26;i++){const u=i/26,x=mix(-2.6,2.6,u);p.push(V(x,-.30+(x+1.4)*.155+(k?(q()-.5)*.055:0),-.075))}bolt.push(neon([{points:p}],{width:k?.026:.075,core:k?.4:.44,power:0,color:k?0x9af0ff:CY}))}}bolt.forEach(b=>body.add(b));
 const hits=[[-1.12,-.255],[.80,.05],[1.10,.09]].map(([x,y])=>{const h=halo(0x7ae8ff,.5,.8);h.position.set(x,y,.16);body.add(h);return h});

 await rest();
 // ---- setting: the works behind the world
 await rest();
 const world=new T.Group();
 const storm=sky({top:0x04070d,mid:0x0b1826,low:0x2c4e68,glow:0x3f7896,glowY:-.0,glowW:.16,cloud:0x274458,cloudPower:.85,cloudY:.24,band:.26,stars:.25});world.add(storm);
 const dark=alloy({plate:hammered,envMap:env,envMapIntensity:.55,roughness:1,metalness:.75});
 aboveGround(dark);const giants=[];const big=(x,y,z,R,teeth,tilt,sp,c,k=1)=>{const f=new Forge(.12),g=new T.Group(),n=new T.Group();wheel(f,R*.80,R,teeth,R*.085,.52,R*.055*k,{cap:c,lip:hex(c).multiplyScalar(1.9),side:hex(c).multiplyScalar(.5),spokes:6,bevel:R*.010,hub:R*.16});for(let i=0;i<16;i++){const a=i/16*TAU;sector(f,R*.10,R*.2,a,a+TAU/16+.004,-R*.07,R*.07,1,{bevel:R*.008,cap:c,side:hex(c).multiplyScalar(.5),lip:hex(c).multiplyScalar(1.7)})}
  n.add(f.mesh(dark));g.add(n);g.position.set(x,y,z);g.rotation.set(...tilt);world.add(g);giants.push({n,sp})};
 big(-22,-5,-58,19,44,[.0,.52,0],.05,0x3a332c);big(23,-7,-62,20,46,[0,-.50,0],-.05,0x40362c);big(-30,27,-88,20,40,[.1,.6,.2],-.045,0x2a2d33);big(31,31,-92,21,42,[.1,-.55,0],.045,0x33302c);big(-9,40,-126,26,52,[.25,.2,0],.03,0x23272d);big(15,16,-140,24,48,[0,-.2,0],-.035,0x252a31);big(-44,6,-112,26,50,[0,.4,0],.03,0x262a30);big(46,8,-116,27,50,[0,-.4,0],-.03,0x2b2a2a);big(-14,8,-104,11,28,[0,.3,0],.08,0x33302c);big(13,5,-98,9,24,[0,-.3,0],-.1,0x3a332c);big(0,62,-104,24,46,[.5,0,0],.03,0x2a2c30);
 const pf=new Forge(.1),q=rng(8);for(let i=0;i<30;i++){const s=i%2?1:-1,x=s*(8+q()*62),z=-96-q()*84,h=12+q()*34,w=2+q()*3;pf.box(x,h/2-3,z,w,h,w,{bevel:.2,side:0x232a33,cap:0x2e3640,lip:0x4e5a66});pf.box(x,h-3,z,w*1.5,1.2,w*1.5,{bevel:.2,side:0x2a323b,cap:0x3a444f,lip:0x5e6a76})}world.add(pf.mesh(dark));
 const road=runway({map:stone(5).map,material:dark,plate:0x262a33,far:[.10,.19,.26],farRange:[-90,-170]});world.add(road);
 const hazes=[[0,-1,-84,230,24,0x5fa8c8,.42,4],[0,0,-128,320,36,0x5fa8c8,.5,7],[-20,-1,-44,60,11,0x4a90b0,.24,9],[20,-1,-44,60,11,0x4a90b0,.24,2]].map(([x,y,z,w,h,c,p,s])=>{const o=mist({w,h,color:c,power:p,seed:s,scale:[2.2,.6],speed:.02});o.position.set(x,y+h*.5,z);world.add(o);return o});
 const sparks=motes(130,{size:[56,42,70],color:0xffb868,color2:0x6fe4ff,px:1.35,speed:.24,seed:18,power:.95});sparks.position.set(0,18,-34);world.add(sparks);
 const flash1=halo(0xa8dcff,120,1,{x:1.6,y:.8,order:-3});flash1.position.set(-40,46,-210);world.add(flash1);
 const boom=burst([...blocks.map(b=>b.g),rotor,esc,gear2],23),nova=halo(0xffd8a0,5,1);nova.position.z=.5;boss.add(nova);
 return {boss,world,env:rt,fog:{color:0x274a62,density:.0070},light:{hemi:[0xa8c8e8,0x3a2a1c,.9],key:[0xffe0b4,3.0,-4,8,5],fill:[0xbcd8ff,1.7,6,5,5],kick:[0x3fc8ff,1.4,-6,-1,-4]},depth:58,tilt:.105,fit:1,bloom:1,vignette:.32,
  strikes:true,
  frame(s){
   const {t,arrive:k,phase,flash,thump,heat,rage}=s,m=s.motion,L=s.extra||{};
   storm.tick(t);sparks.tick(t);hazes.forEach(o=>o.tick(t));giants.forEach(({n,sp})=>n.rotation.z=m?t*sp:0);road.tick(t,thump*.5+heat*.4,s.aspect);
   const sky1=m?Math.max(0,Math.sin(t*.37)*Math.sin(t*2.9)*Math.sin(t*7.7)-.62)*2.2:0;flash1.power(sky1);
   // everything inside moves in ticks. The beat is the pendulum.
   const beat=s.beat??t*2,whole=Math.floor(beat),fr=beat-whole,tick=whole+(m?1-Math.exp(-fr*9)*Math.cos(fr*26):fr);
   if(s.dead!=null){const d=s.dead,v=Math.max(0,1-d*1.4);boom(Math.max(0,d-.15));body.position.y=-d*d*.12;nova.power(2*Math.exp(-d*2.3));pulse.power(v);pulse2.power(v);bolt.forEach(b=>b.power(v*(.5+.5*Math.sin(d*50))));hits.forEach(h=>h.power(v));lamps.forEach(h=>h.power(v));heart.power(v);inner.visible=d<.6;arm.rotation.z+=d*.2;arm.position.y=-d*d*2.2;arm.visible=d<1.2;return}
   arm.position.y=0;
   arm.visible=true;{ // rest: folded into the wheel. Called: it drops to the row and swings.
    const act=s.act,W=swing(act,null,{draw:act?Math.min(1.1,act.beat*1.7):1,snap:.17,rest:.40}),g=gather(act),end=act?.strikes[act.strikes.length-1],down=act?ease(0,.55,act.call)*(end&&end.to<0?1-ease(.12,.5,-end.to):1):0;
    let goal=0,near=9,side=1,L0=1;if(act)for(const e of act.strikes)if(e.aim){const q=e.to>=0?e.to:-e.to*1.8;if(q<near){near=q;L0=e.aim.length>1?null:e.aim[0];goal=e.aim.reduce((a,b)=>a+b,0)/e.aim.length;side=goal>1?1:goal<1?-1:(e.i+(act.side?1:0))%2?1:-1;if(e.aim.length>1)goal=side>0?1.35:.65}}
    const hit=act?s.reach(goal,.62):V(0,-2,0),reach=Math.max(.5,Math.hypot(hit.x,hit.y)-.12),th=Math.atan2(hit.x,-hit.y),idle=m?.30*Math.sin(beat*PI)*down:0,cock=side*.98,follow=near<9&&act&&act.strikes.some(e=>e.aim&&e.to<0&&-e.to<.4)?-side*.55*Math.sin(Math.min(1,-Math.max(...act.strikes.filter(e=>e.to<0).map(e=>e.to))/.4)*PI):0;
    const angle=mix(mix(idle,cock,W.wind),th,W.blow)+follow*W.blow,len=mix(.62,mix(1.20,reach,Math.max(W.blow,W.wind*.15)),down);arm.rotation.set(-.10*down-W.blow*.05,0,angle);arm.position.z=.42+down*.25;arm.rod.scale.y=len;bob.position.y=-len;bob.scale.setScalar(mix(.55,.86+W.blow*.10,down)*Math.max(.01,ease(.45,.7,k)));arm.scale.setScalar(Math.max(.01,ease(.4,.66,k)));bob.edge.power(.5+.4*thump+g*.6+W.blow*1.0);
    if(act){s.from(bob);const w=bob.getWorldPosition(V());if(W.blow>.02)s.fury.glow(w,{size:act.size*3,power:W.blow*.9,color:0x5fe0ff});land(s,{color:0xffb648,size:act.size*2.5})}}
   inner.visible=true;nova.power(k<1?Math.max(0,1-Math.abs(k-.82)*9)*.7:0);
   body.position.y=(m?.022*Math.sin(t*.9):0);body.rotation.set(-.30+(m?.03*Math.sin(t*.53):0)-heat*.05,-.20+(m?.07*Math.sin(t*.41):0)+(s.look?.[0]||0)*.05,flash*.02);
   // the ramparts lock in, one stroke at a time
   blocks.forEach(({g,p,mid,i})=>{const q=back(.04+i*.052,.20+i*.052,k),loose=phase>0&&[3,7,10].indexOf(i)>=0&&[3,7,10].indexOf(i)<phase;const o=(1-q)*1.5+(loose?.085+.02*Math.sin(t*3+i):0)+heat*.018;g.position.set(p.x+Math.cos(mid)*o,p.y+Math.sin(mid)*o,(1-q)*.9);g.rotation.set(0,0,(1-q)*(i%2?1.2:-1.2)+(loose?.10:0));g.visible=q>.01});
   ring.rotation.z=(m?-t*.022:0);
   const wake=ease(.62,.84,k);esc.rotation.z=-tick*TAU/18;gear2.rotation.z=tick*TAU/28;rotor.rotation.z=(L.slow?tick*.5:L.quick?tick*2:tick)*TAU/48+.0+(1-out(.2,.75,k))*5;esc.scale.setScalar(out(.25,.6,k));rotor.scale.setScalar(Math.max(.01,out(.18,.5,k)));inner.scale.setScalar(Math.max(.01,out(.05,.4,k)));
   pulse.power((.85+.35*thump+heat*.5+flash*.5)*wake);pulse2.power((.35+.3*thump+heat*.7)*wake);
   const surge=(.62+.38*thump+heat*.8+flash*.4)*wake;bolt.forEach((b,i)=>{b.power(i?surge*(Math.sin(t*(19+i*7)+i*2)>-.15?.75:.1):surge);if(i&&m)b.position.y=.012*Math.sin(t*(31+i*9))});hits.forEach((h,i)=>h.power(surge*(.6+.25*Math.sin(t*17+i*2))));
   lamps.forEach((h,i)=>h.power((.35+heat+(whole%3===i?thump*.9:0))*wake));heart.power((.28+.2*thump+heat*.7+rage*.4)*wake);
   metal.emissive.setRGB(1,.62,.30);metal.emissiveIntensity=flash*0.101+(phase>2?.05+.04*Math.sin(t*13):0);
  },
  dispose(){rt.dispose()}};
}

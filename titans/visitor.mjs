// THE VISITOR. A black marble craft with no seams a hand would make, holding
// station over the night side of a world while a second moon rises.
import {T,V,PI,TAU,clamp,mix,ease,out,back,rng,hex,Forge,studio,neon,halo,motes,mist,noiseField,crackField,dataMap,normals,once,pin,rest} from './kit.mjs';
import {swing,gather,land} from './fury.mjs';
import {planet,sky} from './land.mjs';

const HULL=[[1e-4,-.338],[.13,-.336],[.24,-.318],[.34,-.285],[.425,-.240],[.452,-.236],[.478,-.222],[.66,-.172],[.88,-.112],[1.08,-.058],[1.20,-.026],[1.262,-.010],[1.275,.002],[1.258,.014],[1.16,.050],[.98,.108],[.80,.155],[.665,.184],[.635,.182],[.615,.190],[.585,.214],[.52,.250],[.42,.293],[.30,.330],[.18,.352],[.17,.350],[1e-4,.356]];
for(const q of HULL)if(q[1]<0)q[1]*=1.42;
const at=(r,upper)=>{const L=upper?HULL.slice(12):HULL.slice(0,13).reverse();for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1];if(r<=a[0]&&r>=b[0])return mix(b[1],a[1],(r-b[0])/Math.max(1e-6,a[0]-b[0]))}return 0};
const loop=(r,y,n=72,a=0,b=TAU,lift=.004)=>Array.from({length:n+1},(_,i)=>{const t=mix(a,b,i/n);return V(Math.sin(t)*(r+lift*.4),y+(y>0?lift:-lift),Math.cos(t)*(r+lift*.4))});
export async function create({renderer,low}){
 const rt=studio(renderer,{sky:0x0a1226,ground:0x12305a,power:.9,blur:.008,panels:[
  [0xcfd8ff,8,[.95,.62,.05],1.6,4.5],[0xb8a0ff,2.0,[-.9,.7,.3],3,2],[0x8f58ff,2.6,[0,1,.35],2.2,2.2],[0x6fb4ff,3.2,[0,-.55,.9],12,1.0],[0x3e78d8,2.6,[0,-.2,-1],14,1.6],[0xdfe6ff,1.3,[.2,.5,1],7,.35]]});
 const env=rt.texture,boss=new T.Group(),body=new T.Group(),craft=new T.Group();boss.add(body);body.add(craft);boss.scale.z=1;
 const marble=once('voidmarble',()=>{
  const n=512,a=crackField(n,3,19,.16),b=crackField(n,8,43,.13),c=noiseField(n,5,7,61),d=noiseField(n,9,5,17);
  const v=i=>Math.max(0,1-a[i]/(.05+.16*c[i]))**2.2*ease(.38,.62,d[i])+Math.max(0,1-b[i]/.10)**2*.34*ease(.46,.66,c[i])+ease(.52,.86,c[i])*.16;
  return {map:dataMap(n,(x,y,i)=>{const k=v(i);return [.030+k*.52,.030+k*.50,.050+k*.70]},true),orm:dataMap(n,(x,y,i)=>[1,clamp(.10+.34*(c[i]-.3)+v(i)*.16),.35])};
 });
 const skin=new T.MeshStandardMaterial({map:marble.map,roughnessMap:marble.orm,metalnessMap:marble.orm,roughness:1,metalness:1,envMap:env,envMapIntensity:1.35,fog:false,emissive:0x000000});
 skin.onBeforeCompile=s=>{Object.assign(s.uniforms,skin.userData);s.fragmentShader='uniform float glow,hurt;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`{vec3 e=normalize(vViewPosition);float f=1.-clamp(dot(normal,e),0.,1.);
   outgoingLight+=vec3(.50,.66,1.)*pow(f,11.)*smoothstep(-.1,.7,normal.x)*.8+vec3(.42,.18,.95)*pow(f,14.)*glow*.35;
   outgoingLight+=vec3(1.,.9,1.)*hurt*pow(f,3.)*.5;}
   #include <opaque_fragment>`)};
 Object.assign(skin.userData,{glow:{value:1},hurt:{value:0}});skin.customProgramCacheKey=()=>'void';
 const f=new Forge(1);f.lathe(HULL,128,{smooth:true});const hull=f.geometry();
 {const p=hull.attributes.position,u=hull.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)*.62+(p.getY(i)>0?0:.4),p.getZ(i)*.62);}
 const shell=new T.Mesh(hull,skin);craft.add(shell);
 await rest();
 // machined seams: radial joints and the split of the girdle
 const joints=[];for(let i=0;i<14;i++){const a=(i+.5)/14*TAU,q=[];for(let j=0;j<=10;j++){const r=mix(1.24,.68,j/10);q.push(V(Math.sin(a)*r,at(r,true)+.003,Math.cos(a)*r))}joints.push(q);const z=[];for(let j=0;j<=6;j++){const r=mix(1.24,.50,j/6);z.push(V(Math.sin(a)*r,at(r,false)-.003,Math.cos(a)*r))}joints.push(z)}
 craft.add(neon(joints,{width:.009,core:.5,power:.2,color:0x5f66a8}));
 await rest();
 // violet energy: rings, wells, and one plumb line down the bow
 const V1=0xa447ff,top=[.505,.385,.275],bot=[.405,.29,.185];
 const rings=neon([...top.map((r,i)=>({points:loop(r,at(r,true)),width:[1.05,.9,.8][i]})),...bot.map((r,i)=>({points:loop(r,at(r,false)),width:[.95,.8,.75][i]})),{points:loop(.60,at(.60,true)+.006),width:.6}],{width:.024,core:.26,power:1,color:V1});craft.add(rings);
 const bow=[];for(let i=0;i<=26;i++){const r=mix(.17,1.272,i/26);bow.push(V(0,at(r,true)+.004,r+.002))}const keel=[];for(let i=0;i<=22;i++){const r=mix(1.272,.12,i/22);keel.push(V(0,at(r,false)-.004,r+.002))}
 const plumb=neon([bow,keel],{width:.018,core:.34,power:.7,color:0xb87aff});craft.add(plumb);
 const well=(r,y,up)=>{const m=new T.Mesh(new T.CircleGeometry(r,48),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{power:{value:1}},vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 p;uniform float power;void main(){float r=length(p);vec3 c=mix(vec3(1.,.72,1.),vec3(.62,.18,1.),smoothstep(0.,.75,r))*(1.15-.45*r)+vec3(.9,.6,1.)*smoothstep(.86,.97,r);gl_FragColor=vec4(c*power,1.);}'}));m.rotation.x=up?-PI/2:PI/2;m.position.y=y;m.renderOrder=6;craft.add(m);return m};
 const wells=[well(.165,.362,true),well(.12,-.487,false)];
 const crown=halo(0x9a3cff,1.15,.9,{x:1.15,y:.9});crown.position.set(0,.42,.05);craft.add(crown);const spark=halo(0xffc8ff,.52,.8,{x:1.7,y:.55});spark.position.set(0,.37,.1);craft.add(spark);
 const sump=halo(0x9a3cff,.85,.75);sump.position.set(0,-.50,.12);craft.add(sump);
 const nodes=[[1.275,.0],[.62,.19],[.46,-.334]].map(([r,y])=>{const h=halo(0xd0b0ff,.17,.75);h.position.set(0,y,r+.03);craft.add(h);return h});
 await rest();
 // cyan running lights let into the underside of the rim
 const run=[];for(let i=0;i<10;i++){const a=(i+.5)/10*TAU,w=.112;const q=[];for(let j=0;j<=5;j++){const t=a+mix(-w,w,j/5),r=1.165;q.push(V(Math.sin(t)*r,at(r,false)-.006,Math.cos(t)*r))}run.push({points:q,width:1})}
 const strips=neon(run,{width:.042,core:.42,power:1,color:0x3fc4ff});craft.add(strips);
 const beam=new T.Mesh(new T.CylinderGeometry(.13,.62,2.6,48,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{power:{value:0},time:{value:0}},vertexShader:'varying vec2 p;varying vec3 n,e;void main(){p=uv;vec4 v=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-v.xyz);gl_Position=projectionMatrix*v;}',fragmentShader:'varying vec2 p;varying vec3 n,e;uniform float power,time;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),1.6);float b=.55+.45*sin(p.y*34.+time*9.);gl_FragColor=vec4(mix(vec3(.30,.75,1.),vec3(.78,.42,1.),p.y)*f*(.25+.75*p.y)*(.45+.4*b)*power,1.);}'}));beam.position.y=-1.62;craft.add(beam);

 await rest();
 const world=new T.Group();
 const night=sky({top:0x070a14,mid:0x0b1224,low:0x101c38,glow:0x28589c,glowY:-.36,glowW:.17,cloudPower:0,stars:.9});world.add(night);
 const R=1500,H=84,earth=planet({r:R,day:0x2c4570,shade:0x060b18,cloud:0x6d8cba,air:0x5fb0ff,airPower:1.15,sun:[.1,.06,-1],ambient:.32,scale:6,bands:0,segments:160});earth.position.set(0,5-R-H,-40);earth.rotation.x=-.5;world.add(earth);
 await rest();
 // the lit edge of the air itself
 const dip=Math.acos(R/(R+H)),rr=R*Math.sin(dip),yy=5-R-H+R*Math.cos(dip);
 const limb=neon([{points:Array.from({length:97},(_,i)=>{const a=mix(-1.25,1.25,i/96);return V(Math.sin(a)*rr*1.003,yy+1,-40-Math.cos(a)*rr*1.003)})}],{width:7,core:.12,power:.8,color:0x4a9cff,additive:true});limb.renderOrder=3;world.add(limb);
 const moon=planet({r:230,day:0x8fa6c4,shade:0x0a1226,cloud:0xd4e2f4,air:0x9fd0ff,airPower:1.7,sun:[.80,.56,-.22],ambient:.0,scale:1.7,seed:.3});moon.material.transparent=true;moon.material.blending=T.AdditiveBlending;moon.material.depthWrite=false;moon.scale.setScalar(.86);moon.children[0].visible=false;world.add(moon);
 const decks=[[0,-46,-230,900,30,.22],[-60,-58,-170,420,26,.18],[70,-62,-140,360,24,.16]].map(([x,y,z,w,h,p],i)=>{const o=mist({w,h,color:0x7fb0ea,power:p,seed:4+i,scale:[4,.5],speed:.012});o.position.set(x,y,z);world.add(o);return o});
 const dust=motes(120,{size:[70,60,90],color:0x9fd0ff,color2:0xc29bff,px:1.2,speed:.12,seed:31,power:.8});dust.position.set(0,14,-40);world.add(dust);

 await rest();
 // hull plates that peel away when it goes dark
 const debris=[];{const r=rng(12);for(let i=0;i<22;i++){const q=new Forge(1.4),a=i/22*TAU,w=.16;const P=(da,k,u)=>{const t=a+da,ra=k;return V(Math.sin(t)*ra,(u?at(ra,true):at(ra,false)),Math.cos(t)*ra)};const u=i%2===0,A=P(-w,1.2,u),B=P(w,1.2,u),C=P(w,.62,u),D=P(-w,.62,u),c=A.clone().add(B).add(C).add(D).multiplyScalar(.25);const pts=[A,B,C,D].map(v=>v.sub(c));u?q.face(pts):q.face([...pts].reverse());q.face(pts.map(v=>v.clone().add(V(0,u?-.05:.05,0)))[u?'reverse':'slice']());const g=q.geometry();const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0x1c1a2c,roughness:.16,metalness:.6,emissive:0x3a1470,emissiveIntensity:.35,envMap:env,envMapIntensity:2.4,side:T.DoubleSide,fog:false}));m.position.copy(c);m.visible=false;body.add(m);debris.push({m,c,a:V(r()-.5,r()-.5,r()-.5).normalize(),w:(r()-.5)*6,v:.8+r()})}}
 const nova=halo(0xd0a0ff,4.6,1),nova2=halo(0x9fe0ff,3,1);boss.add(nova,nova2);
 return {boss,world,env:rt,fog:{color:0x0c1830,density:.0006},light:{hemi:[0x93b0ff,0x274a86,.8],key:[0xe0e8ff,2.6,8,6,-1],fill:[0xa58cff,1.0,-5,5,6],kick:[0x5fa8ff,1.2,0,-6,3]},depth:60,tilt:-.235,fit:1,bloom:1.1,vignette:.3,sinks:false,
  strikes:true,
  frame(s){
   const {t,arrive:k,phase,flash,thump,heat,rage}=s,m=s.motion;
   night.tick(t);earth.tick(t);if(m)earth.rotation.x=-.5+t*.0011;moon.tick(t);pin(moon,s.cam,s.aspect<.8?.83:.84,s.aspect<.8?.17:.18,s.aspect<.8?1750:1150);dust.tick(t);decks.forEach(o=>o.tick(t));beam.material.uniforms.time.value=t;
   if(s.dead!=null){
    const d=s.dead,v=Math.max(0,1-d*1.5);craft.visible=d<.6;craft.rotation.z=d*.7;craft.position.y=-d*d*.5;debris.forEach(({m:o,c,a,w,v:q})=>{o.visible=d>.45;const e=1-Math.exp(-Math.max(0,d-.45)*2.2);o.position.copy(c).multiplyScalar(1+e*q*1.3);o.position.y-=Math.max(0,d-.45)**2*.3;o.quaternion.setFromAxisAngle(a,w*e)});
    nova.power(d<.45?d*1.4:Math.max(0,1.2*Math.exp(-(d-.45)*2.1)));nova2.power(d<.45?0:1.6*Math.exp(-(d-.45)*1.4));
    const fl=v*(.6+.4*Math.sin(d*60));rings.power(fl);strips.power(fl);plumb.power(fl);wells.forEach(w=>w.material.uniforms.power.value=fl);crown.power(fl);spark.power(fl);sump.power(fl);nodes.forEach(h=>h.power(fl));beam.visible=false;return;
   }
   craft.visible=true;nova.power(0);nova2.power(0);debris.forEach(o=>o.m.visible=false);
   // it does not fly in. It is there, and then its lights come on
   const slide=out(0,.62,k),lit=n=>ease(.30+n*.07,.42+n*.07,k)*(k<1&&k<.7?(.7+.3*Math.sin(t*70+n)):1);
   body.position.set(-(1-slide)*2.4,(1-slide)*.9+(m?.03*Math.sin(t*.8)+.012*Math.sin(t*1.9):0),0);
   body.scale.z=.62;body.rotation.set(.215+(m?.028*Math.sin(t*.57):0)-heat*.05,0,(1-slide)*.34+(m?.026*Math.sin(t*.43):0)+(s.look?.[0]||0)*-.05-flash*.03);
   const act=s.act,W=swing(act,null,{draw:.80,snap:.12,rest:.46}),wind=W.wind*(1-W.blow),blow=W.blow,g=gather(act),look=s.look?.[0]||0;
   // it tips its belly toward you, climbs, and drops onto the beat
   body.position.y+=wind*.16-blow*.12;body.position.z=-wind*.2+blow*.36;body.position.x+=look*.05*g;body.rotation.x+=-g*.16-wind*.16-blow*.10;body.rotation.z+=-look*.12*g+wind*.05*Math.sin(t*31)*(m?1:0);
   if(act){const z=act.size,from=s.from(body,V(0,-.44,.10));
    // when space folds, every light aboard answers it
    const fold=act.strikes.find(e=>e.turned!=null&&e.turned>=0&&e.turned<.5);if(fold){body.rotation.z+=(1-fold.turned/.5)*.5*(act.side?1:-1);s.fury.glow(from,{size:z*7,power:(1-fold.turned/.5)*.8,color:0x5ef2ff})}
    for(const e of act.strikes)if(e.aim)for(const l of e.aim){const to=act.at[l],end=to.clone().addScaledVector(to.clone().sub(from).normalize(),z*.9),a=-e.to;
     if(e.to>0&&e.to<.8&&e.age>=0){const q=1-e.to/.8;s.fury.beam(from,to,{w0:z*.10,w1:z*(.95-.55*q),power:.12+.34*q,color:0x8a5cff,core:.02})}
     else if(a>=0&&a<.32){const v=ease(.13,.32,a);s.fury.beam(from,end,{w0:z*.34,w1:z*1.15,tail:v*.97,power:1.05,color:0x38ccff,core:.22});s.fury.beam(from,end,{w0:z*.5,w1:z*1.7,tail:v*.97,power:.42,color:0xa050ff,core:0})}}
    s.fury.glow(from,{size:z*(1.4+2.8*g*(1-blow)+2.8*blow),power:.25+g*.6+blow*.7,color:0x8a6cff});land(s,{color:0x46c4ff,size:z*2.3,power:.8})}
   craft.rotation.y=m?t*.10+heat*.5:0;craft.position.y=0;craft.rotation.z=0;
   // the bow line always faces the pilot
   const c=-craft.rotation.y;plumb.rotation.y=c;nodes.forEach((h,i)=>{const r=[1.30,.65,.49][i];h.position.x=Math.sin(c)*r;h.position.z=Math.cos(c)*r;h.power((.55+.3*Math.sin(t*2.2+i*1.7)+thump*.4+heat*.6)*lit(4))});
   const hurtBlink=phase>1?(Math.sin(t*19)*Math.sin(t*7.3)>-.2?1:.45):1;
   rings.power((.86+.16*thump+heat*.6+flash*.6)*lit(1)*hurtBlink);plumb.power((.6+.2*thump+heat*.5)*lit(4));strips.power((.9+.2*Math.sin(t*1.3)+heat*.4)*lit(2)*(phase>2?hurtBlink:1));
   wells[0].material.uniforms.power.value=(.85+.2*thump+heat*.5)*lit(0);wells[1].material.uniforms.power.value=(.8+.2*thump+heat*.9)*lit(3);
   crown.power((.75+.2*thump+heat*.7+flash*.5)*lit(0));spark.power((.7+.2*thump+heat*.4)*lit(0));sump.power((.6+.2*thump+heat*1.2)*lit(3));
   beam.material.uniforms.power.value=act?0:Math.max(0,1-Math.abs(k-.8)*9)*.5;beam.visible=beam.material.uniforms.power.value>.01;
   skin.userData.glow.value=.8+heat+thump*.2;skin.userData.hurt.value=flash*.4;skin.color.setScalar(mix(.12,1,ease(.1,.6,k)));
  },
  dispose(){rt.dispose()}};
}

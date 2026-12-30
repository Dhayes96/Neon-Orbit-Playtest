// ECLIPSE SOVEREIGN, the Last Orbit. A flawless black star with one living
// eye. Its court stands until the star is wounded; then the masonry tears
// loose, the eclipse sinks behind the horizon and becomes a hungry black hole.
import {T,V,PI,TAU,clamp,mix,ease,out,back,rng,hex,Forge,ngon,alloy,brushed,studio,neon,halo,motes,mist,burst,noiseField,crackField,dataMap,normals,once,rest} from './kit.mjs';
import {swing,gather,land} from './fury.mjs';
import {crescent} from './triarch.mjs';
import {planet,cliff,mirrorFloor,mirrored,follow,sky,fbm,value} from './land.mjs';
import {stone as rock} from './kit.mjs';

const R=.93,GOLD=0xffb545;
const onStar=(x,y,k=1.004)=>{const e=mix(.83,.965,Math.min(1,Math.hypot(x,y))**2);x*=e;y*=e;const q=Math.min(.985,Math.hypot(x,y)),z=Math.sqrt(1-q*q);return V(x*R*k,y*R*k,z*R*k)};
const lid=(x,top)=>{const u=clamp(Math.abs(x)/.75),c=Math.cos(u*PI/2);return (top?.245*c**2.0+.012*c:-.195*c**1.75-.010*c)+.035*u**3};
export function eyeball(){
 const p=[],q=[],idx=[],N=56,M=20;
 for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const x=(i/N*2-1)*.75,y=mix(lid(x,0),lid(x,1),j/M);const v=onStar(x,y,1.006);p.push(v.x,v.y,v.z);q.push(x,y)}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('q',new T.Float32BufferAttribute(q,2));g.setIndex(idx);
 return new T.Mesh(g,new T.ShaderMaterial({uniforms:{map:{value:once('iris',()=>{const n=256,a=noiseField(n,32,4,5),b=noiseField(n,6,5,9);return dataMap(n,(x,y,i)=>[a[i],b[i],0])})},gaze:{value:new T.Vector2()},charge:{value:0},flash:{value:0},time:{value:0},wake:{value:1},pupil:{value:1}},
  vertexShader:'attribute vec2 q;varying vec2 p;void main(){p=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform sampler2D map;uniform vec2 gaze;uniform float charge,flash,time,wake,pupil;
  void main(){vec2 d=p-gaze;float r=length(d),a=atan(d.y,d.x);
   // hammered gold socket, darker toward both corners
   float g=texture2D(map,p*2.6).g;float lit=.02+.62*smoothstep(-.16,.20,p.y+.05*g)+g*.42-.25*exp(-pow((p.y-.2+.3*p.x*p.x)/.05,2.));
   vec3 c=mix(vec3(.22,.10,.02),vec3(.93,.66,.20),lit)*(1.-.55*smoothstep(.34,.72,abs(p.x)));
   c+=vec3(1.,.86,.5)*pow(max(0.,1.-abs(p.y-.085+.2*p.x*p.x)*16.),3.)*.35;
   c*=smoothstep(.20,.33,r)*.72+.28;
   // iris
   float R0=.236,f1=texture2D(map,vec2(a*1.592,r*.9)).r,f2=texture2D(map,vec2(a*3.183+.2,r*.5+.3)).r;
   float fib=smoothstep(.34,.72,f1*.62+f2*.5);
   float near=exp(-r*9.);
   vec3 i=mix(vec3(.10,.01,.30),vec3(.50,.14,.98),fib*.85+near*.5);
   i+=vec3(.86,.62,1.)*(exp(-pow(abs(d.x)/.034,1.35))*exp(-d.y*d.y*24.)*1.05+near*fib*.5)*(1.+charge*1.2);
   i*=1.-.72*smoothstep(R0*.72,R0,r);i*=.86+.14*sin(time*1.6);
   c=mix(i,c,smoothstep(R0-.006,R0+.004,r));
   c=mix(c,vec3(.02,.0,.04),(1.-smoothstep(.0,.012,abs(r-R0)))*.8);
   // slit
   float h=.196,w=.040*pupil*sqrt(max(0.,1.-pow(d.y/h,2.)));
   c=mix(c,vec3(.004,0.,.012),1.-smoothstep(w-.004,w+.006,abs(d.x)));
   c+=vec3(1.,.95,1.)*exp(-dot(d-vec2(-.05,.095),d-vec2(-.05,.095))*1500.)*.8;
   c+=vec3(1.,.8,.55)*charge*.36*exp(-r*2.6)+vec3(1.)*flash*.3;
   gl_FragColor=vec4(c*wake,1.);}`}));
}
export function bezel(mat){
 const p=[],n=[],c=[],u=[],idx=[],N=60,ring=[];
 for(let i=0;i<N;i++){const x=-.75+1.5*i/N;ring.push([x,lid(x,1),1])}
 for(let i=0;i<N;i++){const x=.75-1.5*i/N;ring.push([x,lid(x,0),0])}
 const K=ring.length,prof=[[-.010,.0,-1],[.004,.030,-.35],[.020,.036,.25],[.040,.0,1]];
 for(let i=0;i<K;i++){
  const a=ring[(i+K-1)%K],b=ring[(i+1)%K];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
  const nx=-ty*-1*-1,ny=tx,w=(.36+.9*(1-Math.abs(ring[i][0]/.75)**2.4))*(ring[i][2]?1.12:.9);
  for(const [d,h,s]of prof){const v=onStar(ring[i][0]+nx*d*w,ring[i][1]+ny*d*w,1.004+h*w);p.push(v.x,v.y,v.z);const o=V(nx*s*1.2,ny*s*1.2,.75).normalize();n.push(o.x,o.y,o.z);c.push(1,1,1);u.push(i*.05,s)}
 }
 const M=prof.length;for(let i=0;i<K;i++)for(let j=0;j<M-1;j++){const a=i*M+j,b=((i+1)%K)*M+j;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(idx);
 const m=new T.Mesh(g,mat);return m;
}
// A flat orbital band: rectangular section, chamfered, open ended.
export function band(r0,a0,a1,w,h,mat,{taper=0,seg=40}={}){
 const f=new Forge(2);let last=null;
 for(let i=0;i<=seg;i++){
  const u=i/seg,a=mix(a0,a1,u),k=1-taper*Math.abs(u*2-1)**6,S=[[-h,-w*.72],[-h*.55,-w],[h*.55,-w],[h,-w*.72],[h,w*.72],[h*.55,w],[-h*.55,w],[-h,w*.72]].map(([dr,y])=>V(Math.cos(a)*(r0+dr*k),y*k,Math.sin(a)*(r0+dr*k)));
  if(last)for(let j=0;j<8;j++){const q=(j+1)%8;f.face([last[j],last[q],S[q],S[j]])}
  if(i===0)f.face([...S]);if(i===seg)f.face([...S].reverse());last=S;
 }
 return f.mesh(mat);
}
// Inlaid masonry for the court. Everything is written into two forges.
function pier(f,trims,x,z,w,h,seed,{lean=0,s=1}={}){
 const r=rng(seed),m=new T.Matrix4().makeRotationZ(lean).setPosition(x,0,z);f.set(m);
 const L=(a,b,c=GOLD,q=1)=>trims.push({points:[a,b].map(v=>v.applyMatrix4(m)),color:c,width:q});
 f.box(0,h*.045,0,w*1.75,h*.09,w*1.6,{bevel:w*.08,side:0x5c5968,cap:0x7a7684,lip:0xa8a1ab});
 f.box(0,h*.125,0,w*1.4,h*.075,w*1.32,{bevel:w*.06,side:0x646170,cap:0x86828e,lip:0xb3acb2});
 let y=h*.16;const levels=4;
 for(let l=0;l<levels;l++){
  const lh=h*.84/levels,ww=w*(1-.05*l);
  f.box(0,y+lh*.5,0,ww*.78,lh*.98,ww*.78,{bevel:ww*.05,side:0x686575,cap:0x777382,lip:0x98929e});
  for(const a of[-1,1])for(const b of[-1,1]){f.box(a*ww*.41,y+lh*.5,b*ww*.41,ww*.2,lh*.96,ww*.2,{bevel:ww*.035,side:0x787484,cap:0x928d99,lip:0xc2bac0});L(V(a*ww*.41-a*s*ww*.115,y+lh*.06,ww*.52),V(a*ww*.41-a*s*ww*.115,y+lh*.92,ww*.52),GOLD,.8)}
  f.box(0,y+lh*.5,ww*.36,ww*.28,lh*.9,ww*.16,{bevel:ww*.03,side:0x625f6e,cap:0x8a8592,lip:0xb4adb5});
  L(V(0,y+lh*.1,ww*.455),V(0,y+lh*.86,ww*.455),GOLD,.55);
  f.box(0,y+lh,0,ww*1.18,lh*.075,ww*1.18,{bevel:ww*.04,side:0x747080,cap:0x9d97a2,lip:0xd2c8ca});
  y+=lh;
 }
 f.set(new T.Matrix4());return y;
}
const arcBlock=(f,r0,r1,a0,a1,z0,z1,n,c,gap=.012,bev=.07)=>{ // curved lintel in the xy plane
 for(let i=0;i<n;i++){const a=mix(a0,a1,i/n),b=mix(a0,a1,(i+1)/n)-gap,P=(r,t)=>[Math.cos(t)*r,Math.sin(t)*r];const q=[P(r0,a),P(r1,a),P(r1,b),P(r0,b)];const area=T.ShapeUtils.area(q.map(v=>new T.Vector2(...v)));f.extrude(area>0?q:q.reverse(),z0,z1,{bevel:(z1-z0)*bev,side:c,cap:0x6a6572,lip:0x99909a})}
};
export async function create({renderer,low}){
 const rt=studio(renderer,{sky:0x141a34,ground:0x05040a,power:.9,blur:.004,panels:[
  [0xb8ccff,5.5,[-.62,.86,.42],2.3,3.4],[0xaec4ff,3.6,[.55,.95,.5],1.2,2.6],[0x9ab0ff,2.2,[-1,.35,.15],1.1,5],[0xffd9a0,2.2,[0,1,-.9],5,1.2],[0xffb460,3.4,[.3,-1,.1],8,1.8],[0xa450ff,4.4,[1,.35,-.15],1.6,6],[0x5f78d8,1.1,[0,-.2,1],10,1.0]]});
 const env=rt.texture,boss=new T.Group(),body=new T.Group();boss.add(body);
 await rest();
 // ---- the star
 const hair=once('hairline',()=>{const n=512,a=crackField(n,4,77,.09),b=crackField(n,11,31,.07),c=noiseField(n,5,6,12),h=new Float32Array(n*n);for(let i=0;i<h.length;i++){const w=Math.max(0,1-a[i]/.045)*ease(.44,.6,c[i]),v=Math.max(0,1-b[i]/.05)*ease(.52,.68,c[i])*.6;h[i]=-Math.max(w,v)*.5+c[i]*.05}return {n:normals(h,n,2.2),e:dataMap(n,(x,y,i)=>{const v=clamp(-h[i]*1.5);return [v*.32,v*.36,v*.62]},true)}});
 const starMat=new T.MeshStandardMaterial({color:0x020206,roughness:.075,metalness:0,envMap:env,envMapIntensity:1.9,normalMap:hair.n,emissive:0xffffff,emissiveMap:hair.e,emissiveIntensity:.20,fog:false});starMat.normalScale.setScalar(.26);
 starMat.onBeforeCompile=s=>{Object.assign(s.uniforms,starMat.userData);s.fragmentShader='uniform float heat,hurt,core;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`{vec3 e=normalize(vViewPosition);float f=1.-clamp(dot(normal,e),0.,1.);
   outgoingLight+=vec3(1.,.62,.24)*pow(f,7.)*(.9*smoothstep(.35,-.7,normal.y)+.18)*(1.+heat);
   outgoingLight+=vec3(.50,.16,1.)*pow(f,4.2)*smoothstep(-.1,.85,normal.x*.8+normal.y*.45)*(.62+heat);
   outgoingLight+=vec3(.42,.12,.95)*core*pow(1.-f,2.)*.4+vec3(1.,.92,1.)*hurt*pow(f,2.2)*.9;}
   #include <opaque_fragment>`)};
 Object.assign(starMat.userData,{heat:{value:0},hurt:{value:0},core:{value:0}});starMat.customProgramCacheKey=()=>'star';
 const star=new T.Mesh(new T.SphereGeometry(R,96,64),starMat);star.rotation.set(.3,.8,0);body.add(star);
 await rest();
 // ---- fractures, in the disc coordinates of the original drawing
 const path=(...q)=>q.map(([x,y])=>onStar(x*.90,y*.97,1.0035));
 const main=path([.55,.80],[.66,.66],[.735,.55],[.70,.33],[.80,.16],[.835,-.04],[.80,-.25],[.72,-.385],[.555,-.455],[.42,-.575],[.305,-.75],[.17,-.885],[.05,-.965]);
 const twigs=[path([.70,.33],[.555,.255],[.44,.285]),path([.70,.33],[.60,.41],[.51,.49],[.44,.50]),path([.555,-.455],[.545,-.32],[.455,-.18]),path([.545,-.32],[.44,-.30]),path([.72,-.385],[.76,-.48],[.70,-.60]),path([.80,.16],[.90,.22]),path([.42,-.575],[.50,-.66],[.47,-.76])];
 const later=[path([.44,.285],[.30,.40],[.12,.44],[-.05,.58],[-.2,.62]),path([.44,-.30],[.24,-.36],[.10,-.50],[-.08,-.52],[-.2,-.64]),path([-.2,.62],[-.42,.52],[-.56,.6]),path([-.2,-.64],[-.42,-.60],[-.58,-.42],[-.74,-.38]),path([-.08,-.52],[-.14,-.36]),path([-.42,.52],[-.62,.34],[-.8,.28])];
 const veins=neon([...[main].map(p=>({points:p,width:1.15})),...twigs.map(p=>({points:p,width:.72}))],{width:.034,core:.3,power:.95,color:0x9a4bff}),wounds=neon(later.map(p=>({points:p,width:.95})),{width:.034,core:.3,power:0,color:0xb26bff});
 body.add(veins,wounds);
 const knots=[[.70,.33,.34],[.555,-.455,.36],[.42,-.575,.26],[.72,.60,.24]].map(([x,y,s])=>{const h=halo(0x9a50ff,s,.8);h.position.copy(onStar(x,y,1.02));body.add(h);return h});
 const flare=halo(0x9048ff,1.25,.85);flare.position.set(.50,.70,.30);body.add(flare);const spark=halo(0xf0dcff,.34,.8);spark.position.set(.455,.735,.42);body.add(spark);
 await rest();
 // ---- the eye
 const goldMat=alloy({plate:brushed(4),color:0xffd583,envMap:env,envMapIntensity:2.1,roughness:.52,metalness:1,emissive:0x8a5410,emissiveIntensity:.5,fog:false},{rim:0xffd890,rimPower:.5,rimWidth:2.2,rimDir:[0,1,.2]});
 const eye=new T.Group();body.add(eye);const ball=eyeball();eye.add(ball,bezel(goldMat));eye.position.y=.02;
 const stare=halo(0x9a4cff,1.05,.5,{x:1.25,y:.85});stare.position.set(0,.02,R*1.12);body.add(stare);
 await rest();
 // ---- three broken orbits
 // one shard of the ring, kept sharp for the row
 const sickle=crescent(.62,.98,.17,goldMat),scythe=new T.Group();sickle.position.y=-.55;scythe.add(sickle);scythe.visible=false;boss.add(scythe);
 const orbits=[
  {r:1.34,a:[[3.02,4.55]],q:[1.02,0,.30],w:.036},
  {r:1.31,a:[[-.42,.92],[2.34,3.64]],q:[.34,0,.265],w:.034},
  {r:1.52,a:[[.7,1.35],[4.0,4.7]],q:[.62,.4,-.42],w:.026}].map((o,i)=>{
   const g=new T.Group(),spin=new T.Group();g.rotation.set(...o.q);g.add(spin);for(const [a,b]of o.a)spin.add(band(o.r,a,b,o.w,.018,goldMat,{taper:.55}));boss.add(g);return {g,spin,...o}});

 await rest();
 // ---- the eclipse itself, then the black hole it becomes
 const sun=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{map:{value:once('coronaN',()=>{const n=256,a=noiseField(n,8,6,21),b=noiseField(n,20,5,33);return dataMap(n,(x,y,i)=>[a[i],b[i],0])})},time:{value:0},hole:{value:0},power:{value:1},veil:{value:1}},
  vertexShader:'varying vec2 p;varying float wy;void main(){p=(uv-.5)*6.;wy=(modelMatrix*vec4(position,1.)).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;varying float wy;uniform sampler2D map;uniform float time,hole,power,veil;
  void main(){float r=length(p),a=atan(p.y,p.x)*.15915;float d=max(0.,r-1.);
   float ray=texture2D(map,vec2(a*2.,time*.004+.2)).g*.7+texture2D(map,vec2(a*5.,.6-time*.003)).r*.5;
   float wisp=texture2D(map,vec2(a*3.,r*.35-time*.01)).r;
   vec3 c=vec3(1.,.93,.78)*exp(-d*26.)*1.25+vec3(1.,.67,.30)*exp(-d*6.2)*(.55+.55*ray)+vec3(.62,.34,.22)*exp(-d*2.0)*(.24+.5*ray*ray);
   c+=vec3(1.,.72,.42)*pow(ray,4.)*exp(-d*1.6)*.55;
   // accretion cloud, only once the court has fallen
   vec2 q=vec2(p.x,(p.y-.18)*1.9);float rr=length(q),tw=atan(q.y,q.x)*.15915+.38*log(max(.2,rr))-time*.006;
   float s1=texture2D(map,vec2(tw*2.,rr*.12)).r,s2=texture2D(map,vec2(tw*5.,rr*.21+.4)).g;
   float cl=smoothstep(.40,.74,s1*.6+s2*.46)*smoothstep(2.95,1.5,rr)*smoothstep(.95,1.35,rr);
   vec3 k=mix(vec3(.17,.10,.36),vec3(.90,.56,.36),clamp(exp(-(rr-1.)*1.5)*1.15,0.,1.))*(.3+s2*1.1);
   c=c*mix(1.,.86,hole)+k*cl*hole;
   float face=smoothstep(.985,1.0,r);c*=face;
   float o=clamp(max(1.-face,max(c.r,c.b)),0.,1.)*power;
   o*=smoothstep(3.,2.3,r)*smoothstep(-.6,.5,wy)*veil;
   gl_FragColor=vec4(c/max(o,.001)*o*1.,o);}`}));
 sun.material.blending=T.CustomBlending;sun.material.blendSrc=T.OneFactor;sun.material.blendDst=T.OneMinusSrcAlphaFactor;sun.renderOrder=-2;sun.userData.veil=sun.material.uniforms.veil;sun.userData.order=[-2,4];boss.add(sun);

 await rest();
 // ---- the court
 await rest();
 const world=new T.Group(),set=new T.Group();world.add(set);
 const dusk=sky({top:0x070816,mid:0x0f1330,low:0x243058,glow:0x5a6fae,glowY:-.03,glowW:.085,cloud:0x2a3158,cloudPower:.5,cloudY:.03,band:.05,stars:1});world.add(dusk);
 const globe=planet({r:900,day:0x8b7fb0,shade:0x202450,cloud:0xd6b9c4,air:0x8aa6ff,airPower:1.05,sun:[-.55,.72,.42],ambient:.10,scale:1.2});globe.position.set(980,-420,-2300);globe.rotation.z=.4;world.add(globe);
 const st=rock(5),stoneMat=new T.MeshStandardMaterial({vertexColors:true,map:st.map,normalMap:st.normalMap,roughness:.55,metalness:.12,color:0xd4d2e6,envMap:env,envMapIntensity:1.35});stoneMat.normalScale.setScalar(.75);
 const wings=[];
 for(const s of[-1,1]){
  const f=new Forge(.11),trims=[],g=new T.Group();
  pier(f,trims,s*5.6,0,6.2,78,11+s,{lean:-s*.05,s});pier(f,trims,-s*1.6,-15,4.2,82,21+s,{lean:-s*.022,s});
  pier(f,trims,s*17,-12,6.4,86,31+s,{lean:-s*.03,s});pier(f,trims,s*7,-46,5,72,41+s,{lean:0,s});
  // the broken arch between the two near piers, and its corbel
  f.at(s*4.4,25,-13,0,0,0);arcBlock(f,6.0,8.4,s>0?PI*.5:0,s>0?PI:PI*.5,-2.4,2.4,8,0x5a5664);
  f.at(-s*3.1,33.4,-14,0,0,0);f.box(0,0,0,5.6,2.6,5.6,{bevel:.3,side:0x514d5b,cap:0x6d6874,lip:0xa0969c});f.box(-s*1.6,3,0,1.4,3.4,4.6,{bevel:.2,side:0x5b5764,cap:0x77717c,lip:0xaaa09f});
  f.set(new T.Matrix4());
  for(const [x,y,z,q]of[[s*3.5,47,4.3,3.1],[-s*2.6,45,-11.6,2.0]]){const ring=[];for(let i=0;i<=28;i++){const a=i/28*TAU;ring.push(V(x+Math.cos(a)*q*.72,y+Math.sin(a)*q,z))}trims.push({points:ring,color:GOLD,width:1.5});trims.push({points:ring.map(v=>V(x+(v.x-x)*.42,y+(v.y-y)*.42,z)),color:GOLD,width:1.1});trims.push({points:[V(x,y-q*1.5,z),V(x,y+q*1.5,z)],color:GOLD,width:.8})}
  const m=f.mesh(stoneMat),n=neon(trims,{width:.34,core:.34,power:.6});n.renderOrder=4;g.add(m,n);set.add(g);wings.push({g,s,n});
 }
 await rest();
 // the ruined city on the horizon
 const f=new Forge(.08),cityTrim=[],r=rng(99);
 const tower=(x,z,w,h,k=1)=>{let y=-1;const n=3+(r()*2|0);for(let i=0;i<n;i++){const hh=h/n*(i===n-1?.6+.5*r():1),ww=w*(1-.13*i);f.box(x+(r()-.5)*w*.1,y+hh*.5,z,ww,hh,ww,{bevel:ww*.05,side:0x3a3b52,cap:0x4b4c66,lip:0x6b6b86});y+=hh}for(let i=0;i<2;i++)f.box(x+(i?1:-1)*w*.3,y+h*.07,z,w*.22,h*.16*(.5+r()),w*.22,{bevel:w*.03,side:0x3a3b52,cap:0x4b4c66})};
 for(const [x,z,w,h]of[[-22,-120,5,31],[-26,-132,4,24],[-44,-150,8,44],[-36,-108,3.4,18],[24,-126,5.4,38],[31,-118,4.4,26],[42,-150,7,34],[19,-150,4,20],[-14,-170,4,17],[13,-168,4,15],[-58,-126,7,30],[60,-130,8,40]])tower(x,z,w,h);
 await rest();
 // twin-spired gate at the vanishing point
 for(const s of[-1,1]){tower(s*4.6,-128,2.6,21);tower(s*8.4,-130,2.8,12);tower(s*12.6,-131,2.4,8)}
 for(const s of[-1,1]){f.at(s*8.6,3.2,-129);arcBlock(f,2.4,3.6,.06,PI-.06,-1,1,6,0x3a3b52)}f.set(new T.Matrix4());
 f.box(0,.2,-127,34,1.4,5,{bevel:.2,side:0x3b3b50,cap:0x55546c,lip:0x8f8490});
 await rest();
 // left: a snapped aqueduct
 f.box(-30,17,-92,15,1.6,3.4,{bevel:.2,side:0x3f4058,cap:0x585873,lip:0x8a86a0});f.box(-33,8,-92,3.2,18,3,{bevel:.2,side:0x3a3b52,cap:0x4d4e68,lip:0x77768f});f.box(-24.6,15.2,-92,3.6,1.8,3,{bevel:.2,side:0x3f4058,cap:0x585873});
 for(let i=0;i<90;i++){const s=i%2?1:-1,d=14+r()*120,x=s*(11.5+d*.085+r()*r()*20),q=.35+r()**3*3.1;f.at(x,q*.25,-d,r()*.6,r()*3,r()*.6);f.box(0,0,0,q*1.5,q*.9,q*1.2,{bevel:q*.1,side:0x3f3d4c,cap:0x565362,lip:0x807a86})}
 f.set(new T.Matrix4());set.add(f.mesh(stoneMat));
 const beacon=halo(0xffc070,13,.75,{x:2.6,y:.8});beacon.position.set(0,2.4,-122);world.add(beacon);
 const needle=neon([[V(0,0,-124),V(0,34,-124)]],{width:1.5,core:.16,power:.7,color:0x8f7bff,additive:true});needle.renderOrder=5;world.add(needle);
 await rest();
 // foreground: the lip of the dais, split and inlaid
 const lip=new Forge(.2),lipTrim=[];
 for(const s of[-1,1])for(const [x,z,w,h,a]of[[6.6,8.9,2.6,1.7,.5],[8.6,6.6,3.4,2.4,.32],[5.2,10.4,1.7,1.0,.62],[10.8,3.4,3.2,2.9,.2]]){lip.at(s*x,h*.36-.35,z,0,s*a,s*.05);lip.box(0,0,0,w,h,w*.8,{bevel:.10,side:0x2d2b36,cap:0x3b3945,lip:0x6a6470});const m=lip.m.clone();lipTrim.push({points:[V(-w*.42,h*.5+.01,w*.33),V(w*.42,h*.5+.01,w*.33)].map(v=>v.applyMatrix4(m)),color:GOLD},{points:[V(w*.3,h*.5,w*.41),V(w*.12,-h*.3,w*.41)].map(v=>v.applyMatrix4(m)),color:GOLD,width:.8})}
 lip.set(new T.Matrix4());const lipM=lip.mesh(stoneMat),lipN=neon(lipTrim,{width:.10,core:.36,power:.55});world.add(lipM,lipN);

 await rest();
 // ---- the storm of masonry (second half of the fight)
 const storm=new T.Group();world.add(storm);const halo2=new T.Group();boss.add(halo2);const shards=[];
 const wedge=(r0,w,a,seed)=>{const g=new T.Group(),q=new Forge(1.5),tr=[];const n=Math.ceil(a*14),d=w*.30;
  arcBlock(q,r0-w*.5,r0+w*.5,-a/2,a/2,-d,d,n,0x8a8698,-.001,.012);arcBlock(q,r0-w*.62,r0-w*.5,-a/2,a/2,-d*1.25,d*1.25,n,0xa8a2b0,-.001,.03);arcBlock(q,r0+w*.5,r0+w*.62,-a/2,a/2,-d*1.25,d*1.25,n,0xa8a2b0,-.001,.03);
  for(const k of[-.36,.36]){const p=[];for(let i=0;i<=n*2;i++){const t=mix(-a/2,a/2,i/n/2);p.push(V(Math.cos(t)*(r0+k*w),Math.sin(t)*(r0+k*w),d+.004))}tr.push({points:p,color:GOLD})}
  const c=[];for(let i=0;i<=20;i++){const t=i/20*TAU;c.push(V(r0+Math.cos(t)*w*.30,Math.sin(t)*w*.30,d+.006))}tr.push({points:c,color:GOLD,width:1.3},{points:c.map(v=>V(r0+(v.x-r0)*.45,v.y*.45,v.z)),color:GOLD});
  const nn=neon(tr,{width:w*.055,core:.36,power:.75});nn.renderOrder=4;g.add(q.mesh(stoneMat),nn);return g};
 for(const [r0,w,a,at,sp,tilt,z]of[[1.78,.33,.92,2.35,.085,[.08,.30,0],-.75],[1.78,.33,.62,3.62,.085,[.08,.30,0],-.75],[1.78,.32,.98,.62,.085,[.08,.30,0],-.75],[1.78,.32,.50,5.1,.085,[.08,.30,0],-.75],[2.5,.30,.46,1.72,-.05,[-.14,-.26,0],-2.0],[2.5,.30,.56,2.9,-.05,[-.14,-.26,0],-2.0],[2.5,.30,.42,.1,-.05,[-.14,-.26,0],-2.0],[2.5,.30,.5,4.5,-.05,[-.14,-.26,0],-2.0]]){const g=new T.Group(),i=wedge(r0,w,a,1);g.rotation.set(...tilt);g.add(i);halo2.add(g);shards.push({g,i,at,sp,z})}
 await rest();
 // the severed causeway that hangs in the air at the right
 const road=new T.Group(),rf=new Forge(.14),rt2=[];const curve=u=>V(15.5+Math.sin(u*2.5)*5.6-u*3.2,3.6+u*.2+Math.max(0,u-.9)*0,-4-u*30);
 for(let i=0;i<22;i++){const a=curve(i/22),b=curve((i+1)/22),d=b.clone().sub(a).normalize(),n=V(-d.z,0,d.x).multiplyScalar(2.6);rf.face([a.clone().add(n),a.clone().sub(n),b.clone().sub(n),b.clone().add(n)],0x59555f);const dn=V(0,-1.4,0);rf.face([a.clone().sub(n),a.clone().sub(n).add(dn),b.clone().sub(n).add(dn),b.clone().sub(n)],0x3d3a47);rf.face([a.clone().add(n).add(dn),a.clone().add(n),b.clone().add(n),b.clone().add(n).add(dn)],0x3d3a47)}
 for(const k of[-2.25,-1.7,1.7,2.25]){const p=[];for(let i=0;i<=22;i++){const a=curve(i/22),d=curve(Math.min(1,(i+1)/22+.001)).sub(curve(i/22)).normalize();p.push(a.add(V(-d.z,0,d.x).multiplyScalar(k)).add(V(0,.05,0)))}rt2.push({points:p,color:GOLD})}
 road.add(rf.mesh(stoneMat),neon(rt2,{width:.17,core:.36,power:.85}));storm.add(road);

 const twin=low?null:mirrored(set);if(twin)world.add(twin);
 const floor=mirrorFloor({deep:[.030,.030,.050],sheen:[.20,.19,.26],far:[.24,.27,.42],farRange:[-88,-170],clear:.5,map:st.map,uniforms:{gate:{value:0}},head:'uniform float gate;',body:`
   float cz=length(p-vec2(0.,-13.));
   float tile=max(seam(p.x*.19,.012),seam(p.y*.19,.012));c*=1.-.55*tile;
   float g=0.;g=max(g,line(cz-5.2,.04));g=max(g,line(cz-6.0,.025));g=max(g,line(cz-8.6,.05));g=max(g,line(cz-9.2,.035));g=max(g,line(cz-13.5,.055));g=max(g,line(cz-14.3,.04)*step(.35,fract(atan(p.x,p.y+13.)*3.6)));g=max(g,line(cz-21.,.06));
   g=max(g,line(cz-2.4,.04));
   vec2 q=vec2(abs(p.x),p.y);float k=max(line(q.x-1.9-max(0.,q.y-8.4)*.0,.05)*step(7.4,q.y),line(q.y-7.4,.05)*step(1.9,q.x)*step(q.x,4.6));g=max(g,k);
   float lead=line(q.x-.75,.03)*step(p.y,-8.)*step(-60.,p.y);g=max(g,lead*.8);
   float bloom=haze(cz-8.8,.55)+haze(cz-13.8,.6)*.8+haze(cz-5.5,.45)*.7;
   c+=gold*(g*(.74+.35*sin(time*.8-cz*.35))+bloom*.10)*(1.+charge*.8)*smoothstep(-80.,-10.,p.y);see*=1.-g*.6;
   c+=vec3(1.,.70,.38)*haze(p.x,2.6)*smoothstep(-14.,-78.,p.y)*.34*(1.-gate*.5);`});
 world.add(floor);
 const shore=cliff({z:80,material:stoneMat,tones:[0x5a5674,0x47435e,0x6c6888],lip:0xa6a0c0,line:0xffcf7a});world.add(shore);
 const dust=motes(150,{size:[60,42,80],color:0xffcf80,color2:0xa98bff,px:1.25,speed:.16,seed:14,power:.9});dust.position.set(0,18,-34);world.add(dust);
 const haze=[[0,4,-104,230,20,0x7e92d8,.32],[-26,3,-60,70,12,0x6f83c8,.2],[26,3,-60,70,12,0x6f83c8,.2]].map(([x,y,z,w,h,c,p],i)=>{const o=mist({w,h,color:c,power:p,seed:3+i,scale:[2.4,.5]});o.position.set(x,y,z);world.add(o);return o});

 const chunks=[];{const q=new Forge(1.5),rr=rng(7);for(let i=0;i<26;i++){const g=new Forge(1.5),a=rr()*TAU,b=Math.acos(rr()*2-1),n=V(Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)),u=V(0,1,0).cross(n).normalize(),v=n.clone().cross(u),s=.16+.16*rr();const p=Array.from({length:5},(_,j)=>{const t=j/5*TAU,w=s*(.7+.6*rr());return n.clone().multiplyScalar(R).addScaledVector(u,Math.cos(t)*w).addScaledVector(v,Math.sin(t)*w)});const c=n.clone().multiplyScalar(R*.72);g.face(p.map(x=>x.clone().sub(n.clone().multiplyScalar(R*.9))),0xffffff);for(let j=0;j<5;j++)g.tri(p[(j+1)%5].clone().sub(n.clone().multiplyScalar(R*.9)),p[j].clone().sub(n.clone().multiplyScalar(R*.9)),c.clone().sub(n.clone().multiplyScalar(R*.9)),0xffffff);const m=g.mesh(new T.MeshStandardMaterial({color:0x0b0812,roughness:.12,metalness:.1,envMap:env,envMapIntensity:2.4,emissive:0x5a20c0,emissiveIntensity:.05,fog:false}));m.position.copy(n).multiplyScalar(R*.9);m.visible=false;boss.add(m);chunks.push(m)}}
 const boom=burst([...chunks,...orbits.map(o=>o.g)],3),nova=halo(0xd9b8ff,5.4,1),nova2=halo(0xffd9a0,3.4,1);boss.add(nova,nova2);
 let fallen=0,seen=null;
 return {boss,world,shore,env:rt,fog:{color:0x33447a,density:.0052},light:{hemi:[0xa9b8f0,0x5a4a5c,1.5],key:[0xffd6a0,3.0,-1,7,-9],fill:[0xc4d0ff,3.4,-4,5,7],kick:[0xffa85a,.8,4,-2,4]},depth:58,tilt:.105,fit:.96,bloom:1.0,vignette:.3,
  strikes:true,
  frame(s){
   const {t,arrive:k,phase,flash,thump,heat,rage}=s,m=s.motion,L=s.extra||{};
   dusk.tick(t);globe.tick(t);dust.tick(t);haze.forEach(h=>h.tick(t));sun.material.uniforms.time.value=m?t:0;ball.material.uniforms.time.value=t;
   // the court falls once, on phase two; `s.fall` lets a rehearsal pin it
   const goal=s.fall??(phase>=2||s.finale?1:0);if(seen===null||t<seen||!m)fallen=goal;else fallen+=(goal-fallen)*(1-Math.exp(-(t-seen)*.85));seen=t;const F=clamp(fallen),E=F*F*(3-2*F);
   const cr=mix(.80,.62,E);
   boss.updateMatrixWorld();const low2=boss.worldToLocal(V(boss.position.x*1.4,2.2,boss.position.z-boss.scale.x*3.1)).y;sun.position.set(mix(.02,.0,E),mix(1.12*1.55,low2,E),-3.1);sun.scale.setScalar(cr*6*1.55);sun.material.uniforms.hole.value=E;
   const dawn=L.dark!==undefined?1-L.dark:1;sun.material.uniforms.power.value=s.dead!=null?Math.max(0,1-s.dead*.2):mix(.25,1,ease(0,.3,k))*dawn;
   wings.forEach(({g,s:q,n},i)=>{const side=Math.max(12.5,.80*.589*78*(s.aspect||.46));g.position.set(q*(side+E*9),-E*E*40,-62-E*4);g.rotation.z=-q*E*.34;g.visible=E<.985;n.power(.62+.2*thump+heat*.3)});if(twin)follow(wings.map(w=>w.g));
   beacon.power(.75*(1-E));needle.power(.62*(1-E)*(.8+.2*Math.sin(t*2)));
   storm.visible=E>.01;const spin=m?t:0;shards.forEach(({g,i,at,sp,z},n)=>{const a=at+spin*sp*2.1;i.rotation.z=a;g.position.set(0,-(1-E)*(3.4+n%3),z);g.scale.setScalar(.6+.4*E)});halo2.visible=E>.01;road.position.y=-(1-E)*18+(m?.35*Math.sin(t*.4):0);
   floor.tick(t,heat*.5+thump*.25);floor.material.uniforms.gate.value=E;
   if(s.dead!=null){
    const d=s.dead,v=Math.max(0,1-d*.75);body.visible=d<.55;const c=d<.55?1-.55*ease(0,.5,d):1;body.scale.setScalar(c);chunks.forEach(x=>{x.visible=d>.42});boom(Math.max(0,d-.42)*.8);
    starMat.userData.core.value=ease(0,.5,d)*1.5;nova.power(d<.42?d*1.6:Math.max(0,1.25*Math.exp(-(d-.42)*2)));nova2.power(d<.42?0:Math.max(0,1.1*Math.exp(-(d-.42)*1.3)));
    veins.power(1+d*2);wounds.power(1+d*2);knots.forEach(h=>h.power(v));stare.power(v);flare.power(v);spark.power(v);return;
   }
   body.visible=true;nova.power(0);nova2.power(0);chunks.forEach(x=>x.visible=false);
   const appear=L.appear??ease(.0,.24,k);
   body.scale.setScalar(mix(.72,1,out(0,1,appear))*(1+thump*.008));body.position.set(0,m?.022*Math.sin(t*.9):0,0);body.rotation.set(-heat*.05,(m?.05*Math.sin(t*.31):0),(m?.022*Math.sin(t*.4):0)+flash*.02);
   const act=s.act,W=swing(act,null,{draw:.85,snap:.12,rest:.46}),wind=W.wind*(1-W.blow),blow=W.blow,g=gather(act),look=s.look?.[0]||0;
   // it leans in over the row, draws its breath of light, and the whole star kicks
   body.position.y+=wind*.07-blow*.06;body.position.z=-wind*.16+blow*.26;body.rotation.x+=act?.10*g-wind*.05+blow*.12:0;body.rotation.y+=look*.16*g;
   scythe.visible=false;if(act)strike(s,W,g);
   const awake=L.open??[1,1,1,1][phase]*ease(.72,.9,k),blink=(t*.19+.4)%1<.026&&k>=1&&L.open===undefined?Math.abs(((t*.19+.4)%1)/.026*2-1):1;
   eye.scale.set(1,Math.max(.035,awake*blink*(1-.10*heat+.05*flash)),1);
   const u=ball.material.uniforms;u.gaze.value.set(clamp((s.look?.[0]||0)*.17,-.2,.2),clamp((s.look?.[1]||0)*.035,-.05,.04));u.charge.value=heat+(phase>2?.25:0);u.flash.value=flash;u.pupil.value=1-.46*heat+.12*thump;u.wake.value=.25+.75*awake;
   stare.power(awake*(.36+heat*1.3+.12*thump+flash*.4));
   const ache=ease(.4,.8,k);veins.power((.78+.2*thump+heat*.5+flash*.8)*ache);wounds.power(phase>0?(.35+.28*phase+.2*thump+flash)*ache:0);knots.forEach((h,i)=>h.power((.62+.3*Math.sin(t*2.3+i)*.5+flash+heat*.4)*ache));flare.power((.7+.14*thump)*ache);spark.power(.8*ache);
   starMat.userData.heat.value=heat*.8+thump*.1;starMat.userData.hurt.value=flash*.32;starMat.userData.core.value=phase>2?.05+.03*Math.sin(t*2.2):0;goldMat.emissiveIntensity=.42+heat*.6+flash*.7+thump*.1;
   orbits.forEach((o,i)=>{const q=L.lock?L.lock[i]:back(.16+i*.14,.5+i*.14,k);const w=(m?t*[.20,-.13,.10][i]*(1+phase*.22):0)*(1);o.spin.rotation.y=.0+.34*Math.sin(w)+(1-q)*(i%2?-2.6:2.6);o.g.scale.setScalar(1+(1-q)*2.6);o.g.visible=q>.02&&(i<2||phase<3);o.g.rotation.z=o.q[2]+(m?.03*Math.sin(t*.37+i):0)+heat*.05});
  },
  dispose(){rt.dispose()}};
 function strike(s,W,g){
  const {act,fury,t}=s,z=act.size,from=s.from(body,V((s.look?.[0]||0)*.12,.02,R*1.02));
  if(act.kind==='sweep'){ // the shard swings along the row through the spots it takes
   const e=act.strikes[0];if(e?.aim){const right=e.aim.includes(2),far=e.aim.includes(1)?1:right?2:0,dir=right?-1:1,u=e.to>0?0:ease(0,.17,-e.to),show=ease(0,.4,act.call)*(e.to<0?1-ease(.2,.5,-e.to):1);
    const a=s.reach(right?2:0,1.6),b=s.reach(far,1.6);a.x-=dir*.40;b.x+=dir*.20;const p=a.lerp(b,u);p.y+=.03*Math.sin(t*22)*(e.to>0?ease(.6,0,e.to):0);
    scythe.visible=show>.01;scythe.position.copy(p);scythe.rotation.set(.12,0,dir*(PI*.5+.25-ease(.55,0,Math.max(0,e.to))*.5+u*1.1));scythe.scale.setScalar(show*(1.0+u*.15));
    const w=boss.localToWorld(p.clone());fury.glow(w,{size:z*3,power:show*(.35+.6*u),color:0xffc060});if(u>0&&e.to>-.32){const st=boss.localToWorld(s.reach(right?2:0,1.6).add(V(-dir*.4,0,0)));fury.beam(st,w,{w0:z*.1,w1:z*.55,power:.8*(1-ease(.16,.32,-e.to)),color:0xffb648,core:.2})}
    if(e.to>0)fury.beam(from,w,{w0:z*.03,w1:z*.05,power:show*.5,color:0xffc060,core:.5})}
   land(s,{color:0xffb040,size:z*2.5});return;
  }
  for(const e of act.strikes)if(e.aim)for(const l of e.aim){const to=act.at[l],end=to.clone().addScaledVector(to.clone().sub(from).normalize(),z*1.1),a=-e.to;
   if(e.to>0&&e.age>=0){const q=ease(.9,0,e.to);fury.beam(from,to,{w0:z*.04,w1:z*(.05+.09*q),power:.20+.6*q,color:0xb06cff,core:.5})}
   else if(a>=0&&a<.34){const v=ease(.13,.34,a);fury.beam(from,end,{w0:z*.46,w1:z*1.15,tail:v*.97,power:1.1,color:0x9a4cff,core:.24});fury.beam(from,end,{w0:z*.75,w1:z*1.8,tail:v*.97,power:.42,color:0xffb648,core:0})}}
  fury.glow(from,{size:z*(1.2+3.0*g*(1-W.blow)+2.6*W.blow),power:.25+g*.7+W.blow*.6,color:0xb87cff});land(s,{color:0xa45cff,size:z*2.8});
 }
}

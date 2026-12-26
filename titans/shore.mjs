// Kagero's place. A lake with no wind on it, a road of gates standing in the
// water, a field of swords nobody came back for, and the moon it practised on.
import {T,V,PI,TAU,clamp,mix,ease,rng,hex,Forge,alloy,brushed,stone,halo,motes,mist,noiseField,dataMap,once,neon,rest} from './kit.mjs';
import {sky,fbm,ridge,terrain,mirrorFloor,mirrored,aboveGround} from './land.mjs';
import {bladeGeometry,bladeSteel} from './katana.mjs';

const MOON=V(26,64,-300),RADIUS=66,DIR=MOON.clone().sub(V(0,5,15)).normalize();
// Cut through in one stroke. The halves have drifted apart and nothing holds them.
function moon(){
 const map=once('selene',()=>{const n=512,a=noiseField(n,5,7,211),b=noiseField(n,17,5,87,true),h=new Float32Array(n*n),r=rng(12);
  for(let i=0;i<h.length;i++)h[i]=a[i]*.75+b[i]*.18;
  for(let k=0;k<90;k++){const x=r()*n,y=r()*n,R=3+Math.pow(r(),4)*46;for(let j=-Math.ceil(R*1.5);j<=R*1.5;j++)for(let i=-Math.ceil(R*1.5);i<=R*1.5;i++){const d=Math.hypot(i,j)/R;if(d>1.5)continue;const q=((y+j+n*4)%n|0)*n+((x+i+n*4)%n|0);h[q]+=d<1?-.10*(1-d*d)+.05*Math.max(0,1-Math.abs(d-1)*7):.05*Math.max(0,1-(d-1)*3.4)}}
  return dataMap(n,(x,y,i)=>{const X=(x+1)%n,Y=(y+1)%n;return [h[i],.5+(h[y*n+X]-h[i])*7,.5+(h[Y*n+x]-h[i])*7]})});
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{map:{value:map},t:{value:0},two:{value:0},heat:{value:0},dim:{value:1}},
  vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform sampler2D map;uniform float t,two,heat,dim;
   void main(){vec2 d=normalize(vec2(.80,.60)),n=vec2(-d.y,d.x);float s=dot(p,n)-.06,side=s>0.?1.:-1.,gap=.050+.030*two;
    vec2 q=p-side*(n*gap*.5+d*gap*.95);float r=length(q);
    vec3 pale=mix(vec3(.90,.95,1.),vec3(1.,.42,.40),two),deep=mix(vec3(.33,.40,.60),vec3(.34,.04,.08),two);
    float rim=length(p),out_=exp(-max(0.,rim-.98)*5.2)*.30+exp(-max(0.,rim-.98)*1.7)*.11;
    vec3 glow=mix(vec3(.55,.70,1.),vec3(1.,.20,.24),two)*out_*smoothstep(1.62,1.05,rim);
    float on=(1.-smoothstep(.985,.999,r))*step(gap*.5,abs(s));
    float z=sqrt(max(0.,1.-r*r));vec2 u=q/(1.+z)*.62+.5;vec3 h=texture2D(map,u).rgb,h2=texture2D(map,u*2.7+.31).rgb;
    vec3 N=normalize(vec3(q-(h.gb-.5)*.42-(h2.gb-.5)*.20,z+.10));float l=clamp(dot(N,normalize(vec3(-.55,.42,.72)))*1.25+.12,0.,1.);
    vec3 c=mix(deep,pale,l)*(.52+.86*smoothstep(.30,.72,h.r*.72+h2.r*.28));
    float near=abs(s)-gap*.5,wall=exp(-near*26.);c=mix(c,vec3(1.,.16,.24),wall*.55)+vec3(1.,.25,.30)*exp(-near*90.)*1.1;
    vec3 seam=vec3(1.,.10,.18)*exp(-pow(s/(gap*.55),2.))*smoothstep(1.14,.90,rim)*(.85+.25*sin(t*1.7)+heat*.5);
    float a=max(on,0.);gl_FragColor=vec4((c*on+glow*(1.-on)+seam*(1.-on))*dim,a);}`,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor});
 const o=new T.Mesh(new T.PlaneGeometry(3.4,3.4),m);o.scale.setScalar(RADIUS);o.position.copy(MOON);o.renderOrder=-8;o.userData.order=[-8,2];o.u=m.uniforms;return o;
}
function gate(f,w,h,{tone=0x7c1a1e,cap=0x15131a,age=1}={}){
 const R=hex(tone),K=hex(cap),r=w*.034,x=w*.5;
 for(const s of[-1,1]){const a=V(s*x*1.045,-2,0),b=V(s*x*.965,h*.93,0);f.rod(a,b,r*1.16,18,{r2:r*.94,col:R});f.rod(V(s*x*1.045,-2,0),V(s*x*1.035,h*.085,0),r*1.62,18,{r2:r*1.42,col:K});f.rod(V(s*x*.967,h*.875,0),V(s*x*.966,h*.905,0),r*1.32,18,{col:K})}
 // the lintel lifts at its ends
 const n=18,beam=(y,H,L,up,d,col,lip)=>{const top=[],bot=[];for(let i=0;i<=n;i++){const u=i/n*2-1,q=up*Math.pow(Math.abs(u),2.6);bot.push([u*L,y+q]);top.push([u*L*1.012,y+H+q*1.06])}f.extrude([...bot,...top.reverse()],-d,d,{bevel:w*.006,backBevel:w*.006,cap:col,lip:lip||col.clone().multiplyScalar(1.7),side:col.clone().multiplyScalar(.6)})};
 beam(h*.985,h*.060,w*.735,h*.075,r*1.9,K,hex(0x4a3a40));beam(h*.925,h*.060,w*.690,h*.066,r*1.45,R);
 f.box(0,h*.735,0,w*1.20,h*.052,r*1.5,{bevel:w*.005,cap:R,lip:R.clone().multiplyScalar(1.6),side:R.clone().multiplyScalar(.6)});f.box(0,h*.843,0,w*.050,h*.165,r*1.2,{bevel:w*.004,cap:R,side:R.clone().multiplyScalar(.6)});
 f.box(0,h*.845,r*1.4,w*.088,h*.120,r*.5,{bevel:w*.006,cap:K,lip:hex(0xc89a50),side:K});
}
function lantern(f,x,y,z,k=1){
 const S=hex(0x53545f),D=hex(0x34353f),m=f.m.clone();f.m.multiply(new T.Matrix4().makeTranslation(x,y,z)).multiply(new T.Matrix4().makeScale(k,k,k));
 f.lathe([[.95,-.6],[.95,.25],[.62,.45],[.34,.60],[.30,1.9],[.40,2.1],[.80,2.35],[.84,2.6]],6,{smooth:false,col:q=>q<2?D:S});
 for(let i=0;i<6;i++){const a=i/6*TAU+PI/6;f.rod(V(Math.sin(a)*.58,2.6,Math.cos(a)*.58),V(Math.sin(a)*.56,3.45,Math.cos(a)*.56),.10,4,{col:S,smooth:false})}
 f.lathe([[.50,3.42],[1.18,3.36],[1.24,3.50],[.62,3.90],[.22,4.08],[.24,4.24],[.15,4.42],[.0001,4.60]],6,{smooth:false,col:q=>q<2?D:S});f.m.copy(m);
}
function tree(f,tips,x,y,z,h,seed,lean){
 const r=rng(seed),bark=hex(0x2a2228);
 (function grow(a,d,l,w,n){const b=a.clone().addScaledVector(d,l),k=V((r()-.5)*.5,.12*r(),(r()-.5)*.5);const mid=a.clone().lerp(b,.5).addScaledVector(k,l*.22);f.rod(a,mid,w,7,{r2:w*.84,col:bark,smooth:false});f.rod(mid,b,w*.84,7,{r2:w*.68,col:bark,smooth:false});
  if(n<=2)tips.push([b,n]);if(!n)return;const c=n>3?2:2+(r()<.6?1:0);for(let i=0;i<c;i++){const e=d.clone().add(V((r()-.5)*1.7+lean*.24,(r()-.30)*.75,(r()-.5)*1.5)).normalize();grow(b,e,l*(.66+.16*r()),w*.62,n-1)}})(V(x,y,z),V(lean*.35,1,.05).normalize(),h*.34,h*.036,5);
}
// Silver grass, one blade and one plume at a time, all in one draw.
function grass(count,place){
 const g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(1,1,1,6);b.translate(0,.5,0);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv);
 const a=[],c=[];for(let i=0;i<count;i++){const q=place(i);a.push(q.x,q.y,q.z,q.h);c.push(q.s,q.w,q.plume,q.yaw)}
 g.setAttribute('root',new T.InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('kind',new T.InstancedBufferAttribute(new Float32Array(c),4));g.instanceCount=count;
 const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:{value:0},gust:{value:0},two:{value:0}},
  vertexShader:`attribute vec4 root,kind;varying vec2 q;varying vec3 c;varying float air,pl;uniform float t,gust,two;
   void main(){float v=uv.y,s=kind.x,h=root.w;float roll=sin(root.x*.21+root.z*.13-t*1.25)*.5+.5;float bend=(.16+.30*roll*(1.+gust)+.05*sin(t*2.3+s*40.))*(.55+.9*fract(s*7.7));
    float w=kind.y*(kind.z>.5?mix(.16,1.,smoothstep(.62,.78,v))*(1.-.35*smoothstep(.86,1.,v)):(1.-v*.92));
    vec3 p=root.xyz;float cy=cos(kind.w),sy=sin(kind.w);p.x+=position.x*w*cy;p.z+=position.x*w*sy;p.y+=h*v*(1.-bend*bend*v*.35);p.x-=h*bend*v*v*.95;p.z+=h*(fract(s*3.1)-.5)*.35*v*v;
    q=vec2(uv.x,v);pl=kind.z;vec4 m=modelViewMatrix*vec4(p,1.);air=exp(-pow(-m.z*.0072,2.));
    float lit=.35+.65*v;c=mix(vec3(.040,.050,.085),vec3(.34,.42,.60),v*v)*lit*(.75+.5*roll);vec3 plume=mix(vec3(.62,.72,.92),vec3(.95,.50,.52),two);c=mix(c,plume*(.55+.60*roll),smoothstep(.58,.76,v)*pl);
    gl_Position=projectionMatrix*m;}`,
  fragmentShader:`varying vec2 q;varying vec3 c;varying float air,pl;uniform float two;void main(){float x=abs(q.x-.5)*2.;
    if(pl>.5&&q.y>.62){float n=fract(sin(floor(q.y*46.)*12.99+floor(q.x*9.)*78.2)*43758.5);if(x>.35+.65*n*(1.-smoothstep(.93,1.,q.y)))discard;}
    vec3 k=c*(1.-.35*x);gl_FragColor=vec4(mix(mix(vec3(.10,.10,.20),vec3(.22,.05,.10),two),k,air),1.);}`});
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.u=m.uniforms;return o;
}
function leaves(tips,per,seed){
 const r=rng(seed),n=tips.length*per,g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(1,1);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv);const a=[],c=[];
 for(const [p,k]of tips)for(let i=0;i<per;i++){const R=(k?1.5:2.5)*Math.cbrt(r()),u=r()*TAU,v=Math.acos(2*r()-1);a.push(p.x+Math.sin(v)*Math.cos(u)*R*1.35,p.y+Math.cos(v)*R*.62+.3,p.z+Math.sin(v)*Math.sin(u)*R,.34+.42*r());c.push(r(),r(),r(),Math.cos(v))}
 g.setAttribute('root',new T.InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('kind',new T.InstancedBufferAttribute(new Float32Array(c),4));g.instanceCount=n;
 const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:{value:0},gust:{value:0}},
  vertexShader:`attribute vec4 root,kind;varying vec2 q;varying vec3 c;varying float air;uniform float t,gust;
   void main(){vec3 p=root.xyz;float s=kind.x*6.28;p.x-=(.10+.14*gust)*(1.+sin(t*1.5+root.x*.4+root.z*.3));p.y+=.05*sin(t*2.2+s*3.);
    float a=s+.5*sin(t*1.9+s*5.),e=kind.y*6.28;vec3 X=vec3(cos(a),sin(a)*.5,sin(a)*.8),Y=normalize(vec3(-sin(a)*sin(e),cos(a),cos(e)));p+=(X*position.x+Y*position.y)*root.w;
    q=uv-.5;float up=kind.w*.5+.5;c=mix(vec3(.20,.012,.030),vec3(.86,.085,.090),up*up*.75+.25*kind.z);c+=vec3(.26,.20,.30)*pow(up,3.)*.55*kind.y;
    vec4 m=modelViewMatrix*vec4(p,1.);air=exp(-pow(-m.z*.0062,2.));gl_Position=projectionMatrix*m;}`,
  fragmentShader:`varying vec2 q;varying vec3 c;varying float air;void main(){float a=atan(q.y,q.x),r=length(q)*2.;float leaf=.42+.50*pow(abs(cos(a*2.5)),.7);if(r>leaf)discard;gl_FragColor=vec4(mix(vec3(.13,.06,.14),c*(.7+.5*r),air),1.);}`});
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.u=m.uniforms;return o;
}
function hills(z,h,seed,tone,w=900){
 const s=new T.Shape(),n=90;s.moveTo(-w/2,-10);for(let i=0;i<=n;i++){const u=i/n,x=(u-.5)*w;s.lineTo(x,h*(.18+.95*Math.pow(ridge(u*5+seed,seed*3.1,5),1.4)*(.55+.45*Math.abs(u-.5)*2)))}s.lineTo(w/2,-10);
 const o=new T.Mesh(new T.ShapeGeometry(s),new T.ShaderMaterial({fog:false,uniforms:{a:{value:hex(tone).convertLinearToSRGB()},b:{value:hex(0x232448).convertLinearToSRGB()},r:{value:hex(0x4a1226).convertLinearToSRGB()},two:{value:0},h:{value:h}},vertexShader:'varying float y;void main(){y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float y;uniform vec3 a,b,r;uniform float two,h;void main(){float k=smoothstep(h*.75,-2.,y);gl_FragColor=vec4(mix(a,mix(b,r,two),k*.85),1.);}'}));o.position.z=z;o.renderOrder=-7;o.userData.order=[-7,2];o.u=o.material.uniforms;return o;
}
export async function createShore({env,low,armour,gold}){
 const world=new T.Group(),r=rng(77),set=new T.Group();world.add(set);
 const dome=sky({top:0x04050e,mid:0x0c1026,low:0x241a3c,glow:0x5a2a4a,glowY:.02,glowW:.12,cloud:0x2c3150,cloudPower:.72,cloudY:.20,band:.16,stars:1.15});world.add(dome);
 const M=moon();world.add(M);const far=[hills(-430,46,3,0x0e1024),hills(-300,24,8,0x090a18)];world.add(...far);await rest();
 const wood=alloy({plate:brushed(4),envMap:env,envMapIntensity:.55,roughness:1.15,metalness:.16}),rock=alloy({envMap:env,envMapIntensity:.35,roughness:.95,metalness:.02}),s=stone(5);rock.map=s.map;rock.normalMap=s.normalMap;for(const q of[wood,rock])aboveGround(q,-.4);
 // the road of gates
 const gates=[];for(const [z,w,h]of[[-66,46,47],[-108,40,40],[-150,37,36],[-196,35,33],[-250,34,31]]){const f=new Forge(.16);gate(f,w,h,{tone:0x8c1c22});const g=new T.Group();g.add(f.mesh(wood));g.position.z=z;set.add(g);gates.push(g);await rest()}
 // a rope across the first of them, and folded paper
 {const f=new Forge(.4),n=28,at=u=>V((u-.5)*39,34.2-3.6*(1-Math.pow(u*2-1,2)),1.8);for(let i=0;i<n;i++){const a=at(i/n),b=at((i+1)/n),t=1-Math.abs(i/n-.5)*1.1;f.rod(a,b,.62*t+.2,9,{col:hex(i%2?0xa89468:0x7c6a48),smooth:false})}
  for(const u of[.18,.34,.66,.82]){const p=at(u);let x=p.x,y=p.y-.5;for(let k=0;k<4;k++){const d=k%2?.75:-.75;f.face([V(x-.55,y,1.9+k*.02),V(x+.55,y,1.9+k*.02),V(x+.55+d,y-1.55,1.9+k*.02),V(x-.55+d,y-1.55,1.9+k*.02)].reverse(),hex(0xe8ecf4));x+=d;y-=1.45}}
  const o=f.mesh(wood);o.position.z=0;gates[0].add(o)}
 // two banks, lanterns, two old maples
 const banks=[-1,1].map(side=>{const g=new T.Group(),shape=(x,z)=>{const e=Math.abs(x),k=ease(0,11,e-1.2*fbm(z*.09+side*7,2,3)*4);return -1.3+3.6*k*(.55+.75*fbm(x*.13+side*20,z*.10,4))+e*.045};
  const t=terrain({x0:side*0,x1:side*58,z0:18,z1:-150,nx:26,nz:52,shape,uv:.10,material:rock,paint:(x,y,z,n,c)=>{const k=.32+.55*clamp((y+1)/5);c.setRGB(.20*k*1.6,.21*k*1.6,.30*k*1.6)}});if(side<0){const i=t.geometry.index.array;for(let k=0;k<i.length;k+=3){const q=i[k+1];i[k+1]=i[k+2];i[k+2]=q}t.geometry.computeVertexNormals()}
  g.add(t);g.side=side;g.shape=shape;set.add(g);return g});await rest();
 const stones=[],lamps=[];for(const b of banks){const f=new Forge(.3);for(const [x,z,k]of[[5.4,-16,.95],[6.2,-40,1.10],[7.4,-68,1.25],[8.2,-100,1.4]]){lantern(f,b.side*x,b.shape(x*b.side,z)-.1,z,k);lamps.push([b,b.side*x,b.shape(x*b.side,z)+2.95*k,z,k])}b.add(f.mesh(rock))}
 const flames=[];for(const [b,x,y,z,k]of lamps){const h=halo(0xffa24a,5.2*k,.95),c=halo(0xffe0a0,1.5*k,1.1);h.position.set(x,y,z);c.position.set(x,y,z);b.add(h,c);flames.push(h,c)}
 await rest();
 const canopy=[];for(const [i,x,z,h,ln]of[[0,-17,-60,24,.9],[1,19,-78,27,-.8]]){const b=banks[i],f=new Forge(.3),tips=[];tree(f,tips,x,b.shape(x,z)-.5,z,h,31+i*7,ln);b.add(f.mesh(rock));const l=leaves(tips,low?7:15,5+i);b.add(l);canopy.push(l);await rest()}
 for(const b of banks){const n=low?520:1250,q=grass(n,i=>{const e=2.6+Math.pow(r(),1.35)*34,z=7-Math.pow(r(),.85)*112,plume=r()<.55;return {x:b.side*e,y:b.shape(b.side*e,z)-.15,z,h:(plume?2.9:1.7)+1.4*r(),w:plume?.46:.17,s:r(),plume:plume?1:0,yaw:(r()-.5)*1.4}});b.add(q);canopy.push(q)}
 await rest();
 // the swords nobody came back for
 const count=low?26:46,blades=bladeGeometry(9),grip=new Forge(1);grip.rod(V(0,-.02,0),V(0,.012,0),.10,10,{col:hex(0x4a3c2c),smooth:false});grip.rod(V(0,-.36,0),V(0,-.02,0),.030,7,{col:hex(0x2c1c22),smooth:false});
 const steel=bladeSteel(env,{shine:.8});steel.fog=true;steel.userData.u.lit.value=.16;steel.userData.u.keen.value=.10;const A=new T.InstancedMesh(blades,steel,count*2),B=new T.InstancedMesh(grip.geometry(),armour,count*2),m=new T.Matrix4(),e=new T.Euler();A.frustumCulled=B.frustumCulled=false;
 const field=[];for(let i=0;i<count*2;i++){const b=banks[i%2],wet=r()<.30,x=wet?-.8-1.2*r():2.4+Math.pow(r(),1.4)*24,z=(wet?-17:-5)-Math.pow(r(),.9)*96,L=3.1+1.5*r();field.push({b,x,z,L,y:wet?L*.66-.35:b.shape(b.side*x,z)+L*.70,rx:PI+(r()-.5)*.55,rz:(r()-.5)*.62,ry:r()*TAU})}
 set.add(A,B);await rest();
 const water=mirrorFloor({deep:[.012,.016,.040],sheen:[.10,.13,.24],far:[.135,.120,.235],farRange:[-150,-260],clear:.66,size:900,z:-330,uniforms:{moonDir:{value:DIR},two:{value:0},stir:{value:0}},head:'uniform vec3 moonDir;uniform float two,stir;',
  body:`vec2 r1=texture2D(map,p*vec2(.030,.055)+vec2(time*.006,time*.010)).rg-.5,r2=texture2D(map,p*vec2(.12,.21)-vec2(time*.012,-time*.017)).rg-.5;
   float dc=length(p-vec2(craft.x,craft.z)),wv=sin(dc*2.6-time*5.2)*exp(-dc*.16)*(.35+stir);
   vec3 nn=normalize(vec3(r1.x*.10+r2.x*.05,1.,r1.y*.20+r2.y*.10+wv*.05)),rd=reflect(-e,nn);float md=dot(rd,moonDir);
   vec3 mc=mix(vec3(.80,.90,1.),vec3(1.,.28,.30),two);float away=mix(.16,.62,smoothstep(-4.,-70.,p.y)),glit=.55+.9*smoothstep(-.02,.16,r2.x+r1.y);c+=mc*(smoothstep(.972,.984,md)*away*glit+smoothstep(.90,.985,md)*.07*away);see*=1.-smoothstep(.966,.980,md)*.5;
   c+=mc*pow(max(0.,md),26.)*.10+mix(vec3(.10,.12,.26),vec3(.30,.04,.08),two)*f*.55;
   vec2 g=p*.55+vec2(time*.02,0.),id=floor(g);float hh=fract(sin(dot(id,vec2(41.3,289.1)))*43758.5);vec2 lq=(fract(g)-.5)-(vec2(fract(hh*17.),fract(hh*91.))-.5)*.7;float an=hh*40.;lq=mat2(cos(an),-sin(an),sin(an),cos(an))*lq;
   float leaf=(1.-smoothstep(.055,.075,length(lq*vec2(1.,2.1))))*step(.80,hh)*smoothstep(70.,20.,length(p-vec2(0.,10.)));c=mix(c,vec3(.52,.045,.06)*(.6+.5*hh),leaf);see*=1.-leaf;`});
 world.add(water);
 const twin=mirrored(set,-.02);twin.userData.stay=true;world.add(twin);
 const fogs=[[0,-1,-120,300,17,0x5a62a0,.40,4],[0,-1,-205,420,30,0x6a62a8,.46,7],[-18,-.6,-52,70,7,0x4a5490,.28,9],[20,-.6,-46,70,7,0x4a5490,.26,2]].map(([x,y,z,w,h,c,p,q])=>{const o=mist({w,h,color:c,power:p,seed:q,scale:[2.4,.5],speed:.012});o.position.set(x,y+h*.5,z);world.add(o);return o});
 const fall=motes(low?90:170,{size:[54,34,64],color:0xff3a48,color2:0xff8a70,px:1.9,speed:.42,mode:1,seed:8,power:1.0}),dust=motes(90,{size:[50,20,60],color:0xbfdcff,color2:0xffffff,px:.9,speed:.16,seed:18,power:.8});fall.position.set(0,16,-24);dust.position.set(0,9,-24);world.add(fall,dust);
 let shaped=0,twist=0;const place=edge=>{ // the banks draw in when the screen is narrow
  for(const g of[...banks,...twin.children.filter(o=>o.userData.bank)])g.position.x=0;for(const b of banks)b.position.x=b.side*edge;
  field.forEach((q,i)=>{m.compose(V(q.b.side*(edge+q.x),q.y,q.z),new T.Quaternion().setFromEuler(e.set(q.rx,q.ry,q.rz,'ZXY')),V(q.L,q.L,q.L));A.setMatrixAt(i,m);B.setMatrixAt(i,m)});A.instanceMatrix.needsUpdate=B.instanceMatrix.needsUpdate=true};
 const pairs=[];{const a=[],b=[];set.children.forEach(o=>a.push(o));twin.children.forEach(o=>b.push(o));for(let i=0;i<Math.min(a.length,b.length);i++){if(a[i].isInstancedMesh)b[i].instanceMatrix=a[i].instanceMatrix;pairs.push([a[i],b[i]])}}
 place(9);
 world.tick=(t,{thump=0,heat=0,two=0,aspect=1,motion=true,dead=null}={})=>{
  const key=aspect<.8?1:aspect<1.2?2:3;if(key!==shaped){shaped=key;place([0,5.2,8.5,12.5][key]);const k=[0,.44,.74,1][key];gates.forEach((g,i)=>{g.scale.set(mix(1,k,1-i*.12),mix(1,.80,key===1?1-i*.15:0),1)});M.position.x=key===1?9:MOON.x;DIR.copy(M.position).sub(V(0,5,15)).normalize();for(const [a,b]of pairs){b.position.x=a.position.x;b.scale.x=a.scale.x;b.scale.y=a.scale.y;b.scale.z=a.scale.z}}
  dome.tick(t);M.u.t.value=t;M.u.two.value=two;M.u.heat.value=heat;water.tick(t,thump*.4);water.material.uniforms.two.value=two;water.material.uniforms.stir.value=heat*.7+thump*.25;far.forEach(o=>o.u.two.value=two);fogs.forEach(o=>o.tick(t));fall.tick(t);dust.tick(t);
  for(const c of canopy){c.u.t.value=motion?t:0;c.u.gust.value=heat*.7+two*.5;if(c.u.two)c.u.two.value=two}
  flames.forEach((h,i)=>h.power((.62+.10*Math.sin(t*7+i*2.1)+.06*Math.sin(t*17+i)+.14*thump)*(1-.35*two)))};
 return world;
}

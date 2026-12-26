// THE VISITOR, before anyone fights him. One small craft, black marble like the ship he answers to,
// and under the glass the one who flies it. He comes to the cockpit window, has a look, and goes.
import {T,V,PI,TAU,clamp,mix,ease,out,back,Forge,studio,neon,halo,noiseField,crackField,dataMap,normals,once,rest} from './kit.mjs';

const HULL=[[1e-4,-.300],[.110,-.298],[.150,-.286],[.262,-.276],[.330,-.246],[.352,-.226],[.374,-.212],[.560,-.160],[.780,-.092],[.930,-.040],[.992,-.010],[1.010,.010],[.996,.030],[.900,.064],[.740,.104],[.610,.142],[.548,.166],[.530,.186],[.514,.206],[.494,.212],[.474,.206],[.462,.186],[.452,.120],[.400,.050],[.250,.020],[1e-4,.014]];
const TOP=HULL.slice(11,20),LOW=HULL.slice(0,12).reverse();
const at=(r,up)=>{const L=up?TOP:LOW;for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1];if(r<=a[0]&&r>=b[0])return mix(b[1],a[1],(r-b[0])/Math.max(1e-6,a[0]-b[0]))}return 0};
const loop=(r,y,n=72,a=0,b=TAU)=>Array.from({length:n+1},(_,i)=>{const t=mix(a,b,i/n);return V(Math.sin(t)*r,y,Math.cos(t)*r)});

export async function createScout({renderer}){
 const rt=studio(renderer,{sky:0x101a38,ground:0x0a0818,power:1,blur:.006,panels:[
  [0xe8ecff,4.6,[-.75,.75,.45],1.5,3.2],[0xb8a0ff,3.2,[.95,.35,.3],2.4,3],[0x5fd0ff,1.6,[0,-.6,.9],10,.7],[0x3e78d8,2.4,[0,-.1,-1],14,2],[0xffffff,2.6,[.35,.55,1],3.2,.22],[0x9a58ff,2.6,[0,1,-.2],3,2]]});
 const env=rt.texture,craft=new T.Group(),pilot=new T.Group(),tear={value:0},beat={value:0},mood={value:0};
 // Space does not quite hold him: when it slips, he comes apart in slices.
 const slip=s=>{s.uniforms.uTear=tear;s.uniforms.uBeat=beat;s.vertexShader='uniform float uTear,uBeat;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  if(uTear>0.){float row=floor((gl_Position.y/gl_Position.w)*26.),q=fract(sin(row*12.9898+uBeat*78.233)*43758.5453);gl_Position.x+=gl_Position.w*uTear*(step(.55,q)*(q-.775)*1.5);}`)};
 const marble=once('scoutmarble',()=>{
  const n=512,a=crackField(n,3,19,.16),b=crackField(n,8,43,.13),c=noiseField(n,5,7,61),d=noiseField(n,9,5,17),h=new Float32Array(n*n);
  const v=i=>Math.max(0,1-a[i]/(.05+.16*c[i]))**2.2*ease(.38,.62,d[i])+Math.max(0,1-b[i]/.10)**2*.34*ease(.46,.66,c[i])+ease(.52,.86,c[i])*.16;
  for(let i=0;i<h.length;i++)h[i]=v(i)*.5+c[i]*.2;
  return {map:dataMap(n,(x,y,i)=>{const k=v(i);return [.034+k*.50,.034+k*.50,.058+k*.74]},true),orm:dataMap(n,(x,y,i)=>[1,clamp(.15+.30*(c[i]-.3)+v(i)*.16),.35]),nm:normals(h,n,.7)};
 });
 const lit=(m,rim,power)=>{m.onBeforeCompile=s=>{slip(s);s.uniforms.uMood=mood;s.uniforms.uRim={value:new T.Color(...rim)};s.fragmentShader='uniform vec3 uRim;uniform float uMood;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`{vec3 e=normalize(vViewPosition);float f=1.-clamp(dot(normal,e),0.,1.);outgoingLight+=mix(uRim,vec3(.95,.10,.42),uMood)*pow(f,${power});}\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'scout'+power;return m};
 const skin=lit(new T.MeshStandardMaterial({map:marble.map,roughnessMap:marble.orm,metalnessMap:marble.orm,normalMap:marble.nm,normalScale:new T.Vector2(.25,.25),roughness:1,metalness:1,envMap:env,envMapIntensity:1.35,fog:false}),[.15,.15,.62],'6.5');
 const f=new Forge(1);f.lathe(HULL,160,{smooth:true});const hull=f.geometry();
 {const p=hull.attributes.position,u=hull.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)*.72+(p.getY(i)>0?0:.4),p.getZ(i)*.72)}
 craft.add(new T.Mesh(hull,skin));await rest();
 // plates let into the upper deck, each with a bevel of its own
 const steel=lit(new T.MeshStandardMaterial({color:0x2a3048,roughness:.26,metalness:1,envMap:env,envMapIntensity:1.5,fog:false}),[.20,.34,.9],'4.'),plates=[];
 for(let i=0;i<9;i++){const g=new Forge(1),a=(i+.5)/9*TAU,w=.235;const P=(da,r,h)=>{const t=a+da;return V(Math.sin(t)*r,at(r,true)+h,Math.cos(t)*r)};
  const N=24,o=[],q=[];for(let j=0;j<=N;j++)o.push(P(mix(-w,w,j/N),.905,.004));for(let j=0;j<=N;j++)o.push(P(mix(w,-w,j/N)*.92,.655,.004));
  for(let j=0;j<=N;j++)q.push(P(mix(-w,w,j/N)*.955,.892,.013));for(let j=0;j<=N;j++)q.push(P(mix(w,-w,j/N)*.875,.668,.013));
  for(let j=0;j<N;j++)g.face([q[j],q[j+1],q[2*N-j],q[2*N+1-j]]);for(let j=0;j<o.length;j++){const k=(j+1)%o.length;g.face([o[j],o[k],q[k],q[j]])}plates.push(g.geometry())}
 const deck=new T.Group();for(const g of plates)deck.add(new T.Mesh(g,steel));craft.add(deck);await rest();
 const VIOLET=0xa447ff,CYAN=0x4fd2ff;
 const rings=neon([{points:loop(.590,at(.59,true)+.006),width:.9},{points:loop(.514,.211),width:1.1},{points:loop(.946,at(.946,true)+.005),width:.7},{points:loop(.300,at(.30,false)-.005),width:1},{points:loop(.200,at(.20,false)-.005),width:.9},{points:loop(.44,at(.44,false)-.005),width:.8}],{width:.016,core:.30,power:1,color:VIOLET});craft.add(rings);
 const joints=neon(Array.from({length:9},(_,i)=>{const a=i/9*TAU;return Array.from({length:9},(_,j)=>{const r=mix(.975,.60,j/8);return V(Math.sin(a)*r,at(r,true)+.004,Math.cos(a)*r)})}),{width:.008,core:.5,power:.45,color:0x7a6cff});craft.add(joints);
 // twelve lamps let into the rim, each a lens of its own; they chase round it
 const lens_=new T.SphereGeometry(.036,20,14),lamps=[];const N=12;
 for(let i=0;i<N;i++){const a=(i+.5)/N*TAU,g=new T.Group(),m=new T.Mesh(lens_,new T.MeshBasicMaterial({color:CYAN,fog:false,toneMapped:true}));m.scale.set(1.25,.55,.7);g.position.set(Math.sin(a)*.985,-.022,Math.cos(a)*.985);g.rotation.y=a;const h=halo(CYAN,.30,.9);g.add(m,h);craft.add(g);lamps.push({m,h})}
 const well=halo(VIOLET,.80,.75,{x:1,y:.62});well.position.set(0,-.33,0);craft.add(well);const pin_=halo(0xe8d0ff,.32,1);pin_.position.set(0,-.315,.02);craft.add(pin_);
 await rest();
 // the shaft of light under it, soft at every edge
 const beam=new T.Mesh(new T.CylinderGeometry(.14,.78,2.2,56,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{power:{value:0},time:beat,mood},
  vertexShader:'varying vec2 p;varying vec3 n,e;void main(){p=uv;vec4 v=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-v.xyz);gl_Position=projectionMatrix*v;}',
  fragmentShader:'varying vec2 p;varying vec3 n,e;uniform float power,time,mood;void main(){float f=pow(abs(dot(n,e)),1.6);float a=f*pow(p.y,1.7)*(.75+.25*sin(p.y*42.+time*9.));gl_FragColor=vec4(mix(vec3(.46,.40,1.),vec3(1.,.16,.46),mood)*a*power,1.);}'}));
 beam.position.y=-1.40;craft.add(beam);
 // ---- who flies it
 const face=new T.SphereGeometry(1,168,128),fp=face.attributes.position,freck=new Float32Array(fp.count*3);
 const S=ease;
 for(let i=0;i<fp.count;i++){const x=fp.getX(i),y=fp.getY(i),z=fp.getZ(i),ax=Math.abs(x),k=S(-1.1,.32,y),front=S(0,.65,z);
  let X=x*mix(.60,1,k)*.90,Y=y>0?y*1.14:y*1.06,Z=z*mix(.66,1.05,k)*.95+(z<0?-.12*S(-.3,.7,y):0);                                             // a long skull, a small jaw
  X+=Math.sign(x)*.055*Math.exp(-((y+.16)**2*16+(ax-.78)**2*14));Z+=.050*front*Math.exp(-((y+.62)**2*26+x*x*9));                              // cheekbones, and a chin to end on
  const ex=ax-.44,ey=y-.03-ex*.38,so=Math.exp(-(ex*ex*8.5+ey*ey*17))*S(0,.45,z);Z-=so*.15;                                                   // sockets
  Z+=front*.060*Math.exp(-((y-.30-.16*(ax-.44))**2)*70)*(1-Math.exp(-x*x*20));                                                                // brow
  Z+=front*.050*Math.exp(-(x*x*70+(y+.22)**2*20));Z-=front*.030*Math.exp(-((ax-.055)**2*1500+(y+.31)**2*700));                                // the least of noses
  const my=y+.545-.35*x*x;Z-=front*.040*Math.exp(-(my*my*1500+x*x*20));Z+=front*.018*(Math.exp(-((my-.050)**2*500+x*x*20))+Math.exp(-((my+.055)**2*400+x*x*24)));   // a mouth that gives nothing away
  Z-=(1-front)*0;const vein=Math.pow(Math.max(0,1-Math.abs(Math.sin(x*5.2+Math.sin(y*6+z*3)*1.1)*Math.cos(z*4.4-Math.sin(y*5+x*4)))*7),2)*S(.1,.7,y);X*=1+.010*vein;Y*=1+.010*vein;
  fp.setXYZ(i,X,Y,Z);
  const n1=Math.sin(x*13+z*6)*Math.sin(y*17-z*8)*Math.sin(z*12+x*5),n2=Math.sin(x*37+y*11)*Math.sin(y*41+z*17)*Math.sin(z*33-x*9),mouth=front*Math.exp(-(my*my*1700+x*x*24)),nose=front*Math.exp(-((ax-.055)**2*1700+(y+.31)**2*800));
  const c=[.215,.300,.385],e=[.095,.085,.235],q=clamp(.34+n1*.7+n2*.35+so*.9+.55*S(.35,1,y)),lift=(.72+.42*S(.1,-.6,y)*front)*(1-.8*mouth)*(1-.8*nose)*(1-.6*so);
  for(let j=0;j<3;j++)freck[i*3+j]=(mix(c[j],e[j],q)+[.10,.20,.34][j]*vein*.5)*lift}
 face.setAttribute('color',new T.BufferAttribute(freck,3));face.computeVertexNormals();
 const pores=once('scoutpores',()=>{const n=512,a=crackField(n,34,71,.4),b=noiseField(n,7,6,23),h=new Float32Array(n*n);for(let i=0;i<h.length;i++)h[i]=Math.min(1,a[i]*2.2)*.5+b[i]*.35;const q=normals(h,n,1.1);q.repeat.set(3,2);return q});
 const flesh=lit(new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.0,envMap:env,envMapIntensity:.95,normalMap:pores,normalScale:new T.Vector2(.55,.55),fog:false}),[.12,.42,.85],'3.2'),head=new T.Group(),skull=new T.Mesh(face,flesh);head.add(skull);
 await rest();
 const eyeGeo=new T.SphereGeometry(1,48,36),eyes=[];
 const gaze={value:new T.Vector2()};
 for(const s of[-1,1]){const m=new T.ShaderMaterial({fog:false,uniforms:{gaze,mood,wide:{value:1},side:{value:s}},vertexShader:`uniform float uTear_;varying vec3 o,n,e;void main(){o=position;vec4 v=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-v.xyz);gl_Position=projectionMatrix*v;}`.replace('uniform float uTear_;',''),
   fragmentShader:`uniform vec2 gaze;uniform float mood,wide,side;varying vec3 o,n,e;void main(){vec3 N=normalize(n),E=normalize(e);vec2 q=o.xy*vec2(1.,.92)-gaze*.34;float r=length(q),a=atan(q.y,q.x);
     vec3 iris=mix(mix(vec3(.02,.30,.62),vec3(.25,1.,.98),smoothstep(.56,.26,r)),mix(vec3(.45,.01,.12),vec3(1.,.20,.38),smoothstep(.56,.26,r)),mood);
     float fib=.62+.38*sin(a*34.+sin(a*9.)*3.)*smoothstep(.2,.5,r);vec3 c=vec3(.003,.005,.014)+iris*fib*smoothstep(.66,.54,r)*smoothstep(.225,.29,r)*.62;c+=iris*.40*exp(-pow((r-.60)*12.,2.));
     vec3 R=reflect(-E,N);float key=smoothstep(.93,.975,dot(R,normalize(vec3(-.42,.62,.66)))),fill=smoothstep(.86,1.,dot(R,normalize(vec3(.55,-.12,.8))))*.18,f=pow(1.-max(0.,dot(N,E)),3.);
     c+=vec3(.95,.98,1.)*key*1.6+vec3(.4,.6,1.)*fill+vec3(.22,.38,.85)*f*.9;gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`});
  const g=new T.Group(),ball=new T.Mesh(eyeGeo,m);ball.scale.set(.330,.262,.175);g.add(ball);g.position.set(s*.385,.045,.70);g.rotation.set(-.04,s*.42,s*.40);head.add(g);
  const glow=halo(CYAN,.62,.34);glow.position.z=.14;g.add(glow);
  const lid=new T.Mesh(new T.SphereGeometry(1,40,20,0,TAU,0,PI*.5),flesh);lid.scale.set(.362,.292,.205);g.add(lid);const lower=lid.clone();g.add(lower);
  {const n=lid.geometry.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){c[i*3]=.13;c[i*3+1]=.17;c[i*3+2]=.27}lid.geometry.setAttribute('color',new T.BufferAttribute(c,3))}
  eyes.push({g,ball,m,lid,lower,glow})}
 // light under the skin: a line of spots from the temples back over the skull
 const spots=[];for(const s of[-1,1])for(let i=0;i<6;i++){const u=i/5,a=mix(.80,2.2,u),y=mix(.42,.80,Math.sin(u*PI*.62)),r=Math.sqrt(Math.max(0,1-y*y));const h=halo(CYAN,mix(.17,.09,u),.8);h.position.set(s*Math.sin(a)*r*.93,y*1.17,Math.cos(a)*r*1.05);head.add(h);spots.push(h)}
 head.scale.setScalar(.178);head.position.set(0,.395,.05);pilot.add(head);
 await rest();
 const suit=lit(new T.MeshStandardMaterial({color:0x151a2c,roughness:.42,metalness:.55,envMap:env,envMapIntensity:1.2,fog:false}),[.26,.20,.9],'3.');
 const t=new Forge(1);t.lathe([[.245,.02],[.235,.07],[.205,.125],[.150,.165],[.092,.190],[.070,.215],[.066,.262]],64,{smooth:true});const torso=new T.Mesh(t.geometry(),suit);torso.scale.z=.72;pilot.add(torso);
 const collar=neon([{points:loop(.098,.192,40),width:1}],{width:.013,core:.35,power:1,color:CYAN});collar.scale.z=.76;pilot.add(collar);
 // two thin arms, three long fingers each
 const arms=[];const rod=(a,b,r0,r1,m)=>{const g=new T.CylinderGeometry(r1,r0,a.distanceTo(b),14,1),o=new T.Mesh(g,m);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return o},knob=(p,r,m)=>{const o=new T.Mesh(new T.SphereGeometry(r,16,12),m);o.position.copy(p);return o};
 {const n=2000,c=new Float32Array(n*3);for(let i=0;i<n;i++){c[i*3]=.18;c[i*3+1]=.25;c[i*3+2]=.34}var tint=g=>{g.setAttribute('color',new T.BufferAttribute(c.slice(0,g.attributes.position.count*3),3));return g}}
 for(const s of[-1,1]){const sh=new T.Group();sh.position.set(s*.185,.140,.03);const el=new T.Group();el.position.set(s*.060,-.045,.075);sh.add(rod(V(),V(s*.060,-.045,.075),.036,.028,suit),knob(V(),.040,suit),knob(V(s*.060,-.045,.075),.029,suit),el);
  const hand=new T.Group();hand.position.set(0,.030,.115);el.add(rod(V(),V(0,.030,.115),.027,.019,suit),hand);const palm=knob(V(),.026,flesh);tint(palm.geometry);palm.scale.set(1.05,1.15,.65);hand.add(palm);
  const fingers=[];for(let i=0;i<3;i++){const g=new T.Group();g.position.set((i-1)*.020,.014,0);g.rotation.z=-(i-1)*.30;const a=rod(V(),V(0,.052,0),.0085,.0072,flesh),b=new T.Group();b.position.y=.052;const c=rod(V(),V(0,.042,0),.0072,.0052,flesh),d=knob(V(0,.042,0),.0062,flesh);for(const o of[a,c,d])tint(o.geometry);b.add(c,d);g.add(a,b);hand.add(g);fingers.push([g,b])}
  pilot.add(sh);arms.push({s,sh,el,hand,fingers})}
 craft.add(pilot);await rest();
 // ---- the glass over him
 const glass=new T.Mesh(new T.SphereGeometry(.478,96,48,0,TAU,0,PI*.52),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:T.FrontSide,uniforms:{mood,uTear:tear,uBeat:beat},
  vertexShader:'uniform float uTear,uBeat;varying vec3 n,e,w;void main(){vec4 v=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-v.xyz);w=normal;gl_Position=projectionMatrix*v;if(uTear>0.){float row=floor((gl_Position.y/gl_Position.w)*26.),q=fract(sin(row*12.9898+uBeat*78.233)*43758.5453);gl_Position.x+=gl_Position.w*uTear*(step(.55,q)*(q-.775)*1.5);}}',
  fragmentShader:`uniform float mood;varying vec3 n,e,w;float box(vec3 r,vec3 d,vec2 s,float k){vec3 z=normalize(d),x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x);float q=dot(r,z);if(q<=0.)return 0.;vec2 p=vec2(dot(r,x),dot(r,y))/q;vec2 a=smoothstep(s+k,s-k,abs(p));return a.x*a.y;}
   void main(){vec3 N=normalize(n),E=normalize(e),R=reflect(-E,N);float f=pow(1.-max(0.,dot(N,E)),2.6);vec3 rim=mix(mix(vec3(.24,.34,1.),vec3(.55,.22,1.),smoothstep(.0,.8,w.y)),vec3(1.,.14,.42),mood);
    float a=box(R,vec3(-.62,.70,.55),vec2(.30,.46),.05),b=box(R,vec3(.75,.42,.55),vec2(.10,.55),.05),c=box(R,vec3(.0,-.35,1.),vec2(1.6,.05),.05);
    vec3 o=rim*f*1.15+vec3(.86,.93,1.)*(a*.42+b*.24+c*.10)*(.35+f)+rim*.018;float al=clamp(f*.42+a*.12,0.,.8);gl_FragColor=vec4(o,al);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}));
 glass.scale.y=1.02;glass.position.y=.196;glass.renderOrder=22;craft.add(glass);
 const aura=halo(0x6a5cff,3.4,.30,{x:1.2,y:.7});aura.position.z=-.4;craft.add(aura);const nova=halo(0xd8c4ff,1,1);nova.position.set(0,-.62,0);nova.renderOrder=24;craft.add(nova);nova.power(0);
 const A=[.0,.0];let blinkAt=2.2,look=[0,0],lookAt=[0,0],glance=0;
 // s: {t, dt, calm, wide, mood, tear, wave, lean, power, take}
 function frame(s){
  const {t,calm}=s;beat.value=Math.floor(t*22)%97;mood.value=s.mood;tear.value=s.tear;
  const p=s.power*(s.tear>0?(.45+.75*Math.abs(Math.sin(t*71)*Math.sin(t*33))):1),hot=s.mood;
  const tintV=[mix(1,1.5,hot),mix(1,.25,hot),mix(1,.62,hot)];rings.gain(...tintV);rings.power(p*(.92+.10*Math.sin(t*2.1)));joints.power(.45*p);collar.gain(mix(1,3,hot),mix(1,.2,hot),mix(1,.5,hot));collar.power(p);
  lamps.forEach(({m,h},i)=>{const c=calm?.6:.35+.65*Math.max(0,Math.sin(t*3.4-i/N*TAU*2))**2;m.material.color.setRGB(mix(.30,1,hot)*c*2*p,mix(.86,.16,hot)*c*2*p,mix(1,.34,hot)*c*2*p);h.material.uniforms.tint.value.setRGB(mix(.30,1,hot),mix(.82,.16,hot),mix(1,.36,hot));h.power(c*.85*p)});
  well.power((.75+.15*Math.sin(t*2.7))*p);pin_.power(p);aura.power(.30*p);aura.material.uniforms.tint.value.setRGB(mix(.16,.42,hot),mix(.12,.03,hot),mix(.42,.16,hot));
  beam.material.uniforms.power.value=s.beam*p;beam.visible=s.beam>.01;
  deck.rotation.y=calm?0:t*.35;joints.rotation.y=deck.rotation.y;
  // he looks at you, mostly; every so often at something behind you
  if(!calm&&t>glance){glance=t+.9+2.6*Math.abs(Math.sin(t*12.9));lookAt=Math.sin(t*7.7)>.15?[0,0]:[Math.sin(t*31.7)*.75,Math.cos(t*17.3)*.45]}
  for(let i=0;i<2;i++)look[i]+=(lookAt[i]*(1-hot)-look[i])*Math.min(1,s.dt*16);gaze.value.set(...look);
  if(t>blinkAt+.32)blinkAt=t+1.4+2.8*Math.abs(Math.sin(t*5.13));const bl=calm?0:Math.max(0,1-Math.abs((t-blinkAt-.10)/.10)),open=1-bl;
  for(const e of eyes){e.lid.rotation.x=mix(.62,-.62-.18*s.wide+.36*hot,open);e.lower.rotation.x=PI+mix(-.56,.62-.20*hot,open);e.ball.scale.set(.330*(1+.07*s.wide),.262*(1+.14*s.wide),.175);e.glow.power((.20+.75*hot)*open*p);e.glow.material.uniforms.tint.value.setRGB(mix(.10,.42,hot),mix(.30,.03,hot),mix(.42,.10,hot))}
  spots.forEach((h,i)=>{h.power((.45+.55*Math.max(0,Math.sin(t*2.6-(i%6)*.75)))*p);h.material.uniforms.tint.value.setRGB(mix(.24,.9,hot),mix(.66,.10,hot),mix(.85,.30,hot))});
  const cur=calm?0:1;head.rotation.set(-.05+.05*Math.sin(t*1.1)*cur+s.lean*.10-look[1]*.12,look[0]*.30+.10*Math.sin(t*.63)*cur,(s.tilt||0)+.07*Math.sin(t*.8)*cur);head.position.set(.008*Math.sin(t*.9)*cur,.395+.006*Math.sin(t*1.9)*cur,.05+.06*s.lean);
  torso.rotation.x=s.lean*.12;
  arms.forEach((a,i)=>{const w=i?s.wave:0,g=Math.max(w,i?0:s.lean*.8),wig=calm?0:Math.sin(t*9.5)*.34*w;a.sh.rotation.set(mix(.10,-.95,g),mix(0,a.s*-.10,g),mix(0,a.s*.30,g));a.el.rotation.set(mix(-.30,-1.15,g),0,wig);a.hand.rotation.set(mix(.9,.35,g),0,wig*.5);a.fingers.forEach(([f0,f1],j)=>{const idle=calm?0:Math.sin(t*6+j*1.1+i*2)*.12;f0.rotation.x=mix(.55+idle,.02,g);f1.rotation.x=mix(.70+idle,.05,g)})});
  for(const h of[well,pin_,nova])h.material.depthTest=!s.under;nova.power(Math.max(s.take>0?s.take*1.4:0,(s.far||0)*1.5));nova.scale.setScalar(s.far?20*s.far:.8+s.take*1.2+s.take**3*22);
 }
 // ---- the visit. Everything he does is measured from the window: how far across it, how far up, how much of it he fills.
 const STOPS=[[-.30,.40,.44],[.38,.56,.36],[.04,.36,.60],[-.40,.62,.33],[.32,.34,.48],[0,.24,1.00],[.28,.58,.36],[-.28,.36,.50]],STAY=2.9;
 const aim=new T.Quaternion(),q=new T.Quaternion(),e=new T.Euler(),pos=V(),was=V();let fresh=true,then=0,bank=0,rise=0;
 const spot=[0,0,0];
 // v: {age, left, took, taps, hit, calm} - seconds since he came, began to go (-1: not yet), was followed (-1), how often he was touched and how long ago
 function visit(cam,v){
  const {age,left,took,taps,hit,calm}=v,t=age,dt=clamp(t-then,0,.1);then=t;craft.visible=true;
  if(fresh){aim.copy(cam.quaternion);fresh=false}aim.slerp(cam.quaternion,1-Math.exp(-dt*3.2));                            // turn away and he comes round to where you look
  const tan=Math.tan(cam.fov*PI/360),wide=Math.min(cam.aspect,.95);
  // where he is on his round: he darts, then hangs there
  const go=Math.max(0,t-1.5),i=Math.floor(go/STAY),u=out(0,.24,go/STAY-i),A=STOPS[(i+STOPS.length-1)%STOPS.length],B=STOPS[i%STOPS.length],from=i?A:[-.05,.44,.30];
  let x=mix(from[0],B[0],u),y=mix(from[1],B[1],u),fill=mix(from[2],B[2],u);const dart=u*(1-u)*4*(B[0]-from[0]);
  let near=B[2]>.7?u:from[2]>.7?1-u:0,tilt=0,roll=0,spin=0,mood_=0,wide_=near*.6,wave=0,slipped=0,power=1,beam_=.42,flash=0,far=0;
  if(!calm){x+=.030*Math.sin(t*1.3);y+=.022*Math.sin(t*1.9);roll+=.035*Math.sin(t*1.1);tilt+=.05*Math.sin(t*.7)}
  if(near>.5)wave=ease(.25,.5,(go/STAY)-i);
  // the way he comes: a light a long way off, that is suddenly somewhere else, twice, and then here
  if(t<1.5){const k=t/1.5;if(k<.24){x=-.62;y=.80;fill=.022}else if(k<.46){x=.58;y=.60;fill=.034}else{const z=back(.46,.92,k);x=mix(.58,-.05,clamp(z));y=mix(.60,.44,clamp(z));fill=mix(.034,.30,z)}
   slipped=k<.5&&(k*1.5%.33<.05)?.10:0;power=k<.46?1.5:mix(1.6,1,ease(.5,1,k));roll+=.5*(1-ease(.5,.95,k));beam_=0;far=k<.46?.35+.65*Math.abs(Math.sin(t*23)):1-ease(.46,.66,k)}
  // touched
  if(taps&&hit<4){const h=hit;if(taps===1){const j=out(0,.18,h)*(1-ease(.35,.95,h));y+=.16*j;fill*=1+.10*j;spin+=TAU*ease(.02,.72,h);wide_=Math.max(wide_,1-ease(.8,2.2,h));}
   else if(taps===2){roll+=TAU*ease(.0,.62,h);const j=Math.sin(PI*clamp(h/.62));y+=.10*j;wave=Math.max(wave,ease(.6,.9,h)*(1-ease(2.4,3.2,h)));wide_=Math.max(wide_,.5*(1-ease(1,2,h)))}}
  if(taps>=3){const h=taps===3?hit:9;mood_=ease(.05,.55,h);const k=ease(.1,1.1,h);x=mix(x,0,k);y=mix(y,.24,k);fill=mix(fill,.98,k);roll*=1-k;spin=0;near=Math.max(near,k);wave*=1-k;slipped=Math.max(slipped,h<.4?.05*(1-h/.4):calm?0:(Math.sin(t*2.3)>.965?.03:0));beam_=.42+.5*k;tilt-=.10*k}
  // followed: the light under it opens, and it is all there is
  if(took>=0){const k=took/1.5;fill=mix(.98,1.9,ease(.1,1,k));y=mix(.24,.30,k);beam_=1.2*(1-ease(.2,.6,k));flash=ease(.30,1,k);slipped=calm?0:.05*ease(.1,.9,k);tilt-=1.62*ease(0,.75,k);power=1+k}
  // enough: something catches in him, and he is gone
  if(left>=0&&took<0){const g=left;if(g<1.05){const k=g/1.05,a=calm?0:1;x+=a*.10*k*Math.sin(t*61)*(Math.sin(t*13)>.1?1:0);y+=a*.05*k*Math.cos(t*53);roll+=a*.5*k*Math.sin(t*37);slipped=a*(Math.sin(t*29)>.15?.05+.16*k:0);wide_=1;power=.8+.6*k}
   else{const k=clamp((g-1.05)/.34);x=mix(x,B[0]>0?-.45:.50,k);y=mix(y,.78,k);fill*=mix(1,.05,out(0,1,k));roll+=(B[0]>0?.9:-.9)*k;power=1.6;beam_=0;slipped=calm?0:.08*k;far=ease(.35,.9,k);if(g>1.44)craft.visible=false}}
  const d=1.01/(Math.max(.004,fill)*tan*wide),hw=tan*cam.aspect*d,hh=tan*d;
  pos.set(x*hw,y*hh-.12*fill,-d).applyQuaternion(aim).add(cam.position);craft.position.copy(pos);
  bank+=((calm?0:-dart*.9)-bank)*Math.min(1,dt*12);
  craft.quaternion.copy(aim).multiply(q.setFromEuler(e.set(.20+tilt-.10*near+y*-.12,spin-x*.55,roll+bank,'YXZ')));
  craft.scale.setScalar(1);
  frame({t,dt,calm,wide:clamp(wide_),mood:mood_,tear:slipped,wave:clamp(wave),lean:near,power,beam:beam_,take:flash,far,under:took>.35,tilt:-bank*.6});
  // where he is on the glass, for the finger that wants to touch him
  was.copy(pos).project(cam);spot[0]=was.x*.5+.5;spot[1]=.5-was.y*.5;spot[2]=was.z<1?fill*wide/cam.aspect*.5:0;return spot;
 }
 const away=()=>{craft.visible=false;fresh=true;then=0};
 frame({t:0,dt:0,calm:true,wide:0,mood:0,tear:0,wave:0,lean:0,power:1,beam:.5,take:0});
 return {craft,frame,visit,away,spot,dispose(){rt.dispose();craft.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.()})}};
}

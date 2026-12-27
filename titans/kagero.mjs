// KAGERO, the ronin. He wears a saucer for a hat and carries one sword, and the first half of the fight is
// single clean cuts. At half his health the hat leaves his head and stands up behind him as the ring it
// always was, the cloak burns off, and out of the ring come four more arms that are not quite here yet:
// the Six-Armed Phantom. An arm lights up before it falls, so every blow can be read.
import {T,V,PI,TAU,clamp,mix,ease,out,back,rng,hex,Forge,alloy,brushed,studio,neon,halo,motes,mist,noiseField,dataMap,once,rest} from './kit.mjs';
import {elbow} from './fury.mjs';
import {createKatana,sheathGeometry,grooveGeometry,steelGeometry,gripGeometry,glowGeometry,weave} from './katana.mjs';
import {ink,lamp,spectre} from './relic.mjs';
import {cloak,hoodGeometry,visor,eyeShape,createHat,burning} from './drape.mjs';
import {maskGeometry} from './mask.mjs';

const LAC=0x262c3d,DARK=0x10131c,GOLD=0xdcc9a0,LACE=0x1c7f8c,CYAN=0x58ecff,RED=0xff3322,MAG=0xff2cc8,WINE=0xb01524;
const P=(r,a)=>[Math.cos(a)*r,Math.sin(a)*r];
// ------------------------------------------------------------------- cloth
// Torn silk: many strips, one draw. They hang from the belt or stream from the
// neck, move on the same wind, and are lined with red.
const CLOTH={
 vertexShader:`attribute vec4 root,way,cut;varying vec2 q;varying vec3 n,e;varying float sd,fr,kind;uniform float time,wind,lift;
  vec3 path(float v){vec3 d=normalize(way.xyz);float L=cut.x,s=cut.z,t=time*(1.05+.25*fract(s*7.3));float k=v*v*(3.-2.*v)*.6+v*.4;
   vec3 p=root.xyz+d*L*v;float a=way.w;
   p.x+=(sin(t*1.7-v*4.2+s*9.)*.075+sin(t*2.9-v*8.1+s*23.)*.028)*L*k*a-wind*L*v*v*.34;
   p.z+=(cos(t*1.3-v*3.7+s*13.)*.085+sin(t*3.3-v*9.+s*5.)*.024)*L*k*a-.06*L*v*v;
   p.y+=(sin(t*1.9-v*5.+s*3.)*.035*L*k)*a+lift*L*v*v;return p;}
  void main(){float v=uv.y,x=uv.x-.5;vec3 p=path(v),d=normalize(path(v+.02)-path(v-.02));float ya=root.w;
   vec3 across=normalize(vec3(cos(ya),.0,-sin(ya))-d*dot(vec3(cos(ya),0.,-sin(ya)),d));
   float fold=sin(x*9.+v*3.+cut.z*17.+time*.9)*.016*(1.-.4*v);vec3 nn=normalize(cross(across,d));
   float w=cut.y*mix(1.,cut.w,v);p+=across*x*w+nn*(fold+x*x*-.10*w);
   nn=normalize(nn+across*(-cos(x*9.+v*3.+cut.z*17.+time*.9)*.42));
   q=uv;sd=cut.z;fr=way.w;kind=root.y>-.3?1.:0.;vec4 m=modelViewMatrix*vec4(p,1.);n=normalMatrix*nn;e=-m.xyz;gl_Position=projectionMatrix*m;}`,
 fragmentShader:`varying vec2 q;varying vec3 n,e;varying float sd,fr,kind;uniform sampler2D map;uniform vec3 face,lining,rim,ember;uniform float fade,burn,time;
  void main(){float a=texture2D(map,vec2(q.x*.55+sd*3.1,q.y*.16+sd)).r,b=texture2D(map,vec2(q.x*2.1+sd*5.3,q.y*.62-sd)).g;
   float tear=.70+.46*a-.10*abs(q.x-.5);float side=min(q.x,1.-q.x);
   if(q.y>tear||side<(b-.46)*.12*smoothstep(.2,1.,q.y)||fade<.995&&a*.55+b*.45+q.y*.25>fade*1.35)discard;
   vec3 N=normalize(n),V=normalize(e);bool front=gl_FrontFacing;if(!front)N=-N;if(kind>.5)front=!front;
   vec3 L=normalize(vec3(-.35,.75,.55)),L2=normalize(vec3(.7,.1,-.65));
   float wv=q.y*420.,weave=.90+.14*sin(wv+b*4.)*clamp(1.6-fwidth(wv)*.7,0.,1.);float pat=smoothstep(.47,.5,fract(q.y*7.+floor(q.x*4.)*.5))*smoothstep(.36,.33,abs(fract(q.x*4.)-.5));
   vec3 c=(front?face*(1.+.35*pat):lining)*weave;
   float l=.16+.72*pow(max(0.,dot(N,L)*.5+.5),2.)+.55*pow(max(0.,dot(N,L2)),2.);
   vec3 col=c*l;float f=pow(1.-max(0.,dot(N,V)),3.);col+=rim*f*(front?.55:.25);
   float hem=smoothstep(tear-.05,tear-.012,q.y);col+=burn*ember*hem*(.75+.5*sin(time*7.+q.x*30.+sd*50.));
   if(fade<.995)col+=ember*smoothstep(fade*1.35-.16,fade*1.35,a*.55+b*.45+q.y*.25)*1.4;gl_FragColor=vec4(col,1.);}`};
function silk(strips,{face=0x1b2236,lining=0x16343f,rim=0x9fd4ff,ember=CYAN}={}){
 const g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(1,1,5,18);b.translate(.5,.5,0);
 const uv=b.attributes.uv,p=b.attributes.position;for(let i=0;i<uv.count;i++)p.setXYZ(i,uv.getX(i),uv.getY(i),0);
 g.index=b.index;g.setAttribute('position',p);g.setAttribute('uv',uv);
 const a=[[],[],[]];for(const s of strips){a[0].push(...s.at,s.yaw||0);a[1].push(...(s.dir||[0,-1,0]),s.free??1);a[2].push(s.len,s.w,s.seed,s.flare??1)}
 ['root','way','cut'].forEach((k,i)=>g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(a[i]),4)));g.instanceCount=strips.length;
 const map=weave();
 const L=c=>hex(c).convertLinearToSRGB(),m=new T.ShaderMaterial({...CLOTH,side:T.DoubleSide,uniforms:{time:{value:0},wind:{value:0},lift:{value:0},map:{value:map},face:{value:L(face)},lining:{value:L(lining)},rim:{value:L(rim)},ember:{value:L(ember)},fade:{value:1},burn:{value:.25}}});
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.u=m.uniforms;return o;
}
// ------------------------------------------------------------------- the cut
// One stroke of the sword, seen edge on: it runs along its line and is gone.
const STROKE={transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
 vertexShader:`uniform vec3 at;uniform vec2 size;uniform float turn,bow;varying vec2 p;void main(){p=position.xy;vec4 v=viewMatrix*vec4(at,1.);vec2 k=vec2(p.x*size.x,p.y*size.y+bow*(1.-p.x*p.x));float c=cos(turn),s=sin(turn);v.xy+=mat2(c,s,-s,c)*k;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying vec2 p;uniform float k,power;uniform vec3 tint;void main(){
  float run=k<.30?k/.30:1.,gone=max(0.,(k-.30)/.70);float x=p.x*.5+.5;
  float lead=smoothstep(run+.02,run-.10,x),tail=smoothstep(gone*1.05-.22,gone*1.05,x);
  float w=(1.-p.x*p.x)*mix(1.,.30,gone)*(.55+.45*smoothstep(0.,.8,x));float y=p.y;
  float d=y>0.?y/max(w,1e-3):-y/max(w*.34,1e-3);
  float core=smoothstep(.30,.10,d),body=max(0.,1.-d);body*=body;
  float a=lead*tail*power*(1.-gone*gone);
  vec3 c=tint*body*1.15+mix(tint,vec3(1.),.88)*core*1.25;gl_FragColor=vec4(c*a,clamp(core+body*.5,0.,1.)*a);}`};
function strokes(n){
 const g=new T.Group(),card=new T.PlaneGeometry(2,2,24,1),list=[];
 for(let i=0;i<n;i++){const m=new T.Mesh(card,new T.ShaderMaterial({...STROKE,uniforms:{at:{value:V()},size:{value:new T.Vector2()},turn:{value:0},bow:{value:0},k:{value:0},power:{value:1},tint:{value:new T.Color()}}}));m.visible=false;m.frustumCulled=false;m.renderOrder=44;g.add(m);list.push(m)}
 let i=0;const tint=new Map(),col=c=>{let q=tint.get(c);if(!q)tint.set(c,q=hex(c).convertLinearToSRGB());return q};
 return {group:g,begin(){i=0;for(const m of list)m.visible=false},
  put(at,{len=1,wide=.2,turn=0,k=0,power=1,color=CYAN,bow=.1}={}){if(i>=n||k<0||k>=1||power<.01)return;const m=list[i++],u=m.material.uniforms;m.visible=true;u.at.value.copy(at);u.size.value.set(len,wide);u.turn.value=turn;u.bow.value=bow*len;u.k.value=k;u.power.value=power;u.tint.value.copy(col(color))},
  dispose(){card.dispose();list.forEach(m=>m.material.dispose())}};
}
// ------------------------------------------------------------------ the armour
function plateRows(f,rows,{w,h,step,flare=0,deep=.03,laces=7,curve=0,first=0}){
 const L=hex(LAC),D=hex(DARK),G=hex(GOLD),R=hex(LACE),base=f.m.clone();
 for(let i=0;i<rows;i++){
  const W=w*(1+flare*i),y=-i*step,z=first+i*.010;f.m.copy(base).multiply(new T.Matrix4().makeTranslation(0,y,z));
  const n=6,top=[],bot=[];for(let k=0;k<=n;k++){const x=mix(-W/2,W/2,k/n);top.push([x,h/2-curve*(x*x)/(W*W)*4]);bot.push([x,-h/2-curve*(x*x)/(W*W)*4])}
  f.extrude([...bot,...top.reverse()],-deep/2,deep/2,{bevel:.008,backBevel:.006,cap:i===rows-1?L.clone().multiplyScalar(1.15):L,lip:G,side:D});
  for(let k=0;k<laces;k++){const x=mix(-W/2,W/2,(k+.5)/laces),c=curve*(x*x)/(W*W)*4;f.box(x-.008,h*.14-c,deep/2+.004,.0095,h*.62,.008,{bevel:.002,cap:R,side:R.clone().multiplyScalar(.5)});f.box(x+.008,h*.14-c,deep/2+.004,.0095,h*.62,.008,{bevel:.002,cap:R.clone().multiplyScalar(.8),side:R.clone().multiplyScalar(.4)})}
 }
 f.m.copy(base);
}
function torso(f){
 const L=hex(LAC),D=hex(DARK),G=hex(GOLD),R=hex(LACE);
 const y0=.215,H=.108,rr=[.395,.400,.388,.366,.338,.312];
 for(let i=0;i<6;i++){
  const y=y0-i*H,r=rr[i];f.at(0,y,0,0,0,0,[1,1,.74]);
  f.lathe([[r-.03,-H-.006],[r+.012,-H+.004],[r+.020,-H+.018],[r+.008,-.006],[r-.02,.004]],44,{smooth:false,col:q=>q===1?G:q===0?D:L});
  for(let j=0;j<30;j++){const a=-PI*.62+(j+.5)/30*PI*1.24,k=r+.016;f.at(Math.sin(a)*k,y-H*.42,Math.cos(a)*k*.74,0,Math.atan2(Math.sin(a)/1,Math.cos(a)/.74),0);f.box(0,0,0,.013,H*.52,.008,{bevel:.0025,cap:R,side:R.clone().multiplyScalar(.45)})}
 }
 // breastplate
 f.at(0,.115,.300,-.10,0,0);f.extrude([[-.225,-.115],[.225,-.115],[.255,.060],[.170,.140],[-.170,.140],[-.255,.060]],-.03,.018,{bevel:.018,cap:hex(0x2e2e3c),lip:G,side:D});
 // the socket of the relic: a seat for one light
 f.at(0,.118,.316,-.10,0,0);f.at(0,.118,.316,PI/2-.10,0,0);f.lathe([[.112,-.004],[.120,.012],[.104,.020],[.092,.010],[.0001,.008]],40,{smooth:false,col:q=>q===1?G:q===0?D:hex(0x08090e)});for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;f.at(0,.118,.316,-.10,0,0);f.rod(V(...P(.106,a),.012),V(...P(.106,a),.026),.0075,8,{col:G})}
 // straps, collar, belt
 for(const s of[-1,1]){f.at(s*.235,.262,.02,.0,0,-s*.16);f.box(0,0,0,.115,.055,.50,{bevel:.016,cap:L,lip:G,side:L});f.at(s*.235,.245,.262,-.35,0,-s*.10);f.box(0,0,0,.080,.115,.030,{bevel:.010,cap:D,lip:G,side:D});f.rod(V(0,.0,.012),V(0,.0,.030),.020,10,{col:G})}
 f.at(0,.285,-.02,0,0,0,[1,1,.86]);f.lathe([[.150,-.03],[.205,-.01],[.200,.045],[.168,.070]],26,{smooth:false,col:q=>q===2?G:D});
 f.at(0,-.415,0,0,0,0,[1,1,.76]);f.lathe([[.300,-.055],[.338,-.045],[.345,.0],[.338,.045],[.300,.055]],40,{smooth:false,col:(q,j)=>j%8===0?G:hex(0x6a0c1e)});
 f.at(0,-.415,.268);f.box(0,0,0,.135,.085,.03,{bevel:.014,cap:G,lip:hex(0xfff0c8),side:hex(GOLD).multiplyScalar(.5)});
 // the skirt of plates
 for(const [a,w]of[[-1.18,.19],[-.58,.21],[0,.21],[.58,.21],[1.18,.19]]){f.at(Math.sin(a)*.315,-.520,Math.cos(a)*.245,-.20,a*.92,0);plateRows(f,4,{w,h:.098,step:.088,flare:.075,laces:6,curve:.012})}
 f.at();
}
function shoulder(f){plateRows(f,6,{w:.345,h:.094,step:.080,flare:.022,laces:9,curve:.016,first:.02});const G=hex(GOLD);f.box(0,.066,.02,.36,.044,.045,{bevel:.012,cap:hex(0x2e2e3c),lip:G,side:hex(DARK)});for(const x of[-.12,0,.12])f.rod(V(x,.066,.04),V(x,.066,.054),.015,8,{col:G})}
// A length of sleeved arm, one unit long up +y.
function limb(fore){
 const f=new Forge(1.5),L=hex(LAC),D=hex(DARK),G=hex(GOLD),C=hex(0x1c1824);
 f.lathe(fore?[[.052,0],[.078,.10],[.080,.34],[.060,.78],[.046,1]]:[[.070,0],[.090,.22],[.084,.62],[.062,1]],14,{smooth:true,col:C});
 if(fore){for(const a of[-.9,-.45,0,.45,.9]){f.at(Math.sin(a)*.070,.44,Math.cos(a)*.070,.05,a,0);f.box(0,0,0,.030,.62,.016,{bevel:.006,cap:L,lip:G,side:D})}f.at(0,.80,0);f.lathe([[.058,-.03],[.076,-.02],[.076,.03],[.058,.04]],16,{smooth:false,col:G});f.at(0,.12,0);f.lathe([[.076,-.03],[.092,-.02],[.092,.03],[.076,.04]],16,{smooth:false,col:G})}
 else{f.at(0,.92,.03);f.rod(V(0,0,.03),V(0,0,.075),.060,12,{r2:.035,col:G})}
 return f;
}
function hand(){
 const f=new Forge(2),L=hex(0x2a2632),G=hex(GOLD);
 f.box(0,0,.030,.078,.105,.030,{bevel:.012,cap:hex(LAC),lip:G,side:L});f.box(0,.0,0,.074,.098,.052,{bevel:.014,cap:L,side:L});
 for(let i=0;i<4;i++){const y=.036-i*.024;f.rod(V(.034,y,.012),V(.052,y,-.022),.0135,7,{col:L});f.rod(V(.052,y,-.022),V(.016,y-.002,-.050),.0125,7,{r2:.010,col:L})}
 f.rod(V(-.030,.030,.0),V(-.030,.012,-.044),.0145,7,{r2:.011,col:L});return f;
}
// ------------------------------------------------------------------- a shadow of him
const GHOST=()=>new T.ShaderMaterial({transparent:true,depthWrite:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{tint:{value:hex(CYAN).convertLinearToSRGB()},k:{value:0},t:{value:0}},
 vertexShader:'varying vec3 n,e,w;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;w=m.xyz;gl_Position=projectionMatrix*m;}',
 fragmentShader:`varying vec3 n,e,w;uniform vec3 tint;uniform float k,t;void main(){float d=abs(dot(normalize(n),normalize(e))),f=pow(1.-d,1.7);float line=.72+.28*sin(w.y*5.5+t*13.);
  float eat=fract(sin(dot(floor(w.xy*7.),vec2(12.99,78.2)))*43758.5);if(eat>k*1.25)discard;
  vec3 c=tint*(.10+1.15*f)*line+vec3(.8)*pow(f,5.);gl_FragColor=vec4(c*k,(.42+.4*f)*k);}`});

// Where a sword is: the hand, the way it points, the way its edge looks.
const POSE={
 wait:{h:[.50,-.20,.50],d:[-.80,-.48,.30],e:[-.5,.8,.4]},            // one hand, the point low across him
 splay:{h:[.54,-.30,.46],d:[.42,-.80,.40],e:[.8,.4,.3]},              // two of them held out and down
 sheath:{h:[-.20,-.30,.52],d:[-.80,-.50,-.34],e:[-.5,.85,0]},          // at the hip, still in the scabbard
 high:{h:[.10,.60,.44],d:[.30,.72,-.62],e:[0,.6,.8]},                 // over the head
 left:{h:[-.34,.10,.55],d:[-.80,.58,.10],e:[.6,.8,0]},right:{h:[.44,.12,.55],d:[.86,.50,.10],e:[-.6,.8,0]},
 guard:{h:[.30,-.14,.62],d:[-.86,.50,.12],e:[.45,.86,.2]},             // across the body
 // the four that come out of the ring
 g0:{h:[.80,.46,.06],d:[.86,.50,.06],e:[-.5,.86,0]},g1:{h:[.47,.94,-.14],d:[.36,.93,-.04],e:[-.93,.36,0]},
 w0:{h:[.92,.74,.26],d:[.40,.88,-.26],e:[-.88,.40,.2]},w1:{h:[.26,1.16,.16],d:[-.10,.94,-.32],e:[-.9,-.1,.3]}};
const Q0=new T.Quaternion(),Q1=new T.Quaternion(),M4=new T.Matrix4();
for(const p of Object.values(POSE)){p.h=V(...p.h);const y=V(...p.d).normalize(),x=V(...p.e);x.addScaledVector(y,-x.dot(y)).normalize();const z=V().crossVectors(x,y);p.q=new T.Quaternion().setFromRotationMatrix(M4.makeBasis(x,y,z))}
const aimQ=(d,e,o)=>{const y=d.clone().normalize(),x=e.clone().addScaledVector(y,-e.dot(y)).normalize();return o.setFromRotationMatrix(M4.makeBasis(x,y,V().crossVectors(x,y)))};
const flipped=Object.fromEntries(Object.entries(POSE).map(([n,p])=>{const h=p.h.clone();h.x*=-1;const y=V(0,1,0).applyQuaternion(p.q),x=V(1,0,0).applyQuaternion(p.q);y.x*=-1;x.x*=-1;return [n,{h,q:aimQ(y,x,new T.Quaternion())}]}));

export async function create({renderer,low}){
 const rt=studio(renderer,{sky:0x26344e,ground:0x100a14,power:1.0,blur:.03,panels:[[0xe8f2ff,9,[-.55,.9,.5],3.2,3.0],[0xffffff,4.5,[.85,.6,.35],1.4,4],[0xbfdcff,5,[.2,1,-.6],6,1.6],[0xff3838,4.0,[1,-.1,-.3],1.6,6],[0x58e6ff,3.4,[-1,-.25,-.1],1.4,5],[0xe8f0ff,1.7,[0,.1,1],5,.6]]});
 const env=rt.texture,boss=new T.Group(),body=new T.Group();boss.add(body);
 const plate=brushed(4),armour=burning(alloy({plate,envMap:env,envMapIntensity:1.45,roughness:.52,metalness:.85,fog:false},{rim:0x9fe8ff,rimPower:.62,rimWidth:2.6,rimDir:[-.1,1,-.15]})),
  hatmetal=alloy({plate,envMap:env,envMapIntensity:1.55,roughness:.46,metalness:.92,fog:false},{rim:0x8fe6ff,rimPower:.45,rimWidth:2.6,rimDir:[0,.6,-.5]}),
  felt=burning(alloy({envMap:env,envMapIntensity:.42,roughness:.92,metalness:.05,fog:false,side:T.DoubleSide},{rim:0x9fdcff,rimPower:.55,rimWidth:2.4,rimDir:[0,.9,.05]}));
 await rest();
 // ---- the head
 const head=new T.Group();head.position.set(0,.505,.07);head.scale.setScalar(1.14);body.add(head);
 {head.add(new T.Mesh(hoodGeometry(low),felt));await rest();const g=new Forge(1.5);visor(g);const face=g.mesh(armour);head.add(face);}
 const hollow=new T.Mesh(new T.SphereGeometry(.172,20,14),new T.MeshBasicMaterial({color:0x010103,fog:false}));hollow.position.set(0,-.010,-.006);hollow.scale.set(.92,1.16,.80);head.add(hollow);
 const glare=lamp(0xffffff,1),eyes=[-1,1].map(s=>{const f=new Forge(1);f.at(0,-.004,.158,-.04,s*.34,0);f.extrude(eyeShape(s,1.62),-.004,.006,{bevel:.002,cap:0xffffff,lip:0xffffff,side:0xffffff});const e=f.mesh(glare);head.add(e);return e}),
  look=[1,-1].map(s=>{const h=halo(0xffffff,.34,1);h.position.set(s*.082,.022,.205);head.add(h);return h}),stare=halo(0xffffff,.95,1,{x:1.7,y:.42});stare.position.set(0,.02,.20);head.add(stare);
 await rest();
 // ---- the body
 const trunk=new T.Group();{const f=new Forge(1.5);torso(f);trunk.add(f.mesh(armour));body.add(trunk)}await rest();
 const mark=lamp(MAG,1),seal=new T.Mesh(new T.TorusGeometry(.074,.0068,8,48),mark),pip=new T.Mesh(new T.SphereGeometry(.032,18,12),mark),sealGlow=halo(MAG,.62,1),slits=[-1,1].map(s=>{const f=new Forge(1);f.at(0,-.415,.286);f.extrude(s>0?[[.055,-.014],[.150,-.008],[.158,.012],[.070,.016]]:[[-.055,-.014],[-.070,.016],[-.158,.012],[-.150,-.008]],0,.006,{cap:0xffffff,side:0xffffff});const o=f.mesh(mark);body.add(o);return o});
 seal.position.set(0,.118,.342);pip.position.set(0,.118,.335);pip.scale.z=.45;sealGlow.position.set(0,.118,.38);body.add(seal,pip,sealGlow);
 const sleeves=[-1,1].map(s=>{const f=new Forge(1.5),g=new T.Group();shoulder(f);const o=f.mesh(armour);g.add(o);g.position.set(s*.49,.215,.10);g.rotation.set(-.10,s*.62,s*.30,'YXZ');body.add(g);return g});await rest();
 const upper=limb(false).geometry(),fore=limb(true).geometry(),fist=hand().geometry(),part=(g,m)=>{const o=new T.Mesh(g,m);return o};
 const arms=[-1,1].map(s=>{const a=part(upper,armour),b=part(fore,armour),h=part(fist,armour);body.add(a,b,h);return {s,a,b,h,joint:V(s*.41,.180,.08),pole:V(s*.85,-.75,.05)}});
 // ---- what he wears
 const drapes=[cloak({H:1.80,rb:.84,rt:.23,flat:.80,folds:9,deep:.62,flare:.56,seed:2,open:.34,wind:[.16,0,.05],nu:low?20:30,nv:low?96:150}),
  cloak({H:1.84,rb:.68,rt:.20,flat:.80,folds:8,deep:.5,flare:.60,seed:5,open:.05,wind:[.12,0,.03],teeth:1.4,tear:.34,face:0x86131f,lining:0x3a0810,rim:0xff9a8a,nu:low?18:26,nv:low?80:120}),
  cloak({H:.54,rb:.56,rt:.215,flat:.82,folds:8,deep:.42,flare:.70,seed:7,open:.24,wind:[.06,0,0],teeth:2.2,tear:.26,face:0x28324c,lining:0x5a0f1a,nu:low?12:18,nv:low?80:110})];
 drapes[0].position.y=.335;drapes[1].position.y=.315;drapes[2].position.y=.405;drapes.forEach(o=>body.add(o));await rest();
 const scarfs=[{f:new Forge(2)}].map(({f})=>{for(const [r,y,w,q]of[[.215,.335,.060,0],[.235,.285,.066,1.7],[.200,.385,.050,3.1]]){const n=40,m=8,at=(i,j)=>{const a=i/n*TAU,b=j/m*TAU,k=w*(1+.16*Math.sin(a*6+q)),c=r*(1+.04*Math.sin(a*3+q));return V(Math.sin(a)*(c+Math.cos(b)*k*.62),y+.022*Math.sin(a*2+q)+.026*Math.cos(a)*-1+Math.sin(b)*k*.62,(Math.cos(a)*(c*.92+Math.cos(b)*k*.62))+.02)};for(let i=0;i<n;i++)for(let j=0;j<m;j++)f.face([at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)].reverse(),hex(0xffffff).multiplyScalar(.7+.3*((i*3+j)%4)/3))}const o=f.mesh(felt.clone());return o});
 const wool=scarfs[0].material;wool.onBeforeCompile=felt.onBeforeCompile;wool.customProgramCacheKey=felt.customProgramCacheKey;wool.userData=felt.userData;wool.color.set(WINE);body.add(scarfs[0]);
 const r=rng(17),strips=[];
 for(let i=0;i<22;i++){const a=mix(-2.9,2.9,i/21)+(r()-.5)*.1,b=Math.abs(a)>1.5;strips.push({at:[Math.sin(a)*.27,-.45,Math.cos(a)*.20],yaw:a,dir:[Math.sin(a)*.30,-1,Math.cos(a)*.20-(b?.15:0)],len:(b?1.30:1.02)+.34*r(),w:.22+.08*r(),seed:r(),flare:1.05+.45*r(),free:.9})}
 const robe=silk(strips,{face:0x1a2236,lining:0x12404c,ember:CYAN});body.add(robe);
 const wind=(s,o={})=>silk(s,{face:WINE,lining:0x5c0a14,rim:0xffa090,ember:RED,...o});
 const tailA=wind([[.33,1.95,.17,.30],[.29,1.70,.14,-.02]].map(([y,l,w,d])=>({at:[.12,y,-.14],yaw:-.4,dir:[1,d*.5,-.34],len:l,w,seed:r(),flare:.75,free:1.6}))),tailB=wind([[.31,1.85,.15,.16]].map(([y,l,w,d])=>({at:[-.12,y,-.14],yaw:.4,dir:[-1,d*.5,-.34],len:l,w,seed:r(),flare:.75,free:1.6})));body.add(tailA,tailB);
 await rest();
 // ---- the hat, which is the ring
 const hat=createHat({metal:hatmetal,cyan:CYAN,low});body.add(hat.group);hat.group.rotation.order='XZY';
 const ribbons=silk([...Array(7)].map((_,i)=>{const a=PI*.62+i*.42;return {at:[Math.sin(a)*.97,-.05,Math.cos(a)*.97],yaw:a,dir:[0,-1,0],len:.26+.12*Math.sin(i*2.1),w:.036,seed:r(),flare:.8,free:1.2}}),{face:WINE,lining:0x5c0a14,ember:RED});hat.group.add(ribbons);
 const trail=[0,1].map(()=>{const g=new T.Mesh(new T.TorusGeometry(1,.012,6,96),new T.MeshBasicMaterial({color:hex(CYAN),transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false}));g.renderOrder=9;g.visible=false;body.add(g);return g});
 const back1=halo(CYAN,2.9,.20,{order:3}),back2=halo(MAG,3.8,.13,{order:2}),back0=halo(RED,3.0,.17,{order:2});for(const b of[back0,back1,back2]){b.position.set(0,.25,-.95);boss.add(b)}
 const breath=[[-.28,-1.36,.05,1.9,.80,0x2a4a68,.42,3],[.30,-1.46,-.25,2.3,.85,0x24556a,.36,8]].map(([x,y,z,w,h,c,p,s])=>{const o=mist({w,h,color:c,power:p,seed:s,scale:[1.1,.8],speed:.05,fade:.35});o.position.set(x,y+.35,z);body.add(o);return o});
 const embers=motes(low?90:190,{size:[2.6,2.8,2.0],color:CYAN,color2:MAG,px:1.5,speed:1.5,mode:2,seed:31,power:1.5});body.add(embers);
 await rest();
 // ---- the swords that are here
 const swords=[];for(let i=0;i<2;i++){const k=await createKatana({env,metal:armour,ink:CYAN,edge:0xe8fbff});boss.add(k.group);swords.push(k);await rest()}
 const L0=1.52,sheath=new T.Mesh(sheathGeometry({cord:0x5c0a14}),armour);sheath.scale.setScalar(L0);boss.add(sheath);
 const glint=halo(0xffffff,1.0,1,{x:3.2,y:.10,order:46}),glint2=halo(CYAN,.8,1,{x:.10,y:2.2,order:46});boss.add(glint,glint2);
 // ---- and the four that are not yet
 const far=[0,1,2,3].map(i=>{const s=i%2?1:-1,tier=i>>1,m=spectre(CYAN),g=new T.Group(),a=part(upper,m),b=part(fore,m),h=part(fist,m),sw=new T.Group(),steel=part(steelGeometry(),m),grip=part(gripGeometry(),m),run=new T.Mesh(grooveGeometry(),ink(CYAN,{n:30,seed:5,power:1,run:3})),lit=lamp(CYAN,1.5),lamps=part(glowGeometry(),lit),tipGlow=halo(CYAN,.7,1);
  sw.add(steel,grip,run,lamps);g.add(a,b,h,sw,tipGlow);for(const o of[a,b,h,steel,grip])o.renderOrder=tier?8:9;run.renderOrder=10;body.add(g);
  return {i,s,tier,m,g,a,b,h,sw,run,lit,tipGlow,joint:V(s*(tier?.24:.33),tier?.25:.17,-.08),pole:tier?V(s*.9,-.3,-.2):V(s*.6,-.9,-.1),at:V(),q:new T.Quaternion(),hot:0}});
 await rest();
 // ---- what is left when he goes: the face he never showed
 const face=new T.Group();{const {plates,eye}=maskGeometry(),m=new T.Mesh(plates,hatmetal.clone()),e=new T.Mesh(eye,lamp(0xff5a20,2.2)),h=halo(RED,2.0,.8),h2=halo(0xff7a30,.8,.7,{x:1.8,y:.5});m.material.onBeforeCompile=hatmetal.onBeforeCompile;m.material.customProgramCacheKey=hatmetal.customProgramCacheKey;h.position.z=-.4;h2.position.set(0,.2,1.1);face.add(m,e,h,h2);face.lights=[h,h2];face.visible=false;boss.add(face)}
 // ---- two that are not there
 const INV=new T.Matrix4(),ghosts=[];{const list=[],mats=new Set([armour,felt,wool,hatmetal,hat.skin,hat.hoopSkin,swords[0].steel,swords[1].steel]);boss.traverse(o=>{let p=o;while(p&&p!==face)p=p.parent;if(p===face||!o.isMesh||o===sheath)return;if(mats.has(o.material)||drapes.includes(o))list.push(o)});
  for(let i=0;i<3;i++){const g=new T.Group(),m=GHOST(),twins=list.map(o=>{const c=new T.Mesh(o.geometry,o.userData.shade?o.userData.shade(m):m);c.matrixAutoUpdate=false;c.renderOrder=16;c.frustumCulled=false;g.add(c);return [o,c]});g.visible=false;boss.add(g);
   ghosts.push({g,m,pose(){for(const [o,c]of twins){let on=true;for(let p=o;p&&p!==boss;p=p.parent)if(!p.visible){on=false;break}c.visible=on;if(!on)continue;c.matrix.copy(INV).multiply(o.matrixWorld);c.matrixWorldNeedsUpdate=true}}})}}
 const cuts=strokes(16);cuts.group.frustumCulled=false;boss.add(cuts.group);
 const world=new T.Group();await rest();

 // ------------------------------------------------------------------ motion
 const H=[V(),V()],QH=[new T.Quaternion(),new T.Quaternion()],A=V(),B=V(),C=V(),E=V(),UP=V(0,1,0),D0=V(),tint=new T.Color(),RC=hex(RED),MC=hex(MAG);
 const bone=(m,a,b)=>{m.position.copy(a);D0.copy(b).sub(a);const l=D0.length();m.quaternion.setFromUnitVectors(UP,D0.normalize());m.scale.set(1,l,1)};
 const hold=(w,p,q)=>{H[w].copy(p);QH[w].copy(q)},blend=(w,p,k)=>{H[w].lerp(p.h,k);QH[w].slerp(p.q,k)};
 const gone=k=>{armour.userData.gone.k.value=k;felt.userData.gone.k.value=k;swords[0].hilt.visible=k<.98};
 // where the hat is between his head and his back
 const crownAt=(v,sway,t)=>{const a=(1-v)*(1-v),b=2*(1-v)*v,c=v*v;hat.group.position.set(0,a*.735+b*1.95+c*.36,a*.05+b*.10+c*-.46);hat.group.rotation.set(mix(-.30,PI/2,v*v*(3-2*v))+(1-v)*sway*.02*Math.sin(t*.8),t*.10*v+(1-v)*t*.05,-.055*(1-v)+(1-v)*sway*.018*Math.sin(t*.6));hat.group.scale.setScalar(mix(.90,.93,v))};
 return {boss,world,env:rt,fog:{color:0x241c30,density:.0050},light:{hemi:[0xb8ccf4,0x3a1220,.95],key:[0xe6f0ff,3.5,-4,9,6],fill:[0x9cc8ff,1.4,6,4,5],kick:[0xff3a34,2.5,5,-1,-4]},
  dark:{hemi:[0xa8d4ff,0x2c1048,.95],key:[0xdcf6ff,3.0,-4,9,6],fill:[0x58e6ff,1.6,6,4,5],kick:[0xff2cc8,3.0,5,-1,-4],fog:0x141a38,density:.0056},higher:0,
  depth:56,tilt:.10,fit:.80,low:-1.42,bloom:1.05,vignette:.33,knee:.62,strikes:true,
  frame(s){
   const {t,arrive:k,flash,thump,heat}=s,m=s.motion,act=s.act,X=s.extra||{},u=s.asc?s.asc.u:s.form?1:0,two=ease(.40,.74,u),sway=m?1:0,dead=s.dead!=null,d=dead?s.dead:0;this.higher=ease(.34,.70,u);
   for(const o of drapes)o.u.time.value=m?t:0;for(const o of[robe,tailA,tailB,ribbons])o.u.time.value=m?t:0;breath.forEach(o=>o.tick(t));hat.tick(t);cuts.begin();sheath.visible=false;embers.tick(t);
   for(const g of ghosts)g.g.visible=false;face.visible=false;
   const come=ease(.46,.74,k),lit=ease(.60,.80,k),wake=ease(.76,.90,k),burn=dead?ease(.75,2.3,d):1-come;
   gone(burn);for(const o of drapes)o.u.fade.value=1;const off=Math.max(burn,ease(.36,.64,u));drapes.forEach((o,i)=>{o.visible=off<.995||!dead&&k<1&&u===0;o.u.burn.value=off<.002?0:off;o.u.spread.value=ease(.30,.60,u)*1.0;o.u.lamp.value=.30+.75*lit*(1-two)+.4*flash});
   trunk.visible=u>.28;robe.visible=u>.30;robe.u.fade.value=(1-burn)*ease(.30,.50,u);robe.u.burn.value=.35+.5*heat+1.6*ease(.35,.5,u)*(1-ease(.6,.9,u));robe.u.lift.value=dead?burn*.8:0;robe.u.wind.value=.10+.05*Math.sin(t*.4)+heat*.1;
   for(const [o,p]of[[tailA,1],[tailB,ease(.44,.66,u)]]){o.visible=p>.01&&burn<.99;o.u.fade.value=p*(1-burn);o.u.wind.value=-.05;o.u.lift.value=dead?burn*.6:0;o.u.face.value.copy(tint.set(WINE).lerp(MC,two*.55).convertLinearToSRGB());o.u.ember.value.copy(tint.copy(RC).lerp(MC,two).convertLinearToSRGB())}
   wool.color.set(WINE).lerp(tint.set(0x3a1a5a),two);
   // ---- standing
   const act2=act&&act.kind||'',duck=s.asc?Math.sin(PI*ease(0,.40,u)):0;
   body.visible=k>.02;body.position.set(0,sway*.020*Math.sin(t*.85)-.10*duck-.05*two-.11,0);body.rotation.set(.02+heat*.05+.10*duck,(s.look?.[0]||0)*.16+sway*.03*Math.sin(t*.5),sway*.012*Math.sin(t*.7));
   head.rotation.set(.04+heat*.08+.34*duck,(s.look?.[0]||0)*.26,0);
   const v=ease(.12,.74,u);crownAt(v,sway,t);if(v<.02){hat.group.position.y-=.05*duck;hat.group.rotation.x+=.30*duck}
   const dish=Math.max(ease(.48,.76,u),burn),script=(mix(.55,1.05,two)+.30*thump+heat*.7+flash*.5)*lit*(dead?Math.max(0,1-d*.8):1);hat.look(lit*(.85+.22*thump+heat*.5+flash*.4)*(dead?Math.max(0,1-d):1),dish,script,dead?ease(1.0,2.4,d):burn);
   for(const o of hat.lit)o.visible=burn<.98;hat.group.visible=k>.02&&(!dead||d<2.4);ribbons.visible=dish<.5;hollow.visible=burn<.6;
   trail.forEach((o,i)=>{const q=ease(.14,.5,u)*(1-ease(.58,.80,u));o.visible=!!s.asc&&q>.01;if(!o.visible)return;const w=clamp(v-.10*(i+1));o.position.set(0,(1-w)*(1-w)*.735+2*(1-w)*w*1.95+w*w*.36,0);o.rotation.x=PI/2+mix(-.30,PI/2,w*w*(3-2*w));o.scale.setScalar(.90-.10*i);o.material.opacity=q*(.55-.22*i)});
   embers.material.uniforms.power.value=1.5*Math.max(.18*two*(1-burn),s.asc?ease(.30,.45,u)*(1-ease(.80,1,u))*1.6:0,dead?ease(.4,1,d)*(1-ease(1.8,2.8,d))*1.5:0);embers.visible=embers.material.uniforms.power.value>.01;
   back0.power((.7+.35*thump+heat*.6)*come*(1-two)*(1-burn));back1.power((.55+.35*thump+heat*.6)*two*(1-burn));back2.power(two*.9*(1-burn));
   // ---- what looks at you
   const glow=dead?Math.max(0,1-d*1.3):wake*(1+.25*thump+heat*.7+flash*.5)*(1-.75*duck*(1-ease(.3,.42,u)));tint.copy(RC).lerp(MC,ease(.36,.44,u));glare.color.copy(tint).multiplyScalar(1.9*glow).addScalar(.16*glow);eyes.forEach(o=>o.visible=glow>.02);
   for(const h of look){h.material.uniforms.tint.value.copy(tint).convertLinearToSRGB();h.power((.42+.25*thump+heat*.6)*glow)}stare.material.uniforms.tint.value.copy(tint).convertLinearToSRGB();stare.power((.22+.5*heat+(k<1?Math.exp(-Math.pow((k-.86)/.05,2))*1.6:0))*glow);
   const core=two*(1-burn)*(.75+.40*thump+heat*.8+flash*.5);mark.userData.power(core*1.5);sealGlow.power(core*.6);seal.visible=pip.visible=core>.02;slits.forEach(o=>o.visible=core>.02);seal.rotation.z=t*.4;
   // ---- it has been beaten: the cut runs through him, he burns away, and the sword stands where it fell
   if(dead){
    body.position.set(0,-.05*ease(0,.5,d)-burn*.10,0);body.rotation.set(.18*ease(0,.6,d),0,.06*ease(0,.6,d));head.rotation.x=.42*ease(.1,.8,d);
    if(d<.5)cuts.put(boss.getWorldPosition(A),{len:boss.scale.x*2.3,wide:boss.scale.x*.10,turn:.62,k:d/.5,color:0xffffff,bow:0});
    hat.group.position.y-=ease(.5,1.6,d)*.55;hat.group.rotation.z+=.5*ease(.4,1.6,d);
    const q=ease(.25,.70,d);blend(0,{h:V(.86,-.50-.34*q,.40),q:aimQ(V(.10,-1,.05),V(1,0,0),Q1).clone()},1);swords[0].group.visible=true;swords[0].hilt.visible=true;swords[0].group.position.copy(H[0]);swords[0].group.quaternion.copy(QH[0]);swords[0].group.scale.setScalar(L0);swords[0].light(.6+1.4*Math.exp(-d),.5);swords[1].group.visible=false;swords[0].hilt.material=hatmetal;
    for(const a of arms)for(const o of[a.a,a.b,a.h])o.visible=(a.s>0||two>.5)&&burn<.99;for(const g of far)ghostArm(g,t,s,Math.max(0,1-d*1.6)*two,null);
    // the face he never showed comes out of the hood, and waits
    const f=ease(.9,2.0,d);if(f>.01){face.visible=true;face.position.set(0,mix(.42,.16,ease(1.0,2.6,d)),mix(.0,.45,f));face.scale.setScalar(mix(.10,.40,f)*(1+.012*Math.sin(t*2.2)*sway));face.rotation.set(-.10*(1-f),sway*.16*Math.sin(t*.9),0);face.lights[0].power(f*(.8+.2*thump));face.lights[1].power(f*.8)}
    glint.power(0);glint2.power(0);return}
   swords[0].hilt.material=armour;
   let small=1,px=0;const now=act?.strikes.find(q=>!q.done&&q.to>-.02)||null,kind=act2,six=two>.5;
   const from=six?POSE.splay:POSE.wait;hold(0,from.h,from.q);if(two>0)hold(1,flipped.splay.h,flipped.splay.q);
   if(s.asc){hold(0,POSE.wait.h,POSE.wait.q);blend(0,POSE.splay,ease(.46,.70,u));hold(1,flipped.sheath.h,flipped.sheath.q);H[1].set(-.24,-.1,.36);blend(1,flipped.splay,ease(.48,.74,u))}
   H[0].y+=sway*.012*Math.sin(t*1.1+.6);H[1].y+=sway*.012*Math.sin(t*1.1+1.4);
   const swingAt=(w,lane,wd,bl,tw)=>{ // the blow itself: past the body and out over the lane
    const q=s.reach(lane,.75,A);B.set(clamp(q.x,-1.5,1.5)*.42,-.26,.72);D0.copy(q).sub(B);aimQ(D0,V(tw,-.35,.4),Q1);const p=w?flipped:POSE;
    blend(w,wd>0?(lane>1?p.right:lane<1?p.left:p.high):from,wd);H[w].lerp(B,bl);QH[w].slerp(Q1,bl)};
   if(act&&(kind==='iai'||kind==='lastBreath')){
    // the draw: it sheathes, it waits, there is a point of light, and it is behind you
    const lead=now?now.to:9,sit=ease(0,.45,act.call)*(now||act.strikes.length===0?1:0),hit=act.strikes.reduce((a,q)=>q.to<=0?Math.max(a,q.to):a,-9),since=-hit,draw=since<.62?1-ease(.30,.62,since):0;
    blend(0,POSE.sheath,sit*(1-draw));if(sit>.02&&draw<.02){sheath.visible=true}
    if(draw>0){const q=act.strikes.find(e=>e.to===hit),side=(q.i+(act.side?1:0))%2?1:-1,g=1-Math.pow(1-clamp(since/.09),3);A.set(mix(-.55,.62,g)*side,-.05,.66);D0.set(mix(-.9,.98,g)*side,mix(-.1,.22,g),mix(.9,.15,Math.abs(g*2-1)));aimQ(D0,V(side,-.2,.2),Q1);H[0].lerp(A,draw);QH[0].slerp(Q1,draw)}
    body.rotation.y+=-.30*sit*(1-draw);body.rotation.x+=.10*sit;body.position.y-=.07*sit;
    const g=now&&now.aim&&lead<.60&&lead>=0?Math.sin(clamp(1-lead/.60)*PI)**.7*(lead<.55?1:0):0,p=.6+.4*Math.sin(t*60);glint.power(g*1.35*p);glint2.power(g*1.1*p);glint.position.set(-.20,-.27,.78);glint2.position.copy(glint.position);
   }else{glint.power(0);glint2.power(0)}
   // one sword cuts, blow by blow. When there are six, it is the other four that fall.
   if(act&&!six&&(kind==='flurry'||kind==='twin'))for(const q of act.strikes){if(!q.aim)continue;const L=q.aim[0],wd=q.to>=0?ease(.42,.10,q.to):0,bl=q.to>=0?(1-clamp(q.to/.10))**2:1-ease(.05,.34,-q.to);if(wd>0||bl>0)swingAt(0,L,wd,bl,q.i%2?1:-1)}
   if(act&&kind==='flurry'&&now)body.rotation.y+=.10*Math.sin(now.i*PI+PI*.5)*ease(.4,.1,now.to);
   if(act&&(kind==='clash')){const g=clamp(act.call*1.6);blend(0,POSE.guard,g*.5);if(six)blend(1,flipped.guard,g*.35);const hits=X.clash||[];for(const q of hits){const wd=q.to>=0?ease(.40,.10,q.to):0,bl=q.to>=0?(1-clamp(q.to/.10))**2:1-ease(.02,.22,-q.to);if(wd>0||bl>0)swingAt(six?q.i%2:0,1+(q.i%2?.5:-.5),wd,bl,q.i%2?1:-1)}}
   // ---- three of it
   if(act&&kind==='mirage'){
    const st=X.mirage;if(st){const show=ease(0,.35,st.age)*(st.over?1-ease(0,.35,st.over):1);
     for(let i=0;i<3;i++){const g=ghosts[i],real=i===0,x=(st.at[i]-1)*Math.min(.98,s.aspect*1.75);small=1-.20*show;
      if(real){body.position.x=mix(0,x*.92,show);body.position.y+=.05*show;px=body.position.x}
      else{g.g.visible=show>.01;g.m.uniforms.k.value=show*(st.fade?1-st.fade:1)*.95;g.m.uniforms.t.value=t+i;g.g.position.set(x*.92-px,.0,-.10*i)}}
     blend(0,POSE.high,ease(.75,.35,st.to)*show);if(st.to<.12){const bl=st.to>=0?(1-st.to/.12)**2:1-ease(.05,.4,-st.to);swingAt(0,st.lane,1,bl,1)}
     for(const w of [0,1]){H[w].multiplyScalar(small);H[w].x+=px*(1-(st.to<.12?ease(.12,0,st.to):0)*.8)}
    }}
   body.scale.setScalar(small);
   // ---- both hands
   for(let w=0;w<2;w++){const g=swords[w].group,on=w?ease(.46,.62,u):1;g.visible=on>.01&&k>.42;g.position.copy(H[w]);g.quaternion.copy(QH[w]);g.scale.setScalar(L0*small*on*Math.max(.01,ease(.42,.62,k)));swords[w].tick(t);swords[w].light((.72+.35*thump+heat*.9+flash*.8)*lit,.30+.5*heat+flash*.4)}
   if(sheath.visible){sheath.position.copy(H[0]);sheath.quaternion.copy(QH[0]);sheath.translateY(.03)}
   for(const a of arms){const right=a.s>0,w=right?0:1,on=right||u>.44;for(const o of[a.a,a.b,a.h])o.visible=on;if(!on)continue;A.copy(a.joint).applyEuler(body.rotation).add(body.position);C.set(0,-.13,0).multiplyScalar(L0).applyQuaternion(QH[w]).add(H[w]);
    A.sub(body.position);C.sub(body.position);const inv=Q0.copy(body.quaternion).invert();A.applyQuaternion(inv);C.applyQuaternion(inv).divideScalar(small);
    B.copy(C);elbow(A,B,.46,.48,a.pole,E);bone(a.a,A,E);bone(a.b,E,B);a.h.position.copy(B);a.h.quaternion.copy(QH[w]).premultiply(inv);a.h.rotateY(right?-.5:.5)}
   sleeves.forEach((g,i)=>g.visible=i===1||u>.40);
   // ---- the other four
   for(const g of far)ghostArm(g,t,s,two*(1-burn),act&&kind!=='clash'&&kind!=='mirage'?act:null,u);
   armour.emissive.setRGB(.6,.85,1);armour.emissiveIntensity=flash*.08;
   // ---- he arrives out of his own afterimages
   if(k<.80&&k>.02){boss.updateMatrixWorld();INV.copy(boss.matrixWorld).invert();const inn=ease(.04,.54,k),pow=ease(.02,.20,k)*(1-ease(.52,.76,k));for(let i=0;i<3;i++){const g=ghosts[i],x=(i-1)*(1-inn)*Math.min(1.7,s.aspect*2.6);g.g.visible=pow>.01;g.m.uniforms.k.value=pow*(i===1?.8:.65);g.m.uniforms.t.value=t+i*2;g.g.position.set(x,0,-.12*Math.abs(i-1));g.pose()}}
   // ---- where the swords have been
   if(act){s.from(six&&far.some(g=>g.hot>.5)?far.reduce((a,g)=>g.hot>a.hot?g:a).sw:swords[0].group,V(-.05,.7,0));boss.updateMatrixWorld();INV.copy(boss.matrixWorld).invert();for(const g of ghosts)if(g.g.visible)g.pose();
    const z=act.size;for(const q of act.strikes)if(q.aim&&q.to<=0&&-q.to<.46){const kk=-q.to/.46,all=q.aim.length;A.set(0,0,0);for(const i of q.aim)A.addScaledVector(act.at[i],1/all);
      const wide=all>1?act.at[q.aim[0]].distanceTo(act.at[q.aim[all-1]])*.5:0,turn=all>1?(q.i%2?.06:-.06)+(q.i%2?PI:0):kind==='mirage'?-1.15:(q.i%2?-.72:.72)+(q.i%2?PI:0),split=all===2&&q.aim[1]-q.aim[0]>1,col=six?(q.i%2?MAG:CYAN):q.i%2?0xff5a40:0xbff6ff;
      if(split)for(const i of q.aim)cuts.put(act.at[i],{len:z*2.1,wide:z*.54,turn:(i?-.72:.72)+(i?PI:0),k:kk,color:col,bow:.16});
      else cuts.put(A,{len:wide+z*(all>1?2.4:2.25),wide:z*(all>1?.62:.54),turn,k:kk,color:col,bow:all>1?.10:.16});
      if(all>1&&!split)cuts.put(A,{len:wide+z*3.2,wide:z*.10,turn:turn+.02,k:clamp(kk*1.2),color:0xffffff,bow:.06});}
    for(const q of X.clash||[])if(q.to<=0&&-q.to<.42)cuts.put(s.ship,{len:z*2.5,wide:z*.46,turn:q.i%2?.55:PI-.55,k:-q.to/.42,color:q.met===false?RED:0xfff0c0,bow:.14})}
   if(X.death!=null&&X.death<.7){const q=X.death/.7;boss.getWorldPosition(A);cuts.put(A,{len:boss.scale.x*2.8,wide:boss.scale.x*.26,turn:X.deathTurn||.62,k:q,color:0xffffff,bow:.05});cuts.put(A,{len:boss.scale.x*3.4,wide:boss.scale.x*.05,turn:(X.deathTurn||.62)+.03,k:clamp(q*1.15),color:RED,bow:.04})}
  },
  dispose(){rt.dispose();cuts.dispose()}};

 // One arm of light. It is drawn back and burning before it falls, over the lane it will fall on.
 function ghostArm(g,t,s,p,act,u=1){
  const show=p*ease(.50+.05*g.i,.78+.05*g.i,u);g.g.visible=show>.01;g.hot=0;if(!g.g.visible)return;
  const set=g.s>0?POSE:flipped,a=set['g'+g.tier],w=set['w'+g.tier],sway=s.motion?1:0;
  g.at.copy(a.h);g.q.copy(a.q);g.at.y+=sway*.018*Math.sin(t*1.2+g.i*1.7);Q1.setFromAxisAngle(C.set(0,0,1),sway*.035*Math.sin(t*.9+g.i*2.1));g.q.premultiply(Q1);
  if(act)for(const q of act.strikes){if(!q.aim)continue;
   for(const lane of q.aim){const mine=q.aim.length>=3?(lane===0?0:lane===2?1:q.i%2?3:2):lane===0?(q.i%2?2:0):lane===2?(q.i%2?3:1):(q.i%2?3:2);if(mine!==g.i)continue;
    const wd=q.to>=0?ease(.85,.22,q.to):0,bl=q.to>=0?(1-clamp(q.to/.11))**2:1-ease(.08,.46,-q.to);if(wd<=0&&bl<=0)continue;
    g.at.lerp(w.h,wd);g.q.slerp(w.q,wd);const r=s.reach(lane,.75,A);B.set(clamp(r.x,-1.5,1.5)*.46,.10,.62);D0.copy(r).sub(B);aimQ(D0,V(g.s,-.35,.4),Q1);g.at.lerp(B,bl);g.q.slerp(Q1,bl);g.hot=Math.max(g.hot,wd,bl)}}
  // they unfold out of the ring behind him
  A.set(g.s*.12,.30,-.40);g.at.lerp(A,1-show);const L=(g.tier?1.34:1.26)*mix(.2,1,show),e=g.m.uniforms;e.t.value=t;e.k.value=show*(g.tier?.70:.86)*(1+.10*s.thump)+g.hot*.22;e.hot.value=g.hot;
  g.run.material.uniforms.t.value=t;g.run.material.uniforms.k.value=show*(.9+g.hot*.5);g.run.material.uniforms.tint.value.copy(CC).lerp(HC,g.hot);g.tipGlow.material.uniforms.tint.value.copy(CC).lerp(HC,g.hot);g.lit.color.copy(CL).lerp(HL,g.hot).multiplyScalar(show*(1.0+.9*g.hot));
  g.sw.position.copy(g.at);g.sw.quaternion.copy(g.q);g.sw.scale.setScalar(L);
  C.set(0,-.13,0).multiplyScalar(L).applyQuaternion(g.q).add(g.at);A.copy(g.joint);elbow(A,C,.46,.50,g.pole,E);bone(g.a,A,E);bone(g.b,E,C);g.h.position.copy(C);g.h.quaternion.copy(g.q);g.h.rotateY(g.s>0?-.5:.5);
  g.tipGlow.position.set(-.05,.55,0).multiplyScalar(L).applyQuaternion(g.q).add(g.at);g.tipGlow.power(g.hot*.75*show);
 }
}
const CC=hex(CYAN).convertLinearToSRGB(),HC=hex(MAG).convertLinearToSRGB(),CL=hex(CYAN),HL=hex(MAG);

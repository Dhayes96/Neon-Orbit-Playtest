// GEAR. A power worn by the craft: real pieces of the giant it was taken from,
// standing round the hull in the same air and the same light. One unit is the
// radius of the target. The game is the only clock: everything here is a pure
// picture of the state it is handed (see `power` in index.html).
import {turn} from '../hyperdrive/stagehand.mjs';
import {T,V,PI,TAU,clamp,mix,ease,out,rng,hex,Forge,ngon,sector,neon,halo,rest,grow,once} from './kit.mjs';
import {metals,parts,sawBlade} from './trophies.mjs';

const LIME=0xb4ff2a,VIOLET=0xb070ff;
const ccw=p=>T.ShapeUtils.area(p.map(q=>new T.Vector2(...q)))>0?p:[...p].reverse();
const spring=x=>{x=clamp(x);return 1+2.4*(x-1)**3+1.4*(x-1)**2};          // arrives a little too far, and settles
const glow=(c,k)=>hex(c).multiplyScalar(k).addScalar(1);                     // a vertex colour above one is light
// Metal that carries its own lamps: any vertex colour above one is emitted.
function forged(base){
 const m=base.clone(),lit={value:1},rim=base.userData.rim;m.userData={lit,rim};
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,rim||{},{lit});
  s.fragmentShader='uniform float lit;'+(rim?'uniform vec3 rimColor,rimDir;uniform float rimPower,rimWidth;':'')+'\n'+s.fragmentShader
   .replace('#include <color_fragment>','vec3 lamp=max(vColor.rgb-1.,0.);float isLamp=step(.001,lamp.r+lamp.g+lamp.b);diffuseColor.rgb*=vColor.rgb*(1.-isLamp);')
   .replace('#include <opaque_fragment>',`${rim?'{vec3 e=normalize(vViewPosition);float f=pow(1.-clamp(dot(normal,e),0.,1.),rimWidth);float w=clamp(.5+.5*dot(normal,normalize(rimDir)),0.,1.);outgoingLight+=rimColor*(f*rimPower*w*w);}':''}
    outgoingLight=mix(outgoingLight,lamp*lit,isLamp);
    #include <opaque_fragment>`)};
 m.customProgramCacheKey=()=>'forged'+(rim?1:0);return m;
}
// Many of the same piece, each with its own place.
function flock(geometry,material,n){
 const o=new T.InstancedMesh(geometry,material,n),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),s=V(),p=V();o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);
 o.put=(i,x,y,z,rx,ry,rz,k)=>{o.setMatrixAt(i,m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.setScalar(Math.max(1e-4,k))))};
 o.lay=(i,x)=>o.setMatrixAt(i,x);o.done=()=>{o.instanceMatrix.needsUpdate=true};return o;
}
const over={transparent:true,depthWrite:false,toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor};
const sheet=(fragmentShader,uniforms,o={})=>new T.ShaderMaterial({...over,side:T.DoubleSide,forceSinglePass:true,uniforms,fragmentShader,vertexShader:'varying vec2 q;varying vec3 n,e,P;void main(){q=uv;P=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',...o});
const alloyGlass=m=>{const q=m.steel.clone();q.color.set(0x6a48d8);q.roughness=.12;q.metalness=.2;q.map=q.normalMap=q.roughnessMap=q.metalnessMap=null;q.envMapIntensity=1.6;q.emissive.set(0x2a1070);q.emissiveIntensity=.6;q.userData={};return q};
const Q=()=>new T.Quaternion(),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);

// ------------------------------------------------------------------- QUANTIZE
// Cubex's armour, one corner at a time, closed round the craft. It turns a
// quarter on the beat, always about another axis, and always ends where it
// began: locked to the grid. Every hit slams it shut.
async function cage(m){
 const g=new T.Group(),S=1.17,f=new Forge(1.5),L=[];
 const faces=[new T.Matrix4(),new T.Matrix4().makeBasis(Y,Z,X),new T.Matrix4().makeBasis(Z,X,Y)];
 for(const M of faces){
  f.set(M);
  f.extrude(ccw([[1,1],[.34,1],[.27,.93],[.38,.79],[.59,.79],[.79,.59],[.79,.38],[.93,.27],[1,.34]]),.84,.985,{bevel:.040,backBevel:.02,cap:0x9aa8b8,lip:0xf4faff,side:0x2a323a});
  f.extrude(ccw([[.965,.965],[.55,.965],[.48,.885],[.655,.885],[.885,.655],[.885,.48],[.965,.55]]),.97,1.035,{bevel:.022,cap:0x3c4650,lip:0xc6d6e6,side:0x12161a});
  f.extrude(ccw([[.93,.93],[.74,.93],[.93,.74]]),1.02,1.060,{bevel:.012,cap:0x11161a,lip:0x6d7c8a,side:0x07090b});
  // light: along the inner edge, a lamp at the corner, three cuts in the plate
  const bar=(a,b,w,z,c)=>{const d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d),n=[-d[1]/l*w,d[0]/l*w];f.extrude(ccw([[a[0]+n[0],a[1]+n[1]],[b[0]+n[0],b[1]+n[1]],[b[0]-n[0],b[1]-n[1]],[a[0]-n[0],a[1]-n[1]]]),z-.02,z,{cap:c,side:c})};
  const lime=glow(LIME,2.1),amber=glow(0xffa21c,3);
  bar([.405,.768],[.580,.768],.011,1.0,lime);bar([.580,.768],[.768,.580],.011,1.0,lime);bar([.768,.580],[.768,.405],.011,1.0,lime);
  for(let i=0;i<3;i++)bar([.60+i*.045,.915],[.62+i*.045,.945],.010,1.042,lime);
  f.box(.872,.872,1.062,.062,.062,.030,{cap:amber,side:0x3a2408,lip:amber,bevel:.006});
  for(const [x,y]of[[.44,.90],[.90,.44]])f.rod(V(x,y,.98),V(x,y,1.02),.028,8,{col:0x2a3037});
 }
 // the cube's own edges, bright from the corner out
 f.at();const edge=glow(0xc8ff4a,1.7);for(const d of[X,Y,Z]){const c=V(1.004,1.004,1.004);f.rod(c,c.clone().addScaledVector(d,-.58),.0135,6,{col:edge})}
 const mat=forged(m.steel),corners=flock(f.geometry(),mat,8);g.add(corners);await rest();
 // which way each corner looks: turns only, so none of them is mirrored
 const seats=[];for(const flip of[0,1])for(let k=0;k<4;k++){const M=new T.Matrix4().makeRotationY(k*PI/2);if(flip)M.multiply(new T.Matrix4().makeRotationX(PI)).multiply(new T.Matrix4().makeRotationY(PI/2));seats.push({M,d:V(1,1,1).applyMatrix4(M).normalize()})}
 const E=[];for(const [a,b,c]of[[X,Y,Z],[Y,Z,X],[Z,X,Y]])for(const u of[-1,1])for(const v of[-1,1]){const o=b.clone().multiplyScalar(u).addScaledVector(c,v);E.push([o.clone().addScaledVector(a,-1),o.clone().addScaledVector(a,1)])}
 const edges=neon(E,{width:.045,core:.30,power:1,color:LIME}),shock=neon(E,{width:.05,core:.22,power:1,color:0xd8ff80});g.add(edges,shock);
 // six panes of the grid it answers to
 const U={t:{value:0},k:{value:0},hit:{value:0},left:{value:1}};
 const panes=new T.Mesh(new T.BoxGeometry(2,2,2),sheet(`varying vec2 q;varying vec3 n,e;uniform float t,k,hit,left;
  void main(){vec2 u=q*6.,w=fwidth(u),d=abs(fract(u-.5)-.5);float line=max(1.-smoothstep(.010,.010+w.x*1.4,d.x),1.-smoothstep(.010,.010+w.y*1.4,d.y));float s=fract(t*.55);float scan=exp(-abs(q.y-1.25*s+.12)*26.);
   vec2 c=floor(u);float cell=fract(sin(dot(c+floor(t*3.),vec2(12.99,78.23)))*43758.5);float face=abs(dot(normalize(n),normalize(e)));vec2 r=abs(q-.5)*2.;float open=smoothstep(.30,.95,max(r.x,r.y));
   vec3 col=vec3(.55,1.,.10);float a=line*(.16+.55*scan+.8*hit)*open+scan*.10+step(.955,cell)*.12*open+hit*.10;a*=k*(.35+.65*face);gl_FragColor=vec4(col*a,0.);}`,U));panes.renderOrder=8;g.add(panes);
 // what is left of a ring when the cage shuts on it
 const bit=new Forge(2);bit.box(0,0,0,1,1,1,{bevel:.10,cap:0x55616d,lip:0xc8d8e6,side:0x1a2026});for(let k=0;k<6;k++){bit.set(new T.Matrix4().makeRotationFromEuler(k<4?new T.Euler(0,k*PI/2,0):new T.Euler(k===4?PI/2:-PI/2,0,0)));bit.box(0,0,.50,.46,.46,.03,{cap:glow(LIME,1.8),side:0x203008})}
 const N=30,bits=flock(bit.geometry(),forged(m.dark),N),r=rng(77),toss=Array.from({length:N},(_,i)=>{const a=i/N*TAU+r()*.2;return {a,y:(r()-.5)*.5,v:1.5+2.1*r(),up:.6+1.9*r(),w:[(r()-.5)*16,(r()-.5)*16],s:.045+.085*r()*r()}});g.add(bits);
 const base=Q().setFromEuler(new T.Euler(.02,.30,0)),q=Q(),M=new T.Matrix4(),P=new T.Matrix4(),axes=[Y,X,Y,Z],pos=V(),lean=Q();
 return {group:g,pose(s){
  const {t,age,beat,step,hit,since,left}=s,m=!s.reduced,flash=hit;
  // quarter turns, one a beat
  const turnK=m?spring(clamp(beat/.34)):1,ax=axes[(step%4+4)%4],dir=step%3===1?-1:1;q.setFromAxisAngle(ax,dir*(turnK-1)*PI/2);
  g.quaternion.copy(base).multiply(q);if(m)g.quaternion.premultiply(lean.setFromAxisAngle(X,.05*Math.sin(t*1.1)));
  const shut=1-.20*flash,open=m?.022*Math.sin(t*2.3):0,end=clamp(1-left/.45);
  for(let i=0;i<8;i++){const {M:R,d}=seats[i],a=clamp((age-.035*i)/.34),in_=spring(a),far=(1-in_)*3.6+end*end*1.8;
   P.makeScale(S*shut*(1+open),S*shut*(1+open),S*shut*(1+open));if(far){pos.copy(d).multiplyScalar(far*S);P.setPosition(pos)}
   M.copy(P).multiply(R);if(a<1&&m){const w=(1-a)*4;M.multiply(new T.Matrix4().makeRotationAxis(d,w))}if(a<=0)M.makeScale(1e-4,1e-4,1e-4);corners.lay(i,M)}
  corners.done();mat.userData.lit.value=(.75+.25*Math.exp(-beat*5)+1.5*flash)*(1-.8*end);
  const on=ease(.26,.48,age)*(1-end);edges.scale.setScalar(S*shut*(1+open)*1.004);edges.power(on*(.52+.30*Math.exp(-beat*5)+1.1*flash));
  const u=since/.42;shock.visible=m&&u>=0&&u<1;if(shock.visible){shock.scale.setScalar(S*(.95+.62*out(0,1,u)));shock.power(1.1*(1-u)**2.6)}
  const first=ease(.40,.0,age-.30);panes.scale.setScalar(S*shut*.985);U.t.value=t;U.k.value=on*(1+1.5*first*(age>.28?1:0));U.hit.value=flash;U.left.value=left;
  bits.visible=m&&since<.75;if(bits.visible){for(let i=0;i<N;i++){const b=toss[i],k=since,d=.95+b.v*k*(1-.35*k);bits.put(i,Math.cos(b.a)*d,b.y+Math.sin(b.a)*d*.55+b.up*k*.5-2.6*k*k,Math.sin(b.a)*d*.30+.35,b.w[0]*k,b.w[1]*k,b.a,b.s*ease(.75,.35,k))}bits.done()}
 }};
}

// ---------------------------------------------------------------- BLACK PRISM
// You inside the crystal. Black glass, cut like Vanta Prism; the light it
// takes from a ring runs down every edge before it lets go of it.
const glassV=`varying vec3 n,e,P,b,c;attribute vec3 color,bary;void main(){P=position;c=color;b=bary;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}`;
const glassF=`varying vec3 n,e,P,b,c;uniform float t,charge,flash,k,back,wide;
 float h(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 // a dark room with tall lamps standing round it: they slide over the cut as it turns
 float room(vec3 d){float az=atan(d.x,d.z)*1.432,i=floor(az),u=fract(az)-.5,q=h(vec3(i,3.7,1.3));float bar=smoothstep(.13,.085,abs(u))*(.35+.65*q)+smoothstep(.03,.012,abs(u-.24))*.55;return bar*smoothstep(-.75,-.05,d.y)*smoothstep(1.,.45,d.y)+smoothstep(.80,.93,d.y)*.35;}
 float edge(float w){vec3 q=b/max(fwidth(b),1e-4);float px=min(min(q.x,q.y),q.z);return 1.-smoothstep(0.,w,px);}
 void main(){vec3 N=normalize(n),E=normalize(e);if(!gl_FrontFacing)N=-N;float f=1.-clamp(dot(N,E),0.,1.),F=.05+.95*pow(f,3.5);vec3 R=normalize(reflect(-E,N)+vec3(P.xy*.16,0.)+(c-.5)*.10),r=refract(-E,N,.60);
  vec3 s=vec3(room(R+N*.030),room(R),room(R-N*.030));                 // white light leaves the glass a little split
  // inside: old fractures, and the light it took
  vec3 q=P*1.35+r*.8;float a=vn(q*1.3),i1=smoothstep(.022,.0,abs(fract(dot(q,vec3(.62,.31,.72))*.85+a*.18)-.5)),i2=smoothstep(.016,.0,abs(fract(dot(q,vec3(-.71,.44,.35))*1.0+a*.14)-.5)),fade=vn(q*2.7+5.);float vein=pow(1.-abs(a*2.-1.),18.)*fade;
  float run=exp(-abs(P.y+1.9-4.6*fract(t*.30))*3.4);
  vec3 L=vec3(.006,.003,.014)+vec3(.020,.007,.058)*c.r*smoothstep(-1.8,1.9,P.y)+vec3(.08,.026,.21)*pow(f,2.6);
  L+=vec3(.50,.28,1.)*(i1*.22+i2*.14)*fade*(.45+1.8*charge)+vec3(.55,.20,1.)*vein*(.12+.75*charge);
  L+=s*vec3(.84,.82,1.)*(.17+.95*F)+vec3(.28,.17,.62)*F*.55;
  // every edge is a thin prism of its own
  float w=wide*(1.+1.2*flash),spark=.40+.60*vn(P*3.+t*.7);vec3 g=vec3(edge(w*3.4),edge(w*2.3),edge(w*1.4));vec3 line=mix(vec3(.58,.36,1.),vec3(1.,.97,1.),.35+.5*flash)*edge(w)*(.34*spark+.75*charge+.9*run)+(g-g.zxy)*vec3(.42,.30,.66)*(.24+.5*charge+.6*run);
  L+=max(line,0.);L+=vec3(.55,.38,1.)*flash*(.05+.45*pow(f,1.6));
  float A=clamp(mix(.44+.24*c.g,.74+.18*c.g,back)+F*.5+dot(s,vec3(.33))*.35+edge(w)*.6+flash*.10,0.,.96);gl_FragColor=vec4(L*k*mix(1.,.62,back),A*k);}`;
// Each triangle knows how far it is to its own sides. A side that only cuts a
// flat facet in two is kept out of reach, so it is never drawn: `hidden` lists,
// per triangle, the corner opposite such a side (or -1).
const bary=(g,hidden=[])=>{const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3+i%3]=1;const h=hidden[i/3|0]??-1;if(h>=0)a[i*3+h]+=60}g.setAttribute('bary',new T.BufferAttribute(a,3));return g};
async function crystal(m){
 const g=new T.Group(),stone=new T.Group(),r=rng(23),n=6,top=V(.07,2.02,.03),bot=V(-.05,-1.78,0),hid=[];
 // cut like Vanta Prism itself: a long crown, a longer root, tall flat facets
 const ring=(y,k,zig,w)=>Array.from({length:n},(_,i)=>{const a=(i+(r()-.5)*.26)/n*TAU,q=k*(.94+.13*r());return V(Math.cos(a)*q,y+(i%2?zig:-zig)+(r()-.5)*w,Math.sin(a)*q)});
 const A=ring(.60,1.02,.20,.12),B=ring(-.34,1.25,.12,.10),f=new Forge(1),tint=()=>new T.Color(r(),r(),r());
 for(let i=0;i<n;i++){const j=(i+1)%n,q=tint();f.tri(A[j],A[i],top,tint());hid.push(-1);f.tri(A[i],A[j],B[i],q);hid.push(0);f.tri(B[i],A[j],B[j],q);hid.push(2);f.tri(B[i],B[j],bot,tint());hid.push(-1)}
 const U={t:{value:0},charge:{value:0},flash:{value:0},k:{value:1}},cut=(back,wide,side)=>new T.ShaderMaterial({...over,vertexShader:glassV,fragmentShader:glassF,uniforms:{...U,back:{value:back},wide:{value:wide}},side}),geo=bary(f.geometry(),hid);
 const far=new T.Mesh(geo,cut(1,1.0,T.BackSide)),near=new T.Mesh(geo,cut(0,1.35,T.FrontSide));far.renderOrder=7;near.renderOrder=11;stone.add(far,near);g.add(stone);await rest();
 // its satellites: long black splinters on one tilted orbit
 const sf=new Forge(1),mid=[0,1,2,3,4].map(i=>{const a=i/5*TAU,q=.120+.035*r();return V(Math.cos(a)*q,(r()-.5)*.16,Math.sin(a)*q)}),a0=V(.03,.68,0),b0=V(-.02,-.44,0);
 for(let i=0;i<5;i++){const j=(i+1)%5;sf.tri(mid[j],mid[i],a0,tint());sf.tri(mid[i],mid[j],b0,tint())}
 const orbit=new T.Group(),sats=[],sgeo=bary(sf.geometry()),sfar=cut(1,.8,T.BackSide),snear=cut(0,1.1,T.FrontSide);snear.uniforms.k=sfar.uniforms.k;
 for(let i=0;i<6;i++){const o=new T.Group(),p=new T.Mesh(sgeo,sfar),b=new T.Mesh(sgeo,snear);p.renderOrder=8;b.renderOrder=9;o.add(p,b);orbit.add(o);sats.push(o)}g.add(orbit);
 // light held inside, and the thread of light that keeps the orbit
 const heart=halo(0x6a2cff,3.4,.30,{order:6}),core=halo(0xf2e8ff,1.5,.9,{order:10});g.add(heart,core);
 const track=neon([{points:Array.from({length:97},(_,i)=>V(Math.cos(i/96*TAU)*1.86,0,Math.sin(i/96*TAU)*1.86)),width:1}],{width:.012,core:.40,power:.5,color:0x7a4cff});orbit.add(track);orbit.rotation.set(.30,0,.24);
 return {group:g,pose(s){
  const {t,age,hit,since,left,beat}=s,m=!s.reduced,end=clamp(1-left/.4),grow=spring(clamp(age/.42)),k=ease(0,.16,age)*(1-end),thump=Math.exp(-beat*4.5);
  stone.rotation.y=m?t*.46+(1-clamp(age/.6))**2*5:.3;stone.scale.set(mix(.15,1,grow)*(1+end*.5),mix(.02,1,out(.04,.46,age))*(1+end*.5),mix(.15,1,grow)*(1+end*.5));if(m)stone.scale.multiplyScalar(1+.05*hit);
  U.t.value=t;U.charge.value=.18+.22*thump+.95*hit;U.flash.value=Math.max(hit*.75,age<.5?ease(.5,.10,age)*ease(0,.05,age)*.8:0);U.k.value=k;
  heart.power(k*(.34+.12*thump+.8*hit));core.power(k*hit*hit*.55);
  const spinA=m?t*.95:.4;for(let i=0;i<6;i++){const o=sats[i],a=spinA+i*TAU/6,q=out(.10+i*.05,.60+i*.05,age),R=mix(4.2,1.86,q)*(1-.12*hit)+end*2;o.position.set(Math.cos(a)*R,(m?.08*Math.sin(t*1.7+i*2):0),Math.sin(a)*R);o.rotation.set(m?.22*Math.sin(t*.8+i):0,-a+(m?t*.8:0),i%2?PI+.12:.10);o.scale.setScalar((i%2?.82:1.04)*q*(1-end)*(1+.10*hit))}
  track.power(k*(.20+.55*hit)*ease(.4,.8,age));
 }};
}


// -------------------------------------------------------------------- HEX SAW
// Hexatron's six shields, ground to an edge and shut round you. A second,
// lighter wheel runs the other way behind it.
async function saw(m){
 const g=new T.Group(),front=new T.Group(),behind=new T.Group();front.add(sawBlade(m,{r0:.62,r1:.90,teeth:5,tooth:.17}));await rest();
 const b=sawBlade(m,{r0:.66,r1:.86,teeth:3,tooth:.24});behind.add(b);g.add(behind,front);await rest();
 // the air the teeth have just been through
 const U={t:{value:0},k:{value:0},heat:{value:0},at:{value:0}},disc=new T.Mesh(new T.RingGeometry(.42,1.32,96,1),sheet(`varying vec3 P;uniform float t,k,heat,at;
  void main(){float r=length(P.xy),a=atan(P.y,P.x);float s=0.;for(int i=0;i<3;i++){float f=float(i);s+=pow(.5+.5*cos(a*(6.+f*6.)-t*(31.+f*9.)+f),7.-f)*(.5-.12*f);}
   float rim=exp(-pow((r-1.065)*24.,2.)),sweep=exp(-pow((r-.90)*8.,2.));float d=atan(sin(a-at),cos(a-at));float hot=exp(-d*d*16.)*heat;
   vec3 c=mix(vec3(.10,.78,1.),vec3(.75,.97,1.),rim)*(sweep*.20*(.4+s)+rim*(.34+.62*s));c+=vec3(1.,.55,.18)*hot*(rim*1.1+exp(-pow((r-1.03)*13.,2.))*.5)+vec3(1.)*hot*rim*.5;gl_FragColor=vec4(c*k,sweep*.16*k);}`,U));disc.position.z=.10;disc.renderOrder=13;g.add(disc);
 // six live wires from the wheel in to the craft
 const W=[];for(let i=0;i<6;i++){const a=i*TAU/6;W.push([V(Math.cos(a)*.50,Math.sin(a)*.50,.04),V(Math.cos(a+.16)*.585,Math.sin(a+.16)*.585,.04)])}const wires=neon(W,{width:.022,core:.34,power:1,color:0x52f2ff});front.add(wires);
 return {group:g,face:true,pose(s){
  const {t,age,hit,left,saw=2.15}=s,m=!s.reduced,end=clamp(1-left/.35),k=saw/1.07*(1-end*.7),on=ease(0,.12,age);
  g.scale.setScalar(k);front.rotation.set(m?-.16+.05*Math.sin(t*2.1):0,m?.15*Math.sin(t*1.3):0,0);front.children[0].rotation.z=m?-t*7.4:.3;wires.rotation.z=m?-t*7.4:.3;
  behind.rotation.copy(front.rotation);behind.position.z=-.17;behind.children[0].rotation.z=m?t*4.1:0;behind.scale.setScalar(.90);
  disc.rotation.copy(front.rotation);U.t.value=t;U.k.value=on*(1-end)*(m?1:.4);U.heat.value=s.grind||hit;U.at.value=s.at||0;wires.power(on*(.5+hit*1.4)*(1-end));
 }};
}
// The same wheel, let go: three of them down the flight path, each on its own
// line, dragging the light its teeth have cut. Placed by the flight itself.
async function volley(m){
 const g=new T.Group(),out_=[];
 for(let i=0;i<3;i++){
  const o=new T.Group(),blade=sawBlade(m,{r0:.40,r1:.80,teeth:5,tooth:.24});o.add(blade);const U={t:{value:0},k:{value:0},heat:{value:0}};
  const haze=new T.Mesh(new T.RingGeometry(.20,1.55,72,1),sheet(`varying vec3 P;uniform float t,k,heat;void main(){float r=length(P.xy),a=atan(P.y,P.x),s=0.;for(int i=0;i<3;i++){float f=float(i);s+=pow(.5+.5*cos(a*(3.+f*3.)-t*(26.+f*7.)+f),9.-f*2.);}
   float rim=exp(-pow((r-1.05)*15.,2.)),in_=smoothstep(.20,.95,r)*(1.-smoothstep(1.0,1.55,r));vec3 c=mix(vec3(.05,.70,1.),vec3(.80,.98,1.),rim)*(in_*.10*(.4+s)+rim*(.42+.75*s))+vec3(1.,.50,.16)*heat*rim*1.4;gl_FragColor=vec4(c*k,in_*.10*k);}`,U));haze.position.z=.05;haze.renderOrder=13;o.add(haze);
  // the slot it leaves in the air
  const slit=new T.Mesh(new T.PlaneGeometry(1,1),sheet(`varying vec2 q;uniform float t,k;void main(){float x=abs(q.x-.5)*2.,y=q.y;float l=exp(-x*x*90.)+exp(-x*x*9.)*.28;float f=pow(y,1.6)*(.75+.25*sin(y*60.-t*40.));gl_FragColor=vec4(mix(vec3(.05,.62,1.),vec3(.9,1.,1.),exp(-x*x*160.))*l*f*k,0.);}`,U));slit.renderOrder=9;g.add(slit);
  const h=halo(0x35d8ff,3.0,.35,{order:12});o.add(h);g.add(o);out_.push({o,blade,U,slit,h});await rest();
 }
 return {group:g,pose(s){out_.forEach(({o,blade,U,slit,h},i)=>{const b=s.blades?.[i];o.visible=slit.visible=!!b;if(!b)return;
   o.position.set(b.x,b.y,b.z);o.scale.setScalar(b.r);o.rotation.set(b.tip,b.yaw||0,b.lean||0);blade.rotation.z=b.spin;U.t.value=s.t;U.k.value=b.k;U.heat.value=b.heat||0;h.power(b.k*(.30+.8*(b.heat||0)));
   const L=Math.max(.01,b.from-b.z);slit.position.set(b.x,b.y,b.z+L/2);slit.rotation.set(PI/2,0,0);slit.scale.set(1.1,L,1);slit.visible=L>.2})}};
}
// -------------------------------------------------------------- BASALT SPIKES
// Triarch's razors, each on a claw of its own black stone, still molten where
// it was broken off. They turn like drills and are thrown at whatever comes.
async function spikes(m){
 const g=new T.Group(),arms=[],r=rng(9),hot=glow(0xff5a18,2.6),dim=glow(0xff3a10,1.1);
 for(let i=0;i<3;i++){
  const o=new T.Group(),f=new Forge(1.5),drill=new T.Group(),z=await parts.razor.build(m);z.children[0].position.set(0,0,0);z.children[0].rotation.set(0,0,-PI/2);z.children[1]&&(z.children[1].visible=false);z.scale.setScalar(.62);drill.add(z);drill.position.x=.16;
  // the claw: two broken prongs and the block between them
  const rock=(p,z0,z1,k)=>f.extrude(ccw(p),z0,z1,{bevel:.035,backBevel:.03,cap:hex(0x3a2f34).multiplyScalar(k),lip:0x8a6a62,side:0x140d10});
  rock([[-.34,-.17],[-.06,-.24],[.05,-.12],[.05,.12],[-.06,.24],[-.34,.17],[-.42,0]],-.13,.13,1);
  for(const s of[-1,1]){rock([[-.20,s*.18],[.02,s*.20],[.34,s*.135],[.46,s*.10],[.20,s*.27],[-.10,s*.34]],-.075,.085,1.25);f.extrude(ccw([[.02,s*.205],[.30,s*.150],[.28,s*.172],[.03,s*.236]]),.06,.095,{cap:hot,side:hot})}
  for(const [x,y,w,h]of[[-.26,.02,.13,.020],[-.16,-.07,.10,.016],[-.13,.09,.14,.018]]){f.at(x,y,0,0,0,r()*1.2-.6);f.box(0,0,.125,w,h,.02,{cap:hot,side:dim})}f.at();
  const mat=forged(m.dark);o.add(f.mesh(mat),drill);const h=halo(0xff5a20,.95,.7,{order:12});h.position.set(.08,0,.12);o.add(h);const tip=halo(0xffe0b0,.8,.9,{order:13});tip.position.set(.98,0,.05);o.add(tip);g.add(o);arms.push({o,drill,h,tip,mat});await rest();
 }
 // what holds them together: a triangle of fire, drawn live
 const U={t:{value:0},k:{value:0},hit:{value:0}},tri=new T.Mesh(new T.PlaneGeometry(4,4),sheet(`varying vec2 q;uniform float t,k,hit;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec2 p=(q-.5)*4.;float d=-9.;for(int i=0;i<3;i++){float a=-1.5708+float(i)*2.0944;d=max(d,dot(p,vec2(cos(a),sin(a))));}d-=.60;float w=(n(p*4.+vec2(0.,-t*3.))-.5)*.10+(n(p*11.-t*4.)-.5)*.05;float l=abs(d+w);
   vec3 c=vec3(1.,.34,.07)*exp(-l*13.)*.75+vec3(1.,.82,.52)*exp(-l*62.)*1.1;c+=vec3(1.,.22,.04)*smoothstep(.0,-.7,d)*(.05+.16*hit)*(.5+n(p*3.-t));gl_FragColor=vec4(c*k,0.);}`,U));tri.renderOrder=10;g.add(tri);
 return {group:g,face:true,pose(s){
  const {t,age,hit,left,lunge=0}=s,m=!s.reduced,end=clamp(1-left/.4),turn=s.turn??(m?.06*Math.sin(t*1.3)+(1-out(0,.5,age))*2.6:0);
  tri.rotation.set(0,0,turn);U.t.value=t;U.k.value=ease(.10,.4,age)*(1-end)*(1.05+.35*lunge+hit*.8);U.hit.value=hit;
  arms.forEach(({o,drill,h,tip,mat},i)=>{const a=PI/2+i*TAU/3+turn,q=spring(clamp((age-.05*i)/.40)),d=mix(4.6,1.30,q)+lunge*2.05+end*2.4;
   o.position.set(Math.cos(a)*d,Math.sin(a)*d,.05);o.rotation.set(0,m?.16*Math.sin(t*1.7+i*2):0,a,'ZYX');o.scale.setScalar(1.06*(1-end));drill.rotation.x=m?t*(5+14*lunge)+i:i;
   h.power((.45+lunge*.9+hit*.6)*(1-end)*q);tip.power((.10+lunge*1.2)*(1-end));mat.userData.lit.value=(.75+.25*Math.sin(t*5+i)+lunge+hit)*(1-end)});
 }};
}
// --------------------------------------------------------------- PHANTOM STEP
// The ring stands up behind the craft, as it stood behind Kagero, and his four swords that are not here
// yet fan out of it. Every dodge leaves the moments you skipped hanging in the air, each held for a frame,
// and the swords on that side burn.
async function phantom(m){
 const [{ghost},{hatGeometry},{ink,band,lamp,spectre},K]=await Promise.all([import('../hyperdrive/saucer.mjs'),import('./drape.mjs'),import('./relic.mjs'),import('./katana.mjs')]);await rest();
 const g=new T.Group(),face=new T.Group(),ring=new T.Group(),CY=0x58ecff,MG=0xff2cc8,A=hex(CY).convertLinearToSRGB(),B=hex(MG).convertLinearToSRGB(),LA=hex(CY),LB=hex(MG);
 const rim=new T.Mesh(once('ring-rim',()=>[hatGeometry().rim])[0],m.steel);rim.rotation.x=PI/2;await rest();
 const edge=lamp(CY,1.5),hoops=[1.004,.778].map((R,i)=>new T.Mesh(new T.TorusGeometry(R,i?.008:.012,6,96),edge));hoops.forEach(o=>o.position.z=.03);
 const runes=new T.Mesh(band(.806,.962,128),ink(CY,{n:44,seed:61,power:1,run:3}));runes.position.z=.032;const back=halo(CY,3.0,.16,{order:3});back.position.z=-.1;
 ring.add(rim,...hoops,runes,back);face.add(ring);
 const swords=[-62,-24,24,62].map((d,i)=>{const o=new T.Group(),q=new T.Group(),u=spectre(CY),run=new T.Mesh(K.grooveGeometry(),ink(CY,{n:30,seed:5,power:1,run:3})),lit=lamp(CY,1.2),st=new T.Mesh(K.steelGeometry(),u),hi=new T.Mesh(K.gripGeometry(),u),la=new T.Mesh(K.glowGeometry(),lit);
  for(const x of[st,hi])x.renderOrder=8;run.renderOrder=9;q.add(st,hi,run,la);q.scale.setScalar(1.15);q.rotation.y=d<0?PI-.35:.35;o.add(q);o.rotation.z=-d*PI/180;face.add(o);return {o,q,u:u.uniforms,run:run.material.uniforms,lit,d:d*PI/180,hot:0}});
 g.add(face);await rest();
 const past=[0,1,2,3,4].map(()=>{const o=ghost();g.add(o);return o}),TINT=[0xe8fdff,0x46f0ff,0xff4fd0,0x46f0ff,0xff4fd0],HOLD=[1,.95,.82,.62,.40,.20,.08];
 return {group:g,face:true,home:true,pose(s){
  const {t,age,left,dodge}=s,m=!s.reduced,end=clamp(1-left/.4),size=spring(clamp(age/.38))*(1-end),q=dodge?dodge.since:9,f=Math.floor(q*24),open=q<.45?(1-q/.45)**2:0;
  face.position.z=-.75;face.rotation.set(m?-.06+.03*Math.sin(t*.9):0,m?.08*Math.sin(t*.7):0,0);ring.scale.setScalar(Math.max(.001,1.50*size*(1+.05*open)));ring.rotation.z=m?t*.22:0;
  const on=ease(.02,.30,age)*(1-end);edge.userData.power(on*(.8+.8*open));runes.material.uniforms.t.value=m?t:0;runes.material.uniforms.k.value=on*(.62+.9*open);runes.material.uniforms.hot.value=open*.6;back.power(on*(.7+open));
  // they come out of the ring one after another; the ones on the side you left by fall
  swords.forEach((w,i)=>{const come=back1(clamp((age-.16-.06*Math.abs(i-1.5))/.34))*(1-end),side=dodge?Math.max(0,(Math.sign(w.d)*dodge.dx)):0,hot=side*open;w.o.visible=come>.01;if(!w.o.visible)return;
   w.o.rotation.z=-(w.d+(m?.05*Math.sin(t*1.3+i*1.9):0)+Math.sign(w.d)*hot*.85);w.q.position.set(0,1.22+.12*open*side,0);w.q.scale.setScalar(1.15*come);w.u.t.value=t;w.u.k.value=on*(.72+.28*hot);w.u.hot.value=hot;w.run.t.value=t;w.run.k.value=on*(.9+hot*.6);w.run.tint.value.copy(A).lerp(B,hot);w.lit.color.copy(LA).lerp(LB,hot).multiplyScalar(on*(1+hot))});
  past.forEach((o,i)=>{
   if(s.flat)o.show(0);
   else if(q<.34&&dodge){const u=[0,.30,.62,-.34,1.32][i],D=dodge.counter?.95:1.36,x=dodge.dx*D*u,y=dodge.dy*D*u,k=HOLD[Math.min(6,Math.max(0,f-(i===0?0:i===4?0:1)))]*(i===0?1:.72);
    o.position.set(x,y+.02,.02*i);o.rotation.set(s.pitch||0,0,-dodge.dx*(.16+.34*u));o.scale.setScalar(.522*(i===4?1.10:1));o.show(f>6?0:k,TINT[i])}
   else if(m&&i>0&&i<4&&age>.3){const w=i===1?-1:i===2?1:0,a=.24+.10*Math.sin(t*2.6+i),fl=Math.sin(t*31+i*5)>-.55?1:.25;o.position.set(w*a+(i===3?0:0),i===3?.14:.03,-.06*i);o.rotation.set(s.pitch||0,0,w*.07);o.scale.setScalar(.522);o.show(.26*fl*(1-end),TINT[i])}
   else o.show(0);
  });
 }};
}
const back1=u=>{u-=1;return 1+u*u*(2.4*u+1.4)};
// ------------------------------------------------------------------- THE FOLD
// Two doors in space. The near one stands behind the craft and takes in whatever comes; the far one hangs
// at the shoulder of the thing you are fighting, and lets it out again. Blocks of the relic keep them open.
const SWIRL=`varying vec3 P;uniform float t,k,hit,way;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
 void main(){float r=length(P.xy),a=atan(P.y,P.x);if(r>1.55)discard;
  // everything in it is on its way round and down (or, on the far side, round and out)
  float w=a*way+2.6*log(max(r,.02))+t*1.5;vec2 c1=vec2(cos(w),sin(w)),c2=vec2(cos(w*2.+1.),sin(w*2.+1.));float dep=log(max(r,.02))*2.2+t*.9;
  float s=n(c1*2.6+vec2(dep,1.7))*.55+n(c2*4.4+vec2(dep*1.7,8.3))*.30+n(c1*11.+vec2(dep*3.1,2.))*.15;
  float arms=pow(.5+.5*sin(w*3.+s*3.2),2.6);float in1=smoothstep(1.02,.985,r),deepIn=smoothstep(.0,.95,r);
  vec3 c=mix(vec3(.004,.012,.045),vec3(.10,.30,.72),s*deepIn)*(.35+1.25*arms*deepIn)*in1;c+=vec3(.42,.72,1.)*pow(arms*s,1.5)*deepIn*deepIn*1.15*in1;c*=smoothstep(.02,.42,r);
  // the edge: white, frayed, with light spilling off it
  float fray=(n(vec2(a*5.+t*.7,t*1.6))-.5)*.05+(n(vec2(a*16.-t*1.3,t*3.))-.5)*.022*(1.+2.*hit);float e=exp(-pow((r-1.+fray)*(34.-14.*hit),2.)),o=exp(-abs(r-1.+fray*1.6)*(8.5-2.5*hit));
  c+=vec3(.86,.94,1.)*e*(.95+.7*hit)+vec3(.24,.56,1.)*o*(.50+.55*hit)*(.7+.6*n(vec2(a*7.+t,r*5.-t*2.)));
  gl_FragColor=vec4(c*k,clamp(in1*.96+e,0.,1.)*k);}`;
const DARTS=(count,seed,out)=>{const r=rng(seed),p=[],d=[],q=[],ix=[];for(let i=0;i<count;i++){const a=r()*TAU,v=.5+r(),l=r(),s=r();for(const [u,w]of[[0,-1],[0,1],[1,-1],[1,1]]){p.push(Math.cos(a),Math.sin(a),0);d.push(v,l,s);q.push(u,w)}const o=i*4;ix.push(o,o+2,o+3,o,o+3,o+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('d',new T.Float32BufferAttribute(d,3));g.setAttribute('c',new T.Float32BufferAttribute(q,2));g.setIndex(ix);
 const u={t:{value:9},k:{value:1},a:{value:new T.Color(1,.78,.42)},b:{value:new T.Color(.55,.80,1)},reach:{value:1}},m=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:u,
  vertexShader:`attribute vec3 d;attribute vec2 c;uniform float t,reach;varying float e;varying vec2 q;varying float s;void main(){float life=.34+.30*d.y,u=t/life;float x1=1.-pow(max(0.,1.-min(1.,u)),2.2),x0=1.-pow(max(0.,1.-min(1.,max(0.,u-.22))),2.2);float R=${out?'(.12+2.1*d.x*mix(x0,x1,c.x))':'mix(2.5,.15,mix(x0,x1,c.x))*(.6+.5*d.x)'}*reach;vec2 dir=position.xy,sd=vec2(-dir.y,dir.x);vec3 p=vec3(dir*R+sd*c.y*.017*(1.4-d.z)*reach,${out?'(.2+1.6*d.z)*x1*reach':'0.'});e=step(u,1.)*step(0.,t)*(1.-u*u);q=c;s=d.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:'uniform vec3 a,b;uniform float k;varying float e,s;varying vec2 q;void main(){float w=(1.-abs(q.y))*pow(q.x,1.5);vec3 c=mix(a,b,step(.62,s));gl_FragColor=vec4((c*w*1.5+vec3(1.)*pow(w,3.))*e*k,1.);}'}),o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=15;o.u=u;return o};
async function fold(m){
 const {ink,script}=await import('./relic.mjs');script(18,77);await rest();
 const g=new T.Group(),plane=new T.PlaneGeometry(3.1,3.1),B=hex(0x8fc8ff);
 // the blocks: cut stone with one letter lit in each
 const stone=once('fold-stone',()=>{const f=new Forge(1.6);f.extrude([[-.150,-.085],[.150,-.085],[.128,.085],[-.128,.085]],-.05,.045,{bevel:.018,backBevel:.012,cap:0x39435e,lip:0x9fb6e0,side:0x10131f});f.extrude([[-.105,-.055],[.105,-.055],[.092,.055],[-.092,.055]],.044,.050,{cap:0x05070d,side:0x05070d});return [f.geometry()]})[0];
 const make=(way,n)=>{const o=new T.Group(),U={t:{value:0},k:{value:0},hit:{value:0},way:{value:way}},disc=new T.Mesh(plane,sheet(SWIRL,U));disc.renderOrder=6;o.add(disc);const wheel=new T.Group(),bits=[];
  for(let i=0;i<n;i++){const a=i/n*TAU,p=new T.Group(),b=new T.Mesh(stone,m.steel),l=new T.Mesh(once('fold-letter'+i%9,()=>{const q=new T.PlaneGeometry(.15,.094),u=q.attributes.uv;for(let j=0;j<4;j++)u.setX(j,(i%9*2+u.getX(j))/18);return [q]})[0],ink(0x9fd4ff,{n:18,seed:77,power:1.5}));l.position.z=.053;p.add(b,l);p.rotation.z=a;wheel.add(p);bits.push({p,l,a})}
  const glow=halo(0x5aa0ff,4.2,.22,{order:3});glow.position.z=-.3;o.add(wheel,glow);g.add(o);
  return {o,U,wheel,bits,glow,set(s,k,hit,spin){const {t}=s,mv=!s.reduced;U.t.value=mv?t:0;U.k.value=k;U.hit.value=hit;glow.power(k*(.8+hit));wheel.rotation.z=mv?t*spin:0;wheel.visible=k>.02;
   bits.forEach(({p,l,a},i)=>{const r=1.20+.10*Math.sin((mv?t*1.4:0)+i*2.4)+.16*hit+(1-k)*1.4,q=a;p.position.set(Math.sin(q)*r,Math.cos(q)*r,.05*Math.sin((mv?t*1.9:0)+i*1.7));p.rotation.set(.12*Math.sin((mv?t*1.1:0)+i),.16*Math.cos((mv?t*.9:0)+i*2.),-q);p.scale.setScalar(Math.max(.001,k));l.material.uniforms.k.value=k*(1.0+1.3*hit);l.material.uniforms.t.value=0})}}};
 const near=make(1,13);await rest();const far=make(-1,11);await rest();
 const goIn=DARTS(46,5,false),goOut=DARTS(90,9,true);goIn.u.a.value.setRGB(.55,.80,1);near.o.add(goIn);far.o.add(goOut);const flare=halo(0xfff0d0,2.6,1,{order:16});far.o.add(flare);
 return {group:g,face:true,home:true,pose(s){
  const {t,age,pulse=0,shrink=0,hit=0,out:since=9,gush=0}=s,m1=!s.reduced,k=spring(clamp(age/.5))*(1-shrink),k2=spring(clamp((age-.18)/.5))*(1-shrink);
  // (one is hung low and turned a little, so it is a door and not a disc)
  near.o.position.set(0,.10,-1.15);near.o.rotation.set(-.30+(m1?.05*Math.sin(t*.8):0),.34+(m1?.06*Math.sin(t*.6):0),0);near.o.scale.setScalar(Math.max(.001,1.42*k));near.set(s,clamp(k),Math.max(hit,pulse*.7),.22);goIn.u.t.value=hit>.02||s.since<.6?s.since:9;goIn.u.k.value=k;
  const d=s.door||[1.6,3.6],D=s.depth||[0,0,1];                       // where the far one is, at its own distance
  const z=s.boss?4.9:1.7,w=(s.wide||.8)*z;s.place(far.o.position,d[0],d[1],z);far.o.rotation.set(.10,d[0]<0?.42:-.42,0);far.o.scale.setScalar(Math.max(.001,w*k2));
  const o=since<.7?Math.exp(-since*6)*Math.min(1.4,gush):0;far.set(s,clamp(k2),o,-.30);goOut.u.t.value=since<.8?since:9;goOut.u.k.value=k2*Math.min(1.6,.5+gush);goOut.u.reach.value=.8+.35*gush;flare.power(o*.9*k2);
 }};
}
// ------------------------------------------------------------------ ALIGNMENT
// Three rings of the Sovereign's crown, black and gold, hung between the craft and its target. Out of line
// they tumble; every hit draws one of them in. In line, black sunlight goes through all three.
const crownRing=()=>once('crown-ring',()=>{
 const f=new Forge(1.3),G=hex(0xf4c878),g2=hex(0xb07a34),K=hex(0x0d0a0e),K2=hex(0x1c1614),n=128,arcP=(r,a)=>[Math.cos(a)*r,Math.sin(a)*r];
 for(const s of[1,-1]){f.at(0,0,0,0,s>0?0:PI,0);
  f.frame(ngon(n,1.0),ngon(n,.80),-.001,.050,{bevel:.010,cap:K,lip:K2,side:K,wall:K});
  for(const [a,b,z]of[[1.040,.985,.066],[.816,.770,.066],[.968,.958,.056],[.842,.834,.056]])f.frame(ngon(n,a),ngon(n,b),0,z,{bevel:.007,cap:G,lip:0xfff0c8,side:g2,wall:g2});
  // what is laid into the black: strands that cross, and four suns
  const strand=(r0,r1,a0,a1,w)=>{const k=26,A=[],B=[];for(let i=0;i<=k;i++){const u=i/k,r=mix(r0,r1,.5-.5*Math.cos(u*PI)),a=mix(a0,a1,u),t=w*(.35+.65*Math.sin(u*PI));A.push(arcP(r+t,a));B.push(arcP(r-t,a))}f.extrude(ccw([...A,...B.reverse()]),.046,.060,{bevel:.0022,cap:G,lip:0xfff0c8,side:g2})};
  for(let q=0;q<4;q++){const c=q*PI/2,h=PI/4;for(const [r0,r1]of[[.945,.858],[.858,.945]]){strand(r0,r1,c+.14,c+h,.0085);strand(r1,r0,c+h,c+2*h-.14,.0085)}strand(.930,.900,c+.13,c+h*.72,.0052);strand(.900,.930,c+h*1.28,c+2*h-.13,.0052);strand(.872,.902,c+.13,c+h*.72,.0052);strand(.902,.872,c+h*1.28,c+2*h-.13,.0052);
   const [x,y]=arcP(.901,c),[u,v]=arcP(.901,c+h);f.at(0,0,0,0,s>0?0:PI,0);const m0=f.m.clone(),put=(X,Y,a)=>{f.m.copy(m0).multiply(new T.Matrix4().makeRotationZ(a).setPosition(X,Y,0))};
   put(x,y,c);f.frame(ngon(28,.098),ngon(28,.080),.0,.076,{bevel:.007,cap:G,lip:0xfff0c8,side:g2,wall:g2});f.extrude(ngon(28,.080),.0,.060,{cap:K});f.frame(ngon(24,.050),ngon(24,.041),.0,.070,{bevel:.003,cap:G,side:g2,wall:g2});f.extrude([[.030,0],[0,.056],[-.030,0],[0,-.056]],.058,.076,{bevel:.010,cap:G,lip:0xfff0c8,side:g2});
   put(u,v,c+h);f.extrude([[.052,0],[0,.030],[-.052,0],[0,-.030]],.046,.070,{bevel:.012,cap:G,lip:0xfff0c8,side:g2});f.m.copy(m0)}
 }
 f.at();return [f.geometry()];
})[0];
async function align(m){
 const {lamp}=await import('./relic.mjs'),g=new T.Group(),geo=crownRing();await rest();
 const rings=[0,1,2].map(i=>{const o=new T.Group(),b=new T.Mesh(geo,m.steel),lit=lamp(0xffb040,1.8),r=new T.Mesh(new T.TorusGeometry(.772,.0085,6,96),lit),r2=new T.Mesh(new T.TorusGeometry(1.040,.0055,6,96),lit),U={k:{value:0},hit:{value:0}},veil=new T.Mesh(new T.PlaneGeometry(2.6,2.6),sheet('varying vec3 P;uniform float k,hit;void main(){float r=length(P.xy);float e=exp(-abs(r-.775)*22.)*.55+exp(-abs(r-.775)*6.)*.20,o=exp(-max(0.,r-1.03)*9.)*step(1.02,r)*.42;float in1=smoothstep(.78,.2,r)*.10*hit;vec3 c=vec3(1.,.62,.22)*(e+o)*(1.+1.4*hit)+vec3(1.,.8,.5)*in1;gl_FragColor=vec4(c*k,0.);}',U));
  veil.renderOrder=7;const turn=new T.Group();turn.add(b,r,r2,veil);o.add(turn);g.add(o);return {o,turn,lit,U,cur:0,v:0,hot:0,seed:i*2.4}});await rest();
 // the beam: black in the middle, and the sun all down both its edges
 const B={k:{value:0},t:{value:0},len:{value:1}},beamG=new T.BufferGeometry();beamG.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(12),3));beamG.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));beamG.setIndex([0,1,3,0,3,2]);
 const beam=new T.Mesh(beamG,sheet(`varying vec2 q;uniform float t,k,len;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
  void main(){float x=abs(q.x-.5)*2.,y=q.y*len;float wob=(n(vec2(y*3.-t*26.,q.x>.5?3.:9.))-.5)*.045;float d=(x-.36-wob)/.64;float core=1.-smoothstep(-.10,.0,d);
   float edge=exp(-pow(d*13.,2.))*2.1,glow=exp(-max(0.,d)*5.2)*.95*step(0.,d+.02),run=.75+.5*n(vec2(y*5.-t*40.,x*3.));vec3 c=vec3(1.,.95,.78)*edge+vec3(1.,.56,.14)*glow*run;c*=smoothstep(1.,.80,x);
   float fil=pow(n(vec2(y*2.2-t*30.,q.x*9.)),5.)*core;c+=vec3(.55,.20,.85)*fil*.55;gl_FragColor=vec4(c*k,clamp(core*.97+edge*.4,0.,1.)*k);}`,B));beam.frustumCulled=false;beam.renderOrder=9;g.add(beam);
 const burstOut=DARTS(80,21,true),flare=halo(0xffd890,3.2,1,{order:16}),flare2=halo(0xff8a20,6,.6,{order:15}),dome=halo(0xffc060,1.5,.7,{order:14});burstOut.u.a.value.setRGB(1,.62,.20);burstOut.u.b.value.setRGB(1,.92,.72);g.add(burstOut,flare,flare2,dome);
 // the lines on the floor of its cathedral come with it
 const F={t:{value:0},k:{value:0},hit:{value:0}},floor=new T.Mesh(new T.PlaneGeometry(9,9),sheet(`varying vec3 P;uniform float t,k,hit;float L(float d,float w){return exp(-pow(d/w,2.));}void main(){vec2 p=P.xy;float r=length(p),e=.012+.006*r;float c=L(r-1.7,e)+L(r-2.5,e)*.7+L(r-3.7,e)*.5;for(int i=0;i<3;i++){float a=float(i)*2.0944+t*.12;c+=L(length(p-vec2(cos(a),sin(a))*1.25)-1.25,e)*.55;}float run=.55+.45*pow(.5+.5*sin(atan(p.y,p.x)*3.-t*1.6),3.);gl_FragColor=vec4(vec3(1.,.66,.24)*c*run*(.42+.8*hit)*smoothstep(4.3,2.,r)*k,0.);}`,F));floor.rotation.x=-1.32;floor.position.y=-.62;floor.renderOrder=3;g.add(floor);await rest();
 const A=V(),C=V(),D=V(),S=V(),q0=new T.Quaternion(),q1=new T.Quaternion(),Z=V(0,0,1),e=new T.Euler();let last=0;
 const AT=[.175,.50,.79],DEEP=[1.12,1.75,2.7],BIG=[1.40,1.46,1.52];
 return {group:g,face:true,home:true,pose(s){
  const {t,age,left,held=[0,0,0],set=[9,9,9],aim=[0,5],kick=0}=s,m1=!s.reduced,end=ease(.35,0,left),k=ease(0,.45,age)*(1-end),dt=clamp(t-last,0,.05);last=t;
  const b=s.beam&&s.beam.since<.60?s.beam:null,a=b?b.since:9,fire=b?ease(0,.05,a)*(1-ease(.34,.60,a)):0;
  s.place(D,aim[0],aim[1],s.boss?3.6:4.6);A.set(0,.34,.10);C.copy(D).sub(A).normalize();
  rings.forEach((r,i)=>{
   const goal=b&&b.k>=(i+1)/3-.02?1:held[i]>=1?1:held[i]*.55;r.v+=((goal-r.cur)*(goal>r.cur?210:60)-r.v*(goal>r.cur?17:12))*dt;r.cur+=r.v*dt;if(!(dt>0))r.cur=goal;const c=clamp(r.cur,0,1.15),off=1-Math.min(1,c),w=(m1?t:0)*(.9+.17*i)+r.seed;
   const come=spring(clamp((age-.09*i)/.45)),lit1=set[i]<.6?Math.exp(-set[i]*5):0,hot=Math.max(lit1,b?Math.exp(-Math.abs(a-.03*i)*9)*b.k:0);
   s.place(r.o.position,aim[0]*AT[i]+off*Math.sin(w*.9)*(.95-.2*i),.34+(aim[1]-.34)*AT[i]+off*Math.cos(w*.7)*.30,DEEP[i]);
   // in line: its axis is the beam, laid back a little so you see the ring and not its edge
   q1.setFromUnitVectors(Z,S.set(-C.x*.7,-.80,.60).normalize());e.set(w*.8,w*1.1+r.seed,w*.5);q0.setFromEuler(e);q1.slerp(q0,off*off*(3-2*off)*.92);r.o.quaternion.copy(q1);r.turn.rotation.z=(m1?t*.25*(i%2?-1:1):0)*(.3+.7*off);
   r.o.scale.setScalar(Math.max(.001,BIG[i]*come*(1-end)*(1+.10*hot)));r.o.visible=k>.01;r.lit.userData.power(k*(.30+1.0*Math.min(1,c)*Math.min(1,c)+1.6*hot+.25*kick));r.U.k.value=k*(.25+.75*Math.min(1,c));r.U.hit.value=hot});
  // black sunlight
  beam.visible=fire>.01;if(beam.visible){const u=1-Math.pow(1-clamp(a/.075),3);C.copy(D).sub(A).multiplyScalar(u).add(A);S.set(-(C.y-A.y),C.x-A.x,0).normalize();const wide=.62*b.k*(1-.5*ease(.34,.60,a))*(1+.06*Math.sin(t*70)),w1=wide*(s.boss?2.2:2.5),p=beamG.attributes.position;p.setXYZ(0,A.x-S.x*wide,A.y-S.y*wide,A.z);p.setXYZ(1,A.x+S.x*wide,A.y+S.y*wide,A.z);p.setXYZ(2,C.x-S.x*w1,C.y-S.y*w1,C.z);p.setXYZ(3,C.x+S.x*w1,C.y+S.y*w1,C.z);p.needsUpdate=true;B.k.value=fire;B.t.value=t;B.len.value=A.distanceTo(D)*.22}
  const hitAt=b?a-.07:9;burstOut.position.copy(D);burstOut.scale.setScalar(s.boss?3.0:3.4);burstOut.u.t.value=b&&hitAt>0?hitAt:9;burstOut.u.k.value=b?b.k*1.3:0;for(const [h,p]of[[flare,1.1],[flare2,.8]]){h.position.copy(D);h.power(b&&hitAt>0?Math.exp(-hitAt*6)*b.k*p:0)}
  dome.position.copy(A);dome.power(k*(.25+.5*(held[0]+held[1]+held[2])/3)+fire*1.2);
  F.t.value=m1?t:0;F.k.value=k;F.hit.value=Math.max(fire,kick*.4);
 }};
}
// The ships that answer the call. Nose along x, wings along y, top toward you.
const LIVERY=[[0x59e02a,0x9dff6a,0xc8ffa0],[0xf03040,0xff5a66,0xffc09a],[0x2f8cff,0x6ccbff,0xc0ecff]];
function fighter(cls,sq,m,hull){
 const g=new T.Group(),f=new Forge(2.2),[paint,edge,flame]=LIVERY[sq%3],P=hex(paint),pale=0xb9c4cf,dark=0x222a32,lit=glow(edge,2.2),hot=glow(flame,3.2),both=(p,z0,z1,o)=>{f.extrude(ccw(p),z0,z1,{bevel:.018,backBevel:.012,...o});f.extrude(ccw(p.map(([x,y])=>[x,-y])),z0,z1,{bevel:.018,backBevel:.012,...o})};
 const jets=[],guns=[];
 const body=(pts,zs,cap)=>{const R=pts.map(([x,w],i)=>{const h=zs[i];return [V(x,-w,-h*.2),V(x,-w*.55,-h*.75),V(x,w*.55,-h*.75),V(x,w,-h*.2),V(x,w*.62,h*.72),V(x,0,h),V(x,-w*.62,h*.72)]});f.loft(R,{col:(l,i)=>hex(cap).multiplyScalar(.70+.45*((l*3+i*2)%5)/4)})};
 const canopy=(x,z,l,w)=>{const o=new Forge(2);o.loft([[x-l,.25],[x-l*.4,.9],[x+l*.25,.8],[x+l,.05]].map(([X,k])=>[V(X,-w*k,z),V(X,w*k,z),V(X,w*k*.55,z+.075*k),V(X,-w*k*.55,z+.075*k)]),{col:0x8f6cff});const c=o.mesh(hull.glass);g.add(c)};
 const pipe=(x,y,r)=>{f.rod(V(x-.10,y,0),V(x+.16,y,0),r,10,{r2:r*.8,col:dark});f.rod(V(x-.115,y,0),V(x-.10,y,0),r*.72,10,{col:hot});jets.push([x-.12,y])};
 if(cls==='raptor'){
  body([[-.62,.10],[-.30,.15],[.10,.13],[.62,.075],[1.28,.012]],[.09,.13,.13,.07,.012],pale);
  both([[-.34,.10],[.20,.70],[.24,.80],[.08,.80],[-.52,.16]],-.018,.022,{cap:P,lip:edge,side:0x141a20});both([[-.30,.17],[.08,.60],[.0,.62],[-.40,.20]],.018,.040,{cap:dark,lip:0x7f8c98,side:0x0c1014});
  both([[.44,.05],[.70,.055],[.52,.25],[.42,.25]],-.012,.016,{cap:pale,lip:0xffffff,side:0x1a2026});both([[.02,.76],[.42,.79],[.42,.82],[.02,.82]],-.025,.025,{cap:0x4a5560,lip:0xaab6c2,side:0x12161a});
  both([[-.10,.36],[.13,.62],[.11,.645],[-.13,.375]],.036,.052,{cap:lit,side:lit,bevel:0,backBevel:0});pipe(-.64,0,.085);guns.push([.44,.805],[.44,-.805]);canopy(.42,.085,.24,.075)
 }else if(cls==='hammer'){
  body([[-.74,.18],[-.35,.27],[.20,.26],[.60,.15],[.86,.05]],[.13,.20,.19,.11,.04],pale);
  both([[-.42,.22],[.26,.20],[.18,.84],[-.32,.84]],-.035,.035,{cap:P,lip:edge,side:0x141a20});both([[-.30,.32],[.12,.30],[.08,.72],[-.24,.72]],.030,.060,{cap:dark,lip:0x7f8c98,side:0x0c1014});
  both([[-.30,.82],[.70,.83],[.70,.90],[-.30,.93]],-.055,.055,{cap:0x59646f,lip:0xc6d2de,side:0x161b20});both([[-.16,.42],[.02,.41],[0,.62],[-.13,.62]],.055,.075,{cap:lit,side:lit,bevel:0,backBevel:0});
  pipe(-.76,0,.10);pipe(-.44,.50,.075);pipe(-.44,-.50,.075);guns.push([.74,.865],[.74,-.865]);canopy(.36,.15,.22,.11)
 }else if(cls==='disc'){
  const prof=[[.02,-.10],[.34,-.11],[.62,-.06],[.86,.0],[.62,.075],[.36,.125],[.30,.13]];f.at(0,0,0,PI/2);f.lathe(prof,28,{col:(i,j)=>i===3?P:i===2?hex(0x39434d):hex(pale).multiplyScalar(.78+.3*((j*3)%4)/3)});f.at();
  for(let i=0;i<14;i++){const a=i/14*TAU;f.at(Math.cos(a)*.73,Math.sin(a)*.73,.050,0,0,a);f.box(0,0,0,.035,.085,.03,{cap:lit,side:lit})}f.at();
  const o=new Forge(2);o.at(0,0,.115,PI/2);o.lathe([[.29,0],[.25,.09],[.15,.155],[.001,.18]],20,{col:0x8f6cff});g.add(o.mesh(hull.glass));guns.push([.6,.3],[.6,-.3])
 }else{
  body([[-.74,.14],[-.30,.17],[.20,.15],[.66,.075],[1.04,.012]],[.10,.13,.13,.07,.012],pale);
  both([[.22,.08],[-.40,.78],[-.62,.82],[-.50,.12]],-.020,.024,{cap:P,lip:edge,side:0x141a20});both([[.02,.20],[-.38,.64],[-.50,.66],[-.42,.20]],.020,.044,{cap:dark,lip:0x7f8c98,side:0x0c1014});
  both([[-.40,.05],[-.70,.30],[-.80,.31],[-.62,.05]],.03,.085,{cap:0x4a5560,lip:0xaab6c2,side:0x12161a});both([[-.10,.30],[-.36,.585],[-.40,.58],[-.16,.29]],.040,.056,{cap:lit,side:lit,bevel:0,backBevel:0});
  both([[-.60,.79],[-.12,.79],[-.12,.815],[-.60,.825]],-.022,.022,{cap:0x59646f,lip:0xc6d2de,side:0x161b20});pipe(-.76,.105,.075);pipe(-.76,-.105,.075);guns.push([-.08,.80],[-.08,-.80]);canopy(.28,.095,.24,.080)
 }
 g.add(f.mesh(hull.metal));
 const fl=jets.length?neon(jets.map(([x,y])=>({points:[V(x,y,0),V(x-.95,y,0)],width:1,color:flame})),{width:.085,core:.42,power:1,additive:true}):null;if(fl)g.add(fl);
 const muzzle=guns.map(([x,y])=>{const h=halo(edge,.75,1,{order:15});h.position.set(x,y,0);g.add(h);return h});const h=halo(edge,2.0,.22,{order:3});g.add(h);
 return {g,fly(s,t){if(s.q){g.position.set(s.x,s.y,s.z);g.quaternion.copy(s.q)}else{g.position.set(s.x,s.y,.55*(s.d||1));g.rotation.set(s.bank,s.climb,s.hd,'ZYX')}g.scale.setScalar(s.s*Math.max(.001,s.a));fl?.power((.75+.25*Math.sin(t*41+s.x*9))*s.a);for(const q of muzzle)q.power(s.charge*1.3);h.power(.8*s.a);g.visible=s.a>.02}};
}
// ---------------------------------------------------------- STAR-FLEET COMMAND
// The Mothership's hangar collar, reopened round the craft that took it. Four
// jaws, a ring of approach lights and the beam that brings everyone home.
async function collar(m){
 const g=new T.Group(),jaws=[],lit=glow(0xb8ff50,2.4);
 for(let i=0;i<4;i++){const p=new T.Group(),c=await parts.collar.build(m);c.scale.setScalar(1.30);p.add(c);g.add(p);jaws.push({p,c})}await rest();
 // approach lights: small lamps on a thin outer rail, running round it
 const rail=new Forge(2);for(let i=0;i<24;i++){const a=i/24*TAU;rail.at(Math.cos(a)*1.83,Math.sin(a)*1.83,0,0,0,a);rail.box(0,0,0,i%6?.045:.12,i%6?.075:.10,.05,{bevel:.010,cap:0x6e7866,lip:0xd8e6c0,side:0x1a2016});rail.box(0,0,.030,i%6?.022:.05,i%6?.045:.05,.012,{cap:lit,side:0x203008})}rail.at();const rm=forged(m.hull),rings=rail.mesh(rm);g.add(rings);
 const U={t:{value:0},k:{value:0},hit:{value:0}},sweep=new T.Mesh(new T.CircleGeometry(1.80,96),sheet(`varying vec3 P;uniform float t,k,hit;void main(){float r=length(P.xy)/1.8,a=atan(P.y,P.x);float s=fract(a/6.28318+t*.22);float arm=pow(s,9.)*.55+smoothstep(.992,1.,s)*.7;float rg=max(exp(-pow((r-.66)*90.,2.)),exp(-pow((r-.985)*70.,2.)));float seg=step(.18,fract(a/6.28318*36.));float hexg=0.;vec3 c=vec3(.42,1.,.16)*(arm*(.10+.5*r)*step(.50,r)+rg*(.30+.6*arm)*seg+hit*.22*pow(r,3.));gl_FragColor=vec4(c*k,.05*k);}`,U));sweep.renderOrder=4;sweep.position.z=-.10;g.add(sweep);const ring=new T.Group();ring.add(...g.children);g.add(ring);
 // the squadron itself, one model for each ship that is out
 const hull={metal:forged(m.hull),glass:alloyGlass(m)},made=new Map(),out_=[];for(const [c,q]of[['viper',0],['raptor',2],['hammer',1],['disc',0]]){const k=fighter(c,q,m,hull);k.g.visible=false;g.add(k.g);made.set(c+q+':0',k);await rest()}
 return {group:g,face:true,pose(s){
  const {t,age,hit,left}=s,m=!s.reduced,end=clamp(1-left/.4),turn=m?t*.40:0;
  jaws.forEach(({p,c},i)=>{const v=spring(clamp((age-.06*i)/.4));p.rotation.set(m?-.16+.05*Math.sin(t*1.1):0,m?.12*Math.sin(t*.8):0,turn+i*PI/2,'YXZ');c.position.y=mix(4.4,1.36,v)+.12*hit+end*3;c.visible=age>.06*i});
  rings.scale.setScalar(ease(.2,.55,age)*(1-end)+1e-4);if(s.free){for(const {c}of jaws)c.visible=false;rings.visible=sweep.visible=false}else rings.visible=sweep.visible=true;rings.rotation.set(m?-.16:0,0,m?-t*.7:0);rm.userData.lit.value=.8+.6*hit;U.t.value=t;U.k.value=ease(.3,.6,age)*(1-end);U.hit.value=hit;ring.visible=end<1;
  const count={};for(const k of made.values())k.g.visible=false;for(const w of s.wing||[]){const key=w.cls+(w.sq%3),n=count[key]=(count[key]??-1)+1;let k=made.get(key+':'+n);if(!k){k=fighter(w.cls,w.sq,m,hull);g.add(k.g);made.set(key+':'+n,k)}k.fly(w,t)}
 }};
}
const RIGS={quantize:cage,hexSaw:saw,sawVolley:volley,triLaser:spikes,prismGuard:crystal,phantomStep:phantom,bigBang:fold,eventHorizon:align,starWarrior:collar};
export {RIGS};
// ---------------------------------------------------------------- key drawings
// Three poses of the craft, close to, flattened to four tones and inked. They
// are taken once, when Phantom Step is made ready.
async function drawings(renderer){
 const {createSaucer,finishNow,dress}=await import('../hyperdrive/saucer.mjs'),look=finishNow(),{ship,animate}=createSaucer(),set=new T.Scene(),W=840,H=460,out=[];set.add(ship);const worn=()=>{dress(look,'phantomStep');animate(false,.6,0,0,1);dress()};worn();ship.userData.glow.visible=false;
 const shot=new T.WebGLRenderTarget(W,H,{samples:4,generateMipmaps:false});shot.isXRRenderTarget=true;shot.texture.internalFormat='RGBA8';shot.texture.colorSpace=T.SRGBColorSpace;const raw=new Uint8Array(W*H*4);
 for(const [e,at,roll,fov,tip]of[[[2.35,.10,-2.05],[-.10,.10,0],.30,62,-.10],[[-1.65,1.85,2.70],[.02,-.12,.05],-.40,58,.08],[[-2.7,-.75,-1.0],[0,.10,0],.16,60,-.55]]){
  const cam=new T.PerspectiveCamera(fov,W/H,.05,30);cam.position.set(...e);cam.lookAt(...at);cam.rotateZ(roll);cam.updateMatrixWorld();ship.rotation.set(tip,0,0);ship.updateMatrixWorld(true);await rest();
  worn();const was=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();try{renderer.setRenderTarget(shot);renderer.setClearAlpha(0);renderer.clear();renderer.render(set,cam);renderer.readRenderTargetPixels(shot,0,0,W,H,raw)}finally{renderer.setRenderTarget(was);renderer.setClearAlpha(alpha)}
  await rest();
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),img=g.createImageData(W,H),o=img.data,L=new Float32Array(W*H),A=i=>raw[4*i+3];
  for(let i=0;i<W*H;i++)L[i]=(raw[4*i]*.3+raw[4*i+1]*.59+raw[4*i+2]*.11)/255;
  for(let y=3;y<H-3;y++){if((y&31)===31)await rest();for(let x=3;x<W-3;x++){
   const i=y*W+x,j=4*((H-1-y)*W+x);let a=A(i),rim=0;if(a<128){for(const d of[-3,3,-3*W,3*W,-2*W-2,2*W+2,-2*W+2,2*W-2,-1,1,-W,W])if(A(i+d)>127){rim=1;break}if(!rim)continue;o[j]=o[j+1]=8;o[j+2]=16;o[j+3]=255;continue}
   const e=Math.abs(L[i-1]-L[i+1])+Math.abs(L[i-W]-L[i+W]);let R=raw[4*i],G=raw[4*i+1],B=raw[4*i+2],hi=Math.max(R,G,B),lo=Math.min(R,G,B),l=L[i],q=l<.10?.05:l<.27?.34:l<.52?.70:1.06;
   const sat=hi?(hi-lo)/hi:0,k=q*255/Math.max(1,hi),m=sat>.42?1:.30,w=q*245;let r=(R*k)*m+w*(1-m),gg=(G*k)*m+w*(1-m),b=(B*k)*m+Math.min(255,w*1.05)*(1-m);
   if(e>.30&&sat<.6){r*=.12;gg*=.12;b*=.18}o[j]=r;o[j+1]=gg;o[j+2]=b;o[j+3]=255;
  }}
  g.putImageData(img,0,0);out.push(c);await rest();
 }
 shot.dispose();ship.userData.glow.visible=true;out.look=look;return out;
}
const FLAT=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);
// ------------------------------------------------------------------ the dresser
// Keeps the rig of whatever is equipped ready, and stands it round whichever
// craft is on stage. `rehearse` sends a rig to the chip where nobody can see.
export function createGear({renderer,rehearse,slow=false}){
 const shelf=new Map();let line=Promise.resolve(),shown=null,seat=null;
 const api={hold:null,art:null,inks:false,has:id=>!!RIGS[id],ready:id=>!!shelf.get(id)?.rig,get shown(){return shown},want,pose,hide,repaint};
 // The key drawings show the ship as it is flown: another finish, another set.
 const redraw=async()=>{try{api.art=await drawings(renderer)}catch(err){console.warn('No key drawings.',err)}};
 function repaint(){if(api.art)line=line.catch(()=>{}).then(redraw)}
 function want(id){
  if(slow||!RIGS[id]||shelf.has(id))return;const e={id,rig:null,seat:null};shelf.set(id,e);
  line=line.catch(()=>{}).then(async()=>{
   while(api.hold?.(id))await new Promise(go=>setTimeout(go,200));
   try{const m=await metals(renderer);await rest();const rig=await RIGS[id](m),s=new T.Group();s.add(rig.group);await rehearse(s);if(id==='phantomStep'&&!api.art)await redraw();e.seat=s;e.rig=rig;s.visible=false;keep(id)}
   catch(err){console.warn('This power keeps its drawn look.',id,err);e.failed=true}
  });
 }
 // three sets of armour at most: the oldest one that is not on goes back
 const order=[];
 function keep(id){
  const i=order.indexOf(id);if(i>=0)order.splice(i,1);order.push(id);
  while(order.length>3){const j=order.findIndex(q=>q!==shown&&q!==id);if(j<0)break;const e=shelf.get(order[j]);shelf.delete(order[j]);order.splice(j,1);e.seat.removeFromParent();e.seat.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();for(const m of[o.material].flat())if(m&&!m.userData.shared)m.dispose?.()})}
 }
 function hide(){if(seat){seat.visible=false;seat=null}shown=null}
 const up=V(),right=V(),eye=V(),place=(o,x,y,far=1)=>o.set((eye.x+x)*far-eye.x,(eye.y+y)*far-eye.y,eye.z*(far-1));
 // p: the state of the power, straight from the game; craft: the ship it is worn by
 function pose(scene,cam,craft,p,reduced){
  const e=p&&shelf.get(p.id);if(!e?.rig||!craft.visible)return hide(),false;
  if(seat!==e.seat){hide();seat=e.seat}
  if(seat.parent!==scene)scene.add(seat);seat.visible=true;shown=p.id;
  const k=craft.scale.x*1.59/.83*(p.size||1),{rig}=e;if(p.free){seat.position.copy(p.free);seat.quaternion.identity();seat.scale.setScalar(1);rig.pose({...p,reduced});return true}
  seat.position.copy(craft.position);seat.scale.setScalar(k);
  if(rig.home&&p.offset){right.set(1,0,0).applyQuaternion(cam.quaternion);up.set(0,1,0).applyQuaternion(cam.quaternion);seat.position.addScaledVector(right,-p.offset[0]*k).addScaledVector(up,p.offset[1]*k)}
  if(p.flat){seat.position.copy(p.flat);seat.quaternion.copy(FLAT)}else if(rig.face)seat.quaternion.copy(cam.quaternion);else seat.quaternion.copy(craft.quaternion);
  // `place`: the point that covers (x, y), in ship widths from the ship, seen at `far` times its distance
  if(rig.face){eye.copy(seat.position).applyMatrix4(cam.matrixWorldInverse).multiplyScalar(1/k)}
  rig.pose({...p,reduced,pitch:-cam.rotation.x,place});return true;
 }
 return api;
}

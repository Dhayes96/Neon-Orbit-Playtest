// WHAT HE WEARS. Cloth that is a surface, not strips: a cloak closed round a body, with real folds,
// a torn hem and a lining, that can be thrown open and burn away from the hem up. And the hat.
import {T,V,PI,TAU,clamp,mix,hex,Forge,rng,panel,once} from './kit.mjs';
import {weave} from './katana.mjs';
import {ink,band,lamp} from './relic.mjs';

// ------------------------------------------------------------------- the cloak
const HANG=`uniform vec4 size,fold;uniform vec3 blow;uniform float time,open,spread;varying float vf;
 vec3 hang(float t,float v){                                    // t: down the cloth, v: round the body, both from one side of the opening to the other
  float o=open+spread*(.35+.95*t),a=mix(o,6.2832-o,v),s=fold.z,w=time;
  float R=size.z+(size.y-size.z)*pow(t,fold.w)+spread*t*.34;
  float f=sin(a*fold.x+1.7*sin(a*2.+s)+t*1.1+.30*t*sin(w*.9+a*2.+s))+.45*sin(a*fold.x*2.1+s*3.+2.*sin(a+t*2.+w*.35));f=sign(f)*pow(abs(f),.8);vf=f;
  float r=R*(1.+(.02+fold.y*pow(t,1.15))*f*.42);float g=1.+.22*sin(w*1.25-t*4.+s);
  return vec3(sin(a)*r+blow.x*t*t*g+.020*t*sin(w*1.7-t*6.+a*3.),-size.x*t*(1.+.055*sin(a*3.+s)*t)+spread*t*t*.42+blow.y*t*t,cos(a)*r*size.w-blow.z*t*t*g-spread*t*.62);}`;
const DRAPE=`${HANG}
 varying vec2 q;varying vec3 n,e;void main(){q=uv;vec3 p=hang(uv.y,uv.x),a=hang(uv.y,min(1.,uv.x+.004))-hang(uv.y,max(0.,uv.x-.004)),b=hang(min(1.,uv.y+.012),uv.x)-hang(max(0.,uv.y-.012),uv.x);hang(uv.y,uv.x);
  n=normalMatrix*normalize(cross(b,a));vec4 m=modelViewMatrix*vec4(p,1.);e=-m.xyz;gl_Position=projectionMatrix*m;}`;
export function cloak({H=1.6,rb=.68,rt=.27,flat=.80,folds=9,deep=.62,flare=.92,seed=2,open=.42,wind=[.2,0,0],teeth=1.6,tear=.30,nu=30,nv=150,face=0x18203a,lining=0x6a0f1c,rim=0x9fd4ff,ember=0x58e6ff}={}){
 const g=new T.PlaneGeometry(1,1,nv,nu),L=c=>hex(c).convertLinearToSRGB(),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i));
 const u={size:{value:new T.Vector4(H,rb,rt,flat)},fold:{value:new T.Vector4(folds,deep,seed,flare)},blow:{value:V(...wind)},time:{value:0},open:{value:open},spread:{value:0},map:{value:weave()},cut:{value:new T.Vector4(teeth,tear,seed*.37,0)},
  face:{value:L(face)},lining:{value:L(lining)},rim:{value:L(rim)},ember:{value:L(ember)},fade:{value:1},burn:{value:0},lamp:{value:.6},key:{value:V(1,1,1)}};
 const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:u,vertexShader:DRAPE,fragmentShader:`varying vec2 q;varying vec3 n,e;varying float vf;uniform sampler2D map;uniform vec4 cut;uniform vec3 face,lining,rim,ember,key;uniform float fade,burn,lamp,time;
  void main(){float a=texture2D(map,vec2(q.x*cut.x+cut.z,q.y*.10)).r,b=texture2D(map,vec2(q.x*cut.x*3.7-cut.z,q.y*.42+cut.z)).g,s=texture2D(map,vec2(q.x*2.3+cut.z,q.y*2.3-time*.05)).r;
   float hem=1.-cut.y*(.10+1.35*clamp(a-.28,0.,1.)+.42*(b-.42));float gone=1.18-burn*1.45+.34*(s-.5);
   if(q.y>hem||burn>.001&&q.y>gone)discard;
   vec3 N=normalize(n),E=normalize(e);bool front=dot(N,E)>0.;if(!front)N=-N;                       // (which side is which is settled by the normal, so a mirrored copy is lined the same way)
   #ifdef FLIP
   front=!front;
   #endif
   float thread=q.y*560.,wv=1.+.10*sin(thread+b*6.)*clamp(1.5-fwidth(thread)*.7,0.,1.),worn=.82+.36*b;
   vec3 c=(front?face:lining)*wv*worn;
   float k1=pow(max(0.,dot(N,normalize(vec3(-.55,.55,.62)))*.5+.5),2.6),k2=pow(max(0.,dot(N,normalize(vec3(.85,.15,-.35)))),2.),deepIn=.42+.58*smoothstep(-1.1,.9,vf);
   vec3 col=c*(.12+1.45*k1*key)*deepIn;
   float f=pow(1.-max(0.,dot(N,E)),3.2);col+=rim*f*(front?.62:.18)*deepIn;col+=(front?face:lining)*k2*1.5;
   // the light of what he wears on his head falls down the shoulders
   float under=exp(-q.y*4.2);col+=ember*under*lamp*(.10+.42*max(0.,N.y*.8+.35))*(front?1.:.35);
   float edge=smoothstep(hem-.035,hem-.004,q.y);col+=c*edge*.8;
   if(burn>.001){float r=smoothstep(gone-.13,gone-.01,q.y);col=mix(col,ember*2.1+vec3(.5),r*r)+ember*.5*smoothstep(gone-.4,gone,q.y);}
   gl_FragColor=vec4(col*fade,1.);}`});
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.u=u;
 // its afterimage hangs the way it hangs
 o.userData.shade=ghost=>{const s=ghost.clone();s.uniforms={...u,burn:{value:0},fade:{value:1},...ghost.uniforms};s.vertexShader=`${HANG}\n varying vec3 n,e,w;void main(){vec3 p=hang(uv.y,uv.x),a=hang(uv.y,min(1.,uv.x+.004))-hang(uv.y,max(0.,uv.x-.004)),b=hang(min(1.,uv.y+.012),uv.x)-hang(max(0.,uv.y-.012),uv.x);vec4 m=modelViewMatrix*vec4(p,1.);n=normalMatrix*cross(b,a);e=-m.xyz;w=m.xyz;if(fade<.5||uv.y>1.05-burn*1.4)gl_Position=vec4(2.,2.,2.,1.);else gl_Position=projectionMatrix*m;}`.replace('uniform float time,open,spread;','uniform float time,open,spread,fade,burn;');return s};
 return o;
}
// --------------------------------------------------------------------- the hood
// A cowl drawn forward over a face. The opening is a leaf standing on its point.
export function hoodGeometry(low=false){
 const P=[[.004,.300],[.034,.297],[.066,.288],[.120,.260],[.172,.205],[.205,.128],[.219,.045],[.217,-.040],[.214,-.120],[.232,-.195],[.285,-.262],[.352,-.312]],rows=low?20:32,n=low?40:64,
  gap=y=>y>.215?0:y>.02?.92*Math.pow((.215-y)/.195,.50):mix(.92,.40,clamp((.02-y)/.33));
 const line=u=>{const k=Math.min(P.length-1.001,u*(P.length-1)),i=k|0,t=k-i,g=j=>P[clamp(j,0,P.length-1)],q=a=>{const p0=g(i-1)[a],p1=g(i)[a],p2=g(i+1)[a],p3=g(i+2)[a];return .5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t*t*t)};return [Math.max(.002,q(0)),q(1)]};
 const p=[],c=[],uv=[],ix=[],at=(u,v,k)=>{const [r,y]=line(u),w=gap(y),a=mix(w,TAU-w,v),e=Math.min(v,1-v)*34,edge=Math.exp(-Math.pow(e/2.2,2)),q=Math.cos(a),fold=(.014*Math.sin(a*7+y*22)+.008*Math.sin(a*13-y*31))*clamp((.12-y)*4+.25);
  // the lip of it rolls out and back on itself
  const R=(r+fold+edge*.012)*k;return V(Math.sin(a)*R,y+.020*edge*(y>0?1:0),q*R*1.10+(q<0?-.055*clamp((y+.1)*4):0)+edge*.040*(y>-.2?1:.3)+.032*clamp(y*4))};
 for(const [k,tone]of[[1,1],[.93,.10]]){const o=p.length/3;for(let i=0;i<=rows;i++)for(let j=0;j<=n;j++){const u=i/rows,v=j/n,q=at(u,v,k),e=Math.min(j,n-j);p.push(q.x,q.y,q.z);const s=tone*(e===0?1.7:.82+.20*Math.sin(j*2.1+i*.7));c.push(.026*s,.034*s,.070*s);uv.push(q.x*1.5,q.y*1.5);if(i<rows&&j<n){const a=o+i*(n+1)+j,b=a+1,d=a+n+1,g=d+1;k===1?ix.push(d,g,b,d,b,a):ix.push(d,b,g,d,a,b)}}
  if(k!==1)for(const j of[0,n])for(let i=0;i<rows;i++){const a=i*(n+1)+j,b=a+n+1,A=o+a,B=o+b;j?ix.push(a,b,B,a,B,A):ix.push(a,B,b,a,A,B)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
// What is under it: three plates over a jaw, split down the middle, and a brow.
export function visor(f,{plate=0x2a2f3c,lip=0xc9bfa6,side=0x10121a}={}){
 const S=.232,p=(x,y,z)=>V(x*S,y*S,z*S),o={h:.012,deep:.02,gap:.0028,bevel:.0042,cap:hex(plate),lip:hex(lip),side:hex(side),heart:V(0,0,-.1)};
 for(const [y,w,h]of[[-.14,.52,.19],[-.35,.47,.19],[-.56,.38,.22]])for(const s of[1,-1])panel(f,[p(0,y+h*.46,.78),p(s*w,y+h*.66,.46),p(s*w*.94,y-h*.38,.42),p(0,y-h*.60,.77)],o);
 for(const s of[1,-1]){panel(f,[p(0,.40,.66),p(s*.30,.46,.52),p(s*.60,.40,.28),p(s*.56,.26,.36),p(s*.26,.17,.62),p(0,.085,.76)],{...o,h:.016});
  // breath: three cuts in each cheek
  for(let i=0;i<3;i++){const y=-.165-i*.016;f.rod(p(s*.16,y-i*.052,.70),p(s*.34,y+.035-i*.052,.585),.0032,5,{col:hex(0x020203)})}}
 panel(f,[p(-.05,.09,.785),p(.05,.09,.785),p(.036,-.10,.83),p(-.036,-.10,.83)],{...o,cap:hex(lip)});
}
export const eyeShape=(s,k=1)=>{const S=.232,o=[[.075,-.055],[.24,-.030],[.50,.135],[.30,.092],[.10,.030]].map(([x,y])=>[s*x*S*k,(y+.035)*S*k]);return s>0?o:o.reverse()};
// ----------------------------------------------------------------------- the hat
// A saucer, worn. One unit is its radius. The rim is the ring of the relic: when it leaves his head the
// dish burns off it and the ring is what stays.
const DISH=[[.020,.500],[.055,.470],[.085,.418],[.090,.405],[.155,.352],[.160,.345],[.325,.268],[.335,.266],[.525,.190],[.535,.186],[.755,.103],[.765,.098]],topAt=r=>{for(let i=1;i<DISH.length;i++)if(r<=DISH[i][0]){const [a,b]=DISH[i-1],[c,d]=DISH[i];return mix(b,d,(r-a)/(c-a))}return .098-(r-.765)*.42};
export function hatGeometry({steel=0x9aa6ba,dark=0x1a1e29,gold=0xe2c48c}={}){
 const top=new Forge(1.4),S=hex(steel),D=hex(dark),G=hex(gold),r=rng(61),n=96;
 top.lathe(DISH.slice().reverse(),n,{smooth:false,col:D});
 // three rows of plates laid on it, a seam between every two
 const row=(r0,r1,k,lift,shift=0)=>{for(let i=0;i<k;i++){const a0=(i+shift)/k*TAU+.012/r0*.5,a1=(i+1+shift)/k*TAU-.012/r0*.5,m=Math.max(2,Math.round(48/k)),t=S.clone().multiplyScalar(.62+.55*r()),P=(q,a,h)=>V(Math.sin(a)*q,topAt(q)+h,Math.cos(a)*q);
   for(let j=0;j<m;j++){const a=mix(a0,a1,j/m),b=mix(a0,a1,(j+1)/m),e=.010;
    top.face([P(r0+e,a,lift),P(r1-e,a,lift),P(r1-e,b,lift),P(r0+e,b,lift)],t);top.face([P(r1-e,a,lift),P(r1,a,0),P(r1,b,0),P(r1-e,b,lift)],G);top.face([P(r0,a,0),P(r0+e,a,lift),P(r0+e,b,lift),P(r0,b,0)],t.clone().multiplyScalar(1.3))}
   for(const [a,s]of[[a0,1],[a1,-1]]){const q=[P(r0,a,0),P(r1,a,0),P(r1-.010,a,lift),P(r0+.010,a,lift)];top.face(s>0?q:q.reverse(),D)}}};
 row(.098,.150,8,.010);row(.170,.318,16,.012,.5);row(.342,.520,24,.012);
 top.at(0,.500,0);top.lathe([[.030,-.03],[.022,.02],[.0001,.055]],14,{smooth:false,col:G});top.at();
 // its underside: ribs, a well for the light, and the housings of the lamps
 const low=new Forge(1.4);low.lathe([[.0001,.150],[.300,.120],[.330,.085],[.345,.080],[.600,.030],[.770,-.015]],72,{smooth:false,col:i=>i===2?G:D});
 for(let i=0;i<36;i++){const a=i/36*TAU;low.at(0,0,0,0,a,0);low.rod(V(0,.078,.36),V(0,.000,.765),.0055,5,{col:i%3?D.clone().multiplyScalar(1.6):G})}
 low.at();for(let i=0;i<18;i++){const a=(i+.5)/18*TAU;low.at(Math.sin(a)*.690,.010,Math.cos(a)*.690,.18*Math.cos(a),0,-.18*Math.sin(a));low.lathe([[.048,-.012],[.054,-.004],[.054,.02],[.030,.02]],14,{smooth:false,col:G})}
 // the rim, which is a ring in its own right: a trough with the script lying in it
 const rim=new Forge(1.4);rim.lathe([[.770,-.034],[.985,-.052],[1.010,-.034],[1.018,-.004],[1.006,.026],[.985,.040],[.965,.020],[.800,.020],[.782,.042],[.764,.032],[.758,.0],[.770,-.034]],128,{smooth:false,col:i=>i===2||i===3||i===8?G:i===6?D.clone().multiplyScalar(.6):D});
 for(let i=0;i<48;i++){const a=i/48*TAU;rim.at(0,0,0,0,a,0);rim.box(0,-.048,.875,.012,.010,.17,{bevel:.003,cap:D.clone().multiplyScalar(1.8),side:D})}
 return {top:top.geometry(),low:low.geometry(),rim:rim.geometry()};
}
export function lampsGeometry(){const f=new Forge(1),W=hex(0xffffff);for(let i=0;i<18;i++){const a=(i+.5)/18*TAU;f.at(Math.sin(a)*.690,-.002,Math.cos(a)*.690,.18*Math.cos(a),0,-.18*Math.sin(a));f.lathe([[.0001,-.020],[.030,-.017],[.044,-.004],[.046,.006]],14,{smooth:true,col:W})}return f.geometry()}
const hoop=(R,y,w,n=128)=>{const g=new T.TorusGeometry(R,w,6,n);g.rotateX(PI/2);g.translate(0,y,0);return g};
// Something that burns off along a line of noise: `k` 0 whole, 1 gone.
export function burning(m,color=0x58e6ff){
 const u={k:{value:0},hot:{value:hex(color)}},was=m.onBeforeCompile,key=m.customProgramCacheKey?.()||'';m.transparent=false;
 m.onBeforeCompile=s=>{was?.(s);Object.assign(s.uniforms,{goneK:u.k,goneC:u.hot});s.vertexShader='varying vec3 vG;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvG=position;');
  s.fragmentShader='varying vec3 vG;uniform float goneK;uniform vec3 goneC;float gh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float gn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'
   +s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n float gx=goneK>.001?gn(vG*7.)*.6+gn(vG*19.)*.4-goneK*1.1+.04:1.;if(gx<0.)discard;').replace('#include <opaque_fragment>','if(goneK>.001)outgoingLight+=goneC*2.6*smoothstep(.10,.0,gx);\n#include <opaque_fragment>')};
 m.customProgramCacheKey=()=>key+'gone';m.userData.gone=u;return m;
}
export function createHat({metal,cyan=0x58e6ff,low=false}){
 const g=new T.Group(),q=once('ronin-hat',()=>[hatGeometry(),lampsGeometry()]),[parts,lamps]=q,skin=burning(metal.clone(),cyan),hoopSkin=burning(metal.clone(),cyan);
 const top=new T.Mesh(parts.top,skin),under=new T.Mesh(parts.low,skin),rim=new T.Mesh(parts.rim,hoopSkin);
 const glow=lamp(cyan,1.7),edge=lamp(cyan,1.9),L=new T.Mesh(lamps,glow),A=new T.Mesh(hoop(1.004,-.044,.0105),edge),B=new T.Mesh(hoop(.778,.043,.0070),edge),C=new T.Mesh(hoop(.990,.044,.0070),edge),D=new T.Mesh(hoop(.335,.082,.0060,72),glow);
 // the well: light with the shape of a mouth
 const well=new T.Mesh(new T.CircleGeometry(.318,48),new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tint:{value:hex(cyan).convertLinearToSRGB()},k:{value:1},t:{value:0}},vertexShader:'varying vec2 p;void main(){p=position.xy/.318;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;uniform vec3 tint;uniform float k,t;void main(){float r=length(p),a=atan(p.y,p.x);float q=(.55+.45*pow(1.-r,.7))*(.86+.14*sin(a*18.+t*.8)*smoothstep(.3,.9,r))+.5*exp(-pow((r-.62)/.05,2.));gl_FragColor=vec4((tint*q*.62+vec3(.7)*pow(max(0.,1.-r),2.2))*k,1.);}'}));
 well.rotation.x=PI/2;well.position.y=.100;
 const runes=new T.Mesh(band(.806,.962,low?96:160),ink(cyan,{n:44,seed:61,power:1,run:2.2}));runes.rotation.x=-PI/2;runes.position.y=.0225;
 const crown=new T.Mesh(once('ronin-crown',()=>{const p=[],u=[],ix=[],n=128;for(let i=0;i<=n;i++){const a=i/n*TAU;for(const [r,v]of[[.548,0],[.735,1]]){p.push(Math.sin(a)*r,topAt(r)+.005,Math.cos(a)*r);u.push(i/n,v)}if(i<n){const k=i*2;ix.push(k,k+1,k+3,k,k+3,k+2)}}const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('uv',new T.Float32BufferAttribute(u,2));G.setIndex(ix);return [G]})[0],ink(cyan,{n:36,seed:23,power:.8,run:1.6}));
 g.add(top,under,rim,L,A,B,C,D,well,runes,crown);
 const dish=[top,under,L,D,well,crown];
 return {group:g,skin,hoopSkin,solid:[top,under,rim],lit:[A,B,C],
  tick(t){runes.material.uniforms.t.value=t;crown.material.uniforms.t.value=t;well.material.uniforms.t.value=t},
  // `gone`: how much of the dish has burnt off; `k`: how bright it is; `script`: how awake the ring is
  look(k,gone,script,rest=0){for(const o of dish)o.visible=gone<.995;skin.userData.gone.k.value=gone;const d=k*(1-gone);glow.userData.power(d);edge.userData.power(.30+.70*k);well.material.uniforms.k.value=d;crown.material.uniforms.k.value=d*.8;runes.material.uniforms.k.value=script;runes.material.uniforms.hot.value=Math.max(0,script-1)*.6;hoopSkin.userData.gone.k.value=rest}};
}

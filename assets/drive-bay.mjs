// THE DRIVE. What happens when a boss's core goes into the ship: the hatch in the floor opens, the
// cage comes up, the core is let down between three claws, the rings run up to speed and its colour
// goes out through everything you own. Then, once, you see it from outside.
//
// Nothing here owns a clock. `plan(u)` says where everything stands at a moment; the cabin's lens
// (scene.mjs) draws it. Lengths are the cabin's own: sill radii, the pilot's eye at the origin.
import * as T from '../hyperdrive/vendor/three.module.min.js';
import {Forge,halo} from '../titans/kit.mjs';
import {Skin,FINISH} from './cabin.mjs';
import {LIVERY} from '../hyperdrive/livery.mjs';
const TAU=Math.PI*2,{sin,cos,abs,min,max,PI,exp}=Math;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,k)=>a+(b-a)*k,ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)},out=(a,b,x)=>1-(1-clamp((x-a)/(b-a)))**3,back=(a,b,x)=>{const u=clamp((x-a)/(b-a))-1;return 1+u*u*(2.2*u+1.2)};
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const SEAT=[0,-.118,0],HOVER=[0,.062,.01];
// ------------------------------------------------------------- the story
// Seconds of the whole scene. A swap in the middle of a run tells the same story, faster.
export const BEATS={lift:.35,over:1.5,seated:2.2,engage:2.98,out:4.05,home:6.55,end:6.95};
const QUICK=[[0,.06],[.17,.35],[.74,1.5],[1.04,2.2],[1.34,2.98],[2.12,4.05],[3.67,6.55],[3.97,6.95]];
export const LENGTH={full:BEATS.end,quick:QUICK.at(-1)[0]};
export function story(kind,t){
  if(kind!=='quick')return min(t,BEATS.end);
  for(let i=1;i<QUICK.length;i++){const [a,x]=QUICK[i-1],[b,y]=QUICK[i];if(t<=b)return mix(x,y,clamp((t-a)/(b-a)))}return BEATS.end;
}
export const when=(kind,beat)=>{const s=BEATS[beat];if(kind!=='quick')return s;for(let i=1;i<QUICK.length;i++){const [a,x]=QUICK[i-1],[b,y]=QUICK[i];if(s<=y)return mix(a,b,(s-x)/(y-x))}return 0};
// from: where the core is lifted out of, look: [yaw,pitch] you had, tall: a phone held upright
export function plan(s,{from=[0,.02,-.7],first=.060,look=[0,0],tall=false}={}){
  const B=BEATS,p={s,phase:s>=B.out&&s<B.home?'out':'in'};
  // the core: up out of its place, over in an arc, a breath above the hatch, and down
  const go=ease(B.lift,B.over-.10,s),down=ease(B.over+.08,B.seated-.04,s),arc=sin(PI*go),lift=back(0,B.lift,s)*.035;
  const top=HOVER,x=mix(from[0],top[0],go),z=mix(from[2],top[2],go)-.10*arc,y=mix(from[1]+lift,top[1],go)+.085*arc;
  p.core={at:[mix(x,SEAT[0],down),mix(y,SEAT[1],down)-.006*exp(-max(0,s-B.seated)*9)*cos((s-B.seated)*40)*+(s>B.seated),mix(z,SEAT[2],down)],turn:0,size:mix(first,.100,go),heat:.35*ease(0,B.lift,s)+.9*ease(B.seated,B.engage,s)**2+1.05*exp(-max(0,s-B.engage)*2.0)*+(s>=B.engage)};
  p.hatch=ease(.62,1.32,s);p.rise=back(.86,1.62,s);p.claw=1-out(B.seated-.16,B.seated,s);
  // rings: a slow turn while they wait, then up to speed, then a steady hum
  const w=max(0,s-B.seated+.05);p.spin=.55*s+3.4*w*w*(w<1?1:0)+(w>=1?3.4+6.2*(w-1):0);
  p.rev=ease(B.seated,B.engage,s)*.45+.75*exp(-max(0,s-B.engage)*.8)*+(s>=B.engage)+.12*+(s>=B.engage);p.spun=.6*w*w+(s>=B.engage?2.4*(s-B.engage):0);
  p.dim=1-.74*ease(B.seated-.15,B.engage-.12,s)*(s<B.engage?1:exp(-(s-B.engage)*7));if(s>=B.engage)p.dim=min(1,p.dim+.0)+.16*exp(-(s-B.engage)*3)*ease(B.engage+.25,B.engage+.5,s);
  p.front=s<B.engage?-1:.10+2.0*out(B.engage-.02,B.engage+1.12,s)*.92;if(s>=B.out)p.front=9;
  p.bolts=ease(B.seated,B.seated+.12,s)*(s<B.engage?.35+.65*ease(B.seated,B.engage,s):exp(-(s-B.engage)*3.2));
  p.beam=s<B.engage?.10*ease(B.over-.2,B.seated,s):(.24+.40*exp(-(s-B.engage)*1.3))*(1-ease(B.out-.1,B.out,s));
  p.ring=s>=B.engage?clamp((s-B.engage)/.75):0;p.flash=.20*exp(-abs(s-B.engage)*(s<B.engage?22:7));
  // the lens leaves your head, comes round over the hatch, creeps in while it charges, and is thrown back
  const u=ease(.12,1.35,s),R=tall?[.36,.300,.700]:[.330,.175,.500],a=.36*ease(B.over,B.engage,s)+.30*out(B.engage,B.out,s),near=1-.13*ease(B.seated,B.engage,s)+.30*out(B.engage,B.engage+.8,s)*(tall?.35:1);
  const cx=R[0]*cos(a)-R[2]*sin(a),cz=R[0]*sin(a)+R[2]*cos(a),jolt=(exp(-max(0,s-B.seated)*11)*+(s>=B.seated)*.35+exp(-max(0,s-B.engage)*5)*+(s>=B.engage))*.010;
  p.lens={u,at:[cx*near*u+jolt*sin(s*71),mix(0,R[1]*(1+.55*out(B.engage,B.out,s)*(tall?.4:1)),u)+.10*sin(PI*u)+jolt*cos(s*83),cz*near*u],aim:[0,mix(SEAT[1]+.02,SEAT[1]+.10,out(B.engage,B.out,s))+.42*max(0,y-SEAT[1])*u*(1-down),0],look,fov:mix(42,tall?56:46,u)+4*exp(-max(0,s-B.engage)*2.4)*+(s>=B.engage)};
  // its face stays to the lens, with a look about it on its way over
  p.core.turn=Math.atan2(p.lens.at[0]-p.core.at[0],p.lens.at[2]-p.core.at[2]+.12*down)*(1-down)+Math.atan2(cx,cz)*down+.42*sin(PI*go)+.20*sin((s-B.seated)*2.4)*down+(s>B.engage?TAU*ease(B.engage,B.out+.3,s):0);
  // outside
  const o=clamp((s-B.out)/(B.home-B.out)),q=s-B.out;p.u=o;
  if(p.phase==='out'){const f=1-(1-o)**2.2;p.ship={front:.05+2.75*ease(.10,1.02,q),wake:ease(.80,1.25,q),bank:.16-.26*ease(.2,1.9,q),lift:.05*sin(q*1.7)-.05+.10*exp(-abs(q-.92)*4),yaw:.55-1.05*f,dist:mix(2.35,tall?6.6:5.2,ease(0,1.35,q))-.25*ease(1.3,2.5,q),high:mix(1.25,.62,ease(.1,1.7,q)),aim:mix(.34,tall?-.10:-.37,ease(0,1.3,q))};p.flash=.20*exp(-q*6)+.12*exp(-abs(q-.92)*7);p.beam=0}
  if(s>=B.home)p.flash=.20*exp(-(s-B.home)*6);
  p.back=ease(B.home,B.end,s);p.bars=ease(.05,.5,s)*(1-ease(B.home-.1,B.home+.2,s));
  p.word=ease(B.out+.55,B.out+.85,s)*(1-ease(B.home-.35,B.home-.05,s));
  return p;
}
// ---------------------------------------------------------- what is built
const rgb=c=>[(c>>>16)/255,(c>>8&255)/255,(c&255)/255],shine=(c,k)=>rgb(c).map(v=>1+v*v*k),INK=rgb(0x3a3d4c),NIGHT=rgb(0x15161e),STEEL=rgb(0x8d95a6),CYAN=0x36dcff,ROSE=0xff4fae;
const {GLOSS,CHROME,SHELL,DARK,LIT,THREAD}=FINISH,BONE_=rgb(0xc9d0e2);
function stem(){
  const s=new Skin(),put=(r,b,y)=>[r*sin(b),y,-r*cos(b)],wall=[[.088,-.40],[.086,-.235],[.094,-.222],[.094,-.204],[.078,-.190],[.060,-.176],[.050,-.150],[.047,-.132],[.056,-.122],[.066,-.117],[.068,-.108],[.060,-.101],[.040,-.098],[.018,-.104]];
  s.grow(72,wall.length,(u,j)=>put(wall[j][0],u*TAU,wall[j][1]),j=>j===3||j===10?[shine(j===3?CYAN:ROSE,1.2),j===3?LIT:[.5,0,0,.4]]:[j<5?INK:STEEL,j<5?GLOSS:CHROME],{ring:true,crease:.86});
  // ribs up the stem, and a shelf the claws are pinned to
  for(let i=0;i<9;i++){const b=i/9*TAU+.17;s.horn([put(.092,b,-.330),put(.100,b,-.250),put(.090,b,-.196),put(.066,b,-.158),put(.060,b,-.126)],u=>.0072*(1-.35*u),()=>[NIGHT,[.3,.9,.3,0]],{steps:16,sides:8,wide:.7,lean:[cos(b),0,sin(b)]})}
  for(let i=0;i<3;i++){const b=i/3*TAU,f=new Forge(1),[x,y,z]=put(.101,b,-.166);f.at(x,y,z,0,-b,0);f.box(0,0,0,.040,.026,.036,{bevel:.005,cap:0x5c6272,lip:0xc2cad8,side:0x20222b});f.box(0,.015,.006,.018,.006,.016,{bevel:.002,cap:0x10141c,lip:0x5a6880,side:0x05070b});s.add(f,[.22,.95,.3,0])}
  return s.geometry();
}
// one claw, hinged at its foot: it reaches in and over
function claw(){
  const s=new Skin();
  s.horn([[0,-.010,0],[0,.026,-.016],[0,.066,-.026],[0,.108,-.018],[0,.136,.012],[0,.146,.040]],u=>.0120*(1-u)**.62+.0012,u=>u>.93?[shine(CYAN,1.5),LIT]:[BONE_,SHELL],{steps:26,sides:12,wide:.62,lean:[1,0,0]});
  s.horn([[0,.012,-.020],[0,.052,-.041],[0,.094,-.038],[0,.120,-.012]],u=>.0052*(1-.5*u),()=>[STEEL,CHROME],{steps:16,sides:8,lean:[1,0,0]});
  const f=new Forge(1);f.at(0,-.006,0,0,0,PI/2);f.rod(V(0,-.021,0),V(0,.021,0),.0125,18,{col:0x9aa4b6});s.add(f,CHROME);
  return s.geometry();
}
// a gimbal: a band with teeth on the outside and a lit groove within
function gimbal(R,w,h,teeth,lamp){
  const s=new Skin(),put=(r,b,y)=>[r*sin(b),y,-r*cos(b)],sec=[[R-w,-h*.6],[R-w*.55,-h],[R+w*.55,-h],[R+w,-h*.55],[R+w,h*.55],[R+w*.55,h],[R-w*.55,h],[R-w,h*.6],[R-w*1.25,h*.16],[R-w*1.25,-h*.16],[R-w,-h*.6]];
  s.grow(96,sec.length,(u,j)=>put(sec[j][0],u*TAU,sec[j][1]),j=>j===8||j===9?[shine(lamp,1.5),lamp===ROSE?[.5,0,0,.4]:THREAD]:[j<4||j>6?STEEL:INK,j<4||j>6?CHROME:GLOSS],{ring:true,crease:.90});
  for(let i=0;i<teeth;i++){const b=(i+.5)/teeth*TAU,f=new Forge(1),[x,y,z]=put(R+w*1.05,b,0),big=i%3===0;f.at(x,y,z,0,-b,0);f.box(0,0,0,big?.022:.011,h*(big?2.5:1.7),w*(big?1.3:.8),{bevel:.0022,cap:0x5c6272,lip:0xaab2c2,side:0x1a1c25});s.add(f,[.24,.95,.35,0])}
  return s.geometry();
}
const GLOWV='varying vec2 q;varying vec3 P;varying float soft;void main(){q=uv;P=position;vec4 v=modelViewMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelViewMatrix)*vec3(normal.x,0.,normal.z)),e=normalize(vec3(v.x,0.,v.z));soft=abs(n.x*e.x+n.z*e.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const NOISE='float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}';
// Added to what is behind it, without closing the window the cabin is drawn on.
const OVER={blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
export const clear=root=>root.traverse(o=>{for(const m of[o.material].flat())if(m&&m.blending===T.AdditiveBlending)Object.assign(m,OVER,{blendSrc:m.premultipliedAlpha?T.OneFactor:T.SrcAlphaFactor,needsUpdate:true})});
const light=(uniforms,fragmentShader,vertexShader=GLOWV)=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:NOISE+fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,...OVER});
// Built once for a cabin. `metal(mat)` is the cabin's own alloy, standing where `mat` puts it.
export function bay(metal){
  const group=new T.Group(),U={t:{value:0},k:{value:0},hue:{value:new T.Color(1,1,1)},trim:{value:new T.Color(1,1,1)}},part=(geo)=>{const mat={value:new T.Matrix4()},m=new T.Mesh(geo,metal(mat));m.matrixAutoUpdate=false;m.frustumCulled=false;mat.value=m.matrix;group.add(m);return m};
  const base=part(stem()),claws=[],cg=claw();for(let i=0;i<3;i++)claws.push(part(cg));
  const rings=[part(gimbal(.190,.0062,.0088,18,CYAN)),part(gimbal(.168,.0054,.0078,15,ROSE)),part(gimbal(.148,.0046,.0068,12,CYAN))];
  // the light that stands in the throat
  const tube=new T.CylinderGeometry(.5,.5,1,40,1,true);tube.translate(0,.5,0);
  const beam=new T.Mesh(tube,light({...U,k:{value:0}},`varying vec2 q;varying float soft;uniform float t,k;uniform vec3 hue,trim;void main(){float n=vn(vec2(q.x*18.+t*.7,q.y*5.-t*5.5))*.6+vn(vec2(q.x*40.-t,q.y*11.-t*9.))*.4,b=pow(1.-q.y,1.3)*smoothstep(0.,.04,q.y)*smoothstep(.0,.55,soft)*.62;gl_FragColor=vec4((mix(hue,trim,n)*(.25+1.1*n*n)+vec3(.5)*pow(n,6.))*b*k,1.);}`));
  const heartbeam=new T.Mesh(tube,light({...U,k:{value:0}},`varying vec2 q;varying float soft;uniform float t,k;uniform vec3 hue;void main(){float n=vn(vec2(q.x*9.,q.y*7.-t*12.)),b=pow(soft,1.6);gl_FragColor=vec4((hue*1.3+vec3(1.1)*b*b)*b*(.5+.7*n)*pow(1.-q.y,1.6)*k,1.);}`));
  const wave=new T.Mesh(new T.RingGeometry(.0,1,72,1),light({...U,k:{value:0}},`varying vec2 q;varying vec3 P;uniform float t,k;uniform vec3 hue;void main(){float r=length(P.xy);float l=exp(-pow((r-.93)*26.,2.))+.22*smoothstep(.45,.93,r)*step(r,.93);l*=.7+.3*vn(vec2(atan(P.x,P.y)*7.,t*3.));gl_FragColor=vec4((hue*1.2+vec3(.6)*exp(-pow((r-.93)*60.,2.)))*l*k,1.);}`));wave.rotation.x=-PI/2;
  // bolts: from the tips of the claws into the core, never the same twice
  const N=13,S=13,pos=[],side=[],idx=[];for(let b=0;b<N;b++)for(let i=0;i<=S;i++){for(const e of[-1,1]){pos.push(b,i/S,0);side.push(e)}if(i<S){const a=(b*(S+1)+i)*2;idx.push(a,a+1,a+2,a+2,a+1,a+3)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('side',new T.Float32BufferAttribute(side,1));g.setIndex(idx);
  const bolts=new T.Mesh(g,light({...U,k:{value:0},core:{value:V()}},`varying float e,on;uniform float k;uniform vec3 hue;void main(){float l=exp(-e*e*9.);gl_FragColor=vec4((hue*1.3*exp(-e*e*2.6)+vec3(1.4)*l*l)*on*k,1.);}`,
    NOISE+`attribute float side;varying float e,on;uniform float t,k;uniform vec3 core;void main(){float b=position.x,u=position.y,s=floor(t*17.+b*3.7),own=h2(vec2(b,s));float a=(floor(b/3.)+(mod(b,3.)-1.)*.22*own)*2.0943951;vec3 A=vec3(sin(a)*.088,.046+.05*(own-.5),-cos(a)*.088),B=vec3(h2(vec2(b,s+3.))-.5,h2(vec2(b,s+5.))-.5,h2(vec2(b,s+7.))-.5)*.085;
      if(b>8.5){A=vec3(sin(a+own*6.)*.150,(h2(vec2(b,s+9.))-.5)*.12,-cos(a+own*6.)*.150);}
      vec3 p=mix(A,B,u),d=normalize(B-A),x=normalize(cross(d,vec3(.31,.9,.2))),y=cross(d,x);float w=sin(u*3.1416);p+=(x*(vn(vec2(u*9.,s+b*11.))-.5)+y*(vn(vec2(u*9.+31.,s-b*7.))-.5))*.075*w+(x*(vn(vec2(u*24.,s+b*5.))-.5))*.030*w;
      e=side;on=step(.42-.3*k,h2(vec2(b*1.7,s*1.3)))*(.5+own);vec4 v=modelViewMatrix*vec4(p+core,1.);vec4 v2=modelViewMatrix*vec4(p+core+d*.01,1.);vec2 n=normalize(vec2(-(v2.y-v.y),v2.x-v.x)+1e-5);v.xy+=n*side*(.0042+.004*own);gl_Position=projectionMatrix*v;}`));
  for(const m of[beam,heartbeam,wave,bolts]){m.frustumCulled=false;m.renderOrder=8;group.add(m)}
  const flare=halo(0xffffff,.5,1,{order:9});flare.material.toneMapped=false;clear(flare);group.add(flare);
  const key=new T.DirectionalLight(0xffffff,2.6),fill=new T.DirectionalLight(0x9cc0ff,1.5),kick=new T.DirectionalLight(0xffb890,1.4),sky=new T.HemisphereLight(0xcfe0ff,0x2c2430,.9),rim=new T.DirectionalLight(0xffffff,2.4);rim.position.set(1.5,3,-6);group.add(rim,rim.target);key.position.set(-3,6,6);fill.position.set(5,1,4);kick.position.set(2,-5,2);group.add(key,fill,kick,sky,key.target,fill.target,kick.target);
  // the core in the hand
  const hand=new T.Group();group.add(hand);let held=null;
  const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=V(),one=V(1,1,1);
  const set=(m,x,y,z,rx,ry,rz,order='XYZ',s=1)=>{m.matrix.compose(P.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz,order)),one.set(s,s,s));one.set(1,1,1);m.matrixWorldNeedsUpdate=true};
  return {group,hold(model){if(held===model)return;if(held)hand.remove(held);held=model;if(model)hand.add(model)},get held(){return held},
    pose(p,t,id){
      const c=p.core.at,L=LIVERY[id]||LIVERY.prismGuard,y=SEAT[1]+mix(-.34,0,p.rise),lin=q=>q.map(v=>v*v);U.t.value=t%600;U.hue.value.setRGB(...lin(L.blood));U.trim.value.setRGB(...lin(L.trim));
      base.visible=p.rise>0;set(base,0,y,0,0,0,0);
      for(let i=0;i<3;i++){const b=i/3*TAU,r=.101,open=.92*p.claw;const m=claws[i];m.visible=p.rise>0;M.makeRotationY(-b);m.matrix.makeTranslation(0,y-.146,-r).multiply(new T.Matrix4().makeRotationX(-open+.02));m.matrix.premultiply(M);m.matrixWorldNeedsUpdate=true}
      const free=1-.55*exp(-p.spin*.2);for(const [i,m]of rings.entries()){m.visible=p.rise>.02;const a=p.spin*[1,-1.27,1.62][i];set(m,0,y,0,[.95,-.55,1.35][i]*free+a*[.62,.40,.5][i],a*.55,[.3,1.0,-.6][i]*free+a*[.2,.7,.44][i],'ZXY',mix(.55,1,clamp(p.rise)))}
      hand.position.set(...c);hand.scale.setScalar(p.core.size);hand.rotation.set(.12*sin(p.s*1.4),p.core.turn,0);hand.visible=!!held;
      const n=mix(.17,.155,p.rise);beam.position.y=-.34;beam.scale.set(.30,1.5,.30);beam.material.uniforms.k.value=p.beam*.86;beam.visible=p.beam>.01;
      heartbeam.position.y=-.34;heartbeam.scale.set(.052,1.6,.052);heartbeam.material.uniforms.k.value=p.s>=BEATS.engage?p.beam*1.02:0;heartbeam.visible=heartbeam.material.uniforms.k.value>.01;
      wave.visible=p.ring>0&&p.ring<1;wave.position.set(0,SEAT[1],0);wave.scale.setScalar(.12+1.15*out(0,1,p.ring));wave.material.uniforms.k.value=(1-p.ring)**1.4*.72;
      bolts.visible=p.bolts>.02;bolts.material.uniforms.k.value=p.bolts;bolts.material.uniforms.core.value.set(...c);
      flare.position.set(...c);flare.scale.setScalar(.13+.15*p.core.heat);flare.material.uniforms.tint.value.copy(U.hue.value).lerp(new T.Color(1,1,1),.25);flare.power(p.core.heat*.36);
      return n;
    }};
}

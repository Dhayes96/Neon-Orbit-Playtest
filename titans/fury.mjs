// Fury. How a giant's attack looks on its way to the ship: flame, beams, blows
// and the blast where they land. The fight hands over its own strike times and
// every pose here is a closed form of them, so contact is the strike itself.
// Nothing here can move, lengthen or decide a strike.
import {T,V,clamp,mix,ease,dataMap,noiseField,once} from './kit.mjs';

// ------------------------------------------------------------- choreography
// One weapon's share of an attack. wind: 0..1 drawn back. blow: 0..1 driven
// home, exactly 1 at the strike. Both leave and return to rest smoothly.
export function swing(act,lane,{draw=.62,snap=.13,rest=.44}={}){
 let wind=0,blow=0;
 if(act)for(const k of act.strikes){
  if(!k.aim||lane!=null&&!k.aim.includes(lane))continue;
  if(k.to>=0){
   const all=Math.min(draw,k.to+Math.max(0,k.age)),cut=Math.min(snap,all*.45);
   if(k.to<all&&k.to>cut)wind=Math.max(wind,ease(0,all-cut,all-k.to));
   else if(k.to<=cut){blow=Math.max(blow,(1-k.to/cut)**2.4);wind=1}   // held back until contact, so the blow leaves from there
  }else{ // a claw or a weight that has come down to stay stays down
   const age=-k.to-(k.hold&&(lane==null||k.holds.includes(lane))?k.hold:0);if(age<rest)blow=Math.max(blow,1-ease(0,rest,age));
  }
 }
 return {wind,blow,pose:blow-wind*(1-blow)};
}
// 0..1 over the whole gathering of the attack, from its call to its first strike.
export const gather=act=>{const k=act?.strikes.find(k=>!k.done);return k?ease(0,1,1-clamp(k.to/Math.max(.2,k.to+Math.max(0,act.call)))):0};
// The strike being delivered now.
export const now=act=>act?.strikes.find(k=>!k.done)||null;

// ------------------------------------------------------------------- effects
const SEG=26;
const strip=()=>{const p=[],i=[];for(let k=0;k<=SEG;k++)for(const s of[-1,1])p.push(k/SEG,s,0);for(let k=0;k<SEG;k++){const a=k*2;i.push(a,a+1,a+2,a+2,a+1,a+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i);return g};
const smoke=()=>once('fury',()=>{const n=256,a=noiseField(n,6,6,17),b=noiseField(n,18,4,29,true);return dataMap(n,(x,y,i)=>[a[i],b[i],a[(i+n*77+31)%(n*n)]])});
const ribbon=`uniform vec3 a,b;uniform vec2 w;uniform float bend;varying vec2 p;varying float run;
 void main(){float s=position.x;vec3 A=(viewMatrix*vec4(a,1.)).xyz,B=(viewMatrix*vec4(b,1.)).xyz,d=B-A;run=length(d);
  vec3 q=A+d*s;q.y+=bend*4.*s*(1.-s);vec3 t=normalize(d+vec3(0.,bend*4.*(1.-2.*s),0.));vec3 side=normalize(cross(t,-normalize(q)));
  q+=side*position.y*mix(w.x,w.y,s);p=vec2(s,position.y);gl_Position=projectionMatrix*vec4(q,1.);}`;
const over={transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
const lin=c=>new T.Color(c).convertLinearToSRGB();

export function createFury(){
 const group=new T.Group();group.frustumCulled=false;let time=0;
 const pool=(n,make)=>{const list=Array.from({length:n},()=>{const m=make();m.visible=false;m.frustumCulled=false;group.add(m);return m});let i=0;
  return {next(){const m=list[i++%n];m.visible=true;return m},clear(){for(let k=i;k<n;k++)list[k].visible=false;i=0},hide(){list.forEach(m=>m.visible=false);i=0}}};
 const tape=strip();
 // Fire: opaque at the heart, additive at the tongues, eaten by its own noise.
 const flames=pool(5,()=>{const m=new T.Mesh(tape,new T.ShaderMaterial({...over,vertexShader:ribbon,uniforms:{a:{value:V()},b:{value:V()},w:{value:new T.Vector2()},bend:{value:0},map:{value:smoke()},time:{value:0},head:{value:1},tail:{value:0},power:{value:1},seed:{value:0},hot:{value:new T.Color()},mid:{value:new T.Color()},edge:{value:new T.Color()}},
  fragmentShader:`varying vec2 p;varying float run;uniform sampler2D map;uniform float time,head,tail,power,seed;uniform vec3 hot,mid,edge;
   void main(){float s=p.x,l=s*run*.045,e=abs(p.y);
    vec3 n=texture2D(map,vec2(l-time*1.9+seed,p.y*.21+seed*3.)).rgb,m=texture2D(map,vec2(l*2.3-time*3.1,p.y*.46-seed)).rgb;
    float k=n.r*.62+m.g*.30+m.r*.22;                       // about .57 on average
    float body=1.-e*e*1.02;float d=body*1.45-.62+(k-.52)*1.9*(.35+e);
    float tip=smoothstep(head+.015,head-.16-.10*(k-.5),s+(e*e)*.07),root=smoothstep(tail-.02,tail+.15,s-(1.-e)*.03);
    d=d*tip*root-(1.-tip*root)*.35;
    float v=clamp(d,0.,1.2);vec3 c=mix(edge,mid,smoothstep(.04,.46,v));c=mix(c,hot,smoothstep(.44,.94,v));
    float a=smoothstep(.0,.30,v)*power;gl_FragColor=vec4(c*a*(.92+.35*v),a*smoothstep(.12,.62,v)*.93);}`}));m.renderOrder=40;return m});
 const beams=pool(5,()=>{const m=new T.Mesh(tape,new T.ShaderMaterial({...over,vertexShader:ribbon,uniforms:{a:{value:V()},b:{value:V()},w:{value:new T.Vector2()},bend:{value:0},map:{value:smoke()},time:{value:0},head:{value:1},tail:{value:0},power:{value:1},tint:{value:new T.Color()},core:{value:.3}},
  fragmentShader:`varying vec2 p;varying float run;uniform sampler2D map;uniform float time,head,tail,power,core;uniform vec3 tint;
   void main(){float e=abs(p.y),n=texture2D(map,vec2(p.x*run*.06-time*4.,p.y*.3)).g;
    float hot=core<.02?0.:smoothstep(core,core*.4,e*(1.+.22*(n-.5))),sleeve=exp(-e*e*4.2)*(.60+.60*n)*(1.-e);
    float cut=smoothstep(head+.01,head-.03,p.x)*smoothstep(tail-.01,tail+.05,p.x);
    vec3 c=tint*sleeve*1.05+mix(tint,vec3(1.),.74)*hot;float a=power*cut;gl_FragColor=vec4(c*a,clamp(hot*.95+sleeve*.42,0.,1.)*a);}`}));m.renderOrder=41;return m});
 // Where it lands: a thrown bloom and one ring, gone in under half a second.
 const card=new T.PlaneGeometry(2,2);
 const blasts=pool(4,()=>{const m=new T.Mesh(card,new T.ShaderMaterial({...over,uniforms:{at:{value:V()},size:{value:1},k:{value:0},power:{value:1},map:{value:smoke()},tint:{value:new T.Color()},spin:{value:0}},
  vertexShader:'uniform vec3 at;uniform float size;varying vec2 p;void main(){p=position.xy;vec4 v=viewMatrix*vec4(at,1.);v.xy+=position.xy*size;gl_Position=projectionMatrix*v;}',
  fragmentShader:`varying vec2 p;uniform sampler2D map;uniform float k,power,spin;uniform vec3 tint;
   void main(){float r=length(p);if(r>1.)discard;float a=atan(p.y,p.x),q=1.-pow(1.-k,2.6);
    float n=texture2D(map,vec2(a*.4775+spin,r*.22-k*.35)).g,m=texture2D(map,vec2(a*.9549+spin*2.,r*.1)).r;
    float reach=.30+.62*q,ray=smoothstep(reach*(.35+1.05*n),0.,r)*pow(1.-k,1.25);
    float ring=exp(-pow((r-.12-.80*q)*mix(26.,13.,k),2.))*pow(1.-k,1.7)*(.55+.8*m);
    vec3 c=mix(tint,vec3(1.),clamp(ray*1.25-.38,0.,.86))*ray*1.2+tint*ring*1.1;gl_FragColor=vec4(c*power,clamp(ray,0.,1.)*.55*power);}`}));m.renderOrder=42;return m});
 const glows=pool(6,()=>{const m=new T.Mesh(card,new T.ShaderMaterial({...over,uniforms:{at:{value:V()},size:{value:1},power:{value:1},tint:{value:new T.Color()}},
  vertexShader:'uniform vec3 at;uniform float size;varying vec2 p;void main(){p=position.xy;vec4 v=viewMatrix*vec4(at,1.);v.xy+=position.xy*size;gl_Position=projectionMatrix*v;}',
  fragmentShader:'varying vec2 p;uniform float power;uniform vec3 tint;void main(){float d=max(0.,1.-length(p)),g=d*d*d;gl_FragColor=vec4((tint*g+vec3(g*g*g*.7))*power,0.);}'}));m.renderOrder=43;return m});
 const all=[flames,beams,blasts,glows],memo=new Map(),tint=c=>{if(c.isColor)return c;let q=memo.get(c);if(!q)memo.set(c,q=lin(c));return q};
 const api={group,
  begin(t){time=t},
  end(){all.forEach(p=>p.clear())},
  hide(){all.forEach(p=>p.hide())},
  flame(a,b,{w0=.2,w1=1,head=1,tail=0,power=1,seed=0,bend=0,hot=0xfff3c0,mid=0xff8a1e,edge=0xd81e08}={}){if(power<.01||head<=tail)return;const u=flames.next().material.uniforms;u.a.value.copy(a);u.b.value.copy(b);u.w.value.set(w0,w1);u.head.value=head;u.tail.value=tail;u.power.value=power;u.seed.value=seed;u.bend.value=bend;u.time.value=time%512;u.hot.value.copy(tint(hot));u.mid.value.copy(tint(mid));u.edge.value.copy(tint(edge))},
  beam(a,b,{w0=.1,w1=.6,head=1,tail=0,power=1,color=0xff6a3d,core=.3,bend=0}={}){if(power<.01||head<=tail)return;const u=beams.next().material.uniforms;u.a.value.copy(a);u.b.value.copy(b);u.w.value.set(w0,w1);u.head.value=head;u.tail.value=tail;u.power.value=power;u.core.value=core;u.bend.value=bend;u.time.value=time%512;u.tint.value.copy(tint(color))},
  blast(at,{size=2.2,k=0,power=1,color=0xff7a2a,spin=0}={}){if(k>=1||k<0||power<.01)return;const u=blasts.next().material.uniforms;u.at.value.copy(at);u.size.value=size;u.k.value=k;u.power.value=power;u.spin.value=spin;u.tint.value.copy(tint(color))},
  glow(at,{size=1,power=1,color=0xffa040}={}){if(power<.01)return;const u=glows.next().material.uniforms;u.at.value.copy(at);u.size.value=size;u.power.value=power;u.tint.value.copy(tint(color))},
  dispose(){tape.dispose();card.dispose();group.children.forEach(m=>m.material.dispose())}};
 return api;
}
// Landings shared by every giant: the blast on each lane it has just struck.
// Kept inside its own lane: the next warning may already be up beside it.
export function land(s,{color=0xff7a2a,size=2.3,life=.34,power=1}={}){
 size=Math.min(size*.84,s.act?s.act.size*2.25:size);
 if(s.act)for(const k of s.act.strikes)if(k.aim&&k.to<=0&&-k.to<life)for(const i of k.aim)s.fury.blast(s.act.at[i],{size,k:-k.to/life,color,power,spin:i*.37+k.i*.21});
}
// A joint that reaches: two bones from a to b with the elbow pushed toward `pole`.
const D=V(),X=V();
export function elbow(a,b,l1,l2,pole,out){
 D.copy(b).sub(a);let d=D.length();const max=(l1+l2)*.9995,min=Math.abs(l1-l2)*1.02;
 if(d>max){b.copy(a).addScaledVector(D,max/d);d=max}else if(d<min){d=min}
 D.normalize();const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x));
 X.copy(pole).addScaledVector(D,-pole.dot(D)).normalize();
 return out.copy(a).addScaledVector(D,x).addScaledVector(X,h);
}
export {V,clamp,mix,ease};
// Let a mounted part leave its seat. `at` and `dir` are in the giant's own
// space (dir is where the part's +y should point), k is how far it has gone.
const LP=V(),LQ=new T.Quaternion(),PQ=new T.Quaternion(),BQ=new T.Quaternion(),LX=V(),LZ=V(),LM=new T.Matrix4();
export function release(boss,o,at,dir,k,size=1){
 if(k<=0)return;const seat=o.parent;seat.updateWorldMatrix(true,false);
 LP.copy(at).applyMatrix4(boss.matrixWorld);seat.worldToLocal(LP);
 LZ.set(0,0,1).addScaledVector(dir,-dir.z).normalize();LX.copy(dir).cross(LZ).normalize();LQ.setFromRotationMatrix(LM.makeBasis(LX,dir,LZ));
 boss.getWorldQuaternion(BQ);seat.getWorldQuaternion(PQ);LQ.premultiply(BQ).premultiply(PQ.invert());
 o.position.lerp(LP,k);o.quaternion.slerp(LQ,Math.min(1,k*1.4));if(size!==1)o.scale.multiplyScalar(mix(1,size,k));
}
export const DOWN=V(0,-1,0);

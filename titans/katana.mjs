// THE BLADE. Kagero carries it. Whoever beats Kagero does too: it circles the
// ship and turns an attack aside. One unit is the length of the blade. It stands
// on its guard: the edge faces +x, the point is up, and the script cut into the
// steel is the same one that runs round the Relic.
import {T,V,PI,TAU,clamp,mix,hex,Forge,rest,noiseField,dataMap,once} from './kit.mjs';
import {script,lamp} from './relic.mjs';

const BACK=u=>-.105*Math.pow(u,1.8),WIDE=u=>mix(.104,.084,u),DEEP=u=>mix(.0150,.0112,u);              // how far it bends back, how broad, how thick
// The cross-section, from the edge (+.5) to the spine (-.5): the bevel, the ridge, and the long groove the letters are cut in.
const X=[.5,.20,-.08,-.115,-.165,-.375,-.420,-.455,-.5,-.455,-.420,-.375,-.165,-.115,-.08,.20],Z=[0,.60,1,1,.50,.46,.94,.88,0,-.88,-.94,-.46,-.50,-1,-1,-.60];
const LETTERS=30;
// Folded steel, polished in two finishes: grain like water in the flat, a bright mist where the hard edge begins,
// and the script running down its groove with the light coming up out of the cuts.
export function bladeSteel(env,{ink=0x49dcff,edge=0xdff8ff,shine=1.9,tone=0xa4b0c0,seed=5}={}){
 const u={ink:{value:hex(ink).convertLinearToSRGB()},rim:{value:hex(edge).convertLinearToSRGB()},lit:{value:1},run:{value:0},keen:{value:.5},runes:{value:script(LETTERS,seed)}};
 const m=new T.MeshStandardMaterial({color:tone,metalness:1,roughness:.2,envMap:env,envMapIntensity:shine,fog:false});
 m.userData.u=u;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u);
  s.vertexShader='varying vec3 vB;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvB=position;');
  s.fragmentShader='varying vec3 vB;uniform vec3 ink,rim;uniform float lit,run,keen;uniform sampler2D runes;\nfloat kh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float kn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kh(i),kh(i+vec2(1.,0.)),f.x),mix(kh(i+vec2(0.,1.)),kh(i+vec2(1.,1.)),f.x),f.y);}\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
    float bu=clamp(vB.y,0.,1.),bw=mix(.104,.084,bu),bs=(vB.x+.105*pow(bu,1.8))/bw;                       // -.5 the spine, +.5 the edge
    float temper=.235+.030*sin(bu*47.)+.022*sin(bu*113.+1.7)+.050*(kn(vec2(bu*64.,3.))-.5),hard=smoothstep(temper-.010,temper+.030,bs),haze=exp(-pow((bs-temper)/.028,2.));
    float wood=kn(vec2(bu*34.,bs*7.+kn(vec2(bu*9.,1.))*3.)),fold=abs(fract(wood*5.+kn(vec2(bu*160.,bs*30.))*.35)-.5)*2.,fine=kn(vec2(bu*900.,bs*70.));
    diffuseColor.rgb*=mix(.44+.16*fold+.07*fine,1.18,hard)+haze*.42;
    float groove=smoothstep(-.395,-.375,bs)*smoothstep(-.145,-.165,bs);diffuseColor.rgb*=mix(1.,.30,groove);
    vec2 rq=vec2(bu*1.02,1.-(bs+.375)/.21);vec2 rt=texture2D(runes,rq).rg*groove*step(.030,bu)*smoothstep(.905,.880,bu);
    float wave=.60+.40*pow(.5+.5*sin(bu*8.-run*3.),3.);`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(.15+.10*fold,.34,hard)+.05*fine+groove*.12;')
   .replace('#include <opaque_fragment>',`
    outgoingLight=outgoingLight*(1.-rt.r*.9)+(ink*(rt.r*2.3+rt.g*.85+groove*.10)+vec3(1.)*rt.r*rt.r*.85)*lit*wave;
    outgoingLight+=mix(ink,rim,.62)*(smoothstep(.40,.50,bs)*1.15+haze*.10)*keen;
    #include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=>'runeblade';
 return m;
}
export function bladeGeometry(steps=46){
 const f=new Forge(1),rings=[],at=u=>{const p=Math.max(0,(u-.925)/.075),k=p>0?Math.sqrt(Math.max(0,1-Math.pow(p,1.7))):1,c=BACK(u),w=WIDE(u),t=DEEP(u)*Math.pow(Math.max(.02,k),.7);
  // the point: the edge sweeps up to meet the spine
  return X.map((x,i)=>V(c+w*(-.5+(x+.5)*Math.max(.02,k)),u,t*Z[i]))};
 for(let i=0;i<=steps;i++)rings.push(at(.925*i/steps));for(let i=1;i<=12;i++)rings.push(at(.925+.075*(1-Math.pow(1-i/12,1.6))));
 f.loft(rings.map(r=>r.slice().reverse()),{capA:true,capB:true});return f.geometry();
}
const oval=(rx,rz,y,n=16)=>Array.from({length:n},(_,i)=>{const a=i/n*TAU;return V(Math.sin(a)*rx,y,Math.cos(a)*rz)});
// Everything below the steel. The guard is a small saucer; its lamps and its rim are a mesh of their own (`lampGeometry`).
const GUARD=.142;
export function hiltGeometry({cord=0x14161e,skin=0x2a4a58,gold=0xe6bd74,iron=0x262a36,steel=0x8a94a6}={}){
 const f=new Forge(1.5),G=hex(gold),I=hex(iron),S=hex(steel),R=GUARD;
 f.loft([oval(.058,.022,-.004,8),oval(.060,.024,.030,8),oval(.057,.021,.058,8)].map(r=>r.map(p=>V(p.x-.002,p.y,p.z))),{col:G});                 // the collar that holds the steel
 f.at(0,-.014,0);f.lathe([[.0001,-.021],[.30*R,-.020],[.52*R,-.0155],[.86*R,-.009],[.965*R,-.0045],[R,0],[.965*R,.0035],[.90*R,.0065],[.885*R,.0085],[.70*R,.0105],[.655*R,.0135],[.63*R,.0140],[.36*R,.0165],[.32*R,.0205],[.0001,.0205]],56,{smooth:false,col:i=>i===5||i===6?G:i===8||i===10?G:i===12?S:i%2?S:I});
 // plates let into its back: twelve, with a seam between
 for(let i=0;i<24;i++){const a=(i+.5)/24*TAU;f.at(Math.sin(a)*.50*R,-.001,Math.cos(a)*.50*R,0,a,0);f.box(0,0,0,.105*R,.0045,.17*R,{bevel:.0015,cap:i%2?S:I,side:I,lip:S})}
 f.at();f.loft([oval(.036,.029,-.062),oval(.039,.032,-.046),oval(.037,.030,-.030)],{col:G});
 f.loft([oval(.0275,.0215,-.412),oval(.0305,.0240,-.36),oval(.0290,.0225,-.22),oval(.0320,.0255,-.062)],{col:hex(skin)});
 // the cord: two of it, crossing all the way down, each a flat braid that lifts where it goes over
 const C=hex(cord),n=10,H=.330/n;
 for(let i=0;i<n;i++)for(const s of[-1,1])for(const face of[1,-1])for(const e of[-1,1]){
  const y=-.068-(i+.5)*H;f.at(e*.0040,y+e*s*.0040,face*(.0262+(s>0?.0022:0)),0,face<0?PI:0,s*.66);f.box(0,0,0,.0062,H*1.34,.0062,{bevel:.0022,cap:C,side:C.clone().multiplyScalar(.6),lip:C.clone().multiplyScalar(1.9)})}
 for(let i=0;i<=n;i++)for(const s of[-1,1]){f.at(s*.0296,-.068-i*H,0,0,s*PI/2,0);f.box(0,0,0,.030,.0125,.0052,{bevel:.0025,cap:C,side:C.clone().multiplyScalar(.6),lip:C.clone().multiplyScalar(1.9)})}
 for(const face of[1,-1]){f.at(0,-.205-face*.02,face*.0300,0,face<0?PI:0,.10);f.extrude([[-.0075,-.040],[.0075,-.040],[.010,0],[.0055,.040],[-.0055,.040],[-.010,0]],-.004,.0045,{bevel:.0022,cap:G,lip:G,side:G})}
 f.at();f.loft([oval(.012,.010,-.452),oval(.031,.0255,-.444),oval(.0345,.0285,-.425),oval(.0325,.0270,-.398)],{col:G});f.at(0,-.426,0,0,0,0);f.lathe([[.0330,-.004],[.0365,0],[.0330,.004]],20,{smooth:false,col:S});
 return f.geometry();
}
// Twelve lamps under the rim, a ring of light round it, one seam in the pommel.
export function lampGeometry(low=false){
 const f=new Forge(1),R=GUARD,W=hex(0xffffff);
 for(const [y,s]of[[-.0060,1],[-.0215,-1]])for(let i=0;i<12;i++){const a=i/12*TAU;f.at(Math.sin(a)*.79*R,y,Math.cos(a)*.79*R);f.lathe(s>0?[[.052*R,-.0002],[.046*R,.0040],[.0001,.0052]]:[[.0001,.0050],[.046*R,.0062],[.052*R,.0102]],low?7:12,{smooth:true,col:W})}
 f.at(0,-.014,0);f.lathe([[R*1.000,-.0042],[R*1.026,-.0026],[R*1.032,0],[R*1.026,.0026],[R*1.000,.0036]],low?40:64,{smooth:true,col:W});
 return f.geometry();
}
// A sword guard on its own, a hand across: four lobes, a broken ring raised on it, the slot for the blade.
export function guardGeometry(R=.60,{gold=0xffd28a,iron=0x2c2e3a}={}){
 const f=new Forge(1.6),n=72,lobe=(k,flip)=>Array.from({length:n},(_,i)=>{const a=(flip?-1:1)*i/n*TAU,q=R*k*(1+.085*Math.cos(4*a));return [Math.cos(a)*q,Math.sin(a)*q]}),I=hex(iron),G=hex(gold);
 f.frame(lobe(1),lobe(.80),-.050,.045,{bevel:.016,backBevel:.014,cap:G,lip:0xfff0cc,side:0x5a3c1c,wall:0x3a2410});
 f.extrude(lobe(.82),-.026,.020,{bevel:.008,backBevel:.008,cap:I,lip:G,side:I.clone().multiplyScalar(.5)});
 for(const z of[1,-1])for(let i=0;i<40;i++){const a=.75+i/40*(TAU-1.15),b=a+(TAU-1.15)/40*1.02,p=(q,x)=>[Math.cos(x)*q*R,Math.sin(x)*q*R],Q=z>0?[p(.52,a),p(.62,a),p(.62,b),p(.52,b)]:[p(.52,b),p(.62,b),p(.62,a),p(.52,a)];f.extrude(ccw4(Q),z>0?.018:-.046,z>0?.046:-.024,{cap:G,lip:0xfff0cc,side:0x6a4a20})}
 return f.geometry();
}
const ccw4=p=>{let s=0;for(let i=0;i<p.length;i++){const [a,b]=p[i],[c,d]=p[(i+1)%p.length];s+=a*d-c*b}return s<0?p.slice().reverse():p};
// The scabbard follows the same curve.
export function sheathGeometry({lacquer=0x121218,gold=0xe0b468,cord=0x7a1024}={}){
 const f=new Forge(1.5),rings=[],L=hex(lacquer),G=hex(gold),C=hex(cord),n=26;
 for(let i=0;i<=n;i++){const u=i/n*1.06,c=BACK(Math.min(1.06,u)),k=i===n?.72:1;rings.push(oval(.060*k,.027*k,u,12).map(p=>V(p.x+c,p.y,p.z)))}
 f.loft(rings,{col:(r,i)=>r<1||r>=n-2?G:r===5||r===6?C:L});return f.geometry();
}
// The whole weapon. `metal` dresses the hilt.
export async function createKatana({env,metal,ink=0x49dcff,edge,shine,...o}={}){
 const g=new T.Group(),steel=bladeSteel(env,{ink,edge,shine,...o}),blade=new T.Mesh(once('runeblade',()=>[bladeGeometry()])[0],steel);await rest();
 const hilt=new T.Mesh(once('runehilt',()=>[hiltGeometry()])[0],metal),glow=lamp(ink,1.5),lamps=new T.Mesh(once('runelamps',()=>[lampGeometry()])[0],glow);g.add(blade,hilt,lamps);
 const u=steel.userData.u;
 return {group:g,blade,hilt,lamps,steel,light(v,keen=.5){u.lit.value=v;u.keen.value=keen;glow.userData.power(.35+.65*Math.min(1.6,v))},tick(t){u.run.value=t}};
}
export const along=(u,out=V())=>out.set(BACK(u),u,0);
// The groove on both sides of the blade as a strip of its own, for a sword that is only light.
export const grooveGeometry=()=>once('groove',()=>{const p=[],u=[],ix=[],n=40;for(const z of[1,-1]){const k0=p.length/3;for(let i=0;i<=n;i++){const t=mix(.03,.88,i/n),c=BACK(t),w=WIDE(t);for(const [x,v]of[[-.375,1],[-.165,0]]){p.push(c+w*x,t,z*DEEP(t)*1.02);u.push(t*1.02,v)}if(i<n){const k=k0+i*2;ix.push(k,k+1,k+3,k,k+3,k+2)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return [g]})[0];
export const steelGeometry=()=>once('runeblade',()=>[bladeGeometry()])[0],gripGeometry=()=>once('runehilt',()=>[hiltGeometry()])[0],glowGeometry=()=>once('runelamps',()=>[lampGeometry()])[0];
// ------------------------------------------------------------- a brush stroke
// Dry bristle, and the weave of torn silk: the same two fields of noise.
export const weave=()=>once('silk',()=>{const n=256,x=noiseField(n,10,5,71),y=noiseField(n,26,4,33);return dataMap(n,(i,j,k)=>[clamp((x[k]-.28)*2.2),y[k],0])});
export const WEAVE=[['n',256,10,5,71],['n',256,26,4,33]];
// The circle behind it was drawn in one breath and cut in one stroke.
export function circle({red=0xff2a4c,pale=0xdfe9ff}={}){
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{map:{value:weave()},t:{value:0},k:{value:0},power:{value:1},hot:{value:0},red:{value:hex(red).convertLinearToSRGB()},pale:{value:hex(pale).convertLinearToSRGB()},gap:{value:.05}},
  vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform sampler2D map;uniform float t,k,power,hot,gap;uniform vec3 red,pale;
   void main(){vec2 d=normalize(vec2(.62,1.)),n=vec2(-d.y,d.x);float s=dot(p,n);float side=s>0.?1.:-1.;
    if(abs(s)<gap*.5)discard;vec2 q=p-n*side*gap*.5-d*side*gap*1.35;             // the two halves have slid
    float r=length(q),a=atan(q.y,q.x)/6.28318+.5;a=fract(a+.18);
    float drawn=smoothstep(k*1.06,k*1.06-.05,a);
    float w=mix(.165,.075,pow(a,.8))*(.85+.3*texture2D(map,vec2(a*1.3,.2)).r);
    float e=(r-1.)/w,dry=texture2D(map,vec2(a*2.1+.1,r*3.1)).r,hair=texture2D(map,vec2(a*.9,r*9.)).g;
    float body=smoothstep(1.,.55,abs(e+.12*(dry-.5)));float bare=smoothstep(.22+.50*a,.55+.50*a,dry*.55+hair*.62);
    float ink=body*mix(1.,bare,.35+.65*smoothstep(.25,.95,a))*drawn;
    float blade=exp(-pow((abs(s)-gap*.5)/.020,2.))*body;
    vec3 c=mix(red,pale,clamp(.10+.55*pow(max(0.,1.-abs(e)),3.)*(1.-a)+hot*.6,0.,1.))*ink*(.75+.7*hot)+mix(red,vec3(1.),.6)*blade*1.4;
    c+=red*exp(-abs(e)*1.3)*.13*drawn;gl_FragColor=vec4(c*power,1.);}`});
 const o=new T.Mesh(new T.PlaneGeometry(2.7,2.7),m);o.renderOrder=6;o.u=m.uniforms;return o;
}

// THE BLADE. Kagero carries it. Whoever beats Kagero does too: it circles the
// ship and turns an attack aside. One unit is the length of the blade. It stands
// on its guard: the edge faces +x, the point is up, and the script cut into the
// steel is the same one that runs round the Relic.
import {T,V,PI,TAU,clamp,mix,hex,Forge,rest,noiseField,dataMap,once} from './kit.mjs';

const BACK=u=>-.098*u*u,WIDE=u=>mix(.092,.070,u);              // how far it bends back, how broad it is
const WRITING=`
 float kHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float kLetter(vec2 q,float id){
  float d=9.;for(int i=0;i<4;i++){float j=float(i);vec2 a=floor(vec2(kHash(vec2(id,j)),kHash(vec2(id,j+9.)))*3.)-1.,b=floor(vec2(kHash(vec2(id+4.,j)),kHash(vec2(id+7.,j+3.)))*3.)-1.;a*=vec2(.24,.33);b*=vec2(.24,.33);vec2 e=b-a,w=q-a;float k=clamp(dot(w,e)/max(dot(e,e),1e-4),0.,1.);d=min(d,length(w-e*k));}
  return min(d,abs(length(q-vec2(0.,(kHash(vec2(id,21.))-.5)*.3))-.10));}`;
// Folded steel, polished in two finishes, with the light coming up out of the cuts.
export function bladeSteel(env,{ink=0x49dcff,edge=0xdff8ff,shine=1.7,letters=11,cut=.0034,tone=0x9aa6b6}={}){
 const u={ink:{value:hex(ink).convertLinearToSRGB()},rim:{value:hex(edge).convertLinearToSRGB()},lit:{value:1},run:{value:0},keen:{value:.5}};
 const m=new T.MeshStandardMaterial({color:tone,metalness:1,roughness:.2,envMap:env,envMapIntensity:shine,fog:false});
 m.userData.u=u;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u);
  s.vertexShader='varying vec3 vB;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvB=position;');
  s.fragmentShader='varying vec3 vB;uniform vec3 ink,rim;uniform float lit,run,keen;\n'+WRITING+'\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
    float bu=clamp(vB.y,0.,1.),bw=mix(.092,.070,bu),bs=(vB.x+.098*bu*bu)/bw;
    float temper=.33+.030*sin(bu*61.)+.022*sin(bu*143.+1.7)+.018*sin(bu*331.+.4),hard=smoothstep(temper-.018,temper+.03,bs);
    float grain=.5+.5*sin(bu*240.+sin(bs*31.+bu*17.)*3.);
    diffuseColor.rgb*=mix(.60+.08*grain,1.25,hard);
    // the script: one letter after another, from the guard towards the point
    float cell=bu*${letters.toFixed(1)},cid=floor(cell)+11.;vec2 lq=vec2((bs-.085)*1.10,(fract(cell)-.5)*1.30);
    float ld=kLetter(lq,cid)*bw,lw=fwidth(vB.x)+fwidth(vB.y)*.5+1e-5,inside=step(.025,bu)*step(bu,.90);
    float cutIn=(1.-smoothstep(${cut.toFixed(4)},${cut.toFixed(4)}+lw*1.1,ld))*inside,soft=exp(-ld*150.)*inside;
    float wave=.55+.45*pow(.5+.5*sin(bu*9.-run*3.2),3.);
    diffuseColor.rgb*=1.-.8*cutIn;`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(.13,.36,hard)+.03*grain;')
   .replace('#include <opaque_fragment>',`
    outgoingLight=outgoingLight*(1.-cutIn)+(ink*(cutIn*2.1+soft*.95)+vec3(.45,.22,1.)*exp(-ld*60.)*inside*.22)*lit*wave*step(.004,lit);
    outgoingLight+=mix(ink,rim,.6)*smoothstep(.50,.62,bs)*keen;
    #include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=>'katana'+letters+cut;
 return m;
}
export function bladeGeometry(steps=44){
 const f=new Forge(1),rings=[];
 for(let i=0;i<=steps;i++){
  const u=i/steps,c=BACK(u),w=WIDE(u),t=mix(.0135,.0085,u),p=Math.max(0,(u-.925)/.075),e=mix(.62,-.40,p>=1?1:1-Math.sqrt(1-p*p)),k=1-.93*p**3;
  const X=q=>c+w*q;
  rings.push([V(X(Math.min(-.06,e-.04)),u,t*k),V(X(e),u,0),V(X(Math.min(-.06,e-.04)),u,-t*k),V(X(-.36),u,-t*.62*k),V(X(-.44),u,0),V(X(-.36),u,t*.62*k)]);
 }
 f.loft(rings,{capA:true,capB:true});return f.geometry();
}
const oval=(rx,rz,y,n=14)=>Array.from({length:n},(_,i)=>{const a=i/n*TAU;return V(Math.sin(a)*rx,y,Math.cos(a)*rz)});
// Everything below the steel: collar, guard, grip, pommel.
export function hiltGeometry({cord=0x7a1024,skin=0xb8a892,gold=0xe0b468,iron=0x1c1e26}={}){
 const f=new Forge(1.5),G=hex(gold),I=hex(iron);
 f.loft([oval(.050,.019,-.004,4),oval(.051,.020,.052,4)].map(r=>r.map(p=>V(p.x+.008,p.y,p.z))),{col:G});                 // the collar that holds the steel
 // the guard: a four-lobed plate, a broken ring raised on it
 const lobe=(r,n=56)=>Array.from({length:n},(_,i)=>{const a=i/n*TAU,k=r*(1+.075*Math.cos(4*a));return [Math.cos(a)*k,Math.sin(a)*k*.94]});
 f.at(0,-.012,0,-PI/2,0,0);f.extrude(lobe(.112),-.010,.010,{bevel:.0035,backBevel:.0035,cap:I,lip:G,side:I.clone().multiplyScalar(.6)});
 for(const z of[.0102,-.0102])for(let i=0;i<26;i++){const a=.55+i/26*(TAU-1.05),b=a+TAU/26*.9,q=(r,x)=>[Math.cos(x)*r,Math.sin(x)*r*.94];f.extrude([q(.072,a),q(.083,a),q(.083,b),q(.072,b)],Math.min(z,z*1.42),Math.max(z,z*1.42),{cap:G,side:G})}
 f.at();
 f.loft([oval(.034,.027,-.052),oval(.036,.029,-.022)],{col:G});
 f.loft([oval(.026,.020,-.392),oval(.030,.023,-.36),oval(.0285,.022,-.21),oval(.0315,.025,-.052)],{col:hex(skin)});
 // the cord crosses over itself all the way down
 const C=hex(cord),n=9,H=.30/n;
 for(let i=0;i<n;i++)for(const s of[-1,1])for(const face of[1,-1]){
  const y=-.060-(i+.5)*H;f.at(0,y,face*.0235,0,face<0?PI:0,s*.62);f.box(0,0,0,.0125,H*1.28,.0085,{bevel:.0035,cap:C,side:C.clone().multiplyScalar(.6),lip:C.clone().multiplyScalar(1.7)});
 }
 for(let i=0;i<=n;i++)for(const s of[-1,1]){f.at(s*.0310,-.060-i*H,0,0,s*PI/2,0);f.box(0,0,0,.030,.011,.006,{bevel:.0025,cap:C,side:C.clone().multiplyScalar(.6)})}
 f.at(0,-.200,.0275);f.box(0,0,0,.013,.060,.006,{bevel:.003,cap:G,side:G});f.at(0,-.235,-.0275,0,PI,0);f.box(0,0,0,.013,.060,.006,{bevel:.003,cap:G,side:G});
 f.at();f.loft([oval(.012,.010,-.418),oval(.029,.023,-.408),oval(.031,.025,-.376)],{col:G});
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
 for(let i=0;i<=n;i++){const u=i/n*1.06,c=BACK(Math.min(1.06,u)),k=i===n?.72:1;rings.push(oval(.052*k,.024*k,u,12).map(p=>V(p.x+c+.006,p.y,p.z)))}
 f.loft(rings,{col:(r,i)=>r<1||r>=n-2?G:r===5||r===6?C:L});return f.geometry();
}
// The whole weapon. `metal` dresses the hilt.
export async function createKatana({env,metal,ink,edge,shine,...o}={}){
 const g=new T.Group(),steel=bladeSteel(env,{ink,edge,shine,...o}),blade=new T.Mesh(bladeGeometry(),steel);await rest();
 const hilt=new T.Mesh(hiltGeometry(),metal);g.add(blade,hilt);
 const u=steel.userData.u;
 return {group:g,blade,hilt,steel,light(v,keen=.5){u.lit.value=v;u.keen.value=keen},tick(t){u.run.value=t}};
}
export const along=(u,out=V())=>out.set(BACK(u),u,0);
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

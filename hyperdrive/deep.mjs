// Open space. What lies past the last guardian: no ground, no gate, no one waiting.
// The whole sky turns very slowly about the ship, so there is always something new coming up.
import * as T from './vendor/three.module.min.js';
import {picture,dome,clear,motes} from './terra.mjs';

const A=Math.PI/180;
// where to look for it: degrees right of the first view, degrees up, and how wide it stands
const at=(az,el,r=1)=>new T.Vector3(Math.sin(az*A)*Math.cos(el*A),Math.sin(el*A),-Math.cos(az*A)*Math.cos(el*A)).multiplyScalar(r);
const FAR=10000;
//   picture, azimuth, elevation, half its width, turn, light, tint, squash
const SKY=[
 ['blue',-15,-26,25,.15,.56],['violet',-20,31,24,-.3,.40],['spiral',3.5,9.5,14.5,0,.72],
 ['edge',35,16,8,.55,.80],['blue',50,37,22,2.4,.34,[.8,.8,1.25]],
 ['violet',74,-32,29,1.9,.46],['wheel',71,16,7,.3,.66],
 ['pair',107,10,11,-.2,.80],['blue',122,-33,25,-1.2,.50,[.75,1.05,1.0]],
 ['spiral',146,19,6.5,1.7,.70,[1,.92,1.12],.62],['violet',165,-28,22,.7,.38,[1.15,.85,.8]],
 ['blue',186,32,30,.9,.46],['edge',180,6,5,-.9,.70],['wheel',206,17,5,1.4,.60,[.85,1,1.2],.55],
 ['wheel',229,11,13,-.5,.68,[1.05,.95,1.1]],['violet',243,-32,27,-1.7,.42],
 ['pair',268,20,7,1.3,.72],['blue',284,-24,24,3.5,.44,[1.0,.85,1.2]],
 ['spiral',302,13,11,-2.2,.70,[.92,1,1.1],.80],['violet',329,36,20,2.6,.30,[.8,.9,1.2]],
 ['edge',338,4,4,.2,.65],['blue',90,75,38,.4,.34],['violet',250,-75,38,1,.34]
];
const lens='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const plate=new T.PlaneGeometry(2,2);
function card([name,az,el,r,turn=0,gain=1,tint=[1,1,1],squash=1]){
 const m=new T.Mesh(plate,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{map:{value:picture('orb-'+name,{srgb:true,repeat:false})},k:{value:new T.Color(...tint).multiplyScalar(gain)}},
  vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D map;uniform vec3 k;varying vec2 p;void main(){gl_FragColor=vec4(texture2D(map,p).rgb*k,1.);'+lens+'}'}));
 const s=FAR*Math.tan(r*A);m.position.copy(at(az,el,FAR));m.lookAt(0,0,0);m.rotateZ(turn);m.scale.set(s,s*squash,s);m.renderOrder=-44;m.userData.gain=m.material.uniforms.k.value.clone();return m;
}
// Two kinds of star: the many, and the few near enough to flare in the glass.
function stars(n,big,px,clock){
 let s=big?90417:33871;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296),p=[],q=[],pole=at(27,53),v=new T.Vector3();
 while(q.length<n*2){
  v.set(r()*2-1,r()*2-1,r()*2-1);const l=v.length();if(l>1||l<.1)continue;v.divideScalar(l);
  const h=v.dot(pole);if(!big&&r()>.42+.58*Math.exp(-h*h*22))continue;                 // they crowd along the river of our own galaxy
  p.push(v.x*FAR,v.y*FAR,v.z*FAR);q.push(big?r()**3.2:r()**5,r());
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('q',new T.Float32BufferAttribute(q,2));
 const o=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock,px},
  vertexShader:`attribute vec2 q;uniform float clock,px;varying vec3 c;varying float w;void main(){
   float t=q.y;c=t<.62?mix(vec3(.62,.76,1.),vec3(1.),t/.62):t<.86?mix(vec3(1.,.97,.9),vec3(1.,.80,.50),(t-.62)/.24):mix(vec3(1.,.62,.38),vec3(.70,.60,1.),step(.93,t));
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);`+(big
   ?`c*=(.55+.9*q.x)*(.86+.14*sin(clock*(1.1+2.3*fract(q.y*17.))+q.y*90.));w=px*(9.+34.*q.x);gl_PointSize=w;}`
   :`c*=.20+1.0*q.x+.10*q.x*sin(clock*(.5+q.y)+q.y*70.);w=sqrt(px)*(1.35+2.1*q.x);gl_PointSize=w;}`),
  fragmentShader:big
   ?`varying vec3 c;varying float w;void main(){vec2 u=(gl_PointCoord-.5)*2.;float r=length(u);if(r>1.)discard;vec2 a=abs(u);float f=1.-r;
     float core=exp(-r*r*90.)*1.5,halo=exp(-r*7.5)*.26,thin=5.5/w;float ray=exp(-a.y/thin*1.1)*pow(max(0.,1.-a.x),3.2)+exp(-a.x/thin*1.1)*pow(max(0.,1.-a.y),3.2);
     gl_FragColor=vec4(mix(c,vec3(1.),core*.6)*(core+halo*f+ray*.42),1.);`+lens+`}`
   :`varying vec3 c;void main(){vec2 u=gl_PointCoord-.5;gl_FragColor=vec4(c*exp(-dot(u,u)*13.),1.);`+lens+`}`}));
 o.frustumCulled=false;o.renderOrder=big?-42:-46;return o;
}
// And past every star, other galaxies again, too far off to be more than a smudge.
function smudges(n,px){
 let s=5521;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296),p=[],q=[],v=new T.Vector3();
 while(q.length<n*4){v.set(r()*2-1,r()*2-1,r()*2-1);const l=v.length();if(l>1||l<.1)continue;v.multiplyScalar(FAR/l);p.push(v.x,v.y,v.z);q.push(r()**2.4,r()*3.1416,.16+.84*r(),r())}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('q',new T.Float32BufferAttribute(q,4));
 const o=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{px},
  vertexShader:`attribute vec4 q;uniform float px;varying vec3 c;varying vec3 e;void main(){c=mix(vec3(1.,.80,.60),vec3(.62,.76,1.),smoothstep(.3,.7,q.w))*(.20+.34*q.x);e=vec3(cos(q.y),sin(q.y),q.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=px*(6.+17.*q.x);}`,
  fragmentShader:`varying vec3 c,e;void main(){vec2 u=(gl_PointCoord-.5)*2.;u=vec2(u.x*e.x+u.y*e.y,(u.y*e.x-u.x*e.y)/e.z);float r=length(u);if(r>1.)discard;float a=atan(u.y,u.x),arm=.72+.28*cos(2.*a-7.*log(r+.08));gl_FragColor=vec4(c*(exp(-r*4.2)*arm+exp(-r*r*70.)*.9)*(1.-r),1.);`+lens+`}`}));
 o.frustumCulled=false;o.renderOrder=-45;return o;
}
// Now and then something burns across the dark.
function streak(){
 const m=new T.Mesh(plate,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{u:{value:0}},
  vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float u;varying vec2 p;void main(){float head=u*1.25,d=head-p.x;if(d<0.)discard;float y=abs(p.y-.5)*2.,w=mix(.10,.75,exp(-d*9.));float a=exp(-y*y/(w*w)*3.)*exp(-d*5.5)*smoothstep(0.,.18,u)*(1.-smoothstep(.62,1.,u));a+=exp(-(d*d*2600.+y*y*7.))*(1.-smoothstep(.6,.95,u))*1.6;gl_FragColor=vec4(mix(vec3(.42,.68,1.),vec3(1.),exp(-d*14.))*a,1.);${lens}}`}));
 m.renderOrder=-41;m.visible=false;let n=-1;
 return {mesh:m,put(t){
  const i=Math.floor(t/11.3),u=(t-i*11.3-2.6)/1.05;m.visible=u>0&&u<1;if(!m.visible)return;m.material.uniforms.u.value=u;
  if(i===n)return;n=i;const h=k=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
  m.position.copy(at(-10+20*h(1),2+24*h(2),FAR*.9));m.lookAt(0,0,0);m.rotateZ((h(3)<.5?-1:1)*(.35+.55*h(4))+(h(5)<.5?Math.PI:0));m.scale.set(1500+900*h(6),17,1);
 }};
}
export function createDeep(group,dials){
 const clock={value:0},px={value:1},air={u:{clock,shift:{value:new T.Vector3()}}},heavens=new T.Group(),still=new T.Group(),far=dome('deep',1.5),cards=SKY.map(card),fall=streak();
 const bright=stars(dials.lite?300:430,true,px,clock),many=stars(dials.lite?9000:19000,false,px,clock),size=new T.Vector2();
 bright.onBeforeRender=r=>{r.getDrawingBufferSize(size);const t=r.getRenderTarget();px.value=Math.max(.8,(t?t.height:size.y)/844)};
 heavens.add(far,many,smudges(230,px),...cards,bright);still.add(fall.mesh);group.add(heavens,still);
 // dust you can see you are moving by
 const dust=motes(group,air,{count:dials.lite?120:240,box:[90,70,240],drift:[0,.25,5.5],sway:.5,size:1.5,color:[.50,.72,1],color2:[1,.86,.74],gain:.50,flicker:.10});
 group.visible=false;const world=clear(group);
 const axis=at(24,83);let t0=null;
 function frame(travel,t,reduced){
  if(t0===null||t<t0)t0=t;const s=reduced?0:t-t0;clock.value=reduced?0:t;
  group.visible=world.ready;
  heavens.position.z=still.position.z=-travel;heavens.quaternion.setFromAxisAngle(axis,s*.0056);
  air.u.shift.value.set(0,0,travel);
  for(let i=0;i<cards.length;i++)cards[i].material.uniforms.k.value.copy(cards[i].userData.gain).multiplyScalar(1+.05*Math.sin(clock.value*.31+i*1.9));
  fall.mesh.visible=false;if(!reduced)fall.put(s);
  const [g,n]=air.air[0];g.setDrawRange(0,Math.round(n*Math.min(1,dials.parts/1.5)));
 }
 frame.rig=[0xa9bcf0,0x2b2452,1.15,0xeaf1ff,2.3,0x5f86ff,.95,0xb26cff,.75];
 frame.optics={hue:[1,1,1.01],lift:[0,0,0],punch:.10,sun:null};frame.world=world;
 frame.dispose=()=>{world.gone=true};
 return frame;
}

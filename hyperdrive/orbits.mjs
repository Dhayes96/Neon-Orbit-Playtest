// Inertial sky above each flight. Planets, the rings, and the debris belt are
// independent depth-tested objects. Nothing here is aligned to screen space.
import * as T from './vendor/three.module.min.js';
import {stars,rocks,sky} from './luna.mjs';
import {createRoute as warforge} from './warforge.mjs';
import {createRoute as blades} from './blades.mjs';
import {createRoute as glacier} from './glacier.mjs';
import {createRoute as cathedral} from './cathedral.mjs';

export const courses={
 hexatron:{build:warforge,title:'Hexatron • Warforge',accent:'#68e9ff',haze:0x466c87,room:0x244566,depth:.0063,aim:9},
 triarch:{build:blades,title:'Triarch • Blade Rift',accent:'#ff8055',haze:0x72525a,room:0x4d424c,depth:.0044,aim:43},
 vantaPrism:{build:glacier,title:'Vanta Prism • Vault',accent:'#bbabff',haze:0x5583aa,room:0x495b8a,depth:.006,aim:15},
 eclipseSovereign:{build:cathedral,title:'Eclipse • Cathedral',accent:'#ffd076',haze:0x966340,room:0x4e4156,depth:.0039,aim:24}
};
const bodyVertex=`
 varying vec3 n,ray; varying vec2 coord;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  n=mat3(modelMatrix)*normal;
  ray=cameraPosition-p.xyz;
  coord=uv;gl_Position=projectionMatrix*viewMatrix*p;
 }`;
const noise=`
 float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
  a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);
 }
 float field(vec2 p){
  vec2 i=floor(p),r=fract(p);r=r*r*(3.-2.*r);
  return mix(mix(hash(i),hash(i+vec2(1,0)),r.x),mix(hash(i+vec2(0,1)),hash(i+1.),r.x),r.y);
 }
 float fbm(vec2 p){
  float s=0.,a=.54;
  for(int j=0;j<5;j++){s+=a*field(p);p=mat2(1.72,1.13,-1.13,1.72)*p+vec2(6.3,9.1);a*=.51;}return s;
 }`;

// A black stellar disc eclipses a limb of moving incandescent filaments.
// The corona is contained in the same orbital plane even when looking aft.
function solarDisc(clock){
 const m=new T.Mesh(new T.PlaneGeometry(9360,9360),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{clock},vertexShader:bodyVertex,
  fragmentShader: `
  varying vec2 coord;uniform float clock;
  ${noise}
  void main(){
    vec2 p=(coord-.5)*4.5;
    float r=length(p),t=clock*.026;
    vec2 axis=p/max(.01,r);
    float h=dot(axis,vec2(.58,.813));
    float glow=clamp(.45+.65*h,0.,1.);
    float flicker=fbm(axis*13.4+vec2(t,-t)+p*4.);
    float d=max(0.,r-.989);
    float dust=fbm(5.*p+flicker*2.+vec2(t,t*.8));
    float corona=pow(max(0.,.89+dust-flicker),3.)*.65+.27;
    float edge=exp(-d*82.)+exp(-d*17.)*.65;
    float hair=abs(dust-.44-d*.32);
    float flame=corona*exp(-d*6.9)*(1.1+.8*exp(-hair*47.));
    vec3 fire=mix(vec3(.8,.27,.025),vec3(1.,.81,.36),clamp(edge*.98+.33*flame,0.,1.));
    float strength=(edge+.76*flame)*(.24+glow*1.46);
    vec3 col=fire*strength+vec3(.92,.52,.16)*dust*exp(-d*2.)*(.14+glow);
    col+=vec3(.7,.95,1.)*glow*exp(-d*109.);
    vec3 black=vec3(.012,.009,.017)+vec3(.29,.131,.037)*exp(-abs(r-1.)*4.)*glow;
    float face=smoothstep(.988,1.,r);
    gl_FragColor=vec4(mix(black,col,face),1.-face*smoothstep(.49,1.19,d));
  }`
 }));
 m.position.set(-185,1470,-8300);m.renderOrder=1;return m;
}
function satellite(id,clock){
 const blue=id==='hexatron',scar=id==='triarch';
 const tex=new T.TextureLoader().load(new URL(blue?'./luna-bands.webp':'./luna-highlands.webp',import.meta.url).href);
 tex.wrapS=T.RepeatWrapping;
 const m=new T.Mesh(new T.SphereGeometry(blue?2020:scar?1900:1190,84,56),new T.ShaderMaterial({
  uniforms:{skin:{value:tex},clock},vertexShader:bodyVertex,
  defines:{BLUE:blue?1:0,SCAR:scar?1:0},
  fragmentShader:`
  uniform sampler2D skin;uniform float clock;
  varying vec2 coord;varying vec3 n,ray;
  ${noise}
  void main(){
    vec3 norm=normalize(n);
    float facing=max(0.,dot(norm,normalize(ray)));
    float rim=pow(1.-min(facing,1.),3.);
    vec3 moon=texture2D(skin,coord).rgb;
    float sun=max(0.,dot(norm,normalize(vec3(.8,.49,-.35)))+.255);
    vec3 col=vec3(.016,.023,.051)+moon*.124;
    #if BLUE==1
    float f=moon.g*.69+.28*moon.b;
    float wisps=texture2D(skin,coord*3.+.32).r;
    float waves=smoothstep(.39,.76,f*.84+wisps*.22);
    vec3 ocean=mix(vec3(.035,.16,.34),vec3(.29,.594,.91),f*1.2);
    col=vec3(.012,.032,.102)+ocean*(sun*.87+.074)+waves*sun*vec3(.79,.72,.61);
    col+=vec3(.47,.74,1.)*(rim*(sun+.52)+pow(rim,4.)*.39);
    #else
    col+=moon*vec3(.76,.867,1.05)*sun;
    #if SCAR==1
    float crack=abs(fbm(coord*29.)-.52);
    float lit=field(coord*87.)*.63+.34;
    col*=.25+.75*smoothstep(.002,.068,crack);
    col+=vec3(1.,.35,.11)*(exp(-crack*84.)+exp(-crack*24.)*.27)*lit;
    col+=vec3(.76,.33,.21)*rim*.28;
    #else
    col+=vec3(.41,.68,.96)*rim*(.36+sun);
    #endif
    #endif
    gl_FragColor=vec4(col,1.);
  }`
 }));
 m.position.set(blue?-2070:scar?2280:-1560,blue?1070:scar?2080:570,-7890);m.rotation.z=.24;return m;
}
function rings(planet,clock){
 const band=new T.Mesh(new T.RingGeometry(2340,4310,184,1),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock},
  vertexShader:`varying vec2 xy;void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 xy;uniform float clock;
  void main(){
   float x=length(xy), r=(x-2340.)/1970.;
   float footprint=fwidth(x);
   float grain=.044*sin(.69*x)*(1.-smoothstep(1.,4.,footprint))
              +.06*cos(.217*x)*(1.-smoothstep(5.,13.,footprint))
              +.078*sin(.064*x)*(1.-smoothstep(14.,45.,footprint))+.11*cos(.032*x);
   float rib=smoothstep(.023,.054,abs(r-.734))*smoothstep(.006,.013,abs(r-.38));
   float a=.7+.17*sin(r*12.)+grain;
   vec3 col=mix(vec3(.136,.32,.58),vec3(.65,.89,1.),a*a);
   col*=.79+.22*sin(atan(xy.x,xy.y)*4.+r*7.+clock*.058);
   gl_FragColor=vec4(col,a*rib*smoothstep(.0,.1,r)*(1.-smoothstep(.93,1.,r)));
  }`
 }));
 band.position.copy(planet.position);band.rotation.set(1.305,0,.02);band.rotateOnWorldAxis(new T.Vector3(0,0,1),.29);return band;
}

function heavens(root,id){
 let seed=4839275; const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const clock={value:0},dome=sky(),points=stars(random,clock);
 const [belt,spin]=rocks(random);
 const sun=id==='eclipseSovereign',planet=sun?solarDisc(clock):satellite(id,clock);
 const band=id==='hexatron'?rings(planet,clock):null;
 if(band)root.add(band);
 // Opaque planets are drawn before the dome, stars behind the translucent corona.
 dome.renderOrder=4;
 root.add(dome,points,planet,belt);
 return (travel,t,reduced)=>{
   const time=reduced?0:t;
   clock.value=time;
   dome.position.z=points.position.z=-travel;
   if(!sun)planet.rotation.y=.58+time*.0037;
   if(band)band.rotation.x=1.305+.021*Math.sin(time*.057);
   spin(time);
   belt.position.set(-340,-229,-1450);
 };
}
export function createRealm(group,id){
 const course=courses[id],day=new T.Color(course.haze),room=new T.Color(course.room);
 const orbit=heavens(group,id),draw=course.build(group);
 return function frame(travel,t,reduced,lift,fog){
  const u=T.MathUtils.smoothstep(travel,515,735),k=T.MathUtils.smoothstep(travel,-155,0)*(1-lift);
  fog.color.copy(day).lerp(room,u);
  fog.density=T.MathUtils.lerp(.00032,course.depth*(1-u*.51),k);
  orbit(travel,t,reduced);draw(travel,t,reduced,lift);
 };
}

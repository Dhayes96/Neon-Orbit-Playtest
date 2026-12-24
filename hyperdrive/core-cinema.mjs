import * as T from './vendor/three.module.min.js';
import {unit,TAU} from './tri-laser.mjs';
import {fleetScene} from './fleet-art.mjs';
const smooth=(x,a=0,b=1)=>{const k=unit((x-a)/(b-a));return k*k*(3-2*k)};
const vertexShader=`
varying vec2 v;
void main(){ v=uv;gl_Position=vec4(position.xy,0.,1.); }
`;
const fragmentShader=`
uniform sampler2D frame;
uniform vec2 centre;
uniform float aspect,age,u,reduced;
varying vec2 v;
mat2 spin(float a){ float c=cos(a),s=sin(a);return mat2(c,s,-s,c); }
vec3 readScene(vec2 p){
 vec3 rgb=texture2D(frame,clamp(p,vec2(.001),vec2(.999))).rgb;
 return rgb;
}
// A lens over the live frame. The back of the accretion disc bends into
// a second image over the pole. The approaching edge runs hotter.
vec3 gravity(){
 vec2 scale=vec2(aspect,1.);
 vec2 p=(v-centre)*scale;
 float d=max(.0001,length(p)),grow=smoothstep(.02,.33,u),rush=smoothstep(.69,.98,u);
 float r=.002+(.063*grow+.066*smoothstep(.25,.73,u))*min(1.,aspect*1.58)+rush*rush*.047;
 float activity=1.-reduced;
 float rr=d/r;
 float field=smoothstep(.16,.73,u);
 float twist=activity*field*(.66+.72*rush)/(.54+rr*.59);
 vec2 uv=centre+spin(twist)*p*(1.+field*.51/max(.8,rr*rr)+rush*.78)/scale;
 vec3 src=readScene(mix(v,uv,activity));
 float ignition=smoothstep(.0,.055,u);
 vec3 col=src*(1.-.44*field);
 vec2 q=spin(-.17-.041*sin(age*1.7))*p/r;
 float theta=atan(q.y,q.x);
 float phi=theta-2.8*log(.1+rr)-age*2.18;
 float tendril=pow(.5+.5*sin(phi*7.+.73*sin(17.*phi+rr*2.+age)),6.);
 col+=vec3(.65,.19,.021)*tendril*field/(.35+rr*rr);
 float halo=exp(-abs(rr-1.)*13.);
 float rim=exp(-abs(rr-1.)*65.);
 float lens=exp(-abs(rr-1.23+.16*abs(q.x))*(11.+3.*sin(rr*80.+theta*7.+age*4.)));
 float weight=1.-smoothstep(.16,1.34,abs(q.x));
 float disk=length(vec2(q.x,(q.y+.08)*5.4));
 float eddy=atan((q.y+.08)*5.4,q.x)-age*1.6;
 float ribbons=.69+.18*sin(43.*disk+2.*eddy+age*3.)+.13*cos(11.*eddy-73.*disk+age*5.);
 float stream=exp(-.72*max(0.,disk-1.33))*ribbons*smoothstep(.82,1.23,disk);
 stream*=(1.-smoothstep(-.19,.13,q.y))+smoothstep(.86,1.35,abs(q.x));
 float hot=.87-.38*clamp(q.x,-1.,1.);
 col+=vec3(.81,.28,.04)*(halo+.20*exp(-abs(rr-1.)*1.87))*ignition;
 col+=vec3(1.,.68,.18)*(.84*lens*weight+halo)*hot*ignition;
 col+=vec3(1.,.95,.71)*rim*ignition;
 col=mix(vec3(.001,.006,.014),col,smoothstep(.967,1.,rr));
 col+=vec3(.94,.39,.029)*stream*hot*1.16*ignition;
 col+=vec3(1.,.88,.58)*pow(max(.0,stream*.82),3.)*hot*ignition;
 // Keep a luminous lens edge until the rhythm view visibly overlaps it.
 col+=vec3(.58,.21,.022)*exp(-abs(rr-1.)*7.)*smoothstep(.78,.99,u);
 float falloff=1.-smoothstep(1.32,2.6,rr);
 return mix(readScene(v),col,falloff*ignition);
}
void main(){gl_FragColor=vec4(gravity(),1.);}
`;

// A colour target is allocated lazily and never used in normal flight. No
// second scene render and no multisampling; cap fill on high-DPR tablets.
function lensPass(){
 let target=null,quad=null;
 const size=new T.Vector2(),post=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const uni={};
 for(const key of ['frame','age','u','reduced','aspect'])uni[key]={value:0};
 uni.centre={value:new T.Vector2()};
 const v=new T.Vector3();
 return (renderer,scene,cam,c,reduced)=>{
  renderer.getDrawingBufferSize(size);
  const scale=Math.min(1,1250/Math.max(size.x,size.y),Math.sqrt(780000/(size.x*size.y)));
  const w=Math.max(1,Math.floor(size.x*scale)),h=Math.max(1,Math.floor(size.y*scale));
  if(!target){
   target=new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,stencilBuffer:false});
   target.isXRRenderTarget=true;target.texture.internalFormat='RGBA8';target.texture.colorSpace=T.SRGBColorSpace;  // display colours, as on screen
   uni.frame.value=target.texture;
   quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:uni,vertexShader,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false}));
   quad.frustumCulled=false;post.add(quad);
  }else if(target.width!==w||target.height!==h)target.setSize(w,h);
  uni.aspect.value=w/h;
  uni.reduced.value=reduced?1:0;
  uni.age.value=reduced?0:c.age;uni.u.value=c.age/c.dur;
  const saved=renderer.getRenderTarget();
  try{renderer.setRenderTarget(target);renderer.render(scene,cam)}
  finally{renderer.setRenderTarget(saved)}
  const project=(point,key)=>{
   point.project(cam);
   uni[key].value.set((point.x+1)*.5,(point.y+1)*.5);
  };
  project(v.set(c.well.x,c.well.y+.65,c.well.z+2.7),'centre');
  renderer.render(post,camera);
 };
}

function horizons({line,flare},c,s){
 const t=c.age,u=t/c.dur,k=smooth(u,.14,.62),w=c.well;
 // Arcing material in the foreground has real parallax before it joins the lens.
 for(let j=0;j<56;j++){
  const a=j*2.39996+1.4*t,speed=.22+(j%9)*.024;
  const p=(t*speed+((j*1.618)%1))%1;
  const r=12+4*(j%5),z=-4-(j%3)*6;
  let X,Y,Z;
  for(let n=0;n<=5;n++){
   const v=unit(p+n*(.0028+.011*k)),angle=a+v*v*2.17;
   const d=r*(1-v*v);
   const x=w.x+d*Math.cos(angle),y=w.y+d*.63*Math.sin(angle)-3.8*(1-v),q=z+(w.z-z)*v;
   if(n)line(X,Y,Z,x,y,q,.022+.013*n,j%4===0?0xffe8af:0xff9c38,.84*k*n*.2);
   X=x;Y=y;Z=q;
  }
  flare(X,Y,Z,.15+.09*(j%3),0xffb563,k*.86);
 }
}
// Ghost hulls come from the existing six-pose history. Keep the lane
// cue live and local even in Reduced Motion, where there is no afterimage.
function phantom({line,flare,reduced},c,s,d){
 const t=c.age,side=d.side,power=Math.max(d.open,d.dodge);
 const x=s.x,y=s.y,z=.2;
 if(!reduced)for(let j=c.history.length-1;j>=1;j-=2){
  const old=c.history[j],h=.18+j*.19,r=1.54-j*.081,k=.62-j*.06;
  const cx=old.x-side*j*(.35+power*.08),cy=old.y+j*.056;
  for(let n=0;n<3;n++){
   const R=r*[1,.4,.68][n],height=[.21,.28,.15][n];
   let X,Y,Z;
   for(let i=0;i<=24;i++){
    const a=i*TAU/24,dx=R*Math.cos(a);
    const px=cx+dx,py=cy+[0,.35,-.13][n]+dx*old.roll+Math.sin(a)*height,pz=h+.48*R*Math.sin(a);
    if(i)line(X,Y,Z,px,py,pz,n?.057:.097,0x47cdff,k*(n?.69:.96));
    X=px;Y=py;Z=pz;
   }
  }
  flare(cx,cy,h,r,0x2fb4ff,k*.47,.3);
 }
 const tick=(a,r)=>[x-side*Math.cos(a)*r,y+Math.sin(a)*r,z];
 const start=-1.28,step=2.56/24;
 for(let j=0;j<=24;j++){
  const a=start+step*j;
  if(j)line(...tick(a-step,1.96),...tick(a,1.96),.051,0xf4ac6a,.67);
  line(...tick(a,2),...tick(a,j%4===0?2.34:2.14),.064,0xffc77a,.85);
 }
 flare(...tick(reduced?0:start+2.56*((t*.62)%1),1.96),.27,0xffdfa1,.84);
 if(power>.01){
  const X=d.dodge?c.dash.x:x+side*1.28,Y=d.dodge?c.dash.y:y+.4;
  for(let j=0;j<3;j++)for(const k of [-1,1]){
   const a=X+side*j*.33;
   line(a,Y+.34*k,.28,a+side*.3,Y,.31,.104,0x71ddff,power);
  }
 }
}
export function movies(group,ship){
 const fleet=fleetScene(group),lens=lensPass();
 let c=null,s=null,reduced=false;
 const d={open:0,dodge:0,side:1};
 const camP=new T.Vector3(),camQ=new T.Quaternion(),pos=new T.Vector3(),rot=new T.Quaternion(),scale=new T.Vector3();
 const look=new T.Vector3();
 function frame(f,state,playing,fx){
  c=playing?f.core:null;s=state;reduced=fx.reduced;
  fleet.reset();
  if(!c)return;
  const u=c.age/c.dur;
  if(!reduced&&c.id==='eventHorizon')horizons(fx,c,s);
  if(c.id==='starWarrior')fleet.draw(fx,c,s,u);
  if(c.id==='phantomStep'){
   const dash=c.dash;
   d.open=(1-smooth(c.age,.42,.97))*smooth(c.age,0,.15);
   d.dodge=dash?Math.sin(Math.PI*unit((c.age-dash.at)/(dash.until-dash.at))):0;
   d.side=d.dodge>.001?dash.side:s.x>0?-1:1;
   phantom(fx,c,s,d);
  }
 }
 // plain: the lens the rest of the run is seen through
 function render(renderer,scene,cam,plain=()=>renderer.render(scene,cam)){
  if(!ship||!c||!['starWarrior','eventHorizon'].includes(c.id))return plain();
  camP.copy(cam.position);camQ.copy(cam.quaternion);
  pos.copy(ship.position);rot.copy(ship.quaternion);scale.copy(ship.scale);
  const u=c.age/c.dur;
  try{
   if(c.id==='eventHorizon'&&!reduced){
    const fall=smooth(u,.42,.90),pull=smooth(u,0,.7);
    look.set(c.well.x,.65+c.well.y,2.7+c.well.z);
    ship.position.lerp(look,fall);
    ship.position.x+=Math.sin(fall*TAU)*1.23;
    ship.position.y+=Math.sin(fall*TAU*1.5)*.49;
    ship.scale.multiplyScalar(1-.92*fall);ship.rotateZ(fall*3.8);ship.rotateX(.23*pull);
    cam.position.z+=1.33*pull;cam.position.x*=1-.88*pull;
    cam.lookAt(look);cam.quaternion.slerp(camQ,1-pull*.88);cam.rotateZ(-.08*pull);
   }else if(c.id==='starWarrior')fleet.pose(cam,ship,c,s,u,reduced);
   if(c.id==='starWarrior')plain();else lens(renderer,scene,cam,c,reduced);
  }finally{
   cam.position.copy(camP);cam.quaternion.copy(camQ);cam.updateMatrixWorld();
   ship.position.copy(pos);ship.quaternion.copy(rot);ship.scale.copy(scale);ship.updateMatrixWorld();
  }
 }
 return {frame,render};
}

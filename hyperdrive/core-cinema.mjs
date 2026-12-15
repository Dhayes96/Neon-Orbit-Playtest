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
uniform vec2 centre,pilot,px;
uniform float aspect,age,u,action,side,opening,mode;
varying vec2 v;
mat2 spin(float a){ float c=cos(a),s=sin(a);return mat2(c,s,-s,c); }
float hash(float n){ return fract(52.982*fract(n*.06711056)); }
vec3 readScene(vec2 p){
 vec3 rgb=texture2D(frame,clamp(p,vec2(.001),vec2(.999))).rgb;
 return sqrt(max(vec3(0.),rgb));
}
// A lens over the live frame. The back of the accretion disc bends into
// a second image over the pole. The approaching edge runs hotter.
vec3 gravity(){
 vec2 scale=vec2(aspect,1.);
 vec2 p=(v-centre)*scale;
 float d=max(.0001,length(p)),grow=smoothstep(.02,.33,u),rush=smoothstep(.69,.98,u);
 float r=.002+(.079*grow+.074*smoothstep(.25,.73,u))*min(1.,aspect*1.64)+rush*rush*.36*max(1.,aspect);
 float rr=d/r;
 float field=smoothstep(.16,.73,u);
 float twist=field*(.98+1.22*rush)/(.54+rr*.59);
 vec2 uv=centre+spin(twist)*p*(1.+field*.51/max(.8,rr*rr)+rush*.78)/scale;
 vec2 edge=smoothstep(vec2(.0),vec2(.047),min(uv,1.-uv));
 vec3 src=readScene(uv)*edge.x*edge.y;
 float ignition=smoothstep(.0,.055,u);
 vec3 col=src*(1.-.44*field);
 vec2 q=spin(-.17-.041*sin(age*1.7))*p/r;
 float theta=atan(q.y,q.x);
 float phi=theta-2.8*log(.1+rr)-age*2.18;
 float tendril=pow(.5+.5*sin(phi*7.+.73*sin(17.*phi+rr*2.+age)),6.);
 col+=vec3(.025,.36,.62)*tendril*field/(.35+rr*rr);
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
 col+=vec3(.025,.48,.76)*(halo+.20*exp(-abs(rr-1.)*1.87))*ignition;
 col+=vec3(.19,.81,1.)*(.84*lens*weight+halo)*hot*ignition;
 col+=vec3(.69,.99,1.)*rim*ignition;
 col=mix(vec3(.001,.006,.014),col,smoothstep(.967,1.,rr));
 col+=vec3(.05,.51,.91)*stream*hot*1.16*ignition;
 col+=vec3(.60,.97,1.)*pow(max(.0,stream*.82),3.)*hot*ignition;
 // Keep a luminous lens edge until the rhythm view visibly overlaps it.
 col+=vec3(.035,.28,.46)*exp(-abs(rr-1.)*7.)*smoothstep(.78,.99,u);
 return col;
}
// Angular panel gutters reveal live, magnified views of the same instant.
// The portrait inset and wide inset share a single scene render.
vec3 phantom(){
 vec3 paper=vec3(.946,.97,.938),ink=vec3(.008,.018,.039),jade=vec3(.03,.95,.804);
 vec2 A=vec2(aspect,1.);
 float punch=max(opening,action);
 float a=aspect>1.14?v.x:v.y;
 float b=(aspect>1.14?v.y:v.x)-.5;
 float slant=.18*side*b;
 float inset=.035+.167*punch;
 float high=1.-inset+slant*punch-a,low=a-inset+slant*punch;
 vec2 uv=v;float cut=min(high,low);
 if(cut<0.){
  vec2 anchor=aspect>1.14?vec2(high<0.?.885:.115,.5):vec2(.5,high<0.?.885:.115);
  uv=pilot+spin((high<0.?-.21:.32)*side)*(v-anchor)*(high<0.?.39:.63);
 }
 vec3 sampleCol=readScene(uv);
 float light=dot(sampleCol,vec3(.25,.65,.10));
 float east=dot(readScene(uv+vec2(px.x,0.)*1.44),vec3(.25,.65,.10));
 float south=dot(readScene(uv-vec2(0.,px.y)*1.44),vec3(.25,.65,.10));
 float stroke=smoothstep(.05,.19,length(vec2(light-east,light-south)));
 vec2 dots=fract(spin(.48)*(v*A)*123.)-.5;
 float stipple=smoothstep(.28,.36,length(dots));
 // A blue ocean or nebula must not key out as a sheet of turquoise.
 // Print luminance first, then ink only the local highlights and contours.
 vec3 col=mix(ink,vec3(.19,.21,.23),smoothstep(.064,.32,light));
 col=mix(col,paper*(.56+.20*stipple),smoothstep(.31,.48,light));
 col=mix(col,paper*.95,smoothstep(.47,.71,light));
 float local=1.-smoothstep(.095,.225,length((uv-pilot)*A));
 float neon=smoothstep(.16,.55,sampleCol.g+sampleCol.b-2.*sampleCol.r)
             *smoothstep(.55,.88,min(sampleCol.g,sampleCol.b))*local;
 col=mix(col,jade,.86*neon);
 col=mix(col,light<.32?mix(paper,jade,.24+.72*local):ink,stroke*(1.-.61*neon));
 if(cut<0.){
  col=mix(paper*.89,ink,smoothstep(.14,.53,light));
  col=mix(col,high<0.?jade:ink,.88*stroke);
 }
 vec2 q=(v-pilot)*A;
 float theta=(atan(q.y,q.x)+3.141593)*20.;
 float seed=.87*hash(floor(theta))+.065*(1.+sin(age*4.+floor(theta)));
 float radius=length(q);
 float speed=smoothstep(.16+.17*seed,.69,radius)*(.35+.65*punch);
 float slice=step(fract(theta),.034+speed*.17*seed);
 col=mix(col,seed>.83?jade:seed>.42?paper:ink,.68*speed*slice);
 float edge=abs(cut);
 col=mix(ink,col,smoothstep(.008,.01,edge));
 col=mix(col,paper,1.-smoothstep(.001,.0026,abs(edge-.010)));
 if(cut<0.)col=mix(col,ink,.1*stipple);
 vec2 trim=min(v,1.-v)*A;
 float border=min(trim.x,trim.y);
 col=mix(ink,col,smoothstep(.007,.009,border));
 col=mix(col,jade,1.-smoothstep(.0008,.0018,abs(border-.009)));
 return mix(readScene(v),col,smoothstep(.0,.036,u)*(1.-smoothstep(.93,1.,u)));
}
void main(){
 if(mode<.5)gl_FragColor=vec4(gravity(),1.);
 else gl_FragColor=vec4(phantom(),1.);
}
`;

// A colour target is allocated lazily and never used in normal flight. No
// second scene render and no multisampling; cap fill on high-DPR tablets.
function lensPass(){
 let target=null,quad=null;
 const size=new T.Vector2(),post=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const uni={};
 for(const key of ['frame','age','u','action','side','opening','mode','aspect'])uni[key]={value:0};
 for(const key of ['px','centre','pilot'])uni[key]={value:new T.Vector2()};
 const v=new T.Vector3();
 return (renderer,scene,cam,c,ship,director)=>{
  renderer.getDrawingBufferSize(size);
  const scale=Math.min(1,1250/Math.max(size.x,size.y),Math.sqrt(780000/(size.x*size.y)));
  const w=Math.max(1,Math.floor(size.x*scale)),h=Math.max(1,Math.floor(size.y*scale));
  if(!target){
   target=new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,stencilBuffer:false});
   uni.frame.value=target.texture;
   quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:uni,vertexShader,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false}));
   quad.frustumCulled=false;post.add(quad);
  }else if(target.width!==w||target.height!==h)target.setSize(w,h);
  uni.px.value.set(1/w,1/h);uni.aspect.value=w/h;
  uni.mode.value=c.id==='eventHorizon'?0:1;
  uni.age.value=c.age;uni.u.value=c.age/c.dur;
  uni.action.value=director.dodge;uni.side.value=director.side;uni.opening.value=director.open;
  const saved=renderer.getRenderTarget();
  try{renderer.setRenderTarget(target);renderer.render(scene,cam)}
  finally{renderer.setRenderTarget(saved)}
  const project=(point,key)=>{
   point.project(cam);
   uni[key].value.set((point.x+1)*.5,(point.y+1)*.5);
  };
  project(v.copy(ship.position),'pilot');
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
   if(n)line(X,Y,Z,x,y,q,.022+.013*n,j%4===0?0xc6faff:0x57cfe9,.84*k*n*.2);
   X=x;Y=y;Z=q;
  }
  flare(X,Y,Z,.15+.09*(j%3),0x72efff,k*.86);
 }
}
function phantom({line,flare},c,s,d){
 const t=c.age,w=d.open,dodge=d.dodge,side=d.side;
 const trail=c.history;
 for(let j=trail.length-1;j>=0;j--){
  const old=trail[j],z=.16+j*.29,r=1.58-j*.087,k=.77-j*.092;
  const x=old.x-side*(w+dodge)*j*.21,y=old.y+(j-2)*.075;
  const roll=old.roll+.08*Math.sin(t*8-j);
  for(let n=0;n<3;n++){
   const R=r*[1,.4,.66][n],h=[0,.38,-.19][n],height=[.27,.32,.25][n];
   let X,Y,Z;
   for(let i=0;i<=26;i++){
    const a=i*TAU/26,dx=R*Math.cos(a);
    const px=x+dx,py=y+h+dx*roll+Math.sin(a)*height, pz=z+.47*R*Math.sin(a);
    if(i)line(X,Y,Z,px,py,pz,.048,n?0x92ffef:0x08e5c5,k*(n?.52:.93));
    X=px;Y=py;Z=pz;
   }
  }
 }
 const power=Math.max(w,dodge);
 if(power>.01){
  for(let i=0;i<22;i++){
   const h=(i-11)*.073,x=s.x-side*(.53+i%4*.35),y=s.y+h;
   line(x,y,.12,x+side*(2+(i%3)),y+.33*(i%2),-.3,i%3?.023:.064,i%3?0x19ffe2:0xffffff,power*.71);
  }
  const x=dodge?c.dash.x:s.x+side*1.28,y=dodge?c.dash.y:s.y+.4;
  for(let j=0;j<3;j++){
   const a=x+side*j*.33;
   for(let k of [-1,1])line(a,y+.34*k,.28,a+side*.3,y,.31,.104,0x17ffdc,power);
  }
  flare(x,y,.26,1.18,0x45ffdb,.5*power,.17);
 }
}

export function movies(group,ship){
 const fleet=fleetScene(group),lens=lensPass();
 let c=null,s=null;
 const d={open:0,dodge:0,side:1};
 const camP=new T.Vector3(),camQ=new T.Quaternion(),pos=new T.Vector3(),rot=new T.Quaternion(),scale=new T.Vector3();
 const look=new T.Vector3();
 function frame(f,state,playing,fx){
  c=playing?f.core:null;s=state;
  fleet.reset();
  if(!c)return;
  const u=c.age/c.dur;
  if(c.id==='eventHorizon')horizons(fx,c,s);
  if(c.id==='starWarrior')fleet.draw(fx,c,s,u);
  if(c.id==='phantomStep'){
   const dash=c.dash;
   d.open=(1-smooth(c.age,.42,.97))*smooth(c.age,0,.15);
   d.dodge=dash?Math.sin(Math.PI*unit((c.age-dash.at)/(dash.until-dash.at))):0;
   d.side=d.dodge>.001?dash.side:s.x>0?-1:1;
   phantom(fx,c,s,d);
  }
 }
 function render(renderer,scene,cam){
  if(!ship||!c||!['phantomStep','starWarrior','eventHorizon'].includes(c.id))return renderer.render(scene,cam);
  camP.copy(cam.position);camQ.copy(cam.quaternion);
  pos.copy(ship.position);rot.copy(ship.quaternion);scale.copy(ship.scale);
  const u=c.age/c.dur;
  try{
   if(c.id==='phantomStep'){
    const p=Math.max(.65*d.open,d.dodge),side=d.side;
    // The real ship stays under the thumb: only its illustrated pose and
    // the dolly offset move. On a close call lean toward the open lane.
    ship.position.x+=side*p*.42;ship.position.y+=p*.15;
    ship.rotateZ(-p*side*.70);ship.rotateY(p*side*.24);ship.rotateX(p*.17);
    cam.position.x-=side*p*.84;cam.position.y+=p*.68;cam.position.z-=p*2.18;
    look.set(s.x*.5,.65+s.y*.41,-10).lerp(ship.position,p*.65);
    cam.lookAt(look);cam.rotateZ(side*p*.14);
   }else if(c.id==='eventHorizon'){
    const fall=smooth(u,.42,.90),pull=smooth(u,0,.7);
    look.set(c.well.x,.65+c.well.y,2.7+c.well.z);
    ship.position.lerp(look,fall);
    ship.position.x+=Math.sin(fall*TAU)*1.23;
    ship.position.y+=Math.sin(fall*TAU*1.5)*.49;
    ship.scale.multiplyScalar(1-.92*fall);ship.rotateZ(fall*3.8);ship.rotateX(.23*pull);
    cam.position.z+=1.33*pull;cam.position.x*=1-.88*pull;
    cam.lookAt(look);cam.quaternion.slerp(camQ,1-pull*.88);cam.rotateZ(-.08*pull);
   }else fleet.pose(cam,ship,c,s,u);
   if(c.id==='starWarrior')renderer.render(scene,cam);else lens(renderer,scene,cam,c,ship,d);
  }finally{
   cam.position.copy(camP);cam.quaternion.copy(camQ);cam.updateMatrixWorld();
   ship.position.copy(pos);ship.quaternion.copy(rot);ship.scale.copy(scale);ship.updateMatrixWorld();
  }
 }
 return {frame,render};
}

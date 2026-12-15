import * as T from './vendor/three.module.min.js';
export const TAU=Math.PI*2;
export const unit=x=>Math.min(1,Math.max(0,x));
const turn=TAU/3,red=0xff2547,flame=0xff694e;
export const sweepAngle=(c,age)=>c.angle+age*1.5;
export function sawPosition(c,age,lane){
 const k=unit(age/1.7),fan=1-(1-unit(k*4))**3;
 return {x:c.x*(1-.7*fan)+lane*(1.3+2.48*fan),y:c.y*(1-.7*fan)+.37*Math.sin(age*4+lane),z:-.8-k*49};
}

// The entire light pass is one dynamic draw, including the plasma moving
// along the beams. Distances are in ship space, not pixels or HUD elements.
export function lightBatch(parent){
 const max=1024,geometry=new T.BufferGeometry(),data=new Float32Array(max*4*11);
 const inter=new T.InterleavedBuffer(data,11).setUsage(T.DynamicDrawUsage);
 for(const [name,n,o] of [['position',3,0],['field',4,3],['energy',4,7]])
  geometry.setAttribute(name,new T.InterleavedBufferAttribute(inter,n,o));
 const ids=[];
 for(let i=0;i<max*4;i+=4)ids.push(i,i+1,i+2,i,i+2,i+3);
 geometry.setIndex(ids);
 const mat=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
  attribute vec4 field,energy;
  varying vec4 F,E;
  void main(){
   F=field;E=energy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`
  varying vec4 F,E;
  void main(){
   float t=F.y,d=abs(F.x),alpha=E.w;
   float head=0.,hot=.52;
   if(F.z>.5){
    d=length(vec2(F.x,2.*t-1.));
    hot=.6;
   }else if(F.w>=0.){
    float node=abs(fract(sqrt(max(.0,t))*4.-F.w)-.5);
    head=exp(-15.*node);
    d/=1.+1.1*head;
    alpha*=1.-.87*smoothstep(.64,1.,t);
    hot=1.;
   }
   float light=max(0.,exp(-4.4*d)-.012);
   float inner=(1.-smoothstep(.025,.125,d))*hot;
   gl_FragColor=vec4(E.rgb*light*(1.28+head)+vec3(1.,.94,.91)*inner,alpha);
  }`
 });
 const mesh=new T.Mesh(geometry,mat);mesh.frustumCulled=false;mesh.renderOrder=7;parent.add(mesh);
 let count=0,fade=1;
 const vec=new T.Vector3(),eye=new T.Vector3(),side=new T.Vector3();
 function quad(x,y,z,X,Y,Z,wx,wy,wz,col,alpha,type,phase){
  if(count>=max||alpha<=.001)return;
  let k=count++*44;
  for(let i=0;i<4;i++){
   const u=i===1||i===2?1:-1,v=i>1?1:0;
   data[k++]=(v?X:x)+u*wx;data[k++]=(v?Y:y)+u*wy;data[k++]=(v?Z:z)+u*wz;
   data[k++]=u;data[k++]=v;data[k++]=type;data[k++]=phase;
   data[k++]=(col>>16)/255;data[k++]=((col>>8)&255)/255;data[k++]=(col&255)/255;data[k++]=alpha*fade;
  }
 }
 function line(x,y,z,X,Y,Z,w,col,alpha=1,phase=-1){
  vec.set(X-x,Y-y,Z-z);eye.set(-x,4-y,11-z);side.crossVectors(vec,eye);
  if(side.lengthSq()<.00001)side.set(1,0,0);
  side.normalize().multiplyScalar(w);
  quad(x,y,z,X,Y,Z,side.x,side.y,side.z,col,alpha,0,phase);
 }
 function flare(x,y,z,r,col,alpha=1,stretch=1){
  quad(x,y-r*stretch,z,x,y+r*stretch,z,r,0,0,col,alpha,1,-1);
 }
 function ring(x,y,z,rx,ry,w,col,alpha=1,angle=0,n=44,tilt=0){
  let px,py,pz;
  for(let i=0;i<=n;i++){
   const a=angle+i*TAU/n,X=x+Math.cos(a)*rx,Y=y+Math.sin(a)*ry,Z=z+Math.sin(a)*tilt;
   if(i)line(px,py,pz,X,Y,Z,w,col,alpha);
   px=X;py=Y;pz=Z;
  }
 }
 function begin(k){count=0;fade=k}
 function end(){
  geometry.setDrawRange(0,count*6);mesh.visible=count>0;
  inter.clearUpdateRanges();inter.addUpdateRange(0,count*44);inter.needsUpdate=true;
 }
 return {line,flare,ring,begin,end};
}

export function drawTri({line,flare,ring},c,s,t){
 const grow=1-(1-unit(t/.22))**3,a=sweepAngle(c,t),x=s.x,y=s.y+.19;
 // Three rim emitters, 120 degrees apart. The arms open toward the horizon
 // while the lit edge and its fading wake sweep through the pilot's plane.
 for(let i=0;i<3;i++){
  const angle=a+i*turn,dx=Math.cos(angle),dy=Math.sin(angle);
  const px=x+1.43*dx,py=y+1.14*dy,pz=.32+.94*dy;
  for(let j=3;j>=0;j--){
   const q=angle-j*.046,D=1.46+grow*15.4;
   const endX=x+D*Math.cos(q),endY=y+D*Math.sin(q),endZ=-grow*16-1;
   line(px,py,pz,endX,endY,endZ,j?.53:.44,red,j?.21/j:1.08,j?-1:6.4*t+i*.52);
  }
  // Torch, rim collar and three-point reactor.
  flare(px,py,pz,.99,red,.83);
  flare(px,py,pz,.72,0xffd3a3,.8,.15);
  const b=angle+turn;
  line(px,py,pz,x+1.43*Math.cos(b),y+1.14*Math.sin(b),.32+.94*Math.sin(b),.063,0xffad44,.72);
  // Arc glints that peel off each emitter and travel out with the sweep.
  for(let j=0;j<8;j++){
   const u=(t*1.27+i*.21+j*.125)%1,r=1.45+u*u*10*grow,v=angle-.085*u;
   flare(x+Math.cos(v)*r,y+Math.sin(v)*r,-u*u*10,.13+.11*(1-u),flame,1-u);
  }
 }
 ring(x,y,.29,1.44,1.14,.057,red,.7,0,48,.94);
 for(const q of c.fx){
  const k=unit((s.t-q.t)/.23);
  if(k>=1)continue;
  const rad=a+q.side*turn;
  line(x+1.4*Math.cos(rad),y+1.1*Math.sin(rad),.3,q.x,q.y,q.z,.36,0xff123e,1-k,t*5);
  flare(q.x,q.y,q.z,.97+k,flame,1-k);
 }
}

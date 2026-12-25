import * as T from './vendor/three.module.min.js';
export const TAU=Math.PI*2;
export const unit=x=>Math.min(1,Math.max(0,x));
const turn=TAU/3,ember=0xff4914,amber=0xffae39;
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

// The wedges follow the same three strike planes tested by orbit(). The
// legacy module and save id remain stable for old loadouts.
export function drawTri({line,flare,tri,put,reduced},c,s,t){
 const grow=reduced?1:1-(1-unit(t/.22))**3,angle=sweepAngle(c,t);
 const x=s.x,y=s.y+.14;
 function cut(X,Y,Z,r,phase,gap,alpha,tilt){
  for(let arm=0;arm<3;arm++){
   const start=phase+arm*turn+gap;
   let prev;
   for(let j=0;j<=14;j++){
    const a=start+(turn-2*gap)*j/14,sn=Math.sin(a);
    const p=[X+r*Math.cos(a),Y+r*.86*sn,Z+r*sn*tilt];
    if(j)line(...prev,...p,.093,amber,alpha);
    if(!j||j===14)flare(...p,.17,ember,alpha);
    prev=p;
   }
  }
 }
 const heat=1-unit((s.t-(c.fx.at(-1)?.t??-10))/.32);
 cut(x,y,0,2.56,angle,.16+.12*heat,.64+.24*heat,.19);
 for(let i=0;i<3;i++){
  const a=angle+i*turn,dx=Math.cos(a),dy=Math.sin(a);
  const at=(r,w,h)=>[x+dx*r-dy*w,y+.86*(dy*r+dx*w),.19*dy*r+h];
  const base=1.45+1.27*grow,tip=at(1.4,0,.04);
  const left=at(base,-.54*grow,-.13),right=at(base,.54*grow,-.13);
  const crest=at(base-.33*grow,0,.4),ridge=at(base-.035,0,.1);
  const back=at(base+.03,0,-.36);
  const crack=at(1.42+.49*grow,-.023,.18);
  const razor=put?.('razor',...at(1.52+.62*grow,0,.06),1.02*grow+.05,Math.atan2(.86*dy,dx),.2*dy);
  if(!razor){
   // Lava joints between the two dark facets, chipped shoulder and crown.
   tri(left,back,tip,0x241a20);tri(back,right,tip,0x211a1c);
   tri(left,tip,crest,0x110d16);tri(crest,tip,right,0x32212b);
   tri(left,crest,ridge,0x514651);tri(right,crest,ridge,0x342c39);
   tri(left,ridge,back,0x251925);tri(ridge,back,right,0x17111c);
   line(...left,...right,.033,0xcb9f89,.76);
   line(...crest,...right,.038,0xffcc92,.61);
   line(...left,...tip,.039,0xff6126,.72);
  line(...crest,...crack,.055,ember,.76);
  line(...crack,...tip,.092,ember,1);
  line(...crack,...at(1.45+.63*grow,.16,.135),.033,ember,.92);
  }
  flare(...tip,.42,ember,.86);flare(...tip,.16,amber,1);
  if(!reduced)for(let j=0;j<4;j++){
   const v=(t*2.5+j*.25+i*.33)%1;
   const mote=k=>at(base+k*(.28+.1*j),(.24-.15*j)*k,.16+.12*Math.sin(j*7)*k);
   line(...mote(v),...mote(v+.17),.033,amber,(1-v)*(.58+.42*heat));
  }
 }
 // Compact three-piece fracture at each real strike. No projected beams.
 for(const q of c.fx){
  const k=unit((s.t-q.t)/.32);
  if(k>=1)continue;
  const a=sweepAngle(c,q.age)+q.side*turn;
  cut(q.x,q.y,q.z,Math.max(.71,q.r)*(reduced?1:1+.61*k),a,.06+.4*k,1-k,0);
  flare(q.x,q.y,q.z,.89,ember,.64*(1-k));
 }
}

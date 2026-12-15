// One draw per articulated group, not per bolt. Colors are authored in display space.
import * as T from '../../hyperdrive/vendor/three.module.min.js';
const {sin,cos,PI,hypot}=Math;
export const TAU=PI*2;
export const sat=x=>Math.max(0,Math.min(1,x));
export const mix=(a,b,f)=>a+(b-a)*f;
export const smooth=x=>sat(x)**2*(3-2*sat(x));
export const hash=i=>{const x=sin(i*41.674+124.632)*43758.5453;return x-Math.floor(x)};
export const INK=0x0c0e20,CARBON=0x182137,IRON=0x35465e,SILVER=0x889eb0,CREAM=0xfff2cc,GOLD=0xffb43e,ORANGE=0xff632c,MINT=0x59f9ed,CYAN=0x44cfff,RED=0xff2c59,LIME=0x82f236,VIOLET=0xba77ff;
const source=new Map();
const geom=(k,newG)=>{let g=source.get(k);if(!g)source.set(k,g=newG());return g};
const vector=new T.Vector3(),nx=new T.Vector3(),matrix=new T.Matrix4(),normalMatrix=new T.Matrix3(),rot=new T.Quaternion(),angles=new T.Euler(),location=new T.Vector3(),size=new T.Vector3();
export function kit(){
 let p=[],n=[],t=[],ind=[],frame=new T.Matrix4();
 function stamp(g,x,y,z,w,h,d,col,rx=0,ry=0,rz=0,glow=0){
   location.set(x,y,z);size.set(w,h,d);rot.setFromEuler(angles.set(rx,ry,rz,'YXZ'));
   matrix.compose(location,rot,size).premultiply(frame);normalMatrix.getNormalMatrix(matrix);
   const P=g.attributes.position,N=g.attributes.normal,r=(col>>>16)/255,gg=(col>>8&255)/255,b=(col&255)/255,offset=p.length/3;
   for(let j=0;j<P.count;j++){
     vector.fromBufferAttribute(P,j).applyMatrix4(matrix);
     nx.fromBufferAttribute(N,j).applyMatrix3(normalMatrix).normalize();
     p.push(vector.x,vector.y,vector.z);n.push(nx.x,nx.y,nx.z);t.push(r,gg,b,glow);
   }
   if(g.index)for(let i=0;i<g.index.count;i++)ind.push(offset+g.index.array[i]);
   else for(let i=0;i<P.count;i++)ind.push(offset+i);
 }
 const B=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0,lit=0)=>stamp(geom('box',()=>new T.BoxGeometry(1,1,1)),x,y,z,w,h,d,c,rx,ry,rz,lit);
 const E=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0,lit=0,N=10)=>stamp(geom('s'+N,()=>new T.SphereGeometry(1,N,Math.max(5,N/2|0))),x,y,z,w,h,d,c,rx,ry,rz,lit);
 const C=(x,y,z,rTop,rBottom,H,c,N=10,rx=0,ry=0,rz=0,lit=0)=>{
   let radius=Math.max(rTop,rBottom,.001),rt=Math.round(rTop/radius*100)/100,rb=Math.round(rBottom/radius*100)/100;
   stamp(geom('c'+N+':'+rt+':'+rb,()=>new T.CylinderGeometry(rt,rb,1,N)),x,y,z,radius,H,radius,c,rx,ry,rz,lit);
 };
 const rock=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0,lit=0)=>stamp(geom('d',()=>new T.DodecahedronGeometry(1)),x,y,z,w,h,d,c,rx,ry,rz,lit);
 const ring=(x,y,z,r,tube,c,rx=PI/2,ry=0,rz=0,lit=0,N=24,arc=TAU)=>stamp(geom('t'+N+':'+tube/r+':'+arc,()=>new T.TorusGeometry(1,tube/r,5,N,arc)),x,y,z,r,r,r,c,rx,ry,rz,lit);
 const group=(x,y,z,rx,ry,rz,fn,s=1)=>{
   let old=frame;frame=old.clone().multiply(matrix.compose(location.set(x,y,z),rot.setFromEuler(angles.set(rx,ry,rz,'YXZ')),size.set(s,s,s)));
   fn();frame=old;
 };
 function beam(x,y,z,X,Y,Z,w,d,c,lit=0){
   const u=X-x,v=Y-y,b=Z-z,L=hypot(u,v,b);
   B((x+X)*.5,(y+Y)*.5,(z+Z)*.5,w,d,L,c,-Math.atan2(v,hypot(b,u)),Math.atan2(u,b),0,lit);
 }
 function finish(){
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
   g.setAttribute('alloy',new T.Float32BufferAttribute(t,4));g.setIndex(ind);g.computeBoundingSphere();p=n=t=ind=null;return g;
 }
 return {B,E,C,ring,rock,stamp,beam,group,finish};
}
export function metal(flare=0){
 return new T.ShaderMaterial({
  uniforms:{hit:{value:0},boost:{value:flare},ghost:{value:0},clipper:{value:0}},
  vertexShader:`
   attribute vec4 alloy;varying vec4 pigment;varying vec3 N;varying vec3 E;varying float depth;
   void main(){
    vec4 W=modelMatrix*vec4(position,1.);
    vec4 V=viewMatrix*W;N=mat3(modelMatrix)*normal;E=cameraPosition-W.xyz;depth=-V.z;
    pigment=alloy;gl_Position=projectionMatrix*V;
   }`,
  fragmentShader:`
   varying vec4 pigment;varying vec3 N;varying vec3 E;varying float depth;
   uniform float hit;uniform float boost;uniform float ghost;uniform float clipper;
   void main(){
     if(clipper>.1&&fract(dot(floor(gl_FragCoord.xy),vec2(.463,.725)))<clipper)discard;
     vec3 n=normalize(N),view=normalize(E),k=normalize(vec3(-.58,.81,-.26)),rim=normalize(vec3(.75,.39,-.57));
     float key=max(0.,dot(n,k)),sun=max(0.,dot(n,rim));
     float f=1.-max(0.,dot(n,view));
     vec3 ink=pigment.rgb;
     vec3 c=ink*(vec3(.49,.52,.70)+.1*n.y+vec3(.49,.61,.66)*key+vec3(.54,.30,.09)*sun+
          vec3(.11,.055,.12)*max(0.,n.z));
     vec3 spec=vec3(.8,.95,1.)*pow(max(0.,dot(n,normalize(k+view))),36.);
     spec+=vec3(1.,.68,.29)*pow(max(0.,dot(n,normalize(rim+view))),23.);
     c+=spec*(.21+boost*.13);
     c+=pow(f,3.)*mix(vec3(.08,.29,.4),vec3(.72,.28,.07),smoothstep(.08,.77,n.x))*(.74+boost*.55);
     c=mix(c,c*(1.+boost*.24)+boost*vec3(.032,.025,.021),1.);
     c=mix(c,ink*(.95+.24*pigment.a),min(1.,pigment.a));
     c=mix(c,vec3(1.,.845,.63),hit*.82);
     c=mix(c,vec3(.64,.33,1.)*1.35+vec3(.24*f),ghost);
     float haze=smoothstep(780.,2060.,depth);
     gl_FragColor=vec4(mix(c,vec3(.104,.132,.246),haze*.81),1.);
   }`
 });
}
// Per-frame batches for telegraphs, floor shadows, frozen ink, tracer and bloom.
// No canvas uploads, no per-projectile meshes; overflow degrades ornament only.
export class Traces {
 constructor(scene,add=false,cap=24576,order=2,overlay=false){
   const G=this.geometry=new T.BufferGeometry();
   this.area=new Float32Array(cap*9);this.used=0;this.cap=cap;
   const buf=this.buffer=new T.InterleavedBuffer(this.area,9).setUsage(T.DynamicDrawUsage);
   G.setAttribute('position',new T.InterleavedBufferAttribute(buf,3,0));
   G.setAttribute('dye',new T.InterleavedBufferAttribute(buf,4,3));
   G.setAttribute('uv',new T.InterleavedBufferAttribute(buf,2,7));
   const material=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,depthTest:!overlay,
    blending:add?T.AdditiveBlending:T.NormalBlending,
    vertexShader:`attribute vec4 dye;varying vec4 pixel;varying vec2 grain;
    void main(){pixel=dye;grain=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec4 pixel;varying vec2 grain;
    void main(){float d=max(0.,1.-length(grain));gl_FragColor=vec4(pixel.rgb,pixel.a*d*d);}`});
   material.forceSinglePass=true;
   this.obj=new T.Mesh(G,material);this.obj.frustumCulled=false;this.obj.renderOrder=order;scene.add(this.obj);
 }
 v(x,y,z,c,a,u=0,w=0){
   if(this.used>=this.cap)return;let ar=this.area,k=9*this.used++;ar[k++]=x;ar[k++]=y;ar[k++]=z;ar[k++]=(c>>>16)/255;ar[k++]=(c>>8&255)/255;ar[k++]=(c&255)/255;ar[k++]=a;ar[k++]=u;ar[k]=w;
 }
 quad(x,y,z,w,h,c,a,soft=0,up=0){
   const k=this,hz=h*(1-up*.33),hy=h*up*.75;
   k.v(x-w,y+hy,z-hz,c,a,-soft,-soft);k.v(x+w,y+hy,z-hz,c,a,soft,-soft);k.v(x-w,y-hy,z+hz,c,a,-soft,soft);
   k.v(x+w,y+hy,z-hz,c,a,soft,-soft);k.v(x+w,y-hy,z+hz,c,a,soft,soft);k.v(x-w,y-hy,z+hz,c,a,-soft,soft);
 }
 strip(x,y,z,X,Y,Z,w,c,a,taper=1){
   let dx=X-x,dz=Z-z,v=.5*w/(hypot(dx,dz)||1),u=dz*v,t=-dx*v;
   if(Math.abs(u)+Math.abs(t)<.01)u=w/2;
   this.v(x-u,y,z-t,c,a);this.v(x+u,y,z+t,c,a);this.v(X-u*taper,Y,Z-t*taper,c,a);
   this.v(x+u,y,z+t,c,a);this.v(X+u*taper,Y,Z+t*taper,c,a);this.v(X-u*taper,Y,Z-t*taper,c,a);
 }
 ring(x,y,z,R,w,c,alpha,a=0,len=TAU,N=34){
   let u=cos(a),v=sin(a),inR=R-w*.5,outR=R+w*.5;
   for(let j=1;j<=N;j++){
     let q=a+len*j/N,p=cos(q),r=sin(q);
     this.v(x+u*inR,y,z+v*inR,c,alpha);this.v(x+u*outR,y,z+v*outR,c,alpha);this.v(x+p*inR,y,z+r*inR,c,alpha);
     this.v(x+p*inR,y,z+r*inR,c,alpha);this.v(x+u*outR,y,z+v*outR,c,alpha);this.v(x+p*outR,y,z+r*outR,c,alpha);
     u=p;v=r;
   }
 }
 flush(){
   const count=this.used;this.obj.visible=!!count;this.geometry.setDrawRange(0,count);
   if(count){this.buffer.clearUpdateRanges();this.buffer.addUpdateRange(0,count*9);this.buffer.needsUpdate=true}
   this.used=0;
 }
}

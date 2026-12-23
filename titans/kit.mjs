// Rhythm Void | Titans. Shared workshop for the full 3D bosses: a small mesh
// forge, baked surface maps, neon tubes and a studio for image-based light.
// Everything is generated, deterministic and offline. Nothing owns a clock,
// calls Math.random or touches a note.
import * as T from '../hyperdrive/vendor/three.module.min.js';
import {turn} from '../hyperdrive/stagehand.mjs';
export {T};
export const PI=Math.PI,TAU=PI*2;
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const mix=(a,b,u)=>a+(b-a)*u;
export const ease=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
export const out=(a,b,x)=>1-(1-clamp((x-a)/(b-a)))**3;
export const back=(a,b,x)=>{const u=clamp((x-a)/(b-a))-1;return 1+u*u*(2.4*u+1.4)};
export const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const hex=c=>new T.Color(c);
const tone=(c,k)=>{const q=c.isColor?c.clone():new T.Color(c);return k===undefined?q:q.multiplyScalar(k)};

// ---------------------------------------------------------------- mesh forge
// Flat-shaded triangles with vertex colour and box-projected texture space.
export class Forge{
 constructor(scale=.5){this.p=[];this.n=[];this.c=[];this.u=[];this.scale=scale;this.m=new T.Matrix4();this.tint=new T.Color(1,1,1)}
 set(m){this.m.copy(m);return this}
 at(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){
  const sc=Array.isArray(s)?V(...s):V(s,s,s);
  this.m.compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),sc);return this;
 }
 color(c,k){this.tint=tone(c,k);return this}
 tri(a,b,c,col,na,nb,nc){
  const A=a.clone().applyMatrix4(this.m),B=b.clone().applyMatrix4(this.m),C=c.clone().applyMatrix4(this.m);
  const flip=this.m.determinant()<0;
  const N=B.clone().sub(A).cross(C.clone().sub(A));
  if(N.lengthSq()<1e-14)return;
  N.normalize();if(flip)N.negate();
  const nm=na&&new T.Matrix3().getNormalMatrix(this.m);
  // texture axes follow the untransformed face, so plates carry their seams
  const f=b.clone().sub(a).cross(c.clone().sub(a)),ax=Math.abs(f.x),ay=Math.abs(f.y),az=Math.abs(f.z);
  const uv=v=>az>=ax&&az>=ay?[v.x,v.y]:ax>=ay?[v.z,v.y]:[v.x,v.z];
  const k=col?tone(col):this.tint,list=flip?[[A,a,na],[C,c,nc],[B,b,nb]]:[[A,a,na],[B,b,nb],[C,c,nc]];
  for(const [w,l,nn] of list){
   this.p.push(w.x,w.y,w.z);
   const q=nn?nn.clone().applyMatrix3(nm).normalize():N;
   this.n.push(q.x,q.y,q.z);this.c.push(k.r,k.g,k.b);
   const [s,t]=uv(l);this.u.push(s*this.scale,t*this.scale);
  }
 }
 face(points,col){for(let i=1;i<points.length-1;i++)this.tri(points[0],points[i],points[i+1],col);return this}
 // Counter-clockwise outline in xy, extruded from z0 (back) to z1 (front).
 // The front edge is chamfered; `lip` recolours that chamfer.
 extrude(shape,z0,z1,{bevel=0,lip,side,cap,rear=true,backBevel=0}={}){
  const pts=shape.map(q=>Array.isArray(q)?q:[q.x,q.y]);
  const n=pts.length,inner=bevel?inset(pts,bevel):pts,rearIn=backBevel?inset(pts,backBevel):pts;
  const zb=z1-(bevel?bevel:0),zr=z0+backBevel;
  const P=(q,z)=>V(q[0],q[1],z);
  const tris=T.ShapeUtils.triangulateShape(inner.map(q=>new T.Vector2(...q)),[]);
  for(const [a,b,c] of tris)this.tri(P(inner[a],z1),P(inner[b],z1),P(inner[c],z1),cap);
  if(rear)for(const [a,b,c] of tris)this.tri(P(rearIn[a],z0),P(rearIn[c],z0),P(rearIn[b],z0),side);
  for(let i=0;i<n;i++){
   const j=(i+1)%n;
   this.face([P(pts[i],zr),P(pts[j],zr),P(pts[j],zb),P(pts[i],zb)],side);
   if(bevel)this.face([P(pts[i],zb),P(pts[j],zb),P(inner[j],z1),P(inner[i],z1)],lip||cap);
   if(backBevel)this.face([P(rearIn[i],z0),P(rearIn[j],z0),P(pts[j],zr),P(pts[i],zr)],side);
  }
  return this;
 }
 // A frame: outer outline with an inner opening of the same vertex count.
 frame(outer,inner,z0,z1,{bevel=0,lip,side,cap,wall}={}){
  const n=outer.length,oi=bevel?inset(outer,bevel):outer,io=bevel?inset(inner,-bevel):inner,P=(q,z)=>V(q[0],q[1],z),zb=z1-bevel;
  for(let i=0;i<n;i++){
   const j=(i+1)%n;
   this.face([P(oi[i],z1),P(oi[j],z1),P(io[j],z1),P(io[i],z1)],cap);
   this.face([P(outer[i],z0),P(outer[j],z0),P(outer[j],zb),P(outer[i],zb)],side);
   this.face([P(inner[j],z0),P(inner[i],z0),P(inner[i],zb),P(inner[j],zb)],wall||side);
   if(bevel){
    this.face([P(outer[i],zb),P(outer[j],zb),P(oi[j],z1),P(oi[i],z1)],lip||cap);
    this.face([P(inner[j],zb),P(inner[i],zb),P(io[i],z1),P(io[j],z1)],lip||cap);
   }
   this.face([P(inner[i],z0),P(inner[j],z0),P(outer[j],z0),P(outer[i],z0)],side);
  }
  return this;
 }
 // Chamfered block, centred.
 box(x,y,z,w,h,d,{bevel=0,side,cap,lip}={}){
  const m=this.m.clone();this.m.multiply(new T.Matrix4().makeTranslation(x,y,z));
  const a=w/2,b=h/2;
  this.extrude([[-a,-b],[a,-b],[a,b],[-a,b]],-d/2,d/2,{bevel,backBevel:bevel,side,cap,lip});
  this.m.copy(m);return this;
 }
 // Convex solid from rings of points (each ring counter-clockwise from outside).
 loft(rings,{capA=true,capB=true,col}={}){
  const n=rings[0].length;
  for(let r=0;r<rings.length-1;r++)for(let i=0;i<n;i++){
   const j=(i+1)%n,A=rings[r],B=rings[r+1],c=typeof col==='function'?col(r,i):col;
   this.tri(A[i],A[j],B[j],c);this.tri(A[i],B[j],B[i],c);
  }
  if(capA)this.face([...rings[0]].reverse(),typeof col==='function'?col(-1,0):col);
  if(capB)this.face(rings[rings.length-1],typeof col==='function'?col(rings.length,0):col);
  return this;
 }
 // Smooth turned solid around y. profile: [[radius,y],...] from bottom to top.
 lathe(profile,segments=32,{smooth=true,col,arc=TAU,start=0}={}){
  const nn=profile.map((q,i)=>{
   const a=profile[Math.max(0,i-1)],b=profile[Math.min(profile.length-1,i+1)];
   const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return [dy/l,-dx/l];
  });
  for(let i=0;i<profile.length-1;i++)for(let j=0;j<segments;j++){
   const a=start+j/segments*arc,b=start+(j+1)/segments*arc;
   const P=(k,t)=>V(profile[k][0]*Math.sin(t),profile[k][1],profile[k][0]*Math.cos(t));
   const N=(k,t)=>V(nn[k][0]*Math.sin(t),nn[k][1],nn[k][0]*Math.cos(t));
   const c=typeof col==='function'?col(i,j):col;
   if(smooth){this.tri(P(i,a),P(i,b),P(i+1,b),c,N(i,a),N(i,b),N(i+1,b));this.tri(P(i,a),P(i+1,b),P(i+1,a),c,N(i,a),N(i+1,b),N(i+1,a))}
   else{this.tri(P(i,a),P(i,b),P(i+1,b),c);this.tri(P(i,a),P(i+1,b),P(i+1,a),c)}
  }
  return this;
 }
 rod(a,b,r,sides=10,{r2=r,col,smooth=true}={}){
  const m=this.m.clone(),d=b.clone().sub(a),len=d.length();
  const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize());
  this.m.multiply(new T.Matrix4().compose(a,q,V(1,1,1)));
  this.lathe([[1e-4,0],[r,0]],sides,{smooth:false,col});this.lathe([[r,0],[r2,len]],sides,{smooth,col});this.lathe([[r2,len],[1e-4,len]],sides,{smooth:false,col});
  this.m.copy(m);return this;
 }
 geometry(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));
  g.computeBoundingSphere();return g;
 }
 mesh(material){return new T.Mesh(this.geometry(),material)}
}
// Mitred polygon offset (positive = inwards for counter-clockwise outlines).
export function inset(pts,d){
 const n=pts.length;
 return pts.map((p,i)=>{
  const a=pts[(i+n-1)%n],b=pts[(i+1)%n];
  let ux=p[0]-a[0],uy=p[1]-a[1],vx=b[0]-p[0],vy=b[1]-p[1];
  const ul=Math.hypot(ux,uy)||1,vl=Math.hypot(vx,vy)||1;ux/=ul;uy/=ul;vx/=vl;vy/=vl;
  let mx=-uy-vy,my=ux+vx;const ml=Math.hypot(mx,my)||1;mx/=ml;my/=ml;
  const k=d/Math.max(.3,mx*-uy+my*ux);
  return [p[0]+mx*k,p[1]+my*k];
 });
}
// Curved block in the xy plane, extruded in z. Radii may be [near,far] pairs.
export function sector(f,r0,r1,a0,a1,z0,z1,n,{bevel=.02,cap,lip,side}={}){
 const p=[],A=Array.isArray(r1)?r1:[r1,r1],B=Array.isArray(r0)?r0:[r0,r0];
 for(let i=0;i<=n;i++){const u=i/n,a=mix(a0,a1,u),r=mix(A[0],A[1],u);p.push([Math.cos(a)*r,Math.sin(a)*r])}
 for(let i=n;i>=0;i--){const u=i/n,a=mix(a0,a1,u),r=mix(B[0],B[1],u);p.push([Math.cos(a)*r,Math.sin(a)*r])}
 f.extrude(a1>a0?p:p.reverse(),z0,z1,{bevel,cap,lip,side,backBevel:bevel});return f;
}
export const ngon=(n,r,a=PI/2)=>Array.from({length:n},(_,i)=>[r*Math.cos(a+i*TAU/n),r*Math.sin(a+i*TAU/n)]);

// ------------------------------------------------------------- surface baking
const canvas=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
export {canvas};
export function texture(source,{srgb=false,repeat=1,aniso=4,nearest=false}={}){
 const t=source instanceof HTMLCanvasElement?new T.CanvasTexture(source):source;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(repeat);t.anisotropy=aniso;
 t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.needsUpdate=true;return t;
}
// Tiling value noise, evaluated on a lattice so a bake stays below a frame or two.
const fields=new Map();
export function noiseField(...o){const k='n'+o;let f=fields.get(k);if(!f){const g=noiseRows(...o);for(;;){const q=g.next();if(q.done){f=q.value;break}}if(growing)fields.set(k,f)}return f}
export function crackField(...o){const k='c'+o;let f=fields.get(k);if(!f){const g=crackRows(...o);for(;;){const q=g.next();if(q.done){f=q.value;break}}if(growing)fields.set(k,f)}return f}
// The recipes a giant is going to ask for, worked out in the pauses between frames.
let growing=0;
export async function grow(recipes){
 growing++;
 for(const [kind,...o]of recipes){const k=kind+o;if(fields.has(k))continue;const g=(kind==='c'?crackRows:noiseRows)(...o);for(;;){const q=g.next();if(q.done){fields.set(k,q.value);break}await turn()}}
 return ()=>{if(!--growing)fields.clear()};
}
function* noiseRows(n,cells,octaves,seed,ridged=false){
 const f=new Float32Array(n*n);let amp=1,total=0,c=cells;
 for(let o=0;o<octaves;o++,c*=2,amp*=.5){
  if(c>n)break;
  const r=rng(seed+o*7919),g=new Float32Array(c*c);for(let i=0;i<g.length;i++)g[i]=r();
  const step=c/n,xi=new Int32Array(n),xj=new Int32Array(n),xf=new Float32Array(n);
  for(let x=0;x<n;x++){const v=x*step,i=Math.floor(v),q=v-i;xi[x]=i%c;xj[x]=(i+1)%c;xf[x]=q*q*(3-2*q)}
  for(let y=0;y<n;y++){
   const a=xi[y]*c,b=xj[y]*c,k=xf[y];
   for(let x=0;x<n;x++){
    const i=xi[x],j=xj[x],q=xf[x];
    let v=(g[a+i]*(1-q)+g[a+j]*q)*(1-k)+(g[b+i]*(1-q)+g[b+j]*q)*k;
    if(ridged)v=1-Math.abs(v*2-1);
    f[y*n+x]+=v*amp;
   }
   if((y&63)===63)yield;
  }
  total+=amp;
 }
 for(let i=0;i<f.length;i++)f[i]/=total;
 return f;
}
// A map is only worked out when the chip asks for it: some of what a giant brings along is never looked at.
const later=(n,fill)=>{const t=new T.DataTexture(null,n,n);let d=null;t.image={width:n,height:n,get data(){if(!d){d=fill(new Uint8Array(n*n*4));fill=null}return d}};t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;return t};
// Tangent-space normals from a tiling height field.
export function normals(h,n,strength=2){
 return texture(later(n,d=>{
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const l=h[y*n+(x+n-1)%n],r=h[y*n+(x+1)%n],a=h[((y+n-1)%n)*n+x],b=h[((y+1)%n)*n+x];
   const nx=(l-r)*strength,ny=(a-b)*strength,k=127.5/Math.sqrt(nx*nx+ny*ny+1),i=4*(y*n+x);
   d[i]=127.5+nx*k;d[i+1]=127.5+ny*k;d[i+2]=127.5+k;d[i+3]=255;
  }return d}));
}
export function dataMap(n,fn,srgb=false){
 return texture(later(n,d=>{for(let i=0;i<n*n;i++){const c=fn(i%n,i/n|0,i);d[4*i]=clamp(c[0])*255;d[4*i+1]=clamp(c[1])*255;d[4*i+2]=clamp(c[2])*255;d[4*i+3]=c[3]===undefined?255:clamp(c[3])*255}return d}),{srgb});
}
const memo=new Map();
export const rest=turn;
export const once=(key,make)=>{if(!memo.has(key))memo.set(key,make());return memo.get(key)};
export function forget(){for(const v of memo.values())for(const t of [v].flat())(t?.isTexture?[t]:Object.values(t||{})).forEach(x=>x?.isTexture&&x.dispose());memo.clear()}

// Armour plate: recursive panel seams, hatches, fasteners, scuffs.
export const plating=(seed=11,{n=512,cells=3,depth=1}={})=>once('plate'+seed+n+cells,()=>{
 const c=canvas(n),g=c.getContext('2d',{willReadFrequently:true}),r=rng(seed);
 g.fillStyle='#808080';g.fillRect(0,0,n,n);
 const line=(x,y,u,v,w=2,k=40)=>{
  g.lineCap='butt';g.strokeStyle=`rgb(${k},${k},${k})`;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  g.strokeStyle='rgba(190,190,190,.5)';g.lineWidth=1;g.beginPath();g.moveTo(x+1.6,y+1.6);g.lineTo(u+1.6,v+1.6);g.stroke();
 };
 (function split(x,y,w,h,d){
  if(d<=0||w<n/18||h<n/18||r()<.08*(3-d)){
   const tone=112+r()*34|0;g.fillStyle=`rgb(${tone},${tone},${tone})`;g.fillRect(x+2,y+2,w-3,h-3);
   if(r()<.3&&w>34&&h>30){const m=7+r()*5;g.strokeStyle='rgb(70,70,70)';g.lineWidth=1.6;g.strokeRect(x+m,y+m,w-2*m,h-2*m)}
   if(r()<.24&&w>40&&h>26)for(let i=0;i<5;i++)line(x+w*.25,y+h*.3+i*5,x+w*.7,y+h*.3+i*5,1.8,52);
   g.fillStyle='rgb(82,82,82)';for(const [a,b]of[[6,6],[w-7,6],[6,h-7],[w-7,h-7]])if(r()<.55){g.beginPath();g.arc(x+a,y+b,1.7,0,TAU);g.fill()}
   return;
  }
  const v=w>h*1.1||(w>h*.9&&r()<.5),k=.28+.44*r();
  if(v){split(x,y,w*k,h,d-1);split(x+w*k,y,w-w*k,h,d-1);line(x+w*k,y,x+w*k,y+h)}
  else{split(x,y,w,h*k,d-1);split(x,y+h*k,w,h-h*k,d-1);line(x,y+h*k,x+w,y+h*k)}
 })(0,0,n,n,cells+3);
 line(0,1,n,1,2.4);line(1,0,1,n,2.4);
 const px=g.getImageData(0,0,n,n).data,grain=noiseField(n,8,6,seed+3),streak=noiseField(n,64,3,seed+9);
 const h=new Float32Array(n*n);for(let i=0;i<h.length;i++)h[i]=px[4*i]/255*1.0*depth+grain[i]*.05+streak[i]*.02;
 return {normalMap:normals(h,n,4.2),
  // g = roughness, b = metalness
  orm:dataMap(n,(x,y,i)=>{const v=px[4*i]/255,s=grain[i]*.45+streak[i]*.2;return [1,clamp(.24+s*.75+(v<.36?.3:0)),clamp(1.05-s*.28)]}),
  map:dataMap(n,(x,y,i)=>{const v=px[4*i]/255,k=(v<.33?.34:.80+.6*(v-.46))+.42*(grain[i]-.5)+.16*(streak[i]-.5);return [k,k,k]},true)};
});
// Worked metal without seams, for parts whose plates are modelled.
export const brushed=(seed=4,{n=256}={})=>once('brushed'+seed,()=>{
 const a=noiseField(n,4,6,seed),b=noiseField(n,64,3,seed+2),h=new Float32Array(n*n),r=rng(seed+5);
 for(let i=0;i<h.length;i++)h[i]=a[i]*.12+b[i]*.05;
 for(let k=0;k<150;k++){let x=r()*n,y=r()*n;const l=6+r()*46,q=(r()-.5)*1.2,d=(r()<.5?-1:1)*(.03+.05*r());for(let i=0;i<l;i++){h[((y+i*q+n*4)%n|0)*n+((x+i)%n|0)]+=d}}
 return {normalMap:normals(h,n,2.6),
  orm:dataMap(n,(x,y,i)=>[1,clamp(.34+.62*(a[i]-.4)+.3*(b[i]-.5)),clamp(1.02-.35*(a[i]-.4))]),
  map:dataMap(n,(x,y,i)=>{const k=.84+.5*(a[i]-.5)+.22*(b[i]-.5);return [k,k,k]},true)};
});
// Fractured stone.
export const stone=(seed=5,{n=512,strength=5.5,cells=4}={})=>once('stone'+seed+n+cells,()=>{
 const a=noiseField(n,cells,7,seed),b=noiseField(n,cells*2,5,seed+77,true),h=new Float32Array(n*n);
 for(let i=0;i<h.length;i++)h[i]=a[i]*.72+Math.pow(b[i],3)*-.24+b[i]*.18;
 return {height:h,normalMap:normals(h,n,strength),
  map:dataMap(n,(x,y,i)=>{const k=.70+.95*(a[i]-.5)-.55*Math.pow(b[i],7);return [k,k*.985,k*.97]},true),
  orm:dataMap(n,(x,y,i)=>[1,clamp(.72+.4*(a[i]-.5)),0])};
});
// Cell borders (0 on a crack) for lava fissures, ice and marble.
function* crackRows(n,count,seed,warp=.06){
 const r=rng(seed),pts=[];for(let j=0;j<count;j++)for(let i=0;i<count;i++)pts.push((i+.1+.8*r())/count,(j+.1+.8*r())/count);
 const wx=noiseField(n,6,4,seed+5),wy=noiseField(n,6,4,seed+6),f=new Float32Array(n*n);
 for(let y=0;y<n;y++){if((y&31)===31)yield;for(let x=0;x<n;x++){
  const i=y*n+x,u=x/n+(wx[i]-.5)*warp*2,v=y/n+(wy[i]-.5)*warp*2,cx=Math.floor(u*count),cy=Math.floor(v*count);
  let d1=9,d2=9;
  for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
   const gx=(cx+a+count*4)%count,gy=(cy+b+count*4)%count,k=2*(gy*count+gx);
   let dx=pts[k]-u,dy=pts[k+1]-v;dx-=Math.round(dx);dy-=Math.round(dy);
   const d=dx*dx+dy*dy;if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d;
  }
  f[i]=(Math.sqrt(d2)-Math.sqrt(d1))*count;
 }}
 return f;
}

// -------------------------------------------------------------- image lighting
// A softbox studio. `panels`: [colour, power, direction, width, height].
export function studio(renderer,{sky=0x101522,ground=0x08080c,power=1,panels=[],blur=.02}={}){
 const s=new T.Scene();
 const dome=new T.Mesh(new T.SphereGeometry(20,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
  uniforms:{a:{value:hex(sky).multiplyScalar(power)},b:{value:hex(ground).multiplyScalar(power)}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 d;uniform vec3 a,b;void main(){float y=normalize(d).y;gl_FragColor=vec4(mix(b,a,smoothstep(-.35,.5,y)),1.);}'}));
 s.add(dome);
 for(const [c,k,dir,w,h]of panels){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:hex(c).multiplyScalar(k),side:T.DoubleSide}));
  m.position.set(...dir).normalize().multiplyScalar(9);m.lookAt(0,0,0);s.add(m);
 }
 const old=renderer.toneMapping,xr=renderer.getRenderTarget();renderer.toneMapping=T.NoToneMapping;
 const gen=new T.PMREMGenerator(renderer),rt=gen.fromScene(s,blur,.1,60);
 renderer.toneMapping=old;renderer.setRenderTarget(xr);gen.dispose();
 s.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
 return rt;
}
// PBR shell with an optional rim light. The rim replaces per-boss lamps, so
// a fight never changes the light count (and never recompiles the world).
export function alloy(o={},{rim=0x000000,rimPower=0,rimWidth=3,rimDir=[0,.35,-.4]}={}){
 const {plate,...rest}=o;
 const m=new T.MeshStandardMaterial({vertexColors:true,...(plate?{normalMap:plate.normalMap,roughnessMap:plate.orm,metalnessMap:plate.orm,map:plate.map}:{}),...rest});
 return rimPower?rimLight(m,rim,rimPower,rimWidth,rimDir):m;
}
export function rimLight(m,color,power,width=3,dir=[0,.35,-.4]){
 const u=m.userData.rim={rimColor:{value:hex(color)},rimPower:{value:power},rimWidth:{value:width},rimDir:{value:V(...dir)}};
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u);
  s.fragmentShader='uniform vec3 rimColor,rimDir;uniform float rimPower,rimWidth;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   {vec3 e=normalize(vViewPosition);float f=pow(1.-clamp(dot(normal,e),0.,1.),rimWidth);
    float w=clamp(.5+.5*dot(normal,normalize(rimDir)),0.,1.);outgoingLight+=rimColor*(f*rimPower*w*w);}
   #include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=>'rim';
 return m;
}

// Glows lose strength in haze at the same rate as lit surfaces do.
const airy=(o,m,extra)=>{m.uniforms.air={value:0};o.onBeforeRender=(_,scene)=>{extra?.();const d=scene.fog?.density||0;if(m.uniforms.air.value!==d||extra){m.uniforms.air.value=d;m.uniformsNeedUpdate=true}};return o};
const AIR='uniform float air;varying float vAir;',THIN='vAir=exp(-air*air*';
// ------------------------------------------------------------------ neon tubes
// Camera-facing capsules: a white-hot core and a gaussian sleeve. MAX blending
// keeps joints from piling up. Widths are in the parent's units.
const neonVertex=`
 attribute vec3 other;attribute vec4 corner;attribute vec3 tint;
 uniform float width,scale;uniform vec2 aspect;
 varying vec2 q;varying float len;varying vec3 col;uniform float air;varying float vAir;
 void main(){
  vec4 a=modelViewMatrix*vec4(position,1.),b=modelViewMatrix*vec4(other,1.);
  float w=width*scale*corner.z;
  vec3 d=b.xyz-a.xyz;float l=length(d);d/=max(l,1e-5);
  vec3 side=normalize(cross(d,-normalize(a.xyz)));
  vec3 p=a.xyz-d*w*1.0+side*corner.y*w;
  len=l/w;q=corner.x>.5?vec2(len+1.,-corner.y):vec2(-1.,corner.y);
  col=tint;vAir=exp(-air*air*p.z*p.z);
  gl_Position=projectionMatrix*vec4(p,1.);
 }`;
const neonFragment=`
 uniform float power,core;uniform vec3 gain;varying vec2 q;varying float len,vAir;varying vec3 col;
 void main(){
  float x=q.x<0.?-q.x:max(0.,q.x-len);
  float d=length(vec2(x,q.y));
  float glow=exp(-d*d*5.5)*.42+exp(-d*2.9)*.18-.012;
  float hot=smoothstep(core,core*.42,d);
  vec3 k=col*gain;vec3 c=k*max(0.,glow)*power+mix(k,vec3(1.),.5*k+.12)*hot*min(1.3,power);
  gl_FragColor=vec4(c*vAir,1.);
 }`;
export function neon(lines,{width=.05,core=.2,power=1,color=0xffffff,additive=false,depthTest=true}={}){
 const p=[],o=[],k=[],t=[],idx=[];
 const seg=(a,b,c,w)=>{
  const i=p.length/3;
  for(const [e,s]of[[0,-1],[0,1],[1,-1],[1,1]]){
   const A=e?b:a,B=e?a:b;p.push(A.x,A.y,A.z);o.push(B.x,B.y,B.z);
   k.push(e,e?-s:s,w,0);t.push(c.r,c.g,c.b);
  }
  idx.push(i,i+2,i+1,i+1,i+2,i+3);
 };
 for(const L of lines){
  const pts=L.points||L,c=hex(L.color??color),w=L.width??1;
  // display-referred: undo the sRGB decode Color applied
  c.convertLinearToSRGB();
  for(let i=0;i<pts.length-1;i++)seg(pts[i],pts[i+1],c,w);
  if(L.closed)seg(pts[pts.length-1],pts[0],c,w);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('other',new T.Float32BufferAttribute(o,3));
 g.setAttribute('corner',new T.Float32BufferAttribute(k,4));g.setAttribute('tint',new T.Float32BufferAttribute(t,3));g.setIndex(idx);
 const m=new T.ShaderMaterial({vertexShader:neonVertex,fragmentShader:neonFragment,transparent:true,depthWrite:false,depthTest,side:T.DoubleSide,
  uniforms:{width:{value:width},scale:{value:1},power:{value:power},core:{value:core},gain:{value:V(1,1,1)},aspect:{value:new T.Vector2(1,1)}},
  ...(additive?{blending:T.AdditiveBlending}:{blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor})});
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=20;
 airy(mesh,m,()=>{m.uniforms.scale.value=mesh.matrixWorld.getMaxScaleOnAxis()});
 mesh.power=v=>{m.uniforms.power.value=v;mesh.visible=v>.01};
 mesh.gain=(r,g,b)=>m.uniforms.gain.value.set(r,g,b);
 return mesh;
}

// ------------------------------------------------------------ billboards, dust
const glowMap=()=>once('glow',()=>dataMap(64,(x,y)=>{const d=Math.hypot(x-31.5,y-31.5)/31.5,v=d>1?0:Math.pow(1-d,2.3);return [v,v,v,v]}));
export function halo(color,size,power=1,o={}){
 const c=hex(color).convertLinearToSRGB().multiplyScalar(power);
 const s=new T.Sprite(new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,
  uniforms:{map:{value:glowMap()},tint:{value:c},power:{value:1},ratio:{value:new T.Vector2(o.x||1,o.y||1)}},
  vertexShader:`uniform vec2 ratio;varying vec2 p;${AIR}void main(){p=uv;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);v.xy+=position.xy*s*ratio;${THIN}v.z*v.z);gl_Position=projectionMatrix*v;}`,
  fragmentShader:`uniform sampler2D map;uniform vec3 tint;uniform float power;varying vec2 p;varying float vAir;void main(){gl_FragColor=vec4(tint*texture2D(map,p).r*power*vAir,1.);}`}));airy(s,s.material);
 s.scale.setScalar(size);s.renderOrder=o.order??14;s.power=v=>{s.material.uniforms.power.value=v;s.visible=v>.004};
 return s;
}
// Drifting motes that wrap in a box. mode: 0 rise, 1 fall, 2 swirl round y.
export function motes(count,{size=[1,1,1],color=0xffffff,color2=color,px=2.4,speed=.3,mode=0,seed=7,power=1}={}){
 const r=rng(seed),p=[],k=[];
 for(let i=0;i<count;i++){p.push((r()-.5)*size[0],(r()-.5)*size[1],(r()-.5)*size[2]);k.push(r(),r(),r())}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('k',new T.Float32BufferAttribute(k,3));
 const a=hex(color).convertLinearToSRGB(),b=hex(color2).convertLinearToSRGB();
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{time:{value:0},span:{value:V(...size)},a:{value:a},b:{value:b},px:{value:px},speed:{value:speed},power:{value:power},height:{value:800}},
  defines:{MODE:mode},
  vertexShader:`attribute vec3 k;uniform vec3 span;uniform float time,px,speed,height;varying vec3 c;varying float e;uniform vec3 a,b;${AIR}
   void main(){vec3 p=position;float t=time*speed*(.4+k.x);
   #if MODE==0
    p.y=mod(p.y+t*span.y*.16+span.y*.5,span.y)-span.y*.5;p.x+=sin(t*1.7+k.y*6.3)*span.x*.02;
   #elif MODE==1
    p.y=mod(p.y-t*span.y*.16+span.y*.5,span.y)-span.y*.5;p.x+=sin(t*1.3+k.y*6.3)*span.x*.03;
   #else
    float s=t*.5,cs=cos(s),sn=sin(s);p.xz=mat2(cs,-sn,sn,cs)*p.xz;p.y+=sin(t+k.y*6.3)*span.y*.03;
   #endif
   vec4 v=modelViewMatrix*vec4(p,1.);${THIN}v.z*v.z);gl_Position=projectionMatrix*v;
   gl_PointSize=clamp(px*(.4+k.z*1.3)*height*.0016*projectionMatrix[1][1]*60./max(1.,-v.z),1.,26.);
   c=mix(a,b,k.y);e=(.35+.65*k.x)*(.62+.38*sin(time*(1.+k.z*3.)+k.y*20.));}`,
  fragmentShader:`varying vec3 c;varying float e,vAir;uniform float power;void main(){float d=length(gl_PointCoord-.5)*2.;float f=max(0.,1.-d);gl_FragColor=vec4(c*f*f*e*power*vAir,1.);}`});
 const o=airy(new T.Points(g,m),m);o.frustumCulled=false;o.renderOrder=22;o.tick=t=>{m.uniforms.time.value=t};return o;
}
// Soft moving banks of haze on facing planes. Cheap, depth-tested.
export function mist({w=100,h=20,color=0xffffff,power=.4,seed=3,scale=[3,1],speed=.02,additive=true,fade=.5}={}){
 const map=once('mist',()=>{const f=noiseField(256,5,6,91);return dataMap(256,(x,y,i)=>[f[i],f[i],f[i]])});
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:additive?T.AdditiveBlending:T.NormalBlending,
  uniforms:{map:{value:map},tint:{value:hex(color).convertLinearToSRGB()},power:{value:power},time:{value:0},s:{value:new T.Vector2(...scale)},o:{value:new T.Vector2(seed*.137,seed*.311)},speed:{value:speed},fade:{value:fade}},
  vertexShader:`varying vec2 p;${AIR}void main(){p=uv;vec4 v=modelViewMatrix*vec4(position,1.);${THIN}v.z*v.z);gl_Position=projectionMatrix*v;}`,
  fragmentShader:`varying vec2 p;varying float vAir;uniform sampler2D map;uniform vec3 tint;uniform vec2 s,o;uniform float power,time,speed,fade;
   void main(){vec2 q=p*s+o;float a=texture2D(map,q+vec2(time*speed,0.)).r,b=texture2D(map,q*1.9-vec2(time*speed*1.6,.3)).r;
   float v=smoothstep(.36,.82,a*.62+b*.44);
   v*=vAir*smoothstep(0.,.22,p.x)*smoothstep(1.,.78,p.x)*smoothstep(0.,.12,p.y)*pow(1.-p.y,fade*2.);
   ${additive?'gl_FragColor=vec4(tint*v*power,1.);':'gl_FragColor=vec4(tint,v*power);'}}`});
 const o=airy(new T.Mesh(new T.PlaneGeometry(w,h),m),m);o.renderOrder=12;o.tick=t=>{m.uniforms.time.value=t};return o;
}
// Merge plain geometries that share a material.
export function dispose(root){
 const seen=new Set();
 root.traverse(o=>{
  if(o.isInstancedMesh)seen.add(o);if(o.geometry)seen.add(o.geometry);
  for(const m of [o.material].flat())if(m)seen.add(m);
 });
 seen.forEach(x=>x.dispose?.());
}
// Pieces that leave their seat when the boss is beaten. Closed form in time.
export function burst(parts,seed=9){
 const r=rng(seed);
 const list=parts.map(o=>({o,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone(),d:V(r()-.5,r()-.35,r()-.3).normalize(),v:.6+1.3*r(),a:V(r()-.5,r()-.5,r()-.5).normalize(),w:(r()-.5)*7}));
 const q=new T.Quaternion();
 return k=>{for(const e of list){
  const u=1-Math.exp(-k*2.1);
  e.o.position.copy(e.p).addScaledVector(e.p.lengthSq()>.02?e.p.clone().normalize().lerp(e.d,.35):e.d,u*e.v*1.25);e.o.position.y-=k*k*.16;
  e.o.quaternion.copy(e.q).premultiply(q.setFromAxisAngle(e.a,e.w*u));
 }};
}
// Put a far object at a screen fraction, whatever the frame's shape.
export function pin(o,cam,sx,sy,depth){
 const h=Math.tan(cam.fov*PI/360)*depth;
 o.position.set((sx*2-1)*cam.aspect*h,(1-sy*2)*h,-depth).applyQuaternion(cam.quaternion).add(cam.position);
}

// A plate laid on any flat polygon in space: raised, chamfered, a hair apart
// from its neighbours. Points run counter-clockwise seen from outside.
// Which way is out is settled here: away from `heart`, the middle of the head.
const outward=(pts,heart)=>{const c=V(),n=V();for(const p of pts)c.add(p);c.multiplyScalar(1/pts.length);
 for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];n.x+=(a.y-b.y)*(a.z+b.z);n.y+=(a.z-b.z)*(a.x+b.x);n.z+=(a.x-b.x)*(a.y+b.y)}
 return n.dot(c.sub(heart))<0?[...pts].reverse():pts};
const HEART=V(0,0,-.45);
export const bedface=(f,pts,col,heart=HEART)=>f.face(outward(pts,heart),col);
export function panel(f,pts,{h=.02,deep=.03,gap=.006,bevel=.008,cap,lip,side,heart=HEART}={}){
 pts=outward(pts,heart);
 const c=V(),n=V();for(const p of pts)c.add(p);c.multiplyScalar(1/pts.length);
 for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];n.x+=(a.y-b.y)*(a.z+b.z);n.y+=(a.z-b.z)*(a.x+b.x);n.z+=(a.x-b.x)*(a.y+b.y)}n.normalize();
 const x=pts[1].clone().sub(pts[0]);x.addScaledVector(n,-x.dot(n)).normalize();const y=n.clone().cross(x),m=f.m.clone();
 const flat=pts.map(p=>{const q=p.clone().sub(c);return [q.dot(x),q.dot(y)]});
 f.m.multiply(new T.Matrix4().makeBasis(x,y,n).setPosition(c));
 f.extrude(gap?inset(flat,gap):flat,-deep,h,{bevel,cap,lip,side:side??0x120d10});f.m.copy(m);return f;
}
// Both halves of a face from one: the list is the viewer's right.
export const pair=(pts,s)=>s>0?pts.map(p=>V(...p)):pts.map(p=>V(-p[0],p[1],p[2])).reverse();

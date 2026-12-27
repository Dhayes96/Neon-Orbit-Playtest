// Terra. Draws the worlds that were carved and lit in the forge. Each vertex
// carries the light that reaches it; the shader adds what depends on the eye:
// surface scans, the sun's gleam, the sky in wet stone, glow and air.
import * as T from './vendor/three.module.min.js';
import {turn} from './stagehand.mjs';
const at=n=>new URL('../worlds/'+n,import.meta.url).href;
export const KIND={ROCK:0,DUST:1,STONE:2,PANEL:3,GLOW:4,LAVA:5,ICE:6,WATER:7};
// ---------------------------------------------------------------- unpacking
async function inflate(buf){
 if(typeof DecompressionStream!=='undefined')return new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
 return slowInflate(new Uint8Array(buf));
}
// Browsers from before DecompressionStream.
function slowInflate(src){
 let pos=2,bit=0,hold=0,out=new Uint8Array(1<<22),n=0;
 const need=k=>{while(bit<k){hold|=src[pos++]<<bit;bit+=8}const v=hold&((1<<k)-1);hold>>>=k;bit-=k;return v};
 const room=k=>{if(n+k>out.length){const b=new Uint8Array(Math.max(out.length*2,n+k));b.set(out);out=b}};
 const tree=l=>{const c=new Uint16Array(16),o=new Uint16Array(16),s=new Uint16Array(l.length);for(const x of l)c[x]++;c[0]=0;for(let i=1;i<16;i++)o[i]=o[i-1]+c[i-1];l.forEach((x,i)=>{if(x)s[o[x]++]=i});return {c,s}};
 const read=t=>{let code=0,first=0,index=0;for(let i=1;i<16;i++){code|=need(1);const c=t.c[i];if(code-c<first)return t.s[index+code-first];index+=c;first=(first+c)<<1;code<<=1}throw Error('bad world')};
 const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LX=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DX=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
 const fl=tree([...Array(288)].map((_,i)=>i<144?8:i<256?9:i<280?7:8)),fd=tree(Array(30).fill(5));
 for(let last=0;!last;){last=need(1);const type=need(2);
  if(!type){hold=bit=0;const k=src[pos]|src[pos+1]<<8;pos+=4;room(k);out.set(src.subarray(pos,pos+k),n);n+=k;pos+=k;continue}
  let L=fl,D=fd;if(type===2){const a=need(5)+257,b=need(5)+1,c=need(4)+4,q=Array(19).fill(0);for(let i=0;i<c;i++)q[[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15][i]]=need(3);const t=tree(q),z=[];while(z.length<a+b){const s=read(t);if(s<16)z.push(s);else{const v=s===16?z[z.length-1]:0;let k=s===16?3+need(2):s===17?3+need(3):11+need(7);while(k--)z.push(v)}}L=tree(z.slice(0,a));D=tree(z.slice(a))}
  for(;;){let s=read(L);if(s<256){room(1);out[n++]=s}else if(s===256)break;else{s-=257;const k=LB[s]+need(LX[s]),d=read(D),b=DB[d]+need(DX[d]);room(k);for(let i=0;i<k;i++,n++)out[n]=out[n-b]}}
 }
 return out.subarray(0,n);
}
// The page comes first: worlds start travelling once everything else has landed.
// Worlds are big. Nothing is fetched until something is about to show one, or the game says it is a good time.
let open=null;const settled=typeof document==='undefined'?Promise.resolve():new Promise(go=>{open=go});
export const wake=()=>open?.();
async function unpack(name){
 await settled;
 // phones lose downloads: a world is asked for again, twice, before anything older stands in for it
 let data=null;for(let i=0;!data;i++)try{const res=await fetch(at(name));if(!res.ok)throw Error(name+' '+res.status);data=await res.arrayBuffer()}catch(e){if(i>=2)throw e;await new Promise(go=>setTimeout(go,600+1600*i))}
 const raw=await inflate(data),size=new DataView(raw.buffer,raw.byteOffset).getUint32(0,true);await turn();
 const head=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+size)));let o=4+size;
 const plane16=(n,k)=>{const lo=raw.subarray(o,o+n*k*0+n),r=[];for(let i=0;i<k*2;i++)r.push(raw.subarray(o+i*n,o+(i+1)*n));o+=n*k*2;return r};
 const weave=(n,k,T_)=>{const a=new T_(n*4);for(let j=0;j<k;j++){const p=raw.subarray(o+j*n,o+(j+1)*n);for(let i=0;i<n;i++)a[i*4+j]=p[i]}o+=n*k;return a};
 const parts=[];
 for(const p of head.parts){await turn();
  const n=p.n,P=new Uint16Array(n*4),q=plane16(n,3);
  for(let k=0;k<3;k++){const lo=q[k*2],hi=q[k*2+1];let v=0;for(let i=0;i<n;i++){const z=lo[i]|hi[i]<<8;v=v+((z>>>1)^-(z&1))&65535;P[i*4+k]=v}}
  const N=weave(n,3,Int8Array);let U=null;
  if(p.k===2||p.k===3||p.k===4||p.k===5){U=new Int16Array(n*2);const u=plane16(n,2);for(let k=0;k<2;k++){const lo=u[k*2],hi=u[k*2+1];let v=0;for(let i=0;i<n;i++){const z=lo[i]|hi[i]<<8;v=(v+((z>>>1)^-(z&1)))<<16>>16;U[i*2+k]=v}}}
  await turn();
  const C=weave(n,4,Uint8Array),E=weave(n,4,Uint8Array),I=new Uint16Array(p.t),x=plane16(p.t,1);let top=0;for(let i=0;i<p.t;i++){const d=x[0][i]|x[1][i]<<8;I[i]=top-d;if(!d)top++}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,4,true));g.setAttribute('nor',new T.BufferAttribute(N,4,true));if(U)g.setAttribute('map',new T.BufferAttribute(U,2,false));g.setAttribute('tint',new T.BufferAttribute(C,4,true));g.setAttribute('lit',new T.BufferAttribute(E,4,true));g.setIndex(new T.BufferAttribute(I,1));
  g.boundingSphere=new T.Sphere(new T.Vector3(p.d[0],p.d[1],p.d[2]).multiplyScalar(.5/p.s),Math.hypot(...p.d)*.5/p.s);g.boundingBox=new T.Box3(new T.Vector3(),new T.Vector3(...p.d).divideScalar(p.s));
  parts.push({...p,g});
 }
 return {...head,parts};
}
const shelf=new Map(),landed=new Set();
export const isHere=name=>landed.has(name);
export function fetchWorld(name){let p=shelf.get(name);if(!p){p=unpack(name+'.bin');shelf.set(name,p);p.then(()=>{if(shelf.get(name)===p)landed.add(name)},()=>shelf.delete(name))}return p}
export function dropWorld(name){const p=shelf.get(name);if(!p)return;shelf.delete(name);landed.delete(name);p.then(w=>w.parts.forEach(q=>q.g.dispose())).catch(()=>{})}
// Two worlds at most stay in memory: the one you are in and the one ahead.
export function keepOnly(names){for(const n of[...shelf.keys()])if(!names.has(n))dropWorld(n)}
// ---------------------------------------------------------------- pictures
const pictures=new Map();let sharp=8;
// Unpacked off to the side, so handing it to the chip is only a copy.
const image=async(name,kind='.webp')=>{if(typeof Image==='undefined')return null;const i=new Image();i.decoding='async';i.src=at(name+kind);
 try{await i.decode()}catch{if(!(i.complete&&i.naturalWidth)&&!await new Promise(go=>{if(i.complete)return go(false);i.onload=()=>go(true);i.onerror=()=>go(false)}))return null}return i};
export function picture(name,{srgb=false,repeat=true,mips=true}={}){
 let t=pictures.get(name);if(t)return t;
 t=new T.Texture();t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.userData.done=image(name).then(i=>{if(i){t.image=i;t.needsUpdate=true}});
 t.wrapS=t.wrapT=repeat?T.RepeatWrapping:T.ClampToEdgeWrapping;t.anisotropy=sharp;t.generateMipmaps=mips;t.minFilter=mips?T.LinearMipmapLinearFilter:T.LinearFilter;
 pictures.set(name,t);return t;
}
// A surface scan is two pictures: colour, polish and height, then the normal and the cavities.
const scans=new Map();
export function scan(name){
 let s=scans.get(name);if(s)return s;
 const make=(part,plain)=>{const t=new T.Texture();t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=sharp;t.flipY=false;
  t.userData.done=settled.then(()=>image('scan-'+name+part,'.jpg')).then(i=>{if(!i){console.warn('A surface stays plain.',name);i=document.createElement('canvas');i.width=i.height=1;const c=i.getContext('2d');c.fillStyle=plain;c.fillRect(0,0,1,1)}t.image=i;t.needsUpdate=true});return t};
 s={a:make('-a','rgb(110,210,128)'),n:make('-n','rgb(128,128,190)')};scans.set(name,s);return s;
}
// ----------------------------------------------------------------- shading
const AIR=`
 uniform vec3 airLow,airHigh,sunDir,sunGlow;uniform vec4 air;uniform float born,veil;uniform vec3 skyTone;uniform sampler2D sky;
 vec2 around(vec3 d){return vec2(atan(d.x,-d.z)*.15915494+.5,acos(clamp(d.y,-1.,1.))*.31830989);}
 vec3 heaven(vec3 d,float lod){vec2 q=around(d);vec3 c=textureLod(sky,vec2(q.x,1.-q.y),lod).rgb*skyTone;return c;}
 // air: density, thinning with height, start, share of the sky in it
 vec3 breathe(vec3 col,vec3 ray,float y,float eye){
  float d=length(ray);vec3 v=ray/max(d,.001);float h=air.y;float a=exp(-h*max(-60.,eye)),b=exp(-h*max(-60.,y));float dy=y-eye;float mean=abs(dy)>.5?(a-b)/(h*dy):.5*(a+b);
  float k=veil*(1.-exp(-max(0.,d-air.z)*air.x*mean/veil));
  vec3 tone=mix(airLow,airHigh,smoothstep(-20.,55.,mix(eye,y,.55)));tone=mix(tone,heaven(v,5.)*1.6,air.w);
  float s=max(0.,dot(v,sunDir));tone+=sunGlow*(pow(s,5.)*.5+pow(s,28.));
  return mix(col,tone,clamp(k,0.,1.))*born;
 }`;
const VERT=`
 attribute vec3 nor;attribute vec4 tint,lit;
 #ifdef MAPPED
 attribute vec2 map;varying vec2 st;
 #endif
 uniform vec3 shift;varying vec3 w,n,tr;varying vec4 col,li;
 #ifdef RIVAL
 varying vec3 nl;varying mat3 rm;
 #endif
 void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;tr=w-shift;n=mat3(modelMatrix)*nor;col=vec4(tint.rgb*tint.rgb,tint.a);li=vec4(lit.rgb*lit.rgb*8.,lit.a);
 #ifdef MAPPED
 st=map*.0078125;
 #endif
 #ifdef RIVAL
 float ms=length(modelMatrix[0].xyz);tr=position.xyz*ms;nl=nor;rm=mat3(modelMatrix)/ms;
 #endif
 gl_Position=projectionMatrix*viewMatrix*p;}`;
const BODY=`
 varying vec3 w,n,tr;varying vec4 col,li;uniform float clock,gain,fill;uniform vec3 sunCol,heatA,heatB;uniform vec4 lampP[4];uniform vec3 lampC[4];
 #ifdef MAPPED
 varying vec2 st;
 #endif
 uniform sampler2D ta,tn;uniform float grid;
 #ifdef RIVAL
 varying vec3 nl;varying mat3 rm;uniform vec4 hot;uniform vec3 amb,edge;
 #endif
 ${AIR}
 float ggx(float nh,float r){float a=r*r;a*=a;float d=nh*nh*(a-1.)+1.;return a/(3.14159*d*d);}
 vec3 lamps(vec3 N,vec3 al){vec3 s=vec3(0.);for(int i=0;i<4;i++){if(lampP[i].w<=0.)continue;vec3 d=lampP[i].xyz-w;float q=dot(d,d);float k=1./(1.+q/(lampP[i].w*lampP[i].w));k*=k;s+=lampC[i]*k*max(0.,.25+.75*dot(N,d*inversesqrt(q+.01)));}return s*al;}
 vec3 finish(vec3 al,vec3 N,vec3 G,float rough,float cav,float metal){
  vec3 V=normalize(cameraPosition-w);float ndl=max(0.,dot(N,sunDir)),vis=li.a;vec3 sun=sunCol*ndl*vis;
  float turn=1.+.95*dot(N-G,normalize(vec3(0.,.85,.45)));
  #ifdef RIVAL
  al*=mix(1.,.42,hot.w);vec3 E=li.rgb*amb*max(.3,turn)*mix(.35,1.,cav);
  #else
  vec3 E=li.rgb*fill*max(.25,turn)*mix(.35,1.,cav);
  #endif
  vec3 H=normalize(V+sunDir);float nv=max(.02,dot(N,V)),nh=max(0.,dot(N,H)),vh=max(0.,dot(V,H));
  vec3 F0=mix(vec3(.04),al,metal);vec3 F=F0+(1.-F0)*pow(1.-vh,5.);vec3 Fe=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.);
  vec3 spec=F*ggx(nh,max(rough,.18))*sun*.25*cav;
  vec3 R=reflect(-V,N);float open=clamp(dot(li.rgb,vec3(.55))*1.4,0.,1.)*cav;
  #ifdef FINE
  vec3 env=heaven(R,1.+rough*7.)*2.2+li.rgb*.55;
  #ifdef RIVAL
  env+=amb*(smoothstep(-.1,.9,R.y)*1.7+.25);
  #endif
  spec+=Fe*env*open*(1.-rough*.45);
  #else
  spec+=Fe*li.rgb*.5*open;
  #endif
  vec3 dif=al*(1.-metal)*(sun+E)+al*metal*E*.55;
  #ifdef RIVAL
  return dif+spec+lamps(N,al)+edge*pow(1.-nv,2.6)*(.35+.65*cav)+vec3(1.15,.80,.50)*hot.x*(.07+.93*pow(1.-nv,1.7));
  #else
  return dif+spec+lamps(N,al);
  #endif
 }`;
const SCAN=`
 // Two projections are enough: the third is never the one you are looking at.
 void scan(vec3 p,vec3 N,out vec3 a,out vec3 t,out vec3 bent){
  vec3 q=abs(N),dx=dFdx(p),dy=dFdy(p);ivec3 ma=(q.x>q.y&&q.x>q.z)?ivec3(0,1,2):(q.y>q.z)?ivec3(1,2,0):ivec3(2,0,1);ivec3 mi=(q.x<q.y&&q.x<q.z)?ivec3(0,1,2):(q.y<q.z)?ivec3(1,2,0):ivec3(2,0,1);ivec3 me=ivec3(3)-mi-ma;
  vec2 ua=vec2(p[ma.y],p[ma.z]),um=vec2(p[me.y],p[me.z]);
  vec3 a0=textureGrad(ta,ua,vec2(dx[ma.y],dx[ma.z]),vec2(dy[ma.y],dy[ma.z])).rgb,n0=textureGrad(tn,ua,vec2(dx[ma.y],dx[ma.z]),vec2(dy[ma.y],dy[ma.z])).rgb;
  vec2 k=clamp((vec2(q[ma.x],q[me.x])-.5773)/(1.-.5773),0.,1.);k=pow(k,vec2(1.2))+vec2(1e-4,0.);
  #ifdef FINE
  vec3 a1=textureGrad(ta,um,vec2(dx[me.y],dx[me.z]),vec2(dy[me.y],dy[me.z])).rgb,n1=textureGrad(tn,um,vec2(dx[me.y],dx[me.z]),vec2(dy[me.y],dy[me.z])).rgb;
  #else
  vec3 a1=a0,n1=n0;k.y=0.;
  #endif
  k/=k.x+k.y;a=a0*k.x+a1*k.y;t=n0*k.x+n1*k.y;vec3 b=vec3(0.);vec2 s0=(n0.xy*2.-1.)*k.x,s1=(n1.xy*2.-1.)*k.y;b[ma.y]+=s0.x;b[ma.z]+=s0.y;b[me.y]+=s1.x;b[me.z]+=s1.y;bent=b;
 }`;
const FRAG={
 rock:`${SCAN}
 void main(){vec3 G=normalize(n),a,t,b,a2,t2,b2;vec3 p=tr*grid;
  #ifdef RIVAL
  G=normalize(nl);
  #endif
  scan(p,G,a,t,b);
  #ifdef FINE
  scan(p.yzx*.231+.37,G.yzx,a2,t2,b2);b2=b2.zxy;
  #else
  a2=vec3(.42,.85,.5);t2=vec3(.5,.5,.6);b2=vec3(0.);
  #endif
  #ifdef RIVAL
  b=rm*b;b2=rm*b2;G=normalize(n);
  #endif
  vec3 N=normalize(G+b*1.15+b2*.9);float cav=clamp(t.b*1.25,0.,1.)*mix(.72,1.12,t2.b);
  
  #ifdef SOFT
  float v=a.r*(.80+.45*a2.r);
  #else
  float v=a.r*(.42+1.35*a2.r);
  #endif
  vec3 al=col.rgb*v*2.35;float rough=clamp(a.g-.06,.3,1.);
  al*=mix(1.,.62,smoothstep(.5,.1,a.b)*.7);
  vec3 c=finish(al,N,G,rough,cav,0.);
  // fire in the cracks
  
  #ifndef SOFT
  float h=col.a;if(h>.02){float seam=smoothstep(.40,.17,a.b)*.8+smoothstep(.36,.16,a2.b)*1.1;float beat=.72+.28*sin(clock*.9+tr.z*.11+tr.x*.07);float f=smoothstep(.12,1.05,seam*(.45+h))*smoothstep(.02,.35,h);c+=mix(heatA,heatB,f*f)*f*beat*(1.2+2.6*h)*gain;c+=heatA*.10*h*h*cav;}
  #endif
  gl_FragColor=vec4(breathe(c,w-cameraPosition,w.y,cameraPosition.y),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
 made:`
 void main(){vec3 G=normalize(n);vec2 uv=st*grid;vec3 a=texture2D(ta,uv).rgb,t=texture2D(tn,uv).rgb;
  #ifdef DRESSED
  a.r=mix(.50,a.r,.38);a.g=mix(.42,a.g,.35);t.b=mix(.8,t.b,.45);
  #endif
  #ifdef FINE
  vec3 m=texture2D(ta,uv*.173+.31).rgb;
  #else
  vec3 m=vec3(.42);
  #endif
  vec3 dp=dFdx(w),dq=dFdy(w);vec2 du=dFdx(st),dv=dFdy(st);vec3 r1=cross(dq,G),r2=cross(G,dp);vec3 X=r1*du.x+r2*dv.x,Y=r1*du.y+r2*dv.y;float s=inversesqrt(max(max(dot(X,X),dot(Y,Y)),1e-12));vec2 q=t.xy*2.-1.;
  vec3 N=normalize(G+(X*q.x+Y*q.y)*s*BUMP);float cav=clamp(t.b*1.25,0.,1.);
  vec3 al=col.rgb*a.r*(.62+.9*m.r)*2.2;float rough=clamp(a.g*mix(.75,1.15,m.g),.12,1.);
  vec3 c=finish(al,N,G,rough,cav,METAL);
  gl_FragColor=vec4(breathe(c,w-cameraPosition,w.y,cameraPosition.y),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
 glow:`
 void main(){float beat=.86+.14*sin(clock*1.7+tr.x*.31+tr.z*.17);
  #ifdef RIVAL
  beat=.92+.08*sin(clock*9.+w.x)+1.2*hot.y+.5*hot.x;beat*=1.-.8*hot.w*step(.55,fract(sin(floor(clock*23.))*43.7));
  #endif
 vec3 c=col.rgb*(col.a*2.6*beat*gain)+vec3(.10)*col.a*dot(col.rgb,vec3(.33));
  #ifdef TILES
  vec2 z=st*.36,f=fwidth(z);vec2 e=abs(fract(z)-.5);float ln=smoothstep(.40,.48,max(e.x,e.y))*(1.-smoothstep(.10,.45,max(f.x,f.y)));c*=(1.04-.42*ln)*(.90+.16*sin(floor(z.x)*3.1+floor(z.y)*1.7+clock*1.3)*(1.-smoothstep(.10,.45,max(f.x,f.y))));
  #endif
  gl_FragColor=vec4(breathe(c,w-cameraPosition,w.y,cameraPosition.y),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
 lava:`
 void main(){float fall=smoothstep(.5,.9,col.a);vec2 q=st*mix(vec2(.046,.034),vec2(.13,.022),fall);float sp=mix(.014,.26,fall)*clock;
  vec3 a=texture2D(ta,q+vec2(0.,-sp)).rgb,b=texture2D(ta,q*2.7+vec2(.37,-sp*1.6)).rgb,m=texture2D(ta,q*.29+vec2(.11,-sp*.5)).rgb;vec3 t=texture2D(tn,q+vec2(0.,-sp)).rgb;
  float pulse=.84+.16*sin(clock*.7+tr.z*.06+m.b*8.);
  float vein=smoothstep(.46,.14,a.b)+.45*smoothstep(.40,.12,b.b);float pool=smoothstep(.60,.86,m.b+.16*(a.r-.4));
  float run=.5+.5*sin(st.x*5.+m.b*9.+a.r*4.);float heat=clamp(vein*.62+pool*(.35+.75*b.b)+fall*(-.06+.95*(1.-a.b)*(.55+.6*run)+.30*b.r),0.,1.25)*pulse;
  vec3 c=heatA*smoothstep(.05,.45,heat)*heat*1.7+heatB*pow(max(0.,heat-.50),1.5)*1.9;c*=gain;
  vec3 N=normalize(n+vec3((t.x*2.-1.),0.,(t.y*2.-1.))*.9);vec3 al=vec3(.046,.040,.046)*(.4+1.5*a.r);
  c+=finish(al,N,normalize(n),clamp(a.g*.8,.3,.9),clamp(t.b*1.25,0.,1.),0.)*(1.-.8*min(1.,heat));
  gl_FragColor=vec4(breathe(c,w-cameraPosition,w.y,cameraPosition.y),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
 ice:`${SCAN}
 float vein(vec3 p,vec3 G){vec3 q=abs(G);vec2 u=q.y>q.x&&q.y>q.z?p.xz:q.x>q.z?p.zy:p.xy;return texture2D(ta,u).r;}
 uniform vec3 iceTone;
 void main(){vec3 G=normalize(n),a,t,b;vec3 p=tr*grid;scan(p,G,a,t,b);vec3 V=normalize(cameraPosition-w);
  vec3 N=normalize(G+b*.42);float nv=max(.03,dot(N,V)),g0=max(.03,dot(G,V));float fr=pow(1.-nv,3.6);
  vec3 I=refract(-V,N,.76);float v1=vein(p+I*.13,G),c1=a.g;
  #ifdef FINE
  float v2=vein(p*.63+I*.34+.21,G),v3=vein(p*.37+I*.66+.55,G);
  #else
  float v2=v1*.6,v3=.3;
  #endif
  vec3 E=li.rgb;float lum=dot(E,vec3(.4));vec3 base=col.rgb*iceTone;
  // what the ice lets through, and what it keeps
  float back=pow(max(0.,dot(-V,sunDir)),3.)*.9+max(0.,dot(N,sunDir))*li.a*.75+.18*li.a;
  vec3 c=base*(E*(.55+.75*c1)+sunCol*back*(.30+.55*c1));
  float deep=(.35+1.1*v2+.7*v3)*(.55+.6*a.b);
  c+=base*base*col.a*deep*2.0*gain+base*col.a*(.20+.55*v2*v2)*gain;
  c+=mix(base,vec3(.72,.93,1.),.72)*(a.r*a.r*.55+v1*.20)*(lum+.12*col.a+.25*li.a*sunCol.b);
  // light splits where it leaves
  vec3 rain=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+g0*1.35+c1*.55+dot(tr,vec3(.013,.021,.009))));
  c+=mix(vec3(dot(rain,vec3(.33))),rain,1.35)*base*1.6*fr*(.12+.8*col.a)*(lum*.8+.10)+rain*fr*fr*.10*(lum+.1);
  vec3 R=reflect(-V,N);float rough=clamp(a.g*.0+.10+.25*a.b*.5,.08,.6);
  vec3 env=heaven(R,2.2)*2.2+E*.35;c+=env*(.035+.55*fr);
  vec3 H=normalize(V+sunDir);c+=sunCol*li.a*ggx(max(0.,dot(N,H)),.24)*.10*max(0.,dot(N,sunDir));
  c+=lamps(N,base*.6+.1);
  gl_FragColor=vec4(breathe(c,w-cameraPosition,w.y,cameraPosition.y),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
 deck:`
 uniform sampler2D glass;uniform mat4 glassM;uniform float glassOn;uniform vec3 seam;
 void main(){vec3 V=normalize(cameraPosition-w);vec2 u=tr.xz*grid;float d=length(cameraPosition-w);
  vec3 a=texture2D(ta,u).rgb,t=texture2D(tn,u).rgb,m=texture2D(ta,u.yx*.19+.4).rgb;
  vec2 q=(t.xy*2.-1.)*.055/(1.+d*.015);vec3 N=normalize(vec3(q.x,1.,q.y));float nv=max(.02,dot(N,V));
  float rough=clamp(a.g*.55+m.g*.6-.18,.05,1.);float fr=mix(.14,1.,pow(1.-nv,3.6))*(1.15-.75*rough);
  vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 env=heaven(R,4.)*.6+li.rgb*.55;
  if(glassOn>.5){vec4 k=glassM*vec4(w,1.);vec2 z=k.xy/k.w+q*vec2(.9,1.5);float s=(.004+.020*rough);env=vec3(0.);for(int i=0;i<5;i++){float f=float(i)-2.;env+=textureLod(glass,clamp(z+vec2(sin(f*2.3)*s*.35,f*s),vec2(.002),vec2(.998)),0.).rgb;}env*=.2;}
  vec3 al=col.rgb*(.25+1.0*a.r)*(.55+.8*m.r)*1.5;float cav=clamp(t.b*1.25,0.,1.);
  vec3 c=al*li.rgb*1.25*mix(.4,1.,cav)+env*fr*mix(.55,1.,cav)+lamps(N,vec3(.05,.06,.07)+al*1.4);
  gl_FragColor=vec4(breathe(c,w-cameraPosition,w.y,cameraPosition.y),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
 water:`
 uniform sampler2D glass;uniform mat4 glassM;uniform float glassOn;uniform vec3 seam,under;
 void main(){vec3 V=normalize(cameraPosition-w);float solid=col.a;vec2 u=tr.xz*grid;
  vec3 a=texture2D(ta,u).rgb,t=texture2D(tn,u).rgb,m=texture2D(ta,u*.27+.4).rgb;float d=length(cameraPosition-w);
  vec2 wv=vec2(sin(tr.x*.9+tr.z*.35+clock*1.1)+.6*sin(tr.x*2.1-tr.z*1.3-clock*1.7),cos(tr.z*.8-tr.x*.4+clock*.9)+.6*cos(tr.z*1.9+tr.x*1.6+clock*1.5))*.011*(1.-solid)*STILL;
  vec2 q=(t.xy*2.-1.)*mix(.05,.085,solid)+wv;q*=1./(1.+d*.010);vec3 N=normalize(vec3(q.x,1.,q.y));float nv=max(.02,dot(N,V));
  float fr=mix(CALM,1.,pow(1.-nv,3.2));vec3 R=reflect(-V,N);R.y=abs(R.y);
  vec3 env=heaven(R,1.5+3.*(1.-solid*.5))*1.8+li.rgb*.30;
  if(glassOn>.5){vec4 k=glassM*vec4(w,1.);vec2 z=k.xy/k.w+q*vec2(1.1,1.7);env=textureLod(glass,clamp(z,vec2(.002),vec2(.998)),0.).rgb;}
  vec3 al=col.rgb*(.5+.9*m.g);vec3 c=al*(li.rgb*.9+sunCol*max(0.,dot(N,sunDir))*li.a*.6)+env*fr*mix(vec3(.80,.90,1.),vec3(1.),fr);
  float crack=a.r*smoothstep(.15,.7,m.g)*smoothstep(.35,.9,solid);c+=seam*(crack*crack*(.55+.35*sin(clock*.5+m.g*12.)))*(1./(1.+d*.012))*(.35+dot(li.rgb,vec3(.5)));
  vec3 H=normalize(V+sunDir);if(glassOn<.5)c+=sunCol*li.a*min(4.,ggx(max(0.,dot(N,H)),.22))*.05;
  c+=under*(.25+1.1*m.g*m.g)*(.35+.65*nv)*(1.-.7*solid);
  c+=lamps(N,vec3(.10,.13,.16)+col.rgb);
  gl_FragColor=vec4(breathe(c,w-cameraPosition,w.y,cameraPosition.y),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`};
// One set of dials for a world; its materials all read them.
export function createTerra(look){
 const u={born:{value:1},clock:{value:0},gain:{value:1},fill:{value:1},shift:{value:new T.Vector3()},sunDir:{value:new T.Vector3(...look.sun).normalize()},sunCol:{value:new T.Color(...look.sunCol)},sunGlow:{value:new T.Color(...(look.sunGlow||[0,0,0]))},
  heatA:{value:new T.Color(...(look.heatA||[1,.16,.02]))},heatB:{value:new T.Color(...(look.heatB||[1,.62,.16]))},airLow:{value:new T.Color(...look.airLow)},airHigh:{value:new T.Color(...look.airHigh)},air:{value:new T.Vector4(...look.air)},veil:{value:look.veil||1},
  skyTone:{value:new T.Color(...(look.skyTone||[1,1,1]))},sky:{value:picture('sky-'+look.sky,{srgb:true})},glass:{value:null},glassM:{value:new T.Matrix4()},glassOn:{value:0},seam:{value:new T.Color(...(look.seam||[.1,.5,.6]))},under:{value:new T.Color(...(look.under||[0,0,0]))},iceTone:{value:new T.Color(...(look.iceTone||[1,1,1]))},lampP:{value:[0,1,2,3].map(()=>new T.Vector4())},lampC:{value:[0,1,2,3].map(()=>new T.Vector3())}};
 const made=[];
 function mat(frag,{tex,grid=1,mapped=false,defines={},...o}={}){
  const q={...u,grid:{value:grid}};if(tex){const s=scan(tex);q.ta={value:s.a};q.tn={value:s.n}}else q.ta=q.tn=u.sky;
  const m=new T.ShaderMaterial({uniforms:q,vertexShader:VERT,fragmentShader:BODY+frag,defines:{...(mapped?{MAPPED:1}:{}),...(look.lite?{}:{FINE:1}),...defines},...o});made.push(m);return m;
 }
 const kinds={
  0:()=>mat(FRAG.rock,{tex:look.rock||'rock',grid:look.rockGrid||.085}),
  1:()=>mat(FRAG.rock,{tex:look.dust||'dust',grid:look.dustGrid||.05,defines:look.softDust?{SOFT:1}:{}}),
  2:()=>mat(FRAG.made,{tex:look.stone||'stone',grid:look.stoneGrid||.075,mapped:true,defines:{BUMP:look.dressed?'.35':'1.1',METAL:'0.',...(look.dressed?{DRESSED:1}:{})}}),
  3:()=>mat(FRAG.made,{tex:'panel',grid:look.panelGrid||.11,mapped:true,defines:{BUMP:'1.',METAL:'.55'}}),
  4:()=>mat(FRAG.glow,{mapped:true,side:T.DoubleSide,defines:look.tiles?{TILES:1}:{}}),
  5:()=>mat(FRAG.lava,{tex:'rock',mapped:true,side:T.DoubleSide}),
  6:()=>mat(FRAG.ice,{tex:'ice',grid:look.iceGrid||.075,...(look.thinIce?{side:T.DoubleSide}:{})}),
  7:()=>look.deck?mat(FRAG.deck,{tex:look.deckTex||'panel',grid:look.deckGrid||.075}):mat(FRAG.water,{tex:'ice',grid:look.waterGrid||.045,defines:{STILL:look.still?'0.':'1.',CALM:(look.mirror||.09).toFixed(3)}})};
 // A hull of its own: the same surfaces, with a flash, a charge and a scorch that belong to one ship.
 function skin(amb=[.5,.5,.55],edge=[.1,.12,.2]){
  const hot={value:new T.Vector4()},own={hot,amb:{value:new T.Color(...amb)},edge:{value:new T.Color(...edge)}},mats={};
  const mk={0:()=>mat(FRAG.rock,{tex:'rock',grid:.42,defines:{RIVAL:1}}),2:()=>mat(FRAG.made,{tex:'stone',grid:.55,mapped:true,defines:{RIVAL:1,BUMP:'1.',METAL:'0.'}}),3:()=>mat(FRAG.made,{tex:'panel',grid:.42,mapped:true,defines:{RIVAL:1,BUMP:'.9',METAL:'.62'}}),4:()=>mat(FRAG.glow,{mapped:true,side:T.DoubleSide,defines:{RIVAL:1}}),6:()=>mat(FRAG.ice,{tex:'ice',grid:.5,defines:{RIVAL:1}})};
  return {hot:hot.value,material(k){if(!mats[k]){const m=mats[k]=mk[k]();Object.assign(m.uniforms,own)}return mats[k]}};
 }
 const have={};const material=k=>have[k]||=kinds[k]();
 function set(lite){for(const m of made){const f=!lite;if(!!m.defines.FINE!==f){if(f)m.defines.FINE=1;else delete m.defines.FINE;m.needsUpdate=true}}}
 return {u,air:[],material,mat,skin,set,dispose(){made.forEach(m=>m.dispose())}};
}
// The painted heaven. It stays centred on the eye.
export function createSky(look){
 const g=new T.Group(),dome=new T.Mesh(new T.SphereGeometry(19800,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{sky:{value:picture('sky-'+look.sky,{srgb:true})},k:{value:look.skyGain||1},tone:{value:new T.Color(...(look.skyTone||[1,1,1]))},there:{value:0},...(look.later?{skyB:{value:picture('sky-'+look.later.sky,{srgb:true})},kB:{value:look.later.gain||1},toneB:{value:new T.Color(...look.later.tone)}}:{})},defines:look.later?{LATER:1}:{},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D sky;uniform float k,there;uniform vec3 tone;varying vec3 d;
#ifdef LATER
uniform sampler2D skyB;uniform float kB;uniform vec3 toneB;
#endif
void main(){vec3 q=normalize(d);vec2 p=vec2(atan(q.x,-q.z)*.15915494+.5,1.-acos(clamp(q.y,-1.,1.))*.31830989);vec2 e=vec2(fract(p.x+.5)-.5,p.y);vec2 dx=dFdx(p),dy=dFdy(p),ex=dFdx(e),ey=dFdy(e);if(abs(ex.x)<abs(dx.x))dx=ex;if(abs(ey.x)<abs(dy.x))dy=ey;
   vec3 c=textureGrad(sky,p,dx,dy).rgb*k*tone;
#ifdef LATER
if(there>0.)c=mix(c,textureGrad(skyB,p,dx,dy).rgb*kB*toneB,there);
#endif
float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));gl_FragColor=vec4(c+(n-.5)/700.,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));
 dome.renderOrder=-50;dome.frustumCulled=false;g.add(dome);return {group:g,dome};
}
// A planet on a card, far enough away that a card is all it needs.
export function orb(name,x,y,z,r,{turn=0,gain=1,additive=false}={}){
 const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending,uniforms:{map:{value:picture('orb-'+name,{srgb:true,repeat:false})},k:{value:gain}},
  vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D map;uniform float k;varying vec2 p;void main(){vec4 c=texture2D(map,p);if(c.a<.003)discard;gl_FragColor=vec4(c.rgb*k,c.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
 m.position.set(x,y,z);m.scale.setScalar(r);m.rotation.z=turn;m.renderOrder=-40;
 // the card turns with whoever is looking, whichever way that is
 const P=new T.Vector3(),E=new T.Vector3(),Q=new T.Quaternion(),spin=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),turn),M4=new T.Matrix4(),UP=new T.Vector3(0,1,0);
 m.onBeforeRender=(_r,_s,c)=>{P.setFromMatrixPosition(m.matrixWorld);E.setFromMatrixPosition(c.matrixWorld);Q.setFromRotationMatrix(M4.lookAt(E,P,UP)).multiply(spin);m.matrixWorld.compose(P,Q,m.scale)};return m;
}
let backstage=null;
export const onArrival=f=>{backstage=f};
// Put a world under a group. It is ready when the whole of it, pictures and shaders too, can appear in one frame;
// until then none of it does. `whole` is what has to be ready with it: the sky, the air, the far planets.
export function raise(root,name,terra,{full=name,movers=[],whole=root}={}){
 const group=new T.Group(),waiting=[];group.visible=false;root.add(group);const state={group,chunks:new Map(),ready:false,gone:false,meshes:[],then_(f){state.built?f(state):waiting.push(f)}};
 state.done=fetchWorld(name).catch(e=>{if(full===name)throw e;return fetchWorld(full)}).then(async w=>{if(state.gone)return state;state.end=w.end;await turn();
  for(const p of w.parts){const m=new T.Mesh(p.g,terra.material(p.k));m.position.set(...p.o);m.scale.setScalar(p.s);m.updateMatrix();m.matrixAutoUpdate=false;m.userData.kind=p.k;m.userData.shared=true;group.add(m);state.meshes.push(m);if(!state.chunks.has(p.c))state.chunks.set(p.c,[]);state.chunks.get(p.c).push(m)}
  // parts that move are kept out of the land; the world hands out copies
  for(const c of movers)for(const m of state.chunks.get(c)||[]){group.remove(m);state.meshes.splice(state.meshes.indexOf(m),1)}
  state.spawn=(c,x,y,z)=>{const g=new T.Group();for(const m of state.chunks.get(c)||[]){const o=new T.Mesh(m.geometry,m.material);o.position.copy(m.position);o.position.x-=x;o.position.y-=y;o.position.z-=z;o.scale.copy(m.scale);o.updateMatrix();o.matrixAutoUpdate=false;o.userData.shared=true;g.add(o)}group.add(g);return g};
  state.built=true;for(const f of waiting)f(state);
  if(backstage)await Promise.race([Promise.resolve(backstage(whole,()=>!state.gone)).catch(()=>{}),new Promise(go=>setTimeout(go,12000))]);
  if(!state.gone){group.visible=true;state.ready=true}return state}).catch(e=>{console.warn('This world keeps its older ground.',e);state.failed=true;return state});
 return state;
}

// ----------------------------------------------------------------- living air
// Specks in the air around the eye. The box they live in travels with it, so a
// handful is always near and none is ever wasted behind a hill.
export function motes(root,terra,{count=500,box=[70,40,130],drift=[0,.6,0],sway=.8,size=1.6,color=[1,.42,.07],color2,gain=1.6,flicker=.5,low=-1e3,high=1e3,streak=0}={}){
 const n=Math.round(count*1.5),p=new Float32Array(n*3),q=new Float32Array(n);let s=77123;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<n;i++){p[i*3]=r();p[i*3+1]=r();p[i*3+2]=r();q[i]=r()}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('seed',new T.BufferAttribute(q,1));(terra.air||=[]).push([g,n]);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock:terra.u.clock,shift:terra.u.shift,box:{value:new T.Vector3(...box)},drift:{value:new T.Vector3(...drift)},o:{value:new T.Vector4(sway,size,gain,flicker)},span:{value:new T.Vector2(low,high)},ca:{value:new T.Color(...color)},cb:{value:new T.Color(...(color2||color))}},
  vertexShader:`attribute float seed;uniform float clock;uniform vec3 shift,box,drift;uniform vec4 o;uniform vec2 span;varying float a;varying float k;void main(){vec3 c=cameraPosition-shift;c.z-=box.z*.40;vec3 q=position*box+drift*clock*(.6+.8*seed);q.x+=o.x*sin(clock*(.7+seed)+seed*40.);q.y+=o.x*.4*cos(clock*(.9+seed)+seed*70.);vec3 w=c+mod(q-c,box)-box*.5;vec3 e=abs(w-c)/(box*.5);a=(1.-smoothstep(.72,1.,max(e.x,max(e.y,e.z))))*smoothstep(span.x,span.x+3.,w.y)*(1.-smoothstep(span.y-6.,span.y,w.y))*(1.-o.w+o.w*sin(clock*(3.+9.*seed)+seed*90.));k=seed;vec4 v=viewMatrix*vec4(w+shift,1.);a*=smoothstep(1.2,5.,-v.z);gl_Position=projectionMatrix*v;gl_PointSize=clamp(o.y*(.5+seed)*60./max(1.,-v.z),1.2,26.);}`,
  fragmentShader:`uniform vec3 ca,cb;uniform vec4 o;varying float a,k;void main(){float r=length(gl_PointCoord-.5)*2.;float s=max(0.,1.-r);if(a<.01||s<=0.)discard;gl_FragColor=vec4(mix(ca,cb,k)*o.z*a*(s*s+pow(s,9.)*1.5),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
 const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=20;root.add(o);return o;
}
// A place with no land in it. It too is only shown when all of it can be.
export function clear(whole){
 const state={group:whole,chunks:new Map(),meshes:[],ready:false,failed:false,gone:false};
 state.done=turn().then(()=>Promise.race([Promise.resolve(backstage?.(whole,()=>!state.gone)).catch(()=>{}),new Promise(go=>setTimeout(go,12000))])).then(()=>{state.ready=!state.gone;return state});
 return state;
}
export const dome=(sky,gain)=>createSky({sky,skyGain:gain}).dome;
// Banks of mist that sit in the land and slide a little.
export function mist(root,terra,banks,{color=[.5,.55,.7],gain=.5}={}){
 const n=banks.length,g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);
 g.setAttribute('at',new T.InstancedBufferAttribute(new Float32Array(banks.flatMap(b=>[b[0],b[1],b[2],b[3]])),4));g.setAttribute('how',new T.InstancedBufferAttribute(new Float32Array(banks.flatMap((b,i)=>[b[4],b[5]??1,i%4,(i*.618)%1])),4));g.instanceCount=n;
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:terra.u.clock,map:{value:picture('orb-puff',{repeat:false})},tint:{value:new T.Color(...color)},k:{value:gain}},
  vertexShader:'attribute vec4 at,how;uniform float clock;varying vec2 st;varying float a;void main(){vec4 v=modelViewMatrix*vec4(at.xyz+vec3(sin(clock*.07+how.w*40.)*at.w*.10,0.,0.),1.);float r=(how.w-.5)*.9+clock*.012*(how.w>.5?1.:-1.);vec2 c=position.xy*vec2(at.w,how.x);v.xy+=mat2(cos(r),sin(r)*how.x/at.w,-sin(r)*at.w/how.x,cos(r))*c*1.;a=how.y*smoothstep(4.,40.,-v.z)*(1.-smoothstep(900.,1400.,-v.z));vec2 o=vec2(mod(how.z,2.),floor(how.z*.5));st=(uv*.98+.01+o)*.5;gl_Position=projectionMatrix*v;}',
  fragmentShader:'uniform sampler2D map;uniform vec3 tint;uniform float k;varying vec2 st;varying float a;void main(){float d=texture2D(map,st).r;gl_FragColor=vec4(tint,d*a*k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=15;root.add(o);return o;
}

// Still water and polished floors: the world once more, from below the surface.
export function createGlass(renderer){
 const eye=new T.PerspectiveCamera(),plane=new T.Plane(),v=new T.Vector4(),q=new T.Vector4(),p=new T.Vector3(),look=new T.Vector3(),up=new T.Vector3(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),size=new T.Vector2();let rt=null;
 return {draw(scene,cam,y,u,hide,scale=.5){
  if(cam.position.y<y+.05){u.glassOn.value=0;return}
  renderer.getDrawingBufferSize(size);const w=Math.max(8,size.x*scale|0),h=Math.max(8,size.y*scale|0);
  if(!rt)rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,generateMipmaps:false,samples:0});else if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
  cam.updateMatrixWorld();eye.position.set(cam.position.x,2*y-cam.position.y,cam.position.z);
  look.set(0,0,-1).applyQuaternion(cam.quaternion);look.y*=-1;up.set(0,1,0).applyQuaternion(cam.quaternion);up.y*=-1;up.negate();
  eye.up.copy(up);eye.lookAt(p.copy(eye.position).add(look));eye.near=cam.near;eye.far=cam.far;eye.projectionMatrix.copy(cam.projectionMatrix);eye.updateMatrixWorld();
  u.glassM.value.copy(bias).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
  // nothing from under the surface may show: tilt the near plane onto it
  plane.set(up.set(0,1,0),-(y+.02)).applyMatrix4(eye.matrixWorldInverse);v.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  const e=eye.projectionMatrix.elements;q.set((Math.sign(v.x)+e[8])/e[0],(Math.sign(v.y)+e[9])/e[5],-1,(1+e[10])/e[14]);v.multiplyScalar(2/v.dot(q));e[2]=v.x;e[6]=v.y;e[10]=v.z+1;e[14]=v.w;
  const shown=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);u.glassOn.value=0;const was=renderer.getRenderTarget();
  renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,eye);renderer.setRenderTarget(was);
  hide.forEach((o,i)=>o.visible=shown[i]);u.glass.value=rt.texture;u.glassOn.value=1;
 },dispose(){rt?.dispose();rt=null}};
}

// A black star in front of its own fire. The filaments crawl; the disc does not.
export function eclipse(clock,x,y,z,r){
 const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:picture('orb-corona',{srgb:true,repeat:false})},clock},
  vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D map;uniform float clock;varying vec2 p;
  vec3 fire(float a,float s){float c=cos(a),n=sin(a);vec2 q=mat2(c,n,-n,c)*p;float r=length(q);q*=mix(1.,s,smoothstep(.5,1.,r));return texture2D(map,q*.5+.5).rgb;}
  void main(){float r=length(p)*2.,h=max(0.,r-1.),th=atan(p.y,p.x);float t=clock*.011;float w=sin(th*3.+clock*.13)*.012*h+sin(th*7.-clock*.19)*.008*h;
   vec3 a=fire(w,1.),b=fire(.9+t*.35+w*2.,.93+.03*sin(clock*.17));float lean=.45+.80*smoothstep(-.9,1.,dot(p/max(.01,length(p)),vec2(.50,.86)));
   vec3 c=max(a,b*.85)*1.5*lean*(.92+.08*sin(clock*1.3+th*4.));c+=vec3(1.,.72,.34)*exp(-h*55.)*(.5+lean);c+=vec3(.34,.13,.025)*exp(-h*3.2)*lean*.55;
   float disc=1.-smoothstep(.985,1.,r);c=mix(c,vec3(.0035,.0025,.0028)+vec3(.05,.02,.005)*pow(clamp(r,0.,1.),9.)*lean,disc);float A=max(disc,clamp(max(c.r,max(c.g,c.b))*1.6,0.,1.))*(1.-smoothstep(1.8,1.98,r));gl_FragColor=vec4(c,A);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));
 m.position.set(x,y,z);m.scale.setScalar(r*2);m.renderOrder=-40;return m;
}

// The hole at the end of the sea. A thin ring of caught light, and everything that is on its way in.
export function maw(clock,x,y,z,r){
 const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock,k:{value:1},warm:{value:0}},
  vertexShader:'varying vec2 p;void main(){p=(uv*2.-1.)*3.2;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float clock,k,warm;varying vec2 p;
  float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
  float w(vec2 q,float per){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);float a=mod(i.x,per),b=mod(i.x+1.,per);return mix(mix(h(vec2(a,i.y)),h(vec2(b,i.y)),f.x),mix(h(vec2(a,i.y+1.)),h(vec2(b,i.y+1.)),f.x),f.y);}
  void main(){float r=length(p),a=atan(p.y,p.x)*.15915494+.5;float q=max(0.,r-1.);
   // the streaks lean further the closer they are, and run faster
   float turn=a-.34*log(r*1.4)-clock*.012/(.35+q);float s1=w(vec2(turn*26.,log(r+.02)*3.2+clock*.09),26.),s2=w(vec2(turn*70.+s1,log(r+.02)*6.5+clock*.15),70.),s3=w(vec2(turn*170.,log(r+.02)*11.+clock*.2),170.);
   float str=pow(s1*.5+s2*.32+s3*.24,2.6)*2.3;float fall=exp(-q*1.35)*(1.-smoothstep(1.4,2.15,q));float lean=.62+.38*dot(p/max(r,.01),vec2(.55,.84));
   float ring=exp(-pow((r-1.028)/.014,2.))*1.7+exp(-pow((r-1.085)/.010,2.))*.42+exp(-q*16.)*.42;
   vec3 cold=mix(vec3(.10,.30,.85),vec3(.72,.90,1.),clamp(str*.9*fall+ring*.45,0.,1.)),hot=mix(vec3(.75,.08,.10),vec3(1.,.72,.60),clamp(str*.9*fall+ring*.45,0.,1.));
   vec3 c=mix(cold,hot,warm)*(str*fall*1.25+ring*(.55+.65*lean));float disc=1.-smoothstep(.985,1.005,r);c=mix(c,vec3(.0010,.0014,.0030),disc);
   float A=max(disc,clamp(max(c.r,max(c.g,c.b))*1.35+.62*exp(-q*2.6),0.,1.)*(1.-smoothstep(1.5,2.15,q)));gl_FragColor=vec4(c*k,A);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));
 m.position.set(x,y,z);m.scale.setScalar(r*3.2);m.renderOrder=-40;m.userData.warm=m.material.uniforms.warm;
 const P=new T.Vector3(),E=new T.Vector3(),Q=new T.Quaternion(),M4=new T.Matrix4(),UP=new T.Vector3(0,1,0);
 m.onBeforeRender=(_r,_s,c)=>{P.setFromMatrixPosition(m.matrixWorld);E.setFromMatrixPosition(c.matrixWorld);Q.setFromRotationMatrix(M4.lookAt(E,P,UP));m.matrixWorld.compose(P,Q,m.scale)};
 return m;
}

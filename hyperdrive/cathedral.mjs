// The Last Orbit. The outer west front, the broken nave and the apse occupy
// one continuous axis. The sky and the actual eclipse belong to the world.
import * as T from './vendor/three.module.min.js';

const PI=Math.PI, TAU=2*PI, sides=[-1,1];
const ash=0x544544, dusk=0x242331, relief=0x877166, lead=0x383343,
      sandstone=0xb99a77, bronze=0xc58b45, gold=0xf9c572, lit=0xffb440;
const random=(a,b)=>{const v=Math.sin(a*173.93+b*51.247)*84236.164;return v-Math.floor(v)};

// Courses of narrow basalt, worn gold on the bevels, beaten bronze flecks.
// A small single-channel sample for relief and one for reflected light.
function stone(){
 const n=256,a=new Uint8Array(n*n*4);
 let state=4761;
 const noise=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=(x+32*((y>>5)%2))%64,v=y%32,i=4*(x+y*n);
  const p=random((x+32*((y>>5)%2))>>6,y>>5);
  let value=160+42*p+42*(noise()-.5)+6*Math.sin(.44*x+2*Math.sin(.18*y));
  if(!v||!u)value*=.34;
  else if(v===1||u===1)value+=42;
  else if(u===63||v===31)value*=.57;
  else if(p<.44&&(v===4||u===5||u===59||v===28))value*=.71;
  a[i]=Math.max(0,Math.min(255,value));a[i+1]=noise()*255;
  a[i+2]=128+73*Math.sin(.04*(x+y)+Math.sin(y*.137)+3*Math.cos((x-y)*.064));
  a[i+3]=255;
 }
 const tex=new T.DataTexture(a,n,n);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;
 tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 return tex;
}

function surfaces(atlas,time){
 return new T.ShaderMaterial({
  fog:true,toneMapped:false,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),atlas:{value:atlas},time},
  vertexShader:`
   #include <fog_pars_vertex>
   varying vec3 p,n,c,viewDir;
   varying vec2 uvStone;
   void main(){
    mat3 m=mat3(instanceMatrix);
    vec3 size=vec3(length(m[0]),length(m[1]),length(m[2]));
    p=(instanceMatrix*vec4(position,1.)).xyz;
    n=normalize(m*(normal/(size*size)));
    c=instanceColor;
    vec3 q=abs(normal);
    uvStone=uv*vec2(q.x>.9 ? size.z:size.x, q.y>.9 ? size.z:size.y)/5.;
    uvStone+=instanceMatrix[3].xz*.173;
    vec4 mvPosition=modelViewMatrix*vec4(p,1.);
    viewDir=cameraPosition-(modelMatrix*vec4(p,1.)).xyz;
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   varying vec3 p,n,c,viewDir;
   varying vec2 uvStone;
   uniform sampler2D atlas;
   uniform float time;
   void main(){
     vec3 d=texture2D(atlas,uvStone).rgb;
     vec3 N=normalize(n),V=normalize(viewDir);
     vec3 L=normalize(vec3(-.65 + .57*sin(p.z*.044),.64,-.85));
     float arena=smoothstep(665.,788.,-p.z);
     float key=max(0.,dot(N,L));
     float edge=pow(1.-abs(dot(N,V)),3.);
     float inwards=max(0.,-sign(p.x)*N.x);
     float spark=pow(max(0.,dot(normalize(V+L),N)),18.);
     float wear=.41+.78*d.r+.14*d.b;
     float copper=smoothstep(.07,.29,c.r-c.b);
     vec3 sun=vec3(1.,.719,.386);
     vec3 cold=vec3(.43,.59,.96);
     vec3 sky=mix(vec3(.29,.257,.315),vec3(.21,.285,.43),arena);
     float windowLight=.23+.27*pow(.5+.5*sin(p.z*.2618+1.),6.);
     vec3 light=sky + sun*(key*1.14+windowLight*inwards)+.17*cold*max(0.,N.z);
     vec3 color=c*light*wear;
     color+=sun*(edge*(.09+copper*.34)+spark*(.37+.54*copper))*wear;
     color+=cold*arena*(max(N.y,0.)*.097+edge*.18);
     color+=vec3(.19,.113,.063)*(1.-smoothstep(-62.,-9.,p.y));
     if(c.r>1.1){
       float glimmer=.96+.04*sin(time*.8+p.z*1.21+p.x*.24);
       color=vec3(1.,.68+.19*d.r,.22+.28*d.r)*glimmer;
     }
     gl_FragColor=vec4(color,1.);
     #include <fog_fragment>
   }`
 });
}

// Stone archivolt. Side faces have actual depth. One arc can also be broken
// at its crown to leave the ribs of a ruined bay pointing into the sky.
function archShape(segments,from,to,pointed){
 const pos=[],uv=[],indices=[];
 const path=t=>{
  const a=t*PI;
  return [-Math.cos(a),Math.sin(a)*(1-(pointed?.31:0)*Math.abs(Math.cos(a)))];
 };
 for(let i=0;i<=segments;i++){
  const t=from+(to-from)*i/segments;
  const [x,y]=path(t),a=path(t-.0001),b=path(t+.0001);
  const dx=b[0]-a[0],dy=b[1]-a[1],q=1/Math.hypot(dx,dy);
  // Duplicate the section corners so masonry arrises stay hard.
  const cross=[[-.056,.5],[.043,.5],[.068,.303],[.068,-.5],[-.056,-.5],[-.056,.5]];
  for(let j=0;j<5;j++){
   for(let k=0;k<2;k++){
    const [r,z]=cross[j+k];
    pos.push(x-r*dy*q,y+r*dx*q,z);uv.push(t*3,k*.105);
   }
   if(i){
    const e=i*10+j*2;
    indices.push(e-10,e,e+1,e-10,e+1,e-9);
   }
  }
 }
 const g=new T.BufferGeometry();g.setIndex(indices);
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 return g;
}

function lamps(list,time){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(list.flatMap(a=>a.slice(0,3)),3));
 geometry.setAttribute('diameter',new T.Float32BufferAttribute(list.map(a=>a[3]),1));
 const mat=new T.ShaderMaterial({
  uniforms:{time},transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute float diameter;
   varying float alpha;
   uniform float time;
   void main(){
    vec4 mv=modelViewMatrix*vec4(position,1.);
    float d=max(.2,-mv.z);
    alpha=(.89+.11*sin(position.x*3.27+position.z*1.94+time))*(1.-smoothstep(170.,430.,d));
    gl_PointSize=clamp(620.*diameter/d,1.,123.);
    mv.z+=.28;gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   varying float alpha;
   void main(){
    vec2 p=gl_PointCoord-.5;
    float f=max(0.,1.-2.*length(p));
    gl_FragColor=vec4(1.,.518,.137,.55*f*f*f*alpha);
   }`
 });
 return new T.Points(geometry,mat);
}

function stonework(root,kit,mat,time){
 const group=new T.Group();root.add(group);
 const batches=kit.map(()=>[]),points=[],node=new T.Object3D();
 function add(type,x,y,z,w,h,d,c,a=0,b=0,r=0){
  node.position.set(x,y,z);node.scale.set(w,h,d);
  node.rotation.set(a,b,r,'YXZ');node.updateMatrix();
  batches[type].push([node.matrix.clone(),c]);
 }
 const block=(...a)=>add(0,...a);
 const tip=(x,y,z,r,h,c,dir=1)=>add(1,x,y+h*dir*.5,z,r,h,r,c,dir<0?PI:0);
 const halo=(x,y,z,w)=>points.push([x,y,z,w]);
 const arch=(x,y,z,w,h,d,c,kind=2,side=0)=>add(kind,x,y,z,w,h,d,c,0,side*PI*.5);
 function beam(x1,y1,x2,y2,z,w,d,c){
  block((x1+x2)/2,(y1+y2)/2,z,w,Math.hypot(y2-y1,x2-x1),d,c,0,0,Math.atan2(x1-x2,y2-y1));
 }
 function spire(x,y,z,r,h,detail=1){
  const base=h*.54;
  block(x,y+base*.5,z,r*1.58,base,r*1.63,lead);
  block(x,y+base*.74,z,r*.89,base*.52,r*1.94,ash);
  block(x,y+base,z,2*r,.32*r,2*r,bronze);
  tip(x,y+base,z,r*1.104,h-base,relief);
  if(detail){
   for(const s of sides){
    block(x+s*r*.75,y+base*.5,z+r*.74,.18*r,base,.36*r,sandstone);
    tip(x+s*r*.83,y+base,z+r*.74,.21*r,h*.204,gold);
    block(x+s*r*.343,y+base*.6,z+r,Math.max(r*.06,.09),base*.59,.14*r,lit);
   }
   tip(x,y+.948*h,z,r*.11,h*.116,gold);
   block(x,y+base-r*.44,z,1.78*r,.12*r,2*r,gold);
  }
 }
 // Recessed paired lancets with an oculus on the upper face.
 function lancet(x,y,z,r,h){
  const jamb=h-r*1.61;
  block(x,y+jamb*.5,z,2*r,jamb,.31*r,dusk);
  for(const s of sides){
   block(x+s*r,y+jamb*.5,z+.22*r,.167*r,jamb,.42*r,bronze);
   block(x+s*.46*r,y+jamb*.52,z+.17*r,.14*r,jamb*.97,.036*r,lit);
   arch(x+s*.46*r,y+jamb,z+.226*r,.434*r,.73*r,.21*r,gold,3);
  }
  arch(x,y+jamb,z+.23*r,r,r*1.61,.41*r,sandstone,3);
  block(x,y+jamb*.5,z+.22*r,.112*r,jamb,.25*r,gold);
  halo(x,y+jamb*.31,z+.33*r,5*r);
 }
 function buttress(x,y,z,w,h,detail){
  const cap=y+h;
  block(x,y+h*.5,z,w,h,w,lead);
  block(x,y+h*.51,z,w*.784,h*.97,w*1.25,ash);
  block(x,y+h*.51,z,w*1.25,h*.966,w*.78,relief);
  for(const u of [.04,.18,.76,.96,1]){
   block(x,y+h*u,z,w*1.33,w*.13,w*1.33,u===.76?bronze:relief);
   if(detail)block(x,y+h*u-w*.103,z,w*1.39,w*.034,w*1.39,gold);
  }
  for(const sign of sides){
   block(x+sign*w*.474,y+h*.53,z+w*.484,w*.128,h*.905,w*.18,sandstone);
   block(x+sign*w*.61,y+h*.469,z,w*.08,h*.493,w*.056,lit);
   if(detail){
    block(x+sign*w*.31,y+h*.477,z+w*.654,w*.09,h*.53,w*.12,bronze);
    tip(x+sign*w*.51,cap,z+w*.46,.141*w,.24*h,gold);
   }
  }
  if(detail)lancet(x,y+h*.28,z+w*.652,w*.21,h*.442);
  spire(x,cap,z,w*.51,h*.49,detail);
  tip(x,y,z,w*.62,Math.min(h*.67,w*5),lead,-1);
 }
 function finish(){
  const color=new T.Color();
  batches.forEach((batch,index)=>{
   if(!batch.length)return;
   const mesh=new T.InstancedMesh(kit[index],mat,batch.length);
   batch.forEach(([m,h],i)=>{
    mesh.setMatrixAt(i,m);
    if(h===lit)color.setRGB(2,1,.4);else color.setHex(h,T.LinearSRGBColorSpace);
    mesh.setColorAt(i,color);
   });
   mesh.computeBoundingSphere();group.add(mesh);
  });
  if(points.length)group.add(lamps(points,time));
  return group;
 }
 return {block,tip,beam,arch,spire,lancet,buttress,halo,add,finish};
}

function westFront(o){
 const {arch,block,tip,halo,add,spire,beam,buttress,lancet}=o;
 const z=46;
 // Multiple orders on the west door. Jambs end below the playable opening.
 for(let i=0;i<5;i++){
  const r=20.9+2.12*i;
  arch(0,21,z-i*.94,r,47+i*4.31,1.73,[gold,ash,sandstone,lead,bronze][i],3);
  for(const s of sides){
   block(s*r,1.4,z-i*.94,r*.12,39.65,1.74,i%2?lead:relief);
   if(i%2===0)block(s*(r-1.1),2,z-i*.94+1,.41,36,.4,lit);
  }
 }
 // Open rose window. A circular bronze astrolabe hangs in the tympanum.
 for(const r of [12.3,11.3,6.8,3.1])add(6,0,89,z+4,r,r,r,r===11.3?lit:gold);
 for(let i=0;i<16;i++){
  const a=i*PI/8,x=Math.cos(a),y=Math.sin(a);
  beam(x*3,89+y*3,x*12,89+y*12,z+4.11,.35,.62,bronze);
  block(x*12,89+y*12,z+4,.91,.91,1.5,lit,0,0,a);
  if(i%2===0)add(6,x*8.72,89+y*8.72,z+4,2,2,2,gold);
 }
 block(0,89,z+4,1.7,1.7,1.7,lit,0,0,PI/4);halo(0,89,z+5,39);
 // Buttressed gables and vertical tracery.
 for(const s of sides){
  for(let i=0;i<4;i++){
   const y=103+i*2;
   beam(0,y,s*37,y-32,z-i*3,2.8,4,[bronze,lead,relief,gold][i]);
   for(let j=0;j<4;j++){
    const x=11+5*j;
    block(s*x,y-32+x*.2,z-i*3,.48,34-x*.91,.64,i%2?bronze:gold);
   }
  }
  for(let j=0;j<5;j++){
   const x=29+j*7.83,b=-20-random(j,2)*9;
   const h=[116,145,92,129,75][j];
   buttress(s*x,b,z+5-j*5.4,6.72,h,true);
   spire(s*(x+3.4),b+h*.8,z+9-j*5.4,1.8,h*.49,1);
   if(j<4)lancet(s*(x+3.7),b+14,z+8-j*5.4,1.73,62);
   if(j===0||j===2)halo(s*x,b+21,z+12,35);
  }
  // Upper and lower ambulatory. Broken ends make the silhouette irregular.
  for(let j=0;j<6;j++){
   const x=69+j*23,b=-34+2.7*j;
   const rise=[22,8,5,4,9,24][j];
   const at=z-19-2*j;
   arch(s*x,b,at,11.51,22,5,ash,3);
   arch(s*x,b,at+2.7,10.6,20.38,1.16,bronze,3);
   arch(s*x,b+27,at,11.51,26+rise*.33,3.61,relief,3);
   block(s*x,b+23.25,at,23.19,3.64,6,lead);
   block(s*x,b+24.77,at,23.19,.38,6.52,lit);
   block(s*x,b+53+rise*.33,at,23.19,1.2,5.6,bronze);
   buttress(s*(x+11.5),b-6,at-1,3.5,64+rise,j===5);
   spire(s*x,b+54+rise*.33,at,1,11+random(j,s)*22,0);
  }
  // Curved flying buttresses extend past the main towers and point outward.
  arch(s*114,0,z-38,61,84,6,lead,s<0?5:4);
  arch(s*114,0,z-34,59,81,1.1,gold,s<0?5:4);
 }
 block(0,-23,z,128,11,33,lead);
 for(let i=0;i<6;i++)block(0,-17.6-i*2.3,z+16.6,125,i%2?1.6:.46,1.8,i%2?ash:bronze);
 for(let i=-9;i<=9;i++){
  const r=3.05+.73*random(i,0);
  tip(i*6.23,-27,z+6,r,16+31*random(i,7),lead,-1);
  if(i%3===0)block(i*6.23,-24.23,z+18,1.3,4.7,.91,lit);
 }
 // Broken thresholds in the foreground establish movement long before entry.
 for(const s of sides){
  for(let i=0;i<8;i++){
   const x=s*(39+i*4.3),at=73+i*31;
   const y=-26-3.52*i;
   const tilt=s*(.09+random(i,s)*.071);
   block(x,y,at,8.3,3.11,26.3,ash,.12,tilt);
   block(x-s*3.94,y+1.71,at,.38,.38,26.3,gold,.12,tilt);
   tip(x,y-1,at,4.15,8+random(i,4)*19,lead,-1);
   if(i===1||i===5)spire(x,y+1,at,2.4,21+i*2.8,1);
  }
 }
 // Outlying fragments of the orbit ring in the approach foreground.
 for(const s of sides){
  const x=s*106,y=-38,at=s===1?261:148;
  const k=s===1?5:4;
  arch(x,y,at,46,106,6.8,relief,k);
  arch(x,y,at+3.54,49,109,1.6,gold,k);
  arch(x,y,at-5.2,42,101,2.4,bronze,k);
 }
}

// Each independent bay contains alternating missing vaults, paired side
// aisles, fragments of causeway, and a luminous open drop beneath the ship.
function nave(o,j,z){
 const {arch,block,tip,buttress,spire,halo,add}=o;
 const r=14.6+2.7*random(j,8),crown=9.25+4.6*random(j,9);
 const cut=[2,4,3,5,2,4,2,3,5,2,4,3,5,2,3,4,2,5,3,2][j];
 const rise=11.9+random(13,j)*7;
 arch(0,crown,z,r,rise,2.58,relief,cut);
 arch(0,crown,z+1.34,r*.936,rise*.931,.61,bronze,cut);
 arch(0,crown,z+1.32,r*1.046,rise*1.046,.46,gold,cut);
 const broken=cut===4||cut===5;
 // Individually jointed voussoirs. Leave the collapse visibly jagged.
 for(let i=0;i<=14;i++){
  const t=i*PI/14;
  if((cut===4&&i>5)||(cut===5&&i<9))continue;
  const x=-r*Math.cos(t),y=crown+rise*Math.sin(t)*(cut===3?1-.31*Math.abs(Math.cos(t)):1);
  block(x,y,z,.76,2.55,3.04,i%2===0?bronze:ash,0,0,PI*.5-t);
  if(i%3===1){
   tip(x,y+.84,z,.69,3.8+2*random(j,i),sandstone);
   tip(x,y-.89,z,.36,2.3,bronze,-1);
  }
 }
 if(!broken){
  const y=crown+rise;
  block(0,y,z,1.88,3.6,3.8,ash);
  block(0,y,z+1.94,.38,2,.22,lit);
  add(6,0,y,z+2.03,1.28,1.28,1.28,gold);halo(0,y,z+2.3,9.7);
  tip(0,y+1.64,z,1.04,6.1,relief);
  tip(0,y-1.45,z,.57,2.98,lead,-1);
 }
 for(const s of sides){
  const detail=(j+s)%3!==0;
  const h=36+random(j,s)*28;
  buttress(s*r,-22,z,3.58,h,detail);
  block(s*r,crown,z,5.08,.64,4.58,bronze);
  // Inset bronze lancets face inward along the nave.
  for(const k of sides){
   block(s*(r-2.11),4.02,z+.8*k,.38,14,.44,bronze);
   block(s*(r-2.35),4.32,z+.8*k,.13,10.7,.15,lit);
  }
  halo(s*(r-2.62),-.2,z,9.5);
  const x=s*15.76,at=z-18;
  const high=j%4!==0||s===-1;
  arch(x,-18,at,18.16,11.06,3.2,relief,3,1);
  arch(x-.6*s,-18,at,18,10.35,2.14,bronze,3,1);
  if(high){
   arch(x,3,at,18,13.55,2.71,sandstone,3,1);
   arch(x-1.48*s,3,at,17.9,12.89,.66,bronze,3,1);
   block(x,16.98,at,3.16,1.04,36.07,relief);
   block(x-s,17.58,at,1.73,.19,36.14,gold);
  }
  // Outer arcade and crenellated gallery visible through the nearer arches.
  const d=s*(34+random(j,s)*4);
  arch(d,-6,at,18,10.8,2.61,lead,3,1);
  block(d,5.27,at,3.57,1.84,36.1,ash);
  block(d-1.8*s,5.41,at,.27,.34,36,lit);
  spire(d,-7,z,2.5,19+48*random(j,2*s),0);
  if(j%3===0)arch(s*25,7,z,9.7,16.22,1.2,relief,3);
  for(let k=0;k<4;k++){
   const width=4.6+random(j,k)*3, q=z-4.5-9*k;
   const y=-6.36+1.24*random(q,s),a=s*(10.8+random(j,q)*1.46+width/2);
   const tilt=(random(k,q)-.5)*.22;
   block(a,y,q,width,1.52,8.97,relief,tilt);
   block(a-s*(width*.5-.13),y+.83,q,.28,.29,8.96,bronze,tilt);
   block(a,y-.82,q,width+.09,.28,8.95,lead,tilt);
   if((j+k)%4===1)block(a-s*(width*.5-.02),y+.37,q,.18,.21,8.4,lit,tilt);
   if(!k||k===3)tip(a,y-1.1,q,1.97,3+8*random(q,k),ash,-1);
  }
  if(j%2===1&&s===1){
   const width=r*1.13;
   arch(0,-27,z-7,width,12.59,2.18,ash);
   arch(0,-27,z-5.9,width,13,.61,bronze);
  }
 }
}

// The floor is below the flight volume. Its incised orbital dial is stationary
// in world metres; architectural reflections depend on the view ray, including
// when the pilot turns around. No render target or screen-space copy.
function dial(atlas,time){
 const material=new T.ShaderMaterial({
  toneMapped:false,fog:true,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),atlas:{value:atlas},time},
  vertexShader:`
   #include <fog_pars_vertex>
   varying vec3 v,p;
   void main(){
    v=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
    p=position;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   varying vec3 v,p;
   uniform sampler2D atlas;
   uniform float time;
   float thread(float d,float w){
    float t=clamp(fwidth(d),.004,.1);
    return 1.-smoothstep(w,w+t,abs(d));
   }
   void main(){
    vec2 q=p.xy+vec2(0.,48.);
    vec3 marble=texture2D(atlas,q*.06).rgb;
    vec3 V=normalize(v);
    vec3 ray=vec3(V.x,-V.y,V.z);
    float grazing=pow(1.-abs(V.y),1.31);
    float r=length(q),a=atan(q.y,q.x);
    float mortar=min(abs(fract(q.x*.44+.5)-.5),abs(fract(q.y*.44+.5)-.5));
    float edge=thread(mortar,.002);
    float rills=thread(r-9.7,.05)+thread(r-10.1,.017)+thread(r-5.2,.027)+thread(r-2.4,.02);
    float dial=thread(r-8.92,.042)+thread(r-6.28,.105)+thread(r-1.53,.076);
    float teeth=(1.-smoothstep(.22,.29,abs(r-9.33)))*thread(sin(a*52.),.074);
    float inset=thread(abs(q.x)-11.,.042)+thread(abs(q.x)-11.4,.042);
    float shade=(.65+.49*marble.r-.32*edge);
    vec3 col=vec3(.077,.084,.119)*shade;
    float noise=(marble.b-.5)*.044+(marble.g-.5)*.066;
    float horizon=pow(1.-ray.y,4.);
    float portal=atan(ray.x,-ray.z)+noise;
    float goldStreaks=pow(abs(cos(17.*portal)),36.)+.34*pow(abs(cos(8.*portal)),9.);
    float cool=pow(abs(cos(15.*portal)),8.);
    col+=grazing*vec3(.19,.256,.37)*(.12+.56*cool+.36*marble.b)*shade;
    col+=grazing*vec3(.98,.65,.31)*goldStreaks*(.32+.41*horizon)*marble.r;
    col+=vec3(.156,.145,.148)*horizon;
    col=mix(col,vec3(.98,.705,.31)*shade,clamp(.55*rills+.74*dial+.78*teeth+.65*inset,0.,1.));
    col+=vec3(1.,.73,.38)*.355*exp(-3.*abs(r-6.28))*(.85+.15*sin(4.*a-time*.4));
    gl_FragColor=vec4(col,1.);
    #include <fog_fragment>
   }`
 });
 const floor=new T.Mesh(new T.PlaneGeometry(92,260),material);
 floor.rotation.x=-PI*.5;floor.position.set(0,-6,-829);
 return floor;
}

function apse(o){
 const {arch,block,tip,spire,buttress,halo,add,beam}=o;
 for(const s of sides){
  // Two orders of columns surround an open circular court. The central
  // avenue between the broken vaults remains open to the eclipse.
  for(let i=0;i<7;i++){
   const z=-792-i*25;
   const x=s*(12.32+2.51*i+2*Math.cos((i+2)*1.08));
   const h=42+21*random(i,14*s)-(i>=4?24:0);
   buttress(x,-8.63,z,3.11+i*.45,h,i<4);
   if(i<5){
    arch(x,-5.8,z-12.5,12.64,21,2.3,lead,3,1);
    arch(x-s*.92,-5.8,z-12.5,12.52,20.17,.84,bronze,3,1);
    block(x,15.59,z-12.5,2.26,1.16,25.1,ash);
   }
   spire(x+s*9,-6.32,z+3.26,2.38,16+random(2*s,i)*44,i<3);
   for(let j=0;j<4;j++){
    const n=x+s*(18+random(13,j)*31);
    spire(n,-9.17,z-4.85*j,1.85+random(s,i*j),13+random(42*j+1,i)*57,0);
   }
   const broken=i%2===0;
   if(i<4&&broken){
    arch(0,10.4,z,Math.abs(x),29+i*7,1.78,relief,s<0?4:5);
    arch(0,10.4,z+.99,Math.abs(x)*.948,27+i*6.7,.48,gold,s<0?4:5);
   }
   if(i<4){
    // Nested armillary ornaments are apertures, not solid circles.
    const w=2.34+.81*i;
    add(6,x,13.41+i*4,z+2.28,w,w,w,bronze);
    add(6,x,13.41+i*4,z+2.29,w,w,w,gold,.81,s*.44,.78);
    block(x,13.41+i*4,z+2.42,.32,.32,.32,lit,0,0,PI/4);
    halo(x,13.41+i*4,z+2.55,6.21);
   }
  }
  // Arcaded side ramparts below the player's horizon.
  for(let j=0;j<22;j++){
   const z=-717-8.5*j;
   const x=s*(12+2.5*Math.sin(j*.42));
   block(x,-5.84,z,1.4,.48,8.56,ash);
   block(x-s*.714,-5.74,z,.073,.17,7.93,lit);
   block(x,-5.23,z+4,.7,1.11,.66,relief);
   block(x,-4.62,z+4,.66,.14,.65,gold);
   tip(x,-4.56,z+4,.294,.82,bronze);
   if(j%2===0)halo(x,-5.21,z+4,4.28);
  }
  // Fractured portals framing the view back down the nave.
  buttress(s*13,-9,-732,3.68,36,true);
  arch(0,12,-732,13,19,1.93,ash,s<0?4:5);
  arch(0,12,-731,12.18,17.77,.36,gold,s<0?4:5);
  // Distant pinnacles seen beneath the eclipsed star.
  for(let i=0;i<10;i++){
   const x=s*(5.9+6.2*i);
   const z=-943+1.9*i;
   const h=9+random(i,s*13+12)*11;
   block(x,-5.14,z,6.31,1.69,8.96,lead);
   spire(x,-5,z,1.86,h,0);
   if(i===0)beam(0,-1,x,h*.37,z,.37,1.37,bronze);
  }
 }
 block(0,-9,-829,92,5.91,260,lead);
 block(0,-7.11,-698,89,.25,2,gold);
}

// Small shards follow slow, asynchronous orbits around the west door.
// All movement is local to the structure and is disabled under Reduce Motion.
function rubble(root,stoneMat){
 const n=184,mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),stoneMat,n);
 const transform=new T.Object3D(),color=new T.Color(),positions=[];
 for(let i=0;i<n;i++){
  const near=i>=102;
  const s=i%2===0?-1:1,u=random(i,29),v=random(i,39),w=random(i,61);
  const x=s*(near?9.7+v*16:28+219*v);
  const y=near?-10+w*32:-48-x*.29+w*46;
  const z=near?-699*u:222+157*u;
  const size=near?.15+.59*w*w:.71+Math.pow(random(71,i),5)*8.11;
  positions.push([x,y,z,size,random(i,498)*TAU]);
  const tint=i%3?lead:relief;
  color.setHex(tint,T.LinearSRGBColorSpace);
  mesh.setColorAt(i,color);
 }
 mesh.frustumCulled=false;root.add(mesh);
 return time=>{
  for(let i=0;i<n;i++){
   const [x,y,z,r,seed]=positions[i],theta=seed+.09*time;
   transform.position.set(x+.74*Math.cos(theta),y+1.6*Math.sin(theta),z+.59*Math.sin(theta));
   transform.rotation.set(seed+.4*theta,theta,i*.19);
   transform.scale.set(r*.73,r,r*.45);transform.updateMatrix();
   mesh.setMatrixAt(i,transform.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;
 };
}

export function createRoute(root){
 const atlas=stone(),time={value:0},mat=surfaces(atlas,time);
 const kit=[new T.BoxGeometry(),new T.ConeGeometry(1,1,6),archShape(12,0,1,false),
   archShape(12,0,1,true),archShape(6,0,.397,false),archShape(6,.603,1,false),
   new T.TorusGeometry(1,.036,4,22)];
 const make=()=>stonework(root,kit,mat,time);
 const facade=make();westFront(facade);
 const portal=facade.finish();
 const bays=[];
 for(let i=0;i<10;i++){
  const cell=make();
  for(let j=2*i;j<2*i+2;j++)nave(cell,j,25-j*36);
  bays.push(cell.finish());
 }
 const temple=make();apse(temple);
 const room=temple.finish();
 room.add(dial(atlas,time));
 const drift=rubble(root,mat);
 let last=-Infinity;
 return function update(travel,t,reduced,lift){
  time.value=reduced?0:t;
  if(Math.abs(time.value-last)>.056){drift(time.value);last=time.value}
  portal.visible=travel<115;
  for(let i=0;i<bays.length;i++){
   const distance=travel-11-72*i;
   bays[i].visible=distance<137&&(distance>-309||(travel< -75&&i<2));
  }
  room.visible=travel>395;
 };
}

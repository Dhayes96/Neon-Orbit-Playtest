import * as T from './vendor/three.module.min.js';

// Scenery streams past the player at the same velocity as the flight chart.
// Reserve the whole 10.1 x 8.2 steering box, plus clearance for the saucer.
const speed=34, tau=2*Math.PI, {sin,cos,abs}=Math;
const random=i=>{const v=sin(i*127.13+1.71)*43758.545;return v-Math.floor(v)};
const smooth=(a,b,v)=>T.MathUtils.smoothstep(v,a,b);
const put=(where,g,m,x=0,y=0,z=0)=>{
 const o=new T.Mesh(g,m);o.position.set(x,y,z);where.add(o);return o;
};
const metal=new T.MeshStandardMaterial({metalness:.31,roughness:.61});
const lit=new T.MeshBasicMaterial({toneMapped:false});
const cube=new T.BoxGeometry(), gem=new T.OctahedronGeometry(1);
const col=new T.Color(), basis=new T.Object3D();
// Assemble batches by geometry/material. No per-frame matrix writes for scenery.
function batch(parent){
 const bins=new Map();
 function add(geometry,material,x,y,z,sx,sy,sz,color,rx=0,ry=0,rz=0){
  let bin=bins.get(geometry);
  if(!bin){bin=new Map();bins.set(geometry,bin)}
  if(!bin.has(material))bin.set(material,[]);
  basis.position.set(x,y,z);basis.scale.set(sx,sy,sz);
  basis.rotation.set(rx,ry,rz,'YXZ');basis.updateMatrix();
  bin.get(material).push([basis.matrix.clone(),color]);
 }
 function build(){
  for(const [geo,bin] of bins)for(const [mat,items] of bin){
   const m=new T.InstancedMesh(geo,mat,items.length);
   items.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,col.setHex(c))});
   m.computeBoundingSphere();parent.add(m);
  }
 }
 return {add,build};
}
function path(parent){
 const g=new T.Group();parent.add(g);return g;
}

// Tiled, mipmapped value noise is shared by all three skies.
const data=new Uint8Array(256*256);
for(let i=0;i<data.length;i++)data[i]=Math.floor(256*random(i+711));
const atlas=new T.DataTexture(data,256,256,T.RedFormat);
atlas.wrapS=atlas.wrapT=T.RepeatWrapping;atlas.magFilter=T.LinearFilter;
atlas.generateMipmaps=true;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.needsUpdate=true;
const noise=`
 uniform sampler2D atlas;
 float n(vec2 p){return texture2D(atlas,p/256.).r;}
 float fb(vec2 p){
  return .5*n(p)+.25*n(2.19*p+33.)+.15*n(4.6*p+11.)+.07*n(9.9*p)+.03*n(22.7*p);
 }
`;
const stars=`
 float field(vec2 p){
  vec2 i=floor(p),j=vec2(n(i+.5),n(i+17.5));
  float d=length(fract(p)-.5-.74*(j-.5));
  return smoothstep(.88,.99,n(i+123.5))*(1.-smoothstep(.01,max(.048,fwidth(p.x)*.85),d));
 }
 vec3 space(vec2 p){
  vec3 tint=mix(vec3(.68,.83,1.),vec3(1.,.84,.64),n(13.*p));
  return tint*(.82*field(53.*p)+.39*field(109.*p));
 }
`;
function sky(parent,fragment){
 const clock={value:0};
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,toneMapped:false,
  uniforms:{atlas:{value:atlas},t:clock},
  vertexShader:`
   varying vec3 ray;
   void main(){
    ray=position;
    vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
    gl_Position=p.xyww;
   }`,
  fragmentShader:`
   varying vec3 ray; uniform float t;
   ${noise}
   ${fragment}
   void main(){
    vec2 p=ray.xy/max(.01,-ray.z);
    gl_FragColor=vec4(paint(p),1.);
   }`
 });
 const o=put(parent,new T.SphereGeometry(210,28,16),m);
 // Only shade pixels left uncovered by opaque, nearer terrain.
 o.frustumCulled=false;o.renderOrder=999;
 return t=>clock.value=t;
}

const splitMoon=stars+`
 vec3 paint(vec2 p){
  float exit=smoothstep(12.32,16.83,t);
  float dust=fb(vec2(p.x*3.,p.y*11.-p.x*5.)+.004*t);
  vec3 c=vec3(.015,.023,.065)+space(p)+vec3(.15,.14,.21)*dust*dust;
  c+=vec3(.26,.087,.045)*dust*exp(-abs(p.x*.53-p.y+.05)*5.);
  // Two receding hemispheres. Preserve a ragged, incandescent edge instead
  // of an equatorial line across an otherwise intact planet.
  // Only a sliver of the distant fracture is visible through the throat.
  // It rises and clears as the banks drop away, with space around both limbs.
  vec2 v=(p-vec2(.014,.033-.072*(1.-exit)))/(.117+.098*exit);
  vec2 w=mat2(.91,-.414,.414,.91)*v;
  float crack=w.x+.28*(fb(vec2(w.y*7.,3.46))-.5)+.028*sin(w.y*11.);
  float gap=.024+exit*.058;
  float edge=abs(crack)-gap;
  w.x-=sign(crack)*gap;
  float l=length(w);
  float h=sqrt(max(0.,1.-l*l));
  vec3 normal=normalize(vec3(w,h));
  vec2 uv=w+vec2(.31,.1)*h;
  float rock=fb(uv*12.)+.31*fb(uv*56.);
  float vein=abs(rock-.64);
  float day=clamp(dot(normal,normalize(vec3(-.91,.47,.26)))+.28*rock,0.,1.);
  vec3 stone=mix(vec3(.01,.018,.049),vec3(.91,.68,.52),day*rock);
  stone+=vec3(.22,.36,.5)*pow(1.-h,4.);
  float core=exp(-abs(edge)*11.)+.33*exp(-vein*64.)*exp(-abs(edge)*3.);
  vec3 heat=vec3(1.,.35,.056);
  stone+=heat*core+vec3(1.,.72,.34)*exp(-abs(edge)*52.);
  float rim=1.-smoothstep(.994,1.002,l);
  c+=heat*(1.28-.91*exit)*exp(-abs(edge)*7.)*rim;
  c=mix(c,stone,rim*smoothstep(-.003,.003,edge));
  c+=vec3(.69,.48,.29)*exp(-abs(l-1.)*32.)*(.16+day);
  float flare=length(w-vec2(-.89,.46));
  c+=vec3(1.,.62,.28)*exp(-flare*6.)*(.26+.67*exit);
  c=mix(vec3(.101,.082,.158)+vec3(.137,.066,.029)*dust,c,.23+.77*exit);
  // A belt of far-off fragments runs under the moon, behind the 3D floes.
  float arc=p.y+.264+.175*p.x-.43*p.x*p.x;
  float haze=exp(-abs(arc)*16.)*fb(vec2(p.x*17.,arc*72.));
  c+=vec3(.29,.17,.12)*haze*(.3+.7*exit);
  c+=vec3(.12,.145,.29)*exp(-abs(arc+.087)*9.)*dust;
  return c;
 }`;
// Opaque basalt, cooled veins and sunlit facets. Sampling in the local rock
// frame means the detail travels with the land, including the two breaking banks.
function basaltMaterial(){
 return new T.ShaderMaterial({
  uniforms:{atlas:{value:atlas}},
  vertexShader:`
   varying vec3 local,normalV; varying float dist;
   void main(){
    vec4 point=vec4(position,1.);
    vec3 dir=normal;
    #ifdef USE_INSTANCING
     point=instanceMatrix*point;
     mat3 basis=mat3(instanceMatrix);
     dir=basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
    #endif
    local=point.xyz;normalV=normalize(mat3(modelMatrix)*dir);
    vec4 mv=modelViewMatrix*point;
    dist=-mv.z;gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:noise+`
   varying vec3 local,normalV; varying float dist;
   void main(){
    vec3 face=normalize(normalV);
    vec2 q=vec2(local.x*.66+local.z*.49, local.y-.14*local.z+.41*local.x);
    float stratum=n(q*.68), ridge=n(2.3*q+.91*stratum);
    float grain=n(9.8*q)+.51*n(24.7*q);
    // Warm spalled highlights face the breach; the near faces stay blue-gray.
    float day=max(0.,dot(face,vec3(-.61,.39,-.69)));
    float bounce=max(0.,dot(face,vec3(.68,-.13,.72)));
    float rock=.53+.44*stratum+.29*ridge+.22*grain;
    vec3 color=vec3(.119,.114,.161)*rock;
    color+=vec3(.37,.236,.142)*day*rock+vec3(.077,.118,.19)*bounce;
    // Unbroken mineral seams run along the floor, branching across the walls.
    float lane=abs(abs(local.x+.29*sin(.16*local.z)) - (3.8+.64*sin(.053*local.z)));
    float seam=abs(lane-.63*stratum-.18*ridge);
    float bright=exp(-seam*12.)+.36*exp(-seam*2.);
    float ember=abs(fract(q.y*.072+.19*stratum+.09*ridge)-.5);
    bright*=1.-smoothstep(-6.,-4.,local.y);
    bright+=.64*exp(-ember*62.)*smoothstep(.43,.82,stratum);
    color+=vec3(.87,.312,.054)*bright*(.52+.48*grain);
    float farFade=smoothstep(18.,154.,dist);
    gl_FragColor=vec4(mix(color,vec3(.115,.089,.163),farFade*.94),1.);
   }`
 });
}
function canyon(parent){
 const updateSky=sky(parent,splitMoon), g=path(parent), basalt=basaltMaterial();
 // A single channel, not a tube with deleted quads. Each cross section wraps
 // from the left lip around the floor to the right lip; the lips touch at
 // natural bridges. Even at max steering, the innermost radius exceeds 8.2 m.
 const N=44,M=215,points=[],indices=[],geom=new T.BufferGeometry();
 const dome=x=>Math.exp(-x*x);
 for(let j=0;j<=M;j++){
  const d=498*j/M-18;
  const neck=dome((d-63)/31)+dome((d-192)/36)+dome((d-317)/25)+1.1*dome((d-428)/53);
  const opening=Math.max(0,1-1.46*neck)*(.62+.18*sin(d*.049));
  const twist=opening*.47*sin(d*.044+1.3);
  for(let i=0;i<=N;i++){
   const a=Math.PI*.5+opening+twist+(tau-2*opening)*(i===N&&!opening?0:i)/N;
   const seed=i%N+j*N, slope=sin(a*4+d*.024)+.43*cos(8*a-.22*d);
   const shelf=1.17*sin(2*a-.064*d)+.67*cos(3*a+.19*d)+.46*slope;
   const radius=Math.max(8.97,12.8-2.16*neck+shelf+1.39*(random(seed)-.5));
   const x=radius*cos(a),y=.65+radius*sin(a);
   // Pull the shoulders upright, then add a different fracture line along
   // each lip. The final vault falls away asymmetrically rather than wiping.
   const fracture=sin(5*a+1.4)*4.36+cos(3*a)*5.05+sin(12*a)*1.76;
   points.push(x*(1+.25*sin(a)**2),y,-d-.62*slope-fracture*smooth(442,480,d));
   if(i<N&&j<M){
    const k=j*(N+1)+i;
    indices.push(k,k+1,k+N+1,k+N+1,k+1,k+N+2);
   }
  }
 }
 geom.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geom.setIndex(indices);geom.computeVertexNormals();
 put(g,geom,basalt);

 // Asterite slabs share a deformed solid mesh. Two banks diverge around the
 // ship, one rising and one sinking. The central corridor is never obstructed.
 const chunk=new T.IcosahedronGeometry(1,1),v=chunk.attributes.position;
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
  const s=.89+.084*sin(x*8+z*5)+.047*cos(y*9-x*3);
  v.setXYZ(i,x*s,y*s,z*s);
 }
 chunk.computeVertexNormals();chunk.computeBoundingSphere();
 const banks=[-1,1].map(side=>{
  const bank=path(g),mass=batch(bank);
  for(let j=0;j<7;j++)for(let h=-2;h<=2;h++){
   const seed=173+j*31+23*h+side,d=474+j*17+7*random(seed);
   const width=8.5+3.77*random(seed+4);
   const x=side*(9.25+width+1.37*random(seed+3)-Math.abs(h)*.94);
   const y=h*11+2.8*(random(seed+2)-.5);
   mass.add(chunk,basalt,x,y,-d,width,11.1,16.4,0xffffff,.38*sin(seed),.071*cos(seed),.084*sin(seed*.31));
  }
  mass.build();return {side,bank};
 });
 const pieces=batch(g),pebble=new T.DodecahedronGeometry(1);
 // Close faceted teeth catch light on the walls. They are solidly rooted
 // in the banks, not extra target-like rocks down the middle of the lane.
 for(let k=0;k<84;k++){
  const a=tau*(.38+.7*random(4*k+7)),d=13+random(3*k+1)*437;
  const r=1.53+2.27*random(13+k*8),R=9.18+r;
  pieces.add(pebble,basalt,R*cos(a),.65+R*sin(a),-d,r,.85*r,1.39*r,0xffffff,.18*sin(k),.13*cos(k),a);
 }
 // Beyond the breach, the lower part of the image keeps rushing past.
 // Three receding streams echo the arc in the sky without masking the disk.
 for(let k=0;k<145;k++){
  const d=536+random(k*7+5)*373, x=126*(random(k*31+21)-.5);
  const size=.47+random(k*19+2)**4*7.8;
  const y=-11.6-size-abs(x)*.084-.106*(d-536)+random(k+21)*7;
  pieces.add(pebble,metal,x,y,-d,size*1.34,size*.86,size*1.21,k%3?0x634854:0x765d58,k*.133,d,x);
 }
 // A low broken shelf keeps parallax under the ship after the banks clear.
 // Each lip rises into frame, then drops away well beneath the steering box.
 for(let j=0;j<13;j++){
  const d=529+j*16.7;
  const side=j%2?-1:1;
  const size=7.8+random(j+17)*6.5;
  pieces.add(chunk,basalt,side*(2.5+random(j+29)*11),-10.4-size*.83,-d,
   size*1.07,size*.77,size*1.24,0xffffff,.123*cos(j),.61*sin(j),.21*side);
 }
 for(let k=0;k<40;k++){
  const side=k%2?1:-1,size=2.2+random(k*59)*7.4;
  const x=side*(11+random(k+2)*22+size);
  const d=577+random(k*7)*227;
  pieces.add(chunk,basalt,x,-7.3-.13*(d-577)+sin(k)*5.4-size*.6,-d,size,size*1.53,size*1.17,0xffffff,.26*k,.094*k,.31);
 }
 pieces.build();
 return t=>{
  g.position.z=2.7+t*speed;updateSky(t);
  for(const {side,bank} of banks){
   const apart=smooth(12.58+.31*side,16.68+.15*side,t);
   bank.position.x=side*apart*35.4;
   bank.position.y=side*apart*16.2;
  }
  return .0127-.005*smooth(13.2,16.62,t);
 };
}

const sunrise=`
 vec3 paint(vec2 p){
  float outflow=smoothstep(11.7,17.8,t);
  vec2 sun=p-vec2(-.123+.095*outflow,.063+.142*outflow);
  float r=length(sun);
  float clouds=fb(vec2(5.*p.x+.012*t,41.*p.y+1.15*sin(5.*p.x)));
  vec3 color=mix(vec3(.99,.54,.29),vec3(.175,.115,.28),smoothstep(-.025,.38,p.y));
  color+=vec3(.72,.36,.21)*smoothstep(.51,.83,clouds)*smoothstep(.0,.08,p.y);
  color+=vec3(1.,.67,.46)*(.71*exp(-r*8.)+1.-smoothstep(.038,.041,r));
  float ridge=fb(vec2(13.*p.x,1.))*.06-.026;
  return mix(vec3(.69,.372,.31),color,smoothstep(ridge-.002,ridge+.013,p.y));
 }`;
// A custom limestone surface maps across adjacent courses in world units,
// avoiding the stretched UVs at the tips of cone-based pyramids.
function limestone(){
 return new T.ShaderMaterial({
  uniforms:{atlas:{value:atlas}},
  vertexShader:`
   varying vec3 pos,normalW;varying float dist;
   void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    vec4 view=viewMatrix*p;dist=-view.z;
    pos=position;normalW=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*view;
   }`,
  fragmentShader:noise+`
   varying vec3 pos,normalW;varying float dist;
   void main(){
    vec3 norm=normalize(normalW);
    vec2 uv=vec2(abs(norm.x)>abs(norm.z)?pos.z:pos.x,pos.y)*vec2(.47,1.56);
    uv.x+=.4*floor(uv.y);
    float wear=n(floor(uv)+.5), sand=fb(uv*.25);
    float grout=smoothstep(.87,.995,fract(uv.y))+.59*smoothstep(.89,.986,fract(uv.x));
    float light=.37+.68*max(0.,dot(norm,normalize(vec3(-.87,.41,-.12))));
    vec3 c=vec3(1.,.68,.37)*(.67+.44*sand+.17*wear-.13*grout)*light+vec3(.12,.063,.055);
    c=mix(c,vec3(.805,.449,.333),smoothstep(42.,250.,dist)*.93);
    gl_FragColor=vec4(c,1.);
   }`
 });
}
function giza(parent){
 const updateSky=sky(parent,sunrise),g=path(parent);
 const limestoneM=limestone(),sandstone=new T.MeshStandardMaterial({roughness:.95});
 const gold=new T.MeshStandardMaterial({metalness:.55,roughness:.42,emissive:0x7a3902,emissiveIntensity:.19});
 const pillar=new T.CylinderGeometry(.92,1,1,10,1),tip=new T.ConeGeometry(1,1,4);
 tip.rotateY(Math.PI*.25);
 const monument=(where,x,z,r)=>{
  const h=r*1.34;
  const slope=tip.clone().scale(r*1.414,h,r*1.414);
  // Keep each apex off the central route. The nearest edge remains >12 m away.
  const m=put(where,slope,limestoneM,x,-7+h*.5,z);m.rotation.y=-.15;
  const cap=put(where,tip,gold,x,-7+h*.978,z);cap.scale.set(r*.073,h*.052,r*.073);cap.rotation.y=-.15;
 };
 // Asymmetric monumental silhouettes on the open approach.
 for(const [x,d,r] of [[-41,85,24],[66,161,42],[-69,261,43],[75,403,42],[-74,556,44],[79,614,45]])monument(g,x,-d,r);
 const avenue=batch(g),obelisk=new T.CylinderGeometry(1.85,3.13,1,4);
 obelisk.rotateY(Math.PI/4);
 const joint=0x8d5b41,rock=0xc69561,edge=0xf8c98d,blue=0x337080,bronze=0xe7a134;
 const block=(...args)=>avenue.add(cube,sandstone,...args);
 const trim=(...args)=>avenue.add(cube,gold,...args);
 // Terraced river banks with worn sandstone quoins and a low sunlit canal.
 for(const sign of [-1,1]){
  for(let j=0;j<74;j++){
   const z=11-j*10.5;
   block(sign*8.7,-6.86,z,4.8,1.85,10.43,j%2?rock:joint);
   block(sign*8.7,-5.89,z,5.1,.38,10.46,edge);
   if(j%2===0){
    block(sign*8.26,-5.15,z,1.62,1.38,1.6,rock);
    trim(sign*8.26,-4.51,z,1.72,.27,1.72,bronze);
   }
  }
  for(let j=0;j<14;j++){
   const z=-221-j*18.6,X=sign*12.3,gate=j%4===0||j===13;
   block(X,-5.17,z,7.28,2.32,7.93,rock);
   block(X,-3.87,z,6.48,.54,7.22,edge);
   for(let h=0;h<6;h++){
    const rad=2.42-.078*h;
    avenue.add(pillar,sandstone,X,-2.41+2.5*h,z,rad,2.48,rad,h%2?rock:edge);
    avenue.add(pillar,sandstone,X,-1.17+2.5*h,z,rad+.079,.112,rad+.079,joint);
   }
   for(let k=0;k<5;k++){
    const r=2.22+.29*k;
    avenue.add(pillar,k%2?gold:sandstone,X,10.26+k*.48,z,r,.52,r,[blue,bronze,rock,bronze,blue][k]);
   }
   block(X,13.25,z,7.05,1.18,7.08,rock);
   block(X,14.77,z,6.25,1.88,18.62,joint);
   block(X,15.88,z,6.95,.55,18.61,edge);
   if(gate){
    block(sign*6.2,12.86,z,12.45,3.72,5.38,joint);
    block(sign*6.2,12.94,z+2.81,12.42,2.21,.64,blue);
    for(const y of [11.72,14.13])trim(sign*6.2,y,z+3.17,12.42,.21,.35,bronze);
    for(let h=0;h<7;h++)trim(sign*(1.27+h*1.48),12.84,z+3.24,.91,1.46-.18*h,.19,bronze,0,0,.23*sign);
    if(sign>0)avenue.add(pillar,gold,0,12.96,z+3.41,1.45,.43,1.45,bronze,Math.PI*.5);
   }
  }
  for(const d of [28,119,189,501,566,644,716]){
   const x=sign*(d>477?13.1:12.35),h=d>477?29:20;
   block(x,-4.73,-d,5.6,4.3,6.32,joint);
   block(x,-2.43,-d,5.99,.51,6.77,edge);
   avenue.add(obelisk,sandstone,x,h*.5-2.27,-d,1,h,1,0xca8d5e);
   avenue.add(tip,gold,x,h-.97,-d,1.92,2.65,1.92,bronze);
   for(let j=0;j<12;j++){
    const y=.4+j*h*.073;
    const depth=2.27-.073*j;
    trim(x,y,-d+depth,.24,.98,.16,bronze);
    block(x,y+.4,-d+depth,.98,.14,.15,joint,0,0,(j%3-1)*.45);
   }
   for(const k of [0,1])trim(x,h-2.62-k*.5,-d,2.81,.16,2.81,bronze);
  }
 }
 avenue.build();
 const dunes=new T.PlaneGeometry(470,960,51,101);dunes.rotateX(-Math.PI/2);
 const p=dunes.attributes.position,colors=[];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),r=smooth(8,56,abs(x));
  p.setY(i,r*(3.4*sin(.092*x+.076*z)+2.7*cos(.17*x+.069*z)+2.35*sin(.055*z+.13*x)));
  const f=.89+.09*cos(x*.24+z*.27);
  colors.push(f*.59,f*.324,f*.167);
 }
 dunes.computeVertexNormals();dunes.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 put(g,dunes,new T.MeshStandardMaterial({roughness:1,vertexColors:true}),0,-7.81,-406);
 const time={value:0};
 const waterMat=new T.ShaderMaterial({uniforms:{t:time,atlas:{value:atlas}},
  vertexShader:`
   varying vec3 p; varying float dist;
   void main(){
    p=position;
    vec4 view=modelViewMatrix*vec4(position,1.);
    dist=-view.z;gl_Position=projectionMatrix*view;
   }`,
  fragmentShader:noise+`
   uniform float t;varying vec3 p;varying float dist;
   void main(){
    vec2 uv=vec2(p.x*.49,p.z*3.55+t);
    float ripple=fb(uv)+.17*n(uv*2.71);
    float flare=exp(-abs(p.x+dist*.044+1.9*(ripple-.57))*.68);
    vec3 c=mix(vec3(.055,.115,.16),vec3(.17,.38,.44),ripple);
    c+=vec3(1.,.63,.25)*flare*smoothstep(.46,.77,ripple);
    c+=vec3(.12,.29,.30)*smoothstep(5.45,6.31,abs(p.x)+.62*ripple);
    c=mix(c,vec3(.79,.44,.307),smoothstep(28.,137.,dist));
    gl_FragColor=vec4(c,1.);
   }`});
 const river=new T.PlaneGeometry(13,945);river.rotateX(-Math.PI/2);put(g,river,waterMat,0,-6.99,-406);
 // A final pyramid rises out of the haze behind the colonnade, its apex
 // meeting the sun as we clear the final pair of gilded obelisks.
 const crown=path(parent);monument(crown,-3,0,32);
 return t=>{
  g.position.z=2.7+t*speed;updateSky(t);time.value=t;
  crown.position.z=-236+116*smooth(9.4,20,t);
  return .014-.0065*smooth(12.36,16.6,t);
 };
}


const nebulaSky=stars+`
 vec3 paint(vec2 p){
  vec2 q=p+vec2(-.013*t,.009*t);
  float warp=fb(3.1*q);
  float fog=fb(q*vec2(5.,8.)+warp*3.);
  float vein=abs(fog-.532);
  float soot=fb(q*36.+vec2(warp,fog)*2.5);
  vec3 gas=vec3(.013,.011,.055)+vec3(.13,.064,.25)*warp;
  gas+=mix(vec3(.34,.08,.54),vec3(.032,.54,.85),smoothstep(-.2,.24,p.x+.36*p.y))*exp(-vein*14.)*soot;
  gas*=.53+.59*smoothstep(.3,.66,fog);
  gas+=space(p)*(.54+.6*fog);
  // A small binary star with an inclined dust belt behind the passing hull.
  vec2 b=p-vec2(-.072,.055);
  gas+=vec3(.19,.78,1.)*exp(-length(b)*34.);
  gas+=vec3(.72,.33,1.)*exp(-length(b-vec2(.049,.027))*63.);
  gas+=vec3(.45,.25,.9)*exp(-abs(b.y-.36*b.x)*148.-abs(b.x)*9.);
  return gas;
 }`;
// A reusable cloud density map for local gas banks. Baking it once avoids
// running fractal noise per pixel across several transparent layers on mobile.
function cloudMap(){
 const N=160,map=new Uint8Array(N*N*4);
 const noise=(x,y)=>{
  const a=Math.floor(x),b=Math.floor(y),f=x-a,h=y-b;
  const tex=(i,j)=>data[(i&255)+(j&255)*256]/255;
  return (1-h)*((1-f)*tex(a,b)+f*tex(a+1,b))+h*((1-f)*tex(a,b+1)+f*tex(a+1,b+1));
 };
 for(let i=0;i<N*N;i++){
  const x=(i%N)/N-.5,y=Math.floor(i/N)/N-.5;
  const h=noise(x*7,y*6)*.5+noise(x*17,y*14)*.29+noise(x*37,y*34)*.16+noise(x*79,y*61)*.05;
  const a=smooth(.19,.82,h)*(1-smooth(.02,.50,Math.hypot(x,y)));
  map[i*4]=map[i*4+1]=map[i*4+2]=255;map[i*4+3]=Math.round(255*a);
 }
 const m=new T.DataTexture(map,N,N);m.generateMipmaps=true;
 m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;m.needsUpdate=true;return m;
}
function carrier(parent){
 const g=path(parent),panels=batch(g), ice=0x69edff, violet=0xc483ff;
 const hull=new T.MeshStandardMaterial({color:0x24273c,metalness:.52,roughness:.52});
 const section=[[0,-7.05],[4.7,-7.05],[7.9,-6.3],[10,-5.93],[12.9,-5.3],[13.2,-4.89],[21,-4.48],[24,-3.5],[30,-3.41],[39,-2.1],[42,-1.17],[46,-.72],[46,.6],[43,1.55],[24,4.3],[14,5.02],[10,8.9],[5,10.2],[0,10.6]];
 put(g,new T.LatheGeometry(section.map(p=>new T.Vector2(...p)),72),hull);
 const rings=[[4.4,-7.2],[7.92,-6.58],[12.5,-5.79],[20.51,-4.78],[29.32,-3.67],[40.43,-2.1],[46.1,-.19]];
 for(const [index,[r,y]] of rings.entries()){
  const L=64;
  for(let i=0;i<L;i++){
   const a=i*tau/L,c=cos(a),s=sin(a),len=r*tau/L;
   const band=(material,rad,v,w,h,l,color)=>panels.add(cube,material,c*rad,v,s*rad,w,h,l,color,0,-a);
   band(metal,r,y,.96,1.14,len*.98,i%4?0x333850:0x47557b);
   if(i%4!==3)band(lit,r+.1,y-.59,.25,.12,len*.77,index%2?ice:violet);
   if(index===6){
    band(lit,r+.485,y+.14,.14,.21,len*.97,ice);
    band(lit,r+.53,y-.28,.08,.11,len*.14,i%2?violet:ice);
   }
   if(index===4&&i%2===0){
    band(metal,32.45,-2.97,15.48,1.62,1.92,0x424660);
    band(metal,36.64,-3.52,4.73,1.5,1.21,0x181e3a);
    band(lit,36.64,-4.29,3.54,.13,.45,ice);
   }
   if(index===2&&i%4===0){
    band(metal,16.71,-5.62,6.29,1.66,1.57,0x465476);
    band(lit,16.71,-6.46,4.92,.16,.31,violet);
   }
  }
 }
 // Staggered hangars hanging below the outer rim.
 for(const side of [-1,1])for(let k=0;k<4;k++){
  const x=side*(16.6+k*5),z=29-k*5.7,y=-5.6+.56*k;
  panels.add(cube,metal,x,y,z,4.52,4.6,12.52,0x252946);
  for(let n=0;n<4;n++)panels.add(cube,lit,x,y-.92+n*.62,z+6.34,3.57,.17,.24,n===3?violet:ice);
 }
 panels.build();
 const core=put(g,new T.SphereGeometry(4.15,28,10),new T.MeshBasicMaterial({color:ice}),0,-7,0);core.scale.y=.36;
 return g;
}
function nebula(parent){
 const updateSky=sky(parent,nebulaSky),g=path(parent),field=batch(g);
 const clouds=[],map=cloudMap();
 for(let j=0;j<45;j++){
  const a=j*2.399,d=j*17+15;
  const dist=14+13*random(j*8+1),span=dist*(1.62+.42*random(j*5));
  const m=new T.SpriteMaterial({map,color:j%3?0x6b47dd:0x46dfff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false});
  m.rotation=a;
  const o=new T.Sprite(m);o.scale.set(span*1.64,span,1);o.position.set(cos(a)*dist,.75+sin(a)*dist,-d);
  g.add(o);clouds.push({o,d});
 }
 // Ice shards run down two large slowly coiling streams; none in the lane.
 for(let j=0;j<350;j++){
  const d=735*random(j*3),a=(j%2?Math.PI:0)+.021*d+.55*(random(j*9)-.5);
  const k=random(j*8+3)**4+.062,s=.74+2.23*k,r=9.34+random(j*7+1)*13+s;
  const x=cos(a)*r,y=sin(a)*r;
  field.add(gem,metal,x,y,-d,k*.92,s,k*1.53,j%3?0x626e99:0x567088,.91*cos(a),j*.84,a*.79);
  if(j%5===0)field.add(gem,lit,x,y,-d,.29*k,1.05*s,.35*k,j%2?0x68d6ff:0xc18fff,.91*cos(a),j*.84,a*.79);
 }
 field.build();
 const ship=carrier(parent);
 return t=>{
  const ramp=smooth(9,16.46,t);
  g.position.z=2.7+t*speed;updateSky(t);
  for(const {o,d} of clouds){
   const z=d-g.position.z;o.visible=z>-8&&z<151;
   if(o.visible)o.material.opacity=.64*smooth(-8,17,z)*(1-smooth(92,151,z))*(1-.54*ramp);
  }
  ship.position.set(-6+4.25*ramp,22.93+1.12*cos(t*.48),2.7+(t-17.05)*speed);
  ship.rotation.set(.061,-.154*t,-.092,'ZXY');
  ship.visible=t>9.42&&t<19.19;
  return .017-.0093*ramp;
 };
}
export function createScenery(groups){
 return [null,giza(groups[1]),null,nebula(groups[3])];
}

import * as T from './vendor/three.module.min.js';

// Sunken Armada. The complete dive exists from frame one; no chunks recycle.
// All distances follow the 34 m/s flight chart. Origin is the saucer's Z plane.
const {sin,cos,PI,abs}=Math;
const rnd=i=>{const x=sin(i*174.17+8.09)*41496.3;return x-Math.floor(x)};
const smooth=(a,b,v)=>T.MathUtils.smoothstep(v,a,b);
const place=(parent,obj,x=0,y=0,z=0)=>{obj.position.set(x,y,z);parent.add(obj);return obj};
const tint=hex=>new T.Color(hex).convertLinearToSRGB();

// Bake the two nearest-wave distances, roughness and a low-frequency color
// field into one small looping texture. Refraction animates the UVs on the GPU.
function waveAtlas(){
 const N=192,cells=12,map=new Uint8Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=x*cells/N+.25*sin(4*PI*y/N),v=y*cells/N+.19*cos(8*PI*x/N);
  let a=8,b=8;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const X=Math.floor(u)+i,Y=Math.floor(v)+j;
   const k=(X+cells)%cells+cells*((Y+cells)%cells);
   const d=(X+.12+.76*rnd(k)-u)**2+(Y+.12+.76*rnd(173+k)-v)**2;
   if(d<a){b=a;a=d}else if(d<b)b=d;
  }
  const p=(y*N+x)*4;
  map[p]=255*Math.exp(-13*(Math.sqrt(b)-Math.sqrt(a)));
  map[p+1]=255*rnd(p*.25+347);
  map[p+2]=Math.min(255,Math.sqrt(a)*284);
  map[p+3]=255;
 }
 const tex=new T.DataTexture(map,N,N);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;
 tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}
// One atmosphere for the empty water and all solid surfaces. As geometry
// disappears in the blue, every pixel converges to the exact same backdrop.
const sea=`
 uniform sampler2D waves; uniform float seconds,daylight,warp;
 vec3 water(vec3 ray){
  vec3 d=normalize(ray);
  float top=smoothstep(-.35,.46,d.y);
  vec3 blue=mix(vec3(.009,.046,.117),vec3(.026,.443,.547),top);
  vec2 light=vec2(-.088+.071*sin(.26*seconds),.417);
  vec2 p=d.xy-light;
  float u=(p.x+.218*p.y)/(1.06-d.y);
  float beams=texture2D(waves,vec2(u*.33+.003*seconds,.122+.002*seconds)).b;
  float glow=exp(-length(p)*4.6);
  float shafts=texture2D(waves,vec2(u*.67+.005*seconds,.61)).b;
  blue+=vec3(.125,.213,.18)*pow(.62*beams+.38*shafts,2.)*smoothstep(-.58,.23,d.y);
  blue+=vec3(.115,.35,.33)*glow+vec3(.087,.305,.295)*beams*beams*top;
  // Rippled underside of the ocean surface, not a planar horizon.
  vec2 uv=d.xz/max(.064,d.y)*vec2(.21,.29);
  vec2 ripples=texture2D(waves,uv*.29+seconds*vec2(.003,-.006)).gb;
  uv+=.021*ripples+.015*sin(21.*uv.yx+seconds*.23);
  vec3 chop=texture2D(waves,uv+vec2(.01,-.005)*seconds).rgb;
  float foam=texture2D(waves,.84*uv+vec2(.018*chop.b,.01*seconds)).r;
  blue+=smoothstep(.043,.38,d.y)*vec3(.46,.62,.61)*(.42+glow)*(foam*.26+.24*chop.r+.29*chop.b+.22*ripples.y);
  blue+=vec3(.69,.87,.8)*glow*glow*.87;
  return mix(blue,blue.bgr*vec3(.59,.83,1.3),warp*.56)*daylight;
 }
`;
function seaDome(g,uniforms){
 const m=new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,
  vertexShader:`
    varying vec3 ray;
    void main(){
     ray=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
     gl_Position=p.xyww;
    }`,
  fragmentShader:sea+`
   varying vec3 ray;
   void main(){gl_FragColor=vec4(water(ray),1.);}
  `});
 const o=place(g,new T.Mesh(new T.SphereGeometry(210,26,14),m));o.renderOrder=999;o.frustumCulled=false;
}
function surface(uniforms,mode='solid'){
 const animal=mode==='manta',boulder=mode==='boulder';
 return new T.ShaderMaterial({uniforms,vertexColors:true,side:animal?T.DoubleSide:T.FrontSide,
  vertexShader:`
   uniform float seconds;
   varying vec3 pigment,worldNormal,local,ray;
   varying float depth;
   void main(){
    vec4 p=vec4(position,1.);vec3 n=normal;
    pigment=color;
    ${animal?`
     float stroke=seconds*1.68+modelMatrix[3].x*.054;
     p.y+=.168*sin(stroke-abs(p.x)*1.7)*pow(abs(p.x),1.65);
     p.x+=.075*sin(stroke+4.*p.z)*smoothstep(.4,1.32,-p.z);
    `:''}
    #ifdef USE_INSTANCING
     p=instanceMatrix*p;
     mat3 R=mat3(instanceMatrix);
     n=R*(n/vec3(dot(R[0],R[0]),dot(R[1],R[1]),dot(R[2],R[2])));
    #endif
    #ifdef USE_INSTANCING_COLOR
     pigment=instanceColor;
    #endif
    vec4 world=modelMatrix*p;ray=world.xyz-cameraPosition;
    local=p.xyz;worldNormal=normalize(mat3(modelMatrix)*n);
    vec4 mv=viewMatrix*world;depth=-mv.z;gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:sea+`
   varying vec3 pigment,worldNormal,local,ray;varying float depth;
   void main(){
    vec3 n=normalize(worldNormal);
    vec2 q=local.xz+local.y*vec2(.46,-.21);
    vec3 swellMask=texture2D(waves,.0097*q+vec2(.0012,.002)*seconds).rgb;
    q+=.38*swellMask.b+.36*sin(q.yx*.69+seconds*.27);
    vec3 wave=texture2D(waves,.042*q+.008*seconds).rgb;
    vec3 swell=texture2D(waves,.036*q.yx+vec2(.013*seconds,.021*wave.b)).rgb;
    float sun=max(0.,dot(n,vec3(-.36,.87,-.335)));
    float edge=max(0.,dot(n,vec3(.75,.26,.55)));
    float scorch=.18+.64*sun+.18*edge;
    float caustic=(wave.r+.57*swell.r)*(.13+.6*sun)*(.18+.89*swellMask.b);
    vec3 c=pigment*vec3(.55,.89,1.)*(scorch+.25*wave.g+.21*swell.g);
    c*=.81+.37*swellMask.b;
    c+=vec3(.29,.63,.59)*caustic*daylight;
    if(max(pigment.r,pigment.g)>1.)c=pigment*.88;
    ${animal?`
     c=pigment*(.68+.23*swell.b);
     c+=vec3(.24,.57,.55)*pow(1.-abs(dot(n,normalize(ray))),4.)*.52;
    `:''}
    ${boulder?`
     // An opaline, light-filled fault identifies the destructible coral.
     float cut=abs(local.y+.23*local.x+.12*sin(14.*local.z+8.*local.x));
     c=vec3(.096,.217,.286)*(.68+sun+.34*wave.g);
     c+=vec3(.27,.6,.5)*max(0.,n.y)*wave.b;
     c+=vec3(.52,.91,.63)*pow(1.-abs(dot(n,normalize(ray))),3.)*.77;
     c+=vec3(.38,1.,.68)*exp(-cut*16.);
    `:''}
    float visibility=1.-smoothstep(14.,${boulder?'136.':animal?'203.':'168.'},depth);
    c=mix(water(ray),c,visibility*exp(-max(0.,depth-10.)*${animal?'.0058':'.0094'}));
    gl_FragColor=vec4(c,1.);
   }`
 });
}
// Instanced blocks, ribs and reefs. Geometry is grouped by stretch so a
// previous wreck or distant arch costs no draw calls beyond the view volume.
function builder(parent,mat){
 const parts=new Map(),tmp=new T.Object3D();
 function add(geo,hex,x,y,z,w,h,d,rz=0,ry=0,rx=0,power=1){
  if(!parts.has(geo))parts.set(geo,[]);
  tmp.position.set(x,y,-z);tmp.rotation.set(rx,ry,rz,'ZXY');tmp.scale.set(w,h,d);tmp.updateMatrix();
  parts.get(geo).push([tmp.matrix.clone(),tint(hex).multiplyScalar(power)]);
 }
 function build(){
  for(const [geo,rows] of parts){
   const o=new T.InstancedMesh(geo,mat,rows.length);
   rows.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c)});
   o.computeBoundingSphere();parent.add(o);
  }
 }
 return {add,build};
}
function floor(g,m){
 const b=new T.PlaneGeometry(266,1010,35,172);b.rotateX(-PI*.5);
 const a=b.attributes.position,colors=[];
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),z=a.getZ(i)-453;
  const wall=smooth(6,41,abs(x)),ridge=sin(.047*z+.11*x)*.42+.58*cos(.17*x-.073*z);
  const y=-9.2+.53*sin(x*.48+z*.34)+.49*cos(.16*x-.11*z)+wall*(7.6+8.2*ridge+3.2*rnd(i));
  a.setXYZ(i,x,y,z);const v=.56+.21*ridge+.2*rnd(i)-.21*wall;
  colors.push(.61*v,.83*v,.86*v);
 }
 b.setAttribute('color',new T.Float32BufferAttribute(colors,3));b.computeVertexNormals();
 place(g,new T.Mesh(b,m));
}
function reef(g,m){
 const stone=new T.DodecahedronGeometry(1,0),tube=new T.CylinderGeometry(.53,1,1,5,1,true);
 const p=stone.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=.86+.064*sin(x*8-y*6)+.056*cos(z*9);
  p.setXYZ(i,x*s,y*s,z*s);
 }
 stone.computeVertexNormals();
 for(let band=0;band<5;band++){
  const {add,build}=builder(g,m);
  for(let j=0;j<13;j++)for(const side of [-1,1]){
   const k=j+band*27+(side+1)*110,z=(band*13+j)*13.1+4*rnd(k)-16;
   const cliff=7.1+7.63*rnd(k+39),rise=9.6+14.4*rnd(k+127);
   const x=side*(10.5+cliff+9*rnd(k+84));
   add(stone,j%3?0x375e68:0x37646b,x,-7.3,z,cliff,rise,14.95,.106*side,.11,.17);
   add(stone,0x527475,side*(9.9+5.3*rnd(k+48)),-7.4,z,3.24,1.91+4.63*rnd(k),4.22+3.6*rnd(k+213),.21*side);
   // Bioluminescent fans branch up from the trough, away from the flight line.
   const hue=[0xff947b,0x49e3ca,0xb780cf,0x6bded2][Math.floor(4*rnd(k+15))];
   const baseX=side*(9.18+1.74*rnd(k+37)),baseY=-6.42+2.48*rnd(k+77),scale=1.12+1.49*rnd(k+32);
   add(stone,0x3b6471,baseX,-8.2,z,2.15,(baseY+8.75)*1.36,2.78);
   add(tube,hue,baseX,baseY-.39,z,.43,1.1,.39);
   for(let b=-1;b<=1;b++){
    const a=.59*b+.36*side,h=1.34*scale,X=baseX+.5*h*sin(a),Y=baseY+.5*h*cos(a);
    add(tube,hue,X,Y,z-.22*b,.185,h,.18,-a);
    for(let j=-1;j<=1;j+=2){
     const angle=a+.61*j,topX=baseX+h*sin(a),topY=baseY+h*cos(a);
     add(tube,hue,topX+.29*scale*sin(angle),topY+.29*scale*cos(angle),z-.22*b,.091,.63*scale,.086,-angle,0,0,1.38);
    }
   }
  }
  build();
 }
}

function wreck(g,m){
 const box=new T.BoxGeometry(),port=new T.TorusGeometry(.81,.16,4,8);
 const plate=0x526167,iron=0x253747,kelp=0x397570,rust=0x996049,trim=0x738489;
 // Broken prow on the approach, with the flooded bridge set on its side.
 {
  const {add,build}=builder(g,m);
  for(let j=0;j<9;j++){
   const d=73+j*11;
   add(box,plate,-20-j*.21,-1,d,12,12+j*1.1,11.37,-.23,.025);
   add(box,rust,-14.16-j*.26,-2,d,.69,2.1,11.6,-.23);
   add(box,trim,-14.86-j*.22,3,d,.76,1.04,11.4,-.23);
   for(let i=-1;i<=1;i++)add(port,kelp,-13.65-j*.2,1.15,d+2.8*i,1,1,.8,0,PI*.5);
  }
  for(let i=0;i<4;i++){
   const y=8+i*3.15;
   add(box,iron,-18.4+i*.28,y,132,13.3-i*1.1,3.08,22-i*2,-.06);
   add(box,trim,-18.4+i*.28,y+1.5,132,14.2-i*1.1,.48,22.5-i*2,-.06);
   for(let n=0;n<5;n++)add(box,i===1&&n===3?0xffbe61:0x73c9b3,-21+n*1.63,y,120.78+i,1.05,.76,.33,-.06,0,0,i===1&&n===3?1.42:.46);
  }
  add(box,plate,-10.86,20.4,138,1.21,28,1.14,-.69);
  add(box,iron,-4.39,26.91,138,13,.68,.7,-.69);
  add(box,rust,-7.87,21.89,138,17,.81,.9,-.69);
  build();
 }
 // The dive passes through the exposed skeleton of a capsized liner. A few
 // frames have whole plates torn off so the water opens overhead between ribs.
 const length=18.1;
 for(let section=0;section<2;section++){
  const {add,build}=builder(g,m);
  for(let j=section*8;j<(section+1)*8;j++){
   const d=188+j*length,span=11.73+1.61*sin(.44*j),blind=j>9&&j<15;
   const exposed=j===1||j===5||j===6||j===9||j===15;
   for(const side of [-1,1]){
    const loose=exposed&&side===(j%2?1:-1);
    if(!loose){
     add(box,j%3?plate:iron,side*(span+1.2),-3.23,d,2.35,14.67,length+.52);
     add(box,iron,side*span,-2.58,d,1.35,6.35,length+.16);
     add(box,rust,side*(span-.43),-5.68,d,.92,.92,length+.21);
     add(box,trim,side*(span-.18),1.75,d,.73,.55,length+.19);
     for(let k=-1;k<=1;k++)add(port,trim,side*(span-.72),-1.09,d+k*4.32,1.52,1.52,1.12,0,PI*.5);
    }
    add(box,iron,side*(span-.49),-4,d-7.88,2.33,10.3,2.63);
    add(box,kelp,side*(span-.53),-4,d-9.33,1.52,10.21,.49);
    add(box,rust,side*(span-.67),-2.22,d-9.62,.78,2.88,.27);
    add(box,0xffb664,side*(span-.67),-2.22,d-9.8,.31,1.98,.14,0,0,0,1.43);
    add(box,plate,side*7.1,-7.16,d,6.18,1.68,length+.3);
    add(box,kelp,side*4.15,-6.46,d,.56,.68,length+.31);
    if(j%5!==2)add(box,iron,side*3.4,-7.41,d-7.91,7.52,.7,1.69,0,side*(j%3===0?.18:0));
    for(let k=0;k<5;k++){
     if((loose&&k>1)||(exposed&&k>3))continue;
     const a=(k+.5)*PI/10,c=cos(a),s=sin(a),r=span-.45;
     const bone=(R,z,w,h,l,color)=>add(box,color,side*R*c,.65+R*s,z,w,h,l,side*a);
     bone(r,d-7.78,1.93,r*.34,1.89,plate);
     bone(r,d-8.82,1.68,r*.335,.39,trim);
     bone(r,d-9.06,1.21,r*.328,.24,iron);
     if(k===1||k===4)bone(r,d-9.29,.29,r*.24,.19,kelp);
     if(blind||k===0||k===2)bone(r+1.54,d,1.36,r*.355,length+.55,k%2?plate:iron);
     else if(k===1)bone(r+1.11,d,.62,.48,length+.27,kelp);
    }
   }
  }
  build();
 }
 // Split stern: the two chimneys make a final sightline to the open sea.
 {
  const {add,build}=builder(g,m),pipe=new T.CylinderGeometry(1,1,1,14,1,true);
  for(const side of [-1,1]){
   const angle=side*-.26;
   for(let j=0;j<7;j++){
    const y=-6+j*4.4;
    add(pipe,[rust,rust,iron,iron,plate,iron,iron][j],side*(13.7+1.18*j),y,489+side*7,4.56,4.49,4.56,angle);
    add(pipe,trim,side*(14.26+1.18*j),y+2.09,489+side*7,4.82,.33,4.82,angle);
   }
   for(let j=0;j<4;j++){
    const x=side*(17+j*2.37);
    add(box,j%2?iron:plate,x,-2+j,530+31*j,11.7,10+j*4.17,11.1,-side*(.29+j*.045));
    add(box,rust,x,-1+j,523.83+31*j,8.9,.74,1.6,-side*(.29+j*.045));
   }
  }
  build();
 }
}
// Origami-like topology, curved mesh: broad flexible fins, paired cephalic
// lobes, dark eye spots and a long tapering tail. Only the wing tips flex.
function mantaGeometry(){
 const points=[],colors=[],indices=[],N=36,M=10;
 function vertex(x,y,z,hex){
  const c=tint(hex);points.push(x,y,z);colors.push(c.r,c.g,c.b);
 }
 for(let i=0;i<=N;i++){
  const x=i*2/N-1,a=abs(x),core=Math.exp(-36*x*x);
  const front=.38-.23*a-.30*a**2+.046*core;
  const rear=-.54+.43*a**.7-.09*core;
  for(let j=0;j<=M;j++){
   const v=j/M,z=front+(rear-front)*v;
   const y=(-.047-.091*core)*sin(PI*v)*(1-a)+.062*a*a;
   const gill=core>.39&&j>=2&&j<=6&&j%2===0;
   vertex(x,y,z,gill?0x152a34:core>.66&&j>1?0x94b5b3:j===0||j===M||a>.76?0x0b1a2e:0x163748);
   const k=i*(M+1)+j;
   if(i<N&&j<M)indices.push(k,k+1,k+M+1,k+M+1,k+1,k+M+2);
  }
 }
 for(const sign of [-1,0,1]){
  const start=points.length/3;
  for(let i=0;i<7;i++){
   const f=i/6.0,z=sign?.302+.295*f:-.46-.93*f;
   const half=sign?.046-.037*f:.022-.019*f;
   const x=sign*(.156+.056*sin(PI*f)),y=sign?-.056*sin(PI*f)-.058*f:.045*sin(f*PI);
   vertex(x-half,y,z,0x102636);vertex(x+half,y,z,0x152e38);
   const k=start+2*i;
   if(i<6)indices.push(k,k+1,k+2,k+2,k+1,k+3);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}

// Silver motes and air bubbles spiral off during Horizon. The near and far
// edges are fully faded before any point recycles, even at maximum warp.
function bubbles(g,uniforms){
 const geo=new T.BufferGeometry(),coords=[];
 for(let i=0;i<590;i++)coords.push(rnd(4*i),rnd(4*i+1),rnd(4*i+2));
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float seconds,warp;
   varying float light,size;
   void main(){
    float u=position.x,z=mod(position.z*145.-34.*seconds,145.)-10.;
    float angle=u*6.283+warp*(3.+.068*z);
    vec2 p=vec2(cos(angle),sin(angle))*(6.3+23.*position.y);
    p.y+=sin(1.7*seconds+u*91.)*1.7;
    p=mix(p,p*.18,warp);
    vec4 mv=modelViewMatrix*vec4(p,2.7-z,1.);
    light=smoothstep(-10.,4.,z)*(1.-smoothstep(46.,126.,z))*(.38+.42*position.y);
    size=clamp((23.+102.*u*u+warp*89.)/max(1.,-mv.z),1.,9.);
    gl_PointSize=size;gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   varying float light,size;
   void main(){
    float r=length(gl_PointCoord-.5);
    float value=1.-smoothstep(.29,.5,r);
    if(size>3.)value*=.24+.76*smoothstep(.14,.36,r);
    gl_FragColor=vec4(.46,.87,1.,light*value);
   }`
 });
 const o=place(g,new T.Points(geo,mat));o.frustumCulled=false;
}
export function createUnderwater(parent){
 const uniforms={waves:{value:waveAtlas()},seconds:{value:0},daylight:{value:1},warp:{value:0}};
 const solid=surface(uniforms),animal=surface(uniforms,'manta'),coral=surface(uniforms,'boulder');
 const track=place(parent,new T.Group());
 seaDome(parent,uniforms);floor(track,solid);reef(track,solid);const wreckage=place(track,new T.Group());wreck(wreckage,solid);bubbles(parent,uniforms);
 const ray=mantaGeometry();
 const rays=[
  [-13,15,149,7.8,-.23],[5,14,167,5.7,.34],[15,16.5,179,4.1,.23],
  [-.42,16.85,642,24,.04],[-22,14.2,676,8.5,-.23],[22,15.8,667,9,.33],
  [5,14.3,723,11,-.29],[-19,17,761,6.2,.2]
 ].map(([x,y,z,size,yaw],i)=>{
  const o=place(track,new T.Mesh(ray,animal),x,y,-z);o.scale.setScalar(size);
  return {o,x,y,z,yaw,i};
 });
 function dress(o){o.material=coral;return o}
 function advance(t,warp=0){
  track.position.z=2.7+34*t;
  const lift=warp*warp*(3-2*warp);
  wreckage.position.y=lift*(7+8*warp);
  wreckage.rotation.z=-lift*.092;
  uniforms.seconds.value=t;
  uniforms.daylight.value=1-.37*smooth(5.07,8.8,t)+.56*smooth(12.63,15.48,t);
  uniforms.warp.value=T.MathUtils.clamp(warp,0,1);
  for(const {o,x,y,z,yaw,i} of rays){
   const a=t-z/34;
   o.position.set(x+sin(.62*a+i)*3.6,y+1.36*sin(.8*a+i),-z+2.12*a);
   o.rotation.set(-.193+.045*sin(.64*a),yaw+.12*cos(.5*a+i),.073*sin(.51*a+i),'ZYX');
  }
  return .0188;
 }
 return {advance,dress};
}

import * as T from './vendor/three.module.min.js';

// Cubex dry dock. The tower, tunnel and arena occupy a single fixed coordinate
// system. z=-665 is the end of the quarry. The player stops at z=-762.
const PI=Math.PI, tau=PI*2;
const iron=0x454f60, steel=0x7c8999, slate=0x293547, dark=0x131c28, silver=0xaebbc5,
      brass=0xffad50, amber=0xffb349, white=0xffedc0, blue=0x32e3ff, ice=0xacf8ff;

let plating;
function alloy(){
 if(plating)return plating;
 // A small, mipmapped atlas of stamped metal, fasteners, ribs, vents and wear.
 // One shared surface replaces hundreds of tiny panel meshes per wall.
 const a=document.createElement('canvas');a.width=a.height=512;
 const g=a.getContext('2d');let seed=989;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const rect=(x,y,w,h,v)=>{g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(x,y,w,h)};
 rect(0,0,512,512,24);
 for(let y=0;y<512;y+=128){
  for(let x=0;x<512;){
   const w=x<384&&rnd()>.5?256:128,v=140+Math.floor(56*rnd());
   rect(x+1,y+1,w-2,126,v);rect(x+1,y+1,w-2,1,251);rect(x+1,y+2,1,125,236);
   rect(x+w-3,y+3,2,124,88);rect(x+1,y+125,w-1,2,101);
   for(const dx of [6,w-9])for(const dy of [7,117]){
    rect(x+dx-1,y+dy,4,5,236);rect(x+dx-1,y+dy,4,4,49);
   }
   for(let i=0;i<5;i++)rect(x+5+Math.floor(rnd()*(w-20)),y+1,2+Math.floor(rnd()*9),4,72);
   if(rnd()<.41){
    rect(x+14,y+13,80,28,236);rect(x+13,y+12,80,28,72);
    for(let i=0;i<6;i++)rect(x+16,y+14+i*4,74,2,151);
   }
   if(rnd()<.47){
    rect(x+w-67,y+80,59,41,93);rect(x+w-66,y+81,57,39,212);rect(x+w-65,y+82,56,38,v-20);
    rect(x+w-29,y+84,14,4,84);
   }
   x+=w;
  }
 }
 for(let i=0;i<1700;i++){
  g.globalAlpha=.08+.31*rnd();rect((512*rnd())|0,(512*rnd())|0,1,2+(24*rnd())|0,rnd()>.45?53:237);
 }
 const img=g.getImageData(0,0,512,512),data=img.data;
 for(let i=0;i<data.length;i+=4){
  const n=2*rnd()-1;
  data[i]+=n*30;data[i+1]=127+110*n;data[i+2]=127+125*(rnd()*2-1);
 }
 g.putImageData(img,0,0);
 plating=new T.CanvasTexture(a);
 plating.wrapS=plating.wrapT=T.RepeatWrapping;plating.anisotropy=4;
 return plating;
}

const finish=`
  gl_FragColor=vec4(c,1.);
  #include <fog_fragment>
`;

function panels(){
 return new T.ShaderMaterial({
  fog:true,toneMapped:false,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),alloy:{value:alloy()}},
  vertexShader:`
   #include <fog_pars_vertex>
   varying vec3 tint,n,p;
   varying vec2 sheet,side;
   void main(){
    mat3 r=mat3(instanceMatrix);
    vec3 size=vec3(length(r[0]),length(r[1]),length(r[2]));
    p=(instanceMatrix*vec4(position,1.)).xyz;
    n=normalize(r*normal);
    tint=instanceColor;
    side=abs(normal.z)>.5 ? size.xy : abs(normal.y)>.5 ? size.xz : size.zy;
    sheet=(uv-.5)*side;
    vec4 mvPosition=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   varying vec3 tint,n,p;
   varying vec2 sheet,side;
   uniform sampler2D alloy;
   void main(){
    vec2 edge=side*.5-abs(sheet);
    float e=min(edge.x,edge.y);
    float aa=max(.004,fwidth(e));
    vec3 skin=texture2D(alloy,sheet*.108+side*.37).rgb;
    // Luminous ceramic inserts use the same housing UVs as the armour.
    vec3 c;
    if(tint.r>.97||tint.g>.96){
     vec2 m=abs(fract(sheet*12.)-.5);
     float grid=smoothstep(.385,.49,max(m.x,m.y))*(1.-smoothstep(.018,.049,aa));
     c=tint*(1.-grid*.21-.16*smoothstep(.075,.0,e));
     c+=vec3(.13,.095,.075)*exp(-e*6.);
    }else{
     float outside=smoothstep(33.,47.,p.y);
     float upper=max(0.,n.y);
     float glancing=max(0.,dot(n,vec3(.73,.41,.54)));
     vec3 key=vec3(.53,.59,.67)+vec3(.50,.54,.59)*upper+vec3(.26,.25,.24)*glancing;
     key=mix(key,vec3(.43,.47,.54)+vec3(.76,.75,.71)*max(0.,dot(n,vec3(-.53,.76,.36))),outside);
     float dist=length(vec2(abs(p.x)-10.,p.y-17.));
     float chamber=smoothstep(27.,52.,-p.z-730.);
     vec3 bounce=vec3(.01,.25,.34)*chamber*exp(-dist*.096);
     bounce+=vec3(.48,.189,.036)*exp(-.26*abs(p.y-6.)-.4*abs(abs(p.x)-11.));
     float flash=exp(-.15*abs(p.y-40.)-.09*abs(abs(p.x)-39.));
     bounce+=vec3(.345,.144,.031)*flash;
     c=tint*(key+bounce*1.6)+bounce*.38;
     c*=.46+skin.r*.83;
     // Narrow highlight/chamfer and a dark rebate at the foot of every plate.
     float rim=1.-smoothstep(.024-aa,.024+aa,e);
     c+=rim*vec3(.152,.177,.21)*(.43+upper+glancing*.34);
     c*=.78+.22*smoothstep(.042,.17,e);
    }
    ${finish}
   }`
 });
}

function deck(){
 // The mirror ray meets the gate and the runway lamps in dock coordinates.
 // Local roughness and service channels interrupt the reflections at grazing angles.
 const mat=new T.ShaderMaterial({
  toneMapped:false,fog:true,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),alloy:{value:alloy()}},
  vertexShader:`
   #include <fog_pars_vertex>
   varying vec3 p,v;
   void main(){
    p=(modelMatrix*vec4(position,1.)).xyz;
    v=p-cameraPosition;
    p.z=-position.y-787.5;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   varying vec3 p,v;
   uniform sampler2D alloy;
   void main(){
    vec2 q=p.xz;
    float x=abs(q.x), along=abs(fract(q.y*.125)-.5)*8.;
    vec3 plate=texture2D(alloy,q*.074).rgb;
    vec2 grain=texture2D(alloy,q*vec2(.28,.034)).gb-.5;
    float wear=plate.r*(.98+grain.x*.63);
    vec3 c=vec3(.17,.225,.297)*(.34+wear);
    float deep=abs(x-4.91);
    float verge=abs(x-7.);
    float rib=abs(x-2.32);
    float crack=abs(fract(p.z*.25)-.5)*4.;
    float aa=min(.28,max(fwidth(p.x),.02));
    float seams=min(min(rib,deep),min(crack,x));
    c*=.47+.53*smoothstep(.022,.022+aa,seams);
    c+=vec3(.16)*exp(-60.*abs(seams-.073));
    c*=.44+.56*smoothstep(.2,.25,deep);
    c+=vec3(.16,.17,.18)*exp(-49.*abs(deep-.295));
    float stamp=smoothstep(.16,.06,abs(verge-.18))*step(1.89,along);
    c+=vec3(.46,.27,.085)*stamp;
    vec3 refl=vec3(v.x,-v.y,v.z);
    vec2 wall=p.xy+refl.xy*max(0.,(p.z+807.)/max(-refl.z,.2));
    wall+=vec2(grain.x*3.,grain.y*4.);
    wall.y-=19.8;
    float gate=max(abs(wall.x),abs(wall.y));
    float glow=exp(-.29*abs(gate-10.8))+.76*exp(-.27*abs(gate-7.6));
    float strip=exp(-3.6*abs(x-6.32))*.53;
    float reflectivity=wear*wear*(.11+.89*smoothstep(.15,.4,deep));
    c+=vec3(.012,.62,.88)*(glow+.16*exp(-.31*abs(x-4.))+strip)*reflectivity;
    float sodium=exp(-.73*abs(8.4-x+grain.y*.6));
    sodium+=.43*exp(-.46*abs(x-5.7))*exp(-along*.43);
    c+=vec3(1.,.45,.104)*sodium*reflectivity*1.64;
    c+=vec3(1.,.45,.08)*exp(-14.*abs(x-5.62))*smoothstep(1.0,1.28,along);
    ${finish}
   }`
 });
 // Run the threshold under the last stretch of quarry rail. The tracks
 // sit below the hangar floor and exposed its underside on a low entry.
 const threshold=new T.PlaneGeometry(48,295,1,59).translate(0,-25,0);
 const pos=threshold.attributes.position;
 for(let i=0;i<pos.count;i++){
  const d=Math.max(0,-122.5-pos.getY(i));
  pos.setZ(i,-.0034*d*d);
 }
 const m=new T.Mesh(threshold,mat);
 m.rotation.x=-PI/2;m.position.set(0,-6,-787.5);return m;
}

function bloom(){
 return new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
  uniforms:{seconds:{value:0}},
  vertexShader:`
   varying vec2 xy;
   varying vec3 tint;
   uniform float seconds;
   void main(){
    xy=position.xy*2.;
    tint=instanceColor;
    vec4 p=modelViewMatrix*instanceMatrix[3];
    float radius=length(instanceMatrix[0].xyz);
    float pulse=radius>24.?.8+.19*sin(seconds*2.7):1.;
    p.xy+=position.xy*radius*pulse;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec2 xy;
   varying vec3 tint;
   void main(){
    float d=dot(xy,xy);
    float q=exp(-d*6.)*.21+exp(-d*43.)*.33+exp(-abs(xy.y)*112.-abs(xy.x)*4.)*.49;
    gl_FragColor=vec4(tint,q*(1.-smoothstep(.5,1.,d)));
   }`
 });
}

// Fixed bay geometry is submitted in two instanced draws per visibility zone.
function batch(root,hull,halo,box,quad){
 const solid=[],light=[],object=new T.Object3D(),pigment=new T.Color();
 function add(list,x,y,z,w,h,d,c,rz=0,ry=0,rx=0){
  object.position.set(x,y,z);object.scale.set(w,h,d);
  object.rotation.set(rx,ry,rz,'ZYX');object.updateMatrix();
  list.push([object.matrix.clone(),c]);
 }
 const part=(...args)=>add(solid,...args);
 const lamp=(x,y,z,size,c)=>add(light,x,y,z,size,size,1,c);
 function beam(x,y,u,v,z,w,d,c){
  part((x+u)*.5,(y+v)*.5,z,Math.hypot(u-x,v-y),w,d,c,Math.atan2(v-y,u-x));
 }
 function build(){
  const group=new T.Group();
  for(const [items,geo,mat] of [[solid,box,hull],[light,quad,halo]]){
   if(!items.length)continue;
   const mesh=new T.InstancedMesh(geo,mat,items.length);
   for(let i=0;i<items.length;i++){
    const [matrix,c]=items[i];mesh.setMatrixAt(i,matrix);
    mesh.setColorAt(i,pigment.setHex(c,T.LinearSRGBColorSpace));
   }
   mesh.computeBoundingSphere();group.add(mesh);
  }
  root.add(group);return group;
 }
 return {part,beam,lamp,build};
}

// Chamfered edge rings are real open frames. Each smaller one recedes deeper
// into the shaft. A little overlap at the mitres keeps insets light-tight.
function gate(b,y,z,r,w){
 const {part,lamp}=b;
 const corner=r*.127,span=2*(r-corner);
 const frame=(radius,width,depth,dz,col)=>{
  for(let i=0;i<4;i++){
   const a=i*PI*.5,c=Math.cos(a),s=Math.sin(a);
   part(-s*radius,y+c*radius,z+dz,span+.43*width,width,depth,col,a);
   const l=radius-corner*.5;
   part((c-s)*l,y+(s+c)*l,z+dz,corner*Math.SQRT2+.43*width,width,depth,col,a-PI*.25);
  }
 };
 frame(r,3.7*w,2.9*w,-w*1.45,slate);
 frame(r,2.7*w,1.61*w,-w*.72,iron);
 frame(r,1.92*w,1.34*w,-w*.48,dark);
 frame(r,1.26*w,.55*w,-w*.016,steel);
 frame(r,w,.37*w,w*.10,blue);
 // Dark mullions between emissive panels. All four faces have equal spacing.
 for(let i=0;i<4;i++){
  const a=i*PI*.5,c=Math.cos(a),s=Math.sin(a);
  for(let j=-3;j<=3;j++){
   const at=span*j/6;
   part(c*at-s*r,y+s*at+c*r,z+.30*w,.027*w,w,.055*w,slate,a);
  }
  for(const u of [-1,1]){
   const d=r+1.56*w;
   part(-s*d+c*u*span*.23,y+c*d+s*u*span*.23,z+.13*w,w*.57,.063*w,w*.09,amber,a);
   lamp(-s*r+c*u*span*.34,y+c*r+s*u*span*.34,z+.55*w,4.9*w,0x1588c4);
  }
 }
}

function station(b){
 const {part,lamp,beam}=b,zc=-808;
 // A radial ore transfer apron standing clear of the lunar surface.
 const radial=(a,r,y,length,width,height,col,d=0)=>{
  part(Math.sin(a)*r,y,zc+Math.cos(a)*r,length,height,width,col,0,a+d);
 };
 for(let i=0;i<48;i++){
  const a=tau*i/48;
  radial(a,124,35.2,16.68,17,5.8,slate);
  radial(a,124,38.35,16.33,16.84,.67,i%3?steel:iron);
  radial(a,132.65,35.6,15.75,.4,1.98,dark);
  radial(a,132.98,35.7,9.04,.28,.84,i%5?brass:ice);
  radial(a,116.25,38.75,15.95,.58,.65,silver);
  if(i%6===0){
   radial(a,121,32,15.6,17,20.1,iron);
   radial(a,122,42,11.9,13,1.6,silver);
   radial(a,133.1,34.7,2.5,6,11,slate);
   radial(a,136.7,36.,1.7,1.4,4.2,amber);
   radial(a,78,35.,18.,78.,6.,iron);
   radial(a,78,38.33,11.5,78.,.8,steel);
   for(const d of [-1,1])radial(a+d*.093,90,38.9,1.,50.,.5,brass);
  }
 }
 // The raised tower plinth sits on the hangar's uninterrupted roof.
 part(0,42,-811,125,10,112,iron);
 part(0,47,-811,114,1.4,105,steel);
 part(0,82.5,-819,97,70,91,slate);
 part(0,117,-819,91,4,87,steel);
 part(0,120,-819,77,2,78,iron);
 part(0,83,-772,74,63,9,dark);
 gate(b,83,-764,24.8,2.97);
 gate(b,83,-765.4,12,1.65);
 for(const s of [-1,1]){
  const X=s*42;
  part(X,80,-770,14,65,20,steel);
  part(X,80,-758.8,7,52,4.1,slate);
  part(X,80,-756,2.16,35,1.8,amber);
  part(s*49.,81,-809,7,65,59,iron);
  part(s*51,82,-809,4,34,49,dark);
  for(let i=-3;i<=3;i++){
   part(s*53.6,81,-809+i*6.1,1.3,23.,2.1,i%2?amber:brass);
   part(s*54.7,81,-806+i*6.1,2.4,51.,1.3,steel);
  }
  beam(s*53,47,s*43,110,-801,9,82,iron);
  beam(s*49,47,s*41,110,-752,5,6,slate);
  part(s*33,47,-764,4,2,20,brass);
  lamp(X,79,-754,21,amber);
  for(let i=0;i<7;i++){
   part(s*(11+i*5.6),123,-800,4.6,4+(i%4)*2,14,steel);
   part(s*(11+i*5.6),123,-792,3,1,2,brass);
  }
 }
 // A survey mast and beacon define the landmark against the planet's limb.
 for(let i=0;i<5;i++){
  const x=-23+i*6,d=[14,33,49,19,15][i];
  part(x,121+d*.5,-819,5.6,d,8,steel);
  part(x,121+d*.41,-814.4,3,d*.57,2,dark);
  part(x,121+d*.47,-813.22,1.2,d*.31,.63,amber);
  part(x,121+d,-819,7,3,9,iron);
 }
 part(-11,180,-819,1.9,31,2.2,silver);
 part(-11,198,-819,1,24,1,amber);
 part(-11,210,-819,3.1,3.1,3.1,white);
 for(const size of [14,39,85])lamp(-11,210,-815,size,amber);
}

function arena(b){
 const {part,beam,lamp}=b;
 // Behind the high calibration shaft a lower airlock continues the floor
 // perspective. Side armour, ceiling and a full rear wall enclose every view.
 part(0,16,-907,51,49,6,slate);
 part(0,37.8,-702.5,51,6.8,75,iron);
 part(0,37.8,-847,51,6.8,126,iron);
 for(const s of [-1,1])part(s*20,37.8,-762,11,6.8,44,iron);
 for(const s of [-1,1]){
  part(s*20,15,-787.5,11,45,245,slate);
  part(s*12.1,7.15,-847,5,3.2,84,iron);
 }
 for(const [z,r,w] of [[-807,10.78,1.51],[-833,7.91,1.26],[-857,4.68,1.01]]){
  gate(b,19.8,z,r,w);
  for(const s of [-1,1]){
   part(s*(r+2.01*w),19.8,z-1.8,1.16*w,2*r+4*w,4.5*w,iron);
   part(s*(r+2.27*w),19.8,z+.55*w,.26*w,2*r+3*w,.28*w,steel);
   for(let h=-1;h<=1;h++){
    part(s*(r+2*w),19.8+h*r*.72,z+.97*w,.26*w,1.6*w,.68*w,dark);
    part(s*(r+2*w),19.8+h*r*.72,z+1.34*w,.072*w,.94*w,.18*w,amber);
   }
  }
 }
 // The portal sill spans the lower airlock. Buttresses lend scale on the
 // floor, with service lamps on their faces rather than floating signs.
 for(const s of [-1,1]){
  part(s*11.7,2,-804,6.3,16,7.8,iron);
  beam(s*12.5,-5.9,s*8.2,8.1,-799,2,2.86,steel);
  beam(s*12.5,-5.9,s*8.2,8.1,-797.4,1.2,.59,slate);
  beam(s*11.6,-3.2,s*9.51,3.86,-796.94,.43,.44,amber);
  lamp(s*10.6,.21,-796.4,3.2,amber);
 }
 part(0,6.77,-805.,24,2.46,9,iron);
 part(0,6.39,-800.3,17.8,1.22,.82,dark);
 part(0,7.85,-803.1,16.8,.82,9.4,steel);
 for(let x=-8;x<=8;x+=2){
  part(x,6.5,-799.86,1.27,.2,.21,amber);
  part(x,8.16,-799.85,1.65,1.09,1.47,slate);
 }
 part(0,34,-808,26,4,4,slate);
 part(0,33.4,-805.8,9,2.4,1.76,steel);
 part(0,33.4,-804.8,8,1.15,.91,dark);
 part(0,33.4,-804.28,6.6,.29,.28,amber);
 for(let z=-812;z>=-899;z-=13){
  part(0,5.46,z,18,.85,1.23,steel);
  part(0,4.87,z,5.1,.2,1.24,brass);
  for(const s of [-1,1]){
   part(s*8.26,-1.72,z,1.41,9.1,2.81,iron);
   part(s*7.55,-2.94,z,.15,4.42,1.24,amber);
   beam(s*8,2,s*4.6,5.3,z,.96,1.49,steel);
   beam(s*7.72,1.4,s*4.32,4.7,z,.11,1.61,ice);
  }
 }
}

function aisles(b){
 const {part,beam,lamp}=b;
 for(const s of [-1,1]){
  // Continuous armour and travelling catwalk under the honeycomb screens.
  part(s*13,-4.41,-733,3.5,3.2,136,iron);
  part(s*11.9,7.21,-733,5.21,1.3,136,steel);
  part(s*9.42,7.21,-733,.55,.68,136,slate);
  part(s*9.56,8.84,-733,.1,.12,136,brass);
  part(s*9.56,8.34,-733,.09,.09,136,steel);
  part(s*13.7,17.8,-733,.8,18.9,136,dark);
  part(s*9.11,-5.85,-733,1.85,.35,136,iron);
  for(let j=0;j<17;j++){
   const z=-669-8*j;
   part(s*9.42,8.24,z,.12,1.2,.14,steel);
   part(s*9.1,7.22,z,.14,.17,3.31,amber);
   part(s*9.1,7.22,z-2.22,.14,.17,.68,brass);
   part(s*11.9,6.43,z,3.61,.28,1.1,amber);
   lamp(s*10.62,6.02,z,3.55,amber);
   part(s*11.8,-.13,z,1.26,6.44,1.62,steel);
   beam(s*11.78,2,s*9.78,6.48,z,.73,1.06,iron);
   beam(s*11.53,2,s*9.53,6.48,z+.54,.13,.14,amber);
   part(s*8.9,-5.4,z,1,.76,1,dark);
   part(s*8.9,-4.62,z,.53,1.26,.53,white);
   part(s*8.9,-3.91,z,.88,.21,.88,slate);
   lamp(s*8.9,-4.62,z+.43,4,amber);
   part(s*5.62,-5.968,z,.12,.068,2.91,amber);
   part(s*5.62,-5.968,z-2.13,.12,.068,.61,amber);
  }
  // Hexagonal light guides stand proud of the dark acoustic panels.
  const r=3.08;
  for(let k=0;k<24;k++)for(let j=0;j<3;j++){
   const z=-669-k*r*Math.sqrt(3)-(j%2)*r*.866,y=11.3+j*r*1.5;
   for(let i=0;i<3;i++){
    const a=i*PI/3;
    part(s*13.22,y+r*.866*Math.sin(a),z+r*.866*Math.cos(a),.18,r+.05,.122,blue,0,0,-a);
   }
  }
 }
 // Aisles flank a clear central runway. Cross-braces stop short of the lift.
 for(const z of [-666,-686,-709,-732]){
  const m=z===-789?1.16:1;
  part(0,29*m,z,11,4.1,2.4,iron);
  for(const s of [-1,1]){
   beam(s*14,10*m,s*1,28*m,z,1.76,2.61,iron);
   beam(s*14,10*m,s*1,28*m,z+1.49,1.4,.46,steel);
   beam(s*13.8,9.7*m,s*.8,27.7*m,z+1.79,.98,.17,dark);
   for(let i=0;i<4;i++){
    const x=9.8-i*.87, y=9.7+(13.8-x)*18/13;
    beam(s*x,y*m,s*(x-.68),(y+.94)*m,z+1.95,.43,.29,amber);
   }
   lamp(s*8.4,17.4*m,z+2.2,5.7,amber);
  }
 }
}

export function createTraining(root){
 const hull=panels(),halo=bloom();
 const box=new T.BoxGeometry(),quad=new T.PlaneGeometry();
 const make=()=>batch(root,hull,halo,box,quad);
 const outer=batch(root,panels(),halo,box,quad),inside=make();
 station(outer);arena(inside);aisles(inside);
 const tower=outer.build(),room=inside.build();
 tower.scale.set(1.54,1.18,1);
 tower.position.set(0,-6,-40);
 // The beacon stands above the trench haze. Preserve its cyan outline.
 tower.children[0].material.fog=false;
 room.add(deck());
 const doors=[-1,1].map(s=>{
  const b=make();
  b.part(s*7.26,37.8,-762,14.52,6.8,44.02,iron);
  b.part(s*7.26,34.1,-762,13.3,.78,41.2,steel);
  b.part(s*7.26,33.6,-762,11.7,.48,37.7,slate);
  b.part(s*1.8,33.22,-762,.33,.31,34.3,amber);
  for(let z=-777;z<=-747;z+=6){
   b.part(s*7.26,33.01,z,10.52,1.01,1.27,iron);
   b.part(s*7.26,32.48,z,8.33,.21,.46,ice);
  }
  return b.build();
 });
 return (travel,time,reduced,lift=0)=>{
  halo.uniforms.seconds.value=reduced?0:time;
  // Cull the unseen interior on orbital approach and the surface works
  // while inside. Keep both static sets allocated for a seamless extraction.
  room.visible=travel>305;
  tower.visible=travel<702||lift>0;
  const f=T.MathUtils.smoothstep(lift,0,.15);
  doors[0].position.x=-16*f;doors[1].position.x=16*f;
 };
}

import * as T from './vendor/three.module.min.js';

// A 680 m fly-through. Everything traverses the same Z plane as the dodge chart.
// No fixed horizon or height-dependent floor, and the exit is open before arrival.
const PACE=34, EXIT=15.20, span=25.5, pi=Math.PI, tau=2*pi;
const sCurve=(a,b,x)=>{const f=T.MathUtils.clamp((x-a)/(b-a),0,1);return f*f*(3-2*f)};
const hash=i=>{let q=Math.sin(i*171.49+24.371)*41938.54;return q-Math.floor(q)};
const IRON=0x273349,SLATE=0x414f64,EDGE=0x788898,SEAM=0x0c1321,ICE=0x92efff,WHITE=0xeaffff,GOLD=0xffad49,RED=0xff5937;

// Stable, low-cost atlas shared by the gas bands and the milky way. Mipmaps
// avoid scintillation under steering; no per-frame canvas/particle allocations.
function orbitSky(parent){
 const raw=new Uint8Array(256*256);
 for(let i=0;i<raw.length;i++)raw[i]=Math.floor(hash(i+131)*256);
 const texture=new T.DataTexture(raw,256,256,T.RedFormat);
 texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.magFilter=T.LinearFilter;
 texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;texture.needsUpdate=true;
 const sky=new T.Mesh(new T.SphereGeometry(210,32,18),new T.ShaderMaterial({
  side:T.BackSide,depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{grain:{value:texture},phase:{value:0},breakout:{value:0}},
  vertexShader:`
   varying vec3 ray;
   void main(){
    ray=position;
    vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
    gl_Position=p.xyww;
   }`,
  fragmentShader:`
   varying vec3 ray;
   uniform sampler2D grain;
   uniform float phase,breakout;
   float noise(vec2 p){return texture2D(grain,p/256.).r;}
   float fb(vec2 p){
    return .54*noise(p)+.27*noise(2.18*p+22.5)+.13*noise(p*5.45)+.06*noise(p*11.07);
   }
   float stars(vec2 p){
    vec2 i=floor(p),f=fract(p)-.5;
    vec2 j=vec2(noise(i+.5),noise(i+64.5));
    float d=length(f-.76*(j-.5));
    float size=max(.02,.82*fwidth(p.x));
    return smoothstep(.86,1.,noise(i+129.5))*(1.-smoothstep(.01,size+.02,d));
   }
   void main(){
    vec2 uv=ray.xy/max(.01,-ray.z);
    vec2 p=uv-vec2(.36,-.83+phase*.0012);
    float R=.836;
    float limb=length(p)-R;
    float day=smoothstep(-.04,.12,.35-uv.x);
    vec2 q=vec2(uv.x*3.+phase*.004,uv.y*7.-uv.x*2.);
    float cloud=fb(q);
    vec3 space=vec3(.008,.015,.040)+vec3(.065,.12,.215)*cloud*cloud;
    space+=vec3(.084,.056,.107)*exp(-abs(uv.y-.07-.20*uv.x)*6.)*fb(q*4.);
    space+=vec3(.82,.94,1.)*(.78*stars(uv*60.)+.31*stars(uv*124.));
    // Companion moon, with a cold crescent facing the primary.
    vec2 m=(uv-vec2(-.169,.064))/.036;
    float ml=length(m);
    vec3 moon=vec3(.021,.031,.065)+vec3(.34,.50,.74)*pow(max(0.,dot(m,vec2(.35,-.93))),6.);
    space=mix(space,moon,1.-smoothstep(.971,1.01,ml));
    // Cloud banks compress toward the horizon. Night-side cities give a
    // stationary reference after the final girders have passed.
    float nz=sqrt(max(0.,-limb));
    vec2 map=vec2(p.x+.2*nz,nz+uv.x*.185);
    float bands=fb(map*vec2(16.,61.)+vec2(0.,7.*cloud));
    float lights=smoothstep(.68,.84,bands)*smoothstep(.55,.95,noise(map*620.));
    vec3 surface=mix(vec3(.012,.031,.081),vec3(.095,.185,.285),bands);
    surface+=.17*day*vec3(.47,.72,.89)*bands+vec3(.93,.52,.14)*lights;
    surface+=vec3(.18,.40,.55)*exp(-nz*9.);
    vec3 c=mix(surface,space,smoothstep(-.001,.001,limb));
    c+=vec3(.13,.36,.64)*exp(-abs(limb)*20.);
    c+=vec3(.51,.78,.94)*exp(-abs(limb)*175.);
    vec2 sun=uv-vec2(-.091,-.126+phase*.0012);
    c+=vec3(1.,.57,.22)*(exp(-length(sun)*12.)*.78+exp(-length(sun)*91.)*1.6);
    c+=vec3(.87,.48,.19)*exp(-abs(sun.y+sun.x*.018)*550.)*exp(-abs(sun.x)*5.);
    gl_FragColor=vec4(c*(.55+.57*breakout),1.);
   }`
 }));
 sky.renderOrder=-999;sky.frustumCulled=false;parent.add(sky);
 return (t,b)=>{sky.material.uniforms.phase.value=t;sky.material.uniforms.breakout.value=b};
}

export function createStation(parent,hazardsOnly=false){
 // One instanced pass for cold metal, one for inlaid light strips per bay.
 // Build only once; each draw reuses the same geometry and material.
 const boxG=new T.BoxGeometry(1,1,1),metal=new T.MeshStandardMaterial({metalness:.31,roughness:.63});
 const light=new T.MeshBasicMaterial({toneMapped:false});
 const basis=new T.Object3D(),col=new T.Color();
 function batch(){
  const parts=[[],[]];
  function box(x,y,z,w,h,d,c,rz=0,ry=0,rx=0,on=false){
   basis.position.set(x,y,z);basis.scale.set(w,h,d);basis.rotation.set(rx,ry,rz,'ZYX');basis.updateMatrix();
   parts[on?1:0].push([basis.matrix.clone(),c]);
  }
  const lit=(x,y,z,w,h,d,c,rz=0,ry=0,rx=0)=>box(x,y,z,w,h,d,c,rz,ry,rx,true);
  function build(where){
   const g=new T.Group();where.add(g);
   parts.forEach((instances,j)=>{
    if(!instances.length)return;
    const m=new T.InstancedMesh(boxG,j?light:metal,instances.length);
    for(let i=0;i<instances.length;i++){m.setMatrixAt(i,instances[i][0]);m.setColorAt(i,col.setHex(instances[i][1]));}
    m.computeBoundingSphere();g.add(m)
   });
   return g;
  }
  return {box,lit,build};
 }

 if(hazardsOnly)return {wreck};
 const sky=orbitSky(parent),models=[];
 const anchor=(m,z0,travel=PACE,reach=24)=>{models.push({m,z0,travel,reach});return m};
 function bay(j){
  const {box,lit,build}=batch();
  const tunnel=j>=14, crack=j>=6&&j<=9, missing=crack?(j<8?-1:1):0;
  const roof=tunnel||j===2||j===5||j===11, warm=j<7;
  const nav=warm?0xffbd7b:ICE;
  // Heavy pressure hull with chamfered shoulders and maintenance alcoves.
  for(const sign of [-1,1]){
   const X=sign*11.9;
   if(sign!==missing){
    box(X,1,0,2,21,span-.04,IRON);
    box(sign*10.65,1,0,.6,7.4,span*.74,SEAM);
    for(let k=0;k<3;k++){
     const z=(k-1)*7.48;
     box(sign*10.37,1,z,.49,6.8,7.26,hash(j*7+k)>.42?SLATE:IRON);
     for(let i=0;i<4;i++)box(sign*10.03,-.01+i*.5,z+1.3,.23,.23,2.46,SEAM);
     box(sign*10.06,2.97,z,.26,.12,6.75,EDGE);
     box(sign*10,-1.64,z,.25,.44,6.72,SEAM);
     lit(sign*9.84,-1.64,z,.078,.122,k===1?3.9:6.2,nav);
     for(const yy of [-5.6,6.4]){
      box(sign*10.51,yy,z,.55,2.55,7.25,SLATE);
      box(sign*10.17,yy,z,.28,.5,7,SEAM);
      if(k!==1)lit(sign*9.99,yy,z,.07,.16,4.3,k===2?WHITE:nav);
     }
    }
   }else{
    // Broken ends of the wall: a silhouette through the opening, not a plane.
    for(let k=0;k<5;k++){
     const z=(k-2)*5;
     const y=k%2?9.4:-7.8;
     box(X,y,z,2.9,1.82,5.1,SLATE,sign*hash(j+k)*.32);
     box(sign*13.3,y+1,z,7.7,.62,.75,EDGE,sign*.45);
     lit(sign*10.9,y,z,.21,.33,1.48,RED);
    }
   }
   // Load-bearing frame with ribbed forward-facing flange.
   box(sign*10.13,.67,11,2.66,19.55,1.4,SEAM);
   box(sign*9.93,.67,11.75,2.34,18.85,.43,SLATE);
   box(sign*9.91,.67,12.01,1.43,17.5,.22,IRON);
   for(const side of [-1,1]){
    const y=.65+side*7.52;
    box(sign*8.56,y,11.04,5.85,1.14,1.55,SLATE,-sign*side*pi*.25);
    lit(sign*8.07,y-side*.35,11.83,3.2,.116,.10,nav,-sign*side*pi*.25);
    box(sign*10.02,y-side*2,11.9,.84,2.07,.4,SEAM);
    lit(sign*10.02,y-side*2,12.14,.27,1.47,.1,side===1?ICE:nav);
   }
   for(let i=0;i<3;i++)lit(sign*9.28,.12+i*.68,12.16,.63,.21,.1,nav,sign*.32);
   // Rail bed and deck seams give a peripheral speed cue on a narrow screen.
   box(sign*5.9,-7.53,0,5.92,.64,span,IRON);
   box(sign*5.1,-7.24,0,1.12,.34,span,SEAM);
   box(sign*4.66,-7.06,0,.12,.12,span,EDGE);
   lit(sign*5.2,-7.04,0,.14,.07,span-.91,nav);
   for(let i=0;i<4;i++)lit(sign*3.48,-7.1,(i-1.5)*6.37,.34,.08,1.63,ICE);
   if(roof){
    box(sign*5.66,10.1,0,11.36,.71,span,SLATE);
    box(sign*5.93,9.56,0,4.65,.46,span-.54,IRON);
    lit(sign*4.48,9.28,0,.37,.12,span*.75,ICE);
   }else if(!crack){
    box(sign*5.69,10.07,11.13,11.45,1.12,1.9,SLATE);
    box(sign*6.5,10.7,10.58,.53,1.5,span,EDGE);
   }
  }
  box(0,-7.88,0,6.04,.84,span,IRON);
  for(let i=0;i<6;i++){
   const z=(i-2.5)*span/6;
   box(0,-7.4,z,5.78,.17,4.06,i%2?SLATE:IRON);
   for(const side of [-1,1])box(side*1.84,-7.26,z,.18,.16,3.3,SEAM);
   if(i%3===0)for(const side of [-1,1])lit(side*.55,-7.18,z,.16,.09,1.35,nav,0,side*.97);
  }
  if(tunnel){
   box(0,9.52,10.92,18,.8,1.27,SEAM);
   lit(0,9.06,11.12,10,.125,.92,WHITE);
  }
  return anchor(build(parent),j*span+span*.34);
 }
 // Three canted bays frame the initial approach, then a breach, followed by
 // an enclosed accelerator. A white runway line carries through every bay.
 for(let j=0;j<20;j++)bay(j);

 // Blown-out panels on the far side of the hangar windows.
 for(let i=0;i<2;i++){
  const {box,lit,build}=batch(),sign=i?1:-1;
  for(let j=0;j<18;j++){
   const z=(j-9)*10.4,y=6+hash(i*37+j)*17;
   box(sign*27,y,z,8,2+hash(j+12)*6.7,8.85,SLATE,.18*sign);
   box(sign*24,y+1,z,12,.8,2.3,IRON,.3*sign);
   lit(sign*22.7,y,z,.62,.21,6.19,j%3?ICE:GOLD);
   if(j%3===0)box(sign*23,y+5,z,1.4,14,1,EDGE,sign*.19);
  }
  anchor(build(parent),190,30,108);
 }
 // A two-leaf airlock peels clear before the ship reaches the outer gantry.
 const leaves=[-1,1].map(sign=>{
  const {box,lit,build}=batch();
  box(sign*6,0,0,12,21,2,SEAM);
  for(let k=-2;k<=2;k++){
   box(sign*6.26,k*4.06,.83,11.21,3.91,.97,SLATE);
   box(sign*6.14,k*4.06,1.35,10.56,3.32,.31,IRON);
   box(sign*6.02,k*4.06,1.55,10.01,2.58,.22,SEAM);
   box(sign*5.89,k*4.06,1.7,9.15,2.15,.40,SLATE);
   for(let b=0;b<3;b++)box(sign*(2.04+b*.56),k*4.06,1.99,.27,1.51,.12,SEAM,-sign*.21);
  }
  box(sign*.37,0,1.58,.66,20.71,.47,EDGE);
  lit(sign*.25,0,1.85,.14,20,.09,WHITE);
  for(let n=0;n<3;n++)for(const side of [-1,1])lit(sign*(4.5+1.24*n),side*.9,2.07,.31,2.35,.1,ICE,sign*side*.68);
  const m=anchor(build(parent),PACE*EXIT);m.position.y=.65;return {m,sign};
 });

 // Two dislocated habitat wheels turn slowly against the planet on exit.
 // A series of tangential ribs renders in two calls even up close.
 for(let n=0;n<2;n++){
  const {box,lit,build}=batch(),R=n?26:17,N=56,step=tau/N;
  for(let j=0;j<N;j++){
   if((j>12&&j<18)||(j>30&&j<35)||(j>44&&j<47))continue;
   const angle=j*step,ct=Math.cos(angle),st=Math.sin(angle);
   const part=(rad,dx,dy,dz,z,c,isLight=false)=>(isLight?lit:box)(ct*rad,st*rad,z,dx,dy,dz,c,angle);
   part(R,4,R*step*1.03,3.6,0,IRON);
   part(R+1,1.6,R*step*.89,5.1,0,SLATE);
   part(R-1.28,1.2,R*step*.87,.7,1.77,j%3?EDGE:SLATE);
   part(R-1.82,.16,R*step*.86,.19,2.2,j%6?ICE:GOLD,true);
   if(j%4===1){
    part(R+2.9,4.1,1.02,1.32,1,SLATE);
    part(R+4.83,.51,.51,.52,1.3,GOLD,true)
   }
  }
  const m=anchor(build(parent),PACE*(n?18.57:16.98),PACE,34);
  m.position.y=1.27;m.rotation.set(n?.26:-.4,n?-.48:.34,n?-.4:.27);
  m.userData.spin=n?-.17:.15;
 }
 // amber flight hazards: stripped, tumbling service batteries. Their visual
 // bodies stay upright at the collision plane to match the existing rectangle.
 function wreck(size,k){
  const {box,lit,build}=batch();
  box(0,0,0,1.01,1.86,.78,SEAM);
  box(0,0,.40,.88,1.52,.15,0xa84d16);
  box(0,0,.49,.68,1.22,.06,IRON);
  for(const side of [-1,1]){
   box(.51*side,0,0,.17,1.98,1.02,SLATE);
   box(0,side*.88,0,1.23,.28,1.08,0xb55010);
   lit(side*.53,0,.55,.07,1.62,.07,GOLD);
   lit(0,side*.93,.56,1.23,.12,.06,GOLD);
   box(0,side*.65,.57,.75,.12,.09,EDGE);
   lit(0,side*.51,.56,.41,.055,.07,RED);
   for(let i=0;i<2;i++)lit(side*.134,.135-i*.28,.6,.37,.086,.08,GOLD,-side*.65);
  }
  const m=build(parent);m.scale.setScalar(size);m.userData.variant=k;return m;
 }

 function advance(t){
  const opened=sCurve(EXIT-2.88,EXIT-.66,t);
  for(const o of leaves)o.m.position.x=(.04+12.72*opened)*o.sign;
  const breakout=sCurve(EXIT-.98,EXIT+.53,t);
  sky(t,breakout);
  for(const {m,z0,travel,reach} of models){
   const z=2.7+t*travel-z0;
   m.visible=z>-173-reach&&z<16+reach;
   if(m.visible){m.position.z=z;if(m.userData.spin)m.rotation.z=m.userData.spin*t;}
  }
  return breakout;
 }
 return {advance,wreck}
}

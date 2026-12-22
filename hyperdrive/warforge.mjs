import * as T from './vendor/three.module.min.js';

// Warforge • the orbital refinery, the spillway and the forge floor.
// The station and the service rail both run along the flight axis. Distances
// are absolute in this group, including the structures beyond the arena.
const PI=Math.PI, tau=2*PI;
const voidMetal=0x101926, gun=0x233148, hull=0x43516b,steel=0x778cab,rim=0xc3d7e8,
      brass=0xae7140,amber=0xffb330, hot=0xffde83, blue=0x17efff, ice=0xb2faff;
const sides=[-1,1];
const noise=(i,j)=>{const x=43758.5453*Math.sin(i*7.138+j*98.34);return x-Math.floor(x)};
function texture(name){
 const tex=new T.TextureLoader().load(new URL(name,import.meta.url).href);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 return tex;
}

function foundryMaterial(plate,clock){
 return new T.ShaderMaterial({
  fog:true,toneMapped:false,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),plate,clock},
  vertexShader:`
   #include <fog_pars_vertex>
   varying vec2 meter,size;
   varying vec3 P,N,V,paint;
   void main(){
    mat3 axes=mat3(instanceMatrix);
    vec3 span=vec3(length(axes[0]),length(axes[1]),length(axes[2]));
    P=(instanceMatrix*vec4(position,1.)).xyz;
    N=normalize(axes*normal);
    paint=instanceColor;
    vec4 w=modelMatrix*vec4(P,1.);
    V=cameraPosition-w.xyz;
    size=abs(normal.y)>.5?span.xz:abs(normal.x)>.5?span.zy:span.xy;
    meter=(uv-.5)*size;
    vec4 mvPosition=viewMatrix*w;
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   uniform sampler2D plate;
   uniform float clock;
   varying vec2 meter,size;
   varying vec3 P,N,V,paint;
   void main(){
    vec2 d=.5*size-abs(meter);
    float edge=min(d.x,d.y);
    float aa=clamp(fwidth(edge),.001,.38);
    float bevel=1.-smoothstep(.023-aa,.023+aa,edge);
    vec3 c;
    if(max(paint.r,paint.b)>.995){
     float cell=max(abs(fract(meter.x*2.)-.5),abs(fract(meter.y*2.)-.5));
     float grid=smoothstep(.42,.49,cell)*(1.-smoothstep(.03,.13,aa));
     c=paint*(1.-grid*.29)+.21*bevel;
     c*=.975+.025*sin(clock*1.2+P.z*.038);
    }else{
     vec2 coord=meter*.138+size*.313;
     vec3 brushed=texture2D(plate,coord).rgb;
     vec3 R=reflect(-normalize(V),N);
     vec3 sun=normalize(vec3(-.64,.7,.51));
     float spec=pow(max(0.,dot(R,sun)),26.);
     float shine=pow(1.-max(0.,dot(normalize(V),N)),3.);
     float top=max(N.y,0.);
     float face=max(0.,dot(sun,N));
     vec3 key=vec3(.43,.5,.65)+face*vec3(.71,.74,.76)+vec3(.23)*top;
     vec3 cave=vec3(.012,.062,.111)*(1.-smoothstep(-19.,5.,P.y));
     vec3 bounce=vec3(.016,.205,.295)*exp(-.19*abs(abs(P.x)-10.)-.23*abs(P.y+3.));
     bounce+=vec3(.43,.184,.052)*exp(-.34*abs(P.y-.9)-.17*abs(abs(P.x)-11.));
     float f=clamp((-P.z-662.)*.01,0.,1.);
     float walk=max(abs(P.y-1.0),abs(P.x)*.866+abs(P.y-1.)*.5);
     float gate=abs(walk-32.);
     bounce+=vec3(.01,.16,.26)*exp(-.19*gate-.062*abs(P.z-46.));
     c=(paint*(key+bounce)+cave+bounce*.28+spec*.74+shine*vec3(.047,.093,.14))*(brushed*1.5-.16);
     c+=vec3(.12,.15,.19)*(.38+face+top)*bevel;
     c*=.71+.29*smoothstep(.06,.21,edge);
     c*=mix(1.,.68+.32*top,f);
    }
    gl_FragColor=vec4(c,1.);
    #include <fog_fragment>
   }`
 });
}

function haloMaterial(){
 return new T.ShaderMaterial({
  transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
  vertexShader:`
   varying vec2 st;
   varying vec3 tint;
   void main(){
    st=position.xy*2.;
    vec4 mv=modelViewMatrix*instanceMatrix[3];
    float k=instanceMatrix[0].x;
    tint=instanceColor*(1.-smoothstep(8.,42.,-mv.z/k));
    mv.xy+=position.xy*k;
    mv.z+=.025*k;
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   varying vec2 st;
   varying vec3 tint;
   void main(){
    float r=dot(st,st);
    float q=.28*exp(-6.*r)+.44*exp(-57.*r)+.32*exp(-abs(st.y)*108.-abs(st.x)*3.);
    gl_FragColor=vec4(tint,q*(1.-smoothstep(.6,1.,r)));
   }`
 });
}

// The same two instanced draws carry the plating and the light spill for
// each bank. Saturated LED ceramic is part of the opaque depth-writing mesh.
function bank(group,materials){
 const temp=new T.Object3D(),color=new T.Color();
 const rows=[[],[]];
 function part(x,y,z,w,h,d,c,roll=0,yaw=0,tilt=0){
  temp.position.set(x,y,z);
  temp.scale.set(w,h,d);
  temp.rotation.set(tilt,yaw,roll,'ZYX');
  temp.updateMatrix();
  rows[d===0?1:0].push([temp.matrix.clone(),c]);
 }
 const glow=(x,y,z,s,c)=>part(x,y,z,s,s,0,c);
 function build(){
  rows.forEach((row,i)=>{
   if(!row.length)return;
   const mesh=new T.InstancedMesh(materials[i].geometry,materials[i].material,row.length);
   row.forEach(([m,c],k)=>{
    mesh.setMatrixAt(k,m);mesh.setColorAt(k,color.setHex(c,T.LinearSRGBColorSpace));
   });
   mesh.computeBoundingSphere();group.add(mesh);
  });
 }
 return {part,glow,build};
}

function drum({part},x,y,z,r,h,count,c){
 const a=PI/count;
 for(let i=0;i<count;i++){
  const q=i*2*a;
  part(x+Math.sin(q)*r,y,z+Math.cos(q)*r,2.03*r*Math.tan(a),h,Math.max(.13,r*.134),c,0,q);
 }
}

function derrick({part,glow},x,y,z,w,h,seed){
 const dir=Math.sign(h),n=Math.abs(h);
 const slice=(a,l,k,c,dx=0,dz=0)=>part(x+dx*w,y+h*a,z+w*dz,w*k,l*n,w*k,c);
 slice(.27,.61,1,gun);
 slice(.59,.74,.63,hull,.087);
 slice(.84,.37,.31,steel,.17);
 slice(.98,.33,.036,rim,.16);
 for(const s of sides){
  slice(.43,.79,.17,voidMetal,s*.35,.31);
  slice(.52,.5,.052,s>0?steel:brass,s*.32,.409);
  slice(.28,.57,.16,hull,s*.54,.05);
  for(let i=0;i<3;i++){
   const yy=.21+i*.18;
   part(x+w*.092*s,y+h*yy,z+w*(i===2?.356:.515),w*.092,n*.081,.12,noise(seed+i,s)>.6?blue:amber);
  }
 }
 for(let j=0;j<2;j++)slice(.14+.4*j,.054,j?.85:1.08,steel);
 part(x+w*.16,y+h*1.15,z,.069*w,.19*w,.069*w,amber);
 glow(x+w*.16,y+h*1.15+dir*.21,z,1.5*w,amber);
}

function hex({part,glow},x,y,z,r,station=false){
 // Build each side around its inward normal. The massive overlapping
 // ribs below the individual plates close the mitres even at grazing angles.
 for(let i=0;i<6;i++){
  const q=i*PI/3,cs=Math.cos(q),sn=Math.sin(q);
  const at=(u,v,d,w,h,l,c)=>part(x+r*(u*cs-v*sn),y+r*(u*sn+v*cs),z+d*r,w*r,h*r,l*r,c,q);
  const light=(u,v,d,s,c)=>glow(x+r*(u*cs-v*sn),y+r*(u*sn+v*cs),z+d*r,s*r,c);
  at(0,1.26,0,1.73,.56,.61,gun);
  at(0,1.105,.05,1.37,.245,.71,hull);
  at(0,1.028,.08,1.21,.113,.73,voidMetal);
  at(0,1.46,.01,1.74,.144,.68,steel);
  at(0,1.21,.4,1.39,.073,.032,steel);
  at(0,1.03,.447,.94,.067,.025,blue);
  at(0,.984,0,1.093,.025,.075,blue);
  at(0,1.03,.462,.85,.013,.01,ice);
  at(0,1.097,.435,1.16,.025,.04,steel);
  at(0,1.343,.353,1.45,.16,.11,voidMetal);
  at(0,1.344,.417,1.2,.047,.027,i%3?amber:hot);
  light(0,1.036,.487,.73,blue);
  for(const s of sides){
   at(s*.594,1.304,.407,.24,.26,.162,hull);
   at(s*.63,1.309,.49,.047,.253,.059,steel);
   at(s*.557,1.362,.506,.056,.075,.027,hot);
   at(s*.495,1.081,.46,.07,.218,.049,hull);
   at(s*.643,1.507,.352,.37,.062,.036,brass);
   at(s*.383,1.32,.426,.072,.125,.041,hull);
   light(s*.557,1.362,.543,.56,amber);
   if(!station)continue;
   for(let k=1;k<=5;k++){
    at(s*.074*k,1.039,.468,.006,.089,.013,gun);
    at(s*.075*k,1.35,.435,.008,.083,.018,voidMetal);
   }
   at(s*.248,1.154,.42,.43,.019,.012,blue);
   at(s*.739,1.438,.404,.18,.241,.16,hull);
   at(s*.758,1.438,.491,.094,.141,.046,steel);
   at(s*.759,1.438,.526,.071,.074,.044,amber);
   at(s*.151,1.518,.367,.27,.036,.061,steel);
   for(let k=0;k<4;k++)at(s*(.14+.09*k),1.265,.418,.048,.023,.033,steel);
   if(s===1)for(const zz of [-.224,.303])at(0,.958,zz,1.091,.036,.062,steel);
  }
 }
}

function station(b){
 const {part,glow}=b;
 hex(b,0,1,46,33,true);
 // The cross docks are unequal, with a refinery offset to starboard.
 for(const s of sides){
  const length=s>0?163:115,x=s*(52+length*.5);
  part(x,1,42,length,17,23,hull);
  part(x,1,54,length,8,1,voidMetal);
  for(const j of sides){
   part(x,1+j*8.7,42,length,1.28,25,steel);
   part(x,1+j*6.54,54,length,.38,1,brass);
   part(x,1+j*2.54,54.8,length,.63,.44,blue);
  }
  for(let i=0;i<9;i++){
   const px=s*(57+length*(i+.16)/9),height=10+noise(s,i)*21;
   part(px,1,42,3,21,29,gun);
   part(px,1,57.3,1.88,16,1.7,steel);
   part(px,1,58.3,1.41,3,.72,i%3?amber:blue);
   part(px+5*s,10+height*.154,42,6.5,height*.34,18,hull);
   if(i===1||i===5)derrick(b,px,9,40,7,height,i);
   if(i%2===0)glow(px,1,59,11,i%3?amber:blue);
  }
  // Canted stanchions join the rotating service collar to the cross docks.
  for(const dz of [-1,1]){
   part(s*79,-35,46+dz*31,5,66,5,gun,-s*.275,0,-dz*.22);
   part(s*79,-35,46+dz*31+3,1.7,63,1.4,steel,-s*.275,0,-dz*.22);
  }
  for(const [dx,w,h,d,c] of [[0,21,23,32,hull],[14,13,18,26,steel],[23,9,11,17,gun],[29,7,4,6,brass]]){
   const end=52+length;
   part(s*(end+dx-7),1,42,w,h,d,c);
   part(s*(end+dx-7),1,42+d*.5+.33,w*.91,h*.19,1.2,voidMetal);
   part(s*(end+dx-7),1,42+d*.5+.99,w*.81,h*.094,.37,blue);
  }
  for(let k=0;k<4;k++){
   const x=s*(55+6.32*k);
   part(x,-15,43,5.4,12,14,hull);
   part(x,-22,43,4.7,3,11,steel);
   part(x,-24,43,4.4,.84,10,amber);
   part(x,-13,50.4,3,7,1,gun);
   part(x,-14,51,.62,4,.52,blue);
  }
  const y=1+s*56;
  for(const [r,dy,h,c] of [[23,-1,4,gun],[18,5,9,brass],[19,6,5,amber],[20,10,2,gun],[21,13,4,hull],[21,14,1,blue],[16,16,3,steel]])
   drum(b,0,y+s*dy,46,r,h,16,c);
  for(let j=-2;j<=2;j++){
   part(j*7,y+s*6,64,2.1,13,4,gun);
   part(j*7,y+s*6,66,1,12,1,steel);
  }
  glow(0,y+s*7,68,32,amber);
 }
 for(let i=0;i<6;i++)derrick(b,59+i*8,7,31+10*Math.cos(i),8,47+noise(2,i)*50,i);
 for(let i=-2;i<=2;i++)derrick(b,i*12,-62,37,13,-(37+noise(5,i)*41),i);
 for(const [r,y,h,c] of [[93,-65,5,gun],[95,-64,1.1,amber],[93,-61,2,hull],[90,-68,1,blue],[69,-42,1.7,gun],[68,-41,.87,blue]])
  drum(b,0,y,46,r,h,32,c);
 for(let j=0;j<16;j++){
  const t=j*tau/16;
  part(94*Math.cos(t),-64,46+94*Math.sin(t),12,8,6,steel,0,PI/2-t);
  part(94*Math.cos(t),-59,46+94*Math.sin(t),9,.76,5,amber,0,PI/2-t);
 }
}

function cliffBand(group,material,number,span){
 const pos=[],uv=[],idx=[],col=[];
 for(const s of sides){
  const base=pos.length/3;
  for(let j=0;j<=20;j++){
   const row=number*20+j,z=16-row*span/20;
   const depth=.5+.5*Math.sin(row*.29+s*6.72);
   const cap=9+depth*18+29*noise(row,s)*noise(row+13,s);
   const ledge=14+4*noise(row*7,s)+2.1*Math.sin(row*.42+s);
   for(let k=0;k<11;k++){
    const f=noise(row+99*s,k),v=noise(k*9+s,row);
    const x=ledge+(k<5?1:4)+Math.sin(k*6+row)*2.2+f*2.7+Math.max(0,k-5)**1.69*2.2;
    const y=k<6?-48+k*10+v*4:cap*(k-5)*.22+f*3;
    const shade=(.42+.28*depth+.32*v)*(.57+.41*Math.min(1,k/6));
    pos.push(s*x,y,z+v*2.7);uv.push((z+v)*.042,(y+x)*.05);col.push(shade*.27,shade*.414,shade*.64);
    if(j<20&&k<10){
     const a=base+j*11+k;
     if(s<0)idx.push(a,a+11,a+1,a+11,a+12,a+1);
     else idx.push(a,a+1,a+11,a+11,a+1,a+12);
    }
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setIndex(idx);
 for(const [key,a,n] of [['position',pos,3],['uv',uv,2],['color',col,3]])geo.setAttribute(key,new T.Float32BufferAttribute(a,n));
 geo.computeVertexNormals();group.add(new T.Mesh(geo,material));
}

function spillway(b,i,z,l){
 const {part,glow}=b;
 if(i%2===0&&i<9)hex(b,0,.4,z-10,11.85);
 for(const s of sides){
  const X=m=>m*s;
  const tint=i%2===0?blue:amber;
  // A glancing view along the articulated edge reveals the service channels.
  part(X(15),-.43,z,11,1.33,l,hull);
  part(X(10.28),.34,z,1.45,.25,l,steel);
  part(X(9.45),-.44,z,.37,.8,l,voidMetal);
  part(X(9.37),-.26,z,.35,.17,l,amber);
  part(X(9.4),-1,z,.43,.19,l,steel);
  part(X(13),-3.11,z,4.8,2,l,gun);
  part(X(10.6),-3.54,z,.37,.18,l,blue);
  for(let j=-2;j<=2;j++){
   const q=z+j*l*.2;
   part(X(10.55),-1.16,q,1.83,2.86,1.19,gun);
   part(X(9.57),-.43,q,.31,1.24,.83,rim);
   part(X(9.61),.51,q,.64,.47,.65,brass);
   part(X(9.62),.84,q,.41,.31,.46,blue);
   part(X(12.75),-6.37,q,1.72,8.27,1.44,gun, s*.32);
   part(X(14.81),-12.72,q,3.4,16.2,3.53,hull);
   part(X(13.11),-9.54,q,.35,9.37,.46,amber);
   if(j%2===0)glow(X(9),-.18,q,3.05,amber);
   if(j!==0){
    const x=11+3*noise(i+j,s);
    part(X(x),1.47,q,3,2.19,6,gun);
    part(X(x),2.5,q,3.36,.29,6.26,steel);
    part(X(x),1.79,q,3.12,.35,5.31,tint);
    part(X(x),1.79,q,3.21,.54,.53,hull);
    for(const y of [.5,2.84])part(X(x),y,q,3.54,.18,6.25,steel);
   }
  }
  // Inlaid chevrons, angled towards the clear flight channel.
  const az=z+22;
  part(X(11.27),2.41,az,5.67,4.57,.66,hull);
  part(X(11.27),2.41,az+.39,5.24,4,.16,voidMetal);
  for(const dx of [-1,1])for(const dy of sides)
   part(X(11.27+dx*.88),2.41+dy*.78,az+.531,.72,1.99,.13,s>0?amber:blue,-s*dy*.58);
  glow(X(10.74),2.41,az+.685,5,s>0?amber:blue);
  const h=(i<2?26:32)+(i<2?14:33)*noise(i,s);
  derrick(b,X(22),-6,z+10*s,7,h,i);
  part(X(17),10,z+10*s,6.7,15,12,gun);
  part(X(16.9),14,z+10*s,7.25,1.3,12.3,steel);
  part(X(17),15.42,z+10*s,7.1,.38,11.3,amber);
 }
}

// Cobalt vapour at the foot of the open chasm. Falling coolant and
// horizontal mist sample the same irregular rock field at different scales.
function fumes(stone,clock,fall){
 return new T.ShaderMaterial({
  side:T.DoubleSide,toneMapped:false,fog:true,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),stone:{value:stone},clock},
  vertexShader:`
   #include <fog_pars_vertex>
   varying vec2 loc;
   void main(){
    loc=uv;
    vec4 v=vec4(position,1.);
    #ifdef USE_INSTANCING
     v=instanceMatrix*v;
    #endif
    vec4 mvPosition=modelViewMatrix*v;
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   varying vec2 loc;uniform float clock;uniform sampler2D stone;
   void main(){
    vec2 uv=loc*vec2(2.,${fall?'1.':'18.'});
    float n=texture2D(stone,uv+clock*vec2(.014,.026)).r;
    float e=texture2D(stone,uv*vec2(${fall?'4.,.15':'2.,2.'})+clock*vec2(0.,${fall?'1.8':'.015'})).r;
    float cloud=clamp(n*e*1.1+.18,0.,1.);
    float u=abs(loc.x-.5);
    vec3 c=${fall?`mix(vec3(.022,.17,.31),vec3(.46,.95,1.),clamp(1.38*e*e,0.,1.))*mix(.53,1.,loc.y);`:
     `mix(vec3(.016,.092,.21),vec3(.22,.56,.79),cloud*.87)+vec3(.019,.24,.28)*exp(-28.*abs(u-.14));`}
    gl_FragColor=vec4(c,1.);
    #include <fog_fragment>
   }`
 });
}

function floor(mat,root){
 // Worn deck with channels catching the light of the two furnaces.
 const material=new T.ShaderMaterial({
  toneMapped:false,fog:true,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),stamp:mat},
  vertexShader:`
   #include <fog_pars_vertex>
   varying vec2 local;
   void main(){
    local=position.xy;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   varying vec2 local;uniform sampler2D stamp;
   void main(){
    vec2 p=local;
    vec3 brushed=texture2D(stamp,p*.082).rgb;
    float x=abs(p.x),g=brushed.g-.64;
    float streak=.56+.43*brushed.r+.12*g;
    float inset=abs(x-7.2);
    float cut=min(abs(fract(p.y*.25)-.5)*4.,abs(fract(p.x*.27)-.5)*3.7);
    float d=length(vec2(p.x,p.y-30.));
    float arc=min(abs(d-13.),abs(d-13.66));
    float line=max(.017,fwidth(cut)*.39);
    vec3 c=vec3(.113,.17,.231)*streak;
    c+=vec3(.013,.35,.49)*streak*streak*(.65*exp(-.24*abs(x+g*4.-6.))+exp(-.25*abs(x-g*2.-17.)));
    c+=vec3(.76,.285,.07)*exp(-.51*abs(x+g*5.-10.3))*streak;
    c+=vec3(.024,.44,.72)*exp(-20.*abs(arc));
    c+=vec3(.6,.73,.82)*exp(-52.*abs(cut-.13))*.27;
    c*=.3+.7*smoothstep(.015,.015+line,cut);
    c*=.44+.56*smoothstep(.2,.26,inset);
    c+=vec3(.98,.62,.14)*exp(-56.*abs(inset-.17));
    gl_FragColor=vec4(c,1.);
    #include <fog_fragment>
   }`
 });
 // Carry the deck down into the coolant, avoiding a view of open space
 // below the platform as the camera flies over the last spillway.
 const ramp=new T.PlaneGeometry(110,270,1,54).translate(0,-40,0);
 const xyz=ramp.attributes.position;
 for(let i=0;i<xyz.count;i++){
  const lip=Math.max(0,-95-xyz.getY(i));
  xyz.setZ(i,-lip*lip*.0054);
 }
 const deck=new T.Mesh(ramp,material);
 deck.rotation.x=-PI*.5;deck.position.set(0,-6,-786);root.add(deck);
}
function arena(b){
 const {part,glow}=b;
 for(const s of sides){
  for(let i=0;i<5;i++){
   const z=-742-i*24;
   part(18*s,2,z,6,17,14,gun);
   part(16*s,-1,z,4,12,8,hull);
   part(14*s,-1,z,1,11,2.8,steel);
   part(13.3*s,-.7,z,.36,9,.86,amber);
   for(const y of [1.3,3.5,8.6]){
    part(17*s,y,z,8.1,.87,14.4,voidMetal);
    part(17*s,y+.54,z,8.2,.27,14.45,blue);
   }
   part(18*s,13,z,8.3,5,13,steel);
   part(18*s,12,z,8.81,.81,14.3,gun);
   part(18*s,14,z,8.81,.5,14.3,amber);
   glow(13*s,3,z,7,blue);
   glow(13*s,14,z,7,amber);
   derrick(b,20*s,12,z,8,28+31*noise(i,s),i);
   part(27*s,9,z,8,37,25,gun);
   part(9.9*s,-5,z,3,2,11,steel);
   part(9.9*s,-4.34,z,3.25,.37,10,amber);
   for(let j=-1;j<=1;j++)part(9.9*s,-4.87,z+j*4,3.31,2.24,.57,gun);
  }
  part(11.92*s,7,-794,3.77,1.2,145,hull);
  part(9.98*s,7,-794,.2,.32,145,blue);
 }
 // Three deeply recessed smelters anchor the far wall. The crown stays
 // below the boss and the upper half remains open to the planet and sky.
 for(let i=-1;i<=1;i++){
  const x=i*20;
  part(x,1,-859,21,16,10,gun);
  hex(b,x,2,-851,5.58);
  for(let j=-2;j<=2;j++)part(x+j*1.6,2,-853.7,.23,8,.33,hull);
  glow(x,2,-849,19,blue);
 }
 for(const s of sides)derrick(b,s*11,3,-858,4,30,s);
}

export function createRoute(root){
 const plate={value:texture('./quarry-steel.webp')},clock={value:0};
 const rock=texture('./quarry-regolith.webp');
 const materials=[{geometry:new T.BoxGeometry(),material:foundryMaterial(plate,clock)},
  {geometry:new T.PlaneGeometry(),material:haloMaterial()}];
 const stone=new T.MeshLambertMaterial({map:rock,vertexColors:true,flatShading:true});
 const group=()=>{const g=new T.Group();root.add(g);return g};
 const dock=group(),outer=bank(dock,materials);
 station(outer);outer.build();
 const mist=new T.Mesh(new T.PlaneGeometry(94,754),fumes(rock,clock,false));
 mist.rotation.x=-PI/2;mist.position.set(0,-29,-356);root.add(mist);
 const cascade=new T.InstancedMesh(new T.PlaneGeometry(6,29),fumes(rock,clock,true),20);
 const ob=new T.Object3D();
 const banks=[],span=72;
 for(let i=0;i<10;i++){
  const z=16-(i+.5)*span,g=group(),b=bank(g,materials);
  cliffBand(g,stone,i,span);
  spillway(b,i,z,span);b.build();
  for(const s of sides){
   ob.position.set(s*10.56,-18.76,z-s*10);
   ob.rotation.y=-s*PI/2;ob.updateMatrix();
   cascade.setMatrixAt(i*2+(s===1?1:0),ob.matrix);
  }
  banks.push(g);
 }
 cascade.computeBoundingSphere();root.add(cascade);
 const room=group(),forge=bank(room,materials);
 arena(forge);forge.build();floor(plate,room);
 return (travel,t,reduced,lift)=>{
  clock.value=reduced?0:t;
  dock.visible=travel<104;
  mist.visible=cascade.visible=travel<806;
  // The far smelters terminate the axial view through the flight gates.
  // Keep the occluding wall in the mist even beyond the detailed banks.
  room.visible=true;
  for(let i=0;i<banks.length;i++){
   const d=travel+16-(i+.5)*span;
   // The first two spans stay visible through the orbital gate, even
   // from long range. Closer spans then occlude the distant terrain.
   banks[i].visible=(i<2||d>-338)&&d<87;
  }
 };
}

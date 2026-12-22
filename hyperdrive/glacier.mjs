// Vanta Prism. One calving shelf continues through the fault, beneath the
// entrance and into the vault. All coordinates stay in the route's frame.
import * as T from './vendor/three.module.min.js';

const TAU=Math.PI*2, floor=-6, smooth=T.MathUtils.smoothstep;
const mix=(a,b,t)=>a+(b-a)*t;
const hash=(a,b)=>{
 const q=Math.sin(91.942*a+67.519*b+5.61)*37821.774;
 return q-Math.floor(q);
};

// Periodic microstructure: small facets, distance to nearest fracture,
// crystal-domain IDs and a field of inclusions. Bake once on route entry.
function frostMap(){
 const n=256,count=9,data=new Uint8Array(n*n*4),cells=[];
 for(let j=0;j<count;j++)for(let i=0;i<count;i++)
  cells.push([.09+.82*hash(i,j),.09+.82*hash(i,j+12),hash(i+5,j+19)]);
 for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
  const a=x*count/n+.046*Math.sin(y*TAU*7/n+.2*Math.cos(x*TAU*12/n));
  const b=y*count/n+.053*Math.cos(x*TAU*6/n);
  const u=Math.floor(a),v=Math.floor(b);
  let d=9,e=9,id=0;
  for(let j=v-1;j<=v+1;j++)for(let i=u-1;i<=u+1;i++){
   const p=cells[(j+count)%count*count+(i+count)%count];
   const z=(a-i-p[0])**2+(b-j-p[1])**2;
   if(z<d){e=d;d=z;id=p[2]}else if(z<e)e=z;
  }
  data[k]=255*Math.min(1,Math.sqrt(d));
  data[k+1]=255*Math.max(0,1-(e-d)*16);
  data[k+2]=255*id;data[k+3]=255*hash(x,y);
 }
 const tex=new T.DataTexture(data,n,n);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 return tex;
}

// Surface shaders sample the same microstructure at different scales.
// Colors here are display values, independent of the parent's film exposure.
const vertex=`
 attribute vec4 facets;
 varying vec4 facet;
 varying vec3 stone,view;
 void main(){
   facet=facets;stone=position;
   vec4 p=modelViewMatrix*vec4(position,1.);
   view=p.xyz;
   gl_Position=projectionMatrix*p;
 }`;
const shared=`
 uniform sampler2D frost;
 uniform float seconds,haze;
 varying vec4 facet;
 varying vec3 stone,view;
 float sat(float f){return clamp(f,0.,1.);}
 vec3 air(vec3 color){
    float z=length(view);
    float distanceFade=1.-exp(-z*mix(.00057,.0035,haze));
    float backlight=exp(-abs(view.y)*.017);
    float chamber=smoothstep(610.,865.,-stone.z);
    vec3 atmosphere=mix(vec3(.21,.34,.57),vec3(.42,.69,.93),haze);
    atmosphere+=vec3(.16,.17,.17)*backlight;
    atmosphere+=chamber*vec3(.11,.04,.066);
    return mix(color,atmosphere,sat(distanceFade));
 }`;
const crystal=`
 void main(){
   vec3 n=normalize(cross(dFdx(view),dFdy(view)));
   vec3 ray=normalize(view);
   float grazing=1.-abs(dot(ray,n));
   vec3 r=reflect(ray,n);
   float hue=facet.z;
   float a=facet.x, h=facet.y;
   vec2 uv=vec2(a*.19,h*1.22)+hue*1.71;
   vec4 cut=texture2D(frost,uv+vec2(r.x*.036,r.y*.07));
   vec4 vein=texture2D(frost,vec2(uv.x*.78,h*.143)+.036*r.xy);
   vec4 dust=texture2D(frost,vec2(uv.x*2.,uv.y*1.9));
   float rim=grazing*grazing;
   float l=sin(12.*r.y+7.*r.x+3.*h+7.*hue);
   float flash=smoothstep(.75,1.,l)*(.32+.55*vein.b);
   float core=pow(max(0.,1.-abs(a-.48+.16*r.x)),6.);
   float cold=smoothstep(.57,.98,hue);
   vec3 tint=mix(vec3(.058,.81,1.),vec3(.73,.343,1.),cold);
   vec3 base=mix(vec3(.012,.047,.117),vec3(.073,.22,.41),vein.b);
   float optics=.076+.18*abs(r.x)+.062*dust.b+.23*cut.r+.17*vein.b;
   optics*=.62+.45*abs(n.y)+.51*rim;
   optics+=.22*flash+.27*core+.11*cut.g+.04*dust.g;
   float refraction=max(0.,1.-abs(r.y+.54*r.x+.125*cos(4.2*r.x)));
   float shaft=pow(refraction,8.)*(.24+.61*vein.b);
   float glow=.26+.39*sin(4.7*h+1.4*cut.b+.94*vein.r)+.53*shaft;
   float thin=max(fwidth(a),.002);
   float edge=1.-smoothstep(.001,thin+.011,min(a,1.-a));
   float cluster=facet.w;
   float light=(optics+.57*max(0.,glow)+.13*rim)*cluster;
   vec3 c=base+tint*light*vec3(.82,.86,.91);
   c+=vec3(.81,.9,1.)*cluster*(.34*shaft+.22*flash+.087*vein.g+.26*cut.g*vein.b);
   c+=vec3(.39,.49,.59)*edge*(.56+.37*cut.b)*cluster;
   float gleam=smoothstep(.91,.995,sin(.62*seconds+hue*96.+h*8.))*
        smoothstep(.59,.87,rim+core*.54);
   c+=vec3(.38,.36,.48)*gleam*(edge+cut.g*.66);
   c+=vec3(.10,.12,.21)*dust.a*dust.a*cluster;
   c+=vec3(.34,.87,1.)*cluster*max(0.,.38-h)*.66;
   gl_FragColor=vec4(air(c),1.);
 }`;
const snow=`
 void main(){
   vec3 n=normalize(cross(dFdx(stone),dFdy(stone)));
   float top=abs(n.y);
   vec2 uv=stone.zy*.036+stone.x*vec2(.005,.034);
   vec4 a=texture2D(frost,uv*.21);
   vec4 b=texture2D(frost,uv*.76+a.r*.012);
   vec4 f=texture2D(frost,uv*2.74+b.r*.038);
   float slope=mix(.25,.81,max(0.,n.x*.55+n.z*.48+n.y*.62));
   float plane=smoothstep(.31,.97,top+.26*(a.r-.57)+.2*(b.a-.5));
   float surface=(.14+.57*a.b+.27*b.r+.13*f.b)*slope;
   vec3 dark=vec3(.018,.039,.076)+vec3(.068,.117,.19)*(surface+b.g*.28+f.g*.13);
   vec3 ice=vec3(.24,.34,.52)+vec3(.49,.53,.55)*(surface+.26*b.b+.16*f.a);
   vec3 c=mix(dark,ice,plane*.87);
   // Light from the submerged seams in the overhanging ice wall.
   float spread=facet.w*(.57+.31*b.b+.17*f.a+.37*a.g);
   c+=mix(vec3(.0,.62,.81),vec3(.31,.22,.75),smoothstep(.62,.85,a.b))*spread;
   gl_FragColor=vec4(air(c),1.);
 }`;

// Opaque geometry mirrored below the surface supplies real parallax at
// grazing angles, sharing all positions with the originals. A cheaper
// coating shader keeps reflected highlights softer than their sources.
const mirror=`
 void main(){
   vec3 n=normalize(cross(dFdx(view),dFdy(view)));
   float hue=smoothstep(.57,.98,facet.z);
   vec4 ice=texture2D(frost,stone.xz*.016+stone.y*.02);
   vec3 c=mix(vec3(.15,.72,.94),vec3(.73,.28,.99),hue);
   c*=facet.w*(.22+.55*ice.b+.37*abs(n.x)+.18*ice.g);
   gl_FragColor=vec4(air(c),1.);
 }`;
const water=`
 void main(){
   vec2 uv=stone.xz;
   vec4 fracture=texture2D(frost,uv*.016);
   vec4 chip=texture2D(frost,uv*.062+.033*fracture.r);
   vec4 streak=texture2D(frost,uv*vec2(.0037,.26));
   float tide=.52+.48*sin(uv.y*1.074+uv.x*.33+.31*seconds+chip.b*.07);
   float longitudinal=1.-smoothstep(0.,24.,abs(uv.x));
   float polish=(.1+.25*chip.b+.47*streak.a+.14*fracture.r+.073*tide);
   float side=smoothstep(4.,13.,abs(uv.x));
   vec3 deep=vec3(.012,.037,.093)+vec3(.038,.089,.16)*polish;
   vec3 reflected=mix(vec3(.038,.07,.16),vec3(.08,.17,.26),streak.b);
   vec3 c=mix(deep,reflected,polish*.46);
   float crystal=fracture.g*fracture.g*(.22+.74*fracture.b+.17*chip.b)+chip.g*.20;
   c+=vec3(.09,.56,.85)*crystal*(.14+.69*side);
   c+=vec3(.097,.19,.25)*(.21+side)*pow(streak.b,5.)*tide;
   c+=vec3(.06,.08,.11)*longitudinal*streak.a*chip.r;
   float beyond=smoothstep(230.,1650.,length(view));
   float reflection=(.23+.18*side+.083*tide)*(.63+.59*streak.a);
   gl_FragColor=vec4(air(c),1.-reflection*(1.-beyond));
 }`;

// Non-indexed faces preserve separate UV domains at a cut edge. A sector
// submits one draw per surface type, regardless of the number of crystals.
function faces(){
 const vertices=[],attrs=[],indices=[];
 function point(p,u,v,b,g){
   vertices.push(p[0],p[1],p[2]);
   attrs.push(u,v,b,g);
 }
 function quad(a,b,c,d,tint,start=0,end=1,light=1){
   point(a,0,start,tint,light);point(b,1,start,tint,light);point(c,1,end,tint,light);
   if(c===d)return;
   point(a,0,start,tint,light);point(c,1,end,tint,light);point(d,0,end,tint,light);
 }
 // Adjacent shore triangles share the entire shelf vertex.
 function shoreVertex(p){
   if(p.index===undefined){
     p.index=vertices.length/3;
     point(p,0,0,0,p[3]);
   }
   return p.index;
 }
 function landscape(a,b,c,d){
   const i=shoreVertex(a),j=shoreVertex(b),k=shoreVertex(c),l=shoreVertex(d);
   indices.push(i,j,k,i,k,l);
 }
 function build(){
   if(!vertices.length)return null;
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   geo.setAttribute('facets',new T.Float32BufferAttribute(attrs,4));
   if(indices.length)geo.setIndex(indices);
   geo.computeBoundingSphere();
   return geo;
 }
 return {quad,landscape,build};
}

// Swept pentagonal sections curve inward at the crown of each arch.
// Offset the two sides along the route so that their pointed tips interlock.
function rib(target,x,y,z,dx,height,dz,radius,curve,hue,energy=1,seed=0){
 const cross=curve?5:4;
 const cuts=curve?[0,.23,.48,.69,.86,1]:[0,.76,1];
 const width=curve?[.82,1,.88,.68,.47,0]:[1,.77,0];
 const rot=hash(37,seed)*TAU;
 let prev;
 for(let index=0;index<cuts.length;index++){
   const h=cuts[index],arc=h*h*(.87+.13*h);
   const centerX=x+dx*(curve?arc:h);
   const centerY=y+height*(curve?h*(1.43-.43*h):h);
   const centerZ=z+dz*h;
   const angle=Math.atan2(dx*(curve?1.74*h+.39*h*h:1),height*(curve?1.43-.86*h:1));
   const cos=Math.cos(angle),sin=Math.sin(angle);
   const row=[];
   for(let j=0;j<cross;j++){
     const r=radius*width[index]*(.84+.24*hash(seed,j));
     const offset=rot+j*TAU/cross+h*.19;
     const arm=r*Math.cos(offset);
     let px=centerX+arm*cos,py=Math.max(floor,centerY-arm*sin);
     const pz=centerZ+r*Math.sin(offset)*.88;
     // Neither the inner ribs nor broken shards intersect a flight path.
     if(py<11&&pz<88)px=Math.sign(x)*Math.max(8.76,Math.sign(x)*px);
     row.push([px,py,pz]);
   }
   if(prev){
     for(let j=0;j<cross;j++){
       const k=(j+1)%cross;
       const tint=Math.min(1,Math.max(.02,hue+(hash(j+93,seed)-.5)*.25));
       const lum=energy*(.66+.41*hash(seed,j+20));
       target.quad(prev[j],prev[k],row[k],h===1?row[k]:row[j],tint,cuts[index-1],h,lum);
     }
   }
   prev=row;
 }
}

function fault(z){
 const spread=smooth(z,110,410);
 return spread*(29*Math.sin(.016*z+.58)+10*Math.sin(.035*z+1.55)-15);
}
function widthAt(z,side){
 const extent=smooth(z,65,435);
 const apron=smooth(-z,656,759)*(1-smooth(-z,785,983));
 return 12.2+1.73*Math.sin(z*.057+side*.91)+.91*Math.cos(z*.19)+extent*28+apron*8;
}

// The lip is part of the same surface as the horizon. Nonuniform sample
// spacing saves the detail for the bank right beside the pilot.
function banks(ground,start,stop,steps){
 const profile=[0,.13,.45,1.6,2.4,6,11,19,33,55,81,114,172,239,360,600,950,1470,2300,4100];
 for(const side of [-1,1]){
  let prev;
  for(let i=0;i<=steps;i++){
   const z=mix(start,stop,i/steps),key=Math.round(z*3.7);
   const ext=smooth(z,63,212);
   const shore=widthAt(z,side);
   const lip=1.31+ext*4.85+.95*Math.cos(z*.16+side)+hash(key,side)*1.49;
   const row=profile.map((d,j)=>{
    const a=hash(key,side*(8+j)),b=hash(key,j-30*side),c=hash(key,side*(41+j));
    const edge=shore+(j>0?(a-.5)*Math.min(4,d+.55):0);
    const x=fault(z)+side*(edge+d);
    const incident=Math.sin(.053*z+side*d*.092)*Math.cos(.35*z+side);
    let y,glow;
    if(j===0){y=floor;glow=.95}
    else if(j===1){y=lip*.17-2+b;glow=.68}
    else if(j===2){y=lip+.63*b;glow=.27}
    else{
     const amplitude=mix(2.5,18,smooth(d,10,95))*(.28+.72*c);
     const ridge=76*smooth(d,89,290)*(1-smooth(d,340,800));
     const spine=Math.pow(.5+.5*Math.sin(x*.029+Math.cos(z*.005)*2.+z*.009),5);
     y=lip+incident*1.45+amplitude*(b-.28)+ridge*(.1+spine)*(.55+c*.69)+
       (d>610?44*Math.sin(x*.004+z*.012)*a:0);
     if(j===3)y+=.32;
     glow=.1*(1-smooth(d,1,12));
    }
    return [x,y,z+(j<6?.63:1.3)*(c-.5),glow];
   });
   if(prev)for(let j=1;j<row.length;j++){
     if(side===1)ground.landscape(prev[j-1],prev[j],row[j],row[j-1]);
     else ground.landscape(prev[j],prev[j-1],row[j-1],row[j]);
   }
   prev=row;
  }
 }
}

function threshold(g){
 // A visible, asymmetric crown rises from the field. The pilot passes
 // beneath these same huge cut faces as the fault narrows into the run.
 for(const side of [-1,1]){
  for(let j=0;j<5;j++){
   const x=61-7.3*j,z=46-16*j+side*7;
   const tip=side===1?17:8;
   rib(g,x*side,floor,z,-side*(x+tip-j*2.2),89-8.6*j+(side>0?5:0),-18+side*4,
       11.5-j*1.39,true,hash(side,j+7)*.94,.82,j+side*30);
   rib(g,(x-8)*side,floor,z+8,-(x*.63)*side,61-j*6,-16,4.24,true,.16,.95,j*side+50);
  }
  for(let i=0;i<19;i++){
   const k=hash(i,side*11),z=81-i*7.35;
   const x=(26+hash(i,side)*51)*side;
   rib(g,x,floor,z,side*mix(-6,22,k),11+hash(i,side*29)*30,
       hash(i,2)*16-8,mix(3,8,k),false,hash(i*side,44),.66,i+side*21);
  }
 }
}

function arrayOfRibs(g,index,z){
 const arena=z<-779;
 const span=arena?34:19;
 for(const s of [-1,1]){
  if(z<-717&&z>-786)continue;
  const i=index*s+11;
  const k=hash(index-101,s);
  const x=span*(.87+.22*k),height=x*(1.57+.36*hash(i,64));
  const hue=(index+(s+1)/2)%4===2?.88:.16+.39*k;
  const sideways=(.08+.39*hash(i,47))*x;
  const zz=z+s*3.5;
  rib(g,s*x,floor,zz,-s*(x+sideways),height,-x*.40,x*.249,true,hue,arena?.86:.91,i);
  rib(g,s*(x+3),floor,zz+4.5,-s*x*.82,height*.98,-x*.49,x*.103,true,.19,.88,i+15);
  rib(g,s*(x+7),floor,zz-4,-s*x*.81,height*1.21,-x*.18,x*.29,true,.46,.59,i+47);
  if(index%2===0)rib(g,s*x,floor,zz-10,-s*(x*.73),height*.87,-x*.33,x*.18,true,.97,.77,i+88);
 }
}

function shards(g,start,stop,amount){
 for(const s of [-1,1])for(let j=0;j<amount;j++){
   const z=mix(start,stop,(j+hash(start,j*s))/amount);
   const exterior=smooth(z,30,205),x=fault(z);
   const a=hash(s*18+j,z),b=hash(z,29+j*s),c=hash(51+s*j,z);
   const high=j%3===0;
   const radius=high?1.52+a*2.73:.52+a*1.12;
   const height=(high?10+17*b:1+7.4*b)*(1+.44*exterior);
   const edge=widthAt(z,s)+(high?5.7+a*7:-1);
   const dx=(high?(b-.43)*12:2.5+a*2)*s;
   const base=high?1.8:floor;
   rib(g,x+s*edge,base,z,dx,height,(c-.46)*height*.55,radius,false,
       c,high?.49+.31*b:.81+.4*b,j+start*s);
   if(!high)rib(g,x+s*edge,base,z-2.8,-dx*.55,height*.79,(a-.4)*height,
       radius*.54,false,b,.89,j+12+start*s);
 }
}

// Tall needles silhouette the frozen horizon in the distance. Their size,
// materials and base elevation continue the smaller spires on the banks.
function outskirts(g){
 for(let i=0;i<84;i++){
   const a=i*TAU/84;
   const r=1265+hash(i,78)*615;
   const x=r*Math.cos(a),z=r*Math.sin(a),v=hash(9,i);
   rib(g,x,-23,z,(hash(i,4)-.43)*148,85+v*v*255,92*hash(i,1),
       73+v*97,false,hash(i,6)*.51,.38,i+980);
 }
}

// Small, suspended refractions mostly around the flanks, never projectiles.
function snowdust(group,uniforms){
 const pos=[];
 for(let i=0;i<368;i++){
   const s=i%2?-1:1;
   pos.push(s*(6+10*hash(i,8)),.2+20*hash(i,33),46-984*hash(i,57));
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 const mat=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float seconds;
   varying float alpha;
   void main(){
     vec3 a=position;
     a.y+=1.18*sin(seconds*.21+a.x);
     a.x+=.31*sin(seconds*.15+.83*a.z);
     vec4 viewPoint=modelViewMatrix*vec4(a,1.);
     alpha=(.35+.24*cos(.55*seconds+a.z))*(1.-smoothstep(42.,106.,-viewPoint.z));
     gl_PointSize=clamp(52./max(-viewPoint.z,1.),1.,3.);
     gl_Position=projectionMatrix*viewPoint;
   }`,
  fragmentShader:`
   varying float alpha;
   void main(){
    vec2 d=gl_PointCoord-.5;
    gl_FragColor=vec4(.61,.93,1.,alpha*max(0.,1.-dot(d,d)*4.));
   }`
 });
 const flakes=new T.Points(geo,mat);
 group.add(flakes);
}

export function createRoute(root){
 const uniforms={frost:{value:frostMap()},seconds:{value:0},haze:{value:0}};
 const material=(body,extra)=>new T.ShaderMaterial({
   uniforms,side:T.DoubleSide,toneMapped:false,vertexShader:vertex,
   fragmentShader:shared+body,...extra
 });
 const ice=material(crystal),rock=material(snow),echo=material(mirror);
 // A dark subglacial bed behind the mirror keeps stars from shining
 // through the ice where the reflections leave an open view of the sky.
 const bed=new T.Mesh(new T.PlaneGeometry(8420,8420).rotateX(-Math.PI/2).translate(0,-288,0),
    new T.MeshBasicMaterial({color:0x030b1b,fog:false,toneMapped:false}));
 root.add(bed);
 const sea=material(water,{transparent:true,depthWrite:false,side:T.FrontSide});
 const plane=new T.PlaneGeometry(8400,8400).rotateX(-Math.PI/2).translate(0,floor,0);
 plane.setAttribute('facets',new T.Float32BufferAttribute(new Float32Array(16),4));
 const surface=new T.Mesh(plane,sea);
 surface.renderOrder=-1;
 root.add(surface);
 const areas=[];
 function section(start,end,build,always=false){
   const gem=faces(),land=faces();
   build(gem,land);
   const group=new T.Group(),reflections=new T.Group();
   for(const [mesh,mat] of [[gem,ice],[land,rock]]){
     const geo=mesh.build();if(!geo)continue;
     group.add(new T.Mesh(geo,mat));
     if(mat===ice&&!always){
       const reflected=new T.Mesh(geo,echo);
       reflected.scale.y=-1;reflected.position.y=floor*2;
       reflections.add(reflected);
     }
   }
   group.add(reflections);root.add(group);
   areas.push({group,reflections,start,end,always});
 }
 // The banks remain visible aft and overhead, even when inspecting the dome.
 section(-4200,4200,(g,land)=>{
   outskirts(g);
   banks(land,-4200,-1180,12);banks(land,-1180,1080,304);banks(land,1080,4200,12);
 },true);
 section(-48,102,threshold);
 for(let i=0;i<10;i++){
   const z=89+i*96;
   section(z,z+96,g=>shards(g,z,z+96,12));
 }
 for(let i=0;i<11;i++){
   const z=89-i*96;
   section(z-96,z,g=>{
     shards(g,z-96,z,20);
     for(let j=0;j<4;j++){
       const k=i*4+j;
       if(k>=3)arrayOfRibs(g,k,83-k*24+4*hash(k,4));
     }
   });
 }
 section(-1080,-790,g=>{
   for(let i=0;i<36;i++){
     const x=(i-17.5)*4.8,z=-984-hash(80,i)*51;
     rib(g,x,floor,z,x*.47,62+hash(i,8)*88,8,6+hash(i,51)*7,false,.12+.31*hash(i,7),.76,i+132);
   }
 });
 snowdust(root,uniforms);
 return function update(travel,t,reduced,lift=0){
   uniforms.seconds.value=reduced?0:t;
   const inside=smooth(travel,-190,0)*(1-smooth(lift,.18,.65));
   uniforms.haze.value=inside*(1-.17*smooth(travel,600,765));
   for(const zone of areas){
     // World movement is entirely in root.position.z. Cull only ranges
     // already beyond the atmospheric fall-off, not at judgement times.
     const distance=Math.max(0,zone.start+travel,-zone.end-travel);
     zone.group.visible=zone.always||distance<mix(1240,540,inside);
     zone.reflections.visible=distance<mix(390,194,inside);
   }
 };
}

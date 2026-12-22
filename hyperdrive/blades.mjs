// Triarch • the moon, the slag runs and the landing platform share one axis.
// Geometry lives in track coordinates. No simulation state is touched here.
import * as T from './vendor/three.module.min.js';

const PI=Math.PI, TAU=2*PI;
const V=(x,y,z)=>new T.Vector3(x,y,z),Y=V(0,1,0),Z=V(0,0,1);
const plus=(a,b)=>a.clone().add(b),mix=(a,b,t)=>a.clone().lerp(b,t);
const ember=0xff7123,gold=0xffce71,scarlet=0xff4716,cold=0xa2a7b8;
const steel=0x606177,iron=0x303040,shade=0x1b1b2a,ash=0x6f6876;
const rock=0,plate=1,hot=2,lava=3,moon=4;
const rnd=n=>{const a=Math.sin(n*112.833+167.5)*49486;return a-Math.floor(a)};

// Use the same unlit light values on the cooling fractures as on the
// waterfalls. Everything else is faceted and shaded against the sun.
function materials(){
 const sampler=name=>{
  const t=new T.TextureLoader().load(new URL('./'+name+'.webp',import.meta.url).href);
  t.wrapS=t.wrapT=T.MirroredRepeatWrapping;return t;
 };
 const seconds={value:0};
 const solid=new T.ShaderMaterial({
  side:T.DoubleSide,fog:true,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),seconds,
    basalt:{value:sampler('quarry-regolith')},metal:{value:sampler('quarry-steel')},
    craters:{value:sampler('luna-highlands')}},
  vertexShader:`
    attribute vec4 pigment;
    varying vec4 surface;
    varying vec3 p;
    varying vec2 st;
    varying float depth;
    void main(){
      p=position;st=uv;surface=pigment;
      vec4 q=modelViewMatrix*vec4(position,1.);
      depth=-q.z;
      gl_Position=projectionMatrix*q;
    }`,
  fragmentShader:`
    uniform float seconds,fogDensity;
    uniform sampler2D basalt,metal,craters;
    varying vec3 p;
    varying vec4 surface;
    varying vec2 st;
    varying float depth;
    void main(){
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      vec3 sun=normalize(vec3(.84,.78,.19));
      vec2 uv=st*vec2(.3,.27);
      float kind=surface.w;
      vec3 rgb=surface.rgb;
      float a=texture2D(basalt,uv*.4).r;
      float b=texture2D(basalt,uv*1.83).g;
      float rim=pow(1.-abs(n.z),3.);
      float key=max(0.,dot(n,sun));
      float fill=max(0.,dot(n,vec3(-.55,.4,.3)));
      if(kind<-.5){
        vec2 stone=(p.xz+vec2(.29,1.)*p.y)*.013;
        float grain=texture2D(basalt,stone).r;
        float dark=texture2D(craters,stone*.14).r;
        rgb=vec3(.236,.206,.251)*(.39+key)*(.31+grain)*(.23+dark*1.63);
        vec2 crack=fract(stone*1.24+.24*dark+.059*grain)-.5;
        float vein=min(abs(crack.x+.15*sin(9.*crack.y)),abs(crack.y+.27*crack.x));
        rgb+=vec3(.66,.132,.022)*exp(-vein*57.)*smoothstep(.43,.67,dark);
        rgb+=vec3(.34,.057,.023)*max(.0,-n.y+.19)*grain;
      }else if(kind>3.5){
        float albedo=texture2D(craters,st*.0051+vec2(.354,.754)).r;
        float grain=texture2D(basalt,uv*.213).r;
        float lit=max(.0,dot(n,normalize(vec3(.76,.67,-.09))));
        rgb*=(albedo*1.7+.14)*(grain*.63+.64)*(.18+1.41*lit);
        rgb+=vec3(.063,.071,.13)+rim*vec3(.22,.25,.34)*(.19+lit);
      }else if(kind>2.5){
        bool pool=abs(n.y)>.76;
        vec2 q=pool?p.xz*vec2(.056,.019):st*vec2(.25,.022);
        float heat=texture2D(basalt,q+vec2(0.,-.37*seconds)).r;
        heat*=.6+.8*texture2D(basalt,vec2(q.x*.74,q.y*.56+.12*seconds)).g;
        rgb=mix(vec3(.13,.035,.091),rgb*vec3(1.17,.76,.52),smoothstep(.27,.81,heat));
        rgb+=vec3(.5,.69,.39)*smoothstep(.59,1.0,heat);
        if(pool){
          float crust=texture2D(craters,q*.63+vec2(.0,.012*seconds)).r;
          rgb=mix(vec3(.123,.054,.063),rgb,smoothstep(.22,.64,crust)*.91+.09);
        }
      }else if(kind>1.5){
        rgb*=1.+.43*a;
      }else{
        float polish=texture2D(metal,uv*vec2(.46,.33)).g;
        float grain=kind>.5?(.27+1.04*polish)*(.56+.64*a):.11+.69*a+.71*b;
        rgb*=grain*(vec3(.38,.412,.55)+key*vec3(1.01,.92,.86)+fill*vec3(.42,.42,.56));
        rgb+=rim*vec3(.038,.057,.092);
        rgb+=vec3(.5,.108,.024)*max(.0,-n.y+.15)*(.15+.84*a);
        if(kind>=0.)rgb+=vec3(.43,.099,.029)*(1.-smoothstep(-18.,-.5,p.y))*(.34+a);
      }
      float haze=1.-exp(-pow(depth*fogDensity,2.));
      vec3 mist=mix(vec3(.49,.245,.25),vec3(.27,.312,.415),smoothstep(-16.,38.,p.y));
      gl_FragColor=vec4(mix(rgb,mist,haze),1.);
    }`
 });
 const shine=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{seconds},
  vertexShader:`
    attribute vec4 pigment;varying vec3 tint;varying vec2 coord;
    uniform float seconds;
    void main(){
     coord=uv;vec4 q=modelViewMatrix*vec4(position,1.);
     q.xy+=uv*pigment.w;
     tint=pigment.xyz*(.88+.12*sin(seconds*1.3+position.x*.33))*smoothstep(-255.,-8.,q.z);
     gl_Position=projectionMatrix*q;
    }`,
  fragmentShader:`
    varying vec3 tint;varying vec2 coord;
    void main(){
      float r=max(0.,1.-length(coord));
      gl_FragColor=vec4(tint,r*r*r);
    }`
 });
 return {solid,shine,seconds};
}

// One triangle batch per district and a separate small additive glow batch.
function district(root,mat){
 const group=new T.Group();root.add(group);
 const bins=[[],[]].map(()=>({pos:[],uv:[],color:[],idx:[]}));
 const c=new T.Color();
 function polygon(points,tint,k,uv,bin=0){
  const {pos,color,idx,uv:st}=bins[bin],n=pos.length/3;
  c.setHex(tint,T.LinearSRGBColorSpace);
  for(let i=0;i<points.length;i++){
   const p=points[i];pos.push(p.x,p.y,p.z);color.push(c.r,c.g,c.b,k);
   st.push(uv[i*2],uv[i*2+1]);if(i>=2)idx.push(n,n+i-1,n+i);
  }
 }
 function quad(a,b,d,e,col,k=plate){
  const w=a.distanceTo(b),h=a.distanceTo(e);
  polygon([a,b,d,e],col,k,[0,0,w,0,w,h,0,h]);
 }
 function glow(p,r,col=0xbe3f12){
  polygon([p,p,p,p],col,r,[-1,-1,1,-1,1,1,-1,1],1);
 }
 function beam(a,b,r,col,k=plate){
  const axis=b.clone().sub(a).normalize();
  let x=axis.clone().cross(Math.abs(axis.z)>.86?Y:Z).normalize().multiplyScalar(r);
  const y=axis.clone().cross(x);
  const offsets=[x,y,x.clone().negate(),y.clone().negate()];
  for(let i=0;i<4;i++){
   const u=offsets[i],v=offsets[(i+1)%4];
   quad(plus(a,u),plus(a,v),plus(b,v),plus(b,u),col,k);
  }
 }
 function orbit(o,r,up,w,col,k=plate,steps=44){
  const axis=up.clone().normalize();
  const x=axis.clone().cross(Math.abs(axis.z)>.88?Y:Z).normalize();
  const z=x.clone().cross(axis);
  function ring(i,R,h){
   const a=i*TAU/steps;
   return o.clone().addScaledVector(x,R*Math.cos(a)).addScaledVector(z,R*Math.sin(a)).addScaledVector(axis,h);
  }
  for(let i=0;i<steps;i++){
   quad(ring(i,r,-w*.6),ring(i+1,r,-w*.6),ring(i+1,r,w*.6),ring(i,r,w*.6),col,k);
   if(k!==hot||axis.y>.7)quad(ring(i,r,w*.6),ring(i+1,r,w*.6),ring(i+1,r-w,w*.6),ring(i,r-w,w*.6),col,k);
  }
 }
 // An iron blade tapers along both axes. Facet breaks, the long copper
 // groove and crosswise butt joints follow its slope, including tilted ones.
 function needle(base,tip,r,collar=false){
  const axis=tip.clone().sub(base).normalize();
  const x=axis.clone().cross(Z).normalize(),z=x.clone().cross(axis);
  const at=(u,v,w)=>mix(base,tip,u).addScaledVector(x,r*v).addScaledVector(z,r*w);
  const width=u=>1-u*.87-u**5*.13;
  const p=(u,v)=>at(u,v*width(u),(.46-.46*Math.abs(v))*width(u));
  const t=[0,.16,.29,.45,.54,.67,.78,.92,1];
  for(let j=0;j<t.length-1;j++){
   const a=t[j],b=t[j+1]-.0015;
   for(const s of [-1,1]){
    const col=s<0?(j%4===1?steel:cold):(j%3?iron:steel);
    quad(p(a,0),p(a,s),p(b,s),p(b,0),col);
    quad(p(a,s),at(a,0,-width(a)*.46),at(b,0,-width(b)*.46),p(b,s),iron);
    beam(p(a,.94*s),p(b,.94*s),r*.01,shade);
    if(j<6)beam(p(a,s*.19),p(b,s*.19),r*.006,iron);
   }
   if(j<6)beam(p(a,0),p(b,0),r*.040,shade);
   if(j<5||j===6){
    const dot=u=>p(u,0).addScaledVector(z,r*.042);
    beam(dot(a+.012),dot(b),r*(.008+.009*rnd(j)),j===3?gold:ember,hot);
    if(j===3)glow(dot(a),r*.71);
   }
  }
  for(const [u,v] of [[.18,.54],[.4,-.47],[.52,.34]]){
   const h=p(u+.016,v);
   beam(p(u,0),h,r*.014,ember,hot);
   beam(h,p(u+.058,v*.73),r*.009,ember,hot);
   beam(p(u+.058,v*.73),p(u+.075,v>0?.93:-.93),r*.008,ember,hot);
  }
  if(collar){
   for(const [pos,R,w,col,k] of [[.44,1.03,.24,steel,plate],[.45,1.06,.034,ember,hot],[.418,1.08,.036,iron,plate],[.49,1,.11,iron,plate],[.497,.99,.027,gold,hot]])
    orbit(mix(base,tip,pos),R*r,axis,r*w,col,k,32);
  }
 }
 function stone(o,r,n){
  const cap=o.clone().add(V(.3*r,r*.83,0)),foot=o.clone().sub(V(.25*r,.63*r,.12*r));
  const points=[];
  for(let j=0;j<5;j++){
   const a=j*TAU/5,h=r*(.43+.71*rnd(n+j));
   points.push(plus(o,V(h*Math.sin(a),r*(rnd(j-n)-.5)*.58,h*Math.cos(a))));
  }
  for(let j=0;j<5;j++){
   const a=points[j],b=points[(j+1)%5];
   polygon([a,b,cap],ash,rock,[0,0,r,0,0,r]);polygon([b,a,foot],iron,rock,[0,0,r,0,0,r]);
  }
 }
 function flush(){
  for(const [i,b] of bins.entries()){
   if(!b.pos.length)continue;
   const geo=new T.BufferGeometry();geo.setIndex(b.idx);
   geo.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
   geo.setAttribute('pigment',new T.Float32BufferAttribute(b.color,4));
   geo.computeBoundingSphere();
   if(i)geo.boundingSphere.radius+=32;
   group.add(new T.Mesh(geo,i?mat.shine:mat.solid));
  }
  return group;
 }
 return {group,quad,polygon,beam,stone,glow,orbit,needle,flush};
}

// Three separate shells with jagged cut planes and a hollow throat. The
// lower crack widens below the core so the 3D pilot can fly between them.
function fractured(d,o,r){
 const {polygon,beam,quad,stone,glow}=d;
 const rows=23,cols=16;
 for(let g=0;g<3;g++){
  const polar=TAU*g/3-PI*.5,central=polar+PI/3;
  const side=g===0?1:g===2?-1:0;
  function point(i,j,k=1){
   const v=i/rows*PI,h=j/cols;
   const a=polar+.033+(TAU/3-.066)*h+.069*Math.sin(16*v+g)+.036*rnd(i*73+j);
   const radius=r*k*(.936+.089*rnd(4300*g+i*15+j));
   const rho=radius*Math.sin(v);
   const p=plus(o,V(rho*Math.cos(a)+r*.094*Math.cos(central),rho*Math.sin(a)+r*.074*Math.sin(central),radius*Math.cos(v)));
   // Align the opening to the flight axis for both directions of view.
   if(side&&p.y<o.y-.28*r&&Math.abs(o.x)<.1){
    const widen=22*Math.min(1,(o.y-.28*r-p.y)/20);
    p.x=side*Math.max(widen+2.5*rnd(i+j),Math.abs(p.x));
   }
   return p;
  }
  for(let i=0;i<rows;i++){
   for(let j=0;j<cols;j++){
    const p=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)];
    polygon(p,0xbfc1d3,moon,p.flatMap(q=>[q.x+q.z*.23,q.y+q.z*.28]));
   }
   for(const j of [0,cols]){
    const a=point(i,j),b=point(i+1,j),c=point(i+1,j,.25),e=point(i,j,.25);
    quad(a,b,c,e,iron,rock);
    quad(c,e,point(i,j,.205),point(i+1,j,.205),ember,lava);
    if(i<10){
     const h=rnd(56*i+g+j);
     beam(a,b,r*(.001+.003*h),h>.39?ember:scarlet,hot);
     if(h>.66){
      const f=point(i,j?cols-1:1,1.007);
      beam(a,f,r*.0021,ember,hot);
      if(i%2)beam(f,point(i+1,j?cols-2:2,1.012),r*.0014,scarlet,hot);
     }
     if(i%4===2)glow(a,r*.16,0x984224);
    }
   }
  }
  for(let n=0;n<33;n++){
   const a=polar+(rnd(6*g+n*138)-.5)*.24,rho=r*(.29+1.08*rnd(9*g+n*33));
   const p=plus(o,V(rho*Math.cos(a),rho*Math.sin(a),r*(.17+.93*rnd(2*g+n*128))));
   if(p.y>31||Math.abs(p.x)>34)stone(p,r*(.006+.032*rnd(g+81*n)),n+g*117);
  }
 }
}

function entrance(root,m){
 const d=district(root,m),{quad,stone}=d,o=V(0,66,29);
 fractured(d,o,84);
 // The outboard swords splay clear of the flight channel.
 d.needle(V(1,95,107),V(44,251,54),18,true);
 d.needle(V(-33,64,104),V(-191,-36,124),21,true);
 d.needle(V(38,49,108),V(175,-52,149),20,true);
 for(const side of [-1,1]){
  const x=side*23;
  d.needle(V(x,-24,83),V(x+side*11,36,64),7);
  d.beam(V(x,-14,82),V(x,12,82),.37,ember,hot);
  d.glow(V(x,10,82),9);
 }
 // A fiery seam recessed between the shells. The centre is well above
 // the passage, behind the floating ejecta.
 for(let i=0;i<18;i++){
  const a=i*TAU/18;
  const p=V(8*Math.cos(a),66+8*Math.sin(a),71+10*rnd(i));
  d.beam(p,V(0,67,107),1.55,i%2?ember:gold,hot);
  d.glow(p,22,0x4f140a);
 }
 for(const [p,r,n] of [[o,144,V(-.24,.94,.22)],[V(0,74,29),158,V(.23,.95,-.097)]]){
  d.orbit(p,r,n,.87,steel,plate,102);
  d.orbit(p,r+1.9,n,.25,ember,hot,102);
  d.orbit(p,r-3,n,.39,ash,plate,102);
 }
 for(let i=0;i<77;i++){
  const a=i*2.399;
  const p=V(Math.sin(a)*(102+18*rnd(i)),62+Math.cos(a)*(126+33*rnd(i+50)),50+rnd(i+12)*162);
  if(Math.abs(p.x)>37||p.y>63)d.stone(p,1+3.94*rnd(i+51),i+90);
 }
 // The lava valley rises continuously into the moon. It projects into
 // the first ravine cell so a low approach never shows the end of a plane.
 const ridge=(i,j,s)=>{
   const q=i+97*j+1123*s, z=50+i*15;
   const k=T.MathUtils.smoothstep(z,68,388);
   const meander=(17*Math.sin(i*.184)+7*Math.sin(i*.395))*k;
   const span=10+8*k+4*rnd(i*37+s)+k*6*Math.sin(i*.51);
   const apron=j<2?j*.23:Math.pow(j-1,1.45)*4.4;
   const x=meander+s*(span+apron+rnd(q+1)*(j<2?1.7:5));
   const lip=-7-56*k+Math.sin(i*.31)*5*k;
   const y=j===0?-26-71*k:lip+Math.min(44,(j-1)*5.2)+
       (rnd(q)-.54)*(j===1?5:14)+Math.sin(i*.39+s*.84+j*.62)*6;
   return V(x,y,z+4*rnd(q+30));
 };
 for(let i=0;i<65;i++){
  const pool=(i,s)=>{
   const p=ridge(i,0,s);
   p.y=-18.92-68*T.MathUtils.smoothstep(p.z,68,388);p.x+=s*6;
   return p;
  };
  quad(pool(i,-1),pool(i,1),pool(i+1,1),pool(i+1,-1),scarlet,lava);
  for(const s of [-1,1]){
   for(let j=0;j<15;j++){
    const a=ridge(i,j,s),b=ridge(i+1,j,s);
    quad(a,b,ridge(i+1,j+1,s),ridge(i,j+1,s),j===0?iron:ash,-1);
    if(j>2&&rnd(i*181+j*31+s)>.91)stone(a,2+11*rnd(77*j+i*22),i*37+j);
    if(j===1&&i%4===1){
     const lip=ridge(i,1,s),foot=pool(i,s);
     foot.x=lip.x-s*3;
     d.beam(lip,foot,.49,ember,hot);
    }
   }
  }
 }
 return d.flush();
}

const stratum=66;
function chasm(root,m,bay){
 const d=district(root,m),{quad,beam,stone,needle,glow}=d;
 const start=78-bay*stratum;
 const z=start-stratum*.5;
 // Obsidian cliffs and the vein running along their floor. Neighbouring
 // cells share the same edge values so the gaps never expose the clear sky.
 const edge=(row,j,s)=>{
  const zz=78-row*3,id=91*row+23*s;
  const rim=7.7+3.91*Math.sin(zz*.137+s)+3.2*Math.cos(zz*.091+2*s)+2*rnd(id);
  const span=10.9+1.93*Math.cos(.108*zz+s)+1.19*rnd(id+1);
  const x=[span+1,span+.7,span+.3,span+1.1,span+2.4,span+6,span+14,span+36,span+87][j];
  const y=[-23,-12,-4,rim*.17,rim,rim+1,rim+.4,rim+12,rim-17][j];
  const scatter=j<5?1.1:j===6?6:j>6?17:1.8;
  return V(s*(x+rnd(id+41*j)*scatter),y+rnd(id+18*j)*scatter,zz+(rnd(id+4*j)-.5)*.79);
 };
 for(let i=0;i<22;i++){
  const row=bay*22+i;
  for(const s of [-1,1]){
   for(let j=0;j<8;j++){
    const a=edge(row,j,s),b=edge(row+1,j,s),c=edge(row+1,j+1,s),e=edge(row,j+1,s);
    const tint=j<3?iron:j<4?0x454153:j<6?0x716b74:0x4c4856;
    quad(a,b,c,e,tint,rock);
   }
   if(rnd(44*row+s)>.8){
    const a=edge(row,5,s),b=edge(row,4,s),c=edge(row+1,4,s),e=edge(row+1,5,s);
    a.y+=.13;b.y+=.18;c.y+=.23;e.y+=.14;
    const foot=V(9*s,-20,b.z),tail=V(9*s,-20,c.z);
    const hang=V(9*s,b.y,b.z),lip=V(9*s,c.y,c.z);
    quad(a,b,c,e,ember,lava);quad(b,hang,lip,c,gold,lava);quad(hang,lip,tail,foot,ember,lava);
    beam(foot,hang,.069,gold,hot);glow(hang,5);glow(foot,10);
   }
  }
 }
 quad(V(-42,-19,start),V(42,-19,start),V(42,-19,start-stratum),V(-42,-19,start-stratum),ember,lava);
 for(const s of [-1,1]){
  const id=57*bay+s;
  // Alternating near and far monoliths frame the centre without creating
  // an obstacle which the combat simulator doesn't know about.
  if(bay>0&&bay<12){
   const H=33+24*rnd(id+419);
   const left=(s>0)===(bay%2===1);
   const j=z+(left?21:-12)+7*rnd(id);
   const x=left?17:21;
   needle(V(s*x,-11,j),V(s*(8+rnd(id+3)*15),H,j-9),left?8.4:9.8,false);
   glow(V(s*10,-6,j),10,0x832310);
   needle(V(s*36,-7,j-8),V(s*(27+14*rnd(id+11)),H*.95+10,j-12),9.6,false);
  }
  for(let i=0;i<22;i++){
   const q=id*317+i*97;
   const at=z+(rnd(q)-.5)*stratum;
   if(i<15)stone(V(s*(13.5+12*rnd(q+27)),4+8*rnd(q+6),at),.66+rnd(q+9)*3.13,q);
   else stone(V(s*(36+21*rnd(q+55)),11+rnd(q+66)*12,at),6+rnd(q+200)*12,q);
  }
  for(let i=0;i<13;i++){
   const q=id*913+i*31;
   const a=V(s*(9.0+3*rnd(q+8)),-13+rnd(q)*3,z+(rnd(q+2)-.5)*stratum);
   glow(a,6.3,0x64210b);
   for(let n=0;n<4;n++)stone(plus(a,V(s*2*rnd(q+n+94),rnd(q+n*354)*30,rnd(q+n+14)*7)),.14+rnd(q+n+746)*.52,q+n);
  }
 }
 if([2,5,8,10].includes(bay)){
  // Ruined suspension spans. The throat opens above the entire steering box.
  const arch=(i,h,z0)=>{
   const a=PI*i/19;
   return V((16+h)*Math.cos(a),6+(11+h)*Math.sin(a),z+z0);
  };
  for(let i=0;i<19;i++){
   quad(arch(i,0,2),arch(i+1,0,2),arch(i+1,3,2),arch(i,3,2),steel);
   quad(arch(i,0,2),arch(i+1,0,2),arch(i+1,0,-2),arch(i,0,-2),iron);
   beam(arch(i,.5,2.1),arch(i+1,.5,2.1),.075,ember,hot);
   if(i%4===1)beam(arch(i,1,0),V(arch(i,1,0).x,21,z),.27,shade);
  }
  beam(V(-25,21,z),V(25,21,z),2.17,iron);
  beam(V(-25,21.75,z+1.52),V(25,21.75,z+1.52),.12,ember,hot);
  for(let i=0;i<10;i++)stone(V((i-5)*4.3,22+rnd(i+bay),z),1+rnd(i*117+bay)*2.7,i*bay);
 }
 return d.flush();
}

function forum(root,m){
 const d=district(root,m),{beam,stone,needle,orbit,quad,glow}=d;
 const ring=V(0,-6.3,-847);
 const Y0=-6.04;
 // Cool the stream into an inclined landing apron under the causeway.
 quad(V(-18,-20,-635),V(18,-20,-635),V(18,-6.16,-695),V(-18,-6.16,-695),shade,plate);
 for(const s of [-1,1])beam(V(9*s,-20,-635),V(9*s,-6,-695),.18,ember,hot);
 // The approach becomes a dark tiled causeway, revealing the disc beyond
 // as the aircraft eases level. The two hot rails run under the floor lip.
 for(let row=0;row<33;row++){
  const z=-694-5.6*row;
  let left=-16;
  for(let j=0;j<7;j++){
   const right=j===6?16:left+3.35+2.2*rnd(184*row+j*7);
   const y=Y0-.033*rnd(89*j+row);
   const tint=[0x434458,0x4c4855,0x47485a,0x3a3b4b][(j+row*7)%4];
   quad(V(left,y,z),V(right-.041,y,z),V(right-.041,y,z-5.55),V(left,y,z-5.55),tint);
   if(j===2||j===5){
    const x=j===2?-4.36:4.36;
    beam(V(x,y+.02,z),V(x,y+.02,z-5.2),.068,iron);
    if(row%4!==2)beam(V(x,y+.065,z),V(x,y+.065,z-5.19),.031,ember,hot);
   }
   left=right;
  }
  for(const s of [-1,1]){
   beam(V(s*14.6,-6,z),V(s*14.6,-6,z-5.5),1.44,steel);
   beam(V(s*13.44,-5.82,z),V(s*13.44,-5.82,z-5.19),.17,ember,hot);
   beam(V(s*8.89,-5.96,z),V(s*8.89,-5.96,z-5.6),.09,iron);
   beam(V(s*9.16,-6.01,z),V(s*9.16,-6.01,z-4.84),.072,gold,hot);
   if(row%4===0)glow(V(s*13.31,-5.6,z),4.1,0xab3910);
   if(row>7){
    const x=16+6.25*rnd(row*31+s*8);
    stone(V(s*x,-4.9,z),1.1+rnd(row*139+s*84)*3.8,row*3+s);
   }
  }
 }
 quad(V(-27,-6.5,-694),V(27,-6.5,-694),V(27,-6.5,-900),V(-27,-6.5,-900),shade,rock);
 const circle=(i,r,y)=>V(r*Math.cos(i*TAU/72),y,ring.z+r*Math.sin(i*TAU/72));
 for(let i=0;i<72;i++){
  quad(circle(i,1,-6.22),circle(i+1,1,-6.22),circle(i+1,89,-6.22),circle(i,89,-6.22),i%4?steel:ash);
  if(i<13||i>24){
   quad(circle(i,89,-6.22),circle(i+1,89,-6.22),circle(i+1,100,3.12),circle(i,100,3.12),iron);
   beam(circle(i,91,-4.3),circle(i,100,3.12),.27,ember,hot);
   beam(circle(i,101,3.53),circle(i+1,101,3.53),1.88,iron);
   beam(circle(i,99.1,3.72),circle(i+1,99.1,3.72),.11,gold,hot);
  }
  if(i%3===0)beam(circle(i,23,-5.95),circle(i,26,-5.95),.184,ember,hot);
 }
 for(const [r,w,k,col] of [[19,.66,plate,iron],[21,.33,hot,ember],[26,.26,hot,gold],[29,1.04,plate,shade],[39,.24,hot,ember],[46,.43,plate,cold],[51,.26,hot,ember],[72,.26,hot,gold]]){
  orbit(V(0,-6.02,-847),r,Y,w,col,k,72);
 }
 // The same three blade profiles reappear at the dais. Their roots flank
 // the center rather than piercing the player or sitting on the HUD.
 needle(V(-20,-9,-844),V(-40,79,-837),11,true);
 needle(V(20,-9,-837),V(42,82,-856),11,true);
 needle(V(5,-10,-925),V(-6,98,-907),14,true);
 for(const s of [-1,1]){
  for(let j=0;j<25;j++){
   const z=-842-54*rnd(22*j+s*48);
   const r=rnd(j*71+17*s);
   stone(V(s*(20+42*rnd(31*j+s)),8*r-6,z),r*12+2,j+72*s);
  }
  for(const j of [0,1,2]){
   const p=V(s*(17.5+j*2),-2,-840+j*3);
   beam(p,V(p.x,-4,-811),.18,ember,hot);glow(p,11,0x9a360e);
  }
 }
 // The open orbital band behind the central spire threads through the
 // lateral monoliths. Vertical light slits pick out the maintenance track.
 for(const [w,y,k,col] of [[1.8,26,plate,steel],[.25,27.5,hot,ember],[.42,24.22,plate,steel]]){
  orbit(V(1,y,-909),83,V(.11,1,.16),w,col,k,92);
 }
 for(let i=0;i<37;i++){
  const a=i*TAU/37,x=Math.cos(a)*83,z=Math.sin(a)*83;
  beam(V(x,25-.11*x-.16*z,-909+z),V(x,27.5-.11*x-.16*z,-909+z),.37,iron);
 }
 // A second fragment of the split moon remains visible over the right
 // shoulder of the dais, well behind the real foreground walls.
 fractured(d,V(101,97,-952),88);
 for(let j=0;j<90;j++){
  const s=j%2===0?1:-1;
  stone(V(s*(10+82*rnd(j*22)),15+53*rnd(j*137),-882-41*rnd(j*44)),.6+3.9*rnd(j*57),j*81);
 }
 return d.flush();
}

// A small number of sparks rise from the mineral seams. No global post pass.
function embers(root,m){
 const geo=new T.BufferGeometry(),points=[];
 for(let j=0;j<1320;j++){
  const s=j%2?1:-1;
  points.push(s*(8+rnd(j*41)*6),rnd(j*220)*26-14,66-rnd(58*j)*854);
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{seconds:m.seconds},
  vertexShader:`
   uniform float seconds;
   varying float intensity;
   void main(){
    vec3 p=position;
    float age=fract(p.y*.036+seconds*(.14+.063*sin(p.z)));
    p.y=age*22.-13.;
    p.x+=sin(seconds+p.z)*.82;
    vec4 q=modelViewMatrix*vec4(p,1.);
    intensity=(1.-age)*smoothstep(-77.,-15.,q.z);
    gl_PointSize=clamp(51./max(4.,-q.z),1.,3.);
    gl_Position=projectionMatrix*q;
   }`,
  fragmentShader:`
   varying float intensity;
   void main(){
    gl_FragColor=vec4(1.,.42,.067,intensity*(1.-smoothstep(.19,.5,length(gl_PointCoord-.5))));
   }`
 });
 root.add(new T.Points(geo,mat));
}

export function createRoute(root){
 const mat=materials();
 const gate=entrance(root,mat);
 const rows=Array.from({length:12},(_,i)=>chasm(root,mat,i));
 const arena=forum(root,mat);
 embers(root,mat);
 return function update(travel,t,reduced,lift){
  mat.seconds.value=reduced?0:t;
  // Retain the full route for cockpit turns. The camera frustum
  // handles rear districts; hide distant detail only while inside the
  // ravine, where it is reduced to the haze colour.
  const locked=travel>=0&&travel<515;
  gate.visible=!locked||travel<163;
  arena.visible=!locked||travel>210;
  for(let i=0;i<rows.length;i++){
   const rear=78-i*stratum+travel;
   rows[i].visible=!locked||rear> -520;
  }
 };
}

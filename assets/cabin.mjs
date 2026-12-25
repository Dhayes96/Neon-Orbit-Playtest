const TAU = Math.PI * 2;
const {sin,cos,abs,min,max,pow,exp,PI} = Math;
const mix=(a,b,x)=>a+(b-a)*x;
const clamp=x=>max(0,min(1,x));
const bell=x=>exp(-x*x);
const rgb=c=>[c>>>16,(c>>8)&255,c&255];
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const linear=Array.from({length:256},(_,n)=>n<11?n/3294.6:pow((n/255+.055)/1.055,2.4));
const light=(c,f)=>c.map(v=>linear[max(0,min(255,Math.round(v*f)))]);
const srgb=(c,f)=>light(rgb(c),f);

// One deterministic tiling noise field for the two curved plasma reservoirs.
// Store independently phased channels to advect the bright folds during look.
let field;
function makeField(){
  let s=6189253;
  const table=Float32Array.from({length:256*256},()=>{
    s=(Math.imul(s,1664525)+1013904223)>>>0;
    return s/4294967296-.5;
  });
  const get=(i,j,n)=>table[((i&n)<<8)+(j&n)];
  function noise(u,v,N){
    const i=u|0,j=v|0,n=N-1;
    let x=u-i,y=v-j;
    x=x*x*(3-2*x);y=y*y*(3-2*y);
    return mix(mix(get(i,j,n),get(i+1,j,n),x),
               mix(get(i,j+1,n),get(i+1,j+1,n),x),y);
  }
  const N=128,data=new Uint8Array(N*N*4);
  for(let y=0,i=0;y<N;y++) for(let x=0;x<N;x++){
    for(let c=0;c<2;c++){
      let f=0;
      for(let t=4,a=.6;t<=64;t*=2,a*=.56){
        f+=a*noise(t*(x/N+c*.43),t*(y/N+c*.29),t);
      }
      data[i++]=Math.floor(255*clamp(.5+f));
    }
    data[i++]=Math.floor(255*clamp(.50+noise(x*.5,y*.5,128)));
    data[i++]=255;
  }
  return data;
}
function flowTexture(T){
  if (!field) field=makeField();
  const map=new T.DataTexture(field,128,128);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.minFilter=map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}
function flowMaterial(T){
  return new T.ShaderMaterial({
    name:'Iris • plasma under glass', side:T.DoubleSide, toneMapped:false,
    uniforms:{t:{value:0},paint:{value:0},noiseField:{value:flowTexture(T)}},
    vertexShader:`
      varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
    `,
    fragmentShader:`
      uniform float t,paint;
      uniform sampler2D noiseField;
      varying vec2 v;
      vec2 curl(vec2 p){return texture2D(noiseField,p).xy-.5;}
      void main(){
        vec2 q=vec2(v.x*.85,v.y*.29+.62);
        float s=t*.008;
        vec2 u=q+.42*curl(q*.9+s)+vec2(.12,-s);
        vec2 p=u+.24*curl(1.73*u-s)+.058*curl(4.2*u+2.*s);
        vec2 r=curl(p+u*.6);
        float f=.53+1.42*r.x+.59*r.y+.34*curl(q*.8).y;
        float bands=1.-smoothstep(.0,.035,abs(.38-f));
        float streak=1.-smoothstep(.0,.024,abs(.27+r.y+.30*r.x));
        float shaft=pow(1.-abs(sin(9.*r.y+p.x*3.)),5.);
        float e=clamp(f+.085*bands+.16*streak+.08*shaft,0.,1.);
        vec3 a=mix(vec3(.11,.006,.062),vec3(.64,.005,.34),e*e);
        a=mix(a,vec3(1.,.02,.58),smoothstep(.58,.94,e));
        a+=vec3(.35,.53,.35)*smoothstep(.88,1.22,f);
        a+=vec3(.26,.106,.14)*bands*(.5+r.y);
        float b=min(v.y,1.-v.y);
        a*=.58+.42*smoothstep(.0,.16,b);
        a+=vec3(.89,.055,.43)*exp(-b*19.);
        a+=vec3(.31,.12,.17)*exp(-abs(v.y-.056)*66.);
        if(paint>2.5)a=mix(vec3(.075,.115,.16),vec3(.94,1.,1.),.83*a.r+.55*a.g);
        else if(paint>1.5)a=vec3(.31*a.r+.20*a.g,.23*a.r+.31*a.g,.87*a.r+.45*a.g);
        else if(paint>.5)a=vec3(a.r+.27*a.g,.29*a.r+.46*a.g,.017*a.r+.37*a.g);
        gl_FragColor=vec4(a,1.);
      }`
  });
}

// All distances below are relative to the sill radius. The camera is fixed
// at the origin. The forward tray surface is also used by the DOM projector.
export function cabin(T,w,h,deck){
 const g=new T.Group();g.position.z=2.605;
 const metal={p:[],c:[],i:[]}, plasma={p:[],c:[],i:[]}, lamps={p:[],c:[],i:[]};
 const flow=flowMaterial(T);
 const pos=(r,a,y)=>[r*sin(a),y,-r*cos(a)];
 function loft(buf,n,m,sample){
   for(let i=0;i<=n;i++)for(let j=0;j<m;j++){
     const k=buf.p.length/3,[p,c]=sample(i/n,j);
     buf.p.push(...p);buf.c.push(...c);
     if(i<n&&j<m-1)buf.i.push(k,k+1,k+m,k+1,k+m+1,k+m);
   }
 }
 function ring(profile,start=-PI,span=TAU,n=240){
   loft(metal,n,profile.length,(u,j)=>{
     const a=start+span*u,[r,y,c]=profile[j];
     return [pos(r,a,y),srgb(c,.81+.10*cos(8*a)+.08*cos(41*a))];
   })
 }
 // Continuous triple lip, plasma on a recessed, segmented band.
 ring([[1.02,-.055,0x020008],[1,-.044,0x361332],[.998,-.043,0xff56c0],[.996,-.044,0x962567],[.987,-.045,0x161022],[.977,-.048,0x382638],[.968,-.052,0x090815],[.965,-.054,0x793357],[.96,-.055,0x090612],[.961,-.059,0x140819],[.973,-.06,0x6e174b],[.978,-.061,0x15071b],[.976,-.119,0x140419],[.964,-.12,0x8e2759],[.954,-.121,0x190e21],[.948,-.125,0x51374b],[.933,-.13,0x090914],[.924,-.135,0x090810],[.92,-.139,0x26394b],[.917,-.15,0x081323],[.914,-.17,0x080616],[.90,-.182,0x2c2032],[.893,-.19,0x03030c],[.89,-.233,0x1e1523]]);
 for(let i=0;i<48;i++){
   const a=(i-.5)*TAU/48;
   loft(plasma,12,4,(u,j)=>{
     const f=j/3,k=.73+.27*sin(u*PI)**.5;
     return [pos(.969-.007*sin(f*PI),a+(.012+u*.976)*TAU/48,-.09+(.5-f)*.054*k),[(i+u)*.33,f]];
   });
   for(let k=0;k<5;k++){
     const b=a+.033+k*.014;
     if(i%2===0)loft(lamps,1,2,(u,j)=>[pos(.909,b+.008*u,-.142-.004*j),[i+k*2.71,i%2]]);
     else ring([[.918,-.145,0x341931],[.916,-.147,0x150b1e],[.91,-.171,0x090410],[.91,-.172,0x52243b]],b,.008,1);
   }
 }
 const floor=new T.Mesh(new T.RingGeometry(.035,.94,160,12),new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{t:flow.uniforms.t},
   vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`
   varying vec2 p;uniform float t;
   void main(){
    float d=length(p),a=atan(p.x,p.y),r=abs(d-.654);
    float noise=fract(sin(dot(floor(p*1980.),vec2(17.31,63.31)))*2574.);
    float pulse=.72+.26*sin(1.33*t);
    vec3 c=vec3(.035,.028,.076)+.012*noise;
    c+=vec3(.11,.03,.072)*pow(max(0.,1.-abs(d-.88)*8.),2.);
    c*=.81+.19*cos(24.*a);
    c+=vec3(.052,.04,.07)*smoothstep(.95,1.,cos(d*128.));
    c*=1.-.75*smoothstep(.993,.999,cos(a*20.));
    c+=vec3(.052,.79,1.)*pulse*(.98*(1.-smoothstep(.0006,.003,r))*step(-.89,cos(a*68.))+.28*exp(-122.*r));
    float streak=exp(-38.*abs(p.x));
    c+=vec3(1.,.018,.56)*pulse*(.46*streak+.58*exp(-190.*abs(p.x))+.5*exp(-17.*abs(p.x))*pow(abs(sin(58.*d)),36.));
    c+=vec3(.02,.61,.88)*pow(abs(cos(a*6.+1.57)),48.)*exp(-55.*abs(d-.799))*pulse;
    gl_FragColor=vec4(c,1.);
   }`
 }));
 floor.rotation.x=-PI/2;floor.position.y=-.213;g.add(floor);
 // Side instruments stand proud of the sill. Raised bezels and radial dials.
 function dial(a,r,y,size,main=false){
   const center=pos(r,a,y);
   const profile=[[1.23,-.059,0x060611],[1.23,-.009,0x141327],[1.18,-.006,0x53405b],[1.11,-.005,0x0a1020],[1.09,-.004,0x33fbff],[1.07,-.004,0x13668d],[1.02,-.003,0x17253c],[.97,.001,0x080916],[.88,.003,0x354965],[.78,.004,0x041128],[.72,.004,0x35ffff],[.68,.003,0x037da9],[.65,.002,0x062035],[.47,.002,0x1391ad],[.45,.001,0x032031],[0,0,0x041e30]];
   loft(metal,80,profile.length,(u,j)=>{
     const [d,dy,c]=profile[j],b=u*TAU;
     return [pos(d*size,b,dy).map((v,k)=>v+center[k]),srgb(c,.86+.14*cos(8*b))];
   });
   if(main)return;
   for(let i=0;i<40;i++)loft(lamps,1,2,(u,j)=>{
     let v=pos(size*(.52+j*.12),TAU*(i+.66*u)/40,.005);
     return [v.map((n,k)=>n+center[k]),[i*.54,a>0?1:0]];
   });
 }
 for(const a of [-2.2,-1.5,-.85,.85,1.5,2.2]){
   if(abs(a)>2){
     // Let the aft dials grow out of the sill. Ease the entire casting
     // into the inner wall, without exposed end faces or floating louvers.
     const base=[[.958,-.142,0x090614],[.867,-.112,0x1d2435],[.82,-.11,0x101524],
       [.692,-.118,0x10111e],[.673,-.122,0x302037],[.666,-.124,0x432038],
       [.663,-.127,0x130f20],[.664,-.136,0x0b0b17],[.69,-.15,0x070712],
       [.79,-.177,0x130d1c],[.9,-.19,0x060610]];
     loft(metal,60,base.length,(u,j)=>{
       const x=u*2-1,[r,y,c]=base[j],v=clamp((abs(x)-.42)/.58);
       const k=1-v*v*(3-2*v);
       return [pos(mix(.935,r,k),a+x*.301,mix(-.168,y,k)),srgb(c,.34+.66*k)];
     });
     dial(a,.798,-.103,.098);
     continue;
   }
   // Split the sloped console face around two banks of recessed lenses.
   // Angular boundaries coincide with the original 30-section casting.
   const outer=[.82,-.11,0x111729],inner=[.68,-.12,0x1c1929];
   ring([[.94,-.15,0x030812],[.86,-.113,0x193049],outer],a-.21,.42,30);
   ring([inner,[.66,-.125,0x49384c],[.65,-.126,0x501136],[.65,-.143,0x191b29],[.69,-.151,0x080612],[.73,-.221,0x110c1e]],a-.21,.42,30);
   ring([outer,inner],a-.154,.308,22);
   dial(a,.798,-.103,.098);
   const surface=r=>-.12+(r-.68)/14;
   for(const side of [-1,1]){
     const mid=a+side*.175;
     ring([outer,inner],a+(side>0?.196:-.21),.014,1);
     for(let i=0;i<6;i++){
       const halfPitch=(outer[0]-inner[0])/12,r=inner[0]+(2*i+1)*halfPitch;
       // Concentric chamfered rectangles from panel to rim to dark well.
       const sections=[[.021,halfPitch,0,0x171827],[.019,.009,0,0x171827],
         [.018,.008,0,0x435166],[.017,.0072,-.0004,0x050813],
         [.0155,.0062,-.0007,0x03040c],[.0145,.0047,-.00056,0x112739]];
       const loop=[[-1,-1],[-1/3,-1],[1/3,-1],[1,-1],[1,1],[1/3,1],[-1/3,1],[-1,1],[-1,-1]];
       loft(metal,8,sections.length,(u,j)=>{
         const [x,z]=loop[u*8],[w,d,h,col]=sections[j];
         const rad=r+z*d;
         return [pos(rad,mid+x*w,surface(rad)+h),srgb(col,.88+.1*z)];
       });
       loft(lamps,3,2,(u,j)=>{
         const rad=r+(2*j-1)*.0047;
         return [pos(rad,mid+(2*u-1)*.0145,surface(rad)-.00056),[i*6+a,i%4===1?1:0]];
       });
     }
   }
 }
 const {width,height,top,point}=deck;
 // Projective fascia recessed between the inner and outer rims.
 for(const s of [-1,1]){
   const lip=[[0,0x161b2e],[2,0x6692a1],[4,0x102338],[8,0x1d2137],[10,0x472141],[11,0xff3a9e],[13,0x210e28],[20,0x0e0b1c],[29,0x030413]];
   loft(metal,24,lip.length,(v,j)=>{
     const [x,c]=lip[j],p=point(s*(width/2+x),v*height);
     p[1]-=j>5?(j-5)*.009:0;
     return [p,srgb(c,.8+.15*cos(v*9))];
   });
 }
 for(const v of [0,height]){
   const edge=[[0,0x16182a],[2,0x637387],[5,0x171629],[9,0x070714],[12,0x39233b],[16,0x070712],[19,0x03030a]];
   loft(metal,40,edge.length,(u,j)=>{
     const [e,c]=edge[j],p=point((u-.5)*(width+26),v+(v?e:-e));p[1]-=j>3?(j-3)*.008:0;
     return [p,srgb(c,.65+.3*cos(13*u))];
   });
 }
 const base=point(0,0),r=-base[2]+.06,sy=(.5-top/h+.013)*r/1.3025;
 const rim=min(.092,.201*w/h);
 dial(0,r,sy,rim,true);
 // Cast, tapered supports curve out from the illuminated well.
 for(const side of [-1,1]){
   const profile=[[0,0x361a39],[.08,0x44d0de],[.14,0x294e69],[.23,0x182438],[.61,0x0b0c1a],[.86,0x21182d],[1,0x493248]];
   loft(metal,40,profile.length,(u,j)=>{
     const [v,col]=profile[j],dy=rim*(.36*u*u+.06-.18*v*(1-u));
     return [[side*rim*(.73+u*.99),sy+dy,-r+(.28-u*.19)*rim],srgb(col,1-.5*u)];
   });
 }
 const signals=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:flow.uniforms.t},
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v;uniform float t;void main(){float on=.19+.81*smoothstep(-.3,.25,sin(t*(1.3+.4*cos(v.x))+v.x*6.3));gl_FragColor=vec4(mix(vec3(.15,1.,1.),vec3(1.,.16,.61),v.y)*on,1.);}'});
 for(const [buf,mat] of [[metal,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})],[plasma,flow],[lamps,signals]]){
   const geo=new T.BufferGeometry(),color=buf===metal;
   geo.setAttribute('position',new T.Float32BufferAttribute(buf.p,3));
   geo.setAttribute(color?'color':'uv',new T.Float32BufferAttribute(buf.c,color?3:2));
   geo.setIndex(buf.i);g.add(new T.Mesh(geo,mat));
 }
 // Unbroken hemisphere, no posts or opaque panels. A faint reflection
 // of the rim falls away towards the zenith.
 const glass=new T.Mesh(new T.SphereGeometry(1,120,44,0,TAU,0,PI/2),
   new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 p;void main(){float g=exp(-43.*p.y)+.36*exp(-350.*abs(p.y-.014));gl_FragColor=vec4(.32,.083,.33,.43*g+.008);}'}));
 glass.position.y=-.044;g.add(glass);
 g.userData.update=t=>flow.uniforms.t.value=t;
 g.userData.paint=id=>flow.uniforms.paint.value=({hellgrid:1,voidblack:2,whitegrid:3})[id]||0;
 return g;
}

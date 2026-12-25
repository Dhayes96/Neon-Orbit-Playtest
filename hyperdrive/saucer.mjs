// The craft. One turned hull of polished plates with light in its seams, a
// drive ring that floats clear of the rim, a glass dome you can see into and
// the field it hangs in. Geometry and materials are shared by every stage the
// craft is seen on; whoever draws it next sets the state first.
import * as T from './vendor/three.module.min.js';
const TAU=Math.PI*2,{sin,cos,min,max,PI}=Math;
const clamp=x=>min(1,max(0,x));

// Turned metal: fine rings, a few scratches. Tiled, mipmapped, one channel.
function grainMap(){
 const n=256,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d',{willReadFrequently:true}),img=g.createImageData(n,n);
 let s=753;const r=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
 const row=Float32Array.from({length:n},()=>(r()-.5));
 for(let y=0;y<n;y++){let q=0;for(let x=0;x<n;x++){q+=((r()-.5)-q)*.18;const v=150+row[y]*34+q*46+(r()-.5)*16,k=4*(y*n+x);img.data[k]=img.data[k+1]=img.data[k+2]=v;img.data[k+3]=255}}
 g.putImageData(img,0,0);g.globalAlpha=.22;for(let i=0;i<46;i++){g.strokeStyle=r()<.5?'#fff':'#333';g.lineWidth=.6;const x=r()*n,y=r()*n,l=10+r()*60;g.beginPath();g.moveTo(x,y);g.lineTo(x+l,y+(r()-.5)*7);g.stroke()}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
const COMMON=`
 uniform sampler2D grain;uniform float t,beat,drive,reduced;uniform vec3 plasma;
 const float TAU=6.2831853;
 float lobe(vec3 r,vec3 d,float k){return pow(max(dot(r,normalize(d)),0.),k);}
 float hash(float x){return fract(sin(x*91.37+7.1)*43758.5453);}
 // What polished metal sees up here: a night sky, a low bright horizon, two
 // long gantry lights and the ground glow.
 vec3 surround(vec3 r){
  float y=r.y;
  vec3 c=mix(vec3(.010,.008,.016),vec3(.026,.036,.074),smoothstep(-.55,.65,y));
  c+=vec3(.085,.115,.190)*exp(-pow((y-.10)*5.2,2.));
  c+=vec3(.30,.37,.56)*exp(-pow((y-.52)*10.,2.))*(.18+.82*smoothstep(-.1,.9,r.x*-.7-r.z*.4));
  c+=vec3(.30,.19,.12)*exp(-pow((y+.13)*7.,2.))*smoothstep(.0,.9,r.x);
  c+=vec3(1.9,2.0,2.4)*lobe(r,vec3(-.54,.72,-.42),90.)+vec3(1.5,1.3,1.5)*lobe(r,vec3(.52,.55,.42),130.);
  return c;
 }`;
// ------------------------------------------------------------------ the hull
// [radius, height, zone]. 0 belly, 1 lower shell, 2 the trench, 3 outer plates,
// 4 a step, 5 inner plates, 6 the collar, 7 the drive well.
const HULL=[[0,-.372,7],[.15,-.372,7],[.285,-.376,7],[.300,-.420,4],[.335,-.448,4],[.405,-.448,4],[.425,-.424,4],[.60,-.422,0],[.615,-.440,4],[.70,-.440,4],[.715,-.420,4],
 [.96,-.402,1],[1.19,-.352,1],[1.215,-.352,4],[1.232,-.318,4],[1.33,-.268,1],[1.455,-.165,1],[1.535,-.082,1],[1.560,-.058,4],[1.556,-.046,4],[1.492,-.040,2],[1.486,.012,2],[1.494,.024,2],[1.566,.026,4],[1.590,.036,4],[1.588,.050,4],
 [1.50,.094,3],[1.31,.180,3],[1.300,.181,4],[1.288,.204,4],[1.276,.208,4],[1.05,.296,5],[1.035,.297,4],[1.024,.322,4],[1.010,.327,4],[.90,.348,6],[.872,.352,6],[.862,.374,4],[.826,.390,4],[.786,.388,4],[.770,.372,4],[.752,.366,4]];
function hullMesh(){
 // every ring is doubled where the zone or the slope breaks, so edges stay crisp
 const S=144,pos=[],nor=[],zone=[],uv=[],idx=[];
 for(let i=0;i<HULL.length-1;i++){
  const a=HULL[i],b=HULL[i+1],at=k=>{const p=HULL[max(0,k-1)],q=HULL[min(HULL.length-1,k+1)];return [q[1]-p[1],-(q[0]-p[0])]};
  const face=[b[1]-a[1],-(b[0]-a[0])],fl=Math.hypot(...face)||1,z=max(a[2]===4?-1:a[2],b[2]===4?-1:b[2],a[2]===4&&b[2]===4?4:-1);
  const bend=(k)=>{const q=at(k),l=Math.hypot(...q)||1,d=(q[0]*face[0]+q[1]*face[1])/l/fl;return d>.93&&z!==4?[q[0]/l,q[1]/l]:[face[0]/fl,face[1]/fl]},na=bend(i),nb=bend(i+1),k0=pos.length/3;
  for(let j=0;j<=S;j++){const u=j/S*TAU,s=sin(u),c=cos(u);for(const [p,n,v]of[[a,na,0],[b,nb,1]]){pos.push(p[0]*s,p[1],p[0]*c);nor.push(n[0]*s,n[1],n[0]*c);zone.push(z);uv.push(j/S*8,(p[0]*1.7+p[1]*1.3))}
   if(j<S){const k=k0+j*2;idx.push(k,k+2,k+1,k+1,k+2,k+3)}}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('zone',new T.Float32BufferAttribute(zone,1));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g;
}
const HULLV=`attribute float zone;varying float z;varying vec3 p,n,e;varying vec2 q;uniform vec3 eye;
 void main(){z=zone;p=position;n=normal;e=eye-position;q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const HULLF=`varying float z;varying vec3 p,n,e;varying vec2 q;uniform mat3 turn;${COMMON}
 void main(){
  float Z=floor(z+.5),r=length(p.xz),a=atan(p.x,p.z);vec3 N=normalize(n),V=normalize(e);
  vec3 tang=normalize(vec3(p.z,0.,-p.x)),out_=normalize(vec3(p.x,0.,p.z)+1e-5);
  float g=texture2D(grain,q*vec2(1.,3.)).r,fine=texture2D(grain,q.yx*vec2(5.,2.)).r;
  // plates: how many round the hull at this height, and how far to the seam
  float plates=Z==3.?18.:Z==5.?12.:Z==1.?24.:Z==6.?36.:0.,w=a/TAU*plates+(Z==5.?.5:0.),cell=floor(w),f=fract(w)-.5;
  float edge=plates>0.?(.5-abs(f))*TAU*r/plates:1.,px=max(fwidth(edge),.0012),sg=sign(f);
  float seam=plates>0.?1.-smoothstep(.006,.006+px*1.3,edge):0.,lipk=plates>0.?smoothstep(.030,.010,edge)*(1.-seam):0.;
  N=normalize(N+tang*sg*lipk*.42);
  vec3 W=normalize(turn*N),VW=normalize(turn*V),R=reflect(-VW,W),TW=normalize(turn*tang);
  float fres=pow(1.-clamp(dot(N,V),0.,1.),4.);
  float tone=plates>0.?.66+.50*hash(cell+Z*7.):.85;
  // turned metal: reflections smear away from the grain, in a fan from the hub
  vec3 c=vec3(0.);float tot=0.;for(int i=-2;i<=2;i++){float k=float(i)*.17;vec3 b=normalize(W+normalize(cross(TW,W))*k*.55+TW*k*.10);float m=1.-abs(k)*1.6;c+=surround(reflect(-VW,b))*m;tot+=m;}c/=tot;
  vec3 metal=vec3(.72,.77,.90);if(Z==5.)metal=vec3(.52,.56,.68);if(Z==1.||Z==0.)metal=vec3(.34,.37,.47);if(Z==4.)metal=vec3(.60,.65,.78);if(Z==6.)metal=vec3(.22,.24,.32);
  vec3 sunL=normalize(vec3(-.5,.75,-.72)),fill=normalize(vec3(.60,.25,.72));
  vec3 H=normalize(sunL+VW),H2=normalize(fill+VW);float th=dot(TW,H),th2=dot(TW,H2);
  float fan=pow(max(0.,1.-th*th),70.)*max(0.,dot(W,sunL))+.5*pow(max(0.,1.-th2*th2),46.)*max(0.,dot(W,fill));
  c=c*metal*tone*(.55+.9*g)+metal*(vec3(.92,.80,.66)*max(0.,dot(W,sunL))*.17+vec3(.30,.42,.66)*max(0.,dot(W,fill))*.12)*tone*(.7+.6*g);
  c+=vec3(1.25,1.20,1.24)*fan*(.30+.85*fine)*metal*.50+vec3(.16,.24,.42)*fres*.55;c*=mix(.80,1.,smoothstep(.0,.55,dot(N,V)));
  if(Z==4.)c+=vec3(.55,.62,.78)*pow(max(0.,dot(W,sunL)),9.);
  // machining: rivets by the seams, a hatch here and there
  if(Z==3.||Z==5.){vec2 h=vec2(edge-.040,(fract(r*7.6)-.5)/7.6);float d=length(h);c*=1.-.55*(1.-smoothstep(.0062,.0062+px,d));c+=.10*(1.-smoothstep(.003,.003+px,length(h-vec2(-.002,.003))));
   if(Z==3.&&hash(cell+3.)>.62){vec2 b=abs(vec2(f*TAU*r/plates,r-1.405))-vec2(.085,.035);float o=abs(max(b.x,b.y));c*=1.-.5*(1.-smoothstep(.002,.003+px,o));}}
  // light in the seams, running out to the rim
  float run=fract(r*1.35-t*(.30+.55*drive)+hash(cell+Z)*3.);float pulse=exp(-run*5.5)+.55*beat;vec3 cyan=vec3(.10,.78,1.),vio=vec3(.50,.20,1.);
  if(Z==3.||Z==5.){c*=1.-.86*seam;c+=mix(vio,cyan,smoothstep(.95,1.5,r))*seam*(.55+2.6*pulse)*(Z==5.?.7:1.);c+=mix(vio,cyan,smoothstep(.95,1.5,r))*exp(-edge*46.)*(.05+.30*pulse)*(1.-seam);}
  if(Z==1.)c*=1.-.8*seam;
  // the collar: ports round the seat of the dome
  if(Z==6.){vec2 b=abs(vec2(f*TAU*r/plates,r-.886))-vec2(.040,.0075);float d=max(b.x,b.y),on=1.-smoothstep(0.,.004+px,d);float live=.55+.45*hash(cell+floor(t*.7+hash(cell)*9.));c=mix(c,plasma*(1.5*live)+vec3(.35)*live,on);c+=plasma*exp(-max(d,0.)*60.)*.42*live;}
  // the trench: lamps that chase round the rim
  if(Z==2.){float M=48.,u=a/TAU*M,cl=floor(u);vec2 d=vec2((fract(u)-.5)*TAU*1.49/M,p.y+.008);float lamp=1.-smoothstep(.016,.024+px,length(d*vec2(1.,.86)));
   float chase=pow(.5+.5*cos(cl/M*TAU*3.-t*(2.2+2.*drive)),7.)+.75*pow(.5+.5*cos(cl/M*TAU*2.+t*1.3),16.);float on=.14+1.15*chase+.9*beat;
   c=vec3(.006,.008,.014)+cyan*.10*(.4+on);c+=(cyan*1.5+vec3(.45))*lamp*on+cyan*exp(-length(d)*46.)*.8*on;}
  if(Z==1.&&r>1.42)c+=cyan*.10*smoothstep(1.42,1.55,r);
  // three lenses aft, on the lower shell
  if(p.y<-.055&&p.z>.60&&Z==1.){float side=step(.31,abs(p.x));vec2 ax=vec2(sign(p.x)*.424*side,mix(1.,.906,side));vec2 l=vec2(dot(p.xz,vec2(ax.y,-ax.x)),(p.y+.205)*1.25);float d=length(l),aa=min(.024,fwidth(d)*.6);
   c+=vec3(0.,.066,.092)*exp(-d*5.);c=mix(c,vec3(.006,.009,.015),1.-smoothstep(.159-aa,.16+aa,d));c+=vec3(.10,.15,.22)*exp(-abs(d-.150)*150.);
   vec3 L=vec3(0.,.40,.56)+vec3(.10,1.25,1.45)*exp(-d*d*190.)+vec3(.05,.43,.76)*exp(-abs(d-.108)*170.);L*=.85+.15*sin(atan(l.y,l.x)*18.);c=mix(c,L,1.-smoothstep(.118-aa,.119+aa,d));}
  // the well the field comes out of: counter-turning vanes over a bright iris
  if(Z==7.||Z==0.){float k1=smoothstep(.45,.5,abs(fract(a/TAU*9.+t*.35*(1.-reduced))-.5)*2.*.9),k2=smoothstep(.3,.36,abs(fract(a/TAU*14.-t*.22*(1.-reduced))-.5)*2.);
   if(Z==7.){vec3 L=vec3(.02,.05,.10)+cyan*(1.4*exp(-r*7.)+.5*exp(-abs(r-.235)*60.))+vec3(1.3,1.5,1.6)*exp(-r*r*190.);L*=.55+.45*k1;L+=vio*.5*exp(-abs(r-.17)*50.)*k2;c=L*(1.+.7*beat);}
   else c+=cyan*.65*k2*exp(-abs(r-.52)*42.)*(1.+beat)+vio*.25*exp(-abs(r-.52)*12.);}
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
// ------------------------------------------------------------------ the dome
// Solid glass to the depth buffer; what is behind it is traced from the eye:
// the plasma ring of the cabin, its lit floor and whoever is flying.
const DOMEF=`varying vec3 p,n,e;uniform mat3 turn;${COMMON}
 float ball(vec3 o,vec3 d,vec3 c,vec3 s,out vec3 nn){vec3 O=(o-c)/s,D=d/s;float a=dot(D,D),b=dot(O,D),h=b*b-a*(dot(O,O)-1.);if(h<0.)return -1.;float k=(-b-sqrt(h))/a;nn=normalize((O+D*k)/s);return k;}
 void main(){
  vec3 N=normalize(n),V=normalize(e);vec3 W=normalize(turn*N),VW=normalize(turn*V),R=reflect(-VW,W);float f=1.-clamp(dot(N,V),0.,1.);
  vec3 d=refract(-V,N,.90),o=p;if(dot(d,d)<.1)d=-V;
  // the cabin behind the glass
  vec3 c=vec3(.010,.004,.020);float kf=d.y<-.001?(.372-o.y)/d.y:1e3;vec2 xz=o.xz+d.xz*kf;float rf=length(xz);
  if(kf<9.&&rf<.70){c=vec3(.010,.008,.022)+vec3(.03,.55,.80)*exp(-abs(rf-.40)*60.)*.60+plasma*.10*smoothstep(.36,.70,rf);}
  // far wall: ray against the ring of plasma tubes
  {float A=dot(d.xz,d.xz),B=dot(o.xz,d.xz),C=dot(o.xz,o.xz)-.49;float h=B*B-A*C;if(h>0.){float k=(-B+sqrt(h))/A;vec3 s=o+d*k;if(k<kf||rf>.70){float an=atan(s.x,s.z);float band=exp(-pow((s.y-.425)/.026,2.));float cells=smoothstep(.02,.09,abs(fract(an/TAU*24.)-.5)*2.*-1.+1.);float flow=.62+.38*sin(an*9.+t*1.1)*sin(an*5.-t*.7);c+=plasma*(1.55*band*cells*flow+.055*exp(-abs(s.y-.425)*15.))+vec3(.5,.25,.4)*band*cells*pow(flow,6.);}}}
  // the pilot, against that light: a wide skull, a narrow jaw, a high-backed seat
  vec3 m;float best=1e3;vec3 mn=vec3(0.);float eyes=0.,body=0.;vec3 look=vec3(.018*sin(t*.7),.590,-.030);
  float k=ball(o,d,look,vec3(.104,.088,.112),m);if(k>0.&&k<best){best=k;mn=m;vec3 h=o+d*k-look;eyes=(1.-smoothstep(.026,.031,length((h-vec3(.046*sign(h.x),-.034,-.090))*vec3(.78,1.3,.7))))*step(h.z,0.);}
  k=ball(o,d,look+vec3(0.,-.070,-.022),vec3(.058,.062,.066),m);if(k>0.&&k<best){best=k;mn=m;eyes=0.;}
  k=ball(o,d,vec3(0.,.440,.0),vec3(.128,.062,.070),m);if(k>0.&&k<best){best=k;mn=m;eyes=0.;}
  k=ball(o,d,vec3(0.,.440,.112),vec3(.112,.130,.030),m);if(k>0.&&k<best){best=k;mn=m;eyes=0.;body=1.;}
  if(best<kf&&best<1e2){float rim=pow(1.-abs(dot(mn,-d)),2.6);c=vec3(.0015,.001,.003)+plasma*rim*(body>.5?.30:.60)+vec3(.02,.22,.34)*pow(max(0.,-mn.y*.6+.25),2.)*.30;c=mix(c,vec3(.45,.85,.95),eyes*.8);}
 c*=vec3(.86,.72,1.04);
  // the glass itself: the violet it always had
  float sky=smoothstep(-.26,.68,R.y);
  c+=mix(vec3(.002,.0004,.006),vec3(.008,.0015,.034),sky)+vec3(.022,.004,.070)*smoothstep(.55,1.,R.y);
  c+=vec3(.24,.036,.70)*pow(f,3.3)+vec3(.055,.012,.17)*pow(f,1.5)*.55;
  c+=vec3(2.6,.9,5.)*lobe(R,vec3(-.54,.72,-.42),106.)+vec3(2.4,1.95,3.4)*lobe(R,vec3(-.54,.72,-.42),318.)+vec3(3.7,1.9,3.8)*lobe(R,vec3(.36,.65,.41),395.);
  float win=(1.-smoothstep(.030,.055,abs(R.x+.62)))*(1.-smoothstep(.20,.30,abs(R.y-.36)))+.5*(1.-smoothstep(.018,.034,abs(R.x+.50)))*(1.-smoothstep(.18,.26,abs(R.y-.36)));c+=vec3(.50,.36,.95)*win*.55;
  float seat=smoothstep(.41,.372,p.y);c+=plasma*.9*seat*(.6+.4*sin(atan(p.x,p.z)*36.));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
// ------------------------------------------------------------- the drive ring
// Three arcs that touch nothing. They turn against the hull and lag its banks.
function ringMesh(){
 const pos=[],nor=[],zone=[],idx=[],prof=[[1.700,-.034],[1.716,-.052],[1.838,-.040],[1.862,-.016],[1.862,.006],[1.838,.030],[1.716,.040],[1.700,.022]],n=26;
 const quad=(P,N,z)=>{const k=pos.length/3;for(let i=0;i<4;i++){pos.push(...P[i]);nor.push(...(Array.isArray(N[0])?N[i]:N));zone.push(z)}idx.push(k,k+1,k+2,k,k+2,k+3)};
 const at=(r,y,a)=>[r*sin(a),y,r*cos(a)];
 for(let s=0;s<3;s++){const a0=s*TAU/3+.13,a1=(s+1)*TAU/3-.13;
  for(let j=0;j<n;j++){const a=a0+(a1-a0)*j/n,b=a0+(a1-a0)*(j+1)/n;for(let i=0;i<8;i++){const p=prof[i],q=prof[(i+1)%8],d=[q[1]-p[1],p[0]-q[0]],l=Math.hypot(...d),m=[-d[0]/l*-1,-d[1]/l*-1];const N=u=>[m[0]*sin(u),m[1],m[0]*cos(u)];quad([at(...p,a),at(...p,b),at(...q,b),at(...q,a)],[N(a),N(b),N(b),N(a)],i===7?1:i===2||i===3||i===4?2:0)}}
  for(const [a,sg]of[[a0,-1],[a1,1]]){const N=[cos(a)*sg,0,-sin(a)*sg];for(let i=1;i<7;i++){const t=[prof[0],prof[i],prof[i+1]].map(q=>at(...q,a));quad(sg>0?[t[0],t[2],t[1],t[0]]:[t[0],t[1],t[2],t[0]],N,3)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('zone',new T.Float32BufferAttribute(zone,1));g.setIndex(idx);return g;
}
const RINGF=`varying float z;varying vec3 p,n,e;uniform mat3 turn;${COMMON}
 void main(){float Z=floor(z+.5),r=length(p.xz),a=atan(p.x,p.z);vec3 N=normalize(n),V=normalize(e),W=normalize(turn*N),VW=normalize(turn*V);
  float u=a/TAU*18.,f=(.5-abs(fract(u)-.5))*TAU*r/18.,px=max(fwidth(f),.0015),gap=Z<.5?1.-smoothstep(.0045,.0045+px,f):0.,cut=Z<.5?1.-smoothstep(.0035,.0045+px,abs(r-1.795)):0.;
  vec3 c=surround(reflect(-VW,W))*vec3(.40,.43,.56)*(.62+.6*hash(floor(u)));c+=vec3(.9,.8,.7)*.045*max(0.,dot(W,normalize(vec3(-.5,.75,-.72))));c+=vec3(.9,.95,1.1)*pow(max(0.,dot(reflect(-VW,W),normalize(vec3(-.5,.6,-.5)))),30.)*.42;c+=vec3(.22,.30,.46)*pow(1.-abs(dot(N,V)),3.)*.5;c*=1.-.85*max(gap,cut);
  vec3 cyan=vec3(.10,.78,1.),vio=vec3(.50,.20,1.);float arc=mod(a+TAU,TAU/3.)/(TAU/3.);
  if(Z==1.)c+=mix(cyan,vio,.35+.35*sin(a*3.+t*2.))*(1.1+.9*beat)*(.65+.35*sin(a*40.-t*9.));
  if(Z==2.){float l=1.-smoothstep(.0035,.0060+fwidth(p.y),abs(p.y+.005));c+=cyan*l*(.25+1.4*pow(.5+.5*cos(a*6.+t*3.4),6.)+beat);}
  if(Z<.5)c+=cyan*cut*(.35+2.2*pow(.5+.5*cos(a*3.-t*2.6),9.)+1.2*beat);
  if(Z==3.){vec2 b=vec2(abs(r-1.78)-.052,abs(p.y+.006)-.018);float d=max(b.x,b.y);c=mix(c*.6,cyan*1.0+vec3(.12),1.-smoothstep(-.004,.004+px,d));}
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
// ---------------------------------------------------------------- the field
// What holds it up. Cold vapour drawn off the rim curls out and under, arcs
// crawl across the gap to the ring, and slow ripples leave the well below.
const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float vn(vec2 p,float w){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=vec2(mod(i.x,w),i.y),b=vec2(mod(i.x+1.,w),i.y);return mix(mix(h2(a),h2(b),f.x),mix(h2(a+vec2(0,1)),h2(b+vec2(0,1)),f.x),f.y);}`;
function shell(prof,S=72){
 const pos=[],nor=[],uv=[],idx=[],n=prof.length;
 for(let i=0;i<n;i++){const a=prof[max(0,i-1)],b=prof[min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,m=[(b[1]-a[1])/l,-(b[0]-a[0])/l];for(let j=0;j<=S;j++){const u=j/S*TAU;pos.push(prof[i][0]*sin(u),prof[i][1],prof[i][0]*cos(u));nor.push(m[0]*sin(u),m[1],m[0]*cos(u));uv.push(j/S,i/(n-1));if(i<n-1&&j<S){const k=i*(S+1)+j;idx.push(k,k+1,k+S+1,k+1,k+S+2,k+S+1)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g;
}
const FIELDV='varying vec2 q;varying vec3 nn,vv;void main(){q=uv;vec4 m=modelViewMatrix*vec4(position,1.);nn=normalMatrix*normal;vv=-m.xyz;gl_Position=projectionMatrix*m;}';
const glowing=(fragmentShader,uniforms,vertexShader=FIELDV)=>new T.ShaderMaterial({vertexShader,fragmentShader:NOISE+fragmentShader,uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor});
const VAPOUR=`varying vec2 q;varying vec3 nn,vv;uniform float t,drive,beat,k,way;uniform vec3 plasma;
 void main(){float v=q.y,face=abs(dot(normalize(nn),normalize(vv)));float a=q.x*9.+way*t*.16,run=v*2.6-t*(.34+.30*drive);
  float w=vn(vec2(a*1.+run*.4,run),9.);float n=vn(vec2(a+w*1.6,run*1.3+w),9.)*.55+vn(vec2(a*2.+w*2.,run*2.4),18.)*.30+vn(vec2(a*4.,run*5.),36.)*.17;
  float d=smoothstep(.40+.20*v,.86,n)*smoothstep(0.,.07,v)*pow(1.-v,1.25)*smoothstep(.02,.42,face);d*=k*(.95+.55*beat);
  vec3 c=mix(vec3(.60,.95,1.),mix(vec3(.26,.45,1.),plasma,.30),smoothstep(.05,.75,v));gl_FragColor=vec4(c*d,d*.34);}`;
const ARCS=`varying vec2 q;uniform float t,beat,k;
 void main(){float s=floor(t*11.),v=q.y-.5,live=0.;vec3 c=vec3(0.);for(int i=0;i<4;i++){float j=float(i),at=h2(vec2(j*3.1,floor(t*(1.6+j*.35)+j*.5))),d=abs(fract(q.x-at+.5)-.5);float w=.045+.045*h2(vec2(j,s*.37)),on=smoothstep(w,w*.35,d)*step(.22,h2(vec2(j*7.7,s)));
   float path=(vn(vec2(q.x*150.,s+j*9.),400.)-.5)*.75+(vn(vec2(q.x*420.,s*1.7+j),900.)-.5)*.32;float l=abs(v-path*.75);live+=on*(exp(-l*34.)*1.3+exp(-l*8.)*.30);}
  c=vec3(.42,.86,1.)*live+vec3(.9)*pow(live,3.)*.5;gl_FragColor=vec4(c*k,0.);}`;
const RIPPLE=`varying vec2 q;varying vec3 nn,vv;uniform float t,drive,beat,k;uniform vec3 plasma;
 void main(){float v=q.y,w=fract(v*2.4-t*.42),l=exp(-pow((w-.5)*7.,2.));float a=vn(vec2(q.x*14.+t*.3,v*3.-t*.5),14.);float d=(.55*l*(.45+a)+.30*exp(-v*4.5))*pow(1.-v,1.6)*smoothstep(0.,.05,v)*k*(1.+beat);
  vec3 c=mix(vec3(.20,.85,1.),vec3(.45,.22,1.),v);gl_FragColor=vec4(c*d,0.);}`;
// Steam: soft cold billows that spill over the rim, sink, curl under and thin out. One draw; the
// puffs carry their own lives, so nothing is moved by hand. In flight they are torn away aft.
const PUFFS=44,MOTES=38;
function crowd(n,seed){
 const g=new T.InstancedBufferGeometry(),s=new Float32Array(n*4);let k=seed;const r=()=>{k=(k*16807)%2147483647;return k/2147483647};
 for(let i=0;i<n;i++)s.set([(i*.7548777+.02*r())%1,(i*.5698403+.02*r())%1,.75+.5*r(),r()],i*4)      // any first part of the crowd is spread as evenly as all of it;
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('s',new T.InstancedBufferAttribute(s,4));g.instanceCount=n;return g;
}
const blown=`mat3(viewMatrix)*aft*size*drive*(1.-still)`;
const STEAMV=`attribute vec4 s;varying vec2 q,o,h;varying vec3 w;uniform float t,drive,still,beat;uniform vec3 aft;
 void main(){float u=fract(s.x+t*.17*s.z),a=s.y*6.2831853+t*.16+u*(.5+.5*s.w),r=1.40+.50*sin(u*2.5)+.12*(s.w-.5),y=-.10-.98*pow(u,1.35)+.10*sin(u*3.14);
  vec4 m=modelViewMatrix*vec4(r*sin(a),y,r*cos(a),1.);float size=length(modelViewMatrix[0].xyz);m.xyz+=${blown}*u*(.6+2.6*u);
  float g=(.19+.66*pow(u,.8))*(.75+.5*s.w)*size,f=s.w*6.28+t*.35*(s.w-.5)+u*1.2;q=position.xy;o=vec2(q.x*cos(f)-q.y*sin(f),q.x*sin(f)+q.y*cos(f))*1.55+s.w*31.;h=vec2(-sin(f),cos(f))*.24;
  m.xy+=q*g;w=vec3(u,smoothstep(0.,.10,u)*pow(1.-u,1.15)*(.74+.26*step(0.,-cos(a))),s.w);gl_Position=projectionMatrix*m;}`;
// each billow is lit by the ring it came off: bright where it faces up, dusk underneath
const STEAM=`varying vec2 q,o,h;varying vec3 w;uniform float t,drive,beat,k;uniform vec3 plasma;
 float bil(vec2 p){return vn(p+vec2(0.,t*.10),64.)*.60+vn(p*2.1-vec2(t*.13,0.),64.)*.28;}
 void main(){float d=length(q),e=1.-smoothstep(.60,1.,d);if(e<=0.)discard;float n0=bil(o),n=n0+vn(o*4.7+vec2(t*.2,3.),64.)*.15,b=smoothstep(.96,.16,d+(n-.52)*1.35)*e;if(b<.004)discard;
  float lit=clamp(.46+(n0-bil(o+h))*2.6+.30*q.y,0.,1.25);vec3 cold=mix(vec3(.70,.96,1.),vec3(.40,.60,1.),smoothstep(.10,.70,w.x)),dusk=mix(vec3(.05,.16,.34),plasma*.22+vec3(.06,.04,.24),smoothstep(.15,.9,w.x));
  vec3 c=mix(dusk,cold,lit*(1.-.45*w.x))*(1.+.55*beat*(1.-w.x));b*=w.y*k;gl_FragColor=vec4(c*b,b*.52);}`;
// What the field picks up: dust and grit that ought to be on the ground, on its way up.
const MOTEV=`attribute vec4 s;varying vec2 q;varying vec3 w;uniform float t,drive,still;uniform vec3 aft;
 void main(){float u=fract(s.x+t*(.10+.09*s.w)),a=s.y*6.2831853+t*(.22+.2*s.z)+u*2.4,r=mix(2.05,1.28,u*u*(3.-2.*u))*(.55+.5*fract(s.w*7.3)),y=mix(-2.05,-.30,u);
  vec4 m=modelViewMatrix*vec4(r*sin(a),y,r*cos(a),1.);float size=length(modelViewMatrix[0].xyz);m.xyz+=${blown}*u*2.2;
  q=position.xy;float g=(.016+.026*fract(s.w*3.7))*size;m.xy+=q*vec2(1.,1.+1.6*(1.-u))*g;w=vec3(u,sin(u*3.14159)*(.55+.45*sin(t*(3.+5.*s.w)+s.x*40.)),s.w);gl_Position=projectionMatrix*m;}`;
const MOTE=`varying vec2 q;varying vec3 w;uniform float beat,k;uniform vec3 plasma;
 void main(){float d=length(q),b=(exp(-d*d*9.)*1.4+.5*(1.-smoothstep(0.,1.,d)))*max(0.,w.y)*k*(1.+.6*beat)*(1.-smoothstep(.85,1.,d));vec3 c=mix(vec3(.36,.86,1.),plasma*.8+vec3(.15,.12,.5),step(.72,w.z));gl_FragColor=vec4((c+vec3(.5)*exp(-d*d*22.))*b,0.);}`;
// The three wakes aft. They fold away when the craft holds its ground.
function wakes(U){
 const mesh=new T.BufferGeometry(),pos=[],uv=[],indices=[],kind=[];
 for(const side of[-1,0,1]){const x=.424*side,z=Math.sqrt(1-x*x);for(const trace of[0,1]){const k=kind.length;indices.push(k,k+1,k+2,k,k+2,k+3);for(const [u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(x*1.439,-.205,z*1.439);uv.push(u,v);kind.push(trace)}}}
 mesh.setIndex(indices);mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3));mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh.setAttribute('trace',new T.Float32BufferAttribute(kind,1));
 return new T.Mesh(mesh,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,toneMapped:false,uniforms:U,
  vertexShader:`uniform vec3 aft;uniform float drive,reduced,still;attribute float trace;varying float ribbon,alpha;varying vec2 coord;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);float size=length(modelViewMatrix[0].xyz);coord=uv;ribbon=trace;alpha=1.;
    if(trace>.5){vec3 dir=mat3(viewMatrix)*aft;vec2 tangent=dir.xy+dir.z*p.xy/max(.1,-p.z);float mag=length(tangent);vec2 normal=vec2(-tangent.y,tangent.x)/max(mag,.0001);
     float run=min(size*(1.65+1.08*drive),max(0.,-p.z)*.235),t=.5+.5*uv.y;p.xyz+=dir*t*run*(1.-reduced*.65);p.xy+=normal*size*uv.x*(.115-.05*t);alpha=(.41+.59*drive)*(1.-reduced*.67)*smoothstep(.018,.094,mag)*(1.-still);}
    else p.xy+=uv*vec2(.32,.255)*size;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying float ribbon,alpha;varying vec2 coord;uniform float t;
   void main(){if(ribbon>.5){float u=.5+.5*coord.y,d=abs(coord.x);float core=exp(-d*d*26.),sleeve=exp(-d*d*4.5)*(.75+.25*sin(u*26.-t*30.));float fall=pow(1.-u,1.5);vec3 c=mix(vec3(.30,.95,1.),vec3(.16,.28,1.),u);gl_FragColor=vec4(c,alpha*fall*(core*.75+sleeve*.34));}
    else{float k=1.-smoothstep(0.,1.,length(coord));gl_FragColor=vec4(.005,.67,.93,.40*k*k);}}`}));
}
// Everything above, made once.
let kit=null;
function build(){
 const U={grain:{value:grainMap()},t:{value:0},beat:{value:0},drive:{value:.5},reduced:{value:0},still:{value:0},aft:{value:new T.Vector3(0,0,1)},plasma:{value:new T.Vector3(1,.06,.56)}};
 const solid=(fragmentShader,vertexShader=HULLV)=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{...U,eye:{value:new T.Vector3()},turn:{value:new T.Matrix3()}}});
 const dome=[];for(let i=0;i<=16;i++){const a=i/16*PI/2;dome.push([.748*cos(a),.366+.430*sin(a)])}
 const P=k=>({...U,k:{value:k},way:{value:1}});
 const veil=glowing(VAPOUR,P(.95)),under=glowing(VAPOUR,P(.70));under.uniforms.way.value=-1;
 return kit={U,hull:[hullMesh(),solid(HULLF)],dome:[shell(dome,72),solid(DOMEF,HULLV.replace('attribute float zone;','').replace('z=zone;','z=0.;'))],ring:[ringMesh(),solid(RINGF,HULLV.replace('q=uv;','q=vec2(0.);'))],
  veil:[shell([[1.46,-.115],[1.62,-.150],[1.80,-.230],[1.95,-.350],[2.03,-.520],[2.01,-.720],[1.88,-.930],[1.64,-1.12]]),veil],
  under:[shell([[.42,-.450],[.74,-.500],[1.06,-.570],[1.34,-.690],[1.52,-.860],[1.58,-1.06],[1.50,-1.27]]),under],
  steam:[crowd(PUFFS,7),glowing(STEAM,P(1.45),STEAMV)],motes:[crowd(MOTES,19),glowing(MOTE,P(1.),MOTEV)],
  arcs:[shell([[1.590,.045],[1.625,.02],[1.665,-.01],[1.702,-.015]],96),glowing(ARCS,P(.85))],
  ripple:[shell([[.26,-.47],[.70,-.60],[1.20,-.72],[1.70,-.82],[2.20,-.90],[2.60,-.95]],56),glowing(RIPPLE,P(.55))],wake:wakes(U)};
}
const PAINT={hellgrid:[1,.42,.05],voidblack:[.36,.34,1],whitegrid:[.62,.92,1]};
export function createSaucer(){
 const K=kit||build(),ship=new T.Group(),body=new T.Group(),glow=new T.Group(),U=K.U,m3=new T.Matrix4();
 const add=([g,m],to)=>{const o=new T.Mesh(g,m);to.add(o);return o};
 const aim=o=>{o.onBeforeRender=(r,s,cam)=>{const u=o.material.uniforms;m3.copy(o.matrixWorld).invert();u.eye.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(m3);u.turn.value.setFromMatrix4(o.matrixWorld).getNormalMatrix(o.matrixWorld);o.material.uniformsNeedUpdate=true};return o};
 aim(add(K.hull,body));aim(add(K.dome,body));const ring=aim(add(K.ring,body));
 const wake=new T.Mesh(K.wake.geometry,K.wake.material);wake.renderOrder=9;glow.add(wake);
 const veil=add(K.veil,glow),under=add(K.under,glow),ripple=add(K.ripple,glow),arcs=add(K.arcs,glow);
 const steam=add(K.steam,glow),motes=add(K.motes,glow);
 [ripple,under,veil,steam,motes,arcs].forEach((o,i)=>{o.renderOrder=6+i*.1;o.frustumCulled=false});
 ship.add(body,glow);ship.userData={body,glow,ring,mist:[steam,motes]};
 // The ring answers late: it keeps the attitude the hull had a moment ago.
 const lag=new T.Quaternion(),now=new T.Quaternion(),q=new T.Quaternion(),spin=new T.Quaternion(),Y=new T.Vector3(0,1,0);let last=0,fresh=true;
 // `still` folds the three wakes away: a craft that holds its ground leaves none.
 function animate(reduced,power,vx=0,vy=0,still=0){
  const t=performance.now()/1000,dt=t-last;last=t;const f=window.RVField||null;
  U.t.value=reduced?0:t%600;U.drive.value=clamp(power);U.reduced.value=+!!reduced;U.still.value=still;U.aft.value.set(-vx,-vy,34).normalize();
  U.beat.value=reduced?0:clamp(f?.pulse||0);U.plasma.value.set(...(PAINT[f?.paint]||[1,.06,.56]));
  now.copy(ship.quaternion);if(fresh||dt<0||dt>.5){lag.copy(now);fresh=false}else lag.slerp(now,1-Math.exp(-dt*5.5));
  // half as much again the other way, so a bank reads in the ring before the hull
  q.copy(now).invert().multiply(lag);ring.quaternion.copy(reduced?q.identity():q).multiply(spin.setFromAxisAngle(Y,reduced?.35:-t*.42));arcs.quaternion.copy(q);
  veil.visible=under.visible=ripple.visible=!f?.plain;steam.visible=!ship.userData.dry;motes.visible=!f?.plain&&steam.visible;K.steam[0].instanceCount=f?.plain?18:PUFFS;
 }
 return {ship,animate};
}
// A moment of the craft that has already passed: the same hull, only light.
export function ghost(){
 const K=kit||build(),u={tint:{value:new T.Color(0x40e0ff)},k:{value:0},cut:{value:0}},m=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:u,
  vertexShader:'varying vec3 n,e,p;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader:`varying vec3 n,e,p;uniform vec3 tint;uniform float k,cut;void main(){float f=1.-abs(dot(normalize(n),normalize(e)));float line=smoothstep(.35,.65,fract(gl_FragCoord.y*.25));float seam=smoothstep(.93,1.,abs(fract(atan(p.x,p.z)*2.8648)-.5)*2.);
   vec3 c=tint*(.16+1.15*pow(f,1.8)+.34*seam)*(.78+.22*line)+vec3(1.)*pow(f,6.)*.6;float a=k*(.20+.55*f);gl_FragColor=vec4(c*k,a*.55);}`});
 const g=new T.Group();for(const q of[K.hull,K.dome]){const o=new T.Mesh(q[0],m);o.renderOrder=5;g.add(o)}g.visible=false;
 g.show=(k,c)=>{u.k.value=k;if(c!==undefined)u.tint.value.set(c).convertLinearToSRGB();g.visible=k>.01};return g;
}

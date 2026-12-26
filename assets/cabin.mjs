// THE CABIN. You sit in the middle of the craft, under the glass, with the
// ship's own blood running round you in a tube. Everything below the sill grew
// out of one piece of black alloy: it swells to hold a cradle for each power
// you have taken, and it is lit by nothing but what is in the room. The tube,
// the cores, the drive under the floor and the world outside are all found in
// every reflection, because each one is worked out from where it really is.
//
// Lengths are in sill radii, the eye is at the origin, bearing 0 is ahead and
// grows to the right. The forward tray is also where the DOM instruments lie.
import * as T from '../hyperdrive/vendor/three.module.min.js';
import {Forge} from '../titans/kit.mjs';
import {LIVERY} from '../hyperdrive/livery.mjs';
const TAU=Math.PI*2,{sin,cos,abs,min,max,PI}=Math;
const mix=(a,b,x)=>a+(b-a)*x,clamp=x=>max(0,min(1,x)),ease=(x,a,b)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const near=(a,b)=>{const d=abs(a-b)%TAU;return d>PI?TAU-d:d};
export const CRADLES=[-.85,.85,-1.5,1.5,-2.2,2.2];                 // the same bearings the overlay hangs the cores over
const HEART=PI,FLOOR=-.300,RING=[.957,-.092,.0275],BAYS=[-.425,.425,-1.175,1.175,-1.85,1.85,-2.67,2.67];
const pos=(r,a,y)=>[r*sin(a),y,-r*cos(a)];

// ------------------------------------------------------------------ plasma
// One deterministic tiling noise field. Two channels, independently phased,
// so that bright folds are carried along rather than faded in and out.
let field;
function makeField(){
  let s=6189253;
  const table=Float32Array.from({length:256*256},()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296-.5});
  const get=(i,j,n)=>table[((i&n)<<8)+(j&n)];
  function noise(u,v,N){
    const i=u|0,j=v|0,n=N-1;let x=u-i,y=v-j;x=x*x*(3-2*x);y=y*y*(3-2*y);
    return mix(mix(get(i,j,n),get(i+1,j,n),x),mix(get(i,j+1,n),get(i+1,j+1,n),x),y);
  }
  const N=128,data=new Uint8Array(N*N*4);
  for(let y=0,i=0;y<N;y++) for(let x=0;x<N;x++){
    for(let c=0;c<2;c++){let f=0;for(let t=4,a=.6;t<=64;t*=2,a*=.56)f+=a*noise(t*(x/N+c*.43),t*(y/N+c*.29),t);data[i++]=Math.floor(255*clamp(.5+f))}
    data[i++]=Math.floor(255*clamp(.50+noise(x*.5,y*.5,128)));data[i++]=255;
  }
  return data;
}
function flowTexture(){
  field||=makeField();const map=new T.DataTexture(field,128,128);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;return map;
}

// ------------------------------------------------------------------- light
// What the room looks like from anywhere in it. `see` answers for a
// reflection, `wash` for the light that falls on a surface from all sides.
const ROOM=`
  uniform float t,front,dim,open,rev;uniform vec4 own;uniform vec3 eye,bloodA,bloodB,hotA,hotB,trimA,trimB;uniform sampler2D noiseField;uniform vec4 pod[8];uniform vec3 lamp[8],sky0,sky1,sun;
  const float TURN=6.2831853;
  // The colour in the ship comes from the core in the drive. A new one is let out as a wave: it starts
  // under the floor and climbs the walls, and until it has passed a place the last colour is still there.
  float dye=1.;vec3 at=vec3(0.);
  float reach(vec3 p){vec3 q=p-vec3(0.,-.30,0.);return length(q);}
  void place(vec3 p){dye=front>8.?1.:1.-smoothstep(front-.16,front+.01,reach(p));}
  float crest(vec3 p){if(front>8.)return 0.;float x=reach(p)-front;return exp(-pow(x*(x>0.?26.:7.5),2.));}
  // own.x and own.y: is it a core's colour at all, or the ship's own rose and cyan
  vec3 tint(vec3 a){float w=mix(own.x,own.y,dye);return mix(a,mix(bloodA,bloodB,dye)*a.r+mix(hotA,hotB,dye)*a.g,w);}
  vec3 trim(vec3 c){float w=mix(own.x,own.y,dye);return mix(c,max(vec3(0.),mix(trimA,trimB,dye)*mix(trimA,trimB,dye)*c.b+vec3(1.)*c.r*.6),w);}
  // the colour of the ring's light, in linear light
  vec3 blood(float e){vec3 a=mix(vec3(.11,.006,.062),vec3(1.,.02,.52),smoothstep(.1,.9,e))+vec3(.30,.30,.24)*smoothstep(.8,1.2,e);a=tint(a);return a*a*dim;}
  float heat(float b){return .42+1.15*texture2D(noiseField,vec2(b*.31+t*.005,.37-t*.009)).x*texture2D(noiseField,vec2(b*.95-t*.011,.81)).y*2.;}
  vec3 see(vec3 o,vec3 d,float q){
    vec3 c=vec3(0.);float A=dot(d.xz,d.xz)+1e-5,B=dot(o.xz,d.xz),C=dot(o.xz,o.xz)-.888,s=(-B+sqrt(max(B*B-A*C,0.)))/A;vec3 h=o+d*s;float b=atan(h.x,-h.z),was=dye;place(h);
    float w=.0245+q*.17,y=(h.y+.092)/w,on=exp(-y*y*y*y*.8)*.75+exp(-y*y*.45)*.25,gap=abs(fract(b*24./TURN+.5)-.5),seg=mix(.35+.65*smoothstep(.026,.060,gap),.92,smoothstep(.0,.22,q));
    c+=blood(heat(b))*on*seg*(.0245/w)*(1.9+q*3.4)*(1.+3.*crest(h));dye=was;
    float up=smoothstep(-.050-q*.14,-.030+q*.16,h.y);c+=(mix(sky1,sky0,smoothstep(.0,.55,h.y))+vec3(1.,.93,.84)*(pow(max(dot(d,sun),0.),mix(900.,14.,sqrt(q)))*mix(16.,.55,sqrt(q))))*up;
    if(d.y<-.002){float f=(-.300-o.y)/d.y;if(f<s){float r=length(o.xz+d.xz*f);c+=trim(vec3(.012,.30,.46))*dim*(exp(-pow((r-.60)/(.022+q*.22),2.))*(.022/(.022+q*.10))*2.2+.12*smoothstep(.75,.2,r));}}
    for(int i=0;i<8;i++){vec3 m=pod[i].xyz-o;float k=max(dot(m,d),0.),e=length(m-d*k),R=pod[i].w+q*.17;c+=lamp[i]*exp(-e*e/(R*R))*(pod[i].w*pod[i].w/(R*R))*2.6;}
    return c;}
  vec3 wash(vec3 P,vec3 N){
    float r=length(P.xz);vec3 u=vec3(P.x,0.,P.z)/max(r,1e-3),L=u*.957+vec3(0.,-.092,0.)-P;float d=length(L);L/=d;
    vec3 k=blood(heat(atan(P.x,-P.z))*.55+.40);
    vec3 c=k*(max(0.,dot(N,L)*.8+.2)*1.55/(1.+pow(d/.085,1.7))+.055*(.6+.4*dot(N,-u)));
    c+=sky1*(.5+.5*N.y)*.42+trim(vec3(.012,.26,.40))*dim*max(0.,.45-.55*N.y)*smoothstep(-.13,-.29,P.y)*.75;
    for(int i=0;i<8;i++){vec3 m=pod[i].xyz-P;float e=dot(m,m);c+=lamp[i]*max(0.,dot(N,m)/sqrt(e)*.7+.3)*.0052/(e+.0030);}
    return c;}
  vec3 develop(vec3 c){c=1.-exp(-c*1.55);return pow(c,vec3(.4545));}
`;
const LETTERS=`
  float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float ln(float x,float k){return smoothstep(k,k*.25,abs(x));}
  // a letter nobody has taught you: strokes between nine points, some of them bent
  float rune(vec2 p,float id){float d=0.;vec2 q=p*2.-1.;d+=ln(length(q)-.66,.13)*step(.42,h1(vec2(id,3.)))*step(.1+.5*h1(vec2(id,4.)),abs(atan(q.x,q.y))/3.1416);d+=ln(q.x,.12)*step(abs(q.y),.86)*step(.45,h1(vec2(id,1.)));d+=ln(q.y-(h1(vec2(id,2.))-.5)*1.1,.12)*step(abs(q.x),.70)*step(.30,h1(vec2(id,5.)));d+=smoothstep(.24,.13,length(q-vec2(h1(vec2(id,6.))-.5,h1(vec2(id,7.))-.5)*1.5));d+=ln(q.x+q.y*.8,.12)*step(length(q),.8)*step(.66,h1(vec2(id,8.)));return min(d,1.);}
`;
function room(){
  const v3=()=>({value:new T.Vector3()});
  return {t:{value:0},front:{value:9},dim:{value:1},open:{value:0},rev:{value:0},own:{value:new T.Vector4()},eye:v3(),bloodA:v3(),bloodB:v3(),hotA:v3(),hotB:v3(),trimA:v3(),trimB:v3(),mat:{value:new T.Matrix4()},noiseField:{value:flowTexture()},sky0:{value:new T.Vector3(.004,.008,.024)},sky1:{value:new T.Vector3(.085,.092,.118)},sun:{value:new T.Vector3(-.42,.52,-.74).normalize()},
    pod:{value:[...CRADLES.map(a=>new T.Vector4(...pos(.798,a,-.030),.040)),new T.Vector4(...pos(.79,HEART,-.095),.060),new T.Vector4(0,-.03,-.79,.036)]},
    lamp:{value:Array.from({length:8},()=>new T.Vector3())}};
}
const PLACE='gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);';
// `mat` is where a moving part stands in the cabin. Everything that was built in place leaves it alone.
const STAND='uniform mat4 mat;';
// Everything solid. finish: roughness, metal, film (the oil-on-water sheen), kind.
const alloy=U=>new T.ShaderMaterial({name:'Cabin • alloy',side:T.DoubleSide,toneMapped:false,uniforms:U,
  vertexShader:`${STAND}attribute vec3 color;attribute vec4 finish;varying vec3 P,n,c;varying vec4 f;void main(){P=(mat*vec4(position,1.)).xyz;n=mat3(mat)*normal;c=color;f=finish;${PLACE}}`,
  fragmentShader:ROOM+`varying vec3 P,n,c;varying vec4 f;
  void main(){
    place(P);vec3 N=normalize(n),V=normalize(eye-P);if(dot(N,V)<0.)N=-N;float a=atan(P.x,-P.z),r=length(P.xz),q=f.x,kind=floor(f.w*10.+.5);
    vec2 g=texture2D(noiseField,vec2(a*3.2,(P.y+r)*4.7)).xy-.5,g2=texture2D(noiseField,vec2(a*17.,(P.y-r)*23.)).yx-.5;
    vec3 u=vec3(P.x,0.,P.z)/max(r,1e-3),side=vec3(-u.z,0.,u.x);N=normalize(N+(side*g.x+vec3(0.,1.,0.)*g.y)*(.05+.24*q)+(side*g2.x+u*g2.y)*.09*q);
    vec3 base=min(c,1.),glow=max(c-1.,0.);base*=base*(.86+.28*g2.x);
    // a lit inlay is part rose, part cyan: each takes its own half of the new colour
    {float rose=max(0.,glow.r-.045*glow.b),cy=max(0.,glow.b-.46*rose);vec3 g0=glow;glow=mix(g0,rose*tint(vec3(1.,0.,0.))*tint(vec3(1.,0.,0.))+trim(vec3(.045,.74,1.)*cy),mix(own.x,own.y,dye))*dim;}
    if(kind==1.){ // gills: the wall breathes light between its plates
      float s=fract(a*132./TURN),slit=smoothstep(.17,.06,min(s,1.-s)),low=smoothstep(-.205,-.300,P.y),run=.30+.70*pow(.5+.5*sin(a*3.-t*1.1),4.);
      base*=1.-.8*slit;N=normalize(N+side*(s-.5)*1.5*(1.-slit));glow+=trim(vec3(.012,.30,.46))*dim*(1.+rev*1.6)*slit*low*low*(.25+1.5*run)*smoothstep(.20,.0,min(s,1.-s));}
    else if(kind==2.){ // panels: fine seams, and a lamp here and there
      float s=fract(a*48./TURN),seam=1.-smoothstep(.0,.022,min(s,1.-s));base*=1.-.85*seam;q=mix(q,.6,seam);}
    else if(kind==3.){ // the grown shell: lines just under the lacquer that follow the way it grew, with something passing along them
      vec2 m=texture2D(noiseField,vec2(a*.42,r*.9)).xy-.5;float z=(r*1.35-P.y*2.1)*23.+m.x*7.,i=floor(z),l=abs(fract(z)-.5),own_=fract(sin(i*17.3)*437.5),go=pow(.5+.5*sin(a*(2.+floor(own_*4.))+own_*40.-t*(.7+own_)*(own_<.5?-1.:1.)),9.),wide=fwidth(z);
      float line=smoothstep(.040+wide,.0,l);glow+=mix(trim(vec3(.010,.26,.40))*dim,blood(.9)*.8,step(.62,own_))*line*(.035+1.05*go);base*=1.-.35*line;}
    else if(kind==5.)glow*=.30+1.0*pow(.5+.5*sin(a*4.-t*.9),3.)+.35*pow(.5+.5*sin(a*7.+t*1.3),12.);   // a thread of light with a pulse
    float nv=max(dot(N,V),.03);vec3 R=reflect(-V,N),F0=mix(vec3(.045),base,f.y),F=F0+(max(vec3(1.-q),F0)-F0)*pow(1.-nv,5.);
    vec3 film=.5+.5*cos(TURN*(nv*1.25+g.x*.35+P.y*3.+a*.35+vec3(.0,.33,.67)));F*=mix(vec3(1.),.30+1.45*film,f.z);
    vec3 lit=see(P,R,q*q)*F+base*wash(P,N)*(1.-.72*f.y)+glow*1.6;
    {float w=crest(P);if(w>.003){dye=1.;vec3 k=tint(vec3(1.,.15,.3));lit+=k*k*(.22+.80*q)*w+base*k*w*2.+vec3(.22)*pow(w,14.);}}
    gl_FragColor=vec4(develop(lit),1.);
  }`});
// The tube. Glass outside, the ship's own fire inside, and now and then an arc.
const tube=U=>new T.ShaderMaterial({name:'Cabin • plasma in glass',side:T.FrontSide,toneMapped:false,uniforms:U,
  vertexShader:`attribute vec2 way;varying vec2 v;varying vec3 P,n;void main(){P=position;n=normal;v=way;${PLACE}}`,
  fragmentShader:ROOM+`varying vec2 v;varying vec3 P,n;
  vec2 curl(vec2 p){return texture2D(noiseField,p).xy-.5;}
  void main(){
    place(P);vec3 N=normalize(n),V=normalize(eye-P);float nv=clamp(dot(N,V),0.,1.),b=1.-nv;
    vec2 q=vec2(v.x*13.5,v.y*.33+.62-(1.-nv)*.06);float s=t*.008;
    vec2 u=q+.42*curl(q*.9+s)+vec2(.12,-s),p=u+.24*curl(1.73*u-s)+.058*curl(4.2*u+2.*s),r=curl(p+u*.6);
    float f=.53+1.42*r.x+.59*r.y+.34*curl(q*.8).y,bands=1.-smoothstep(.0,.035,abs(.38-f)),streak=1.-smoothstep(.0,.024,abs(.27+r.y+.30*r.x)),shaft=pow(1.-abs(sin(9.*r.y+p.x*3.)),5.);
    float e=clamp(f+.085*bands+.16*streak+.08*shaft,0.,1.);
    vec3 a=mix(vec3(.11,.006,.062),vec3(.64,.005,.34),e*e);a=mix(a,vec3(1.,.02,.58),smoothstep(.58,.94,e));a+=vec3(.35,.53,.35)*smoothstep(.88,1.22,f);a+=vec3(.26,.106,.14)*bands*(.5+r.y);
    // an arc that jumps from collar to collar
    float cell=floor(v.x*24.),x=fract(v.x*24.),tick=floor(t*1.7+cell*.37),on=step(.83,fract(sin(cell*12.9898+tick*78.233)*43758.5453))*pow(1.-fract(t*1.7+cell*.37),2.),w=.5+(texture2D(noiseField,vec2(x*.8+tick*.31,tick*.17)).x-.5)*1.1*sin(x*3.1416);
    a+=vec3(.75,.80,.95)*on*(exp(-abs(v.y-w)*55.)+.25*exp(-abs(v.y-w)*12.));
    a=tint(a);a*=(.34+.78*nv)*mix(.12,1.,dim);{float w=crest(P);dye=1.;a+=(tint(vec3(1.,.2,.4))*.72+vec3(.24)*pow(w,4.))*w;place(P);}a+=tint(vec3(.80,.05,.40))*dim*pow(b,3.)*.45;
    // light lying on the outside of the glass
    vec3 g=see(P,reflect(-V,N),.12)*(.04+.5*pow(b,4.));float up=dot(N,normalize(vec3(-P.x,1.35,-P.z)));a+=vec3(1.)*(smoothstep(.965,.992,up)*.42+smoothstep(.80,.90,up)*.03);
    gl_FragColor=vec4(a+g,1.);
  }`});
// The floor is glass, and under it is what holds you up: three decks of coils
// turning against each other round a throat of light. Each lies at its own
// depth, so it slides under the next as you look about.
const drive=U=>new T.ShaderMaterial({name:'Cabin • the drive',toneMapped:false,uniforms:U,
  vertexShader:`varying vec3 P;void main(){P=position;${PLACE}}`,
  fragmentShader:ROOM+LETTERS+`varying vec3 P;
  uniform float spun;
  float bar(float x,float w){return smoothstep(w,w*.35,abs(x));}
  void main(){float T_=t+spun;
    place(P);vec3 V=normalize(P-eye),c=vec3(0.);float r0=length(P.xz);
    // a river of light, and a second one under it running the other way
    for(int i=0;i<2;i++){float z=float(i),y=-.430-z*.085,dir=1.-2.*z;vec2 p=P.xz+V.xz*((y+.300)/V.y);float r=length(p),a=atan(p.x,-p.y)/TURN,R=.605-z*.250,x=(r-R)/(.062-z*.012);
      float k1=texture2D(noiseField,vec2(a*2.-dir*T_*.050,r*1.9+.2*z)).x,k2=texture2D(noiseField,vec2(a*5.-dir*T_*.115,r*4.7)).y,flow=smoothstep(.30,.80,k1*.75+k2*.45),comet=pow(.5+.5*cos((a*3.-dir*T_*.17)*TURN),14.);
      float body=exp(-x*x*1.1),halo=exp(-abs(x)*.85)*.10;c+=mix(vec3(.006,.20,.36),vec3(.45,.92,1.),flow*body*.8+comet*body)*(body*(.16+1.15*flow+1.9*comet)+halo*(.5+comet))*(1.05-.35*z);}
    // vanes: a fan of blades between you and it
    {float y=-.372;vec2 p=P.xz+V.xz*((y+.300)/V.y);float r=length(p),a=atan(p.x,-p.y)+T_*.14+(r-.6)*1.9,s=fract(a*40./TURN),in_=smoothstep(.470,.476,r)*smoothstep(.780,.774,r),blade=smoothstep(.0,.035,s)*smoothstep(.62,.585,s);
      vec3 steel=mix(vec3(.010,.013,.020),vec3(.13,.17,.24),pow(1.-s/.62,2.))+vec3(.02,.30,.42)*smoothstep(.50,.62,s)*.55;c=mix(c,steel*(.55+.45*smoothstep(.78,.5,r)),blade*in_);
      float lip=smoothstep(.016,.012,abs(r-.462))+smoothstep(.012,.008,abs(r-.790));c=mix(c,vec3(.020,.024,.034)+vec3(.10,.14,.20)*pow(.5+.5*cos(a*2.+1.),6.),lip);c+=blood(.9)*smoothstep(.0022,.0008,abs(r-.462))*(.4+1.2*pow(.5+.5*sin(a*2.-t*1.7),5.));}
    // the throat: everything runs down into it
    {float y=-.52;vec2 p=P.xz+V.xz*((y+.300)/V.y);float r=length(p),a=atan(p.x,-p.y);vec2 w=vec2(a/TURN*2.+log(r+.02)*.55-t*.05,log(r+.02)*.35+t*.09);float m=texture2D(noiseField,w).x*texture2D(noiseField,w*2.3+.31).y*4.;
      c+=mix(vec3(.006,.24,.44),vec3(.55,.92,1.),smoothstep(.20,.03,r))*(exp(-r*9.)*2.2+m*m*exp(-r*6.)*1.1)*smoothstep(.42,.12,r);}
    c=trim(c)*mix(.25,1.,dim)+trim(vec3(.20,.62,.80))*rev*exp(-r0*3.6)*.55;c+=vec3(.0012,.002,.0045);
    // the words on the rim of it, going round
    {float y=-.340;vec2 p=P.xz+V.xz*((y+.300)/V.y);float r=length(p),a=(atan(p.x,-p.y)-T_*.055)*30./TURN,k=floor(a),x=fract(a),v=(r-.355)/.052,id=fract(sin(k*7.7)*913.);float in_=step(0.,v)*step(v,1.),say=pow(.5+.5*sin(k*TURN/10.+t*1.4),5.);
      float plate=smoothstep(.324,.330,r)*smoothstep(.440,.434,r);c=mix(c,vec3(.010,.013,.020)+vec3(.05,.07,.10)*pow(.5+.5*cos(a*.42+1.2),7.),plate*.94);
      if(in_>.5)c+=trim(mix(vec3(.02,.42,.62),vec3(.7,1.,1.),max(say,rev)))*mix(.2,1.,dim)*rune((vec2(x,v)-.14)/.72,floor(id*83.)+3.)*step(.14,x)*step(x,.86)*(.30+1.9*max(say,rev));
      c+=trim(vec3(.02,.46,.66))*(smoothstep(.0020,.0007,abs(r-.332))+smoothstep(.0020,.0007,abs(r-.432)))*.8;}
    // mist lying in the angle of the wall, and the glass itself
    float m=texture2D(noiseField,P.xz*.55+t*.004).x*texture2D(noiseField,P.xz*1.3-t*.006).y*4.;c+=trim(vec3(.010,.055,.080))*m*m*smoothstep(.70,.885,r0)*.35;
    {float a=atan(P.x,-P.z)*72./TURN,s=abs(fract(a)-.5),on=pow(.5+.5*sin(floor(a)*TURN/12.-t*2.2),6.);c+=trim(vec3(.02,.46,.66))*smoothstep(.16,.10,s)*smoothstep(.0045,.0030,abs(r0-.835))*(.18+1.5*on)+trim(vec3(.006,.16,.24))*exp(-abs(r0-.835)*60.)*on*.35;}
    float nv=-V.y,F=.035+.965*pow(1.-nv,5.);float ring=bar(r0-.655,.0016)+bar(r0-.668,.0007),spoke=bar(fract(atan(P.x,-P.z)*12./TURN+.5)-.5,.0016/max(r0,.1))*step(.30,r0);
    c*=1.-.75*spoke;c+=trim(vec3(.05,.62,.85))*ring*(.7+.3*sin(t*1.33))+see(P,reflect(V,vec3(0.,1.,0.)),.02)*F*.55;
    // the hatch over the throat: ten leaves that slide back when the drive is to be fed
    if(r0<.232){float a=atan(P.x,-P.z),R=mix(.0,.232,open),k=TURN/10.,tw=open*1.05+t*0.,g=mod(a+tw,k)-k*.5,edge=r0*cos(g)-R*cos(k*.5);
      if(edge>0.||open<.002){float s=mod(a+tw+(r0-R)*(5.2-2.6*open),k)/k,seam=smoothstep(.030,.010,min(s,1.-s)*max(r0,.02)*k*3.);vec3 leaf=vec3(.012,.014,.021)+vec3(.060,.074,.100)*pow(1.-s,2.)*(.35+.65*smoothstep(.0,.2,r0));leaf*=1.-.85*seam;
        leaf+=trim(vec3(.05,.62,.85))*smoothstep(.0045,.0012,edge)*step(.002,open)*1.6+see(P,reflect(V,normalize(vec3(sin(a)*.12*(s-.5),1.,-cos(a)*.12*(s-.5)))),.10)*.10*step(.01,open+.02);
        c=mix(mix(vec3(.006,.007,.010),leaf,max(.35,open)),c,smoothstep(.0,.0015,-edge));}
      c=mix(c,vec3(.020,.024,.034)+trim(vec3(.02,.46,.66))*.5*rev,smoothstep(.004,.0025,abs(r0-.2265)));}
    {float w=crest(P);if(w>.003){dye=1.;vec3 k=tint(vec3(1.,.15,.3));c+=k*k*w*1.2+vec3(.5)*pow(w,10.);}}
    gl_FragColor=vec4(develop(c),1.);
  }`});
// Alien instruments, under black glass set into the console.
const screens=U=>new T.ShaderMaterial({name:'Cabin • instruments',side:T.DoubleSide,toneMapped:false,uniforms:U,
  vertexShader:`attribute vec3 way;varying vec3 P,n,w;void main(){P=position;n=normal;w=way;${PLACE}}`,
  fragmentShader:ROOM+LETTERS+`varying vec3 P,n,w;
  void main(){
    place(P);vec2 u=w.xy;float id=w.z,k=mod(id,4.),asp=1.9;vec3 a=trim(vec3(.05,.62,.85)),b=blood(.95),c=vec3(0.);vec2 p=vec2((u.x-.5)*asp,u.y-.5);
    if(k<.5){ // the ship listening to itself
      for(int i=0;i<4;i++){float z=float(i),y=(.05+.10*z)*sin(p.x*(6.+z*3.)+t*(1.4+z*.7)+id)*sin(p.x*2.1-t*.6+z)*(.35+.65*pow(cos(p.x*1.5),2.));c+=mix(a,b,z/3.)*ln(p.y-y,.020+.006*z)*(1.1-z*.2);}
      c+=a*.20*ln(fract(u.x*16.)-.5,.03)*step(abs(p.y),.38)+a*.7*ln(abs(p.y)-.40,.006);}
    else if(k<1.5){ // where you are
      float r=length(p),g=atan(p.y,p.x);for(int i=1;i<5;i++)c+=a*(.55-.08*float(i))*ln(r-.11*float(i),.006);c+=a*1.6*smoothstep(.05,.02,r);
      for(int i=0;i<4;i++){float z=float(i)+1.,o=t*(.5/z)+z*2.1+id;c+=mix(b,vec3(.9),step(2.5,z)*.5)*smoothstep(.034,.016,length(p-.11*z*vec2(cos(o),sin(o))));}
      c+=a*.55*pow(max(0.,cos(g-t*.8)),40.)*step(r,.46);c+=a*.5*step(.46,r)*step(abs(p.y),.44)*ln(fract(p.y*14.)-.5,.12)*step(.86,abs(p.x));}
    else if(k<2.5){ // something it has been trying to say
      vec2 g=vec2(u.x*11.,u.y*5.+floor(t*.35)*1.),i=floor(g),f=fract(g);float lit=h1(i+id*7.),on=step(.18,lit)*step(.4,i.x)*step(i.x,9.6);c+=mix(a,b,step(.90,lit))*rune((f-.12)/.76,floor(lit*61.)+id*3.)*on*step(.12,f.x)*step(f.x,.88)*step(.12,f.y)*step(f.y,.88)*(.6+.7*step(.965,h1(i+floor(t*3.))));}
    else{ // the craft, and what is running through it
      vec2 q=p*vec2(1.,1.)+vec2(0.,.03);float hull=abs(q.x)<.62?.10*sqrt(max(0.,1.-q.x*q.x/.385)):-9.;c+=a*(ln(q.y-hull,.012)+ln(q.y+hull*.75,.012));c+=b*ln(length((q-vec2(0.,.075))*vec2(1.,1.25))-.18,.012)*step(.085,q.y);
      c+=a*.35*step(abs(q.y),hull)*(.5+.5*sin(q.x*60.-t*6.));for(int i=0;i<5;i++){float z=float(i)-2.;c+=b*1.4*smoothstep(.030,.012,length(q-vec2(z*.21,-.01)))*(.4+.6*step(0.,sin(t*2.+z*1.3)));}
      c+=a*.6*ln(abs(p.y)-.36,.006)+a*.5*ln(abs(abs(p.x)-.80)-.0,.007)*step(abs(p.y),.36);}
    float edge=min(min(u.x,1.-u.x)*asp,min(u.y,1.-u.y));c*=smoothstep(.0,.05,edge)*(.80+.20*sin(P.y*5200.));c+=a*.012;
    vec3 N=normalize(n),V=normalize(eye-P);if(dot(N,V)<0.)N=-N;float F=.05+.95*pow(1.-max(dot(N,V),0.),5.);
    gl_FragColor=vec4(develop(c*1.7*mix(.3,1.,dim)+vec3(.002,.003,.006)+see(P,reflect(-V,N),.004)*F),1.);
  }`});
// Light with a shape of its own: field tubes over the cradles, the discs they
// stand on, the orbs you steer with, and the heart at the back.
const auras=U=>new T.ShaderMaterial({name:'Cabin • fields',side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,forceSinglePass:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:U,
  vertexShader:`attribute vec4 way;varying vec3 P,n;varying vec4 w;void main(){P=position;n=normal;w=way;${PLACE}}`,
  fragmentShader:ROOM+`varying vec3 P,n;varying vec4 w;
  void main(){
    place(P);vec3 N=normalize(n),V=normalize(eye-P);float f=1.-abs(dot(N,V)),kind=floor(w.w*.1),id=floor(w.w-kind*10.);if(kind>1.5&&dot(N,V)<0.)discard;int i=int(id);vec3 c=vec3(0.);float a=0.;
    vec3 l=i==0?lamp[0]:i==1?lamp[1]:i==2?lamp[2]:i==3?lamp[3]:i==4?lamp[4]:i==5?lamp[5]:i==6?lamp[6]:lamp[7];float held=max(l.r,max(l.g,l.b));vec3 cy=trim(vec3(.03,.55,.80)),hue=held>.01?l/held:cy;
    if(kind<.5){ // a field tube: w.x round, w.y up
      float up=w.y,scan=pow(.5+.5*sin(up*52.-t*5.+id),8.),hex=pow(abs(sin(w.x*37.7)*sin(up*26.+w.x*18.)),.6),fade=smoothstep(0.,.08,up)*pow(1.-up,1.4);
      c=hue*(pow(f,2.6)*.42+scan*.10*(.4+f)+(1.-hex)*.05+exp(-up*9.)*.25)*fade*step(.01,held);a=dot(c,vec3(.3))*.25;}
    else if(kind<1.5){ // the disc a core stands on
      float r=w.x,g=w.y*TURN;float turn=t*.5*(mod(id,2.)<.5?1.:-1.);c=hue*(smoothstep(.030,.012,abs(r-.93))*1.1+smoothstep(.05,.0,abs(r-.70))*step(.32,fract((g+turn)*1.9099))*.9+smoothstep(.016,.004,abs(r-.52))+smoothstep(.08,.02,abs(r-.60))*step(.80,fract((g-turn*1.7)*5.7296))*.8+exp(-r*r*7.)*(held>.01?.75:.16));
      c+=cy*.30*smoothstep(.012,.004,abs(r-.985));c*=held>.01?1.:.42;a=.0;}
    else if(kind<2.5){ // an orb: a weather of its own, held in glass
      vec2 q=N.xy*.11+vec2(t*.010,-t*.007)+id*.23,m=texture2D(noiseField,N.yz*.09-t*.006).xy-.5;float s=texture2D(noiseField,q+m*.22).x+.45*texture2D(noiseField,q*2.3-m*.3).y;c=blood(clamp((s-.42)*1.55,0.,1.25))*1.7*(1.-f*.5)+cy*pow(f,2.4)*1.5*dim+vec3(1.)*smoothstep(.93,.975,dot(N,normalize(V+vec3(0.,1.1,0.))))*.9;a=.92;}
    else{ // the heart
      float s=t*.010;vec2 q=N.xy*.13+vec2(s,-s*1.6),m=texture2D(noiseField,N.zy*.10-s).xy-.5,u=q+m*.26;float e=texture2D(noiseField,u).x*1.1+.42*(texture2D(noiseField,u*2.4-s+m*.2).y-.5),vein=1.-smoothstep(.0,.035,abs(e-.60)),beat=.8+.35*pow(.5+.5*sin(t*2.3),6.);
      c=blood(clamp(.02+e*1.35,0.,1.2))*1.9*beat*(1.-.35*f)+blood(1.1)*vein*1.1+vec3(1.,.9,.95)*pow(1.-f,7.)*.55*beat;c+=blood(1.)*pow(f,2.2)*1.5;a=1.;}
    gl_FragColor=vec4(develop(c),a);
  }`});

// ---------------------------------------------------------------- modelling
// A skin grown over rows of points. Neighbouring facets are smoothed into one
// another unless they meet at an edge.
export class Skin{
  constructor(){this.p=[];this.n=[];this.c=[];this.f=[];this.i=[]}
  // sample(u,j,i) → [x,y,z]; look(j,u) → [colour, finish]
  grow(n,m,sample,look,{ring=false,crease=.80,out}={}){
    const P=[];for(let i=0;i<=n;i++)for(let j=0;j<m;j++)P.push(sample(i/n,j,i));
    const at=(i,j)=>P[(ring?(i+n)%n:max(0,min(n,i)))*m+j],N=[];
    for(let i=0;i<=n;i++)for(let j=0;j<m-1;j++){
      const a=at(i-1,j),b=at(i+1,j),e=at(i-1,j+1),f=at(i+1,j+1),c=at(i,j),d=at(i,j+1),ux=b[0]-a[0]+f[0]-e[0],uy=b[1]-a[1]+f[1]-e[1],uz=b[2]-a[2]+f[2]-e[2],vx=d[0]-c[0],vy=d[1]-c[1],vz=d[2]-c[2];
      let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1;N.push([x/l,y/l,z/l]);
    }
    const base=this.p.length/3;
    for(let i=0;i<=n;i++)for(let j=0;j<m-1;j++)for(const k of[0,1]){
      let q=N[i*(m-1)+j];const o=j+(k?1:-1),r=o>=0&&o<m-1?N[i*(m-1)+o]:null;
      if(r&&q[0]*r[0]+q[1]*r[1]+q[2]*r[2]>crease){const x=q[0]+r[0],y=q[1]+r[1],z=q[2]+r[2],l=Math.hypot(x,y,z)||1;q=[x/l,y/l,z/l]}
      const [c,f]=look(j+k,i/n,j);this.p.push(...P[i*m+j+k]);this.n.push(...(out?q.map(v=>v*out):q));this.c.push(...c);this.f.push(...f);
    }
    const w=(m-1)*2;for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const a=base+i*w+j*2,b=a+w;this.i.push(a,b,a+1,a+1,b,b+1)}
    return this;
  }
  // a horn: a round section carried along a curve, thinner as it goes
  horn(points,radius,look,{sides=9,steps=16,wide=1,lean=[0,1,0]}={}){
    const n=points.length-1,at=u=>{const x=clamp(u)*n,i=min(n-1,x|0),f=x-i,p0=points[max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[min(n,i+2)];return [0,1,2].map(k=>.5*(2*p1[k]+(p2[k]-p0[k])*f+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*f*f+(3*p1[k]-p0[k]-3*p2[k]+p3[k])*f*f*f))};
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
    return this.grow(steps,sides+1,(u,j)=>{const c=at(u),d=unit(at(u+.02).map((v,k)=>v-at(u-.02)[k])),s=unit(cross(d,lean)),w=cross(s,d),r=radius(u),a=j/sides*TAU;return c.map((v,k)=>v+(s[k]*cos(a)+w[k]*sin(a)*wide)*r)},(j,u)=>look(u,j/sides),{crease:.2});
  }
  // cut parts, from the workshop the giants come from
  add(forge,finish){const k=this.p.length/3,n=forge.p.length/3;for(const [a,b]of[[this.p,forge.p],[this.n,forge.n],[this.c,forge.c]])for(let i=0;i<b.length;i++)a.push(b[i]);for(let i=0;i<n;i++){this.f.push(...finish);this.i.push(k+i)}return this}
  geometry(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('finish',new T.BufferAttribute(Uint8Array.from(this.f,v=>Math.round(clamp(v)*255)),4,true));g.setIndex(this.i);return g}
}
// Something flat or round with its own coordinates instead of a colour.
class Sheet{
  constructor(k){this.k=k;this.p=[];this.n=[];this.w=[];this.i=[]}
  lay(n,m,sample){const b=this.p.length/3;for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const [p,q,w]=sample(i/n,j/m);this.p.push(...p);this.n.push(...q);this.w.push(...w);if(i<n&&j<m){const a=b+i*(m+1)+j;this.i.push(a,a+m+1,a+1,a+1,a+m+1,a+m+2)}}return this}
  geometry(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('way',new T.Float32BufferAttribute(this.w,this.k));g.setIndex(this.i);return g}
}
const rgb=c=>[(c>>>16)/255,(c>>8&255)/255,(c&255)/255],shine=(c,k)=>rgb(c).map(v=>1+v*v*k);
const INK=rgb(0x3a3d4c),NIGHT=rgb(0x15161e),STEEL=rgb(0x8d95a6),BONE=rgb(0xc9d0e2),CYAN=0x36dcff,ROSE=0xff4fae;
const GLOSS=[.16,.92,.55,0],SATIN=[.42,.85,.18,0],DARK=[.55,.5,0,0],SHELL=[.20,.96,.85,0],CHROME=[.09,1,.25,0],LIT=[.5,0,0,0],THREAD=[.5,0,0,.5];
export const FINISH={GLOSS,SATIN,DARK,SHELL,CHROME,LIT,THREAD};

// The console, by bearing: lean between cradles, swelling into a bud at each.
const LEAN=[[.9135,-.1225],[.900,-.1250],[.8925,-.1290],[.8880,-.1350],[.8120,-.1855],[.8045,-.1900],[.8000,-.1970],[.8030,-.2050],[.8150,-.2115],[.8480,-.2260],[.8690,-.2500],[.8800,-.3000]];
const BUD =[[.9155,-.1218],[.905,-.1215],[.8900,-.1212],[.8720,-.1212],[.7000,-.1235],[.6830,-.1262],[.6725,-.1345],[.6705,-.1460],[.6820,-.1575],[.7350,-.1950],[.8000,-.2400],[.8680,-.3000]];
const swell=a=>{let k=0;for(const b of[...CRADLES,HEART])k=max(k,1-ease(near(a,b),.118,.250));return k};
const front=a=>1-ease(near(a,0),.10,.24);
function* grown(){
  const s=new Skin(),flow=new Sheet(2),glass=new Sheet(3),aura=new Sheet(4);
  // the sill: a polished lip the dome is seated in
  const lip=[[1.022,-.060],[1.016,-.0485],[1.004,-.0440],[.9940,-.0448],[.9895,-.0485],[.9880,-.0520],[.9868,-.0535],[.9875,-.0590]];
  s.grow(168,lip.length,(u,j)=>pos(lip[j][0],u*TAU,lip[j][1]),j=>j===5?[shine(ROSE,.55),[.5,0,0,.4]]:[j<2?NIGHT:STEEL,j<2?DARK:[.20,.95,.45,0]],{ring:true,crease:.93});
  // the trough the tube lies in
  const bed=[[.9875,-.0590],[.9930,-.0780],[.9925,-.1040],[.9800,-.1240],[.9560,-.1310],[.9320,-.1275],[.9210,-.1215],[.9135,-.1205]];
  s.grow(168,bed.length,(u,j)=>pos(bed[j][0],u*TAU,bed[j][1]),j=>[j>5?STEEL:NIGHT,j>5?[.22,.95,.4,0]:[.30,.9,.2,0]],{ring:true,crease:.86});
  yield;
  flow.lay(192,12,(u,v)=>{const a=u*TAU,g=v*TAU,r=RING[0]-RING[2]*cos(g),y=RING[1]+RING[2]*sin(g);return [pos(r,a,y),[-sin(a)*cos(g),sin(g),cos(a)*cos(g)],[u,.5+.5*sin(g)]]});
  yield;
  // the body of the console
  const M=LEAN.length,sect=a=>{const k=max(swell(a),front(a)*.55);return LEAN.map((q,j)=>[mix(q[0],BUD[j][0],k),mix(q[1],BUD[j][1],k)])};
  let rows=null,row=-1;
  s.grow(336,M,(u,j,i)=>{if(i!==row){row=i;rows=sect(u*TAU)}return pos(rows[j][0],u*TAU,rows[j][1])},j=>j>8?[NIGHT,[.46,.7,.1,.1]]:j===5||j===6?[STEEL,[.14,1,.5,0]]:j<3?[INK,[.20,.95,.60,.2]]:[INK,[.15,.92,.62,.3]],{ring:true,crease:.80});
  yield;
  // two threads of light: under the brow of the console, and where the wall meets the floor
  for(const [at,dr,dy,col,k]of[[6.5,.0035,-.0012,CYAN,1.3],[11,-.004,.0015,CYAN,1.6]]){
    s.grow(336,3,(u,j)=>{const a=u*TAU,q=sect(a),i=at|0,f=at-i,r=mix(q[i][0],(q[i+1]||q[i])[0],f),y=mix(q[i][1],(q[i+1]||q[i])[1],f);return pos(r-dr*(j===1?1:0)-(at>9?.004*(1-j):0),a,y+(j-1)*.0012+dy)},()=>[shine(col,k),THREAD],{ring:true});yield;
  }
  // collars: what keeps the fire where it is
  for(let i=0;i<24;i++){
    const a=i*TAU/24,big=i%2===0,w=big?.0165:.0100,f=new Forge(1);
    const arch=[];for(let q=0;q<=9;q++){const g=mix(-.62,PI+.34,q/9);arch.push([RING[0]-cos(g-PI/2-.02)*0,0,g])}
    const at=(r,g)=>[RING[0]-r*cos(g),RING[1]+r*sin(g)],R0=.0290,R1=big?.0395:.0355,G=[];for(let q=0;q<=10;q++)G.push(mix(-1.05,1.72,q/10));
    const P=(r,g,d)=>{const [x,y]=at(r,g),b=a+d/x;return pos(x,b,y)},edge=.0032;
    s.grow(10,6,(u,j)=>{const g=mix(-1.05,1.72,u);return [P(R0,g,-w),P(R1-edge,g,-w),P(R1,g,-w+edge),P(R1,g,w-edge),P(R1-edge,g,w),P(R0,g,w)][j]},j=>[big?STEEL:INK,big?[.24,.95,.35,0]:GLOSS],{crease:.93});
    if(big)s.grow(4,2,(u,j)=>P(R1+.0006,mix(-.18,.42,u),(j*2-1)*.0022),()=>[shine(CYAN,1.3),LIT]);
    for(const d of big?[-1,1]:[])s.grow(3,2,(u,j)=>P(R1+.0005,mix(-.78,-.52,u),d*w*.52+(j*2-1)*.0013),()=>[shine(ROSE,.9),[.5,0,0,.4]]);
  }
  yield;
  // horns: one either side of every bay, from the brow down to the floor
  for(const b of BAYS)for(const e of[-1,1]){
    const a=b+e*.112,A=(r,y,d=0)=>pos(r,a+d,y);
    s.horn([A(.926,-.1190),A(.900,-.1165),A(.862,-.1320),A(.812,-.1700),A(.778,-.2120),A(.782,-.2560,-e*.008),A(.812,-.3010,-e*.014)],u=>.0165*(1-.60*u)*(.30+.70*ease(u,0,.16)),()=>[BONE,SHELL],{steps:34,sides:12,wide:.36,lean:[cos(a),0,sin(a)]});
    // a stud where it is pinned to the brow
    const f=new Forge(1);f.at(...pos(.902,a,-.1085),0,-a,0);f.lathe([[.0062,-.004],[.0062,.0010],[.0046,.0026],[.0001,.0028]],12,{col:STEEL.reduce((h,v)=>h*256+Math.round(v*255),0)});s.add(f,CHROME);
  }
  yield;
  // an instrument in every bay
  for(const [i,b]of BAYS.entries()){
    const W=.086,q=[[.8868,-.1362],[.8160,-.1832]],lay=(u,v,h)=>{const a=b+(u-.5)*2*W,r=mix(q[1][0],q[0][0],v)-h*.555,y=mix(q[1][1],q[0][1],v)+h*.832;return pos(r,a,y)},N=a=>[-sin(a)*.555,.832,cos(a)*.555];
    glass.lay(10,4,(u,v)=>[lay(mix(.045,.955,u),mix(.08,.93,v),.0022),N(b+(u-.5)*2*W),[u,v,[1,3,2,0,0,2,3,1][i]+4*(i%3)]]);
    // its frame
    const fr=(x0,x1,y0,y1)=>s.grow(6,4,(u,j)=>{const X=mix(x0,x1,j===0||j===1?0:1),h=j===0||j===3?0:.0042;return y1===undefined?null:lay(mix(X,X,0),mix(y0,y1,u),h)},()=>[STEEL,[.18,1,.4,0]],{crease:.9}),fh=(v0,v1)=>s.grow(12,4,(u,j)=>lay(mix(.0,1,u),j<2?v0:v1,j===0||j===3?0:.0042),()=>[STEEL,[.18,1,.4,0]],{crease:.9});
    fr(0,.042,.02,.99);fr(.958,1,.02,.99);fh(.015,.075);fh(.935,.995);
  }
  yield;
  // cradles
  for(const [i,a]of CRADLES.entries()){cradle(s,aura,a,.798,-.1030,1,i);yield}
  heart(s,aura);yield;
  return {s,flow,glass,aura};
}
// A cradle: a stepped foot, a disc of light, three fingers and the field between them.
function cradle(s,aura,a,r,y,k,id){
  const c=pos(r,a,y),put=(d,b,h)=>[c[0]+d*k*sin(b),c[1]+h*k,c[2]-d*k*cos(b)];
  const foot=[[.112,-.0190],[.1105,-.0150],[.1060,-.0125],[.0960,-.0115],[.0930,-.0095],[.0915,-.0060],[.0880,-.0030],[.0770,-.0020],[.0745,-.0030],[.0730,-.0050],[.0660,-.0055]];
  s.grow(56,foot.length,(u,j)=>put(foot[j][0],u*TAU,foot[j][1]),j=>j===4||j===5?[shine(CYAN,.85),LIT]:j>7?[NIGHT,DARK]:[j<3?INK:STEEL,j<3?GLOSS:[.17,1,.40,0]],{ring:true,crease:.88});
  aura.lay(40,5,(u,v)=>[put(.0705*v,u*TAU,-.0035),[0,1,0],[v,u,0,10.5+id]]);
  aura.lay(28,8,(u,v)=>{const b=u*TAU,d=.0560*(1-.10*sin(v*PI));return [put(d,b,-.003+v*.150),[sin(b),0,-cos(b)],[u,v,0,id+.5]]});
  for(const b of[a+1.95,a-1.95,a]){
    // two to the sides, one behind: never between you and what they hold
    s.horn([put(.092,b,-.010),put(.103,b,.006),put(.1070,b,.030),put(.0990,b,.056),put(.0800,b,.078),put(.0655,b,.0895)],u=>k*(.0098*(1-u)**.75+.0008),(u)=>u>.90?[shine(id<6?CYAN:ROSE,1.1),LIT]:[BONE,SHELL],{steps:18,sides:10,wide:.58,lean:[cos(b),0,sin(b)]});
    const f=new Forge(1),[x,yy,z]=put(.098,b,-.004);f.at(x,yy,z,0,-b,0);f.box(0,0,0,.021*k,.013*k,.019*k,{bevel:.003*k,cap:0x5c6272,lip:0xaab2c2,side:0x20222b});s.add(f,[.26,.95,.3,0]);
  }
}
// The heart: at your back, in a cage, feeding both ends of the tube.
function heart(s,aura){
  const c=pos(.790,HEART,-.092),R=.058,put=(x,y,z)=>[c[0]+x,c[1]+y,c[2]+z];                      // z: towards the wall
  aura.lay(40,20,(u,v)=>{const g=v*PI,b=u*TAU,n=[sin(g)*cos(b),cos(g),sin(g)*sin(b)];return [put(n[0]*R,n[1]*R,n[2]*R),n,[u,v,0,36.5]]});
  const seat=[[.104,-.0300],[.1025,-.0260],[.0960,-.0235],[.0800,-.0225],[.0760,-.0205],[.0735,-.0165],[.0660,-.0190],[.0560,-.0260],[.0400,-.0340]];
  s.grow(60,seat.length,(u,j)=>put(seat[j][0]*cos(u*TAU),seat[j][1],seat[j][0]*sin(u*TAU)),j=>j===4||j===5?[shine(ROSE,1.2),[.5,0,0,.4]]:[j<3?INK:STEEL,j<3?GLOSS:CHROME],{ring:true,crease:.86,out:-1});
  for(let i=0;i<7;i++){const b=(i+.5)/7*TAU,P=(d,h,w=0)=>put(d*cos(b+w),h,d*sin(b+w));
    s.horn([P(.092,-.022),P(.099,.000,.05),P(.092,.030,.13),P(.070,.056,.24),P(.040,.071,.42)],u=>.0082*(1-u)**.8+.0009,u=>u>.92?[shine(ROSE,1.3),[.5,0,0,.4]]:[BONE,SHELL],{steps:18,sides:10,wide:.5,lean:[-sin(b),0,cos(b)]})}
  for(const e of[-1,1])for(const [d,w]of[[0,.0110],[.020,.0070]])                                   // the great vessels
    s.horn([put(e*.090,-.026-d*.4,.010-d),put(e*.140,-.030-d*.3,.046-d),put(e*.185,-.022,.096-d*.8),put(e*.228,-.010,.128-d*.4)],u=>w*(1+.10*cos(u*70)),u=>[d?NIGHT:INK,d?[.4,.6,.2,0]:GLOSS],{steps:34,sides:10});
}
// ------------------------------------------------------- the part that moves
// with the screen: the tray the DOM instruments lie on, the cradle of the core
// you are wearing, and the two orbs your hands never leave.
function* forward(w,h,deck){
  const s=new Skin(),aura=new Sheet(4),{width,height,top,point}=deck,o=point(0,0),ex=point(100,0),ey=point(0,height),px=(ex[0]-o[0])/100;
  let nx=0,ny=-(ey[2]-o[2]),nz=ey[1]-o[1];{const l=Math.hypot(ny,nz)||1;ny/=l;nz/=l;if(ny<0){ny=-ny;nz=-nz}}
  const on=(x,y,e)=>{const p=point(x,y);return [p[0],p[1]+ny*e,p[2]+nz*e]};
  // a frame with rounded corners: [out from the panel in px, up from its plane]
  const rim=[[-1,.0004],[1.5,.0030],[3.5,.0038],[8,.0038],[9.5,.0026],[11.3,.0026],[13,.0042],[24,.0050],[30,.0032],[34,-.0030],[37,-.0140],[33,-.0420]],hw=width/2,hh=height/2,cr=20,N=168;
  const loop=(u,d)=>{ // walk round the panel at a steady pace
    const R=cr+d,sx=hw-cr,sy=hh-cr,arc=PI/2*cr*3,L=4*arc+4*sx+4*sy;let q=u*L;
    for(const [cx,cy,a0,run,dx,dy]of[[sx,-sy,-PI/2,2*sy,0,1],[sx,sy,0,2*sx,-1,0],[-sx,sy,PI/2,2*sy,0,-1],[-sx,-sy,PI,2*sx,1,0]]){
      if(q<=arc){const a=a0+q/arc*PI/2;return [cx+R*cos(a),cy+R*sin(a)]}q-=arc;const a=a0+PI/2;if(q<=run)return [cx+R*cos(a)+dx*q,cy+R*sin(a)+dy*q];q-=run}
    return [sx,-sy-R]};
  // how thick the frame is, and never thicker than a phone held upright has room for
  const k=min(1,width/420,max(.42,(w/2-6-width/2)/37));
  s.grow(N,rim.length,(u,j)=>{const [x,y]=loop(u,rim[j][0]*k),q=clamp((y+hh)/height);return on(x,y+hh,rim[j][1]*(j>9?1-.4*q:1))},j=>j===4||j===5?[shine(ROSE,.8),[.5,0,0,.4]]:j<3?[STEEL,CHROME]:j>8?[NIGHT,[.4,.8,.2,0]]:[INK,GLOSS],{ring:true,crease:.90});
  yield;
  // cheeks: two curved arms out of the wall carry the tray. They hold it from behind, under the lip of the
  // frame; where there is no room beside it they come up from below instead.
  const beside=w/2-(hw+37*k)>58;
  const half=Math.atan2(point(hw+30*k,0)[0],-o[2]),reach=half+.135;
  for(const e of[-1,1]){
    const A=(r,a,y)=>pos(r,e*a,y),P=(x,y,z)=>on(e*(hw+x*k),y,z);
    if(beside){
      s.horn([P(16,height*.24,-.034),P(47,height*.17,-.022),A(.735,half+.085,-.128),A(.800,reach+.03,-.140),A(.872,reach+.085,-.150)],u=>.0135*(1-.18*u)*(.75+.25*k),()=>[INK,GLOSS],{steps:26,sides:12});
      s.horn([P(14,height*.82,-.036),P(46,height*.76,-.026),A(.690,half+.085,-.186),A(.770,reach+.05,-.206),A(.846,reach+.09,-.222)],u=>.0100*(.75+.25*k),()=>[BONE,SHELL],{steps:24,sides:10});
    }else{
      const [bx,by,bz]=P(-hw*.40,height,0),leg=(d,r,mat,z=0)=>s.horn([[bx-e*d,by+.050,bz-.070-z],[bx-e*d,by+.004,bz-.086-z],[(bx-e*d)*.985,mix(by,FLOOR,.34),-.742-z],[(bx-e*d)*.955,mix(by,FLOOR,.72),-.782-z],[(bx-e*d)*.93,FLOOR-.012,-.812-z]],r,()=>mat,{steps:44,sides:12});
      leg(0,u=>.0125*(1+.35*u*u),[INK,GLOSS]);leg(.026,u=>.0050*(1+.2*u),[STEEL,CHROME],.004);
    }
    // the orb, and the hand-worn cup under it
    const c=A(.682,reach,-.1165),R=.0235,put=(d,b,y)=>[c[0]+d*sin(b),c[1]+y,c[2]-d*cos(b)],cup=[[.012,-.052],[.0150,-.046],[.0140,-.038],[.0220,-.031],[.0325,-.0265],[.0350,-.0225],[.0338,-.0195],[.0300,-.0215],[.0270,-.0245]];
    s.grow(40,cup.length,(u,j)=>put(cup[j][0],u*TAU,cup[j][1]),j=>j===6?[shine(CYAN,1.0),LIT]:[j<3?INK:STEEL,j<3?GLOSS:CHROME],{ring:true,crease:.85});
    s.horn([put(0,0,-.046),A(.700,reach+.02,-.176),A(.745,reach+.05,-.200),A(.820,reach+.07,-.214)],()=>.0092,()=>[INK,GLOSS],{steps:18,sides:10});
    aura.lay(28,16,(u,v)=>{const g=v*PI,b=u*TAU,n=[sin(g)*sin(b),cos(g),-sin(g)*cos(b)];return [[c[0]+n[0]*R,c[1]+n[1]*R,c[2]+n[2]*R],n,[u,v,0,20.5+(e>0?1:0)]]});
  }
  yield;
  const r=-o[2]+.075,sy=(.5-top/h+.013)*r/1.3025,K=min(.92,.201*w/h/.098);
  cradle(s,aura,0,r,sy,K,7);
  return {s,aura};
}
const finish=g=>{for(;;){const q=g.next();if(q.done)return q.value}};
async function slowly(g,turn){for(;;){const q=g.next();if(q.done)return q.value;await turn()}}
// The grown part is the same for every screen: it is made once, kept as geometry,
// and sent to the chip again whenever a new cabin is opened.
let shell=null,growing=null;
const keep=p=>{const floor=new T.RingGeometry(.02,.8845,96,6);floor.rotateX(-PI/2);floor.translate(0,FLOOR,0);
  return {metal:p.s.geometry(),flow:p.flow.geometry(),glass:p.glass.geometry(),aura:p.aura.geometry(),floor,dome:new T.SphereGeometry(1,120,44,0,TAU,0,PI/2)}};
export function prepare(turn){return shell?Promise.resolve(shell):growing||=slowly(grown(),turn).then(p=>shell||=keep(p))}
// With `turn` it is built between frames and a promise is returned.
export function cabin(_,w,h,deck,turn=null){
  const parts=turn?(async()=>{await prepare(turn);return [shell,await slowly(forward(w,h,deck),turn)]})():[shell||=keep(finish(grown())),finish(forward(w,h,deck))];
  const build=([a,b])=>{
    const g=new T.Group(),U=room();g.position.z=2.605;const metal=alloy(U),light=auras(U),add=(geo,mat,order=0)=>{const m=new T.Mesh(geo,mat);m.renderOrder=order;m.frustumCulled=false;g.add(m);return m};
    add(a.metal,metal);add(b.s.geometry(),metal);add(a.flow,tube(U));add(a.glass,screens(U));const floor=drive({...U,spun:{value:0}});add(a.floor,floor);add(a.aura,light,3);add(b.aura.geometry(),light,4);
    // Unbroken hemisphere, no posts or opaque panels. A faint reflection
    // of the rim falls away towards the zenith.
    const glass=add(a.dome,new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec3 p;void main(){float g=exp(-43.*p.y)+.36*exp(-350.*abs(p.y-.014));gl_FragColor=vec4(.32,.083,.33,.43*g+.008);}'}),2);
    glass.position.y=-.044;
    U.pod.value[7].set(0,(.5-deck.top/h+.013)*(-deck.point(0,0)[2]+.075)/1.3025+.07,-(-deck.point(0,0)[2]+.075),.036);
    g.userData.update=t=>U.t.value=t;
    // The colour the cabin wears: that of the core in the drive, or the ship's own. `from` and `front`
    // belong to a change that is under way; `k` is for one that has no wave, only a slow turn.
    const own=[1.1,.04,.42],pick=(id,k,d)=>LIVERY[id]?.[k]||d;
    g.userData.dress=(from,to,front=9,k=1)=>{const a=LIVERY[from],b=LIVERY[to];U.own.value.set(+!!a,k*+!!b+(1-k)*+!!a,0,0);
      for(const q of['blood','hot','trim']){const A=pick(from,q,pick(to,q,[1,1,1])),B=pick(to,q,A);U[q+'A'].value.set(...A);U[q+'B'].value.set(...A.map((v,i)=>v+(B[i]-v)*k))}
      U.front.value=front;const h=front>1.1&&k>.5?b:a;U.lamp.value[6].set(...(h?h.blood.map(v=>v*v*1.1+.02):own))};
    // a moment of the drive being fed (drive-bay.mjs), or nothing: the cabin as it always is
    const rest=new T.Vector4(0,0,0,0);g.userData.well=()=>{const q=rest.w?rest:U.pod.value[7];return [q.x,q.y,q.z]};
    g.userData.moment=p=>{if(!rest.w)rest.copy(U.pod.value[7]);U.eye.value.set(...(p?p.lens.at:[0,0,0]));U.dim.value=p?p.dim:1;U.open.value=p?p.hatch:0;U.rev.value=p?p.rev:0;floor.uniforms.spun.value=p?p.spun:0;
      if(p){U.pod.value[7].set(...p.core.at,.040+.022*p.core.heat);U.lamp.value[7].multiplyScalar(.7+1.5*p.core.heat)}else U.pod.value[7].copy(rest)};
    g.userData.metal=mat=>{const m=alloy({...U,mat});return m};
    // which cradles are full, and what colour each core shines; the last is the one you wear
    g.userData.cores=list=>{for(let i=0;i<8;i++)if(i!==6){const c=list?.[i];U.lamp.value[i].set(...(c?c.map(v=>.95*(v/255)**2.2):[0,0,0]))}};
    g.userData.dress(null,null);return g;
  };
  return turn?parts.then(build):build(parts);
}

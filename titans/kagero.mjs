// KAGERO, the Severed Blade. A swordsman with no body left under the armour,
// standing on still water in front of a moon it cut in half. It steps out of
// time the way the ship does: three of it, and only one is there.
import {T,V,PI,TAU,clamp,mix,ease,out,back,rng,hex,Forge,sector,alloy,brushed,studio,neon,halo,motes,mist,noiseField,dataMap,once,rest} from './kit.mjs';
import {swing,gather,elbow} from './fury.mjs';
import {createKatana,sheathGeometry,bladeSteel,bladeGeometry,circle,weave} from './katana.mjs';
import {createShore} from './shore.mjs';

const LAC=0x24242f,DARK=0x131319,GOLD=0xf0c070,LACE=0xb01230,MOON=0xdff3ff,CYAN=0x7df0ff,RED=0xff2a4c;
const P=(r,a)=>[Math.cos(a)*r,Math.sin(a)*r];
// ------------------------------------------------------------------- cloth
// Torn silk: many strips, one draw. They hang from the belt or stream from the
// neck, move on the same wind, and are lined with red.
const CLOTH={
 vertexShader:`attribute vec4 root,way,cut;varying vec2 q;varying vec3 n,e;varying float sd,fr,kind;uniform float time,wind,lift;
  vec3 path(float v){vec3 d=normalize(way.xyz);float L=cut.x,s=cut.z,t=time*(1.05+.25*fract(s*7.3));float k=v*v*(3.-2.*v)*.6+v*.4;
   vec3 p=root.xyz+d*L*v;float a=way.w;
   p.x+=(sin(t*1.7-v*4.2+s*9.)*.075+sin(t*2.9-v*8.1+s*23.)*.028)*L*k*a-wind*L*v*v*.34;
   p.z+=(cos(t*1.3-v*3.7+s*13.)*.085+sin(t*3.3-v*9.+s*5.)*.024)*L*k*a-.06*L*v*v;
   p.y+=(sin(t*1.9-v*5.+s*3.)*.035*L*k)*a+lift*L*v*v;return p;}
  void main(){float v=uv.y,x=uv.x-.5;vec3 p=path(v),d=normalize(path(v+.02)-path(v-.02));float ya=root.w;
   vec3 across=normalize(vec3(cos(ya),.0,-sin(ya))-d*dot(vec3(cos(ya),0.,-sin(ya)),d));
   float fold=sin(x*9.+v*3.+cut.z*17.+time*.9)*.016*(1.-.4*v);vec3 nn=normalize(cross(across,d));
   float w=cut.y*mix(1.,cut.w,v);p+=across*x*w+nn*(fold+x*x*-.10*w);
   nn=normalize(nn+across*(-cos(x*9.+v*3.+cut.z*17.+time*.9)*.42));
   q=uv;sd=cut.z;fr=way.w;kind=root.y>-.3?1.:0.;vec4 m=modelViewMatrix*vec4(p,1.);n=normalMatrix*nn;e=-m.xyz;gl_Position=projectionMatrix*m;}`,
 fragmentShader:`varying vec2 q;varying vec3 n,e;varying float sd,fr,kind;uniform sampler2D map;uniform vec3 face,lining,rim;uniform float fade,burn,time;
  void main(){float a=texture2D(map,vec2(q.x*.55+sd*3.1,q.y*.16+sd)).r,b=texture2D(map,vec2(q.x*2.1+sd*5.3,q.y*.62-sd)).g;
   float tear=.70+.46*a-.10*abs(q.x-.5);float side=min(q.x,1.-q.x);
   if(q.y>tear||side<(b-.46)*.12*smoothstep(.2,1.,q.y))discard;
   vec3 N=normalize(n),V=normalize(e);bool front=gl_FrontFacing;if(!front)N=-N;if(kind>.5)front=!front;
   vec3 L=normalize(vec3(-.35,.75,.55)),L2=normalize(vec3(.7,.1,-.65));
   float wv=q.y*420.,weave=.90+.14*sin(wv+b*4.)*clamp(1.6-fwidth(wv)*.7,0.,1.);float pat=smoothstep(.47,.5,fract(q.y*7.+floor(q.x*4.)*.5))*smoothstep(.36,.33,abs(fract(q.x*4.)-.5));
   vec3 c=(front?face*(1.+.35*pat):lining)*weave;
   float l=.16+.72*pow(max(0.,dot(N,L)*.5+.5),2.)+.55*pow(max(0.,dot(N,L2)),2.);
   vec3 col=c*l;float f=pow(1.-max(0.,dot(N,V)),3.);col+=rim*f*(front?.55:.25);
   float hem=smoothstep(tear-.05,tear-.012,q.y);col+=burn*vec3(1.,.16,.20)*hem*(.75+.5*sin(time*7.+q.x*30.+sd*50.));
   gl_FragColor=vec4(col*fade,1.);}`};
function silk(strips){
 const g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(1,1,5,18);b.translate(.5,.5,0);
 const uv=b.attributes.uv,p=b.attributes.position;for(let i=0;i<uv.count;i++)p.setXYZ(i,uv.getX(i),uv.getY(i),0);
 g.index=b.index;g.setAttribute('position',p);g.setAttribute('uv',uv);
 const a=[[],[],[]];for(const s of strips){a[0].push(...s.at,s.yaw||0);a[1].push(...(s.dir||[0,-1,0]),s.free??1);a[2].push(s.len,s.w,s.seed,s.flare??1)}
 ['root','way','cut'].forEach((k,i)=>g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(a[i]),4)));g.instanceCount=strips.length;
 const map=weave();
 const L=c=>hex(c).convertLinearToSRGB(),m=new T.ShaderMaterial({...CLOTH,side:T.DoubleSide,uniforms:{time:{value:0},wind:{value:0},lift:{value:0},map:{value:map},face:{value:L(0x34344a)},lining:{value:L(0xb8142c)},rim:{value:L(0x9fc4ff)},fade:{value:1},burn:{value:.25}}});
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.u=m.uniforms;return o;
}
// ------------------------------------------------------------------- the cut
// One stroke of the sword, seen edge on: it runs along its line and is gone.
const STROKE={transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
 vertexShader:`uniform vec3 at;uniform vec2 size;uniform float turn,bow;varying vec2 p;void main(){p=position.xy;vec4 v=viewMatrix*vec4(at,1.);vec2 k=vec2(p.x*size.x,p.y*size.y+bow*(1.-p.x*p.x));float c=cos(turn),s=sin(turn);v.xy+=mat2(c,s,-s,c)*k;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying vec2 p;uniform float k,power;uniform vec3 tint;void main(){
  float run=k<.30?k/.30:1.,gone=max(0.,(k-.30)/.70);float x=p.x*.5+.5;
  float lead=smoothstep(run+.02,run-.10,x),tail=smoothstep(gone*1.05-.22,gone*1.05,x);
  float w=(1.-p.x*p.x)*mix(1.,.30,gone)*(.55+.45*smoothstep(0.,.8,x));float y=p.y;
  float d=y>0.?y/max(w,1e-3):-y/max(w*.34,1e-3);
  float core=smoothstep(.30,.10,d),body=max(0.,1.-d);body*=body;
  float a=lead*tail*power*(1.-gone*gone);
  vec3 c=tint*body*1.15+mix(tint,vec3(1.),.88)*core*1.25;gl_FragColor=vec4(c*a,clamp(core+body*.5,0.,1.)*a);}`};
function strokes(n){
 const g=new T.Group(),card=new T.PlaneGeometry(2,2,24,1),list=[];
 for(let i=0;i<n;i++){const m=new T.Mesh(card,new T.ShaderMaterial({...STROKE,uniforms:{at:{value:V()},size:{value:new T.Vector2()},turn:{value:0},bow:{value:0},k:{value:0},power:{value:1},tint:{value:new T.Color()}}}));m.visible=false;m.frustumCulled=false;m.renderOrder=44;g.add(m);list.push(m)}
 let i=0;const tint=new Map(),col=c=>{let q=tint.get(c);if(!q)tint.set(c,q=hex(c).convertLinearToSRGB());return q};
 return {group:g,begin(){i=0;for(const m of list)m.visible=false},
  put(at,{len=1,wide=.2,turn=0,k=0,power=1,color=CYAN,bow=.1}={}){if(i>=n||k<0||k>=1||power<.01)return;const m=list[i++],u=m.material.uniforms;m.visible=true;u.at.value.copy(at);u.size.value.set(len,wide);u.turn.value=turn;u.bow.value=bow*len;u.k.value=k;u.power.value=power;u.tint.value.copy(col(color))},
  dispose(){card.dispose();list.forEach(m=>m.material.dispose())}};
}
// ------------------------------------------------------------------ the armour
function helmet(f,g){
 const L=hex(LAC),D=hex(DARK),G=hex(GOLD),R=hex(LACE);
 // the bowl: twenty plates, a gilt rib on every seam
 const prof=[[.218,-.02],[.226,.045],[.214,.115],[.180,.178],[.118,.222],[.045,.240],[.0001,.242]];
 f.at(0,.045,-.015,-.06,0,0,[1,1,1.10]);f.lathe(prof,20,{smooth:false,col:(i,j)=>L.clone().multiplyScalar(.85+.3*(j%2))});
 for(let j=0;j<20;j++){const a=j/20*TAU;for(let i=0;i<prof.length-2;i++){const p=(k,e)=>V(prof[k][0]*Math.sin(a)*e,prof[k][1],prof[k][0]*Math.cos(a)*e);f.rod(p(i,1.005),p(i+1,1.005),.0042,5,{col:G,smooth:false})}}
 f.rod(V(0,.236,0),V(0,.262,0),.030,12,{r2:.014,col:G});
 // the rim, and the peak over the eyes
 f.at(0,.030,-.015,-.06,0,0,[1,1,1.10]);f.lathe([[.224,-.018],[.238,-.014],[.238,.010],[.224,.014]],40,{smooth:false,col:G});
 for(let i=0;i<9;i++){const a0=mix(PI*.20,PI*.80,i/9),a1=mix(PI*.20,PI*.80,(i+1)/9);f.at(0,.062,-.005,PI/2+.13,0,0);sector(f,.205,.318,a0-.002,a1+.002,-.006,.008,1,{bevel:.003,cap:L,lip:G,side:D})}
 for(let i=0;i<14;i++){const a=mix(PI*.21,PI*.79,(i+.5)/14);f.at(0,.062,-.005,PI/2+.13,0,0);f.rod(V(...P(.304,a),-.014),V(...P(.304,a),-.007),.0058,6,{col:G})}
 // the neck guard: four hanging tiers laced in red
 const A0=PI*.40,AR=PI*1.20;
 for(let i=0;i<4;i++){
  const y=.010-i*.062,r0=.238+i*.034,r1=.268+i*.042,h=.072;f.at(0,y,-.02,0,0,0,[1,1,1.06]);
  f.lathe([[r1,-h],[r1+.012,-h],[r1+.013,-h+.008],[r0+.012,-.004],[r0+.010,0]],34,{smooth:false,arc:AR,start:A0,col:q=>q===1||q===0?G:L});
  f.lathe([[r0,0],[r1,-h]],34,{smooth:false,arc:AR,start:A0,col:R.clone().multiplyScalar(.35)});
  for(let j=0;j<26;j++){const a=A0+(j+.5)/26*AR,rr=mix(r0,r1,.42)+.013;f.at(Math.sin(a)*rr,y-h*.40,-.02+Math.cos(a)*rr*1.06,0,a,0);f.box(0,0,0,.0105,.040,.007,{bevel:.002,cap:R,side:R.clone().multiplyScalar(.5)})}
 }
 // the front of it turns back on itself, one leaf each side
 for(const s of[-1,1]){f.at(s*.232,-.002,.110,0,s*.66,-s*.16);f.extrude((s>0?[[-.02,-.070],[.075,-.060],[.112,0],[.100,.072],[.030,.088],[-.02,.050]]:[[.02,.050],[-.030,.088],[-.100,.072],[-.112,0],[-.075,-.060],[.02,-.070]]),-.008,.010,{bevel:.006,cap:L,lip:G,side:D});
  f.at(s*.268,.012,.140,0,s*.66,-s*.16);for(let i=0;i<14;i++){const a=.5+i/14*(TAU-1),b=a+TAU/14*.8;f.extrude([P(.022,a),P(.029,a),P(.029,b),P(.022,b)],.006,.012,{cap:G,side:G})}}
 f.at();
}
// The moon on its brow. One horn has been cut clean off, and has not fallen.
function crest(gold){
 const g=new T.Group(),f=new Forge(2),h=new Forge(2),G=hex(0xffd890),e=hex(GOLD).multiplyScalar(.5),arc=(f,a0,a1,n)=>{const o=[],i=[];for(let k=0;k<=n;k++){const u=k/n,a=mix(a0,a1,u);o.push(P(.385,a));i.push([Math.cos(a)*.345,Math.sin(a)*.345+.056])}f.extrude([...o,...i.reverse()],-.011,.013,{bevel:.007,backBevel:.004,cap:G,lip:hex(0xffffff),side:e})};
 const c0=PI*.90,c1=PI*2.10,cutAt=PI*1.83;arc(f,c0,cutAt,40);arc(h,cutAt,c1,16);
 const whole=f.mesh(gold),part=h.mesh(gold);g.add(whole,part);
 const a=P(.389,cutAt),b=[Math.cos(cutAt)*.341,Math.sin(cutAt)*.341+.056],glow=neon([{points:[V(...a,.010),V(...b,.010)]}],{width:.030,core:.34,power:1,color:RED});g.add(glow);
 part.userData.home=V(Math.cos(cutAt+.25)*.052,.050,.0);return {g,part,glow};
}
function mask(f){
 const L=hex(0x3a0c16),D=hex(0x18060a),G=hex(GOLD),H=V(0,-.05,-.05),
  q={br:V(0,.036,.218),tip:V(0,-.052,.286),ns:V(.036,-.060,.236),ci:V(.072,-.018,.216),co:V(.166,-.004,.120),jc:V(.158,-.130,.080),mc:V(.076,-.104,.206),ul:V(0,-.080,.240),ll:V(0,-.150,.226),ch:V(0,-.222,.212),cs:V(.062,-.212,.176),jl:V(.122,-.186,.106)};
 const m=v=>V(-v.x,v.y,v.z),face=(a,c,k=1)=>{for(const s of[1,-1]){const p=a.map(n=>s>0?q[n].clone():m(q[n]));let e=p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));if(e.dot(p[0].clone().sub(H))<0)p.reverse();f.face(p,c.clone().multiplyScalar(k))}};
 f.at(0,.02,0);
 face(['br','tip','ns'],L,1.5);face(['br','ns','ci'],L,1.1);face(['ci','ns','mc'],L,1.35);face(['ci','mc','co'],L,1.0);face(['co','mc','jc'],L,.78);face(['ns','tip','ul'],L,.7);face(['ns','ul','mc'],L,1.15);
 face(['mc','ll','ch'],L,1.2);face(['mc','ch','cs'],L,.95);face(['mc','cs','jl'],L,.8);face(['mc','jl','jc'],L,.65);
 // the open mouth, the teeth
 for(const s of[1,-1]){const o=[V(0,-.082,.214),V(s*.074,-.104,.196),V(0,-.150,.204)];f.face(s>0?o.reverse():o,hex(0x050203))}
 for(const [x,y,d,l]of[[.018,-.084,-1,.026],[.040,-.090,-1,.040],[.060,-.098,-1,.020],[.022,-.148,1,.022],[.046,-.134,1,.034]])for(const s of[1,-1])f.rod(V(s*x,y,.226-x*.35),V(s*x*.98,y+d*l,.232-x*.35),.0075,6,{r2:.0008,col:hex(0xfff0d0),smooth:false});
 // the scowl: two brows forged into one, and the lines of the cheek
 for(const s of[1,-1]){const o=[[.006,.026],[.060,.050],[.168,.112],[.176,.082],[.120,.030],[.050,.004],[.010,-.004]];f.at(0,.028,.168,0,s*.30,0);f.extrude(s>0?[...o].reverse():o.map(([x,y])=>[-x,y]),-.02,.050,{bevel:.012,cap:hex(0x4a1020),lip:G,side:D});
  f.at(0,.02,0);f.rod(V(s*.012,-.074,.246),V(s*.110,-.128,.170),.0068,6,{r2:.001,col:hex(0xe8e0d8),smooth:false})}
 f.at();
}
function plateRows(f,rows,{w,h,step,flare=0,deep=.03,laces=7,curve=0,first=0}){
 const L=hex(LAC),D=hex(DARK),G=hex(GOLD),R=hex(LACE),base=f.m.clone();
 for(let i=0;i<rows;i++){
  const W=w*(1+flare*i),y=-i*step,z=first+i*.010;f.m.copy(base).multiply(new T.Matrix4().makeTranslation(0,y,z));
  const n=6,top=[],bot=[];for(let k=0;k<=n;k++){const x=mix(-W/2,W/2,k/n);top.push([x,h/2-curve*(x*x)/(W*W)*4]);bot.push([x,-h/2-curve*(x*x)/(W*W)*4])}
  f.extrude([...bot,...top.reverse()],-deep/2,deep/2,{bevel:.008,backBevel:.006,cap:i===rows-1?L.clone().multiplyScalar(1.15):L,lip:G,side:D});
  for(let k=0;k<laces;k++){const x=mix(-W/2,W/2,(k+.5)/laces),c=curve*(x*x)/(W*W)*4;f.box(x-.008,h*.14-c,deep/2+.004,.0095,h*.62,.008,{bevel:.002,cap:R,side:R.clone().multiplyScalar(.5)});f.box(x+.008,h*.14-c,deep/2+.004,.0095,h*.62,.008,{bevel:.002,cap:R.clone().multiplyScalar(.8),side:R.clone().multiplyScalar(.4)})}
 }
 f.m.copy(base);
}
function torso(f){
 const L=hex(LAC),D=hex(DARK),G=hex(GOLD),R=hex(LACE);
 const y0=.215,H=.108,rr=[.395,.400,.388,.366,.338,.312];
 for(let i=0;i<6;i++){
  const y=y0-i*H,r=rr[i];f.at(0,y,0,0,0,0,[1,1,.74]);
  f.lathe([[r-.03,-H-.006],[r+.012,-H+.004],[r+.020,-H+.018],[r+.008,-.006],[r-.02,.004]],44,{smooth:false,col:q=>q===1?G:q===0?D:L});
  for(let j=0;j<30;j++){const a=-PI*.62+(j+.5)/30*PI*1.24,k=r+.016;f.at(Math.sin(a)*k,y-H*.42,Math.cos(a)*k*.74,0,Math.atan2(Math.sin(a)/1,Math.cos(a)/.74),0);f.box(0,0,0,.013,H*.52,.008,{bevel:.0025,cap:R,side:R.clone().multiplyScalar(.45)})}
 }
 // breastplate: a broken ring in gold, cut through the middle
 f.at(0,.115,.300,-.10,0,0);f.extrude([[-.225,-.115],[.225,-.115],[.255,.060],[.170,.140],[-.170,.140],[-.255,.060]],-.03,.018,{bevel:.018,cap:hex(0x2e2e3c),lip:G,side:D});
 for(let i=0;i<34;i++){const a=.62+i/34*(TAU-.72),b=a+TAU/34*.98,w=.018*(.5+.5*Math.sin(i/34*PI)),sh=Math.sin(a-.9)>0?.008:-.008;f.at(.0+sh*.8,.118+sh,.322,-.10,0,0);f.extrude([P(.074-w*.4,a),P(.074+w,a),P(.074+w,b),P(.074-w*.4,b)],0,.010,{bevel:.002,cap:G,lip:hex(0xfff0c8),side:G})}
 // straps, collar, belt
 for(const s of[-1,1]){f.at(s*.235,.262,.02,.0,0,-s*.16);f.box(0,0,0,.115,.055,.50,{bevel:.016,cap:L,lip:G,side:L});f.at(s*.235,.245,.262,-.35,0,-s*.10);f.box(0,0,0,.080,.115,.030,{bevel:.010,cap:D,lip:G,side:D});f.rod(V(0,.0,.012),V(0,.0,.030),.020,10,{col:G})}
 f.at(0,.285,-.02,0,0,0,[1,1,.86]);f.lathe([[.150,-.03],[.205,-.01],[.200,.045],[.168,.070]],26,{smooth:false,col:q=>q===2?G:D});
 f.at(0,-.415,0,0,0,0,[1,1,.76]);f.lathe([[.300,-.055],[.338,-.045],[.345,.0],[.338,.045],[.300,.055]],40,{smooth:false,col:(q,j)=>j%8===0?G:hex(0x6a0c1e)});
 f.at(0,-.415,.268);f.box(0,0,0,.135,.085,.03,{bevel:.014,cap:G,lip:hex(0xfff0c8),side:hex(GOLD).multiplyScalar(.5)});
 // the skirt of plates
 for(const [a,w]of[[-1.18,.19],[-.58,.21],[0,.21],[.58,.21],[1.18,.19]]){f.at(Math.sin(a)*.315,-.520,Math.cos(a)*.245,-.20,a*.92,0);plateRows(f,4,{w,h:.098,step:.088,flare:.075,laces:6,curve:.012})}
 f.at();
}
function shoulder(f){plateRows(f,6,{w:.345,h:.094,step:.080,flare:.022,laces:9,curve:.016,first:.02});const G=hex(GOLD);f.box(0,.066,.02,.36,.044,.045,{bevel:.012,cap:hex(0x2e2e3c),lip:G,side:hex(DARK)});for(const x of[-.12,0,.12])f.rod(V(x,.066,.04),V(x,.066,.054),.015,8,{col:G})}
// A length of sleeved arm, one unit long up +y.
function limb(fore){
 const f=new Forge(1.5),L=hex(LAC),D=hex(DARK),G=hex(GOLD),C=hex(0x1c1824);
 f.lathe(fore?[[.052,0],[.078,.10],[.080,.34],[.060,.78],[.046,1]]:[[.070,0],[.090,.22],[.084,.62],[.062,1]],14,{smooth:true,col:C});
 if(fore){for(const a of[-.9,-.45,0,.45,.9]){f.at(Math.sin(a)*.070,.44,Math.cos(a)*.070,.05,a,0);f.box(0,0,0,.030,.62,.016,{bevel:.006,cap:L,lip:G,side:D})}f.at(0,.80,0);f.lathe([[.058,-.03],[.076,-.02],[.076,.03],[.058,.04]],16,{smooth:false,col:G});f.at(0,.12,0);f.lathe([[.076,-.03],[.092,-.02],[.092,.03],[.076,.04]],16,{smooth:false,col:G})}
 else{f.at(0,.92,.03);f.rod(V(0,0,.03),V(0,0,.075),.060,12,{r2:.035,col:G})}
 return f;
}
function hand(){
 const f=new Forge(2),L=hex(0x2a2632),G=hex(GOLD);
 f.box(0,0,.030,.078,.105,.030,{bevel:.012,cap:hex(LAC),lip:G,side:L});f.box(0,.0,0,.074,.098,.052,{bevel:.014,cap:L,side:L});
 for(let i=0;i<4;i++){const y=.036-i*.024;f.rod(V(.034,y,.012),V(.052,y,-.022),.0135,7,{col:L});f.rod(V(.052,y,-.022),V(.016,y-.002,-.050),.0125,7,{r2:.010,col:L})}
 f.rod(V(-.030,.030,.0),V(-.030,.012,-.044),.0145,7,{r2:.011,col:L});return f;
}
// ------------------------------------------------------------------- a shadow of it
const GHOST=()=>new T.ShaderMaterial({transparent:true,depthWrite:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{tint:{value:hex(CYAN).convertLinearToSRGB()},k:{value:0},t:{value:0}},
 vertexShader:'varying vec3 n,e,w;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;w=m.xyz;gl_Position=projectionMatrix*m;}',
 fragmentShader:`varying vec3 n,e,w;uniform vec3 tint;uniform float k,t;void main(){float d=abs(dot(normalize(n),normalize(e))),f=pow(1.-d,1.7);float line=.72+.28*sin(w.y*5.5+t*13.);
  float eat=fract(sin(dot(floor(w.xy*7.),vec2(12.99,78.2)))*43758.5);if(eat>k*1.25)discard;
  vec3 c=tint*(.10+1.15*f)*line+vec3(.8)*pow(f,5.);gl_FragColor=vec4(c*k,(.42+.4*f)*k);}`});

// Where the sword is: the hand, the way it points, the way its edge looks.
const POSE={
 wait:{h:[.24,-.17,.50],d:[.36,.925,.10],e:[-.6,.2,.77]},          // upright by the shoulder
 low:{h:[.02,-.36,.52],d:[.80,-.52,.30],e:[.5,.8,.3]},              // the point trails, inviting
 sheath:{h:[-.20,-.34,.50],d:[-.80,-.50,-.34],e:[-.5,.85,0]},        // at the hip, still in the scabbard
 high:{h:[.10,.60,.34],d:[.30,.72,-.62],e:[0,.6,.8]},               // over the head
 left:{h:[-.34,.10,.50],d:[-.80,.58,.10],e:[.6,.8,0]},right:{h:[.40,.12,.50],d:[.86,.50,.10],e:[-.6,.8,0]},
 guard:{h:[.24,-.16,.60],d:[-.86,.50,.12],e:[.45,.86,.2]}};          // across the body
const Q0=new T.Quaternion(),Q1=new T.Quaternion(),M4=new T.Matrix4();
for(const p of Object.values(POSE)){p.h=V(...p.h);const y=V(...p.d).normalize(),x=V(...p.e);x.addScaledVector(y,-x.dot(y)).normalize();const z=V().crossVectors(x,y);p.q=new T.Quaternion().setFromRotationMatrix(M4.makeBasis(x,y,z))}
const aimQ=(d,e,o)=>{const y=d.clone().normalize(),x=e.clone().addScaledVector(y,-e.dot(y)).normalize();return o.setFromRotationMatrix(M4.makeBasis(x,y,V().crossVectors(x,y)))};

export async function create({renderer,low}){
 const rt=studio(renderer,{sky:0x26304a,ground:0x12060c,power:1.0,blur:.03,panels:[[0xe8f2ff,8,[-.55,.9,.5],3.2,3.0],[0xffffff,4,[.85,.6,.35],1.6,4],[0xbfdcff,5,[.2,1,-.6],6,1.6],[0xff3050,4.2,[1,-.1,-.3],1.8,6],[0xff4a5c,2.6,[-1,-.25,-.1],1.4,5],[0xfff0dc,1.6,[0,.1,1],5,.6]]});
 const env=rt.texture,boss=new T.Group(),body=new T.Group();boss.add(body);
 const plate=brushed(4),armour=alloy({plate,envMap:env,envMapIntensity:1.25,roughness:.62,metalness:.82,fog:false},{rim:0xa8d0ff,rimPower:.55,rimWidth:2.6,rimDir:[-.45,.8,-.15]}),
  gold=alloy({plate,color:0xffe0a8,envMap:env,envMapIntensity:1.7,roughness:.5,metalness:.9,emissive:0x7a4408,emissiveIntensity:.35,fog:false},{rim:0xfff0c8,rimPower:.35,rimWidth:2.4,rimDir:[-.3,.8,0]}),
  flesh=alloy({envMap:env,envMapIntensity:1.1,roughness:.34,metalness:.35,fog:false,side:T.DoubleSide},{rim:0xff4a60,rimPower:.45,rimWidth:2.4,rimDir:[.6,.2,-.3]});
 await rest();
 // ---- the head
 const head=new T.Group();head.position.set(0,.545,.015);body.add(head);
 {const f=new Forge(1.5);helmet(f);const pot=f.mesh(armour);pot.position.y=.062;head.add(pot);await rest();const g=new Forge(1.5);mask(g);const face=g.mesh(flesh);head.add(face);head.face=face;}
 const horn=crest(gold);horn.g.position.set(0,.525,.235);horn.g.rotation.x=-.10;head.add(horn.g);
 const hollow=new T.Mesh(new T.SphereGeometry(.172,18,12),new T.MeshBasicMaterial({color:0x020103,fog:false}));hollow.position.set(0,.0,.0);hollow.scale.set(1,1.1,1);head.add(hollow);
 const slit=s=>[V(s*.036,.002,.232),V(s*.080,.016,.220),V(s*.132,.046,.184)],eyes=neon([{points:slit(1)},{points:slit(-1)}],{width:.040,core:.44,power:1,color:0xbff4ff}),look=[1,-1].map(s=>{const h=halo(CYAN,.30,.6);h.position.set(s*.082,.018,.235);head.add(h);return h});head.add(eyes);
 await rest();
 // ---- the body it no longer has
 {const f=new Forge(1.5);torso(f);body.add(f.mesh(armour))}await rest();
 const sleeves=[-1,1].map(s=>{const f=new Forge(1.5),g=new T.Group();shoulder(f);g.add(f.mesh(armour));g.position.set(s*.505,.215,.075);g.rotation.set(-.10,s*.62,s*.26,'YXZ');body.add(g);return g});await rest();
 const upper=limb(false),fore=limb(true),fist=hand(),arms=[-1,1].map(s=>{const a=upper.mesh(armour),b=fore.mesh(armour),h=fist.mesh(armour);body.add(a,b,h);return {s,a,b,h,joint:V(s*.42,.185,.05),pole:V(s*.85,-.75,.05)}});
 const r=rng(17),strips=[];
 for(let i=0;i<15;i++){const a=mix(-2.5,2.5,i/14)+(r()-.5)*.1,b=Math.abs(a)>1.5;strips.push({at:[Math.sin(a)*.29,-.46,Math.cos(a)*.215],yaw:a,dir:[Math.sin(a)*.34,-1,Math.cos(a)*.20-(b?.15:0)],len:(b?1.42:1.10)+.34*r(),w:.25+.08*r(),seed:r(),flare:1.35+.5*r(),free:.9})}
 for(const s of[-1,1])for(let i=0;i<3;i++)strips.push({at:[s*(.30-.07*i),.20-.05*i,-.17],yaw:PI,dir:[s*(.30-.1*i),-1,-.28],len:1.35+.2*r(),w:.32,seed:r(),flare:1.3,free:.8});
 for(const [y,l,w]of[[.30,2.35,.15],[.26,1.95,.12]])strips.push({at:[-.10,y,-.16],yaw:.4,dir:[-1,.16+.1*r(),-.34],len:l,w,seed:r(),flare:.75,free:1.5});
 const cloth=silk(strips);body.add(cloth);
 const ring=circle();ring.position.set(0,.36,-.62);boss.add(ring);
 const back1=halo(RED,2.7,.20,{order:3}),back2=halo(0x5a8cff,3.6,.10,{order:2});back1.position.set(0,.30,-.85);back2.position.set(0,.2,-.95);boss.add(back1,back2);
 const breath=[[-.28,-1.40,.05,1.9,.95,0x7a2038,.42,3],[.30,-1.52,-.25,2.3,1.0,0x39507e,.36,8]].map(([x,y,z,w,h,c,p,s])=>{const o=mist({w,h,color:c,power:p,seed:s,scale:[1.1,.8],speed:.05,fade:.35});o.position.set(x,y+.35,z);body.add(o);return o});
 await rest();
 // ---- the sword. A second one is drawn when the first is not enough.
 const swords=[];for(let i=0;i<2;i++){const k=await createKatana({env,metal:armour,ink:i?0xff5a78:0x49dcff,edge:i?0xffd0d8:0xe8fbff});k.group.scale.setScalar(1.42);boss.add(k.group);swords.push(k);await rest()}
 const sheath=new T.Mesh(sheathGeometry(),armour);sheath.scale.setScalar(1.42);boss.add(sheath);
 const glint=halo(0xffffff,1.0,1,{x:3.2,y:.10,order:46}),glint2=halo(CYAN,.8,1,{x:.10,y:2.2,order:46});boss.add(glint,glint2);
 // ---- two that are not there
 const ghosts=[];{const list=[];boss.traverse(o=>{if(o.isMesh&&(o.material===armour||o.material===gold||o.material===flesh||o.material===swords[0].steel)&&o!==sheath&&!swords[1].group.children.includes(o))list.push(o)});
  for(let i=0;i<3;i++){const g=new T.Group(),m=GHOST(),twins=list.map(o=>{const c=new T.Mesh(o.geometry,m);c.matrixAutoUpdate=false;c.renderOrder=16;c.frustumCulled=false;g.add(c);return [o,c]});g.visible=false;boss.add(g);
   ghosts.push({g,m,k:0,pose(){g.updateWorldMatrix(true,false);for(const [o,c]of twins){o.updateWorldMatrix(true,false);c.matrix.copy(INV).multiply(o.matrixWorld);c.matrixWorldNeedsUpdate=true}}})}}
 const INV=new T.Matrix4();
 const cuts=strokes(12);cuts.group.frustumCulled=false;boss.add(cuts.group);
 const world=await createShore({env,low,armour,gold});await rest();

 // ------------------------------------------------------------------ motion
 const H=[V(),V()],QH=[new T.Quaternion(),new T.Quaternion()],A=V(),B=V(),C=V(),E=V(),UP=V(0,1,0),D0=V();
 const bone=(m,a,b)=>{m.position.copy(a);D0.copy(b).sub(a);const l=D0.length();m.quaternion.setFromUnitVectors(UP,D0.normalize());m.scale.set(1,l,1)};
 const hold=(w,p,q)=>{H[w].copy(p);QH[w].copy(q)};
 const blend=(w,p,k)=>{H[w].lerp(p.h,k);QH[w].slerp(p.q,k)};
 const flipped=Object.fromEntries(Object.entries(POSE).map(([n,p])=>{const h=p.h.clone();h.x*=-1;const y=V(0,1,0).applyQuaternion(p.q),x=V(1,0,0).applyQuaternion(p.q);y.x*=-1;x.x*=-1;return [n,{h,q:aimQ(y,x,new T.Quaternion())}]}));
 const seen={from:0,to:0};
 return {boss,world,env:rt,fog:{color:0x1c1a34,density:.0058},light:{hemi:[0xb8ccf4,0x3a0e1a,.85],key:[0xe6f0ff,3.3,-4,9,6],fill:[0x9cb8ff,1.3,6,4,5],kick:[0xff3a54,2.4,5,-1,-4]},
  dark:{hemi:[0xffb0b8,0x3a0610,.75],key:[0xffd8d8,2.7,-4,9,6],fill:[0xff6a7c,1.4,6,4,5],kick:[0xff1a3c,3.4,5,-1,-4],fog:0x34101e,density:.0064},higher:0,
  depth:56,tilt:.10,fit:.77,low:-1.30,bloom:1.05,vignette:.34,knee:.62,strikes:true,
  frame(s){
   const {t,arrive:k,phase,flash,thump,heat,rage}=s,m=s.motion,act=s.act,X=s.extra||{},two=s.asc?ease(.42,.62,s.asc.u):s.form?1:0;this.higher=two;
   world.tick?.(t,{thump,heat,two,aspect:s.aspect,motion:m,dead:s.dead,arrive:k});
   cloth.u.time.value=m?t:0;breath.forEach(o=>o.tick(t));ring.u.t.value=t;cuts.begin();sheath.visible=false;swords[1].group.visible=two>.01;
   for(const g of ghosts)g.g.visible=false;
   const come=ease(.05,.62,k),hot=clamp(heat*.55+flash*.6+two*.25);
   // ---- it has been beaten: the cut runs through it, and it goes with the wind
   if(s.dead!=null){const d=s.dead,g=ease(.55,2.0,d);body.visible=g<.985;cloth.u.fade.value=1-g;cloth.u.lift.value=g*.9;cloth.u.wind.value=.4+g*1.6;body.position.set(0,-.05*ease(0,.5,d)-g*.12,0);body.rotation.set(.16*ease(0,.6,d),0,.06*ease(0,.6,d));
    ring.u.power.value=Math.max(0,1-d*.8);ring.u.gap.value=.05+d*.5;horn.part.position.copy(horn.part.userData.home).multiplyScalar(1+d*3);eyes.power(Math.max(0,1-d*1.1));look.forEach(h=>h.power(Math.max(0,1-d*1.1)));back1.power(Math.max(0,1-d));back2.power(Math.max(0,1-d));
    if(d<.5)cuts.put(boss.getWorldPosition(A),{len:boss.scale.x*2.3,wide:boss.scale.x*.10,turn:.62,k:d/.5,color:0xffffff,bow:0});
    // the sword stands where it dropped it
    const q=ease(.25,.70,d);blend(0,{h:V(.30,-.62-.30*q,.50),q:aimQ(V(.10,-1,.05),V(1,0,0),new T.Quaternion())},1);swords[0].group.position.copy(H[0]);swords[0].group.quaternion.copy(QH[0]);swords[0].light(.6+1.4*Math.exp(-d),.5);swords[1].group.visible=false;
    if(g>.02){ghosts[0].g.visible=g<.98;ghosts[0].m.uniforms.k.value=(1-g)*.9;ghosts[0].m.uniforms.t.value=t;ghosts[0].g.position.set(-g*.5,g*.28,0);INV.copy(boss.matrixWorld).invert();ghosts[0].pose();for(const o of[armour,gold,flesh])o.opacity=1;body.children.forEach(o=>{if(o!==cloth)o.visible=g<.05})}
    glint.power(0);glint2.power(0);return}
   body.children.forEach(o=>o.visible=true);cloth.u.fade.value=come;cloth.u.lift.value=0;
   let small=1,px=0;const sway=m?1:0,now=act?.strikes.find(q=>!q.done&&q.to>-.02)||null,kind=act?.kind||'';
   // ---- standing
   body.position.set(0,sway*.020*Math.sin(t*.85)+(1-come)*-.5,0);body.rotation.set(.02+heat*.05,(s.look?.[0]||0)*.16+sway*.03*Math.sin(t*.5),sway*.012*Math.sin(t*.7));
   head.rotation.set(.05+heat*.10,(s.look?.[0]||0)*.24,0);
   let from=two?POSE.right:POSE.wait,wind=.18+.05*Math.sin(t*.4),step=0;hold(0,from.h,from.q);if(two)hold(1,flipped.right.h,flipped.right.q);
   H[0].y+=sway*.012*Math.sin(t*1.1+.6);
   const swingAt=(w,lane,wd,bl,tw)=>{ // the blow itself: past the body and out over the lane
    const q=s.reach(lane,.75,A);B.set(clamp(q.x,-1.5,1.5)*.42,-.26,.72);D0.copy(q).sub(B);aimQ(D0,V(tw,-.35,.4),Q1);const p=w?flipped:POSE;
    blend(w,wd>0?(lane>1?p.right:lane<1?p.left:p.high):p.wait,wd);H[w].lerp(B,bl);QH[w].slerp(Q1,bl)};
   if(act&&(kind==='iai'||kind==='lastBreath')){
    // the draw: it sheathes, it waits, there is a point of light, and it is behind you
    const lead=now?now.to:9,sit=ease(0,.45,act.call)*(now||act.strikes.length===0?1:0),hit=act.strikes.reduce((a,q)=>q.to<=0?Math.max(a,q.to):a,-9),since=-hit,draw=since<.62?1-ease(.30,.62,since):0;
    blend(0,POSE.sheath,sit*(1-draw));if(sit>.02&&draw<.02){sheath.visible=true}
    if(draw>0){const q=act.strikes.find(e=>e.to===hit),side=(q.i+(act.side?1:0))%2?1:-1,u=1-Math.pow(1-clamp(since/.09),3);A.set(mix(-.55,.62,u)*side,-.05,.62);D0.set(mix(-.9,.98,u)*side,mix(-.1,.22,u),mix(.9,.15,Math.abs(u*2-1)));aimQ(D0,V(side,-.2,.2),Q1);H[0].lerp(A,draw);QH[0].slerp(Q1,draw)}
    body.rotation.y+=-.30*sit*(1-draw);body.rotation.x+=.10*sit;body.position.y-=.07*sit;step=sit;
    const g=now&&now.aim&&lead<.60&&lead>=0?Math.sin(clamp(1-lead/.60)*PI)**.7*(lead<.55?1:0):0,p=.6+.4*Math.sin(t*60);glint.power(g*1.35*p);glint2.power(g*1.1*p);glint.position.set(-.20,-.33,.74);glint2.position.copy(glint.position);
   }else{glint.power(0);glint2.power(0)}
   if(act&&kind==='flurry'){for(const q of act.strikes){if(!q.aim)continue;const w=two?q.i%2:0,L=q.aim[0],wd=q.to>=0?ease(.42,.10,q.to):0,bl=q.to>=0?(1-clamp(q.to/.10))**2:1-ease(.05,.34,-q.to);if(wd>0||bl>0)swingAt(w,L,wd,bl,q.i%2?1:-1)}
    if(now)body.rotation.y+=.10*Math.sin(now.i*PI+PI*.5)*ease(.4,.1,now.to)}
   if(act&&(kind==='clash')){const g=clamp(act.call*1.6);blend(0,POSE.guard,g*.5);const hits=X.clash||[];for(const q of hits){const wd=q.to>=0?ease(.40,.10,q.to):0,bl=q.to>=0?(1-clamp(q.to/.10))**2:1-ease(.02,.22,-q.to);if(wd>0||bl>0)swingAt(two?q.i%2:0,1+(q.i%2?.5:-.5),wd,bl,q.i%2?1:-1)}}
   // ---- three of it
   if(act&&kind==='mirage'){
    const st=X.mirage;if(st){const show=ease(0,.35,st.age)*(st.over?1-ease(0,.35,st.over):1);
     for(let i=0;i<3;i++){const g=ghosts[i],real=i===0,x=(st.at[i]-1)*Math.min(.98,s.aspect*1.75);small=1-.14*show;
      if(real){body.position.x=mix(0,x*.92,show);body.position.y+=.05*show;px=body.position.x}
      else{g.g.visible=show>.01;g.m.uniforms.k.value=show*(st.fade?1-st.fade:1)*.95;g.m.uniforms.t.value=t+i;g.g.position.set(x*.92-px,.0,-.10*i)}}
     blend(0,POSE.high,ease(.75,.35,st.to)*show);if(st.to<.12){const bl=st.to>=0?(1-st.to/.12)**2:1-ease(.05,.4,-st.to);swingAt(0,st.lane,1,bl,1)}
     for(const w of[0,1]){H[w].multiplyScalar(small);H[w].x+=px*(1-(st.to<.12?ease(.12,0,st.to):0)*.8)}
    }}
   body.scale.setScalar(small);
   // ---- both hands
   const L0=1.42;for(let w=0;w<2;w++){const g=swords[w].group;g.position.copy(H[w]);g.quaternion.copy(QH[w]);g.scale.setScalar(L0*small*(w?two:1)*Math.max(.01,ease(.30,.55,k)));swords[w].tick(t);swords[w].light((.62+.35*thump+heat*.9+flash*.8)*come,.30+.5*heat+flash*.4)}
   if(sheath.visible){sheath.position.copy(H[0]);sheath.quaternion.copy(QH[0]);const out=0;sheath.translateY(.03+out)}
   for(const a of arms){const right=a.s>0,w=two?(right?0:1):0;A.copy(a.joint).applyEuler(body.rotation).add(body.position);C.set(0,right||two?-.12:-.31,0).multiplyScalar(L0).applyQuaternion(QH[w]).add(H[w]);
    if(!right&&!two&&sheath.visible){C.set(0,.12,0).applyQuaternion(QH[0]).multiplyScalar(L0).add(H[0])}
    A.sub(body.position);C.sub(body.position);body.quaternion.clone().invert();const inv=Q0.copy(body.quaternion).invert();A.applyQuaternion(inv);C.applyQuaternion(inv).divideScalar(small);
    B.copy(C);elbow(A,B,.46,.48,a.pole,E);bone(a.a,A,E);bone(a.b,E,B);a.h.position.copy(B);a.h.quaternion.copy(QH[w]).premultiply(inv);a.h.rotateY(right?-.5:.5)}
   // ---- what lives in it
   const glow=(.75+.35*thump+heat*.9+flash)*come,ec=two>.5?RED:CYAN;eyes.power(glow*1.05);eyes.gain(mix(1,1.0,two),mix(1,.34,two),mix(1,.40,two));look.forEach(h=>h.power((.32+.22*thump+heat*.8)*come));
   horn.part.position.copy(horn.part.userData.home).multiplyScalar(1+.18*Math.sin(t*1.3)*sway+heat*.5+two*.6);horn.part.rotation.z=.10+.03*Math.sin(t*1.1)*sway;horn.glow.power((.8+.5*thump+heat*.6)*come);
   ring.u.k.value=out(.18,.80,k);ring.u.power.value=(.80+.18*thump+heat*.35+flash*.25)*ease(.15,.3,k);ring.u.hot.value=hot*.8;ring.rotation.z=0;ring.scale.setScalar(1+.012*thump);
   back1.power((.7+.35*thump+heat*.6)*come);back2.power(come*(1-two*.7));cloth.u.wind.value=wind+heat*.25+two*.15;cloth.u.burn.value=.10+.35*heat+two*.75;
   head.face.visible=true;armour.emissive.setRGB(1,.55,.6);armour.emissiveIntensity=flash*.09;gold.emissiveIntensity=.35+flash*.3+thump*.06;
   // ---- where the sword has been
   if(act){s.from(swords[0].group,V(-.05,.7,0));INV.copy(boss.matrixWorld).invert();for(const g of ghosts)if(g.g.visible)g.pose();
    const z=act.size;for(const q of act.strikes)if(q.aim&&q.to<=0&&-q.to<.46){const kk=-q.to/.46,all=q.aim.length;A.set(0,0,0);for(const i of q.aim)A.addScaledVector(act.at[i],1/all);
      const far=all>1?act.at[q.aim[0]].distanceTo(act.at[q.aim[all-1]])*.5:0,turn=all>1?(q.i%2?.06:-.06)+(q.i%2?PI:0):kind==='mirage'?-1.15:(q.i%2?-.72:.72)+(q.i%2?PI:0);
      cuts.put(A,{len:far+z*(all>1?2.4:2.25),wide:z*(all>1?.62:.54),turn,k:kk,color:two>.5&&q.i%2?RED:CYAN,bow:all>1?.10:.16});
      if(all>1)cuts.put(A,{len:far+z*3.2,wide:z*.10,turn:turn+.02,k:clamp(kk*1.2),color:0xffffff,bow:.06});}
    for(const q of X.clash||[])if(q.to<=0&&-q.to<.42)cuts.put(s.ship,{len:z*2.5,wide:z*.46,turn:q.i%2?.55:PI-.55,k:-q.to/.42,color:q.met===false?RED:0xfff0c0,bow:.14})}
   if(X.death!=null&&X.death<.7){const d=X.death/.7;boss.getWorldPosition(A);cuts.put(A,{len:boss.scale.x*2.8,wide:boss.scale.x*.26,turn:X.deathTurn||.62,k:d,color:0xffffff,bow:.05});cuts.put(A,{len:boss.scale.x*3.4,wide:boss.scale.x*.05,turn:(X.deathTurn||.62)+.03,k:clamp(d*1.15),color:RED,bow:.04})}
  },
  dispose(){rt.dispose();cuts.dispose()}};
}

// NULLSTAR, the Heart of the Void. The end of the song: a horizon that has
// swallowed whole galaxies, with one red spiral still burning inside it.
import {T,V,PI,TAU,ease,mix,studio,neon,motes,mist,noiseField,dataMap,once,alloy,brushed,rest} from './kit.mjs';
import {ascent,dusk} from './forms/ascent.mjs';
import {runway} from './land.mjs';
import {stone} from './kit.mjs';

const flow=()=>once('flow',()=>{const n=512,a=noiseField(n,8,6,3),b=noiseField(n,32,4,7),c=noiseField(n,5,6,13);return dataMap(n,(x,y,i)=>[a[i],b[i],c[i]])});
const quad='varying vec2 p;void main(){p=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
export function spiral({arms=2,tint=[.55,.72,1],core=[1,.86,.66],twist=5.4,size=1,order=-3,fine=0}={}){
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{map:{value:flow()},time:{value:0},power:{value:1},tint:{value:V(...tint)},core:{value:V(...core)},k:{value:new T.Vector2(arms,twist)}},vertexShader:quad,
  fragmentShader:`varying vec2 p;uniform sampler2D map;uniform float time,power;uniform vec3 tint,core;uniform vec2 k;void main(){float r=length(p);if(r>1.)discard;float a=atan(p.y,p.x);float s=a*k.x+log(r+.02)*k.y-time;
   vec3 n=texture2D(map,vec2(a*.159*2.+log(r+.05)*.5-time*.03,r*.6)).rgb;float arm=pow(.5+.5*cos(s+n.r*2.2),${fine?'6.5':'3.2'});float dust=smoothstep(.35,.8,n.g*.6+n.r*.5);
   vec3 c=tint*arm*(.25+1.1*dust)*exp(-r*2.7)*1.5+core*(exp(-r*r*${fine?'420':'70'}.)*1.6+exp(-r*${fine?'15':'8'}.)*.55)+tint*exp(-r*3.6)*.12;c*=smoothstep(1.,.55,r);gl_FragColor=vec4(c*power,1.);}`});
 const o=new T.Mesh(new T.PlaneGeometry(size*2,size*2),m);o.renderOrder=order;return o;
}
// The well and the light bent round it. Shared by every shape the end can take.
export function well(r){
 // ---- the well: a true sphere, so the horizon closes in front of what falls
 const hole=new T.Mesh(new T.SphereGeometry(r,96,64),new T.ShaderMaterial({uniforms:{hurt:{value:0},charge:{value:0}},vertexShader:'varying vec3 n,e;void main(){vec4 v=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=-v.xyz;gl_Position=projectionMatrix*v;}',
  fragmentShader:'varying vec3 n,e;uniform float hurt,charge;void main(){float f=1.-clamp(dot(normalize(n),normalize(e)),0.,1.);vec3 c=vec3(.001,.001,.004)+vec3(.05,.12,.34)*pow(f,5.)*(1.+charge)+vec3(.55,.72,1.)*pow(f,16.)*.9;c+=vec3(.7,.8,1.)*hurt*.34*pow(f,.8);gl_FragColor=vec4(c,1.);}'}));hole.renderOrder=0;
 // ---- light bent round it. Two sheets counter-rotate so streaks shear.
 const veil=(inner,outer,power,spin,z,col,sharp)=>{const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{map:{value:flow()},time:{value:0},power:{value:power},charge:{value:0},c:{value:V(...col)}},vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform sampler2D map;uniform float time,power,charge;uniform vec3 c;void main(){float r=length(p),a=atan(p.y,p.x);float d=(r-${inner.toFixed(3)})/${(outer-inner).toFixed(3)};if(d<0.||d>1.)discard;
   float tw=a*.15915+${spin.toFixed(3)}*time/(.35+r)+.22*log(r);
   float s=texture2D(map,vec2(tw*2.,r*${(1.4*sharp).toFixed(2)})).r,q=texture2D(map,vec2(tw*3.+.4,r*${(5.5*sharp).toFixed(2)})).g,u=texture2D(map,vec2(tw*1.,r*.5+.2)).b;
   float v=smoothstep(.42,.80,s*.55+q*.52)*(.35+1.3*smoothstep(.34,.72,u));
   vec3 k=c*v*pow(1.-d,1.9)*1.35+vec3(.86,.93,1.)*pow(v,3.)*pow(1.-d,3.2)*.9+c*exp(-d*7.)*.45;
   k+=vec3(1.,.62,.52)*smoothstep(.66,.86,q)*smoothstep(.5,.8,u)*(1.-d)*.22;
   gl_FragColor=vec4(k*power*(1.+charge*.8),1.);}`});const o=new T.Mesh(new T.RingGeometry(inner,outer,128,1),m);o.position.z=z;o.renderOrder=-1;return o};
 const near=veil(r*.985,r*1.78,1,.055,-.05,[.22,.46,1],1),wide=veil(r,r*3.25,.62,-.024,-.5,[.12,.27,.70],.6);
 const circle=(q,n=128)=>Array.from({length:n+1},(_,i)=>V(Math.cos(i/n*TAU)*q,Math.sin(i/n*TAU)*q,.02));
 const photon=neon([{points:circle(r*1.018),width:1.25},{points:circle(r*1.075),width:.42}],{width:.075,core:.30,power:1.1,color:0x7ab2ff});
 return {hole,near,wide,photon};
}
export async function create({renderer,low}){
 const rt=studio(renderer,{sky:0x101a34,ground:0x05060c,power:1,blur:.03,panels:[[0x9cc4ff,6,[0,.4,.9],4,4],[0xffffff,2.4,[-.6,.9,.2],2,2],[0x4a80ff,3,[1,0,-.3],3,6],[0xff4a6a,1.4,[0,-.2,1],2,2]]});
 const env=rt.texture,boss=new T.Group();
 const [{build:blackstar},{build:devourer}]=await Promise.all([import('./forms/blackstar.mjs'),import('./forms/devourer.mjs')]);
 const body=await ascent({env,low,first:blackstar,higher:devourer,color:0xff5a78,bolt:0x9cc4ff,swell:1.10});boss.add(body.group);
 // ---- sky: lensed galaxies and star dust
 await rest();
 const world=new T.Group();
 const dome=new T.Mesh(new T.SphereGeometry(5200,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{map:{value:flow()},time:{value:0},blood:{value:0}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
  fragmentShader:`varying vec3 d;uniform sampler2D map;uniform float time,blood;float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
   void main(){vec3 n=normalize(d);float a=atan(n.x,-n.z);vec2 q=vec2(a*.6,n.y*1.3);vec3 m=texture2D(map,q*.5).rgb,m2=texture2D(map,q*1.7+m.xy*.2).rgb;
    vec3 c=vec3(.008,.012,.032)+vec3(.04,.09,.24)*smoothstep(.4,.8,m.r*.6+m2.g*.45)+vec3(.12,.05,.16)*smoothstep(.55,.85,m.b)*.5;
    c+=vec3(.12,.24,.46)*exp(-pow((n.y+.01)/.10,2.))*.75;
    for(int i=0;i<3;i++){float s=i==0?260.:i==1?140.:70.;vec3 g=n*s,f=floor(g),r=fract(g)-.5;float e=h(f+float(i)*7.);if(e>.980){vec3 o=(vec3(h(f+3.),h(f+5.),h(f+9.))-.5)*.6;float w=max(0.,1.-length(r-o)*4.4);c+=w*w*(.4+.9*h(f+1.))*(.75+.25*sin(time*2.+e*4000.))*mix(vec3(.7,.84,1.),vec3(1.,.82,.72),h(f+2.))*step(-.01,n.y);}}
    c=mix(c,vec3(.016,.002,.006)+c*vec3(1.0,.34,.36)+vec3(.30,.016,.034)*smoothstep(.36,.82,m.r*.6+m2.g*.45)+vec3(.34,.030,.036)*exp(-pow((n.y-.02)/.13,2.)),blood);gl_FragColor=vec4(c,1.);}`}));dome.frustumCulled=false;dome.renderOrder=-10;world.add(dome);
 const galaxies=[[-.62,1.62,.62,.9,1.25,[.55,.70,1],[1,.80,.62]],[.98,1.55,.50,-.7,1.22,[.5,.72,1],[1,.88,.74]],[-1.34,.28,.52,1.2,1.3,[.52,.68,1],[1,.78,.58]],[1.42,.10,.50,1.0,1.28,[.5,.7,1],[1,.76,.6]],[-1.22,-1.05,.36,-.4,1.2,[.5,.7,1],[1,.86,.7]],[1.36,-1.18,.42,.5,1.2,[.55,.65,1],[1,.8,.62]],[.2,2.1,.5,.2,1.2,[.5,.7,1],[1,.82,.66]]].map(([x,y,s,rot,inc,t,c],i)=>{x*=1.5;y*=1.42;const o=spiral({arms:2,tint:t,core:c,size:s*1.75,order:-4}),g=new T.Group();g.position.set(x,y,-1.6-i*.12);g.rotation.set(inc,0,0);const h=new T.Group();h.rotation.z=rot;h.add(g);const w=new T.Group();w.position.copy(g.position);g.position.set(0,0,0);w.add(h);g.add(o);boss.add(w);return {o,w,x,y,s}});
 const metal=alloy({plate:brushed(4),envMap:env,envMapIntensity:.8,roughness:.9,metalness:.85});
 const road=runway({map:stone(5).map,material:metal,plate:0x1c212c,edge:0x7fc4ff,ink:'.42,.78,1.',warm:'.16,.26,.52',far:[.10,.17,.32],farRange:[-110,-200],dark:['1.,.16,.20',[.16,.022,.036]]});world.add(road);
 const hazes=[[0,-1,-120,340,30,0x5f90e0,.6,4],[0,-1,-60,150,12,0x4a78c8,.26,7]].map(([x,y,z,w,h,c,p,s])=>{const o=mist({w,h,color:c,power:p,seed:s,scale:[2.4,.6],speed:.02});o.position.set(x,y+h*.5,z);world.add(o);return o});
 const fall=motes(low?120:240,{size:[3.9,3.9,1.4],color:0x9cc4ff,color2:0xffc8b0,px:.055,speed:.6,mode:2,seed:8,power:1});boss.add(fall);fall.rotation.x=PI/2;
 // the higher form bleeds into the sky, and what was turning up there begins to fall
 const night=dusk(),G=galaxies.map(g=>({...g,s0:g.o.scale.x}));night.num(dome.material.uniforms.blood,'value',1).num(road.night,'value',1);
 for(const o of hazes)night.srgb(o.material.uniforms.tint.value,0x6a0c18);for(const {o} of G)night.vec(o.material.uniforms.tint.value,[1,.30,.34]);
 return {boss,world,env:rt,fog:{color:0x1a2c52,density:.0055},light:{hemi:[0xa8c4ff,0x1a2038,1.0],key:[0xc8dcff,3.0,-2,5,6],fill:[0x6fa0ff,1.6,5,1,4],kick:[0xff7a90,.5,0,-2,6]},
  dark:{fog:0x2c0818,density:.0066,hemi:[0xc090b0,0x2a0c1c,.80],key:[0xffe0e4,2.6,-2,5,6],fill:[0xff3a5c,2.2,5,-1,4],kick:[0xff2a50,2.0,-3,-3,6]},depth:62,tilt:.105,bloom:1.05,vignette:.32,strikes:true,
  get fit(){return body.fit},get low(){return body.low},get higher(){return body.hi},
  frame(s){
   const {t,arrive:k,thump,heat}=s,m=s.motion,T0=m?t:0;body.frame(s);const h=body.hi;night.set(h);
   dome.material.uniforms.time.value=t;hazes.forEach(o=>o.tick(t));fall.tick(T0*(1+h));road.tick(t,thump*.6+heat*.5+h*.4,s.aspect);
   G.forEach(({o,w,x,y,s0},i)=>{const a=(m?.05*Math.sin(t*.1+i):0)+h*.5,r=1-h*.20;o.material.uniforms.time.value=T0*(.09+.10*h)*(i%2?1:-1);w.position.x=(x*Math.cos(a)-y*Math.sin(a))*r;w.position.y=(x*Math.sin(a)+y*Math.cos(a))*r;o.scale.set(s0*(1+h*.5),s0,s0);o.material.uniforms.power.value=.95*ease(.1+i*.05,.6+i*.05,k)});
  },
  dispose(){rt.dispose()}};
}

// NULLSTAR, the Heart of the Void. The end of the song: a horizon that has
// swallowed whole galaxies, with one red spiral still burning inside it.
import {T,V,PI,TAU,clamp,mix,ease,out,back,rng,hex,Forge,studio,neon,halo,motes,mist,noiseField,crackField,dataMap,normals,once,alloy,brushed,rest} from './kit.mjs';
import {swing,gather,land,now} from './fury.mjs';
import {runway,value,fbm} from './land.mjs';
import {stone} from './kit.mjs';

const R=.985;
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
 const env=rt.texture,boss=new T.Group(),body=new T.Group();boss.add(body);
 await rest();
 const {hole,near,wide,photon}=well(R);body.add(hole);
 const heart=spiral({arms:5,tint:[.92,.07,.22],core:[1,.62,.66],twist:6.6,size:.70,order:9,fine:1});heart.material.depthTest=false;heart.position.z=.15;body.add(heart);
 const ember=halo(0xff2a50,.95,.42,{order:8});ember.material.depthTest=false;body.add(ember);
 await rest();
 body.add(near,wide);
 body.add(photon);
 const glare=[[.45,1.25],[.86,.35],[-1,.12],[-.55,-.95],[.88,-.62]].map(([x,y],i)=>{const a=Math.atan2(y,x),h=halo(0xa8ccff,[.62,.72,.44,.5,.6][i],.8);h.userData.a=a;body.add(h);return h});
 await rest();
 // filaments torn from the galaxies above
 const strands=[],rr=rng(61);for(let i=0;i<26;i++){const a0=rr()*TAU,l=.7+1.6*rr(),r0=1.08+rr()*rr()*1.6,p=[],tz=(rr()-.5)*.5;for(let j=0;j<=26;j++){const u=j/26,a=a0+u*l,q=r0+(1-u)**2*.42;p.push(V(Math.cos(a)*q,Math.sin(a)*q*(1-.06*tz),-.12+tz*(1-u)))}strands.push({points:p,width:.35+.8*rr(),color:[0x6fa4ff,0xb8d4ff,0xffb098,0x4a7cf0][i%4]})}
 const thread=neon(strands,{width:.016,core:.3,power:.5,additive:true});body.add(thread);
 await rest();
 // ---- worlds coming apart
 const rock=stone(5),moonMat=new T.MeshStandardMaterial({color:0x9aa0ae,vertexColors:true,map:rock.map,normalMap:rock.normalMap,roughness:.94,metalness:0,envMap:env,envMapIntensity:.3,fog:false,emissive:0x14223c,emissiveIntensity:.5});
 const lump=(s,seed,cut)=>{const g=new T.IcosahedronGeometry(1,cut?6:1),p=g.attributes.position,v=V(),q=rng(seed),o=[q()*9,q()*9];const c=[];for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();let k=1+.12*(fbm(v.x*2+o[0],v.y*2+v.z+o[1],4)-.5)-.05*Math.max(0,value(v.x*4+o[1],v.y*4+v.z*3)-.6)*4;if(cut){const d=v.dot(V(...cut).normalize()),e=.34+.22*(value(v.x*5+3,v.y*5+v.z*4)-.5);if(d>e)k*=e/d+.02*(value(v.x*9,v.z*9+v.y*5)-.5)}else k*=.7+.6*value(v.x*2.1+o[0],v.z*2.3+v.y+o[1]);p.setXYZ(i,v.x*k*s,v.y*k*s,v.z*k*s);const l=cut&&v.dot(V(...cut).normalize())>.36?.62:1;c.push(l,l,l)}g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();if(cut){const nn=g.attributes.normal,D=V(...cut).normalize();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();if(v.dot(D)<.40)nn.setXYZ(i,v.x,v.y,v.z)}}return g};
 const chunk=lump(1,5),moons=[];
 for(const [x,y,s,dir,n,z]of[[-1.12,1.26,.30,[.85,-.4,.35],26,-.55],[1.22,.92,.185,[-.8,-.45,.3],18,-.5],[1.16,-.70,.18,[-.85,-.35,.3],18,-.35],[-1.24,-.86,.12,[.8,.5,.3],12,-.4]]){
  const g=new T.Group(),m=new T.Mesh(lump(s,(x*90|0)+400,dir),moonMat);g.position.set(x,y,z);g.add(m);boss.add(g);
  const im=new T.InstancedMesh(chunk,moonMat,n);im.frustumCulled=false;boss.add(im);
  const a0=Math.atan2(y,x),r0=Math.hypot(x,y),bits=Array.from({length:n},(_,i)=>({u:i/n,s:s*(.05+.22*rr()*rr()+.03),o:V(rr()-.5,rr()-.5,rr()-.5).multiplyScalar(s*.5),w:rr()*6}));
  const tail=[];for(let j=0;j<=30;j++){const u=j/30,a=a0-(u*1.5)*(x*y>0?-1:-1),q=mix(r0,R*1.02,Math.pow(u,.8));tail.push(V(Math.cos(a)*q,Math.sin(a)*q,z*(1-u)))}
  const line=neon([{points:tail,width:1}],{width:.018,core:.3,power:.55,color:0x7fb4ff,additive:true});boss.add(line);
  moons.push({g,m,im,a0,r0,z,s,bits,line,dir:1});
 }
 await rest();
 // ---- sky: lensed galaxies and star dust
 await rest();
 const world=new T.Group();
 const dome=new T.Mesh(new T.SphereGeometry(5200,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{map:{value:flow()},time:{value:0},dim:{value:1}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
  fragmentShader:`varying vec3 d;uniform sampler2D map;uniform float time,dim;float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
   void main(){vec3 n=normalize(d);float a=atan(n.x,-n.z);vec2 q=vec2(a*.6,n.y*1.3);vec3 m=texture2D(map,q*.5).rgb,m2=texture2D(map,q*1.7+m.xy*.2).rgb;
    vec3 c=vec3(.008,.012,.032)+vec3(.04,.09,.24)*smoothstep(.4,.8,m.r*.6+m2.g*.45)+vec3(.12,.05,.16)*smoothstep(.55,.85,m.b)*.5;
    c+=vec3(.12,.24,.46)*exp(-pow((n.y+.01)/.10,2.))*.75;
    for(int i=0;i<3;i++){float s=i==0?260.:i==1?140.:70.;vec3 g=n*s,f=floor(g),r=fract(g)-.5;float e=h(f+float(i)*7.);if(e>.980){vec3 o=(vec3(h(f+3.),h(f+5.),h(f+9.))-.5)*.6;float w=max(0.,1.-length(r-o)*4.4);c+=w*w*(.4+.9*h(f+1.))*(.75+.25*sin(time*2.+e*4000.))*mix(vec3(.7,.84,1.),vec3(1.,.82,.72),h(f+2.))*step(-.01,n.y);}}
    gl_FragColor=vec4(c*dim,1.);}`}));dome.frustumCulled=false;dome.renderOrder=-10;world.add(dome);
 const galaxies=[[-.62,1.62,.62,.9,1.25,[.55,.70,1],[1,.80,.62]],[.98,1.55,.50,-.7,1.22,[.5,.72,1],[1,.88,.74]],[-1.34,.28,.52,1.2,1.3,[.52,.68,1],[1,.78,.58]],[1.42,.10,.50,1.0,1.28,[.5,.7,1],[1,.76,.6]],[-1.22,-1.05,.36,-.4,1.2,[.5,.7,1],[1,.86,.7]],[1.36,-1.18,.42,.5,1.2,[.55,.65,1],[1,.8,.62]],[.2,2.1,.5,.2,1.2,[.5,.7,1],[1,.82,.66]]].map(([x,y,s,rot,inc,t,c],i)=>{x*=1.5;y*=1.42;const o=spiral({arms:2,tint:t,core:c,size:s*1.75,order:-4}),g=new T.Group();g.position.set(x,y,-1.6-i*.12);g.rotation.set(inc,0,0);const h=new T.Group();h.rotation.z=rot;h.add(g);const w=new T.Group();w.position.copy(g.position);g.position.set(0,0,0);w.add(h);g.add(o);boss.add(w);return {o,w,x,y,s}});
 const metal=alloy({plate:brushed(4),envMap:env,envMapIntensity:.8,roughness:.9,metalness:.85});
 const road=runway({map:stone(5).map,material:metal,plate:0x1c212c,edge:0x7fc4ff,ink:'.42,.78,1.',warm:'.16,.26,.52',far:[.10,.17,.32],farRange:[-110,-200]});world.add(road);
 const hazes=[[0,-1,-120,340,30,0x5f90e0,.6,4],[0,-1,-60,150,12,0x4a78c8,.26,7]].map(([x,y,z,w,h,c,p,s])=>{const o=mist({w,h,color:c,power:p,seed:s,scale:[2.4,.6],speed:.02});o.position.set(x,y+h*.5,z);world.add(o);return o});
 const fall=motes(low?120:240,{size:[3.9,3.9,1.4],color:0x9cc4ff,color2:0xffc8b0,px:.055,speed:.6,mode:2,seed:8,power:1});boss.add(fall);fall.rotation.x=PI/2;
 const red=await import('./lance.mjs'),muzzle=new T.Object3D();muzzle.position.z=.2;body.add(muzzle);
 const nova=halo(0xcfe2ff,5.6,1),nova2=halo(0xff6a8a,3,1);boss.add(nova,nova2);const m4=new T.Matrix4(),qq=new T.Quaternion(),e3=new T.Euler(),P=V();
 return {boss,world,env:rt,fog:{color:0x1a2c52,density:.0055},light:{hemi:[0xa8c4ff,0x1a2038,1.0],key:[0xc8dcff,3.0,-2,5,6],fill:[0x6fa0ff,1.6,5,1,4],kick:[0xff7a90,.5,0,-2,6]},depth:62,tilt:.105,fit:.94,bloom:1.05,vignette:.32,strikes:true,
  frame(s){
   const {t,arrive:k,phase,flash,thump,heat,rage}=s,m=s.motion,T0=m?t:0;
   dome.material.uniforms.time.value=t;hazes.forEach(o=>o.tick(t));fall.tick(T0);road.tick(t,thump*.6+heat*.5,s.aspect);
   for(const o of[near,wide]){o.material.uniforms.time.value=T0;o.material.uniforms.charge.value=heat+thump*.16+flash*.5}
   heart.material.uniforms.time.value=T0*(.5+rage*.7);galaxies.forEach(({o},i)=>o.material.uniforms.time.value=T0*.09*(i%2?1:-1));
   let scale=1,glow=1,horizon=1;
   if(s.dead!=null){ // it gives everything back
    const d=s.dead,c=ease(0,.62,d);scale=mix(1,.03,c*c);glow=Math.max(0,1-d*.5);nova.power(d<.62?c*.8:Math.max(0,1.15*Math.exp(-(d-.62)*1.35)));nova2.power(d<.62?c*1.6:1.2*Math.exp(-(d-.62)*1.1));horizon=d<.62?1:0;
   }else{ // a red star that falls through its own floor
    const c=ease(.10,.44,k),b=back(.44,.78,k);scale=k<.44?mix(.02,.30,ease(0,.10,k))*(1-c*.86):Math.max(.05,b);glow=k<.44?.15:ease(.44,.74,k);nova.power(k<1?Math.max(0,1-Math.abs(k-.46)*7)*.8:0);nova2.power(k<.46?1.6*ease(0,.12,k):0);horizon=k<.44?0:1;
   }
   const act=s.act,W=swing(act,null,{draw:.8,snap:.12,rest:.42}),wind=W.wind*(1-W.blow),blow=W.blow;body.position.z=-wind*.12+blow*.20;
   if(act){const z=act.size,from=s.from(body,V(0,0,.2));if(act.kind==='pull'){const e=now(act);red.tide(s,e?ease(0,1,1-clamp(e.to/(act.beat*2.2))):0,boss)}else red.lance(s,muzzle);land(s,{color:act.kind==='pull'?0xa8c8ff:0xff4a6e,size:z*2.8})}
   body.scale.setScalar(Math.max(.02,scale)*(1+thump*.010+wind*.03+blow*.05));hole.visible=near.visible=wide.visible=horizon>0;photon.visible=horizon>0;
   hole.material.uniforms.hurt.value=flash;hole.material.uniforms.charge.value=heat;
   near.material.uniforms.power.value=glow*.74;wide.material.uniforms.power.value=glow*.40;photon.power((.92+.24*thump+heat*.6+flash*.7)*glow*horizon);thread.power(.20*glow*horizon);thread.rotation.z=T0*.05;
   heart.material.uniforms.power.value=(.95+.25*thump+heat*.9+rage*.35)*(k<1&&s.dead==null?Math.max(ease(.5,.8,k),1-ease(.4,.5,k)):1);heart.rotation.z=T0*.05;heart.scale.setScalar(1+heat*.28+rage*.16);ember.power((.34+.14*thump+heat*.8+rage*.25)*glow);
   body.rotation.set((s.look?.[1]||0)*.03,(s.look?.[0]||0)*.06,m?.02*Math.sin(t*.3):0);
   glare.forEach((h,i)=>{const a=h.userData.a+T0*.05*(i%2?1:-.6);h.position.set(Math.cos(a)*R*1.02,Math.sin(a)*R*1.02,.05);h.power((.55+.35*Math.sin(t*1.3+i*2)+thump*.2+heat*.5)*glow*horizon)});
   const eat=s.dead!=null?-s.dead*.5:(1-k)*.0;
   moons.forEach(({g,m:o,im,a0,r0,z,s:q,bits,line},n)=>{
    const show=ease(.5+n*.07,.8+n*.05,k),drift=T0*.012;g.visible=im.visible=line.visible=show>.01;const far=r0*(1+(1-show)*.8-eat);
    g.position.set(Math.cos(a0+drift)*far,Math.sin(a0+drift)*far,z);o.rotation.set(0,.12*Math.sin(t*.2+n),.05*Math.sin(t*.13+n));o.scale.setScalar(show);
    bits.forEach((b,i)=>{const u=(b.u+T0*.022*(1+heat))%1,a=a0+drift+u*1.5,rad=mix(far,R*1.0,Math.pow(u,.8));P.set(Math.cos(a)*rad,Math.sin(a)*rad,z*(1-u)).addScaledVector(b.o,1-u*.7);const w=b.s*(1-u*.65)*ease(0,.06,u)*show*(u>.96?(1-u)*25:1);m4.compose(P,qq.setFromEuler(e3.set(b.w+T0*.6,b.w*2+T0*.4,0)),V(w,w*.8,w*1.1));im.setMatrixAt(i,m4)});im.instanceMatrix.needsUpdate=true;line.rotation.z=drift;line.power(.5*show*glow);
   });
   galaxies.forEach(({o,w,x,y},i)=>{const a=m?.05*Math.sin(t*.1+i):0,pull=1-heat*.03;w.position.x=(x*Math.cos(a)-y*Math.sin(a))*pull;w.position.y=(x*Math.sin(a)+y*Math.cos(a))*pull;o.material.uniforms.power.value=.95*ease(.1+i*.05,.6+i*.05,k)*(s.dead!=null?1:1)});
  },
  dispose(){rt.dispose()}};
}

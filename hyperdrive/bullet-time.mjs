// BULLET TIME. A shot that had you, seen for as long as it takes to miss.
// The craft leans out of its own silhouette and leaves every pose it passed
// through standing in the air; the eye goes low and swings round it while the
// round drags its rings of air past. Nothing here moves the craft you steer:
// only its picture leaves the line of fire.
import * as T from './vendor/three.module.min.js';
import {ghost} from './saucer.mjs';
const UNIT=new T.Vector3(1,1,1),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=(x,a=0,b=1)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),FAN=[0,.20,.40,.60,.80],TINT=[0xe8f7ff,0x7fe6ff,0x3fd0ff,0x7a8dff,0xd65cff];
// a round, turned on a lathe: chrome, with whatever light its realm gives it behind it
function slugs(n){
 const prof=[[0,.62],[.034,.56],[.070,.42],[.098,.22],[.108,0],[.108,-.30],[.094,-.32],[.094,-.36],[.108,-.38],[.108,-.52],[.080,-.55],[0,-.55]].map(q=>new T.Vector2(...q)).reverse();
 const g=new T.LatheGeometry(prof,20);g.rotateX(Math.PI/2);
 const o=new T.InstancedMesh(g,new T.ShaderMaterial({toneMapped:false,uniforms:{hot:{value:new T.Color(0xff3ff0)}},
  vertexShader:'varying vec3 n,e;varying float z;void main(){z=position.z;vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalMatrix*mat3(instanceMatrix)*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader:`varying vec3 n,e;varying float z;uniform vec3 hot;void main(){vec3 N=normalize(n),E=normalize(e),R=reflect(-E,N);float f=1.-max(0.,dot(N,E)),h=R.y+.35*R.x;
   vec3 c=mix(vec3(.030,.040,.055),vec3(.30,.40,.48),smoothstep(-.9,.25,h));c+=vec3(.95,1.,1.)*(smoothstep(.30,.36,h)*(1.-smoothstep(.62,.80,h))*.95+smoothstep(.90,.96,h)*.5);c+=vec3(.55,.92,1.)*pow(f,3.)*.9;
   float seam=smoothstep(.012,.0,abs(z+.34))+.6*smoothstep(.008,.0,abs(z-.10));c*=1.-.8*seam;c+=hot*(smoothstep(-.44,-.56,z)*1.3+seam*.55);gl_FragColor=vec4(c,1.);}`}),n);o.frustumCulled=false;o.count=0;return o;
}
// what the round does to the air: a shell that widens behind it, in rings
function wakes(n){
 const g=new T.CylinderGeometry(1,1,1,30,56,true);g.rotateX(Math.PI/2);g.translate(0,0,-.5);const u={t:{value:0}};
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:u,
  vertexShader:`attribute float power;uniform float t;varying float u,k;varying vec3 n,e;void main(){u=-position.z;float a=u*52.-t*7.,r=mix(.07,.98,pow(u,.82))*(1.+.085*cos(a));vec3 q=vec3(position.xy*r,position.z*9.),N=normalize(vec3(position.xy,.12+.9*sin(a)*.62));
   vec4 w=modelViewMatrix*instanceMatrix*vec4(q,1.);n=normalMatrix*mat3(instanceMatrix)*N;e=-w.xyz;vec3 ax=normalize(mat3(modelViewMatrix*instanceMatrix)*vec3(0.,0.,1.));float al=dot(normalize(e),ax);k=power*(1.-.85*al*al);gl_Position=projectionMatrix*w;}`,
  fragmentShader:`uniform float t;varying float u,k;varying vec3 n,e;void main(){float f=1.-abs(dot(normalize(n),normalize(e))),a=u*52.-t*7.,band=pow(.5+.5*cos(a),3.),fade=smoothstep(0.,.05,u)*pow(1.-u,1.5);
   vec3 c=mix(vec3(.46,.86,1.),vec3(1.),pow(f,3.))*(.03+.44*band*pow(f,1.6)+.20*pow(f,5.));float near_=smoothstep(1.2,5.,length(e));gl_FragColor=vec4(c*fade*k*near_,fade*k*near_*(.04+.10*band));}`});
 const o=new T.InstancedMesh(g,m,n),p=new T.InstancedBufferAttribute(new Float32Array(n),1).setUsage(T.DynamicDrawUsage);g.setAttribute('power',p);o.frustumCulled=false;o.count=0;o.renderOrder=7;o.userData={u,p};return o;
}
export function bulletTime(group){
 const fan=FAN.map(()=>{const o=ghost();group.add(o);return o}),N=5,slug=slugs(N),wake=wakes(N);group.add(slug,wake);
 const M=new T.Matrix4(),P=V(),D=V(),one=V(1.32,1.32,1.32),Q=new T.Quaternion(),Z=V(0,0,1),near=[],pt=V(),tail=V();
 // the pose at `f` of the way out of the line of fire: up on the rim it leans
 // over, [x, y, z, pitch, yaw, roll]
 function lean(f,side,wide){const a=1.16*f;return [side*(.98*f*(wide?1:.84)),(wide?1.02:.96)*Math.sin(a)*1.09-.10*f,.10*f,.46*f,-side*.34*f,-side*a]}
 const set=(o,s,q,roll,k)=>{o.position.set(s.x+q[0]*k,s.y+q[1]*k,q[2]*k);o.rotation.set(.03+q[3]*k,q[4]*k,roll+q[5]*k)};
 const show={k:0,p:0,side:1,ink:0,wide:true,n:0};
 // before the picture is taken: poses, echoes and the rounds in the air
 function frame(f,c,s,wide){
  const d=c.dash,on=d&&c.age<d.until,k=on?clamp((c.age-d.at)/(d.until-d.at)):1,big=on&&!d.n;
  show.wide=wide;show.side=on?d.side:show.side;show.n=on?d.n:0;show.k=k;
  show.ink=big&&k<.115?1:0;
  // the lean arrives past its mark, hangs, and comes home faster than it left
  show.p=on?ease(k,0,.15)*(1-ease(k,.74,.985))*(1+.07*Math.sin(Math.PI*clamp((k-.12)/.62))):0;show.e=on?ease(k,.02,.26)*(1-ease(k,.76,1)):0;
  const roll=clamp(-s.v*.042,-.53,.53),p=show.p;
  fan.forEach((o,i)=>{
   if(p>.02){set(o,s,lean(FAN[i],show.side,wide),roll,p);const born=ease(k,.02+i*.022,.08+i*.022),gone=1-ease(k,.60+.05*i,.80+.03*i);o.show([.19,.20,.20,.18,.15][i]*born*gone*(show.ink?.5:1),TINT[i])}
   else{const old=c.history[1+i];if(i<3&&old&&Math.hypot(old.x-s.x,old.y-s.y)>.35){o.position.set(old.x,old.y,.10+.16*i);o.rotation.set(.03,0,old.roll);o.show([.34,.22,.12][i],TINT[i+1])}else o.show(0)}
  });
  // the nearest rounds, turned to the way they fly
  for(const b of near)b.slug=false;near.length=0;for(const b of f.bolts)if(b.z>-26&&b.z<8)near.push(b);near.sort((a,b)=>Math.abs(a.z)-Math.abs(b.z));const w=on?ease(k,.02,.16)*(1-ease(k,.86,1)):0;let n=0;
  if(w>.01)for(const b of near.slice(0,N)){D.set(b.vx,b.vy,b.vz).normalize();Q.setFromUnitVectors(Z,D);P.set(b.x,b.y,b.z);slug.setMatrixAt(n,M.compose(P,Q,one));wake.setMatrixAt(n,M.compose(P,Q,UNIT));wake.userData.p.setX(n,w*clamp(1.15-Math.abs(b.z)*.035));b.slug=true;n++}
  slug.count=wake.count=n;slug.visible=wake.visible=n>0;if(n){slug.instanceMatrix.needsUpdate=wake.instanceMatrix.needsUpdate=true;wake.userData.p.needsUpdate=true}wake.userData.u.t.value=c.age*3;
  return show;
 }
 function clear(){for(const o of fan)o.show(0);slug.visible=wake.visible=false;show.k=1;show.p=show.e=show.ink=0;for(const b of near)b.slug=false;near.length=0}
 const look=V(),from=V(),to=V(),fwd=V();
 // the eye leaves the chase, goes low and swings round the craft, and is back in time
 function shoot(cam,ship,s,c){
  const {p,side,wide,n,k}=show,e=show.e*(n?.72:1);if(p<=.001&&e<=.001)return null;
  const q=lean(1,side,wide);
  ship.position.x+=q[0]*p;ship.position.y+=q[1]*p;ship.position.z+=q[2]*p;ship.rotation.set(ship.rotation.x+q[3]*p,ship.rotation.y+q[4]*p,ship.rotation.z+q[5]*p);
  if(e>.001){
   // the chase looks at `look`; the swing looks at `to`: between the two, along the arc
   from.copy(cam.position);cam.getWorldDirection(fwd);look.copy(from).addScaledVector(fwd,(from.z-2.7)/Math.max(.2,-fwd.z));
   const far=from.distanceTo(look),az0=Math.atan2(from.x-look.x,from.z-look.z),el0=Math.asin(clamp((from.y-look.y)/far,-1,1)),flip=n%2?-1:1;
   to.set(s.x+side*(wide?.60:.46),.65+s.y+(wide?.62:.70),2.45);look.lerp(to,e);
   const A=mix(az0,-side*flip*(wide?mix(.62,1.30,k):mix(.30,.86,k)),e),E=mix(el0,mix(.03,.21,k),e),L=mix(far,(wide?5.5:8.1)*(1+.08*n)*mix(1.05,.93,k),e);
   cam.position.set(look.x+Math.sin(A)*Math.cos(E)*L,Math.max(-.6,look.y+Math.sin(E)*L),look.z+Math.cos(A)*Math.cos(E)*L);cam.lookAt(look);cam.rotateZ(side*flip*.16*e);
  }
  cam.updateMatrixWorld();return lens(cam,ship,c);
 }
 // what the lens is told: how slow, where the craft is, and where the air is torn
 function lens(cam,ship,c){
  const g=group.position,uv=v=>{pt.copy(v).project(cam);return [pt.x*.5+.5,.5-pt.y*.5]},[x,y]=uv(ship.position),out=[];
  for(const b of near.slice(0,2)){D.set(b.vx,b.vy,b.vz).normalize();P.set(b.x,b.y,b.z).add(g).addScaledVector(D,-1.05);tail.copy(P).addScaledVector(D,-6.5);const h=pt.copy(P).applyMatrix4(cam.matrixWorldInverse).z,q=tail.clone().applyMatrix4(cam.matrixWorldInverse).z;if(h>-1.2||q>-1.2)continue;const a=uv(tail),z=uv(P);out.push([a[0],a[1],z[0],z[1],show.e*clamp(1.3-Math.abs(b.z)*.05)])}
  const {k,ink,side,n}=show;
  return {rush:mix(1,.12,show.e)+(n?0:.9)*ease(k,.80,.90)*(1-ease(k,.92,1)),slow:{k:show.e*(n?.72:1),side,panel:ink?ease(k,0,.035):0,ink,x,y,t:c.age*3,seed:Math.floor(k*60),slugs:out}};
 }
 return {frame,shoot,clear,show,tint:c=>slug.material.uniforms.hot.value.set(c)};
}

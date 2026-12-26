// The blade that came home with you (see duel.js for what it does). It keeps its own slow round of the ship,
// comes to the front when something is about to land, and when you tell it to, it moves. A pure picture of
// the state it is handed: the fight decides, this only shows it.
import {T,V,PI,clamp,mix,ease,halo,rest} from './kit.mjs';
import {metals} from './trophies.mjs';
import {createKatana} from './katana.mjs';

const SIZE=1.86,WIDE=2.02,DEEP=1.30,TIP=.40;                     // the round it flies, in ship widths
// The light it leaves behind it as it goes round.
function wake(){
 const g=new T.CylinderGeometry(1,1,1,40,1,true,0,1.5);g.translate(0,.5,0);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,fog:false,uniforms:{power:{value:0},t:{value:0}},
  vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float power,t;varying vec2 p;void main(){float a=pow(p.x,2.4),e=.16+.42*p.y*p.y+.10*sin(p.y*34.+p.x*5.-t*2.);gl_FragColor=vec4((vec3(.03,.42,.85)+vec3(.25,.55,.45)*pow(p.y,14.))*a*e*power*smoothstep(0.,.05,p.y)*smoothstep(1.,.985,p.y),1.);}'});
 const o=new T.Mesh(g,m);o.renderOrder=12;o.frustumCulled=false;return o;
}

export function createBlade({renderer,rehearse,slow=false}){
 let made=null,asked=false,seat=null,sword=null,shine=null,tail=null,near=0,last=0,shown=false;
 const e=new T.Euler(),qa=new T.Quaternion(),qb=new T.Quaternion(),qc=new T.Quaternion(),a=V(),b=V();
 function want(hold){
  if(slow||asked)return;asked=true;
  made=(async()=>{while(hold?.())await new Promise(go=>setTimeout(go,200));
   const m=await metals(renderer);await rest();const k=await createKatana({env:m.env,metal:m.steel,shine:1.55,tone:0x8c98aa,ink:0x34d8ff}),s=new T.Group();const h=halo(0x49dcff,1.7,.5,{order:13}),w=wake();s.add(k.group,h,w);
   await rehearse(s);s.visible=false;sword=k;shine=h;tail=w;seat=s})().catch(err=>{asked=false;console.warn('The blade keeps its drawn look.',err)});
 }
 function hide(){if(seat)seat.visible=false;shown=false}
 function pose(scene,cam,craft,s,reduced){
  if(!s||!seat||!craft.visible)return hide(),false;
  if(seat.parent!==scene)scene.add(seat);seat.visible=shown=true;
  const k=craft.scale.x*1.59/.83,t=s.t,dt=clamp(t-last,0,.1);last=t;near+=((s.ready?1:0)-near)*(1-Math.exp(-dt*9));
  seat.position.copy(craft.position);seat.scale.setScalar(k);seat.quaternion.copy(cam.quaternion);
  const m=reduced?0:1,come=ease(0,.9,s.age),out=s.left>0?1:0,ang=(m?t*1.15:.6)+(1-come)*3,g=sword.group;
  // on its round: upright, leaning into the turn, behind the ship for half of it
  a.set(Math.cos(ang)*WIDE,-.62+.07*Math.sin(t*1.9)*m-(1-out)*.30-TIP*Math.sin(ang),Math.sin(ang)*DEEP);qa.setFromEuler(e.set(0,-ang+PI*.5,0,'YXZ')).premultiply(qc.setFromEuler(e.set(.16*Math.sin(ang)+.05,0,-.233*Math.cos(ang),'XYZ')));   // edge first, leaning out the way the light behind it does
  // on guard: across the front, edge out
  b.set(-.66,-.92,1.55);qb.setFromEuler(e.set(-.10,.22+.05*Math.sin(t*3)*m,-.84,'YXZ'));const over=Math.max(0,-Math.sin(ang))*Math.sin(PI*near)*out;a.lerp(b,near*out);a.y+=1.15*over;qa.slerp(qb,near*out);   // (from behind the ship it comes over the top)
  let lit=(.36+.20*(1-s.beat)**3+near*.34)*(out?1:.08),keen=(.42+.6*near)*(out?1:.2);
  if(s.swing&&s.swing.since<.62){ // one cut, up through whatever it was
   const q=s.swing.since,d=s.swing.dir,u=1-(1-clamp(q/.10))**3,back=ease(.26,.62,q),th=mix(-2.1,1.75,u)*d;
   b.set(Math.sin(th)*.75,Math.cos(th)*.42+.22,1.35);qb.setFromEuler(e.set(-.35,d>0?0:PI,-th*(d>0?1:-1)-.35,'YXZ'));a.lerp(b,1-back);qa.slerp(qb,1-back);lit=mix(2.4,lit,back);keen=mix(1.6,keen,back)}
  g.position.copy(a);g.quaternion.copy(qa);const z=SIZE*mix(.2,1,come)*(out?1:.72);g.scale.set(z*1.26,z,z*1.26);sword.tick(t);sword.light(lit,keen);
  shine.position.copy(a);shine.position.add(b.set(0,.55*z,0).applyQuaternion(g.quaternion));shine.power(out?.26+.34*near+.12*(1-s.beat)**2:.03);
  // (a cylinder is counted from +z towards +x; the round goes from +x towards +z)
  tail.visible=!!(m&&out)&&near<.98&&!(s.swing&&s.swing.since<.62);tail.position.set(0,-.62+.07*Math.sin(t*1.9)*m,0);tail.rotation.set(Math.atan2(TIP,DEEP),0,0,'XYZ');tail.scale.set(WIDE,z*.96,DEEP);tail.material.uniforms.power.value=(1-near)*come*(1.5+.5*(1-s.beat)**2);tail.material.uniforms.t.value=t;
  spin(ang);return true;
 }
 // the ribbon keeps its ellipse; only which part of it is lit goes round
 const base=[];
 function spin(ang){const p=tail.geometry.attributes.position,uv=tail.geometry.attributes.uv;if(!base.length)for(let i=0;i<p.count;i++)base.push(uv.getX(i));for(let i=0;i<p.count;i++){const th=ang-(1-base[i])*1.5;p.setX(i,Math.cos(th)*(i<41?1.21:1));p.setZ(i,Math.sin(th))}p.needsUpdate=true}
 return {want,pose,hide,get shown(){return shown}};
}

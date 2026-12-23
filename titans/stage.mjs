// The director. It owns which giant is resident, where it hangs in the frame,
// how its setting fades in, and the lens it is seen through. The game stays
// the only clock and the only judge: every frame here is a pure picture of the
// state it is handed.
import * as T from '../hyperdrive/vendor/three.module.min.js';
import {createLens} from './lens.mjs';
import {clearBeyond} from './land.mjs';
import {createFury} from './fury.mjs';

const cast={
 triarch:()=>import('./triarch.mjs'),vantaPrism:()=>import('./prism.mjs'),eclipseSovereign:()=>import('./eclipse.mjs'),
 cyberDragon:()=>import('./voraxis.mjs'),ufo:()=>import('./visitor.mjs'),archon:()=>import('./archon.mjs'),
 mothership:()=>import('./mothership.mjs'),metronox:()=>import('./metronox.mjs'),nullstar:()=>import('./nullstar.mjs')};
const clamp=x=>x<0?0:x>1?1:x,mix=(a,b,u)=>a+(b-a)*u,ease=(x,a=0,b=1)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const LAMPS=['key','fill','kick'];

export function createDirector({renderer,cam,resize,saucer,rig,slow=false}){
 // ------------------------------------------------------------------- pace
 // The rhythm comes first. The picture has four grades: 3 the full lens, 2 a
 // lighter lens, 1 the plain path, 0 the flat portrait. It starts at the top on
 // any real GPU and steps down by itself if a fight runs slower than the song
 // did before it. Software rendering starts flat unless Ultra asks otherwise.
 let grade=slow?0:3,least=0,pinned=false,usual=16.7,pulse=0,strain=0,keen;
 function regrade(n){
  n=Math.max(0,Math.min(3,n));if(n===grade)return;
  const was=grade;grade=n;pulse=strain=0;
  if(lens&&(n<2||n!==was)){lens.dispose();lens=null}
  if(n<2)for(const s of slots.values())if(s.titan)thrift(s.titan);
 }
 // ms between drawn frames, and whether a giant was on screen for them
 function pace(ms,giant){
  if(pinned||!(ms>0)||ms>400)return;
  if(!giant){pulse=strain=0;usual+=(Math.min(ms,60)-usual)*.02;return}
  pulse=pulse?pulse+(ms-pulse)*.08:ms;
  const limit=Math.max(23,usual*1.35)*(grade===1?1.3:1);
  strain=pulse>limit?strain+ms:Math.max(0,strain-ms*2);
  if(strain>(grade===3?1400:2400)&&grade>least)regrade(grade-1);
 }
 function insist(ultra){
  if(pinned||keen===ultra)return;keen=ultra;
  least=ultra?(slow?1:2):0;if(slow)regrade(ultra?1:0);
 }
 // Reflections are a second copy of the hall. They are the first thing to go.
 function thrift(t){t.world.traverse(o=>{if(o.userData.mirror)o.visible=false;const u=o.material?.uniforms?.solid;if(u)u.value=1})}
 const slots=new Map(),up=new T.Vector3(0,1,0),v=new T.Vector3(),m=new T.Matrix4(),c=new T.Color();
 let lens=null,tilt=null,tiltAt=0,mounted=null,solo=null;
 const quiet=e=>console.warn('This boss will use its flat portrait.',e);
 // One giant is built at a time, in slices, well before it is needed.
 let queue=Promise.resolve();
 function prepare(id,low=false){
  if(!cast[id]||!grade)return null;
  low=low||grade<2;
  let s=slots.get(id);if(s)return s.promise;
  s={id,titan:null,failed:false,used:0};slots.set(id,s);
  s.promise=queue=queue.catch(()=>{}).then(async()=>{
   if(slots.get(id)!==s)return null;
   for(const [k,o]of slots)if(k!==id&&o.titan&&o!==mounted&&o.titan!==solo?.titan)retire(k);
   try{
    const mod=await cast[id]();const t=await mod.create({renderer,low});
    if(slots.get(id)!==s){release(t);return null}
    t.boss.visible=false;t.id=id;
    // compile against the real light rig before anyone is watching
    fury||=createFury();const group=new T.Group(),home=fury.group.parent;group.add(t.boss,t.world,fury.group);t.boss.visible=true;
    try{await renderer.compileAsync(group,cam,rig.scene)}catch{}
    group.remove(t.boss,t.world,fury.group);home?.add(fury.group);t.boss.visible=false;
    if(slots.get(id)!==s){release(t);return null}
    s.titan=t;return t;
   }catch(e){s.failed=true;quiet(e);return null}
  });
  return s.promise;
 }
 function release(t){
  t.boss.removeFromParent();t.world.removeFromParent();
  const seen=new Set();for(const root of[t.boss,t.world])root.traverse(o=>{if(o.isInstancedMesh)seen.add(o);if(o.geometry)seen.add(o.geometry);for(const q of[o.material].flat())if(q)seen.add(q)});
  seen.forEach(o=>o.dispose?.());t.dispose?.();
 }
 function retire(id){const s=slots.get(id);if(!s)return;slots.delete(id);if(s.titan){if(mounted?.titan===s.titan)mounted=null;release(s.titan)}}
 const ready=id=>grade&&slots.get(id)?.titan||null;

 // ---------------------------------------------------------------- placement
 // Every giant hangs clear of its ground.
 function pitchFor(t,y,r){
  if(t.sinks===false)return t.tilt;
  const D=t.depth,half=Math.tan(cam.fov*Math.PI/360),py=(1-y*2)*half*D,R=r*2*D*half*(t.fit||1),drop=t.low??-1.12;
  let a=-.12,b=.46;const h=q=>cam.position.y+(py+drop*R)*Math.cos(q)+D*Math.sin(q);
  for(let i=0;i<16;i++){const k=(a+b)/2;h(k)<.6?a=k:b=k}
  return Math.max(t.tilt,b);
 }
 function pitch(t,y,r,time,k=1){
  const goal=pitchFor(t,y,r);
  if(tilt===null||time<tiltAt||time-tiltAt>.5)tilt=goal;else tilt+=(goal-tilt)*(1-Math.exp(-(time-tiltAt)*4));
  tiltAt=time;return tilt*k;
 }
 function place(t,s){
  const D=t.depth,half=Math.tan(cam.fov*Math.PI/360);
  v.set((s.x*2-1)*cam.aspect*half*D,(1-s.y*2)*half*D,-D).applyQuaternion(cam.quaternion).add(cam.position);
  t.boss.position.copy(v);t.boss.quaternion.setFromRotationMatrix(m.lookAt(cam.position,v,up));
  t.boss.scale.setScalar(s.r*2*D*half*(t.fit||1)*(s.zoom||1));
 }
 function state(t,s,o){
  return {t:o.t,arrive:1,phase:0,flash:0,thump:0,heat:0,rage:0,beat:0,look:[0,-.4],motion:!o.reduced,dead:null,form:0,asc:null,extra:{},cam,aspect:cam.aspect,act:null,...s};
 }
 // ---------------------------------------------------------------- the attack
 // Lanes are lifted from the screen to the depth the ship flies at, so what a
 // giant throws arrives where the reticle is.
 let fury=null,aimed=null;const muzzle=V3();
 function V3(){return new T.Vector3()}
 const lanes=[V3(),V3(),V3()],ship0=V3();
 function ray(x,y,d,out){const half=Math.tan(cam.fov*Math.PI/360);return out.set((x*2-1)*cam.aspect*half*d,(1-y*2)*half*d,-d).applyQuaternion(cam.quaternion).add(cam.position)}
 function perform(t,s,o,scene){
  fury||=createFury();if(fury.group.parent!==scene)scene.add(fury.group);
  const q=state(t,s,o),d=cam.position.z-2.7;
  t.boss.updateWorldMatrix(true,false);fury.begin(o.t);q.fury=fury;aimed=null;
  q.ship=ray(o.x/o.w,o.y/o.h,d,ship0);
  if(q.act){q.act={...q.act,at:q.act.lanes.map(([x,y],i)=>ray(x,y,d,lanes[i])),size:q.act.r*2*Math.tan(cam.fov*Math.PI/360)*d}}
  q.local=(v,out)=>t.boss.worldToLocal(out.copy(v));
  // the spot in the giant's own space, z in front of it, that covers a lane
  const eye=t.boss.worldToLocal(V3().copy(cam.position));
  q.reach=(lane,z,out=V3())=>{const f=Math.floor(lane),p=t.boss.worldToLocal(out.copy(lanes[Math.min(2,f)]).lerp(lanes[Math.min(2,f+1)],lane-f)),k=(z-eye.z)/(p.z-eye.z);return p.sub(eye).multiplyScalar(k).add(eye)};
  // a giant names the point its attack leaves from
  q.from=(obj,off)=>{obj.updateWorldMatrix(true,false);muzzle.copy(off||ZERO).applyMatrix4(obj.matrixWorld);aimed=v.copy(muzzle).project(cam);aimed=[(aimed.x+1)/2,(1-aimed.y)/2];return muzzle.clone()};
  t.frame(q);fury.end();
 }
 const ZERO=V3();
 // `dark` is the light a giant brings with its higher form.
 function light(t,k){
  if(!t.light||k<=0)return;
  const cast=(q,k)=>{
   const tint=(l,h,p)=>{l.color.lerp(c.set(h),k);if(p!==undefined)l.intensity=mix(l.intensity,p,k)};
   tint(rig.hemi,q.hemi[0],q.hemi[2]);rig.hemi.groundColor.lerp(c.set(q.hemi[1]),k);
   LAMPS.forEach((n,i)=>{const l=rig.lamps[i],a=q[n];tint(l,a[0],a[1]);l.position.lerp(v.set(a[2],a[3],a[4]),k)});
  };
  cast(t.light,k);if(t.dark&&t.higher>0)cast(t.dark,k*t.higher);
 }
 function atmosphere(fog,t,k){
  fog.color.lerp(c.set(t.fog.color),k);fog.density=mix(fog.density,t.fog.density,k);
  if(t.dark&&t.higher>0){fog.color.lerp(c.set(t.dark.fog),k*t.higher);fog.density=mix(fog.density,t.dark.density,k*t.higher)}
 }
 // Skies are opaque on their own stage and dissolve in over a route's sky.
 function skies(t,k){
  t.world.traverse(o=>{
   const a=o.userData.veil;if(!a)return;
   a.value=k;if(!o.userData.keep)o.visible=k>.004;
  });
 }
 function order(t,i){for(const root of[t.world,t.boss])root.traverse(o=>{if(o.userData.order)o.renderOrder=o.userData.order[i]})}

 // --------------------------------------------------------- campaign arenas
 // The setting rides at the far end of the existing route, on the same axis.
 function mount(body,id,end){
  if(mounted?.id===id&&mounted.body===body)return;
  const t=ready(id);if(!t)return;
  unmount();t.world.position.set(0,0,-end);body.add(t.world);rig.scene.add(t.boss);t.boss.visible=false;
  order(t,1);if(t.shore)t.shore.visible=true;clearBeyond(body,26-end,t.world);mounted={id,titan:t,body,end};tilt=null;
 }
 function unmount(){
  if(!mounted)return;const t=mounted.titan;fury?.hide();fury?.group.removeFromParent();t.world.removeFromParent();t.boss.removeFromParent();t.world.position.set(0,0,0);skies(t,1);order(t,0);if(t.shore)t.shore.visible=false;if(t.curtain)t.curtain.visible=false;mounted=null;
 }
 // returns how much of the lens the shot should use
 function campaign(o,travel,k){
  if(!mounted)return 0;
  const t=mounted.titan,end=mounted.end,near=ease(travel,end-190,end-35)*k;
  t.world.visible=travel>end-430;if(!t.world.visible){t.boss.visible=false;return 0}
  skies(t,near);
  if(t.curtain){const q=1-ease(travel,end-425,end-250);t.curtain.visible=q>.003;t.curtain.material.opacity=q}
  const s=o.titan;t.boss.visible=!!s;
  if(s&&!o.held)place(t,s);
  if(s&&!o.held)perform(t,s,{...o,w:o.w||1,h:o.h||1,x:o.x??.5,y:o.y??.64},rig.scene);else{fury?.hide();t.frame(state(t,s||{arrive:0},o))}
  return near;
 }

 // ------------------------------------------------------- stand-alone duels
 function duel(o){
  const t=ready(o.id);if(!t)return false;
  if(solo?.titan!==t){
   if(mounted?.titan===t)unmount();
   if(!solo){solo={scene:new T.Scene(),ship:saucer()};solo.scene.fog=new T.FogExp2(0,0);solo.scene.background=new T.Color(0x020308);solo.scene.add(solo.ship.ship)}
   solo.titan?.boss.removeFromParent();solo.titan?.world.removeFromParent();
   solo.titan=t;solo.scene.add(t.boss,t.world);t.world.position.set(0,0,0);skies(t,1);tilt=null;
  }
  if(slow&&solo.at&&solo.at.id===o.id&&o.t>solo.at.t&&o.t-solo.at.t<.1&&solo.at.w===o.w&&solo.at.h===o.h&&Math.abs(o.x-solo.at.x)+Math.abs(o.y-solo.at.y)<1)return true;
  solo.at={id:o.id,t:o.t,w:o.w,h:o.h,x:o.x,y:o.y};
  resize(o.w,o.h,o.low);
  // borrow the one light rig so both stages share every compiled program
  for(const l of[rig.hemi,...rig.lamps])solo.scene.add(l);
  rig.rest();light(t,1);
  atmosphere(solo.scene.fog,t,1);
  const wide=cam.aspect>1.07,s=o.titan,q=o.steer||[0,0,0];
  cam.position.set(q[0]*1.5,(wide?4.5:5.1)-q[1]*.7,wide?11.2:15.5);
  cam.rotation.set(pitch(t,s.base?.[0]??s.y,s.base?.[1]??s.r,o.t),0,o.reduced?0:-q[2]*.05,'YXZ');
  if(!o.reduced){cam.rotation.y+=.0045*Math.sin(o.t*.31);cam.rotation.x+=.0035*Math.sin(o.t*.43)}
  cam.updateMatrixWorld();
  const ship=solo.ship.ship;ship.visible=!!o.craft&&!o.orb;
  if(ship.visible){
   const d=cam.position.z-2.7,half=Math.tan(cam.fov*Math.PI/360);
   ship.position.set((o.x/o.w*2-1)*cam.aspect*half*d,(1-o.y/o.h*2)*half*d,-d).applyQuaternion(cam.quaternion).add(cam.position);
   ship.scale.setScalar(o.craft*d*2*half/(o.h*1.59));ship.rotation.set(.03+cam.rotation.x,0,o.bank||0);solo.ship.animate(o.reduced,.42);
  }
  place(t,s);t.boss.visible=true;t.world.visible=true;perform(t,s,o,solo.scene);
  shoot(solo.scene,o,t,1);
  for(const l of[rig.hemi,...rig.lamps])rig.scene.add(l);
  return true;
 }

 // ------------------------------------------------------------------ camera
 function shoot(scene,o,t,k){
  if(o.low||grade<2||k<=.002||api.lens===false){renderer.setRenderTarget(null);renderer.render(scene,cam);return}
  lens||=createLens(renderer,{samples:grade===3?4:2});
  const s=o.titan;
  lens.render(scene,cam,{bloom:(t.bloom??1)*k,vignette:(t.vignette??.26)*k,knee:t.knee,shock:s&&!o.reduced?s.shock||0:0,focus:s?[s.x,s.y]:[.5,.34]});
 }
 function reset(){unmount();if(solo?.titan){solo.titan.boss.removeFromParent();solo.titan.world.removeFromParent();solo.titan=null;solo.at=null}tilt=null}
 function lost(){lens?.dispose();lens=null}
 const api={pace,insist,get grade(){return grade},set grade(n){pinned=true;regrade(n)},get grain(){return mounted?.titan.boss.visible||solo?.titan?[.6,.6,.74,1][grade]:1},prepare,ready,retire,reset,lost,mount,unmount,campaign,duel,pitch,light,atmosphere,shoot,lens:true,has:id=>!!cast[id],get mounted(){return mounted},get muzzle(){return aimed},get strikes(){return !!(mounted?.titan.boss.visible?mounted.titan:solo?.titan)?.strikes},get chin(){return tilt||0},failed:id=>!!slots.get(id)?.failed};
 return api;
}

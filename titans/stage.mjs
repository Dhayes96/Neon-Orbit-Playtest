// The director. It owns which giant is resident, where it hangs in the frame,
// how its setting fades in, and the lens it is seen through. The game stays
// the only clock and the only judge: every frame here is a pure picture of the
// state it is handed.
import * as T from '../hyperdrive/vendor/three.module.min.js';
import {createLens} from './lens.mjs';
import {clearBeyond} from './land.mjs';

const cast={
 triarch:()=>import('./triarch.mjs'),vantaPrism:()=>import('./prism.mjs'),eclipseSovereign:()=>import('./eclipse.mjs'),
 cyberDragon:()=>import('./voraxis.mjs'),ufo:()=>import('./visitor.mjs'),archon:()=>import('./archon.mjs'),
 mothership:()=>import('./mothership.mjs'),metronox:()=>import('./metronox.mjs'),nullstar:()=>import('./nullstar.mjs')};
const clamp=x=>x<0?0:x>1?1:x,mix=(a,b,u)=>a+(b-a)*u,ease=(x,a=0,b=1)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const LAMPS=['key','fill','kick'];

export function createDirector({renderer,cam,resize,saucer,rig}){
 const slots=new Map(),up=new T.Vector3(0,1,0),v=new T.Vector3(),m=new T.Matrix4(),c=new T.Color();
 let lens=null,tilt=null,tiltAt=0,mounted=null,solo=null;
 const quiet=e=>console.warn('This boss will use its flat portrait.',e);
 // One giant is built at a time, in slices, well before it is needed.
 let queue=Promise.resolve();
 function prepare(id,low=false){
  if(!cast[id])return null;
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
    const group=new T.Group();group.add(t.boss,t.world);t.boss.visible=true;
    try{await renderer.compileAsync(group,cam,rig.scene)}catch{}
    group.remove(t.boss,t.world);t.boss.visible=false;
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
 const ready=id=>slots.get(id)?.titan||null;

 // ---------------------------------------------------------------- placement
 // Standing giants touch the ground; floating ones are kept clear of it.
 function pitchFor(t,y,r){
  if(t.sinks===false)return t.tilt;
  const D=t.depth,half=Math.tan(cam.fov*Math.PI/360),py=(1-y*2)*half*D,R=r*2*D*half*(t.fit||1),drop=t.ground??t.low??-1.12;
  let a=-.12,b=.46;const h=q=>cam.position.y+(py+drop*R)*Math.cos(q)+D*Math.sin(q);
  for(let i=0;i<16;i++){const k=(a+b)/2;h(k)<(t.ground?0:.6)?a=k:b=k}
  return t.ground?b:Math.max(t.tilt,b);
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
  return {t:o.t,arrive:1,phase:0,flash:0,thump:0,heat:0,rage:0,beat:0,look:[0,-.4],motion:!o.reduced,dead:null,extra:{},cam,aspect:cam.aspect,...s};
 }
 function light(t,k){
  const q=t.light;if(!q||k<=0)return;
  const tint=(l,h,p)=>{l.color.lerp(c.set(h),k);if(p!==undefined)l.intensity=mix(l.intensity,p,k)};
  tint(rig.hemi,q.hemi[0],q.hemi[2]);rig.hemi.groundColor.lerp(c.set(q.hemi[1]),k);
  LAMPS.forEach((n,i)=>{const l=rig.lamps[i],a=q[n];tint(l,a[0],a[1]);l.position.lerp(v.set(a[2],a[3],a[4]),k)});
 }
 function atmosphere(fog,t,k){fog.color.lerp(c.set(t.fog.color),k);fog.density=mix(fog.density,t.fog.density,k)}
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
  if(!mounted)return;const t=mounted.titan;t.world.removeFromParent();t.boss.removeFromParent();t.world.position.set(0,0,0);skies(t,1);order(t,0);if(t.shore)t.shore.visible=false;if(t.curtain)t.curtain.visible=false;mounted=null;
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
  t.frame(state(t,s||{arrive:0},o));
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
  resize(o.w,o.h,o.low);
  // borrow the one light rig so both stages share every compiled program
  for(const l of[rig.hemi,...rig.lamps])solo.scene.add(l);
  rig.rest();light(t,1);
  solo.scene.fog.color.set(t.fog.color);solo.scene.fog.density=t.fog.density;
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
  place(t,s);t.boss.visible=true;t.world.visible=true;t.frame(state(t,s,o));
  shoot(solo.scene,o,t,1);
  for(const l of[rig.hemi,...rig.lamps])rig.scene.add(l);
  return true;
 }

 // ------------------------------------------------------------------ camera
 function shoot(scene,o,t,k){
  if(o.low||k<=.002||api.lens===false){renderer.setRenderTarget(null);renderer.render(scene,cam);return}
  lens||=createLens(renderer);
  const s=o.titan;
  lens.render(scene,cam,{bloom:(t.bloom??1)*k,vignette:(t.vignette??.26)*k,knee:t.knee,shock:s&&!o.reduced?s.shock||0:0,focus:s?[s.x,s.y]:[.5,.34]});
 }
 function reset(){unmount();if(solo?.titan){solo.titan.boss.removeFromParent();solo.titan.world.removeFromParent();solo.titan=null}tilt=null}
 function lost(){lens?.dispose();lens=null}
 const api={prepare,ready,retire,reset,lost,mount,unmount,campaign,duel,pitch,light,atmosphere,shoot,lens:true,has:id=>!!cast[id],get mounted(){return mounted},get chin(){return tilt||0},failed:id=>!!slots.get(id)?.failed};
 return api;
}

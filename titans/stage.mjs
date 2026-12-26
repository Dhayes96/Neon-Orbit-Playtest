// The director. It owns which giant is resident, where it hangs in the frame,
// how its setting fades in, and the lens it is seen through. The game stays
// the only clock and the only judge: every frame here is a pure picture of the
// state it is handed.
import * as T from '../hyperdrive/vendor/three.module.min.js';
import {createLens} from './lens.mjs';
import {clearBeyond} from './land.mjs';
import {createFury} from './fury.mjs';
import {createRealm,hasLook,arenaAt} from '../hyperdrive/orbits.mjs';
import {fetchWorld,wake} from '../hyperdrive/terra.mjs';
import {createStagehand,turn} from '../hyperdrive/stagehand.mjs';
import {grow} from './kit.mjs';
import {RECIPES} from './recipes.mjs';

const cast={
 triarch:()=>import('./triarch.mjs'),vantaPrism:()=>import('./prism.mjs'),eclipseSovereign:()=>import('./eclipse.mjs'),
 cyberDragon:()=>import('./voraxis.mjs'),ufo:()=>import('./visitor.mjs'),archon:()=>import('./archon.mjs'),
 mothership:()=>import('./mothership.mjs'),metronox:()=>import('./metronox.mjs'),nullstar:()=>import('./nullstar.mjs'),kagero:()=>import('./kagero.mjs')};
const clamp=x=>x<0?0:x>1?1:x,mix=(a,b,u)=>a+(b-a)*u,ease=(x,a=0,b=1)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const LAMPS=['key','fill','kick'];
// Giants of the late sectors: their halls were raised in the forge too.
const OWN=new Set(['cyberDragon','archon','metronox','kagero','nullstar','mothership'].filter(hasLook));

export function createDirector({renderer,cam,resize,saucer,rig,slow=false}){
 // ------------------------------------------------------------------- pace
 // The rhythm comes first. The picture has four grades: 3 the full lens, 2 a
 // lighter lens, 1 the plain path, 0 the flat portrait. It starts at the top on
 // any real GPU and steps down by itself if a fight runs slower than the song
 // did before it. On the plain path it first draws fewer pixels (`trim`); the flat
 // portrait, and with it the old flat realms, is for machines that cannot hold
 // 20 frames a second even then. Software rendering starts flat unless Ultra asks otherwise.
 let grade=slow?0:3,least=0,pinned=false,usual=16.7,pulse=0,strain=0,keen,trim=1;
 function regrade(n){
  n=Math.max(0,Math.min(3,n));if(n===grade)return;
  grade=n;pulse=strain=0;if(n!==1)trim=1;
  if(lens&&n<2){lens.dispose();lens=null}
  if(n<2)for(const s of slots.values())if(s.titan)thrift(s.titan);
 }
 // ms between drawn frames, and whether a giant was on screen for them
 function pace(ms,giant){
  if(pinned||!(ms>0)||ms>400)return;
  if(!giant){pulse=strain=0;usual+=(Math.min(ms,60)-usual)*.02;return}
  pulse=pulse?pulse+(ms-pulse)*.08:ms;
  const last=grade===1&&trim<.5,limit=last?Math.max(50,usual*1.6):Math.max(23,usual*1.35)*(grade===1?1.3:1);
  strain=pulse>limit?strain+ms:Math.max(0,strain-ms*2);
  if(strain<=(grade===3?1400:last?5000:2400))return;
  if(grade===1&&!slow&&!last){trim=trim>.8?.7:.46;pulse=strain=0}
  else if(grade>least)regrade(grade-1);
 }
 // A new run is a new chance: what was too slow once (a hot phone, a busy one) may not be now.
 function again(){if(!pinned&&!slow&&!grade){regrade(1);trim=.46}}
 function insist(ultra){
  if(pinned||keen===ultra)return;keen=ultra;
  least=ultra?(slow?1:2):0;if(slow)regrade(ultra?1:0);
 }
 // Reflections are a second copy of the hall. They are the first thing to go.
 function thrift(t){t.world.traverse(o=>{if(o.userData.mirror)o.visible=false;const u=o.material?.uniforms?.solid;if(u)u.value=1})}
 const slots=new Map(),up=new T.Vector3(0,1,0),v=new T.Vector3(),m=new T.Matrix4(),c=new T.Color();
 let lens=null,tilt=null,tiltAt=0,mounted=null,solo=null;
 const quiet=e=>console.warn('This boss will use its flat portrait.',e);
 // Whatever is about to appear is sent up and tried out first, out of sight.
 const hand=createStagehand({renderer,cam,rig});
 function rehearse(group,scene,low=false,o={}){
  const lit=!low&&grade>=2&&api.lens!==false;
  return hand.settle(group,scene,{samples:lit?api.fx.aa??(grade===3?4:2):0,glass:lit&&grade>=3&&api.fx.mirror!==false&&!!o.glass,...o});
 }
 // One giant is built at a time, in slices, well before it is needed.
 let queue=Promise.resolve();
 // `road`: its realm is already there, at the end of the way the player is flying.
 function prepare(id,low=false,road=false){
  if(!cast[id]||!grade)return null;
  low=low||grade<2;
  let s=slots.get(id);
  // a world that did not come through is asked for again, a few times
  const tries=s?.failed?s.tries+1:1;if(s&&!(s.failed&&tries<4&&performance.now()-s.lost>2500))return s.promise;
  if(s)retire(id);
  if(OWN.has(id)&&!road){wake();fetchWorld(id).catch(()=>{})}
  s={id,titan:null,failed:false,used:0,tries};slots.set(id,s);
  s.promise=queue=queue.catch(()=>{}).then(async()=>{
   if(slots.get(id)!==s)return null;
   for(const [k,o]of slots)if(k!==id&&o.titan&&o!==mounted&&o.titan!==solo?.titan)retire(k);
   try{
    const mod=await cast[id](),drop=await grow(RECIPES[id]||[]);let t;try{t=await mod.create({renderer,low})}finally{drop()}
    if(slots.get(id)!==s){release(t);return null}
    t.boss.visible=false;t.id=id;
    // compile against the real light rig before anyone is watching
    fury||=createFury();
    // its hall first: once that stands, the ground it used to bring along is never seen
    let own=false;if(OWN.has(id)&&!road){const l=s.land=lay(id);try{await l.frame.world.done;own=l.frame.world.ready&&s.land===l}catch{}}
    const group=new T.Group(),home=fury.group.parent;group.add(t.boss,t.world,fury.group);t.boss.visible=true;
    // whatever else hangs in the world of a hall giant stays dark (see `hall`)
    const old=own?new Set(t.world.children.filter(c=>!c.userData.stay)):null;
    const up=rehearse(group,rig.scene,low,{live:()=>slots.get(id)===s,skip:old&&(o=>old.has(o))});
    group.remove(t.boss,t.world,fury.group);home?.add(fury.group);t.boss.visible=false;
    try{await up}catch{}
    if(own){theatre();await turn()}
    if(slots.get(id)!==s){release(t);return null}
    s.titan=t;
    return t;
   }catch(e){s.failed=true;s.lost=performance.now();quiet(e);return null}
  });
  return s.promise;
 }
 function release(t){
  t.boss.removeFromParent();t.world.removeFromParent();
  const seen=new Set();for(const root of[t.boss,t.world])root.traverse(o=>{if(o.isInstancedMesh)seen.add(o);if(o.geometry)seen.add(o.geometry);for(const q of[o.material].flat())if(q)seen.add(q)});
  seen.forEach(o=>o.dispose?.());t.dispose?.();
 }
 function retire(id){const s=slots.get(id);if(!s)return;slots.delete(id);if(s.land){discard(s.land);s.land=null}if(s.titan){if(mounted?.titan===s.titan)mounted=null;release(s.titan)}}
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
  unmount();const bare=!!body.userData.terra;rig.scene.add(t.boss);t.boss.visible=false;order(t,1);
  if(!bare){t.world.position.set(0,0,-end);body.add(t.world);if(t.shore)t.shore.visible=true;clearBeyond(body,26-end,t.world)}
  mounted={id,titan:t,body,end,bare};tilt=null;
 }
 function unmount(){
  if(!mounted)return;const t=mounted.titan;fury?.hide();fury?.group.removeFromParent();t.world.removeFromParent();t.boss.removeFromParent();t.world.position.set(0,0,0);skies(t,1);order(t,0);if(t.shore)t.shore.visible=false;if(t.curtain)t.curtain.visible=false;mounted=null;
 }
 // returns how much of the lens the shot should use
 function campaign(o,travel,k){
  if(!mounted)return 0;
  const t=mounted.titan,end=mounted.end,near=ease(travel,end-190,end-35)*k;
  if(!mounted.bare){t.world.visible=travel>end-430;if(!t.world.visible){t.boss.visible=false;return 0}
  skies(t,near)}
  if(t.curtain&&!mounted.bare){const q=1-ease(travel,end-425,end-250);t.curtain.visible=q>.003;t.curtain.material.opacity=q}
  const s=o.titan;t.boss.visible=!!s;
  if(s&&!o.held)place(t,s);
  if(s&&!o.held)perform(t,s,{...o,w:o.w||1,h:o.h||1,x:o.x??.5,y:o.y??.64},rig.scene);else{fury?.hide();t.frame(state(t,s||{arrive:0},o))}
  return near;
 }

 // ------------------------------------------------------- stand-alone duels
 const lay=id=>{const group=new T.Group();group.userData.terra=true;return {id,group,frame:createRealm(group,id),on:false}};
 function dropLand(){const l=solo?.land;if(!l)return;solo.land=null;discard(l)}
 function discard(l){l.group.removeFromParent();l.frame.dispose?.();l.group.traverse(o=>{if(o.userData.shared)return;o.geometry?.dispose();for(const m of[o.material].flat())m?.dispose?.()})}
 // The hall replaces what stood here as soon as it has arrived.
 function hall(t,o){
  const l=solo.land;if(!l)return null;
  if(!l.frame.world.ready){l.group.visible=false;return null}
  if(!l.on||l.of!==t){l.on=true;l.of=t;for(const c of t.world.children)c.visible=!!c.userData.stay;l.group.visible=true}
  const far=arenaAt(l.id);l.group.position.z=far;l.frame.mood?.(t.higher>0?t.higher:0);l.frame(far,o.t,o.reduced,0);if(grade>=3)api.reflect?.(solo.scene,l.frame);return l.frame.optics;
 }
 function theatre(){
  if(solo)return;solo={scene:new T.Scene(),ship:saucer()};solo.scene.fog=new T.FogExp2(0,0);solo.scene.background=new T.Color(0x020308);solo.scene.add(solo.ship.ship);
  rehearse(solo.ship.ship,rig.scene).catch(()=>{});
 }
 function stand(t){
  if(solo?.titan!==t){
   if(mounted?.titan===t)unmount();
   theatre();
   solo.titan?.boss.removeFromParent();solo.titan?.world.removeFromParent();
   solo.titan=t;solo.scene.add(t.boss,t.world);t.world.position.set(0,0,0);skies(t,1);tilt=null;
  }
  const id=t.id;if(solo.land&&solo.land.id!==id){solo.scene.remove(solo.land.group);dropLand()}
  // it never came: ask again now and then, with the older ground standing in meanwhile
  if(solo.land?.frame.world.failed&&!mounted){solo.land.lost??=performance.now();if((solo.again||0)<6&&performance.now()-solo.land.lost>6000){solo.again=(solo.again||0)+1;solo.scene.remove(solo.land.group);dropLand();for(const c of t.world.children)c.visible=true}}
  if(OWN.has(id)&&!solo.land){const s=slots.get(id);solo.land=s?.land||lay(id);if(s)s.land=null;solo.scene.add(solo.land.group)}
  return true;
 }
 // the craft under the reticle, at the depth it always flies
 function craftAt(o){
  const ship=solo.ship.ship;ship.visible=!!o.craft&&!o.orb;
  if(ship.visible){
   const d=cam.position.z-2.7,half=Math.tan(cam.fov*Math.PI/360);
   ship.position.set((o.x/o.w*2-1)*cam.aspect*half*d,(1-o.y/o.h*2)*half*d,-d).applyQuaternion(cam.quaternion).add(cam.position);
   ship.scale.setScalar(o.craft*d*2*half/(o.h*1.59));ship.rotation.set(.03+cam.rotation.x,0,o.bank||0);solo.ship.animate(o.reduced,.42,0,0,o.titan?1:0);
  }
 }
 function duel(o){
  const t=ready(o.id);if(!t)return false;
  stand(t);
  if(slow&&solo.at&&solo.at.id===o.id&&o.t>solo.at.t&&o.t-solo.at.t<.1&&solo.at.w===o.w&&solo.at.h===o.h&&Math.abs(o.x-solo.at.x)+Math.abs(o.y-solo.at.y)<1)return true;
  solo.at={id:o.id,t:o.t,w:o.w,h:o.h,x:o.x,y:o.y,titan:true};
  resize(o.w,o.h,o.low);
  // borrow the one light rig so both stages share every compiled program
  for(const l of[rig.hemi,...rig.lamps])solo.scene.add(l);
  rig.rest();light(t,1);
  atmosphere(solo.scene.fog,t,1);
  const wide=cam.aspect>1.07,s=o.titan,q=o.steer||[0,0,0];
  cam.position.set(q[0]*1.5,(wide?4.5:5.1)-q[1]*.7,wide?11.2:15.5);
  cam.rotation.set(pitch(t,s.base?.[0]??s.y,s.base?.[1]??s.r,o.t),0,o.reduced?0:-q[2]*.05,'YXZ');
  if(!o.reduced){cam.rotation.y+=.0045*Math.sin(o.t*.31);cam.rotation.x+=.0035*Math.sin(o.t*.43)}
  const k=retreat(o,0);if(k>.002){cam.position.y+=k*4.2;cam.position.z+=k*(t.far??24)}
  cam.updateMatrixWorld();
  craftAt(o,1);api.gear?.pose(solo.scene,cam,solo.ship.ship,o.power,o.reduced);api.blade?.pose(solo.scene,cam,solo.ship.ship,o.blade,o.reduced);
  place(t,s);t.boss.visible=true;t.world.visible=true;perform(t,s,o,solo.scene);sight(o);
  shoot(solo.scene,o,t,1,hall(t,o));
  for(const l of[rig.hemi,...rig.lamps])rig.scene.add(l);
  return true;
 }

 // ------------------------------------------------------- the road to a giant
 // The sectors beyond the campaign run through the giants' own worlds. The view
 // starts well back and comes in stage by stage; when its owner arrives, the
 // same camera is already standing where the fight begins.
 let back=0,backAt=0;
 function retreat(o,goal){const dt=o.t-backAt;back=dt<0||dt>1?goal:back+(goal-back)*(1-Math.exp(-dt*(goal<back?.9:.6)));backAt=o.t;return back}
 function vista(o){
  const t=ready(o.id);if(!t)return false;
  if(!stand(t))return false;
  if(slow&&solo.at&&solo.at.id===o.id&&!solo.at.titan&&o.t>solo.at.t&&o.t-solo.at.t<.14&&solo.at.w===o.w&&solo.at.h===o.h&&Math.abs(o.x-solo.at.x)+Math.abs(o.y-solo.at.y)<1)return true;
  solo.at={id:o.id,t:o.t,w:o.w,h:o.h,x:o.x,y:o.y};resize(o.w,o.h,o.low);
  for(const l of[rig.hemi,...rig.lamps])solo.scene.add(l);
  rig.rest();light(t,1);atmosphere(solo.scene.fog,t,1);
  const k=retreat(o,1-o.near),wide=cam.aspect>1.07,m=o.reduced?0:1;
  cam.position.set(m*k*3.4*Math.sin(o.t*.061),(wide?4.5:5.1)+k*(4.2+m*1.2*Math.sin(o.t*.083)),(wide?11.2:15.5)+k*(t.far??24));
  cam.rotation.set(pitch(t,.334,.16,o.t)+k*.02,m*(.0045*Math.sin(o.t*.31)+k*.075*Math.sin(o.t*.052)),m*k*.018*Math.sin(o.t*.09),'YXZ');cam.updateMatrixWorld();
  craftAt(o,m);api.gear?.pose(solo.scene,cam,solo.ship.ship,o.power,o.reduced);api.blade?.hide();t.boss.visible=false;t.world.visible=true;fury?.hide();t.frame(state(t,{arrive:0},{...o,titan:null}));sight(o);
  shoot(solo.scene,{...o,titan:null},t,1,hall(t,o));
  for(const l of[rig.hemi,...rig.lamps])rig.scene.add(l);
  return true;
 }

 // The pilot's own window, while the game is held: the same hall and the same
 // moment, seen from inside the ship. `age` is how long it has been held.
 const eye={p:new T.Vector3(),r:new T.Euler(0,0,0,'YXZ'),o:null};
 const sight=o=>{eye.p.copy(cam.position);eye.r.copy(cam.rotation);eye.o=o;eye.at=performance.now()/1000};
 function seat(w,h,yaw,pitch,inside){
  const o=eye.o,t=solo?.titan;if(!o||!t)return false;
  resize(w,h,o.low);const now={...o,titan:null,w,h,t:o.t+(o.reduced?0:Math.max(0,performance.now()/1000-eye.at))},lift=clamp(-pitch);
  for(const l of[rig.hemi,...rig.lamps])solo.scene.add(l);
  rig.rest();light(t,1);atmosphere(solo.scene.fog,t,1);
  cam.position.copy(eye.p);cam.rotation.copy(eye.r);
  if(inside)cam.position.addScaledVector(cam.getWorldDirection(v),.7);
  cam.rotation.set(eye.r.x*(1-lift)-pitch*Math.PI/2,eye.r.y-yaw*Math.PI/2,eye.r.z*(1-lift),'YXZ');cam.updateMatrixWorld();
  solo.ship.ship.visible=false;api.gear?.hide();api.blade?.hide();fury?.hide();solo.at=null;
  shoot(solo.scene,now,t,1,hall(t,now));
  for(const l of[rig.hemi,...rig.lamps])rig.scene.add(l);
  return true;
 }

 // ------------------------------------------------------------------ camera
 // t: a giant, k: how much of it is here; look: what the world itself asks of the lens
 let made=0;
 function shoot(scene,o,t,k,look=null){
  const fx=api.fx,aa=fx.aa??(grade===3?4:2);
  const ink=o.reduced?null:(o.ink||o.power?.ink||null),slow=o.reduced?null:o.slow||null;
  if(o.low||grade<2||(!t||k<=.002)&&!look&&!ink&&!slow||api.lens===false){if(api.gear)api.gear.inks=false;renderer.setRenderTarget(null);renderer.render(scene,cam);return}
  if(lens&&made!==aa)lens.samples(aa);
  lens||=createLens(renderer,{samples:aa});made=aa;
  const s=t&&o.titan,q=look||{},g=fx.glow??1,on=t?k:0;if(api.gear)api.gear.inks=true;
  lens.render(scene,cam,{...q,ink,slow,bloom:mix(q.bloom??0,t?.bloom??1,on)*g,vignette:mix(q.vignette??0,t?.vignette??.26,on),knee:mix(q.knee??t?.knee??.6,t?.knee??.6,on),
   shine:(q.shine||0)*(fx.shafts===false?0:1),rush:fx.rush===false||o.reduced?0:(o.rush||0),shock:s&&!o.reduced?s.shock||0:0,focus:s?[s.x,s.y]:[.5,.34]});
 }
 function reset(){unmount();if(solo?.titan){solo.titan.boss.removeFromParent();solo.titan.world.removeFromParent();solo.titan=null;solo.at=null}dropLand();tilt=null;eye.o=null}
 function lost(){lens?.dispose();lens=null}
 if(grade>=2){lens=createLens(renderer,{samples:made=4});lens.warm(turn).catch(()=>{})}
 const api={gear:null,blade:null,pace,insist,again,seat,get seated(){return !!(eye.o&&solo?.titan)},
  // is there still a point in waiting for it?
  coming:id=>!!(cast[id]&&grade)&&!(slots.get(id)?.failed&&slots.get(id).tries>=3),get grade(){return grade},set grade(n){pinned=true;regrade(n)},get grain(){return slow&&!(mounted?.titan.boss.visible||solo?.titan)?1:[.5,.58,.76,1][grade]*(grade===1?trim:1)},get homes(){return solo?.land?[solo.land.id]:[...slots.keys()].filter(k=>OWN.has(k))},prepare,rehearse,ready,retire,reset,lost,mount,unmount,campaign,duel,vista,pitch,light,atmosphere,shoot,lens:true,fx:{},has:id=>!!cast[id],get mounted(){return mounted},get muzzle(){return aimed},get strikes(){return !!(mounted?.titan.boss.visible?mounted.titan:solo?.titan)?.strikes},get chin(){return tilt||0},failed:id=>!!slots.get(id)?.failed};
 return api;
}

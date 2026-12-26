// The Foundry. One renderer, one terrain, one player model. The child flight
// controller borrows these objects for combat and returns the final pose.
// Game seconds drive approach distance. Travel never depends on note accuracy.
import * as T from './vendor/three.module.min.js';
import {courses,createRealm,dials,landed,nameOf} from './orbits.mjs';
import {connect} from './run.mjs';
import {slipstream,tapBank} from './slipstream.mjs';
import {createSaucer,dress,finishNow,coreNow,TEMPEST} from './saucer.mjs';
import {preload as armPilots} from './rivals.mjs';
import {createDirector} from '../titans/stage.mjs';
import {createTrophies} from '../titans/trophies.mjs';
import {createGear} from '../titans/gear.mjs';
import {createBlade} from '../titans/blade.mjs';
import {createGlass,fetchWorld,keepOnly,onArrival,wake as stir} from './terra.mjs';
import {patient,tempo,turn} from './stagehand.mjs';

const clamp=x=>Math.min(1,Math.max(0,x)),mix=(a,b,x)=>a+(b-a)*x;
const ease=(x,a=0,b=1)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
// Canvas-only fights and the 3D ship share a single timed impulse.
const rhythmBank=window.RVTapBank=tapBank();
// The run is 25 seconds at 34 m/s; the craft then coasts to its place in the arena.
const RUN=850,END=935;
const game=document.getElementById('game');
const layer=document.createElement('canvas');
layer.id='rvFoundry';layer.hidden=true;layer.setAttribute('aria-hidden','true');
layer.style.cssText='position:fixed;left:0;top:0;pointer-events:none';
game.before(layer);

function create(){
 const renderer=patient(new T.WebGLRenderer({canvas:layer,antialias:false,powerPreference:'high-performance'}));
 renderer.debug.checkShaderErrors=false;   // asking every program whether it is well stops everything until it is
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.34;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(61,1,.35,24000);
 scene.background=new T.Color(0x030615);
 scene.fog=new T.FogExp2(0x526585,.0001);
 const hemi=new T.HemisphereLight(0xc3d7ef,0x57414e,1.36),lamps=[];scene.add(hemi);
 function sun(hex,p,x,y,z){
  const l=new T.DirectionalLight(hex,p);l.position.set(x,y,z);scene.add(l);lamps.push(l);
 }
 sun(0xffca96,2.88,-5,8,-9);sun(0x82bbff,1.58,6,2,4);sun(0xe57f64,.28,-3,-5,8);
 // Boss arenas tint this one rig. Its resting values are restored every frame.
 const resting=[hemi,...lamps].map(l=>[l.color.clone(),l.groundColor?.clone(),l.intensity,l.position.clone()]);
 const rig={scene,hemi,lamps,rest(){[hemi,...lamps].forEach((l,i)=>{const [c,g,p,at]=resting[i];l.color.copy(c);if(g)l.groundColor.copy(g);l.intensity=p;l.position.copy(at)})}};
 let titans=null,gear=null,blade=null,drawn=null,cut=null,giant=null,held=false,gloom=0;
 let body=null,realm='',renderRealm=null,worn=null;
 const {ship,animate}=createSaucer();scene.add(ship);
 const wake=slipstream(scene,rhythmBank);let response=0;
 let orbitOffset=0,inspected=0;
 let width,height,lite,grain,cap,reduced=false,live=false,actor=null,flight=null,last=null,exit=null;
 const dir=new T.Vector3(),ndc=new T.Vector3(),focus=new T.Vector3();
 const vantage=new T.PerspectiveCamera();
 const slow=effort>16||/SwiftShader|llvmpipe/i.test((()=>{
  const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
  return info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'';
 })());
 function resize(w,h,low){
  const fx=titans?.fx||{},fine=(titans?.grain??1)*(slow?1:(fx.pixels||2200000)),most=fx.dpr||2;
  if(width===w&&height===h&&lite===low&&grain===fine&&cap===most)return;
  width=w;height=h;grain=fine;cap=most;if(lite!==low){lite=low;renderRealm?.terra?.set(low||dials.lite)}
  cam.aspect=w/h;cam.fov=w/h>1.07?53:61;cam.updateProjectionMatrix();
  const dpr=Math.min(devicePixelRatio||1,low?1:most,Math.sqrt((slow?170000*fine:low?510000:fine)/(w*h)));
  renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false);
  layer.style.width=w+'px';layer.style.height=h+'px';
 }
 const AFTER={home:'hexatron',hexatron:'triarch',triarch:'vantaPrism',vantaPrism:'eclipseSovereign',eclipseSovereign:'metronox',metronox:'kagero',kagero:'nullstar',nullstar:'mothership',mothership:'deep'};
 // One destination is resident at a time, and the next is put up in the wings before it is needed.
 // What a destination owns goes when it goes.
 let ahead=null;
 const put=id=>{const b=new T.Group(),frame=createRealm(b,id);if(lite)frame.terra?.set(true);return {id,body:b,frame}};
 function strike(b,frame){
  b.removeFromParent();const resources=new Set();
  b.traverse(o=>{
   if(o.userData.shared)return;
   if(o.isInstancedMesh)resources.add(o);
   if(o.geometry)resources.add(o.geometry);
   if(!o.material)return;
   for(const m of [o.material].flat())resources.add(m);
  });
  resources.forEach(a=>a.dispose());frame?.dispose?.();
 }
 function lookAhead(id){
  if(!id||id===realm||ahead?.id===id||live)return;
  if(ahead)strike(ahead.body,ahead.frame);ahead=null;stir();
  keepOnly(new Set([nameOf(realm),nameOf(id),'rivals',...(titans?.homes||[])]));ahead=put(id);
 }
 function select(id){
  if(id===realm)return;
  titans?.unmount();giant=null;gloom=0;
  if(body)strike(body,renderRealm);
  body=renderRealm=null;realm=id;
  if(ahead&&(ahead.id!==id)){strike(ahead.body,ahead.frame);ahead=null}
  if(!id)return;if(id!=='home')stir();
  keepOnly(new Set([nameOf(id),nameOf(AFTER[id]||id),'rivals',...(titans?.homes||[])]));
  const q=ahead||put(id);ahead=null;body=q.body;renderRealm=q.frame;scene.add(body);
  sector=0;exit=null;last=null;dropBoss();
  titans?.prepare(id,!!lite,true);
 }
 function landscape(travel,t,lift=0){
  body.position.z=travel;
  renderRealm(travel,t+orbitOffset,reduced,lift,scene.fog);rig.rest();
  if(renderRealm.rig){const q=renderRealm.rig;hemi.color.set(q[0]);hemi.groundColor.set(q[1]);hemi.intensity=q[2];lamps.forEach((l,i)=>{l.color.set(q[3+i*2]);l.intensity=q[4+i*2]})}
  gloom=titans.campaign({t:t+orbitOffset,reduced,titan:giant,held,w:width,h:height,x:sight[0],y:sight[1]},travel,1);
  const set=titans.mounted?.titan;renderRealm.mood?.(set&&giant?set.higher||0:0);
  if(set){titans.light(set,gloom);titans.atmosphere(scene.fog,set,gloom)}
 }
 const glass=createGlass(renderer),hidden=[],stageScene=scene;
 function mirror(r=renderRealm,scene=stageScene){
  if(!r?.terra)return;const y=r.optics.glass;
  if(y===undefined||lite||titans.grade<3||titans.fx.mirror===false){r.terra.u.glassOn.value=0;return}
  hidden.length=0;for(const m of r.world.meshes)if(m.userData.kind===7)hidden.push(m);scene.traverse(o=>{if(o.isPoints)hidden.push(o)});
  if(hidden.some(m=>m.visible))glass.draw(scene,cam,y,r.terra.u,hidden,titans.fx.mirrorScale||.5);
 }
 // The craft lights what it flies over.
 function shine(){
  const l=renderRealm?.terra?.u.lampP.value[0];if(!l)return;
  const s=ship.visible?ship.scale.x:0;l.set(ship.position.x,ship.position.y-1.1*s,ship.position.z+.4*s,s*5.5);renderRealm.terra.u.lampC.value[0].set(.20,.62,.95);
 }
 function render(v){
  const set=titans?.mounted?.titan;
  gear?.pose(scene,cam,ship,held?null:worn,reduced);blade?.pose(scene,cam,ship,held?null:drawn,reduced);
  shine();mirror();
  titans.shoot(scene,{low:lite,reduced,titan:v?.titan,rush:v?.rush,ink:held?null:cut||worn?.ink},set&&v&&gloom>0?set:null,gloom,renderRealm?.optics||null);
  if(layer.hidden)layer.hidden=false;
 }
 // Project a target ray to the hull's actual depth. This uses the existing
 // target position, including its glide; the hit test stays on the 2D layer.
 function anchor(x,y,r,depth,k=1){
  const half=Math.tan(cam.fov*Math.PI/360);
  ndc.set((x/width*2-1)*cam.aspect*half*depth,(1-y/height*2)*half*depth,-depth);
  ndc.applyQuaternion(cam.quaternion).add(cam.position);
  ship.position.lerp(ndc,k);
  ship.scale.setScalar(mix(1,r*depth*2*half/(height*1.59),k));
 }
 let progress=0,sector=0,entered=0,prev=0,origin=-400;const sight=[0,0];
 function approach(v){
  const leg=(v.stage-1)%10+1;
  if(!sector||v.t<prev){
   progress=(leg-1)/9;
   entered=prev=v.t;
  }
  if(sector!==leg){sector=leg;entered=v.t}
  const dt=Math.max(0,Math.min(.15,v.t-prev));prev=v.t;
  const u=1-Math.exp(-Math.max(0,v.t-entered)/(4+sector*1.25));
  const goal=(sector-1+u)/9;
  progress+=Math.min(.036*dt,Math.max(0,goal-progress)*(1-Math.exp(-dt*.76)));
  return realm==='home'?-1250+850*clamp(progress):-680+480*clamp(progress);
 }
 function orbit(v,travel,fall){
  const course=courses[realm];
  const free=realm==='deep';                             // nothing below, nothing ahead: she simply hangs there
  const r=-travel,glide=free?0:ease(r,119,690);
  const altitude=free?0:course?(realm==='vantaPrism'?87:47)*glide:r*(.150+.000150*r)*ease(r,0,90);
  const arc=free?0:ease(r,0,129),wide=cam.aspect>1.07;
  const pitch=Math.atan2((wide?4.5:5.1)-.68,(wide?11.2:15.5)+10);
  // Retain the objective above the rhythm target as we track down to
  // its opening. Both position and tangent join the flight camera.
  const slope=free?0:course?mix(pitch,.102+Math.atan2(altitude+4-course.aim*glide,Math.max(115,r-31)),arc):
    mix(pitch,.27+Math.atan2(altitude-165,r+985),arc);
  const bank=reduced?0:Math.sin(fall*Math.PI);
  const x=course?glide*(-35+bank*6):arc*(-112*ease(r,140,1180)+bank*11);
  cam.position.set(x,altitude+(wide?4.5:5.1),wide?11.2:15.5);
  cam.rotation.set(-slope,course?(realm==='vantaPrism'?.045:.006)*glide:.031*arc,reduced?0:(course?.018:.062)*arc+.163*bank,'YXZ');
  ship.position.set(x,altitude+.65,2.7);
  const f=Math.tan(cam.fov*Math.PI/360),d=wide?8.5:12.8;
  const k=ease(fall,0,.36),q=ease(fall,.66,1);
  const aimX=mix(v.x,width*(.43-.067*bank),k),aimY=mix(v.y,height*.726,k);
  anchor(aimX,aimY,mix(v.r*.83,Math.min(width*.174,height*.155),k),d,1-q);
  ship.rotation.set(.03-.12*arc,0,reduced?0:-.13*arc+.42*bank);
  ship.visible=!v.orb||fall>.03;
  const approach=v.kind==='drift'||v.kind==='fall';
  if(approach)response=wake.update(cam,ship,v.t,reduced,1-ease(fall,0,.24));
  animate(reduced,approach ? .68+.32*k : .5);
 }
 const coastOf=v=>clamp(v.u||0);
 function arena(v,travel,u,dock){
  const wide=cam.aspect>1.07;
  // Pull the camera away from the canopy without reversing the ascent.
  const lift=v.kind==='crown'?0:v.kind==='jump'?1:ease(dock,.50,.93);
  const rise=(realm==='home'?190:100)*ease(lift,.12,.93);
  const turn=ease(u),level=ease(u,.02,.87);
  const dolly=reduced?0:ease(dock,.69,.994);
  const z=wide?11.2:15.5;
  cam.position.set(0,(wide?4.5:5.1)+rise,z);
  const set=titans.mounted?.titan,base=v.titan?.base;
  // Raise the chin until the giant stands clear of the ground it hangs over.
  const chin=!set?0:v.kind==='dock'||v.kind==='jump'?titans.chin*(1-ease(dock,.0,.42)):titans.pitch(set,base?.[0]??.334,base?.[1]??.16,v.t);
  // out through the citadel's roof the pilot turns to the open plain, not to the wall of the tower
  cam.rotation.set(-.094*ease(lift,.34,.95)+chin,realm==='home'?1.86*ease(lift,.30,.98):0,0,'YXZ');
  if(exit&&u<1){
   cam.position.lerp(exit.eye,1-turn);
   cam.quaternion.slerp(exit.q,1-level);
  }
  ship.position.set(0,.65+rise,2.7);
  ship.rotation.set(.03,0,0);
  if(exit&&u<1){
   ship.position.lerp(exit.p,1-turn);
   ship.quaternion.slerp(exit.rotation,1-turn);
  }
  const lock=ease(u,.25,1),carry=ease(dock,.54,.76);
  anchor(mix(v.x,width*.5,carry),mix(v.y,height*.59,carry),mix(v.r*.83,Math.min(width,height)*.18,carry),z-2.7,lock);
  if(dolly){
   // Skim the glass before settling into the seat. The convex canopy
   // moves behind the dashboard instead of filling the windshield.
   focus.copy(ship.position);
   focus.y+=ship.scale.y*(.51+1.24*Math.sin(dolly*Math.PI));
   cam.position.lerp(focus,dolly);
  }
  ship.visible=(!v.orb||dock>.5)&&dolly<.84;
  if(v.kind==='boss')response=wake.tilt(ship,v.t,reduced);
  // hovering in front of a giant, the craft trails nothing
  const still=v.kind==='boss'||v.kind==='crown'?1:v.kind==='coast'?ease(coastOf(v),.55,1):v.kind==='dock'?1-ease(dock,.10,.42):0;
  animate(reduced,.28+.58*carry,0,0,still);
  landscape(travel,v.t,lift);
 }
 function outside(v){stir();guest?.away();
  // the next realm is raised while this one is still being played, a little in every pause
  if(!slow&&AFTER[realm]&&(v.stage%10>=8||v.stage%10===0))lookAhead(AFTER[realm]);

  if(live)return;
  select(v.realm||'home');renderRealm?.around?.(false);
  if(channel)channel.visible=false;
  // Clock time stays frozen during inspection. Keep just the slow,
  // cosmetic orbital movement when the pilot returns to the song.
  if(inspected){orbitOffset+=inspected;inspected=0}
  if(slow&&last&&v.kind===last.kind&&['boss','drift'].includes(v.kind)&&
    v.t>last.t&&v.t-last.t<.125&&width===v.w&&height===v.h&&Math.abs(v.x-last.x)+Math.abs(v.y-last.y)<1)return;
  resize(v.w,v.h,v.low);
  reduced=v.reduced;
  if(actor)actor.visible=false;
  const u=v.u;
  if(realm!=='home'&&realm!=='deep'&&v.kind!=='drift')titans.mount(body,realm,END);
  giant=v.titan||null;held=false;sight[0]=v.x;sight[1]=v.y;
  let travel;response=0;
  if(v.kind!=='fall'&&v.kind!=='drift'&&v.kind!=='boss')wake.hide();
  if(v.kind==='drift'){
   if((v.stage-1)%10>=6&&landed(AFTER[realm]||'deep')&&!slow)fetchWorld(nameOf(AFTER[realm])).catch(()=>{});   // the next world sets out early
   travel=v.peek===undefined?approach(v):realm==='home'?-1250+850*v.peek:-680+480*v.peek;
   orbit(v,travel,0);landscape(travel,v.t);
  }else if(v.kind==='fall'){
   // Hermite join: arrive with the 34 m/s forward speed of flight.mjs.
   travel=origin*(1-ease(u))+34*v.duration*u*u*(u-1);
   orbit(v,travel,u);landscape(travel,v.t);
  }else{
   const from=exit?.travel??RUN;
   const coast=v.kind==='coast'?u:1;
   const j=clamp((v.duration||0)*34/(END-from));
   travel=mix(from,END,clamp(ease(coast)+j*coast*(1-coast)**2));
   arena(v,travel,coast,v.kind==='dock'?u:0);
  }
  last={...v,travel,bank:response,at:performance.now()/1000};
  vantage.copy(cam);
  worn=v.power||null;drawn=v.blade||null;cut=v.ink||null;render(v.kind==='drift'||v.kind==='fall'?null:v);
 }
 // The original voyage's aperture and light trails form a depth-tested
 // curtain between the actual pilot craft and the source/destination sky.
 // They never contain a copy of a planet, a landmark, or the player ship.
 let channel,ink;
 function cross(v,o){
  wake.hide();response=0;
  const u=o.progress,wide=v.w/v.h>1.07,depth=wide?8.5:12.8;
  resize(v.w,v.h,v.low);reduced=v.reduced;
  if(!channel){
   ink=document.createElement('canvas');
   const map=new T.CanvasTexture(ink);map.colorSpace=T.SRGBColorSpace;
   map.generateMipmaps=false;map.minFilter=T.LinearFilter;
   channel=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map,toneMapped:false,transparent:true,depthWrite:false,fog:false
   }));
   channel.renderOrder=140;scene.add(channel);
  }
  const res=Math.min(1,Math.sqrt(750000/(width*height)));
  if(ink.width!==Math.round(width*res)||ink.height!==Math.round(height*res)){
   ink.width=Math.round(width*res);ink.height=Math.round(height*res);
   channel.material.map.dispose();
  }
  const c=ink.getContext('2d');
  c.setTransform(ink.width/width,0,0,ink.height/height,0,0);c.clearRect(0,0,width,height);
  let sx,sy,sr,bank;
  window.RVVoyage.launch(c,width,height,{...o,live:true,drawShip:(_,x,y,r,b)=>{sx=x;sy=y;sr=r;bank=b;}});
  const inbound=u>=(reduced?.5:.395);
  let travel;
  if(inbound){
   select(o.destination.id);
   travel=-680-(reduced?0:290*(1-ease(u,.41,.995)));
   orbit(v,travel,0);landscape(travel,v.t);
  }else{
   select(o.source.id);travel=END;
   arena(v,travel,1,1-(reduced?0:.31*ease(u,0,.29)));
  }
  const d=depth+4,h=2*d*Math.tan(cam.fov*Math.PI/360);
  channel.position.set(0,0,-d).applyQuaternion(cam.quaternion).add(cam.position);
  channel.quaternion.copy(cam.quaternion);channel.scale.set(h*cam.aspect,h,1);
  channel.visible=u<.91;
  channel.material.map.needsUpdate=true;
  const k=ease(u,.71,1);
  anchor(sx,sy,mix(Math.min(sr,Math.min(width,height)*.36),v.r*.83,k),depth);
  ship.visible=!v.orb&&u>.045;ship.rotation.set(.03-k*.12,0,reduced?0:bank-.13*k);
  animate(reduced,1-k*.5);
  last={...v,travel,bank:response,at:performance.now()/1000};vantage.copy(cam);render();
 }
 function begin(id){stir();
  select(id);if(id!=='home')titans.mount(body,id,END);giant=null;
  origin=last?.kind==='drift'?last.travel:(realm==='home'?-400:-200);
  exit=null;
  const effects=new T.Group();effects.visible=false;scene.add(effects);const hulls=armPilots().catch(()=>{});

  let travel=0;
  flight={connect,renderer,scene,cam,ship,animate,effects,gear,resize:(w,h)=>resize(w,h,!!lite),realm,terra:renderRealm?.terra||null,course:courses[realm],
   // the run is seen through the same lens as everything else
   draw(rush=0,fx=null){shine();mirror();titans.shoot(scene,{low:lite,reduced,rush,ink:fx?.ink,slow:fx?.slow},null,0,renderRealm?.optics||null)},
   // pilots, wreckage and fire are tried out while the craft still falls, not in the fight
   rehearse(){return hulls.then(()=>turn()).then(()=>flight?.effects===effects&&titans.rehearse(effects,scene,lite,{live:()=>flight?.effects===effects}))},
   active(){
    wake.hide();live=true;effects.visible=ship.visible=true;ship.scale.setScalar(1);
    return true;
   },
   advance(t){
    const now=(last?.t||0)+t;
    travel=34*t;
    landscape(travel,now);
   },
   release(){
    live=false;flight=null;gear?.hide();blade?.hide();
    exit={travel,p:ship.position.clone(),rotation:ship.quaternion.clone(),eye:cam.position.clone(),q:cam.quaternion.clone()};
    scene.remove(effects);
    effects.traverse(o=>{
     if(o.isInstancedMesh)o.dispose();
     if(!o.isSprite)o.geometry?.dispose();
     o.material?.map?.dispose();o.material?.dispose();
    });
   }
  };
  return flight;
 }
 // Only the transparent boss sprite is captured on pause. There is no picture
 // of the landscape on this plane; the entire sky remains depth-tested.
 function freezeBoss(src){
  dropBoss();
  if(titans.mounted&&giant)return;                       // already a body in this scene
  const cv=document.createElement('canvas');
  cv.width=src.width;cv.height=src.height;
  cv.getContext('2d').drawImage(src,0,0);
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
  const size=2*33*Math.tan(cam.fov*Math.PI/360);
  actor=new T.Mesh(new T.PlaneGeometry(size*cam.aspect,size),new T.MeshBasicMaterial({
   map,transparent:true,depthWrite:false,toneMapped:false,fog:false
  }));
  actor.position.set(0,0,-33).applyQuaternion(vantage.quaternion).add(vantage.position);
  actor.quaternion.copy(vantage.quaternion);
  scene.add(actor);
 }
 function dropBoss(){
  if(!actor)return;
  scene.remove(actor);actor.material.map.dispose();actor.material.dispose();actor.geometry.dispose();
  actor=null;
 }
 // Someone may come to the window. He is built only when it is nearly time, and tried out before he is seen.
 let guest=null,asked=false;
 function invite(){
  if(asked)return;asked=true;
  import('../titans/scout.mjs').then(async m=>{const g=await m.createScout({renderer,low:!!lite});g.away();g.craft.visible=true;await titans.rehearse(g.craft,scene,lite);g.away();if(!asked){g.dispose();return}scene.add(g.craft);guest=g})
   .catch(e=>{console.warn('Nobody came.',e)});
 }
 function farewell(){asked=false;if(!guest)return;guest.craft.removeFromParent();guest.dispose();guest=null}
 function seat(w,h,yaw,pitch,t,mode,visit=null){
  if(guest&&!visit)guest.away();
  if(live)return;if(!last){if(titans.seat(w,h,yaw,pitch,mode==='pause')){opacity(1);if(layer.hidden)layer.hidden=false}return}
  resize(w,h,last.low);
  cam.position.copy(vantage.position);
  cam.quaternion.copy(vantage.quaternion);
  if(mode==='pause'){
   cam.getWorldDirection(dir);
   cam.position.addScaledVector(dir,.7);
  }
  const up=clamp(-pitch),slope=vantage.rotation.x;
  cam.rotation.set(slope*(1-up)-pitch*Math.PI/2,vantage.rotation.y-yaw*Math.PI*.5,vantage.rotation.z*(1-up),'YXZ');
  ship.visible=false;
  if(actor)actor.visible=mode==='pause'&&last.kind==='boss';
  const age=Math.max(0,performance.now()/1000-last.at);
  inspected=reduced?0:age;held=true;renderRealm?.around?.(true);giant=last.titan||null;
  landscape(last.travel,last.t+age,last.kind==='dock'?1:0);
  if(visit&&guest){cam.updateMatrixWorld();guest.visit(cam,visit)}
  render();
 }
 function opacity(k){const v=k>=1?'':k.toFixed(3);if(layer.style.opacity!==v)layer.style.opacity=v}
 function hide(){
  guest?.away();if(!live){layer.hidden=true;opacity(1)}
 }
 function reset(){
  wake.hide();farewell();
  select('home');titans.reset();if(channel)channel.visible=false;orbitOffset=inspected=0;sector=0;last=exit=null;dropBoss();hide();
 }
 titans=createDirector({renderer,cam,resize,saucer:createSaucer,rig,slow});titans.reflect=(s,r)=>mirror(r,s);onArrival((g,live)=>titans.rehearse(g,scene,lite,{live,glass:g.userData.glass}));
 // A boss outside the campaign route: the same lens, craft and light rig.
 function duel(v){stir();
  if(live)return false;
  wake.hide();if(!titans.duel(v))return false;
  last=null;if(layer.hidden)layer.hidden=false;return true;
 }
 // The road to that boss: its world, seen from further out.
 function vista(v){stir();
  if(live)return false;
  wake.hide();if(!titans.vista(v))return false;if(realm)select('');                       // the campaign's worlds can go
  last=null;if(layer.hidden)layer.hidden=false;return true;
 }
 // The same craft for every sky that is painted on the game canvas: secret
 // realms, sectors past 50 and daily runs. One portrait, taken here at start
 // and again when another finish is put on.
 let portrait=null;
 function sit(){
  const W=390,H=844,R=100,X=195,Y=544,w=2.5*R,h=1.7*R,px=768,py=Math.round(px*h/w);
  const eye=new T.PerspectiveCamera(61,W/H,.35,100),half=Math.tan(61*Math.PI/360),d=12.8,set=new T.Scene();
  const {ship:model,animate:lamp}=createSaucer(),{body:skin,glow:trace}=model.userData,paint=[];skin.traverse(o=>{if(o.material)paint.push(o.material)});
  eye.setViewOffset(W,H,X-w/2,Y-h/2,w,h);
  model.position.set(0,(1-Y/H*2)*half*d,-d);model.rotation.set(.03,0,0);model.scale.setScalar(R*d*2*half/(H*1.59));
  const look=finishNow(),core=coreNow();model.userData.dry=true;lamp(false,.42);set.add(model);      // Tempest's steam is drawn live, over the picture
  const shot=new T.WebGLRenderTarget(px,py,{samples:4,generateMipmaps:false});
  shot.isXRRenderTarget=true;shot.texture.internalFormat='RGBA8';shot.texture.colorSpace=T.SRGBColorSpace;
  const was=renderer.getClearAlpha(),raw=new Uint8Array(px*py*4);
  const take=()=>{
   renderer.setRenderTarget(shot);renderer.setClearAlpha(0);renderer.clear();renderer.render(set,eye);
   renderer.readRenderTargetPixels(shot,0,0,px,py,raw);
   const c=document.createElement('canvas');c.width=px;c.height=py;
   const g=c.getContext('2d'),img=g.createImageData(px,py);
   for(let y=0;y<py;y++)for(let x=0;x<px;x++){
    const i=4*((py-1-y)*px+x),o=4*(y*px+x),a=raw[i+3];
    if(trace.visible){const m=Math.max(raw[i],raw[i+1],raw[i+2]);img.data[o+3]=m;if(m)for(let k=0;k<3;k++)img.data[o+k]=raw[i+k]*255/m}
    else{img.data[o+3]=a;if(a)for(let k=0;k<3;k++)img.data[o+k]=Math.min(255,raw[i+k]*255/a)}
   }
   g.putImageData(img,0,0);return c;
  };
  trace.visible=false;const hull=take();
  trace.visible=true;for(const m of paint)m.colorWrite=false;const lights=take();lamp(false,.42,0,0,1);const lamps=take();for(const m of paint)m.colorWrite=true;
  renderer.setRenderTarget(null);renderer.setClearAlpha(was);
  shot.dispose();
  return {hull,lights,lamps,w:w/R,h:h/R,look,core};
 }
 function likeness(){
  const now=finishNow(),core=coreNow();
  if(portrait&&(portrait.look!==now||portrait.core!==core))try{portrait=sit()}catch{portrait.look=now;portrait.core=core}
  return portrait;
 }
 // The ships in the colours of the core that is loaded, for their cards: one small still each.
 const cards=new Map();
 function card(look){
  const core=coreNow(),name=look+(core||'');if(cards.has(name))return cards.get(name);if(cards.size>14)cards.clear();
  const px=420,py=250,set=new T.Scene(),eye=new T.PerspectiveCamera(19,px/py,.1,30),{ship:model,animate:lamp}=createSaucer(),shot=new T.WebGLRenderTarget(px,py,{samples:4,generateMipmaps:false}),was=renderer.getClearAlpha(),raw=new Uint8Array(px*py*4);
  shot.isXRRenderTarget=true;shot.texture.internalFormat='RGBA8';shot.texture.colorSpace=T.SRGBColorSpace;
  eye.position.set(-.9,2.05,6.1);eye.lookAt(0,.10,0);model.rotation.set(.03,0,.07);model.userData.dry=true;if(look===TEMPEST)model.scale.setScalar(.84);dress(look,core);lamp(look!==TEMPEST,.4,0,0,1);model.userData.glow.visible=look===TEMPEST;set.add(model);
  try{renderer.setRenderTarget(shot);renderer.setClearAlpha(0);renderer.clear();renderer.render(set,eye);renderer.readRenderTargetPixels(shot,0,0,px,py,raw)}
  finally{renderer.setRenderTarget(null);renderer.setClearAlpha(was);dress();shot.dispose()}
  const c=document.createElement('canvas');c.width=px;c.height=py;const g=c.getContext('2d'),img=g.createImageData(px,py),row=px*4;
  for(let y=0;y<py;y++)img.data.set(raw.subarray((py-1-y)*row,(py-y)*row),y*row);
  for(let i=0;i<img.data.length;i+=4){const a=img.data[i+3];if(a&&a<255)for(let k=0;k<3;k++)img.data[i+k]=Math.min(255,img.data[i+k]*255/a)}
  g.putImageData(img,0,0);cards.set(name,c);return c;
 }
 try{portrait=sit()}catch(e){console.warn('The craft keeps its painted hull.',e)}
 const trophies=createTrophies(renderer,{slow});
 gear=titans.gear=createGear({renderer,slow,rehearse:g=>titans.rehearse(g,scene,lite)});
 blade=titans.blade=createBlade({renderer,slow,rehearse:g=>titans.rehearse(g,scene,lite)});
 // Preflight the first shaders before the music starts. Use a tiny hidden
 // viewport, so cold shader compilation cannot stall the first note.
 resize(48,84,true);dials.plain=slow;select('home');for(const o of scene.children)if(o!==body)titans.rehearse(o,scene,lite).catch(()=>{});
 cam.position.set(0,460,15.5);cam.rotation.x=-.32;
 ship.position.set(0,453,2.7);
 landscape(-1060,0);
 wake.update(cam,ship,0,false,1);
 renderer.render(scene,cam);
 wake.hide();
 // Graphics settings: a lighter world, a thinner air.
 function detail(light,parts){dials.parts=parts;if(dials.lite===light)return;dials.lite=light;if(ahead){strike(ahead.body,ahead.frame);ahead=null}if(!live&&realm&&!last){const r=realm;select('');select(r)}else renderRealm?.terra?.set(light||!!lite)}
 return {pulse:wake.pulse,stir,tempo,fit:(w,h,low)=>{if(!live)resize(w,h,low)},whole:()=>renderRealm?.world.done,lookAhead,get up(){return !!renderRealm?.world.ready||!!renderRealm?.world.failed},effort,detail,slow,titans,get portrait(){return likeness()},card,trophies,gear,blade,duel,vista,opacity,outside,begin,seat,cross,freezeBoss,dropBoss,hide,reset,invite,get guest(){return guest},get realm(){return realm},
  get ready(){return !renderer.getContext().isContextLost()},
  get pose(){return last},get hall(){return !live&&!last&&titans.seated},get flight(){return flight},end:END,get travel(){return exit?.travel||0}};
}
// Ask on a spare canvas first. A browser without WebGL 2 is a supported way to
// play, on the flat artwork, so it should not start by logging errors.
// Some browsers hide the name of a software renderer, so it is also asked to do
// a little work: a real graphics chip needs a few milliseconds for it, a processor alone thirty or more.
function measure(gl){
 const make=(type,text)=>{const o=gl.createShader(type);gl.shaderSource(o,'#version 300 es\n'+text);gl.compileShader(o);return o},q=gl.createProgram();
 gl.attachShader(q,make(gl.VERTEX_SHADER,'void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'));
 gl.attachShader(q,make(gl.FRAGMENT_SHADER,'precision highp float;uniform float k;out vec4 o;void main(){vec2 p=gl_FragCoord.xy*.01+k;float s=0.;for(int i=0;i<96;i++){s+=sin(p.x*1.7+s)*cos(p.y*1.3-s);p=p*1.01+.03;}o=vec4(fract(s));}'));
 gl.linkProgram(q);gl.useProgram(q);const u=gl.getUniformLocation(q,'k'),px=new Uint8Array(4);
 const time=(size,k)=>{const t=performance.now();gl.viewport(0,0,size,size);gl.uniform1f(u,k);gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-t};
 time(8,.5);let small=1e9,best=1e9;                                  // the first one also builds the program
 for(let i=0;i<4;i++){small=Math.min(small,time(8,i));const cost=time(512,i+.5)-small;best=Math.min(best,cost);if(best<8||cost>70)break}
 return best;
}
let effort=0;
const capable=(()=>{try{
 const c=document.createElement('canvas');c.width=c.height=512;const gl=c.getContext('webgl2');if(!gl)return false;
 effort=measure(gl);gl.getExtension('WEBGL_lose_context')?.loseContext();return true;
}catch{return false}})();
if(!capable)layer.remove();
else try{
 {const d=window.RVGraphics?.dials?.();if(d){dials.lite=d.world==='light';dials.parts=d.parts}}
 window.RVCubex=create();window.dispatchEvent(new Event('rv3d'));
}catch(e){
 console.warn('The 3D lunar flight requires WebGL 2.',e);layer.remove();
}

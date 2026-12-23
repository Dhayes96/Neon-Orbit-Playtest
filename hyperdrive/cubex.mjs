// The Foundry. One renderer, one terrain, one player model. The child flight
// controller borrows these objects for combat and returns the final pose.
// Game seconds drive approach distance. Travel never depends on note accuracy.
import * as T from './vendor/three.module.min.js';
import {courses,createRealm} from './orbits.mjs';
import {connect} from './run.mjs';
import {createLuna} from './luna.mjs';
import {createTraining} from './training.mjs';
import {createQuarry} from './quarry.mjs';
import {slipstream,tapBank} from './slipstream.mjs';
import {createSaucer} from './saucer.mjs';
import {createDirector} from '../titans/stage.mjs';
import {createTrophies} from '../titans/trophies.mjs';

const clamp=x=>Math.min(1,Math.max(0,x)),mix=(a,b,x)=>a+(b-a)*x;
const ease=(x,a=0,b=1)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
// Canvas-only fights and the 3D ship share a single timed impulse.
const rhythmBank=window.RVTapBank=tapBank();
const game=document.getElementById('game');
const layer=document.createElement('canvas');
layer.id='rvFoundry';layer.hidden=true;layer.setAttribute('aria-hidden','true');
layer.style.cssText='position:fixed;left:0;top:0;pointer-events:none';
game.before(layer);

function create(){
 const renderer=new T.WebGLRenderer({canvas:layer,antialias:false,powerPreference:'high-performance'});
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
 let titans=null,giant=null,held=false,gloom=0;
 const home=new T.Group();scene.add(home);let body=home,realm='home',renderRealm=null;
 const luna=createLuna(body),quarry=createQuarry(body),training=createTraining(body);
 const {ship,animate}=createSaucer();scene.add(ship);
 const wake=slipstream(scene,rhythmBank);let response=0;
 let orbitOffset=0,inspected=0;
 let width,height,lite,grain,reduced=false,live=false,actor=null,flight=null,last=null,exit=null;
 const dir=new T.Vector3(),ndc=new T.Vector3(),focus=new T.Vector3();
 const vantage=new T.PerspectiveCamera();
 const slow=/SwiftShader|llvmpipe/i.test((()=>{
  const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
  return info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'';
 })());
 function resize(w,h,low){
  const fine=titans?.grain??1;
  if(width===w&&height===h&&lite===low&&grain===fine)return;
  width=w;height=h;lite=low;grain=fine;
  cam.aspect=w/h;cam.fov=w/h>1.07?53:61;cam.updateProjectionMatrix();
  const dpr=Math.min(devicePixelRatio||1,low?1:1.55,Math.sqrt((slow?170000:low?510000:1060000)*fine/(w*h)));
  renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false);
  layer.style.width=w+'px';layer.style.height=h+'px';
 }
 const fogDay=new T.Color(0x657991),fogRoom=new T.Color(0x1e354d);
 // The Home rig stays warm on retries. Only one additional destination is
 // resident. Dispose its geometry and textures under the opaque jump tunnel.
 function select(id){
  if(id===realm)return;
  titans?.unmount();giant=null;gloom=0;
  if(body!==home){
   scene.remove(body);
   const resources=new Set();
   body.traverse(o=>{
    if(o.isInstancedMesh)resources.add(o);
    if(o.geometry)resources.add(o.geometry);
    if(!o.material)return;
    for(const m of [o.material].flat()){
     resources.add(m);
     for(const a of Object.values(m))if(a?.isTexture)resources.add(a);
     for(const a of Object.values(m.uniforms||{}))if(a.value?.isTexture)resources.add(a.value);
    }
   });
   resources.forEach(a=>a.dispose());
  }
  home.visible=id==='home';
  body=home;renderRealm=null;
  if(id!=='home'){
   body=new T.Group();scene.add(body);renderRealm=createRealm(body,id);
  }
  realm=id;
  sector=0;exit=null;last=null;dropBoss();
  titans?.prepare(id,!!lite);
 }
 function landscape(travel,t,lift=0){
  body.position.z=travel;
  if(renderRealm){
   renderRealm(travel,t+orbitOffset,reduced,lift,scene.fog);rig.rest();
   gloom=titans.campaign({t:t+orbitOffset,reduced,titan:giant,held,w:width,h:height,x:sight[0],y:sight[1]},travel,1);
   const set=titans.mounted?.titan;
   if(set){titans.light(set,gloom);titans.atmosphere(scene.fog,set,gloom)}
   return;
  }
  rig.rest();gloom=0;
  const room=ease(travel,550,727);
  const haze=ease(travel,-155,27)*(1-ease(lift,.12,.32));
  scene.fog.density=mix(.000124,mix(.0092,.005,room),haze);
  scene.fog.color.copy(fogDay).lerp(fogRoom,room);
  luna(travel,t+orbitOffset,reduced,lift);quarry(travel,t,reduced);training(travel,t,reduced,lift);
 }
 function render(v){
  const set=titans?.mounted?.titan;
  if(set&&v&&gloom>0)titans.shoot(scene,{low:v.low,reduced:v.reduced,titan:v.titan},set,gloom);
  else renderer.render(scene,cam);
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
  const r=-travel,glide=ease(r,119,690);
  const altitude=course?(realm==='vantaPrism'?87:47)*glide:r*(.244+.000176*r)*ease(r,0,70);
  const arc=ease(r,0,129),wide=cam.aspect>1.07;
  const pitch=Math.atan2((wide?4.5:5.1)-.68,(wide?11.2:15.5)+10);
  // Retain the objective above the rhythm target as we track down to
  // its opening. Both position and tangent join the flight camera.
  const slope=course?mix(pitch,.102+Math.atan2(altitude+4-course.aim*glide,Math.max(115,r-31)),arc):
    mix(pitch,.284+.086*clamp(r/1250),arc);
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
 function arena(v,travel,u,dock){
  const wide=cam.aspect>1.07;
  // Pull the camera away from the canopy without reversing the ascent.
  const lift=v.kind==='crown'?0:v.kind==='jump'?1:ease(dock,.50,.93);
  const rise=(realm==='home'?307:100)*ease(lift,.12,.93);
  const turn=ease(u),level=ease(u,.02,.87);
  const dolly=reduced?0:ease(dock,.69,.994);
  const z=wide?11.2:15.5;
  cam.position.set(0,(wide?4.5:5.1)+rise,z);
  const set=titans.mounted?.titan,base=v.titan?.base;
  // Raise the chin until the giant stands clear of the ground it hangs over.
  const chin=!set?0:v.kind==='dock'||v.kind==='jump'?titans.chin*(1-ease(dock,.0,.42)):titans.pitch(set,base?.[0]??.334,base?.[1]??.16,v.t);
  cam.rotation.set(-.094*ease(lift,.34,.95)+chin,0,0,'YXZ');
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
  animate(reduced,.28+.58*carry);
  landscape(travel,v.t,lift);
 }
 function outside(v){
  if(live)return;
  select(v.realm||'home');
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
  if(realm!=='home'&&v.kind!=='drift')titans.mount(body,realm,765);
  giant=v.titan||null;held=false;sight[0]=v.x;sight[1]=v.y;
  let travel;response=0;
  if(v.kind!=='fall'&&v.kind!=='drift'&&v.kind!=='boss')wake.hide();
  if(v.kind==='drift'){
   travel=approach(v);
   orbit(v,travel,0);landscape(travel,v.t);
  }else if(v.kind==='fall'){
   // Hermite join: arrive with the 34 m/s forward speed of flight.mjs.
   travel=origin*(1-ease(u))+34*v.duration*u*u*(u-1);
   orbit(v,travel,u);landscape(travel,v.t);
  }else{
   const from=exit?.travel??680;
   const coast=v.kind==='coast'?u:1;
   const j=clamp((v.duration||0)*34/(765-from));
   travel=mix(from,765,clamp(ease(coast)+j*coast*(1-coast)**2));
   arena(v,travel,coast,v.kind==='dock'?u:0);
  }
  last={...v,travel,bank:response,at:performance.now()/1000};
  vantage.copy(cam);
  render(v.kind==='drift'||v.kind==='fall'?null:v);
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
   select(o.source.id);travel=765;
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
 function begin(id){
  select(id);if(id!=='home')titans.mount(body,id,765);giant=null;
  origin=last?.kind==='drift'?last.travel:(realm==='home'?-400:-200);
  exit=null;
  const effects=new T.Group();effects.visible=false;scene.add(effects);

  let travel=0;
  flight={connect,renderer,scene,cam,ship,animate,effects,resize,realm,course:courses[realm],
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
    live=false;flight=null;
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
 function seat(w,h,yaw,pitch,t,mode){
  if(!last||live)return;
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
  inspected=reduced?0:age;held=true;giant=last.titan||null;
  landscape(last.travel,last.t+age,last.kind==='dock'?1:0);
  render();
 }
 function opacity(k){const v=k>=1?'':k.toFixed(3);if(layer.style.opacity!==v)layer.style.opacity=v}
 function hide(){
  if(!live){layer.hidden=true;opacity(1)}
 }
 function reset(){
  wake.hide();
  select('home');titans.reset();if(channel)channel.visible=false;orbitOffset=inspected=0;sector=0;last=exit=null;dropBoss();hide();
 }
 titans=createDirector({renderer,cam,resize,saucer:createSaucer,rig,slow});
 // A boss outside the campaign route: the same lens, craft and light rig.
 function duel(v){
  if(live)return false;
  wake.hide();if(!titans.duel(v))return false;
  last=null;if(layer.hidden)layer.hidden=false;return true;
 }
 // The same craft for every sky that is painted on the game canvas: secret
 // realms, sectors past 50 and daily runs. One portrait, taken here at start.
 let portrait=null;
 function sit(){
  const W=390,H=844,R=100,X=195,Y=544,w=2.5*R,h=1.7*R,px=768,py=Math.round(px*h/w);
  const eye=new T.PerspectiveCamera(61,W/H,.35,100),half=Math.tan(61*Math.PI/360),d=12.8,set=new T.Scene();
  const {ship:model,animate:lamp}=createSaucer(),[skin,trace]=model.children;
  eye.setViewOffset(W,H,X-w/2,Y-h/2,w,h);
  model.position.set(0,(1-Y/H*2)*half*d,-d);model.rotation.set(.03,0,0);model.scale.setScalar(R*d*2*half/(H*1.59));
  lamp(false,.42);set.add(model);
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
  trace.visible=true;skin.material.colorWrite=false;const lights=take();
  renderer.setRenderTarget(null);renderer.setClearAlpha(was);
  shot.dispose();skin.geometry.dispose();skin.material.uniforms.finish.value.dispose();skin.material.dispose();trace.geometry.dispose();trace.material.dispose();
  return {hull,lights,w:w/R,h:h/R};
 }
 try{portrait=sit()}catch(e){console.warn('The craft keeps its painted hull.',e)}
 const trophies=createTrophies(renderer,{slow});
 // Preflight the first shaders before the music starts. Use a tiny hidden
 // viewport, so cold shader compilation cannot stall the first note.
 resize(48,84,true);
 cam.position.set(0,460,15.5);cam.rotation.x=-.32;
 ship.position.set(0,453,2.7);
 landscape(-1060,0);
 wake.update(cam,ship,0,false,1);
 renderer.render(scene,cam);
 wake.hide();
 return {pulse:wake.pulse,slow,titans,portrait,trophies,duel,opacity,outside,begin,seat,cross,freezeBoss,dropBoss,hide,reset,get realm(){return realm},
  get ready(){return !renderer.getContext().isContextLost()},
  get pose(){return last},get flight(){return flight},get travel(){return exit?.travel||0}};
}
// Ask on a spare canvas first. A browser without WebGL 2 is a supported way to
// play, on the flat artwork, so it should not start by logging errors.
const capable=(()=>{try{
 const gl=document.createElement('canvas').getContext('webgl2');gl?.getExtension('WEBGL_lose_context')?.loseContext();return !!gl;
}catch{return false}})();
if(!capable)layer.remove();
else try{
 window.RVCubex=create();
}catch(e){
 console.warn('The 3D lunar flight requires WebGL 2.',e);layer.remove();
}

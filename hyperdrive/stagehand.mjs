// Everything that has to be built, unpacked or sent to the graphics chip goes through here, a little at a time,
// in the pause after a frame has been drawn. The game says how much of a pause there is: next to nothing while
// rings are in play, most of a frame behind a curtain.
import * as T from './vendor/three.module.min.js';
export const tempo={song:false,curtain:false};
const slice=()=>tempo.curtain?22:tempo.song?3.5:9,load=()=>tempo.curtain?12e6:tempo.song?6e5:3e6;
const page=typeof document!=='undefined'&&typeof requestAnimationFrame==='function';
let until=0,sent=0,turnNo=0;
// the next pause: after a drawn frame, or after a moment if nothing is being drawn
const beat=()=>new Promise(go=>{if(!page){setTimeout(go,0);return}let done=false;const once=()=>{if(!done){done=true;go()}};if(!document.hidden)requestAnimationFrame(()=>setTimeout(once,0));setTimeout(once,document.hidden?0:120)});
export async function turn(bytes=0){
 sent+=bytes;
 while(performance.now()>=until||sent>load()){const n=turnNo;await beat();if(turnNo===n){turnNo++;until=performance.now()+slice();sent=0}}
}
export const nap=ms=>new Promise(go=>setTimeout(go,ms));

// What a picture weighs once it is on the chip.
const weight=t=>{const i=t.image;return i?(i.width||0)*(i.height||0)*4:0};
const flat=m=>[m].flat().filter(Boolean);
function pictures(m,out){
 for(const v of Object.values(m))if(v?.isTexture)out.add(v);
 for(const u of Object.values(m.uniforms||{})){const v=u?.value;if(v?.isTexture)out.add(v);else if(Array.isArray(v))for(const w of v)if(w?.isTexture)out.add(w)}
}
// A stand-in that asks for exactly the same shader as the real thing.
function double(o,m){
 let d;
 if(o.isInstancedMesh){d=new T.InstancedMesh(o.geometry,m,1);if(o.instanceColor)d.setColorAt(0,new T.Color(1,1,1))}
 else if(o.isSprite)d=new T.Sprite(m);
 else if(o.isPoints)d=new T.Points(o.geometry,m);
 else if(o.isLineSegments)d=new T.LineSegments(o.geometry,m);
 else if(o.isLine)d=new T.Line(o.geometry,m);
 else d=new T.Mesh(o.geometry,m);
 d.frustumCulled=false;d.receiveShadow=o.receiveShadow;d.castShadow=o.castShadow;return d;
}
export function createStagehand({renderer,cam,rig}){
 const done=new WeakSet(),shown=new WeakMap(),wing=new T.Scene();
 for(const l of[rig.hemi,...rig.lamps||[]])if(l?.clone)wing.add(l.clone());
 const targets=new Map();
 // The surface it will be drawn on decides part of the shader, and on a phone part of the pipeline behind it.
 function surface(kind,samples){
  const key=kind+samples;let t=targets.get(key);if(t)return t;
  if(kind==='glass')t=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:false,samples:0});
  else{t=new T.WebGLRenderTarget(4,4,{depthBuffer:true,generateMipmaps:false,samples});t.isXRRenderTarget=true;t.texture.internalFormat='RGBA8';t.texture.colorSpace=T.SRGBColorSpace}
  targets.set(key,t);return t;
 }
 const on=(target,f)=>{const was=renderer.getRenderTarget(),auto=renderer.autoClear;try{renderer.setRenderTarget(target);return f()}finally{renderer.autoClear=auto;renderer.setRenderTarget(was)}};
 // Send up everything under `root` and draw each thing once, one triangle of it, where nobody can see.
 // Resolves when the whole of it can appear in a single ordinary frame.
 // One thing at a time: whatever asks the driver a question has to wait for everything already on its desk.
 let line=Promise.resolve();
 const settle=(...o)=>line=line.then(()=>raiseUp(...o),()=>raiseUp(...o));
 async function raiseUp(root,scene,{samples=4,glass=false,live=()=>true,skip=null}={}){
  const things=[],pics=new Set();
  (function walk(o){if(skip?.(o))return;if(o.material&&(o.geometry||o.isSprite)){things.push(o);for(const m of flat(o.material))pictures(m,pics)}for(const c of o.children)walk(c)})(root);
  await Promise.all([...pics].map(t=>t.userData?.done).filter(Boolean));
  if(!live())return false;
  // pictures, one at a time
  for(const t of pics){
   if(t.isRenderTargetTexture||!t.image||!t.version||shown.get(t)===t.version)continue;
   await turn();if(!live())return false;
   try{t.image.data;renderer.initTexture(t);shown.set(t,t.version)}catch{}
   await turn(weight(t));
  }
  // shaders: asked for one by one, built by the driver on its own time
  const kinds=new Map(),wants=glass?['lens','glass']:['lens'];
  for(const o of things)for(const m of flat(o.material)){
   const g=o.geometry,k=[m.uuid,m.version,o.isInstancedMesh?1+!!o.instanceColor:0,o.isPoints?1:o.isLineSegments?2:o.isLine?3:0,o.receiveShadow?1:0,g?Object.keys(g.attributes).join():''].join('|');
   if(!kinds.has(k))kinds.set(k,[o,m]);
  }
  for(const [k,[o,m]]of kinds)for(const w of wants){
   await turn();if(!live())return false;
   const g=new T.Group();g.add(double(o,m));
   try{on(surface(w,samples),()=>renderer.compile(g,cam,scene))}catch{}
  }
  await nap(0);for(let i=0;i<900&&renderer.info.programs.some(p=>p.isReady&&!p.isReady());i++){await nap(10);if(!live())return false}
  // one triangle of everything
  wing.fog=scene.fog;wing.environment=scene.environment;const seen=new Set();
  for(const o of things)for(const m of flat(o.material)){
   const g=o.geometry,k=m.uuid+(o.isInstancedMesh?'i':'')+(o.isPoints?'p':'');
   if((!g||done.has(g))&&seen.has(k))continue;
   let bytes=0;if(g&&!done.has(g)){for(const a of Object.values(g.attributes))bytes+=a.array?.byteLength||a.data?.array.byteLength||0;bytes+=g.index?.array.byteLength||0}
   await turn(bytes);if(!live())return false;
   const d=double(o,m),range=g&&{...g.drawRange};wing.add(d);
   try{if(g&&!o.isSprite)g.setDrawRange(0,Math.min(3,range.count));for(const w of seen.has(k)?['lens']:wants)on(surface(w,samples),()=>renderer.render(wing,cam))}catch{}
   if(g&&!o.isSprite)g.setDrawRange(range.start,range.count);
   wing.remove(d);if(d.isInstancedMesh)d.dispose();if(g)done.add(g);seen.add(k);
  }
  return live();
 }
 return {settle};
}
// Waiting for shaders, as three.js does it, but a material that was thrown away in the meantime is not waited for:
// there it raises an error on a timer and the wait never ends, and with it everything queued behind it.
export function patient(renderer){
 renderer.compileAsync=(scene,cam,target=null)=>{
  const left=renderer.compile(scene,cam,target),{properties,extensions}=renderer;
  return new Promise(ready=>{const look=()=>{for(const m of [...left]){const p=properties.get(m).currentProgram;if(!p||p.isReady())left.delete(m)}if(left.size)setTimeout(look,10);else ready(scene)};
   if(extensions.get('KHR_parallel_shader_compile')!==null)look();else setTimeout(look,10)});
 };return renderer;
}

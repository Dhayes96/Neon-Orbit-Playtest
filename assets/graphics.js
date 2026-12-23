/* Rhythm Void | Graphics settings. One preset, and the dials behind it.
   Reads the save the main game owns; hands plain numbers to the 3D stage.
   Nothing here touches a note, a clock or a score. */
function createGraphics(){
  'use strict';
  const $=id=>document.getElementById(id);
  // res: share of the sharpest sensible picture. mirror: size of the reflected one. parts: how much is in the air.
  const PRESETS={
    low:   {res:.7, aa:0,world:'light',mirror:0,  glow:70, parts:.4, blur:false,shafts:false},
    medium:{res:.8, aa:2,world:'light',mirror:0,  glow:90, parts:.7, blur:false,shafts:true},
    high:  {res:1,  aa:4,world:'full', mirror:.5, glow:100,parts:1,  blur:true, shafts:true},
    ultra: {res:1.5,aa:4,world:'full', mirror:.75,glow:110,parts:1.5,blur:true, shafts:true}
  };
  const SAY={
    auto:'Picks what suits your device and eases off by itself if the game ever runs behind the music.',
    low:'The simplest picture: a plain backdrop, few particles. For older phones, or if the game stutters.',
    medium:'The full worlds with lighter detail. No reflections. Kind to batteries.',
    high:'Everything on: reflections, light shafts, motion blur.',
    ultra:'The sharpest picture, full reflections and the thickest air. For recent tablets, phones and PCs.',
    custom:'Your own mix.'
  };
  // A first guess, before anything has been measured.
  const weak=()=>{const m=navigator.deviceMemory||8,c=navigator.hardwareConcurrency||8;return m<=3||c<=3;};
  const s=()=>save.settings;
  function state(){
    const q=s();let g=q.gfx;
    if(!g||typeof g!=='object'||!(g.preset in SAY))g=q.gfx={preset:q.lowGraphics===true?'low':q.spaceQuality==='ultra'?'ultra':q.spaceQuality==='lite'?'medium':'auto'};
    return g;
  }
  // on a phone-sized screen the lighter worlds look the same and leave more room for the music
  const small=()=>Math.min(window.innerWidth||999,window.innerHeight||999)<500;
  function base(p){if(p!=='auto'&&p!=='custom')return PRESETS[p];return weak()?PRESETS.medium:small()?{...PRESETS.high,world:'light'}:PRESETS.high;}
  function dials(){
    const g=state(),d={...base(g.from||g.preset),...(g.preset==='custom'?g.own:null)};
    if(s().lowGraphics===true)Object.assign(d,PRESETS.low);
    return d;
  }
  // The older switches the rest of the game reads follow the preset.
  function settle(){
    const g=state(),p=g.preset==='custom'?g.from||'high':g.preset,q=s();
    if(p==='low')q.lowGraphics=true;else if(p==='auto')delete q.lowGraphics;else q.lowGraphics=false;
    q.spaceQuality=p==='ultra'?'ultra':p==='low'?'lite':'high';
    q.spaceCosmos=p!=='low';q.environmentDetail=p==='low'?'low':'full';
  }
  function apply(){
    const d=dials(),c=window.RVCubex;if(!c?.titans)return;
    Object.assign(c.titans.fx,{aa:d.aa,glow:d.glow/100,shafts:d.shafts,rush:d.blur,mirror:d.mirror>0,mirrorScale:d.mirror||.5,pixels:Math.round(2200000*d.res*d.res),dpr:d.res>1?3:2});
    c.detail?.(d.world==='light',d.parts);
  }
  const chirp=()=>{persist();tone(620,.05,'triangle',.04);buzz(12);};
  function pick(p){const g=state();g.preset=p;delete g.own;delete g.from;settle();apply();chirp();refreshSettings();}
  function tune(key,value){
    const g=state(),now=dials();if(g.preset!=='custom'){g.from=g.preset==='low'?'medium':g.preset;g.preset='custom';g.own=now;}
    g.own={...now,...g.own,[key]:value};settle();apply();chirp();refreshSettings();
  }
  const segs={gfxRes:['res',Number],gfxAA:['aa',Number],gfxWorld:['world',String],gfxMirror:['mirror',Number],gfxParts:['parts',Number]};
  function wire(){
    if(!s().gfx&&s().spaceQuality==='lite'&&s().lowGraphics!==true){state();settle();}   // the old Lite choice becomes Medium
    document.querySelectorAll('#gfxSeg button').forEach(b=>b.addEventListener('click',()=>pick(b.dataset.g)));
    for(const [id,[key,to]]of Object.entries(segs))document.querySelectorAll('#'+id+' button').forEach(b=>b.addEventListener('click',()=>tune(key,to(b.dataset.v))));
    for(const [id,key]of[['gfxBlur','blur'],['gfxShafts','shafts']])$(id)?.addEventListener('change',e=>tune(key,e.target.checked));
    $('gfxGlow')?.addEventListener('input',e=>{$('gfxGlowLabel').textContent=e.target.value+'%';});
    $('gfxGlow')?.addEventListener('change',e=>tune('glow',+e.target.value));
    $('shakeToggle')?.addEventListener('change',e=>{s().shake=e.target.checked;chirp();});
    $('fpsToggle')?.addEventListener('change',e=>{s().showFps=e.target.checked;chirp();counter();});
    window.addEventListener('rv3d',apply);apply();counter();
  }
  function refresh(){
    const g=state(),d=dials(),on=(id,v)=>document.querySelectorAll('#'+id+' button').forEach(b=>{const k=b.dataset.v??b.dataset.g;b.classList.toggle('on',String(k)===String(v));b.setAttribute('aria-pressed',String(k)===String(v));});
    // a machine without a graphics chip drops to the plain picture on its own; say so
    const plain=!!SpaceFX.low&&g.preset!=='low';
    on('gfxSeg',g.preset);const say=$('gfxDesc');if(say)say.textContent=plain?'This device has no graphics chip the game can use, so it shows the plain picture.':SAY[g.preset];
    const near=(key,v)=>[...document.querySelectorAll('#'+key+' button')].map(b=>+b.dataset.v).sort((a,b)=>Math.abs(a-v)-Math.abs(b-v))[0];
    on('gfxRes',near('gfxRes',d.res));on('gfxAA',d.aa);on('gfxWorld',d.world);on('gfxMirror',near('gfxMirror',d.mirror));on('gfxParts',near('gfxParts',d.parts));
    const set=(id,v)=>{const e=$(id);if(e)e.checked=v;};set('gfxBlur',d.blur);set('gfxShafts',d.shafts);set('shakeToggle',s().shake!==false);set('fpsToggle',!!s().showFps);
    const r=$('gfxGlow');if(r&&document.activeElement!==r){r.value=d.glow;$('gfxGlowLabel').textContent=d.glow+'%';}
    $('gfxBlock')?.classList.toggle('gfx-low',g.preset==='low'||plain);
  }
  // Frames per second, for anyone tuning the dials.
  let box=null,run=0,last=0,count=0;
  function counter(){
    if(!s().showFps){box?.remove();box=null;run++;return;}
    if(box)return;box=document.createElement('div');box.id='fpsBox';box.setAttribute('aria-hidden','true');document.body.appendChild(box);
    const me=++run;last=performance.now();count=0;
    const beat=now=>{if(me!==run)return;count++;if(now-last>=500){box.textContent=Math.round(count*1000/(now-last))+' fps';last=now;count=0;}requestAnimationFrame(beat);};requestAnimationFrame(beat);
  }
  window.RVGraphics={dials,apply};
  return {wire,refresh,apply,dials,get preset(){return state().preset;}};
}

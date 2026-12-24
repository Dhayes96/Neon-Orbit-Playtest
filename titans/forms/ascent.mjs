// Ascent. One giant, two bodies. The first fights until it is half beaten, then
// comes apart round something worse. The fight says when, and for how long; the
// picture only fills the time it is given.
import {T,V,PI,TAU,clamp,mix,ease,rng,hex,neon,rest} from '../kit.mjs';

const TEAR=.40;                                                        // the moment the first body gives way
// A few forks of lightning, cut once and shown a flicker at a time.
function storm(color,seed){
 const g=new T.Group(),r=rng(seed),forks=[];
 for(let n=0;n<5;n++){
  const lines=[],walk=(a,b,w,deep)=>{const pts=[a.clone()],k=deep?5:9;for(let i=1;i<k;i++){const u=i/k,j=(1-Math.abs(u*2-1)*.6)*.16;pts.push(a.clone().lerp(b,u).add(V((r()-.5)*j*2.4,(r()-.5)*j,(r()-.5)*j)))}pts.push(b.clone());lines.push({points:pts,width:w});
   if(!deep)for(const i of[3,5,7]){const p=pts[i];if(r()<.75)walk(p,p.clone().add(V((r()-.5)*1.1,-.25-r()*.5,0)),w*.45,1)}};
  const x=(n-2)*.62+(r()-.5)*.3;walk(V(x*1.5,2.7,-.5),V(x*.42,.15+(r()-.5)*.5,-.2),1.1,0);
  const f=neon(lines,{width:.034,core:.34,power:0,color,additive:true});f.visible=false;g.add(f);forks.push(f);
 }
 return {g,flash(t,k){const beat=Math.floor(t*11);forks.forEach((f,i)=>{const on=k>.02&&((beat*7+i*3)%11<3);f.visible=on;if(on)f.power(k*(1.1-(t*11-beat)*.8))})}};
}
const DIRS=[[.95,.35],[-.80,.62],[.30,-1],[-.95,-.40],[.55,.90]];
// first, higher: the two builders. color: the light inside. swell: how much
// larger the higher form stands than it was drawn.
export async function ascent({env,low,first,higher,color=0xff7a2a,bolt=color,swell=1.08}){
 const a=await first({env,low});await rest();const b=await higher({env,low});await rest();
 const group=new T.Group(),sky=storm(bolt,31),big=b.fit*swell,C=V(),D=V();group.add(a.group,b.group,sky.g);b.group.visible=false;let warm=3;
 const jolt=(g,k,t)=>{g.position.set(Math.sin(t*61)*k*.030,Math.sin(t*53+1)*k*.024,0);g.rotation.z=Math.sin(t*47+2)*k*.020};
 const api={group,hi:0,fit:a.fit,low:a.low,
  frame(s){
   const q=s.asc,t=s.t;
   if(!q){
    const up=!!s.form;api.hi=up?1:0;api.fit=up?big:a.fit;api.low=up?b.low:a.low;sky.flash(t,up&&s.dead==null&&s.motion?.30*ease(.96,1,Math.sin(t*.9+2*Math.sin(t*.37))):0);
    a.group.visible=!up;b.group.visible=up;a.group.scale.setScalar(1);b.group.scale.setScalar(1);jolt(a.group,0,0);
    // the higher form is uploaded while nobody can see it, so its arrival never stalls
    if(!up&&warm&&s.arrive<1){warm--;b.group.visible=true;b.frame({...s,arrive:1,act:null});b.group.scale.setScalar(1e-4)}
    (up?b:a).frame(s);return;
   }
   const u=q.u,strain=u<TEAR?ease(0,TEAR,u):0,m=s.motion?1:0,hi=api.hi=ease(TEAR-.03,TEAR+.30,u);
   api.fit=mix(a.fit,big,hi);api.low=mix(a.low,b.low,hi);
   const calm={...s,act:null,heat:0};
   a.group.visible=u<.86;b.group.visible=u>=TEAR;a.group.scale.setScalar(a.fit/api.fit);b.group.scale.setScalar(big/api.fit);
   jolt(a.group,strain*m,t);
   if(a.group.visible)a.frame(u<TEAR?{...calm,heat:strain,rage:Math.max(s.rage,strain),flash:Math.max(s.flash,strain*(.35+.35*Math.sin(t*34)*m))}:{...calm,dead:(u-TEAR)*q.dur*1.05,shed:true});
   if(b.group.visible)b.frame({...calm,arrive:clamp((u-TEAR)/(1-TEAR)),carry:1-ease(TEAR,.74,u)});
   // light breaks out of it, then all at once
   const F=s.fury,R=group.getWorldScale(D).x;if(!F)return;group.localToWorld(C.set(0,.02,.45));
   if(u<TEAR+.06){const k=u<TEAR?strain:1-(u-TEAR)/.06;F.glow(C,{size:R*(.5+1.5*k),power:k*1.05,color});
    DIRS.forEach(([x,y],i)=>{const g=clamp(strain*1.6-i*.13);if(g<=0)return;const l=Math.hypot(x,y),w=t*.18+i;group.localToWorld(D.set((x*Math.cos(w*.1)-y*.1)/l*2.3*g,(y+Math.sin(w)*.1)/l*2.3*g,.2));F.beam(C.clone(),D.clone(),{w0:R*.03,w1:R*(.10+.26*g),power:.75*g*k,color,core:.22})})}
   if(u>=TEAR)F.blast(C,{size:R*3.1,k:clamp((u-TEAR)*q.dur/.95),color,power:.72,spin:.2});
   if(u>=TEAR+.05)F.blast(C,{size:R*4.4,k:clamp((u-TEAR-.05)*q.dur/1.3),color,power:.5,spin:.6});
   sky.flash(t,m*ease(.10,.34,u)*(1-ease(.90,1,u)));
  }};
 return api;
}
// Let a setting go from one mood to another. Every value named here is moved in
// place; `k` 0 is the world as built, 1 is the world of the higher form.
export function dusk(){
 const list=[];
 return {
  color(c,to){const a=c.clone(),b=to.isColor?to:hex(to);list.push(k=>c.copy(a).lerp(b,k));return this},
  srgb(u,to){const a=u.clone(),b=hex(to).convertLinearToSRGB();list.push(k=>u.copy(a).lerp(b,k));return this},
  vec(v,to){const a=v.clone(),b=v.clone().fromArray(to);list.push(k=>v.copy(a).lerp(b,k));return this},
  num(o,key,to){const a=o[key];list.push(k=>{o[key]=mix(a,to,k)});return this},
  at:-1,set(k){if(k===this.at)return;this.at=k;for(const f of list)f(k)}};
}

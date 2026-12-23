// The red light at the heart of the void, and the pull that feeds it.
import {V,PI,clamp,ease} from './kit.mjs';
// The red light, let out: one line to every lane it has chosen.
export function lance(s,eye,{color=0xff3a5e}={}){
 const {act,fury}=s,from=s.from(eye),z=act.size;
 for(const k of act.strikes)if(k.aim){const age=-k.to;if(age>-.05&&age<.30)for(const l of k.aim){const to=act.at[l].clone();fury.beam(from,to.clone().addScaledVector(to.clone().sub(from).normalize(),z),{w0:z*.35,w1:z*1.05,head:age<0?1+age/.05:1,tail:age>.14?ease(.14,.30,age)*.98:0,power:1.1,color});fury.glow(to,{size:z*3,power:1-ease(.05,.3,age),color})}
  else if(k.to>0&&k.to<.5&&k.age>0)for(const l of k.aim)fury.beam(from,act.at[l],{w0:z*.05,w1:z*.10,power:.55*(1-k.to/.5),color,core:.5});}
 const n=act.strikes.find(k=>!k.done);if(n)fury.glow(from,{size:z*(1+2.6*ease(0,1,1-clamp(n.to/(act.beat*2)))),power:1.1,color});
}
// Everything loose on the row slides toward the well.
export function tide(s,drag,group,{want=1,color=0x8ab8ff}={}){
 const {act,fury,t}=s,z=act.size,to=group.localToWorld(V(0,0,.1));
 for(const l of[0,1,2])if(l!==want)for(let j=0;j<2;j++){const u=(t*1.5+j*.5+l*.13)%1,a=act.at[l],b=act.at[want];const p=q=>a.clone().lerp(b,q).lerp(to,q*.10);if(drag>.02)fury.beam(p(u*.9),p(Math.min(1,u*.9+.16)),{w0:z*.02,w1:z*.11,power:drag*Math.sin(u*PI)*.9,color,core:.45})}
}

// Dragon fire, whichever head it comes from.
import {V,PI,clamp,ease} from './kit.mjs';
import {land} from './fury.mjs';
// Fire that leaves a mouth and lands on a lane exactly when the strike does.
// `who` picks which mouth serves a lane.
export function breathe(s,mouths,who){
 const {act,fury,t}=s,S=act.at,z=act.size,A=mouths.map((o,i)=>s.from(o));s.from(mouths[who(act.strikes.find(k=>!k.done)?.aim?.[0]??1)]);
 const list=act.strikes,P=V();
 list.forEach((k,i)=>{
  if(!k.aim)return;
  if(k.burn||act.kind==='rolling'){ // the breath: a jet that reaches, rakes and is bitten off
   const next=list[i+1],rake=next&&next.burn&&(mouths.length<2||act.kind==='breath')&&next.at===undefined&&next.to-k.to<=act.beat*1.05?next.to-k.to:0,stay=rake||.26;
   if(k.to>.17||-k.to>stay+.16)return;
   k.aim.forEach((l,j)=>{
    P.copy(S[l]);if(rake&&k.to<0)P.lerp(S[next.aim[0]],ease(0,1,clamp(-k.to/rake)));
    const from=A[who(l)],head=k.to>0?ease(0,1,1-k.to/.17):1,tail=k.to<0?ease(0,1,clamp((-k.to-stay)/.16))*.9:0;
    if(rake&&-k.to>rake)return;const end=P.clone().addScaledVector(P.clone().sub(from).normalize(),z*.9);
    fury.flame(from,end,{w0:z*.42,w1:z*1.25,head,tail,power:1,seed:i*.31+j*.17,edge:0xc81606,mid:0xff6a10,hot:0xffe9a8});
    fury.flame(from,end,{w0:z*.24,w1:z*.72,head,tail,power:.95,seed:i*.53+.4+j,edge:0xff6a10,mid:0xffc040,hot:0xfffbe8});
    fury.glow(P,{size:z*3.4,power:(k.to>0?head*.4:1-tail)*.8,color:0xff6a18});});
   fury.glow(A[who(k.aim[0])],{size:z*3.2,power:1-ease(.1,.3,-k.to-stay),color:0xffa040});
  }else{ // the meteors: spat out ahead of time, falling on the beat
   const fly=Math.min(.72,Math.max(.42,act.beat*1.15));if(k.to>fly||k.to<0)return;
   const u=1-k.to/fly;k.aim.forEach((l,j)=>{const a=A[who(l)],b=S[l],hop=z*(4.2+j*.8),pos=q=>V().copy(a).lerp(b,q).add(V((l-1)*z*.9*Math.sin(q*Math.PI),hop*4*q*(1-q)*.42,0));
    const h=pos(u),tl=pos(Math.max(0,u-.20));fury.flame(tl,h.clone().addScaledVector(h.clone().sub(tl),.16),{w0:z*.05,w1:z*(.35+.55*u),seed:l*.4,power:1});fury.glow(h,{size:z*(1.2+1.4*u),power:1.1,color:0xffb050})});
   if(u<.25)fury.glow(A[who(k.aim[0])],{size:z*3.4,power:1-u*4,color:0xffa040});
  }});
 land(s,{color:0xff6a18,size:z*2.5});
}

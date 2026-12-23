import {drift} from './dogfight.mjs';
export const duration=25, limit=4.25;
export const field=[
 [1.90,-5.55,2.0,0], [3.0,0,1.44,1], [4.05,3.72,1.55,2],
 [5.0,-3.7,1.67,3], [6.45,-2.35,1.35,2],[6.45,2.65,1.49,0],
 [8.3,0.50,1.79,1],[9.25,5.75,2.55,3],[10.49,-2.36,1.85,0],
 [11.45,2.30,1.62,2],[12.65,-4.09,1.43,1],[12.65,0.25,1.55,3],
 [14.44,3.56,1.70,0],[15.40,-5.35,2.05,2],
 [16.59,-1.25,1.54,3],[16.59,2.87,1.31,1],[18.34,0.99,1.86,0],[19.58,6.05,2.22,3]
];
export function flight(){return {t:0,x:0,v:0,hull:100,dodges:0,hitAt:-9,seen:new Set(),done:false}}
export function advance(s,dt,target){
 if(s.done)return;
 s.t=Math.min(duration,s.t+dt);
 const aim=Math.max(-limit,Math.min(limit,target));
 s.v+=(Math.max(-10,Math.min(10,(aim-s.x)*7))-s.v)*(1-Math.exp(-dt*13));
 s.x=Math.max(-limit,Math.min(limit,s.x+s.v*dt));
 field.forEach(([at,x,r],i)=>{
  if(s.t<at||s.seen.has(i))return;
  s.seen.add(i);
  if(Math.abs(s.x-x)<r*.73+.58){s.hull=Math.max(0,s.hull-17);s.hitAt=s.t}
  else if(Math.abs(x)<5)s.dodges++;
 });
 if(s.t>=duration||s.hull<=0)s.done=true;
}

export const limits={x:5.05,y:4.1};
export const sectors=[
 {name:'Sunken Armada',short:'Underwater',desc:'Dive through a colossal wreck. Thread the coral and watch for manta interceptors in the blue.',hazard:'Coral ahead',color:'#7cf6ef',route:[[3.7,-2.9,-1.15,1.15,0],[5.8,2.7,.8,1.4,1],[8.7,.1,1.55,1.25,2],[11,-3.3,.65,1.25,3],[13.2,2.7,-1.35,1.65,2],[16.1,-2.0,-.85,1.24,1],[18.3,1.4,1.1,1.06,0]]},
 {name:'Pyramids of Giza',short:'Pyramids',desc:'Skim the Giza colonnade as scarab fighters dive out of the sunset.',hazard:'Raider ahead',color:'#ffcc8b',route:[]},
 {name:'Orbital Break',short:'Station',desc:'Dodge wreckage and station sentries. Burst out of the hangar toward the planet’s sunlit rim.',hazard:'Wreckage ahead',color:'#ffbc73',route:[[2.8,-2.7,-1.3,1.5,0],[4.6,2.8,.85,1.5,1],[6.6,0,1.4,1.8,2],[8.3,-2.6,-1.6,1.7,3],[10,2.4,-1.6,1.8,2],[12.35,-3.7,1.7,1.9,1],[12.35,3.7,1.7,1.9,0],[14.6,.3,-1.6,2.1,3],[16.6,3.2,0,1.4,0],[17.55,-1.7,.8,1.8,2],[19.35,2.9,-1.2,1.7,3],[21.1,-3.3,.9,1.8,1],[22.9,1.2,-1.7,1.6,0]]},
 {name:'Ghost Nebula',short:'Nebula',desc:'Follow the cloud banks, watch for ghost ships, and fly under a colossal carrier.',hazard:'Debris ahead',color:'#c69fff',route:[[3.1,-2.5,.3,1.15,1],[5.3,1.9,-1,1.3,0],[7.45,-.3,1.2,1.42,2],[10,3.2,-1.4,1.18,3],[11.7,-3,-.65,1.49,1],[19.5,-3,1.4,1.42,3]]}
];
const clamp=(x,m)=>Math.max(-m,Math.min(m,x));
export function newFlight(){return {...flight(),y:0,vy:0,shot:-9,shots:0,rivalHp:2,rivalHit:-9,tagged:false}};
export function rival(t){
 if(t<11.3||t>18.9)return null;
 let d=t-11.3;return {x:2.25*Math.sin(d*1.58+1.1),y:1.48*Math.sin(d*1.9-.35),z:-Math.max(4.2,34-10.8*d)-Math.max(0,d-5)*8}
}
export function fire(s,sector){
 if(s.done||sector!==3||s.t-s.shot<.28)return false;
 s.shot=s.t;s.shots++;
 const e=rival(s.t);if(e&&s.rivalHp>0&&Math.abs(e.x-s.x)<1.5&&Math.abs(e.y-s.y)<1.22){s.rivalHp--;s.rivalHit=s.t;}
 return true;
}
export function update(s,dt,x,y,sector,destroyed,protectUntil=-9){
 if(s.done)return;
 s.t=Math.min(duration,s.t+dt);
 [s.x,s.v]=drift(s.x,s.v,clamp(x,limits.x),dt);
 [s.y,s.vy]=drift(s.y,s.vy,clamp(y,limits.y),dt);
  const hit=(damage)=>{if(s.t<Math.max(s.coreUntil??-9,protectUntil)||s.t-s.hitAt<.70)return;s.hull=Math.max(0,s.hull-damage);s.hitAt=s.t};
 sectors[sector].route.forEach(([at,x,y,r],i)=>{
  if(s.t<at||s.seen.has(i)||destroyed?.has(i))return;
  s.seen.add(i);
  const a=Math.abs(x-s.x),b=s.y-y;
  const danger=sector===1?b> -1.3 && b<r*.83 && a<Math.max(.42,r*1.10-b*1.04):sector===2?a<r*.62+.25&&Math.abs(b)<r*1.05+.25:Math.hypot(a,b)<r*.73+.39;
  if(danger)hit(17);else if(Math.abs(x)<5)s.dodges++;
 });
 if(s.t>=duration||s.hull<=0)s.done=true;
}

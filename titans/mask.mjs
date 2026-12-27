// THE MASK. The face Kagero kept under the hood, and the core you win from him: a war mask of cut plates,
// lacquered red, edged in gold, with two sword blades for horns. One unit is roughly half its height.
import {T,V,PI,TAU,clamp,mix,hex,Forge,panel,once,halo} from './kit.mjs';
const MV={"T0": [0, 1.34, 0.36], "T1": [0.5, 1.24, 0.24], "T2": [0.96, 0.98, -0.12], "F0": [0, 0.44, 0.9], "B1": [0.075, 0.34, 0.98], "B2": [0.56, 0.56, 0.84], "B3": [1.26, 1.16, 0.16], "b1": [0.075, 0.15, 0.98], "b2": [0.52, 0.32, 0.86], "b3": [1.1, 0.86, 0.2], "c1": [0.17, 0.0, 0.84], "c2": [0.56, 0.1, 0.78], "c3": [1.0, 0.56, 0.2], "N0": [0, 0.2, 1.0], "N1": [0, -0.3, 1.24], "n1": [0.21, -0.32, 0.92], "C4": [1.04, -0.12, 0.06], "C5": [0.76, -0.4, 0.52], "C6": [0.36, -0.24, 0.88], "N2": [0, -0.36, 1.06], "M0": [0, -0.5, 0.98], "M1": [0.62, -0.46, 0.64], "L0": [0, -0.98, 0.96], "L1": [0.56, -0.8, 0.7], "J1": [0.7, -1.06, 0.34], "J2": [0.94, -0.74, 0.0], "H1": [0.3, -1.4, 0.62], "H0": [0, -1.62, 0.72], "K1": [0.74, -0.6, 0.46]};
const FACES=[["brow", ["B1", "B2", "B3", "b3", "b2", "b1"], 0.13], ["fore", ["T0", "T1", "B2", "B1", "F0"], 0.05], ["temple", ["T1", "T2", "B3", "B2"], 0.05], ["nose", ["N0", "N1", "n1", "c1"], 0.05], ["cheek", ["c1", "c2", "C5", "C6", "n1"], 0.075], ["cheek2", ["c2", "c3", "C4", "C5"], 0.065], ["jaw", ["C4", "J2", "J1", "K1", "C5"], 0.055], ["lip", ["N2", "n1", "C6", "C5", "M1", "M0"], 0.07], ["chin", ["L0", "L1", "H1", "H0"], 0.08], ["chin2", ["L1", "J1", "H1"], 0.06]],RAISED=new Set(["cheek", "cheek2", "chin", "fore", "temple"]),HEART=V(0,-.1,-.8);
const at=(k,s,drop=0)=>V(MV[k][0]*s,MV[k][1]-drop,MV[k][2]);
export const maskGeometry=()=>once('mask',()=>{
 const f=new Forge(1.4),D=hex(0x14141c),G=hex(0xffcf80),R=hex(0xa40c1c),S=hex(0x07070b);
 for(const [n,q,h]of FACES)for(const s of[1,-1]){const drop=n.startsWith('chin')?.05:0,p=q.map(k=>at(k,s,drop)),brow=n==='brow';
  panel(f,p,{h,deep:.05,gap:.012,bevel:brow?.036:.024,cap:RAISED.has(n)?D:brow?hex(0x1b1b26):D,lip:G,side:S,heart:HEART});
  if(RAISED.has(n)){const c=V();for(const x of p)c.add(x);c.multiplyScalar(1/p.length);panel(f,p.map(x=>x.clone().lerp(c,.24)),{h:h+.026,deep:.02,gap:.008,bevel:.018,cap:R,lip:R.clone().multiplyScalar(2.2),side:S,heart:HEART})}}
 // what is behind the plates, and the teeth
 f.at(0,-.04,-.12,0,0,0,[.86,1.16,.80]);f.lathe([[.0001,-1.02],[.45,-.92],[.80,-.62],[.98,-.15],[.98,.25],[.80,.70],[.42,.98],[.0001,1.04]],28,{smooth:true,col:hex(0x050508)});f.at();
 const fang=(a,b,c,w)=>{const pts=[];for(let i=0;i<=5;i++){const u=i/5;pts.push(V(mix(mix(a.x,b.x,u),mix(b.x,c.x,u),u),mix(mix(a.y,b.y,u),mix(b.y,c.y,u),u),mix(mix(a.z,b.z,u),mix(b.z,c.z,u),u)))}for(let i=0;i<5;i++)f.rod(pts[i],pts[i+1],w*(1-.17*i),8,{r2:i===4?.003:w*(1-.17*(i+1)),col:hex(0xf4e8d0)})};
 for(const s of[1,-1]){
  for(const [x,l0,w]of[[.075,.23,.052],[.20,.25,.055],[.345,.44,.076],[.49,.23,.048]]){const y=-.42+.06*x,z=.965-.42*x**1.5;fang(V(s*x,y,z-.10),V(s*x,y-l0*.6,z+.03),V(s*(x-.02),y-l0,z-.01),w)}
  for(const [x,l0,w]of[[.085,.21,.048],[.215,.23,.052],[.43,.51,.082]]){const y=-1.10+.22*x,z=.93-.42*x**1.5;fang(V(s*x,y,z-.10),V(s*x*1.05,y+l0*.6,z+.05),V(s*x*(l0>.42?1.12:1),y+l0,z),w)}
  // the horns: steel, ground to an edge on the outside
  const P=[[.62,1.05,.10],[1.02,1.34,.02],[1.36,1.86,-.08],[1.42,2.40,-.22],[1.24,2.86,-.34]],n=22,ring=[];
  const cat=u=>{const k=Math.min(3.999,u*4),i=k|0,t=k-i,g=j=>P[clamp(j,0,4)],q=[0,1,2].map(a=>{const p0=g(i-1)[a],p1=g(i)[a],p2=g(i+1)[a],p3=g(i+2)[a];return .5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t*t*t)});return V(s*q[0],q[1],q[2])};
  for(let i=0;i<=n;i++){const u=i/n,c=cat(u),d=cat(Math.min(1,u+.01)).sub(cat(Math.max(0,u-.01))).normalize(),x=V().crossVectors(d,V(0,0,1)).normalize().multiplyScalar(s),z=V().crossVectors(d,x).normalize(),w=.25*Math.pow(1-Math.pow(u,2.2),.8)+.006;ring.push([[1,0],[.1,.36],[-.8,.30],[-1,0],[-.8,-.30],[.1,-.36]].map(([a,b])=>c.clone().addScaledVector(x,a*w).addScaledVector(z,b*w)))}
  const probe=V().crossVectors(ring[0][1].clone().sub(ring[0][0]),ring[1][0].clone().sub(ring[0][0])),out=ring[0][0].clone().sub(cat(0));const L=probe.dot(out)<0?ring.map(r=>r.slice().reverse()):ring;
  f.loft(L,{col:(r,i)=>hex(i%3===0?0xcfd8ea:0x8e99b0)});
  const a=V(s*.60,1.03,.10),b=V(s*.80,1.17,.06);f.rod(a,b,.235,24,{r2:.215,col:G,smooth:false});
 }
 const e=new Forge(1);for(const s of[1,-1]){const q=[[.13,.075,.86],[.50,.215,.80],[.96,.66,.27],[.90,.52,.32],[.54,.135,.79],[.20,.035,.84]].map(([x,y,z])=>V(s*x,y,z+.01));panel(e,q,{h:.02,deep:.01,gap:0,bevel:.004,cap:hex(0xffffff),lip:hex(0xffffff),side:hex(0xffffff),heart:HEART})}
 return [{plates:f.geometry(),eye:e.geometry()}];
})[0];

// The campaign's enemy pilots, up close. The hulls were modelled and shaded in
// the forge with everything else, and they stand in the light of the realm they
// guard. Positions, charges and damage come from dogfight.mjs; nothing here
// decides anything.
import * as T from './vendor/three.module.min.js';
import {fetchWorld} from './terra.mjs';
import {VOLLEY} from './dogfight.mjs';
const ORDER=['home','hexatron','triarch','vantaPrism','eclipseSovereign','metronox','kagero','nullstar','mothership'];
export const PAINT={
 home:{shot:0xff48f4,pale:0xffd8ff,engine:0xa63cff,plate:0x7a7f8a,amb:[.33,.33,.37],edge:[.11,.04,.18]},
 hexatron:{shot:0xff8a1c,pale:0xffeec0,engine:0x2ad0ff,plate:0x73849c,amb:[.30,.35,.44],edge:[.04,.12,.18]},
 triarch:{shot:0xff2c14,pale:0xffd0a8,engine:0xff4a1a,plate:0x7d3a34,amb:[.44,.34,.35],edge:[.18,.04,.02]},
 vantaPrism:{shot:0xc05cff,pale:0xf2dcff,engine:0x58e8ff,plate:0xc6d6ea,amb:[.32,.41,.54],edge:[.05,.14,.20]},
 eclipseSovereign:{shot:0xb848ff,pale:0xf0d0ff,engine:0xa040ff,plate:0x4a4454,amb:[.44,.35,.31],edge:[.20,.08,.26]},
 metronox:{shot:0xffa22a,pale:0xfff0cc,engine:0x35dcff,plate:0xa87840,amb:[.62,.64,.62],edge:[.08,.24,.27],bolt:'hand'},
 kagero:{shot:0xff2a18,pale:0xffd8c8,engine:0xff4a28,plate:0x3a3642,amb:[.86,.84,.92],edge:[.42,.10,.08],bolt:'blade'},
 nullstar:{shot:0x4aa4ff,pale:0xe4f4ff,engine:0x62beff,plate:0x76829f,amb:[.56,.64,.84],edge:[.06,.15,.34],bolt:'void'},
 mothership:{shot:0x7dff3b,pale:0xf0ffd8,engine:0x74ff48,plate:0x7e8a86,amb:[.62,.70,.66],edge:[.08,.24,.10],bolt:'lance'}
};
const PART={lead:0,wing:1,drone:2,spin:3,wreck:5},SIZE={lead:1.24,wing:1.34,drone:1.14,ace:2.0};
const clamp=x=>x<0?0:x>1?1:x;
// One piece of the shelf, in its own frame.
function piece(world,chunk,skin){
 const g=new T.Group(),[x,y,z]=world.at[chunk]||[0,0,0];
 for(const p of world.parts)if(p.c===chunk){const m=new T.Mesh(p.g,skin.material(p.k));m.position.set(p.o[0]-x,p.o[1]-y,p.o[2]-z);m.scale.setScalar(p.s);m.updateMatrix();m.matrixAutoUpdate=false;m.userData.shared=true;g.add(m)}
 return g;
}
export const preload=()=>fetchWorld('rivals');
// What drifts in the lane: the realm's own wreckage.
export function lanePiece(realm,terra){
 const g=new T.Group(),q=PAINT[realm];
 fetchWorld('rivals').then(w=>g.add(piece(w,ORDER.indexOf(realm)*10+PART.wreck,terra.skin(q.amb.map(v=>v*.7),q.edge.map(v=>v*.2))))).catch(()=>{});
 return g;
}
export function createRivals(root,realm,terra,fx){
 const q=PAINT[realm],base=ORDER.indexOf(realm)*10,slots=[],state={ready:false};
 fetchWorld('rivals').then(w=>{
  for(let i=0;i<10;i++){
   const group=new T.Group(),skin=terra.skin(q.amb,q.edge),kinds={};group.visible=false;root.add(group);
   for(const k of['lead','wing','drone']){const o=new T.Group();o.add(piece(w,base+PART[k],skin));o.visible=false;group.add(o);kinds[k]=o}
   if(w.at[base+PART.spin]){const s=piece(w,base+PART.spin,skin);s.position.z={metronox:.37,kagero:0,nullstar:.12}[realm]??.17;if(realm==='nullstar')s.position.y=.04;kinds.lead.add(s);kinds.lead.userData.spin=s}
   slots.push({group,skin,kinds});
  }
  state.ready=true;
 }).catch(e=>console.warn('The pilots keep their older hulls.',e));
 // lances: a sight line, then the burn
 const tube=new T.CylinderGeometry(1,1,1,18,1,true);tube.rotateX(Math.PI/2);tube.translate(0,0,.5);
 const beam=()=>{const g=new T.Group();g.visible=false;for(const [c,o]of[[q.shot,.55],[0xffffff,1]]){const m=new T.Mesh(tube,new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide}));m.frustumCulled=false;g.add(m)}root.add(g);return g};
 const beams=[beam(),beam(),beam()],a=new T.Vector3(),b=new T.Vector3();
 function lance(i,e,x,y,r,core,alpha){
  const g=beams[i];if(!g)return;g.visible=true;a.set(e.x,.65+e.y,2.7+e.z+.9);b.set(x,.65+y,2.7);b.sub(a);const l=b.length();b.multiplyScalar(1.7).add(a);g.position.copy(a);g.lookAt(b);
  g.children[0].scale.set(r,r,l*1.7);g.children[1].scale.set(r*core,r*core,l*1.7);g.children[0].material.opacity=.5*alpha;g.children[1].material.opacity=alpha;
 }
 const {flare,particle,ordnance,sparks}=fx;
 function ship(e,s,t,frozen){
  const cls=e.cls==='ace'?'lead':e.cls,k=SIZE[e.cls],x=e.x,y=.65+e.y,z=2.7+e.z,{group,skin,kinds}=s;
  group.visible=true;for(const n in kinds)kinds[n].visible=n===cls;
  const hit=clamp(1-(t-e.hit)/.13),hurt=clamp(1-e.hp/e.maxHp),charge=frozen?0:clamp(e.charge||0);
  skin.hot.set(hit*hit*(e.cls==='wing'?1:.55),charge,0,e.cls==='drone'?0:hurt*.8);
  group.position.set(x,y,z);group.scale.setScalar(k);
  const near=clamp((e.z+60)/20),shake=hit*Math.sin(t*90)*.05;
  if(cls==='drone'){const tick=t*3.2,w=realm==='metronox'?(Math.floor(tick)+Math.min(1,(tick%1)*3))*.4488*(e.id%2?1:-1):realm==='mothership'?t*1.6*(e.id%2?1:-1):t*(realm==='nullstar'?2.4:realm==='kagero'?13:5+e.id%3)*(e.id%2?1:-1);if(realm==='vantaPrism')group.rotation.set(w*.4,w*.55,w*.2);else group.rotation.set(e.vy*-.02,e.vx*.03,w)}
  else{
   const sweep=e.path==='sweep'?Math.max(-1.05,Math.min(1.05,e.vx*.11)):Math.max(-.5,Math.min(.5,e.vx*.05));
   group.rotation.set(Math.max(-.5,Math.min(.5,-e.vy*.06))+.04*Math.sin(t*2+e.id),sweep,e.bank+shake,'ZYX');
   const spin=kinds.lead.userData.spin;
   if(spin){if(realm==='metronox'){const q=t*(2+6*charge);spin.rotation.z=-(Math.floor(q)+Math.min(1,(q%1)*4))*.5236}else spin.rotation.z=t*(realm==='kagero'?1.2+9*charge:realm==='nullstar'?1.5+6*charge:7+20*charge)}
   // where it stood a moment ago
   if(e.step>0&&!frozen){const gx=e.stepX;for(let j=0;j<5;j++){const u=j/4,a=e.step*(1-.6*u);flare(gx+(x-gx)*u,y,z,q.shot,(2.6-1.2*u)*k,.42*a);particle(sparks,gx+(x-gx)*u,y+.18*(j-2)*k,z,.9*k*a,.018,.018,0,q.pale)}}
  }
  // drives, and the light that gathers at the muzzle
  const speed=Math.min(1,Math.hypot(e.vx,e.vy)/9);
  if(cls!=='drone'){
   const c=Math.cos(e.bank),n=Math.sin(e.bank);
   for(const d of[-1,1]){const px=x+c*d*.5*k,py=y+n*d*.5*k;flare(px,py,z-.75*k,q.engine,(.62+.3*Math.sin(t*37+e.id+d)*.3)*k*(1+speed*.6),.62*near);particle(sparks,px-e.vx*.028,py-e.vy*.028,z-1.6*k,.045*k,.045*k,(.9+speed)*k,0,q.engine)}
  }else flare(x,y,z+.1,e.marked?0xff5a22:q.engine,e.marked?1.7+.5*Math.sin(t*26):1.15,.55);
  if(charge>.03){
   const m=VOLLEY[e.attack]||VOLLEY.dart,r=(.05+.075*charge)*k;
   if(e.attack==='lance'){flare(x,y,z+.8,q.shot,.7+2.0*charge,.5+.5*charge);flare(x,y,z+.85,q.pale,.3+.8*charge,charge)}
   else for(const [dx,dy]of m){const u=x+dx*.34,v=y+dy*.38,w=z+.78*k;particle(ordnance,u,v,w,r,r,r,0,charge>.8?q.pale:q.shot);flare(u,v,w+.1,q.shot,.4+.7*charge,.35+.6*charge)}
  }
  if(e.marked&&!e.passed&&!frozen){
   const mx=e.markX,my=.65+e.markY,r=1.42-.5*(e.dive||0);
   for(const j of[-1,1]){for(const h of[-1,1])particle(ordnance,mx+j*r,my+h*.125,1.5,.215,.042,.038,j*h*.71,0xff5226);flare(mx+j*r,my,1.5,0xff4a15,.6,.7)}
   for(let j=0;j<6;j++){const w=(t*2.1+j/6)%1;particle(sparks,x+(mx-x)*w,y+(my-y)*w,z+(1.5-z)*w,.034,.034,.24,0,0xff6a2a)}
  }
  if(hurt>.25&&cls!=='drone'){
   const d=e.id%2?1:-1,px=x+Math.cos(e.bank)*d*.7*k,py=y+Math.sin(e.bank)*d*.7*k;flare(px,py,z+.2,0xff5a18,.5+.4*Math.abs(Math.sin(t*31+e.id)),.8);
   for(let j=0;j<7;j++){const w=(t*2.1+j/7)%1,g=(1-w)*(.05+.06*hurt);particle(sparks,px-e.vx*.05*w+.2*Math.sin(j*31+e.id)*w,py+w*(.4+.6*hurt),z+.2-w*2,g,g,g*3,j,w>.5?0xff4424:0xffc060)}
  }
  if(e.cls==='ace'&&near>.5){                              // what is left of its hull, as a crown of cells
   const n=12,left=Math.ceil(e.hp/e.maxHp*n);for(let j=0;j<n;j++){const w=(j-(n-1)/2)*.115+Math.PI/2,on=n-1-j<left;particle(ordnance,x+Math.cos(w)*2.2,y+.15+Math.sin(w)*2.0,z+.2,.085,.03,.03,w+Math.PI/2,on?q.shot:0x24222c)}
  }
 }
 return {state,paint:q,draw(f,s,t,frozen){
  let i=0;for(const e of f.enemies){const o=slots[i++];if(!o)break;ship(e,o,t,frozen)}
  for(;i<slots.length;i++)slots[i].group.visible=false;
  let n=0;for(const g of beams)g.visible=false;
  for(const e of f.enemies)if(e.attack==='lance'&&e.lockX!==undefined&&e.charge>.42&&e.hp>0&&!frozen){const w=clamp((e.charge-.42)/.58);lance(n++,e,e.lockX,e.lockY,.022+.02*w,.5,.35+.5*w*(.6+.4*Math.sin(t*60)));flare(e.lockX,.65+e.lockY,2.2,q.shot,1.4-.6*w,.5+.4*w)}
  for(const b of f.beams||[]){const w=clamp((t-b.at)/(b.until-b.at)),r=.42*Math.sin(Math.PI*Math.min(1,.18+w*.82));lance(n++,b.e,b.x,b.y,r*(1+.12*Math.sin(t*140)),.42,1-w*w*.6);flare(b.x,.65+b.y,2.4,q.shot,3.2,.9);flare(b.e.x,.65+b.e.y,2.7+b.e.z+.9,q.pale,1.7,1)}
 },hide(){for(const o of slots)o.group.visible=false;for(const g of beams)g.visible=false}};
}

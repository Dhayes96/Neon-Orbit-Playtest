import {lanePiece} from './rivals.mjs';
import * as T from './vendor/three.module.min.js';
import {createStation} from './station.mjs';
import {createScenery} from './scenery.mjs';
import {createUnderwater} from './underwater.mjs';
const frac=x=>x-Math.floor(x),r=i=>frac(Math.sin(i*167.11+2.6)*41758.6);
export function createWorlds(scene,rock,route,halo,stars,clouds,planet,globe,lights,ambient){
 const groups=route.map(()=>new T.Group());groups.forEach(g=>scene.add(g));
 const bg=[[0x07506b,.0188,0x03263d],[0xc27455,.014,0x412b44],[0x112239,.013,0x030815],[0x1e1743,.017,0x130b26]];
 const lightPalette=[[0xa3fffa,0x88c5ff,0x96ddff,0x2f4961],[0xffc085,0xa4a6ef,0xf4c9b0,0x6f3c44],[0xade1ff,0xffbc89,0xc2e3ff,0x2e385b],[0xc58cff,0x8ce7ff,0x9698ed,0x392752]];
 const station=createStation(groups[2]),routes=createScenery(groups),dive=createUnderwater(groups[0]);
 const moving=route.map((a,j)=>a.map(([at,x,y,s,k])=>{const m=j===2?station.wreck(s,k):rock(k,x,s,groups[j]);if(j===0)dive.dress(m);return {at,x,y,k,m,base:m.scale.clone()};}));
 function select(i){
  groups.forEach((g,j)=>g.visible=i===j);
  scene.background=new T.Color(bg[i][2]);scene.fog=new T.FogExp2(bg[i][0],bg[i][1]);
  stars.visible=planet.visible=globe.visible=false;clouds.forEach(o=>o.visible=false);lights[0].color.setHex(lightPalette[i][0]);lights[1].color.setHex(lightPalette[i][1]);ambient.color.setHex(lightPalette[i][2]);ambient.groundColor.setHex(lightPalette[i][3]);
 }
 function animate(i,t,camX,destroyed,warp=0,physics=[],well=null){
  if(i===2){
   const progress=station.advance(t);
   scene.fog.density=.013-.005*progress;
  }else scene.fog.density=i===0?dive.advance(t,warp):routes[i](t);
  const sceneGroup=groups[i];
  sceneGroup.rotation.z=i===0?0:warp*.045;
  sceneGroup.position.z=i===0?0:-warp*3;
  placeHazards(moving[i],i,t,destroyed,warp,physics,well);
 }
 return {select,animate}
}
export function makeRival(scene){
 const g=new T.Group();scene.add(g);
 const black=new T.MeshStandardMaterial({color:0x553f63,roughness:.37,metalness:.57}),blade=new T.MeshStandardMaterial({color:0x936382,roughness:.32,metalness:.45}),hot=new T.MeshBasicMaterial({color:0xff688d});
 mesh(new T.OctahedronGeometry(.56),black,0,0,0,g).scale.set(.82,.48,2.15);
 for(const sign of [-1,1]){
  const s=new T.Shape();s.moveTo(0,-1.0);s.lineTo(1.3,.74);s.lineTo(.82,.64);s.lineTo(.37,.94);s.lineTo(0,.3);s.closePath();
  const o=mesh(new T.ExtrudeGeometry(s,{depth:.13,bevelEnabled:true,bevelSegments:1,bevelThickness:.05,bevelSize:.065}),blade,0,0,0,g);o.rotation.x=Math.PI/2;o.scale.x=sign;
  mesh(new T.SphereGeometry(.09,8,6),hot,sign*.99,0,.61,g);
 }
 mesh(new T.BoxGeometry(.43,.095,.12),hot,0,.11,.77,g);return g
}

export function combatArt(scene,halo){
 const pools={enemy:new Map(),friendly:new Map(),hostile:new Map(),burst:new Map()};
 const launch=halo([[0,'rgba(230,255,255,1)'],[.21,'rgba(119,219,255,.77)'],[1,'rgba(0,0,0,0)']]);
 const fiery=halo([[0,'rgba(255,253,213,.95)'],[.27,'rgba(255,142,84,.68)'],[1,'rgba(0,0,0,0)']]);
 const cyan=new T.MeshBasicMaterial({color:0xc4ffff}),turq=new T.MeshBasicMaterial({color:0x42bfff}),red=new T.MeshBasicMaterial({color:0xff6758}),gold=new T.MeshBasicMaterial({color:0xffe3a3});
 const capsule=new T.CapsuleGeometry(.078,1.52,2,7),outer=new T.CapsuleGeometry(.137,1.15,2,8),pearl=new T.IcosahedronGeometry(.20,1);
 const ring=new T.RingGeometry(.69,.79,22),ringMat=new T.MeshBasicMaterial({color:0xffb968,transparent:true,opacity:.55,side:T.DoubleSide,depthWrite:false});
 const raiderHull=new T.MeshStandardMaterial({color:0x663945,metalness:.75,roughness:.33}),gunHull=new T.MeshStandardMaterial({color:0x3c394d,metalness:.7,roughness:.38}),lit=new T.MeshBasicMaterial({color:0xff654d}),redGlass=new T.MeshStandardMaterial({color:0x723f47,emissive:0xfd1726,emissiveIntensity:.53,metalness:.47,roughness:.22});
 function sprite(map){
  return new T.Sprite(new T.SpriteMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
 }
 function createEnemy(e){
  if(e.k)return makeRival(scene);
  const g=new T.Group();scene.add(g);
  const bowl=mesh(new T.SphereGeometry(.91,22,10),raiderHull,0,0,0,g);bowl.scale.set(1,.19,.70);
  const rear=mesh(new T.SphereGeometry(.37,16,8),redGlass,0,.08,.05,g);rear.scale.set(1,.65,.8);
  for(const x of [-1,1]){const b=mesh(new T.BoxGeometry(.47,.08,.29),gunHull,x*.71,0,.17,g);b.rotation.z=x*.26}
  const o=mesh(new T.TorusGeometry(.68,.027,5,24),lit,0,-.045,0,g);o.rotation.x=Math.PI/2;o.scale.y=.72;
  return g;
 }
 function bullet(enemy){
  const g=new T.Group();scene.add(g);
  const o=mesh(enemy?pearl:capsule,enemy?gold:cyan,0,0,0,g);o.rotation.x=Math.PI/2;
  if(!enemy){const o=mesh(outer,turq,0,0,.28,g);o.rotation.x=Math.PI/2}
  const s=sprite(enemy?fiery:launch);s.scale.setScalar(enemy?1.13:.80);g.add(s);
  return g;
 }
 function exploding(){
  const g=new T.Group();scene.add(g);g.add(sprite(fiery));
  const o=new T.Mesh(ring,ringMat.clone());g.add(o);return g;
 }
 function sync(pool,rows,build,draw){
  const seen=new Set();
  for(const row of rows){
   seen.add(row.id);if(!pool.has(row.id))pool.set(row.id,build(row));
   draw(pool.get(row.id),row)
  }
  for(const [id,o] of pool)if(!seen.has(id)){scene.remove(o);o.traverse(x=>{if(x.isSprite)x.material.dispose();else if(x.geometry===ring)x.material.dispose()});pool.delete(id)}
 }
 return (f,s,show)=>{
  const place=(o,p)=>o.position.set(p.x,.65+p.y,2.7+p.z);
  sync(pools.enemy,show?f.enemies:[],createEnemy,(o,e)=>{place(o,e);o.rotation.set(.16+.25*Math.sin(e.id+s.t*2.3),.33*Math.cos(e.id+s.t),.42*Math.sin(e.id+s.t*2.18));o.scale.setScalar((e.k?1.08:1)*(s.t-e.hit<.08?1.23:1))});
  sync(pools.friendly,show?f.shots:[],()=>bullet(false),place);
  sync(pools.hostile,show?f.bolts:[],()=>bullet(true),(o,b)=>{place(o,b);o.rotation.z+=.12});
  sync(pools.burst,show?f.bursts:[],exploding,(o,e)=>{place(o,e);const p=(s.t-e.t)/.55;o.scale.setScalar(.5+p*5);o.children[0].material.opacity=1-p;o.children[1].material.opacity=(1-p)*.65;});
 }
}

// The training flight reuses Orbital Break's actual service batteries.
// A single placement path keeps mesh, collision plane and core displacement
// synchronized even during a slow-motion power.
function placeHazards(row,i,t,destroyed,warp,physics,well){
  for(let index=0;index<row.length;index++){
   const a=row[index],dz=(a.at-t)*34;
   a.m.visible=dz>(i===0?-20:-10)&&dz<146&&!destroyed?.has(index);
   const body=physics[index];
   if(warp&&body?.hp>0&&well){a.m.position.set(body.x,.65+body.y,2.7+body.z);
    a.m.scale.copy(a.base).multiplyScalar(1-.7*warp);}
   else if(warp&&well){a.m.position.set(a.x+(well.x-a.x)*warp,.65+a.y+(well.y-a.y)*warp,2.7-dz+(well.z+dz)*warp);a.m.scale.copy(a.base).multiplyScalar(1-.86*warp);}
   else {a.m.position.set(a.x,a.y+.65,2.7-dz);a.m.scale.copy(a.base);}
   if(i===2){a.m.rotation.set(.115*Math.sin(1.41*t+a.k),.16*Math.cos(1.62*t+a.k),.096*Math.sin(t*2.08+a.k));}
   if(i===0||i===3){const q=(.16+r(a.k*11)*.34)*(a.k%2?1:-1);a.m.rotation.set(q*t+.7*a.k,.56*a.k+q*t*.7,q*t*.29)}}
}
export function trainingFlight(root,route,advance,realm,terra){
 const wreck=terra?r=>{const g=lanePiece(realm,terra);g.scale.setScalar(r);root.add(g);return g}:createStation(root,true).wreck;
 const row=route.map(([at,x,y,r,k])=>{
  const m=wreck(r,k);m.visible=false;
  return {at,x,y,k,m,base:m.scale.clone()};
 });
 return {
  select(){},
  animate(i,t,x,destroyed,warp,physics,well){
   advance(t);
   placeHazards(row,i,t,destroyed,warp,physics,well);
  }
 };
}

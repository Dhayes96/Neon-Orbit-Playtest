// Cubex excavator run. World metres; the caller translates the parent along
// the same 34 m/s axis as flight.mjs. Nothing here is a collision primitive.
import * as T from './vendor/three.module.min.js';

const tau=Math.PI*2,top=54,end=-665,bays=12,span=(top-end)/bays;
const slate=0x596278,shadow=0x262a36,carbon=0x151921,silver=0xb1bac9,steel=0x747d8f;
const brass=0xdb882c,safety=0xffb22e,light=0xffd587;
const noise=(x,y)=>{const a=Math.sin(x*93.811+y*313.15)*45942;return a-Math.floor(a)};
const transform=new T.Object3D(),axis=new T.Vector3(0,1,0),vector=new T.Vector3(),tint=new T.Color();
function texture(filename){
 const tex=new T.TextureLoader().load(new URL(filename,import.meta.url).href);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=1;tex.colorSpace=T.SRGBColorSpace;return tex;
}
function cliff(material,group,bay){
 const geometry=new T.BufferGeometry(),pos=[],uv=[],col=[],idx=[];
 const across=16,along=21;
 for(const side of [-1,1]){
  const start=pos.length/3;
  for(let i=0;i<=along;i++){
   const row=bay*along+i,at=top-row*span/along;
   const edge=11.5+1.4*Math.cos(at*.111+side)+1.5*Math.sin(at*.057-side)+.7*noise(row,side);
   const rim=22+3*Math.sin(at*.071+side)*Math.sin(at*.023+side)+noise(row,side)*1.8;
   for(let j=0;j<=across;j++){
    const r=noise(row,side*(j+1)),v=noise(row+990,side*(j+2)),u=noise(row+1500,side*(j+1));
    let x,y,z=at+(r-.5)*.98;
    if(j<=11){
     const h=j/11;
     x=edge+2*h+Math.sin(h*14+at*.14)+v*1.6;
     y=-14+(rim+14)*h+(u-.5)*1.8;
    }else{
     const q=(j-11)/5;
     x=edge+4+12*q**1.45+(v-.5)*1.37;
     y=22-19*q*q+(rim-22)*Math.exp(-q*7)+2.6*(r-.5)+1.74*Math.sin(at*.07+x*.11)*Math.sin(x*.15);
     const cx=x%82-41,cz=(z+752+side*16)%92-46;
     const d=Math.hypot(cx,cz)/15;
     y+=-4*Math.exp(-d*d*2)+1.7*Math.exp(-((d-1)**2)*16);
    }
    const shade=Math.max(.1,Math.min(1,.14+(y+8)*.019+(j>=11?.18:0)))*(.78+.22*u);
    pos.push(side*x,y,z); uv.push(z/17,(j>11?x+rim-4:y+edge)/17);
    col.push(shade*.93,shade*.95,shade);
    if(j<across&&i<along){
     const a=start+i*(across+1)+j,b=a+across+1;
     if(side>0)idx.push(a,a+1,b,b,a+1,b+1);else idx.push(a,b,a+1,b,b+1,a+1);
    }
   }
  }
 }
 geometry.setIndex(idx);
 for(const [name,values,width] of [['position',pos,3],['color',col,3],['uv',uv,2]])geometry.setAttribute(name,new T.Float32BufferAttribute(values,width));
 geometry.computeVertexNormals();group.add(new T.Mesh(geometry,material));
}
function batches(group,parts){
 const rows=parts.map(()=>[]);
 function push(i,c){
  transform.updateMatrix();rows[i].push([transform.matrix.clone(),c]);
 }
 function box(x,y,z,w,h,d,c=slate,rz=0,ry=0,rx=0){
  transform.position.set(x,y,z);transform.scale.set(w,h,d);
  transform.rotation.set(rx,ry,rz,'ZYX');push(0,c);
 }
 function rod(x,y,z,x2,y2,z2,r,c=steel,square=false){
  vector.set(x2-x,y2-y,z2-z);
  transform.scale.set(r,vector.length(),r);transform.position.set((x+x2)/2,(y+y2)/2,(z+z2)/2);
  transform.quaternion.setFromUnitVectors(axis,vector.normalize());push(square?0:1,c);
 }
 function lamp(x,y,z,w,h,d,halo=true){
  transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.rotation.set(0,0,0);push(2,light);
  if(halo){transform.scale.set(Math.max(3.1,w*3.2),Math.max(3.1,h*3.2),1);push(3,light)}
 }
 function flush(){
  rows.forEach((entries,i)=>{
   if(!entries.length)return;
   const mesh=new T.InstancedMesh(parts[i][0],parts[i][1],entries.length);
   for(let k=0;k<entries.length;k++){
    mesh.setMatrixAt(k,entries[k][0]);mesh.setColorAt(k,tint.setHex(entries[k][1]));
   }
   mesh.computeBoundingSphere();group.add(mesh);
  });
 }
 return {box,rod,lamp,flush};
}
function crane({box,rod,lamp},s,z){
 // The piston is offset from the boom, with the hoist under the sheave.
 const X=s*9.6,Y=-2.3,T=s*4.1,H=10.4,Z=z-9;
 box(X,-4,z,5.5,4.6,6,slate);
 for(let j=0;j<3;j++)box(X,-4.85+1.28*j,z,5.8,.2,6.25,steel);
 for(let j=-1;j<=1;j++)lamp(X+1.55*j,-3.34,z+3.1,.95,.42,.08);
 box(X,Y+1.3,z+1,3.8,2.8,4,shadow);
 for(const side of [-1,1]){
  const a=.78*side;
  rod(X+a,Y,z,T+a,H,Z,.76,slate,true);
  rod(X+a,Y+.05,z+.32,T+a,H,Z+.32,.56,brass,true);
  rod(X+a,Y+.21,z+2.55,T+a,H-2,Z+2,.27,shadow);
  rod(X+a,Y+.3,z+2.51,T+a,H-2,Z+2,.16,silver);
  rod(X+a,Y,z+2.58,(T+X)/2+a,H*.38,Z+5.8,.33,safety);
  rod(X+a,Y,z-.82,T+a,H+.5,Z,.12,steel);
  for(let j=1;j<7;j++){
   const k=j/7,xx=X+(T-X)*k,yy=Y+(H-Y)*k,zz=z+(Z-z)*k;
   box(xx+a,yy,zz+.33,.87,.18,1.34,j===4?safety:steel,-.36*s,.16,.51);
  }
  rod(T+a,H-.8,Z-.52,T+a,H-3.36,Z-.52,.04,carbon);
  rod(T+a,H-.8,Z+.56,T+a,H-3.36,Z+.56,.04,carbon);
  for(const dz of [-1,1])rod(T+a,H-3.36,Z+dz*.56,T,H-3.79,Z,.045,shadow);
 }
 for(const [x,y,q] of [[X,Y+1.3,z],[T,H,Z]]){
  for(const [l,r,c] of [[1.4,1.23,shadow],[1.45,1.04,brass],[1.5,.45,slate],[1.55,.23,carbon]])
    rod(x-l,y,q,x+l,y,q,r,c);
  for(const [r,c] of [[.97,carbon],[.78,brass],[.52,shadow],[.22,steel]]){
   rod(x,y,q,x,y,q+1.35-r*.32,r,c);
  }
 }
 box(T,H-3.03,Z,2.1,.85,1.66,slate);
 box(T,H-2.69,Z,2.28,.14,1.78,brass);
 lamp(T,H-3.07,Z+.86,1.32,.12,.04);
}
function gantry({box,rod,lamp},z,h,broken,lean){
 for(const s of [-1,1]){
  const stop=broken?1.25+lean*.55*s:0,x=s*(15+stop)/2;
  box(x,h,z,15-stop,1.52,3.7,slate);
  for(const k of [-1,1]){
   box(x,h+k*.75,z,15-stop,.2,3.95,k<0?shadow:steel);
   rod(s*stop,h+1.74,z+k*1.72,s*15,h+1.74,z+k*1.72,.065,brass);
   for(let n=stop+.1;n<15;n+=2)rod(s*n,h+.8,z+k*1.72,s*n,h+1.75,z+k*1.72,.047,steel);
  }
  box(s*10,h*.5-3,z,2,h+6,3.5,shadow);
  for(const d of [-1,1]){
   rod(s*10,h-5,z+d*1.35,s*6,h-.7,z+d*1.35,.62,steel,true);
   rod(s*9.07,h-2,z+d*1.71,s*9.07,-5,z+d*1.71,.16,brass,true);
  }
  for(let n=2;n<12;n+=.87)if(n<5||n>8)box(s*n,h,z+1.866,.42,1.34,.04,brass,-.48);
  lamp(s*8,h+.16,z+1.91,1,.23,.12);
  lamp(s*9.6,h-2.8,z+1.87,.38,2,.16);
  if(broken){
   for(let i=0;i<5;i++){
    const a=stop*s;box(a,h-.64+i*.27,z+(i-2)*.57,.7+noise(i,z)*1.84,.22,.39,shadow,-.73+i*.29,.15*i);
   }
   for(let i=0;i<3;i++){
    const k=z+1.76-i*.8;
    let px=s*(stop+2.4),py=h-.41;
    for(let j=1;j<=7;j++){
     const x=s*(stop+2.4-2.77*j/7),y=h-.41-Math.sin(j/7*Math.PI)*(1.1+.53*i);
     rod(px,py,k,x,y,k,.047,carbon);px=x;py=y;
    }
   }
  }
 }
}
// The suspended ore line bows below the fixed flight axis. Its uppermost
// rail is always below the hull at full downward deflection.
const bend=z=>2.94*Math.sin(z*.053)+.83*Math.sin(z*.079);
const drop=z=>-6.12-2.56*(1+Math.sin(z*.071));
function road(group,z,material){
 const geo=new T.BufferGeometry(),verts=[],uv=[],ids=[];
 for(let i=0;i<=20;i++){
  const q=z-span*(i/20-.5),x=bend(q),y=drop(q);
  verts.push(x-5.78,y,q,x+5.78,y,q);uv.push(0,i*.2,1,i*.2);
  const j=i*2;if(i<20)ids.push(j,j+1,j+2,j+1,j+3,j+2);
 }
 geo.setIndex(ids);
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
 group.add(new T.Mesh(geo,material));
}
function track({box,rod,lamp},z,bay){
 // Twin narrow-gauge rails are clipped into a shared service deck. The
 // pit below remains visible outboard of the rails and between the lifts.
 box(0,-13,z,33,.5,span,carbon);
 for(const s of [-1,1]){
  for(let i=0;i<10;i++){
   const a=z+span*(i/10-.5),b=a+span/10,q=(a+b)*.5;
   for(const n of [4.04,5.22])rod(bend(a)+s*n,drop(a)+.09,a,bend(b)+s*n,drop(b)+.09,b,.15,brass,true);
   rod(bend(a)+s*5.53,drop(a)-.27,a,bend(b)+s*5.53,drop(b)-.27,b,.64,shadow,true);
   box(bend(q)+s*4.91,drop(q)+.02,q,1.78,.12,.23,steel);
   lamp(bend(q)+s*5.54,drop(q)+.095,q,.33,.14,1.71,true);
  }
  for(let i=-2;i<=2;i++){
   const q=z+i*12,b=noise(i+bay*5,s),n=s*(10.4+2.58*b);
   if(b>.27){
   box(n,8.5,q,3.2,17,2,shadow);
   box(n-s*1.24,8.5,q,1.18,17,1.19,slate);
   box(n-s*1.9,9,q,.21,12,.76,brass);
   box(n,12+5*b,q,5.4,3.7,11.75,slate);
   box(n,10.4+5*b,q,5.72,.41,11.94,steel);
   box(n,12+5*b,q,5.54,1.42,11.95,shadow);
   for(let k=-1;k<=1;k++){
    lamp(n-2.83*s,12+b*5,q+k*1.6,.12,.51,1.28,k===0);
   }
   if(b>.42){
    box(n,16+b*6,q,5.29,4.9,6.17,slate);
    box(n,19+b*6,q,4.6,2.7,5.22,steel);
    for(let j=0;j<4;j++)box(n-s*2.4,16+b*6,q-2+j*1.4,.75,4.8,.22,shadow);
   }
   }
   if((i+bay)%2&&b<.73){
    box(n,1.3,q,4,.72,11.7,slate);
    box(n,.91,q,4.2,.18,11.87,steel);
    lamp(n-s*2.01,1.4,q,.14,.36,4.3);
    rod(n-s*2,1,q-3,n-s*1.4,-3,q,.68,shadow,true);
   }
   box(s*9,-7.8,q,2,8.5,2.41,shadow);
   lamp(s*7.96,-7.37,q,.2,6,.44);
   if(b<.29){
    box(s*9.1,-4.45,q,3.79,2.7,6.8,slate);
    for(let j=-1;j<=1;j++)box(s*9.1,-4.46,q+j*2.6,4,.2+2.67,.21,shadow);
    lamp(s*9.1,-4.55,q+3.42,2.69,.3,.07);
   }
  }
  if(noise(bay,s)>.47)for(let n=0;n<2;n++)rod(s*(9+n*.43),8.81,z-span*.5,s*(9+n*.43),8.81,z+span*.5,.178,n===0?brass:steel);
 }
}
export function createQuarry(root){
 const plate=texture('./quarry-steel.webp');
 const decking=new T.MeshLambertMaterial({map:texture('./quarry-deck.webp')});
 const stone=new T.MeshLambertMaterial({map:texture('./quarry-regolith.webp'),vertexColors:true});
 const metal=new T.MeshLambertMaterial({map:plate,emissive:0x0d0f17});
 // Plate dimensions stay consistent on a 14 m truss and a 1 m power box.
 metal.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   vec3 scale3=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   vec3 axis=abs(normal);
   vMapUv*=max(vec2(0.5),floor(0.5+vec2(axis.x>.5?scale3.z:scale3.x,axis.y>.5?scale3.z:scale3.y)*.192));`);
 };
 const lamps=new T.MeshBasicMaterial({color:new T.Color(2.8,.81,.23),toneMapped:false});
 const glow=new T.MeshBasicMaterial({color:0xff922a,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 glow.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 spot;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    spot=uv-.5;vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
    mvPosition.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    mvPosition.z+=.71;gl_Position=projectionMatrix*mvPosition;`);
  shader.fragmentShader='varying vec2 spot;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    diffuseColor.a*=.81*pow(max(0.,1.-2.*length(spot)),2.);
    #include <opaque_fragment>`);
 };
 const parts=[[new T.BoxGeometry(),metal],[new T.CylinderGeometry(1,1,1,6,1,true),metal],[new T.BoxGeometry(),lamps],[new T.PlaneGeometry(),glow]];
 // Continuous lining beneath the high-detail bays. Its low-detail return
 // also keeps the end of the pit closed when detail recedes into distance fog.
 const lining=new T.Group(),shell=batches(lining,parts);
 root.add(lining);
 for(const s of [-1,1]){
  shell.box(17*s,4,-305,4,36,728,slate);
  for(let j=0;j<40;j++){
   const z=47-j*18;
   const x=s*(11+2*noise(j,85));
   shell.box(x,20,z,4,5+noise(j,32)*7,8+noise(j,22)*9,shadow,.22*s*noise(j,-22));
   shell.box(x-s*2,20,z,.87,6,1.8,brass);
   shell.lamp(x-s*2.6,21,z,1.27,1.98,4,false);
   shell.box(x*1.11,0,z,5,26,8,slate);
  }
 }
 shell.box(0,-13.5,-308,36,1,731,slate);
 shell.box(0,8,-672,51,37,4,steel);
 shell.flush();
 const cells=[];
 for(let bay=0;bay<bays;bay++){
  const group=new T.Group(),z=top-(bay+.5)*span,kit=batches(group,parts);
  root.add(group);cells.push(group);cliff(stone,group,bay);road(group,z,decking);track(kit,z,bay);
  if(bay>0&&bay<11){
   if(bay%4!==0)crane(kit,bay%2?1:-1,z+15);
   if(bay%4!==2)gantry(kit,z-12,bay%3===0?13.6:9.25,bay%3!==0,bay%2?1:-1);
   if(bay%3===2)gantry(kit,z+8,23.7,false,0);
  }
  if(!bay){
   // Extend the track footing into the lip, where it is sunk into the rock.
   for(let i=0;i<10;i++){
    const w=12-.73*i;
    kit.box(1,-10.5-.4*i,55+1.48*i,w,5,1.55,shadow);
    if(i%2===0)kit.lamp(1,-7.9-.4*i,55+1.48*i,w-.6,.18,.34);
   }
   kit.box(0,-11,54,32,5,1.1,slate);
   kit.box(0,-8.9,54,15,1,1.1,brass);
  }
  kit.flush();
 }
 return function advance(travel){
  lining.visible=travel<398;
  for(let i=0;i<cells.length;i++){
   const near=top-i*span+travel;
   const cell=cells[i];
   cell.visible=near<span+35&&(travel< -108||near>-240);
   // The lunar lip hides the floor and machinery until the bank.
   for(let n=1;n<cell.children.length;n++)cell.children[n].visible=near>-295||n===1||n===4;

  }
 };
}

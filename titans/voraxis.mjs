// VORAXIS, the Star-Eater. One living armature drives every plate, rib and
// spine; the coils behind it are the same animal, half a kilometre long.
import {T,V,PI,TAU,mix,ease,rng,hex,Forge,alloy,brushed,plating,studio,neon,motes,mist,rest} from './kit.mjs';
import {ascent,dusk} from './forms/ascent.mjs';
import {magma,sky,basalt,value} from './land.mjs';

// One vertebra. x = flank, y = dorsal, z = toward the head, radius 1.
export function vertebra(kind){
 const f=new Forge(.55),g=new Forge(.5),r=rng(kind*77+5);
 const at=(th,rad,z)=>V(Math.sin(th)*rad,Math.cos(th)*rad,z);
 const N=12;for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU;f.face([at(a,.80,.42),at(b,.80,.42),at(b,.84,-.62),at(a,.84,-.62)],0x241b20)}
 const scale=(th,w,len,lift,col,rr=.88)=>{
  const h=w/2,z0=.40,P=(da,rad,z)=>at(th+da,rad,z);
  const fl=P(-h*.72,rr,z0),fr=P(h*.72,rr,z0),ml=P(-h,rr+lift*.35,z0-len*.42),mr=P(h,rr+lift*.35,z0-len*.42),tip=P(0,rr+lift*1.15,z0-len),rf=P(0,rr+.10,z0),rm=P(0,rr+.15+lift*.5,z0-len*.44);
  const c=hex(col),lo=c.clone().multiplyScalar(.62),hi=c.clone().multiplyScalar(1.22),edge=c.clone().multiplyScalar(1.7);
  f.tri(fl,rm,ml,lo);f.tri(fl,rf,rm,lo);f.tri(rf,mr,rm,hi);f.tri(rf,fr,mr,hi);f.tri(ml,rm,tip,lo.clone().multiplyScalar(.82));f.tri(rm,mr,tip,c);
  // rolled lip and underside
  const k=.955,sl=ml.clone().multiplyScalar(k),sr=mr.clone().multiplyScalar(k),st=tip.clone();st.x*=k;st.y*=k;
  f.face([ml,tip,st,sl],0x1a1115);f.face([tip,mr,sr,st],0x33161a);
  f.face([rf.clone().add(V(0,0,.02)),fr.clone().add(V(0,0,.02)),fr.clone().multiplyScalar(.95).add(V(0,0,.05)),fl.clone().multiplyScalar(.95).add(V(0,0,.05)),fl.clone().add(V(0,0,.02))],edge.multiplyScalar(.5));
 };
 const red=[0x8a1716,0x761414,0x981d18,0x681214],grey=[0x3a3339,0x463c42,0x2d272c];
 const pick=i=>((i*5+kind*3)%7)<4?red[(i+kind)%4]:grey[i%3];
 const off=kind?.20:0;
 for(const [i,th]of[-1.62,-1.06,-.50,.06,.62,1.18,1.70].entries())scale(th+off*.9-.06,.86,1.42+.34*r(),.24,pick(i));
 // belly: overlapping ribs with furnace light between them
 for(const s of[-1,1]){
  f.face([at(s*2.80,.92,.36),at(s*3.14,.97,.36),at(s*3.14,.94,-.5),at(s*2.80,.92,-.5)][s>0?'slice':'reverse'](),0x35191c);
  for(let j=0;j<3;j++){
   const a=1.92+j*.30,b=a+.17,rr=.93;const q=[at(s*a,rr,.36),at(s*b,rr,.36),at(s*(b+.05),rr+.02,-.42),at(s*(a+.05),rr+.02,-.42)];if(s<0)q.reverse();g.face(q,j===1?0xffb02a:0xff7c12);
  }
  for(let j=0;j<4;j++){const a=1.80+j*.30;const q=[at(s*(a-.03),.92,.42),at(s*(a+.09),1.0,.42),at(s*(a+.14),1.03,-.58),at(s*(a+.01),.92,-.58)];if(s<0)q.reverse();f.face(q,0x4a2424)}
 }
 return [f.geometry(),g.geometry()];
}
export function spine(){ // a swept dorsal blade, base at the origin
 const f=new Forge(.6),k=[[0,0,.26,.085],[.16,-.34,.24,.075],[.34,-.78,.17,.055],[.42,-1.26,.09,.032],[.36,-1.72,.004,.003]];
 const rings=k.map(([y,z,w,t])=>[V(0,y+w*.5,z+w*.1),V(-t,y,z),V(0,y-w*.6,z-.02),V(t,y,z)]);
 f.loft(rings,{col:(l,i)=>hex([0xc62a20,0x7d1417,0x2c1a1e,0xa01d1a][i<0?0:i%4]).multiplyScalar(.8+.1*l)});return f.geometry();
}
// Tapered horn along a bezier, triangular section.
export function horn(f,a,b,c,d,w,cols,n=9,flat=.6){
 const P=u=>{const v=1-u;return V().addScaledVector(a,v*v*v).addScaledVector(b,3*v*v*u).addScaledVector(c,3*v*u*u).addScaledVector(d,u*u*u)};
 const rings=[];for(let i=0;i<=n;i++){const u=i/n,p=P(u),t=P(Math.min(1,u+.02)).sub(P(Math.max(0,u-.02))).normalize(),s=V(0,0,1).cross(t).normalize(),q=t.clone().cross(s),ww=w*(1-u)**.8*(1+.12*Math.sin(u*26))+.002;
  rings.push([p.clone().addScaledVector(s,ww),p.clone().addScaledVector(q,ww*flat),p.clone().addScaledVector(s,-ww*.8),p.clone().addScaledVector(q,-ww*flat)].reverse())}
 f.loft(rings,{col:(l,i)=>hex(cols[i<0?0:i%cols.length]).multiplyScalar(1-.045*l)});
}
export async function create({renderer,low}){
 const rt=studio(renderer,{sky:0x5a1030,ground:0xb02a12,power:1.0,blur:.03,panels:[[0xffd0c0,6,[-.4,1,.5],6,2.4],[0xff8a50,5,[0,-1,.3],10,4],[0xff4a5a,3,[1,.2,-.4],3,6],[0xff9ab0,2.6,[-1,.3,.2],2,5],[0xffffff,2.4,[.3,.5,1],2.4,1.2]]});
 const env=rt.texture,boss=new T.Group();
 const armour=alloy({plate:brushed(4),envMap:env,envMapIntensity:.62,roughness:.92,metalness:.5},{rim:0xff4a3c,rimPower:.34,rimWidth:2.6,rimDir:[0,.8,-.1]});
 const kinds=[vertebra(0),vertebra(1)],m4=new T.Matrix4(),X=V(),Y=V(),Z=V(),P=V();await rest();
 const [{build:maw},{build:hydra}]=await Promise.all([import('./forms/maw.mjs'),import('./forms/hydra.mjs')]);
 const body=await ascent({env,low,first:maw,higher:hydra,color:0xff8a2a,bolt:0xff5a30});boss.add(body.group);
 // ---- setting: the forge at the bottom of the world
 await rest();
 const world=new T.Group(),dome=sky({top:0x3a0a26,mid:0x74163c,low:0x9c1c40,glow:0xc22a3c,glowY:-.02,glowW:.12,cloud:0x6a1430,cloudPower:.55,cloudY:.16,band:.12,stars:0});world.add(dome);
 const steel=alloy({plate:plating(23,{cells:2}),envMap:env,envMapIntensity:.42,roughness:1,metalness:.7}),rockM=basalt({env,envPower:.32,glow:0xff4a1a,power:2.2,normal:1.4,under:[0xff3a14,-.5,-3.0,1.3],heat:.35});
 const f=new Forge(.22),r=rng(71),lamps=[],W=2.7;
 for(let j=0;j<27;j++)for(let i=-13;i<=13;i++){
  const x=i*W+(j%2?W*.5:0),z=11-j*W,w=Math.abs(x),lane=w<7.4+1.8*value(z*.12,3);
  if(!lane&&r()<.42+.014*Math.max(0,w-12))continue;
  if(j>17&&r()<(j-17)*.09)continue;
  const y=(lane?-.06*r():-.35-r()*.9+(w>15?r()*2.6*ease(14,26,w):0)),h=3.2;
  f.box(x+(r()-.5)*.1,y-h/2,z+(r()-.5)*.1,W*.965,h,W*.965,{bevel:.10,side:0x3a2c33,cap:hex(0x4a3f48).multiplyScalar(.75+.5*r()),lip:0x6a5660});
  if(!lane&&w>13&&r()<.18){const hh=1.2+r()*3.6;f.box(x,y+hh/2,z,W*.8,hh,W*.8,{bevel:.12,side:0x33262d,cap:0x4d4049,lip:0x6a5660});if(r()<.7)lamps.push({points:[V(x-W*.3,y+hh*.7,z+W*.41),V(x+W*.3,y+hh*.7,z+W*.41)],color:0xff8a2a,width:1})}
 }
 world.add(f.mesh(rockM));
 const sea=magma({w:900,l:700,col:[1,.30,.06],hot:[1,.82,.38],skin:[.28,.02,.03],scale:.045,flow:.05});sea.position.set(0,-2.6,-300);world.add(sea);
 await rest();
 // foundry silhouettes
 const b=new Forge(.1),panes=[];
 const stack=(x,z,h,w)=>{b.rod(V(x,-3,z),V(x,h,z),w,12,{r2:w*.72,col:0x3a2230});for(let i=1;i<5;i++)b.rod(V(x,h*i/5,z),V(x,h*i/5+w*.4,z),w*(1.18-.05*i),12,{col:0x55303c});panes.push({points:[V(x-w*.7,h+.1,z+w*.4),V(x+w*.7,h+.1,z+w*.4)],color:0xff8a30,width:1.6})};
 const plumes=[];for(const [x,z,h,w]of[[-33,-66,33,2.3],[-41,-84,21,2.2],[-26,-104,15,1.6],[20,-128,20,1.6],[12,-130,17,1.3],[37,-80,24,2.0],[45,-60,12,2.2],[-17,-140,13,1.4]]){stack(x,z,h,w);const o=mist({w:w*5.4,h:h*.62+13,color:0xe0a6a4,power:.42,seed:x+50,scale:[.8,1.3],speed:.03,additive:false,fade:.55});o.position.set(x+w,h+(h*.62+13)*.5-1,z);world.add(o);plumes.push(o)}
 const truss=(x0,x1,y,z,h)=>{b.box((x0+x1)/2,y,z,x1-x0,1.1,3,{bevel:.1,side:0x3c2430,cap:0x4d3040});b.box((x0+x1)/2,y+h,z,x1-x0,.7,2.6,{bevel:.1,side:0x3c2430,cap:0x4d3040});const n=Math.round((x1-x0)/6);for(let i=0;i<=n;i++){const x=mix(x0,x1,i/n);b.rod(V(x,y,z+1),V(x,y+h,z+1),.26,6,{col:0x4a2c3a});if(i<n)b.rod(V(x,y+(i%2?h:0),z+1),V(x+(x1-x0)/n,y+(i%2?0:h),z+1),.22,6,{col:0x4a2c3a});panes.push({points:[V(x+1,y+.7,z+1.6),V(x+2.6,y+.7,z+1.6)],color:0xffa040,width:.8});if(i%3===0){b.box(x,y*.5-1.5,z,2.2,y,2.2,{bevel:.1,side:0x33202b,cap:0x452b38});for(let k=0;k<5;k++)b.rod(V(x-1.4,y*k/5,z+1.3),V(x+1.4,y*(k+1)/5,z+1.3),.18,5,{col:0x55333f})}}};
 truss(-14,58,14,-118,3.2);truss(-62,-10,10.5,-150,2.6);truss(10,70,7.4,-150,2.2);
 for(const [x,y,z,w,h,d]of[[-46,8,-72,26,20,16],[-56,18,-92,30,42,20],[45,7,-86,24,9,12],[58,14,-104,28,40,22],[62,6,-70,26,16,16],[-38,3,-54,14,9,12]]){b.box(x,y,z,w,h,d,{bevel:.5,side:0x2f1c27,cap:0x3c2532,lip:0x5a3642});for(let i=0;i<w*h*.05;i++){const px=x-w*.42+r()*w*.84,py=y-h*.4+r()*h*.8;panes.push({points:[V(px-.5,py,z+d/2+.1),V(px+.5+r(),py,z+d/2+.1)],color:r()<.2?0xff9a40:0xff5a18,width:.6+r()*.7})}for(let i=0;i<4;i++)b.box(x+(r()-.5)*w,y+h*.5+r()*2,z+(r()-.5)*d,3+r()*5,3+r()*7,4,{bevel:.2,side:0x2f1c27,cap:0x3c2532})}
 await rest();
 // the glazed crane-house on the right
 for(let i=0;i<7;i++)panes.push({points:[V(34.5+i*3.4,6.2,-79.8),V(37+i*3.4,6.2,-79.8)],color:0xffa838,width:3.2});
 world.add(b.mesh(steel));const windows=neon([...panes,...lamps],{width:.40,core:.4,power:.7});windows.renderOrder=5;world.add(windows);
 await rest();
 // far coils of the same serpent
 const FAR=30,coilA=kinds.map(([g],k)=>{const m=new T.InstancedMesh(g,armour.clone(),FAR);m.material.fog=true;m.material.onBeforeCompile=armour.onBeforeCompile;m.material.customProgramCacheKey=armour.customProgramCacheKey;m.frustumCulled=false;m.userData.stay=true;world.add(m);return m}),coilF=kinds.map(([,g])=>{const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({vertexColors:true,color:0xd06038,toneMapped:false,side:T.DoubleSide}),FAR);m.frustumCulled=false;m.userData.stay=true;world.add(m);return m});
 const loops=[[-21,-6,-74,15.5,15.5,3.4,1],[6,-6.5,-92,24,12,3.8,-1]];
 function coil(t){const n=[0,0];loops.forEach(([x,y,z,rx,ry,rad,dir],l)=>{for(let i=0;i<FAR;i++){const a=PI*(1.08*((i+(t*.25*1)%2)/FAR)-.04),k=i&1;P.set(x-Math.cos(a)*rx*dir,y+Math.sin(a)*ry,z);Z.set(-Math.sin(a)*rx*dir,-Math.cos(a)*ry,0).normalize();Y.set(-Math.cos(a)*dir,Math.sin(a),.75).normalize();X.crossVectors(Y,Z).normalize();Y.crossVectors(Z,X).normalize();m4.makeBasis(X.clone().multiplyScalar(rad),Y.clone().multiplyScalar(rad),Z.clone().multiplyScalar(rad)).setPosition(P);if(n[k]<FAR){coilA[k].setMatrixAt(n[k],m4);coilF[k].setMatrixAt(n[k],m4);n[k]++}}});for(const m of[...coilA,...coilF])m.instanceMatrix.needsUpdate=true}
 const hazes=[[0,-3,-60,190,24,0xff3a2a,.55,3],[0,-3,-112,300,34,0xe02c3c,.6,6],[-24,-2,-28,60,13,0xff4a24,.30,8],[24,-2,-28,60,13,0xff4a24,.30,9]].map(([x,y,z,w,h,c,p,s])=>{const o=mist({w,h,color:c,power:p,seed:s,scale:[2.2,.6]});o.position.set(x,y+h*.5,z);world.add(o);return o});
 const embers=motes(240,{size:[62,46,80],color:0xff5a18,color2:0xffc060,px:1.9,speed:.5,seed:12,power:1.1});embers.position.set(0,19,-32);world.add(embers);
 // the higher form puts out the sky and stirs up the sea
 const night=dusk(),D=dome.material.uniforms,L=sea.material.uniforms;
 night.srgb(D.top.value,0x080107).srgb(D.mid.value,0x240510).srgb(D.low.value,0x6a0c12).srgb(D.glow.value,0xff3a14).srgb(D.cloud.value,0x9c1408).vec(L.a.value,[1,.36,.05]).vec(L.c.value,[.12,.008,.012]).vec(D.k.value,[-.02,.17,1.0,.18]);hazes.forEach(o=>night.srgb(o.material.uniforms.tint.value,0xd8200a));plumes.forEach(o=>night.srgb(o.material.uniforms.tint.value,0x4a1210));
 return {boss,world,env:rt,fog:{color:0x7a1a34,density:.0068},light:{hemi:[0xffb0a8,0x7a2010,1.0],key:[0xffcfc0,2.1,-3,9,5],fill:[0xff8a5a,1.5,3,-4,7],kick:[0xff4060,1.6,5,4,-7]},
  dark:{fog:0x3a0810,density:.0074,hemi:[0xb05048,0x5a1408,.62],key:[0xffc8a8,2.0,-3,9,5],fill:[0xff6a30,2.6,1,-5,6],kick:[0xff2a30,2.4,5,4,-7]},depth:54,tilt:.105,bloom:1.0,vignette:.3,strikes:true,
  get fit(){return body.fit},get low(){return body.low},get higher(){return body.hi},
  frame(s){
   const {t,thump}=s,m=s.motion;body.frame(s);night.set(body.hi);const h=body.hi;
   dome.tick(t);sea.tick(t,1+.12*thump+.30*h);plumes.forEach(o=>o.tick(t));hazes.forEach(o=>o.tick(t));embers.tick(t);coil(m?t:0);windows.power(.62+.12*thump);
  },
  dispose(){rt.dispose()}};
}

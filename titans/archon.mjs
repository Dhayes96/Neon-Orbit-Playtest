// ARCHON, the Iron Verdict. Marble plate over a black iron frame, one arm
// rebuilt from someone else's machine, and the scales it weighs you with.
import {T,V,rng,Forge,studio,neon,motes,mist,noiseField,dataMap,normals,once,rest} from './kit.mjs';
import {ascent,dusk} from './forms/ascent.mjs';
import {mirrorFloor,mirrored} from './land.mjs';

export async function create({renderer,low}){
 const rt=studio(renderer,{sky:0xb9c0cc,ground:0x5a5a60,power:.85,blur:.03,panels:[[0xffffff,5.5,[0,1,-.35],5,5],[0xfff0dc,3.0,[-1,.4,.4],2,7],[0xdfeaff,2.2,[1,.5,.3],2,6],[0xffd9a8,1.6,[0,-1,.4],8,3],[0x101218,1,[.3,.05,1],5,3.2]]});
 const env=rt.texture,boss=new T.Group();
 const [{build:executioner},{build:tribunal}]=await Promise.all([import('./forms/executioner.mjs'),import('./forms/tribunal.mjs')]);
 const body=await ascent({env,low,first:executioner,higher:tribunal,color:0xffb46a,bolt:0xffd08a,swell:1.10});boss.add(body.group);
 // ---------------------------------------------------------------- the hall
 await rest();
 const world=new T.Group(),set=new T.Group();world.add(set);
 const st=once('hall',()=>{const n=512,a=noiseField(n,6,7,3),b=noiseField(n,30,4,5);const g=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,l=(x%256<3||y%128<3)?1:0;g[i]=a[i]*.18+b[i]*.05-l*.16}return {n:normals(g,n,2.2),map:dataMap(n,(x,y,i)=>{const l=(x%256<3||y%128<3)?.80:1,k=(.80+.34*(a[i]-.5)+.12*(b[i]-.5))*l;return [k,k,k*1.012]},true)}});
 const conc=new T.MeshStandardMaterial({vertexColors:true,map:st.map,normalMap:st.n,roughness:.78,metalness:0,envMap:env,envMapIntensity:.55});
 const f=new Forge(.06),r=rng(515),strips=[],P=[0x71747e,0x838690,0x5e626c];
 await rest();
 // stair and flanking blocks
 const steps=38;for(let i=0;i<steps;i++)f.box(0,.35+i*.62,-64-i*1.35,31,.72,1.5,{bevel:.05,side:0x8a8d96,cap:0xa8abb4,lip:0xc4c6cc});
 for(const s of[-1,1]){
  for(const [x,y,z,w,h,d]of[[23.5,4.5,-60,15,9,12],[33,6,-54,14,12,16],[21,9.5,-72,12,19,11],[31,10.5,-71,13,21,14],[20.5,13.5,-83,11,27,10],[29.5,15.5,-85,12,31,12],[19.5,17.5,-95,9.6,35,10],[27,20.5,-98,12,41,13],[42,11,-68,14,22,18],[41,18,-90,16,36,16],[15.2,4.6,-68,3.0,9.2,5],[15.2,9.2,-78,3,18.4,5],[15.2,14.2,-90,3,28,6]]){f.box(s*x,y-.2,z,w,h,d,{bevel:.14,side:P[(x|0)%3],cap:0xb4b7bf,lip:0xd4d6da});if(r()<.85){const k=1+(r()*2|0);for(let i=0;i<k;i++){const px=s*x+(r()-.5)*w*.7,hh=2+r()*4.4;strips.push({points:[V(px,y+h*.5-hh-.4,z+d/2+.08),V(px,y+h*.5-.5+(r()<.4?hh*.5:0),z+d/2+.08)],color:0xffd09a,width:.6+.5*r()})}}}
  // colossal slab columns
  for(let i=0;i<9;i++){const x=s*(20+i*4.6+(i%2)*1.4),z=-104-(i*37%5)*5+(i>4?(i-4)*11:0),w=3.6+(i*13%4)*.8;f.box(x,54,z,w,112,w*1.2,{bevel:.2,side:P[(i+1)%3],cap:0xa4a8b2,lip:0xc4c8d0});f.box(x+s*w*.62,50,z+1.4,w*.4,104,w*.6,{bevel:.1,side:0x7c808a,cap:0x9498a2});const y0=18+r()*24,l=9+r()*17;strips.push({points:[V(x-w*.18,y0,z+w*.6+.1),V(x-w*.18,y0+l,z+w*.6+.1)],color:0xffdcae,width:1.5});if(i%2)strips.push({points:[V(x+w*.25,y0+l*1.4,z+w*.6+.1),V(x+w*.25,y0+l*1.4+7,z+w*.6+.1)],color:0xffdcae,width:.8})}
  for(let i=0;i<4;i++)f.box(s*(6.5+i*3.6),56,-132-i*2,2.2,116,3,{bevel:.2,side:0x9a9ea8,cap:0xb4b8c2,lip:0xd4d8e0});
 }
 set.add(f.mesh(conc));
 const lights=neon(strips,{width:1.15,core:.32,power:1});lights.renderOrder=5;set.add(lights);
 await rest();
 // broken halo high in the nave
 const crownG=new T.Group(),cf=new Forge(.08);for(let i=0;i<30;i++){const a=.5+i/30*4.6,b=.5+(i+1)/30*4.6,q=(R,y,t)=>V(Math.sin(t)*R,y,Math.cos(t)*R);cf.face([q(15,0,a),q(15,0,b),q(15,5,b),q(15,5,a)],0xaaaeb8);cf.face([q(11.4,5,a),q(11.4,5,b),q(11.4,0,b),q(11.4,0,a)],0xc4c4c4);cf.face([q(11.4,0,a),q(11.4,0,b),q(15,0,b),q(15,0,a)],0xd4d0c8)}crownG.add(cf.mesh(conc));crownG.add(neon([1.2,2.4,3.6].map(y=>Array.from({length:31},(_,i)=>{const t=.5+i/30*4.6;return V(Math.sin(t)*11.3,y,Math.cos(t)*11.3)})),{width:.5,core:.45,power:.7,color:0xffe2b8}));crownG.position.set(13,52,-86);crownG.rotation.set(.16,0,-.10);world.add(crownG);
 const heaven=new T.Mesh(new T.SphereGeometry(900,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{night:{value:0}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',fragmentShader:'varying vec3 d;uniform float night;void main(){vec3 n=normalize(d);float a=atan(n.x,-n.z);vec3 c=mix(vec3(.56,.58,.63),vec3(.20,.22,.27),smoothstep(.0,.42,abs(a)));c+=vec3(.42,.42,.42)*exp(-a*a*34.)*smoothstep(-.1,.7,n.y);c*=mix(.86,1.05,smoothstep(0.,.5,n.y));c=mix(c,vec3(.040,.012,.022)+vec3(.40,.050,.026)*exp(-a*a*22.)*(smoothstep(-.05,.16,n.y)-.72*smoothstep(.14,.50,n.y)),night);gl_FragColor=vec4(min(c,vec3(1.)),1.);}'}));heaven.frustumCulled=false;heaven.renderOrder=-10;world.add(heaven);
 const shafts=[[-3,40,-118,16,92,.55],[5,42,-124,9,96,.5],[-14,38,-112,10,86,.28],[15,40,-112,9,86,.28]].map(([x,y,z,w,h,p],i)=>{const o=mist({w,h,color:0xfff6e8,power:p,seed:2+i*3,scale:[1,.12],speed:.008,fade:.02});o.position.set(x,y,z);world.add(o);return o});
 const veil=[[0,7,-70,150,18,.20],[0,16,-100,170,34,.26]].map(([x,y,z,w,h,p],i)=>{const o=mist({w,h,color:0xe8ecf4,power:p,seed:7+i,scale:[2,.5],speed:.02});o.position.set(x,y,z);world.add(o);return o});
 const twin=low?null:mirrored(set);if(twin)world.add(twin);
 const floor=mirrorFloor({deep:[.36,.37,.40],sheen:[.62,.64,.69],far:[.62,.64,.68],farRange:[-96,-150],clear:.46,map:st.map,gold:[1,.80,.52],uniforms:{night:{value:0}},head:'uniform float night;',tail:'c=mix(c,vec3(.13,.030,.036),o*night);',body:`
   c=mix(vec3(.20,.21,.24),vec3(.50,.52,.57),f)*(.62+grain*.5);
   float tile=max(seam(p.x*.125+.5,.0035),seam(p.y*.105,.0035));c*=1.-.62*tile;
   float ring=length((p-vec2(0.,-46.))*vec2(1.,1.));float g=line(ring-33.,.09)+line(p.y+44.5,.06)*step(abs(p.x),30.);
   c*=mix(vec3(1.),vec3(.17,.12,.15),night);vec3 ink=mix(gold,vec3(1.,.20,.08),night);c+=ink*(min(g,1.)*.75+haze(ring-33.,.8)*mix(.18,.34,night))*(1.+charge);c+=mix(vec3(.30,.26,.20),vec3(.42,.07,.03),night)*haze(p.x,3.4)*smoothstep(10.,-52.,p.y);`});world.add(floor);
 const dust=motes(110,{size:[56,40,70],color:0xfff0d8,color2:0xffffff,px:1.0,speed:.10,mode:1,seed:9,power:.55});dust.position.set(0,18,-34);world.add(dust);
 // the higher form rules an eclipse: the lamps bleed, and the light behind it goes out
 const night=dusk(),H=heaven.material.uniforms,F=floor.material.uniforms;
 night.num(H.night,'value',1).color(conc.color,0x2c2a34).num(conc,'envMapIntensity',.16).vec(lights.material.uniforms.gain.value,[1,.20,.12]).num(F.night,'value',1);
 for(const o of shafts)night.srgb(o.material.uniforms.tint.value,0xb01c10);for(const o of veil)night.srgb(o.material.uniforms.tint.value,0x5a0e12);
 return {boss,world,env:rt,fog:{color:0x8b909d,density:.0046},light:{hemi:[0xe2eaf8,0x5a544c,.62],key:[0xffffff,2.1,1,9,-5],fill:[0xfff2e0,2.0,-5,6,7],kick:[0xbfe4ff,.8,6,2,3]},
  dark:{fog:0x1c0c12,density:.0072,hemi:[0xc8b0b4,0x4a1610,.50],key:[0xffd8b8,1.7,1,9,-5],fill:[0xffe4cc,1.9,-5,6,7],kick:[0xff3a1c,2.6,5,-2,4]},depth:58,tilt:.105,bloom:.86,vignette:.26,knee:.80,strikes:true,
  get fit(){return body.fit},get low(){return body.low},get higher(){return body.hi},
  frame(s){
   const {t,thump,heat}=s;body.frame(s);const h=body.hi;night.set(h);
   shafts.forEach(o=>o.tick(t));veil.forEach(o=>o.tick(t));dust.tick(t);floor.tick(t,heat+thump*.3);lights.power(.88+(.12+.10*h)*thump);
  },
  dispose(){rt.dispose()}};
}

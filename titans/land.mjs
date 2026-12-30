// Ground, rock, fluid and sky pieces shared by the boss settings.
// Stage space: metres, camera near (0,5,14) looking down -z, floor at y=0.
import {T,V,TAU,PI,clamp,mix,ease,rng,hex,Forge,stone,crackField,dataMap,normals,noiseField,texture,once,halo,neon} from './kit.mjs';

const lattice=(()=>{const r=rng(90210),g=new Float32Array(65536);for(let i=0;i<65536;i++)g[i]=r();return g})();
export function value(x,y){
 const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
 const q=(a,b)=>lattice[((b&255)<<8)|(a&255)];
 return mix(mix(q(i,j),q(i+1,j),u),mix(q(i,j+1),q(i+1,j+1),u),v);
}
export const fbm=(x,y,o=5)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*value(x,y);t+=a;a*=.5;x=x*2.03+17.1;y=y*2.03+9.7}return s/t};
export const ridge=(x,y,o=5)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){const v=1-Math.abs(2*value(x,y)-1);s+=a*v*v;t+=a;a*=.5;x=x*2.07+5.3;y=y*2.07+13.9}return s/t};

// Height field over x0..x1, z0..z1. `shape(x,z)` returns metres, `paint(x,y,z,slope,col)` tints.
export function terrain({x0,x1,z0,z1,nx,nz,shape,paint,uv=.05,material,skew}){
 const p=[],c=[],u=[],idx=[],col=new T.Color(),heat=[];
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  let x=mix(x0,x1,i/nx),z=mix(z0,z1,skew?skew(j/nz):j/nz);
  x+=(value(i*.9,j*.9)-.5)*(x1-x0)/nx*.7;z+=(value(i*.9+40,j*.9)-.5)*Math.abs(z1-z0)/nz*.5;
  p.push(x,shape(x,z),z);u.push(x*uv,z*uv);
 }
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const a=j*(nx+1)+i,b=a+1,d=a+nx+1,e=d+1;
  if((i+j)&1)idx.push(a,b,d,b,e,d);else idx.push(a,b,e,a,e,d);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));
 // rows run away from the viewer, so the winding faces up when z1<z0
 if(z1>z0)for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];
 g.setIndex(idx);g.computeVertexNormals();
 const n=g.attributes.normal;
 for(let i=0;i<p.length/3;i++){col.setRGB(1,1,1);const h=paint?.(p[3*i],p[3*i+1],p[3*i+2],n.getY(i),col);heat.push(h===undefined?1:h);c.push(col.r,col.g,col.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('heat',new T.Float32BufferAttribute(heat,1));
 const m=new T.Mesh(g,material);m.frustumCulled=false;return m;
}
// A leaning, splintered fang of rock written into a forge.
export function fang(f,x,y,z,h,r,seed,{lean=.12,sides=7,col=0x55505e,tip=.02,twist=.3,split=true}={}){
 const q=rng(seed),rings=[],lx=(q()-.5)*2*lean*h,lz=(q()-.5)*lean*h,levels=8,a0=q()*6;
 if(split&&h>9)for(let i=0;i<3;i++){const a=q()*TAU;fang(f,x+Math.sin(a)*r*.8,y,z+Math.cos(a)*r*.7,h*(.32+.36*q()),r*(.4+.25*q()),seed*7+i,{lean:lean*1.3,sides:6,col,tip,twist,split:false})}
 const wob=Array.from({length:sides},()=>.7+.6*q());
 for(let k=0;k<=levels;k++){
  const u=k/levels,w=r*(1-u)**.86*(1+.2*(q()-.5))+r*tip,ring=[];
  for(let i=0;i<sides;i++){const a=a0+i/sides*TAU+u*twist,m=w*wob[i]*(1+.22*(q()-.5));ring.push(V(x+lx*u*u+m*Math.sin(a),y+h*u+(k&&k<levels?(q()-.5)*h*.09:0),z+lz*u*u+m*Math.cos(a)*.9))}
  rings.push(ring);
 }
 const base=hex(col);
 f.loft(rings,{capA:false,col:(k,i)=>{const s=.62+.6*((i*37+k*17+seed)%11)/11;return base.clone().multiplyScalar(s*(.62+.5*Math.max(0,k)/levels))}});
}
// Hot fissures on dark stone. The mask is a baked crack network.
export const fissure=(seed=4,count=7)=>once('fissure'+seed+count,()=>{
 const n=512,f=crackField(n,count,seed,.05),g=crackField(n,count*3,seed+9,.05),b=noiseField(n,4,4,seed+2);
 return dataMap(n,(x,y,i)=>{const gate=ease(.44,.62,b[i]),w=.05+.09*gate,a=Math.max(0,1-f[i]/w)*gate,s=Math.max(0,1-g[i]/.09)*ease(.55,.7,b[i])*.5;const v=Math.max(a**1.4,s),h=Math.max(0,1-f[i]/.42)**2*gate*.16;return [v+h,(v**2)*.62+h*.3,v**4*.42+h*.07]},true);
});
// Split flagstones: broad worn faces, black joints, chipped lips.
export const flags=(seed=8,count=4)=>once('flags'+seed+count,()=>{
 const n=512,f=crackField(n,count,seed,.035),e=crackField(n,count*4,seed+4,.05),a=noiseField(n,5,7,seed+1),b=noiseField(n,40,4,seed+2),h=new Float32Array(n*n);
 for(let i=0;i<h.length;i++){const w=.018+.03*a[i];h[i]=ease(0,w*2.6,f[i])*.55+ease(0,.12,e[i])*.10*ease(.5,.64,a[i])+a[i]*.62+b[i]*.12}
 return {height:h,normalMap:normals(h,n,6),
  map:dataMap(n,(x,y,i)=>{const k=(.16+.84*ease(.004,.05,f[i]))*(.72+.8*(a[i]-.5)+.3*(b[i]-.5));return [k,k*.985,k*.98]},true),
  orm:dataMap(n,(x,y,i)=>[1,clamp(.50+.75*(a[i]-.42)+.35*(b[i]-.5)+(f[i]<.05?.3:0)),0])};
});
// A sheer-sided block of country rock with a flat, chipped crown.
export function mesa(f,cx,cz,w,d,top,bottom,seed,{col=0x4c4855,crown=0x6c6876,points=26,levels=6,batter=.12}={}){
 const q=rng(seed),jag=Array.from({length:points},()=>.80+.34*q()),a0=q()*6,base=hex(col),cap=hex(crown),rings=[];
 const edge=(i,u)=>{const a=a0+i/points*TAU,s=Math.sin(a),c=Math.cos(a),k=1/Math.pow(Math.abs(s)**3.4+Math.abs(c)**3.4,1/3.4)*jag[i]*(1+batter*(1-u)*(1+.5*Math.sin(i*2.4)));return [cx+s*k*w*.5,cz+c*k*d*.5]};
 const H=top-bottom,shift=Array.from({length:points},()=>q());
 for(let l=0;l<=levels;l++){
  const u=l/levels;rings.push(Array.from({length:points},(_,i)=>{const [x,z]=edge(i,u),n=1+(l&&l<levels?(q()-.5)*.075:0);return V(cx+(x-cx)*n,bottom+H*Math.min(1,u+(l&&l<levels?(shift[i]-.5)*.12:0))-(l===levels?shift[i]*H*.022:0),cz+(z-cz)*n)}));
 }
 f.loft(rings,{capA:false,capB:false,col:(l,i)=>base.clone().multiplyScalar((.5+.55*((i*31+l*3+seed)%9)/9)*(.42+.58*l/levels))});
 const lip=rings[levels],mid=lip.map(p=>V(mix(cx,p.x,.86),top+H*.012*Math.sin(p.x),mix(cz,p.z,.86)));
 for(let i=0;i<points;i++){const j=(i+1)%points,k=.75+.4*((i*17)%5)/5;f.tri(lip[i],lip[j],mid[j],cap.clone().multiplyScalar(k*1.1));f.tri(lip[i],mid[j],mid[i],cap.clone().multiplyScalar(k*1.1));f.tri(mid[i],mid[j],V(cx,top,cz),cap.clone().multiplyScalar(k*.8))}
 return {lip,edge:i=>lip[i%points],rings};
}
// `under`: light from molten ground, [colour, y where it starts, y where it is full, power].
export function basalt({color=0xffffff,env,envPower=.35,glow=0xff5a2a,power=2.4,rough=.86,normal=1.2,seed=5,crack=true,slab=false,under,heat=1,metal=.04,cracks=4}={}){
 const s=slab?flags(seed+3):stone(seed);
 const m=new T.MeshStandardMaterial({color,vertexColors:true,map:s.map,normalMap:s.normalMap,roughness:slab?1:rough,metalness:metal,envMap:env,envMapIntensity:envPower,...(slab?{roughnessMap:s.orm}:{})});
 m.normalScale.setScalar(normal);
 if(crack){m.emissive=hex(glow);m.emissiveIntensity=power;m.emissiveMap=fissure(cracks)}
 const u={underColor:{value:hex(under?under[0]:0).multiplyScalar(under?under[3]??1:0)},underRange:{value:new T.Vector2(under?under[1]:0,under?under[2]:-1)},burn:{value:heat}};
 m.userData.u=u;
 m.onBeforeCompile=q=>{
  Object.assign(q.uniforms,u);
  q.vertexShader='attribute float heat;varying float vHeat,vRise;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHeat=heat;vRise=(modelMatrix*vec4(position,1.)).y;');
  q.fragmentShader='varying float vHeat,vRise;uniform vec3 underColor;uniform vec2 underRange;uniform float burn;\n'+q.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   float sink=smoothstep(underRange.x,underRange.y,vRise);
   totalEmissiveRadiance*=burn*(vHeat+sink*1.3);
   totalEmissiveRadiance+=underColor*sink*(.25+3.*diffuseColor.rgb)*(.6+.4*normal.y*0.+.4);`);
 };
 m.customProgramCacheKey=()=>'ground';
 return m;
}
// Molten river: advected folds, dark skin, bright seams. Display-referred.
export function magma({w,l,col=[.95,.2,.12],hot=[1,.72,.4],skin=[.09,.015,.03],scale=.05,seg=[1,1],flow=.05}={}){
 const map=once('mag',()=>{const n=256,a=noiseField(n,6,6,31),b=noiseField(n,9,5,77,true),c=crackField(n,7,13,.12);return dataMap(n,(x,y,i)=>[a[i],b[i],clamp(c[i])])});
 const m=new T.ShaderMaterial({fog:true,uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{map:{value:null},time:{value:0},a:{value:V(...col)},b:{value:V(...hot)},c:{value:V(...skin)},s:{value:scale},flow:{value:flow},power:{value:1}}]),
  vertexShader:`varying vec2 p;
   #include <fog_pars_vertex>
   void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
   #include <fog_vertex>
   }`,
  fragmentShader:`varying vec2 p;uniform sampler2D map;uniform float time,s,flow,power;uniform vec3 a,b,c;
   #include <fog_pars_fragment>
   void main(){vec2 q=p*s;vec3 n=texture2D(map,q*.6+vec2(time*flow*.2,time*flow)).rgb;
   vec3 m=texture2D(map,q+n.rg*.22+vec2(0.,time*flow*1.5)).rgb;
   float v=smoothstep(.34,.0,m.b)*.8+smoothstep(.52,.84,m.g)*.6+n.r*.34;
   v*=.86+.2*sin(time*.7+n.r*9.);
   vec3 k=mix(c,a,smoothstep(.18,.72,v));k=mix(k,b,smoothstep(.72,1.25,v));
   gl_FragColor=vec4(k*power,1.);
   #ifdef USE_FOG
   float f=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);gl_FragColor.rgb=mix(gl_FragColor.rgb,pow(fogColor,vec3(.4545)),f);
   #endif
   }`});
 m.uniforms.map.value=map;
 const g=new T.PlaneGeometry(w,l,...seg);g.rotateX(-PI/2);
 const o=new T.Mesh(g,m);o.tick=(t,k=1)=>{m.uniforms.time.value=t;m.uniforms.power.value=k};return o;
}
// Night dome with a horizon glow, painted cloud and optional stars.
export function sky({top=0x05060e,mid=0x0b0d1a,low=0x2a1424,glow=0x7a2236,glowY=-.02,glowW=.14,cloud=0x2a2c3e,cloudPower=.7,cloudY=.17,stars=1,band=.12,radius=5200}={}){
 const map=once('cloud',()=>{const n=512,a=noiseField(n,5,7,411),b=noiseField(n,11,6,97);return dataMap(n,(x,y,i)=>[a[i],b[i],a[i]*.6+b[i]*.4])});
 const L=c=>hex(c).convertLinearToSRGB();
 const m=new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,fog:false,uniforms:{map:{value:map},time:{value:0},top:{value:L(top)},mid:{value:L(mid)},low:{value:L(low)},glow:{value:L(glow)},cloud:{value:L(cloud)},k:{value:new T.Vector4(glowY,glowW,cloudPower,cloudY)},stars:{value:stars},band:{value:band},dim:{value:1},veil:{value:1}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.9998;}',
  fragmentShader:`varying vec3 d;uniform sampler2D map;uniform float time,stars,band,dim,veil;uniform vec3 top,mid,low,glow,cloud;uniform vec4 k;
   float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
   void main(){vec3 n=normalize(d);float y=n.y;
    vec3 c=mix(low,mid,smoothstep(-.02,.2,y));c=mix(c,top,smoothstep(.12,.62,y));
    float a=atan(n.x,-n.z);
    vec2 q=vec2(a*.75,y*1.9);
    vec3 m=texture2D(map,q*.42+vec2(time*.0012,.1)).rgb,m2=texture2D(map,q*1.1+m.xy*.12-vec2(time*.002,0.)).rgb;
    float v=smoothstep(.44,.78,m.r*.62+m2.g*.42)*exp(-pow((y-k.w)/band,2.));
    if(stars>0.){
     for(int i=0;i<2;i++){float s=i==0?190.:90.;vec3 g=n*s,f=floor(g),r=fract(g)-.5;float e=h(f+float(i)*7.);
      if(e>.988){vec3 o=(vec3(h(f+3.),h(f+5.),h(f+9.))-.5)*.6;float w=max(0.,1.-length(r-o)*(i==0?4.6:5.6));c+=stars*w*w*(.35+.65*h(f+1.))*(.75+.25*sin(time*2.+e*4000.))*vec3(.82,.88,1.)*smoothstep(-.02,.12,y)*(1.-v*.9);}}
    }
    c=mix(c,cloud*(.55+m2.b*.9),v*k.z);
    c+=glow*exp(-pow((y-k.x)/k.y,2.))*(.7+.45*m.g);
    gl_FragColor=vec4(c*dim,veil);}`});
 const o=new T.Mesh(new T.SphereGeometry(radius,48,32),m);o.userData.veil=m.uniforms.veil;o.userData.order=[-10,2];o.frustumCulled=false;o.renderOrder=-10;o.tick=t=>{m.uniforms.time.value=t};o.dim=k=>{m.uniforms.dim.value=k};return o;
}
// Cut everything in a built route that lies past `z` (route space), so the
// boss setting can take over the same axis without a second skybox or a swap.
export function clearBeyond(root,z,keep){
 if(root.userData.cleared)return;root.userData.cleared=true;
 root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert(),m=new T.Matrix4(),v=V(),zero=new T.Matrix4().makeScale(0,0,0);
 const walk=o=>{if(o===keep)return;visit(o);o.children.forEach(walk)};
 const visit=o=>{
  if(!o.isMesh||!o.geometry?.attributes?.position||o.renderOrder>=1&&!o.material?.vertexColors&&o.material?.isShaderMaterial)return;
  m.multiplyMatrices(inv,o.matrixWorld);
  if(o.isInstancedMesh){
   const k=new T.Matrix4(),c=V();o.geometry.computeBoundingBox();o.geometry.boundingBox.getCenter(c);
   for(let i=0;i<o.count;i++){o.getMatrixAt(i,k);v.copy(c).applyMatrix4(k).applyMatrix4(m);if(v.z<z)o.setMatrixAt(i,zero)}
   o.instanceMatrix.needsUpdate=true;return;
  }
  const g=o.geometry,p=g.attributes.position,src=g.index,count=src?src.count:p.count,next=[];
  const id=i=>src?src.getX(i):i;let cut=false;
  for(let i=0;i<count;i+=3){
   let s=0;for(let j=0;j<3;j++){v.fromBufferAttribute(p,id(i+j)).applyMatrix4(m);s+=v.z}
   if(s/3<z){cut=true;continue}
   next.push(id(i),id(i+1),id(i+2));
  }
  if(!cut)return;
  if(!next.length){o.visible=false;return}
  g.setIndex(next);
 };
 walk(root);
}
// A lit world with weather and a scattering rim. Display-referred.
export function planet({r=800,day=0x8a86c8,shade=0x1a1c3c,cloud=0xd8c8e0,air=0x86a8ff,airPower=1,sun=[-.5,.6,.35],ambient=.05,scale=1,bands=.35,seed=0,segments=72,fog=false}={}){
 const L=c=>hex(c).convertLinearToSRGB(),map=once('weather',()=>{const n=512,a=noiseField(n,6,7,311),b=noiseField(n,14,6,57),c=noiseField(n,5,6,91,true);return dataMap(n,(x,y,i)=>[a[i],b[i],c[i]])});
 const m=new T.ShaderMaterial({fog:false,uniforms:{map:{value:map},time:{value:0},day:{value:L(day)},shade:{value:L(shade)},cloud:{value:L(cloud)},air:{value:L(air).multiplyScalar(airPower)},sun:{value:V(...sun).normalize()},k:{value:new T.Vector4(ambient,scale,bands,seed)},dim:{value:1},veil:{value:1}},transparent:true,
  vertexShader:'varying vec3 n,e,o;void main(){vec4 w=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*normal);e=cameraPosition-w.xyz;o=normalize(position);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`varying vec3 n,e,o;uniform sampler2D map;uniform float time,dim,veil;uniform vec3 day,shade,cloud,air,sun;uniform vec4 k;
   void main(){vec3 N=normalize(n),E=normalize(e);vec2 q=vec2(atan(o.x,o.z)*.16+k.w,o.y*.5)*k.y;
    vec3 a=texture2D(map,q*vec2(2.,2.6)+vec2(time*.0006,0.)).rgb,b=texture2D(map,q*vec2(5.,8.)+a.rg*.12).rgb;
    float l=clamp(dot(N,sun)*1.25+.12,0.,1.),c=smoothstep(.45,.75,a.r*.62+b.g*.42+k.z*.2*sin(o.y*22.+a.g*5.));
    vec3 s=mix(shade,day,.25+.9*a.g*b.r*1.6);s=mix(s,cloud,c*.72);
    vec3 col=s*(l*1.15+k.x);float f=1.-max(0.,dot(N,E));
    col+=air*(pow(f,3.4)*.95+pow(f,14.)*.9)*(.16+l*1.15);
    gl_FragColor=vec4(col*dim,veil);}`});
 const o=new T.Mesh(new T.SphereGeometry(r,segments,segments/2|0),m);o.renderOrder=-5;o.userData.veil=m.uniforms.veil;o.userData.order=[-5,3];o.tick=t=>{m.uniforms.time.value=t};o.dim=k=>{m.uniforms.dim.value=k};
 // the air outside the limb
 const g=new T.Mesh(new T.SphereGeometry(r*1.035,segments,segments/2|0),new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{air:m.uniforms.air,sun:m.uniforms.sun,dim:m.uniforms.dim,veil:m.uniforms.veil},
  vertexShader:'varying vec3 n,e;void main(){vec4 w=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*normal);e=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'varying vec3 n,e;uniform vec3 air,sun;uniform float dim,veil;void main(){float f=max(0.,dot(-normalize(n),normalize(e)));float l=clamp(dot(normalize(n),sun)*1.2+.3,0.,1.);gl_FragColor=vec4(air*pow(f*3.4,2.)*.55*l*dim*veil,1.);}'}));
 g.renderOrder=-6;g.userData.order=[-6,3];o.add(g);return o;
}
// Polished ground over a real mirrored copy of the set. `ink(p)` paints inlays:
// it receives world xz as `p` and adds to `c`, `gold` is the emissive accent.
// The near face of an arena that is reached by air: a broken cliff under the
// first edge of its floor. Only the campaign route ever sees it.
export function cliff({z=80,width=230,depth=64,material,seed=11,tones=[0x6a6880,0x4e4c64,0x7c7a94],lip=0xb4b2c8,line}={}){
 const g=new T.Group(),f=new Forge(.12),r=rng(seed),glow=[];
 for(let x=-width/2;x<width/2;){
  const w=3.4+5.4*r(),cx=x+w/2,near=Math.abs(cx)<13,top=near?.12+.10*r():.3+Math.pow(r(),2.2)*(2.2+Math.min(9,Math.abs(cx)*.10)),d=5+9*r(),front=z+2.2+(near?1.2*r():4.4*r()),tone=hex(tones[(r()*3)|0]);
  let y=top,k=1,wide=w,push=front;
  for(let i=0;i<4;i++){
   const h=(i<3?3.2+8*r():depth*(.4+.6*r()));
   f.box(cx+(i?(r()-.5)*w*.3:0),y-h/2,push-d/2,wide,h,d,{bevel:i?.12:.09,side:tone.clone().multiplyScalar(k),cap:tone.clone().multiplyScalar(k*1.1),lip:hex(lip).multiplyScalar(k)});
   y-=h;k*=.56;wide=w*(.66+.4*r());push=front-1.4*r()-i*.7;
  }
  if(line&&near)glow.push({points:[V(x+.25,top-.55,front+.05),V(x+w-.25,top-.55,front+.05)],color:line,width:.5});
  x+=w;
 }
 g.add(f.mesh(material));
 if(glow.length){const n=neon(glow,{width:.34,core:.34,power:.9});g.add(n)}
 g.visible=false;return g;
}
export function mirrorFloor({deep=[.03,.032,.05],sheen=[.16,.17,.24],body='',head='',tail='',gold=[1,.72,.32],far=[.2,.2,.3],farRange=[-50,-160],clear=.42,size=460,z=-150,y=0,map,uniforms={}}={}){
 const m=new T.ShaderMaterial({transparent:true,uniforms:{map:{value:map||stone(5).map},time:{value:0},charge:{value:0},solid:{value:0},craft:{value:V(0,0,0)},veil:{value:1},fogC:{value:new T.Color()},...uniforms},
  vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:`varying vec3 w;uniform sampler2D map;uniform float time,charge,solid,veil;uniform vec3 craft,fogC;${head}
   float seam(float x,float w0){float d=abs(fract(x)-.5);float a=fwidth(x);return smoothstep(.5-w0-a,.5,d)*clamp(.09/a,0.,1.);}
   float line(float d,float w0){float a=fwidth(d);return (1.-smoothstep(w0,w0+a*1.4,abs(d)))*clamp(w0*3./a,0.,1.);}
   float haze(float d,float w0){return exp(-d*d/(w0*w0));}
   void main(){vec2 p=w.xz;vec3 e=normalize(cameraPosition-w);float f=pow(1.-max(0.,e.y),3.6);
    vec3 t=texture2D(map,p*.045).rgb,t2=texture2D(map,p*.17+.3).rgb;float grain=t.r*.62+t2.r*.38;
    vec3 gold=vec3(${gold});vec3 c=mix(vec3(${deep}),vec3(${sheen}),f)*(.45+grain*.9);
    float see=mix(${clear.toFixed(2)}*.35,${clear.toFixed(2)}*1.35,f)*(.55+.75*t2.r);
    ${body}
    c+=vec3(.42,.16,.9)*haze(p.x-craft.x,.62)*smoothstep(craft.z+7.,craft.z,p.y)*smoothstep(craft.z-3.,craft.z+1.2,p.y)*.34;
    float o=smoothstep(float(${farRange[0]}),float(${farRange[1]}),w.z);c=mix(c,vec3(${far}),o);${tail}
    float mist=(1.-veil)*(1.-exp(-pow(length(cameraPosition-w)*.0046,2.)));c=mix(c,fogC,mist);
    gl_FragColor=vec4(c,mix(1.-clamp(see,0.,.9),1.,max(max(o,solid),mist)));}`});
 const o=new T.Mesh(new T.PlaneGeometry(size,size),m);o.rotation.x=-PI/2;o.position.set(0,y,z);o.renderOrder=1;o.userData.veil=m.uniforms.veil;o.userData.keep=true;o.onBeforeRender=(_,scene)=>{if(scene.fog&&m.uniforms.veil.value<1){m.uniforms.fogC.value.copy(scene.fog.color).convertLinearToSRGB();m.uniformsNeedUpdate=true}};o.tick=(t,k=0)=>{m.uniforms.time.value=t;m.uniforms.charge.value=k};return o;
}
export function mirrored(group,y=-.02){
 const g=new T.Group();
 group.updateMatrixWorld(true);
 const copy=o=>{const c=o.isMesh?(o.isInstancedMesh?o.clone():new T.Mesh(o.geometry,o.material)):new T.Group();c.position.copy(o.position);c.quaternion.copy(o.quaternion);c.scale.copy(o.scale);c.visible=o.visible;c.renderOrder=Math.min(0,o.renderOrder);if(o.onBeforeRender&&o.isMesh)c.onBeforeRender=o.onBeforeRender;c.frustumCulled=false;for(const k of o.children)if(!k.isSprite&&!k.isPoints)c.add(copy(k));o.userData.twin=c;return c};
 for(const o of group.children)if(!o.isSprite&&!o.isPoints)g.add(copy(o));
 g.scale.y=-1;g.position.y=y;g.userData.mirror=true;return g;
}
// Follow moving originals (only for the few pieces that move).
export const follow=list=>{for(const o of list){const c=o.userData.twin;if(c){c.position.copy(o.position);c.quaternion.copy(o.quaternion);c.scale.copy(o.scale);c.visible=o.visible}}};
// A dark causeway with lit kerbs. It narrows for tall screens so both edges stay in view.
export function runway({edge=0x38dcff,ink='.22,.86,1.',deep=[.014,.016,.024],sheen=[.07,.085,.12],far=[.05,.10,.16],farRange=[-120,-210],map,warm='.55,.34,.16',dark:[ink2,far2]=[ink,far],material,plate:tone=0x20242c}={}){
 const g=new T.Group(),floor=mirrorFloor({deep,sheen,far,farRange,clear:.62,map,uniforms:{edge:{value:12},night:{value:0}},head:'uniform float edge,night;',tail:`c=mix(c,vec3(${far2}),o*night);`,body:`
   float side=abs(p.x)-edge;float tx=seam(p.x*.34+.5,.010),ty=seam(p.y*.15,.010);c*=1.-.6*max(tx*step(side,0.),ty);c*=.8+.4*step(.5,fract(p.y*.075+.25))*step(side,0.);
   float l=line(side,.085);c+=mix(vec3(${ink}),vec3(${ink2}),night)*(l*1.1+haze(side,.55)*.30+haze(side,2.4)*.10)*(1.+charge*.6);see*=1.-l;
   c+=vec3(${warm})*haze(abs(p.x)-edge*.55,1.1)*smoothstep(20.,-60.,p.y)*.30*(.6+.6*t2.r);
   c=mix(c,vec3(${deep}),smoothstep(.2,1.4,side)*.8);see*=1.-smoothstep(.2,1.,side)*.7;`});
 const kerbs=[-1,1].map(s=>{const f=new Forge(.3),k=new T.Group();for(let i=0;i<34;i++){const z=14-i*6;f.box(s*1.5,.22+.02*(i%3),z,2.4,.62,5.9,{bevel:.10,side:hex(tone).multiplyScalar(.7),cap:tone,lip:hex(tone).multiplyScalar(2.1)});f.box(s*4.4,.02,z,3.6,.6,5.9,{bevel:.10,side:hex(tone).multiplyScalar(.6),cap:hex(tone).multiplyScalar(.8),lip:hex(tone).multiplyScalar(1.6)})}k.add(f.mesh(material));g.add(k);return {k,s}});
 g.add(floor);g.night=floor.material.uniforms.night;
 g.tick=(t,charge,aspect)=>{const e=aspect<.8?5.6:aspect<1.2?9:14;floor.tick(t,charge);floor.material.uniforms.edge.value=e;kerbs.forEach(({k,s})=>k.position.x=s*e)};
 return g;
}
// Machinery that rises out of a mirror must not show its roots through it.
export function aboveGround(m,y=-.02){
 const old=m.onBeforeCompile,key=m.customProgramCacheKey?.();
 m.onBeforeCompile=(s,r)=>{old?.call(m,s,r);s.vertexShader='varying float vGround;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 gw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ngw=instanceMatrix*gw;\n#endif\nvGround=(modelMatrix*gw).y;');s.fragmentShader='varying float vGround;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`if(vGround<${y.toFixed(3)})discard;\n#include <clipping_planes_fragment>`)};
 m.customProgramCacheKey=()=>'ground+'+key;return m;
}

// VANTA PRISM, the Null Shard. A cut violet crystal around a hollow black
// heart, hanging in a vault grown from living ice.
import {T,V,PI,TAU,clamp,mix,ease,out,back,rng,hex,Forge,neon,halo,motes,mist,burst,noiseField,crackField,dataMap,normals,once,rest} from './kit.mjs';
import {fbm,value} from './land.mjs';
import {swing,gather,land,release,DOWN} from './fury.mjs';
const lenses=[];
// how far the shard that keeps a lane has come down to it
function lens(act,lane){let k=0,b=0;for(const e of act.strikes){if(!e.aim?.includes(lane))continue;if(e.to>=0){const all=Math.min(.95,e.to+Math.max(0,e.age));k=Math.max(k,ease(0,all*.7,all-e.to))}else{k=Math.max(k,1-ease(.16,.62,-e.to));b=Math.max(b,1-ease(0,.3,-e.to))}}return {k,b}}

const veins=()=>once('veins',()=>{const n=512,a=noiseField(n,5,7,17),b=noiseField(n,12,6,71,true),c=crackField(n,9,29,.07);return dataMap(n,(x,y,i)=>[a[i],b[i]**1.4,clamp(c[i]*1.4)])});
// Fake dispersion: each flat facet refracts the view ray into a moving field
// of cold light, so colour slides across the cut as the body turns.
const gemVertex=`
 varying vec3 vN,vE,vP,vW;varying vec3 vC;attribute vec3 color;
 #include <fog_pars_vertex>
 void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vP=position;vC=color;
 vec4 mvPosition=viewMatrix*w;vN=normalize(normalMatrix*normal);vE=-mvPosition.xyz;gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
 }`;
export function gem({mode='shell',opacity=1,side=T.FrontSide,blend=T.NormalBlending,write=true,scale=1,fog=false}={}){
 return new T.ShaderMaterial({transparent:opacity<1||blend!==T.NormalBlending,depthWrite:write,side,blending:blend,fog,
  defines:{[mode.toUpperCase()]:1},
  uniforms:{...(fog?T.UniformsUtils.clone(T.UniformsLib.fog):{}),map:{value:veins()},time:{value:0},opacity:{value:opacity},charge:{value:0},flash:{value:0},k:{value:scale},light:{value:1}},
  vertexShader:gemVertex,
  fragmentShader:`
  uniform sampler2D map;uniform float time,opacity,charge,flash,k,light;varying vec3 vN,vE,vP,vW,vC;
  #include <fog_pars_fragment>
  vec3 room(vec3 d){ // cold vault: bright crown, violet flanks, dark well
   float y=d.y;vec3 c=mix(vec3(.05,.03,.24),vec3(.09,.17,.66),smoothstep(-.6,.5,y));
   c=mix(c,vec3(.36,.76,1.),smoothstep(.48,.92,y+.2*sin(d.x*5.)));
   c+=vec3(.42,.12,.86)*pow(max(0.,abs(d.x)),2.)*.72;
   c+=vec3(1.,.72,.98)*smoothstep(.93,.995,sin(d.x*3.1+d.y*4.3+1.1))*.7;
   return c;}
  void main(){
   vec3 n=normalize(vN),e=normalize(vE);if(!gl_FrontFacing)n=-n;
   float f=pow(1.-clamp(dot(n,e),0.,1.),3.);
   vec3 r=refract(-e,n,.66),m=reflect(-e,n);
   #ifdef HEART
    vec2 q=mat2(.88,.47,-.47,.88)*vec2(abs(vP.x),vP.y)*.62+r.xy*.3;vec3 a=texture2D(map,q*vec2(1.3,.42)+vec2(0.,time*.006)).rgb,b=texture2D(map,q*vec2(3.6,.9)-a.rg*.16).rgb;
    float w=smoothstep(.50,.86,a.r*.62+b.g*.46);
    float hollow=smoothstep(.10,.52,length((vP.xy-vec2(0.,-.10))*vec2(1.,.72)));
    vec3 c=vec3(.012,.004,.03)+vec3(.045,.012,.12)*(1.-abs(n.x));
    c+=mix(vec3(.24,.05,.62),vec3(.78,.24,.94),b.g)*w*w*(.05+.95*hollow)*(.8+charge);
    c+=vec3(1.,.72,1.)*pow(b.g,9.)*w*1.5*hollow;
    c+=vec3(.34,.12,.78)*f*1.0+vec3(.12,.05,.34)*max(0.,n.y)*hollow;
    c+=vC*0.;
   #else
    #ifdef ICE
    vec2 q=vec2(vP.x+vP.z*.7,vP.y)*k,s=q*vec2(1.15,.13)+r.xy*.16+n.xy*1.7;
    #else
    vec2 q=(vP.xy+vP.zx*.35)*k,s=q*vec2(.5,.32)+r.xy*.55+n.xy*.8;
    #endif
    vec3 a=texture2D(map,s).rgb,b=texture2D(map,s*2.3+a.rg*.18).rgb;
    vec3 c=room(normalize(r+vec3(n.xy*.85,0.)+(a.rgb-.5)*.55));
    float band=smoothstep(.58,.70,a.r+.24*sin(dot(vP,vec3(3.1,1.7,2.3))*k+n.x*9.));
    c=mix(c*.46,c*1.45+vec3(.03,.10,.2),band);
    c=mix(c,vec3(.30,.10,.78),.34*smoothstep(.4,.75,b.g));
    c+=vec3(.75,.95,1.)*pow(max(0.,1.-b.b*3.2),3.)*.35;
    vec3 g=room(m);c=mix(c,g*1.3,clamp(.12+f*1.0,0.,1.));
    c+=vec3(1.,.95,1.)*pow(max(0.,dot(m,normalize(vec3(.35,.72,.6)))),26.)*1.1;
    c*=vC;
    #ifdef ICE
     float l=dot(c,vec3(.34,.5,.16))*light;l=mix(l,l*(.45+1.1*a.r),.8)+.10*b.g;
     c=mix(vec3(.012,.05,.16),vec3(.05,.30,.74),smoothstep(.03,.42,l));c=mix(c,vec3(.36,.80,1.),smoothstep(.36,.82,l));c=mix(c,vec3(.90,.98,1.),smoothstep(.86,1.5,l));
     c+=vec3(.26,.12,.62)*smoothstep(.3,.9,abs(n.x))*vC.b*.22;
    #endif
    c*=1.+charge*.5;
   #endif
   c+=vec3(.92,.86,1.)*flash;
   float o=opacity;
   #ifdef SHELL
    o=clamp(opacity+f*.5+band*.12,0.,1.);
   #endif
   gl_FragColor=vec4(c,o);
   #ifdef USE_FOG
   float h=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);gl_FragColor.rgb=mix(gl_FragColor.rgb,pow(fogColor,vec3(.4545)),h);
   #endif
  }`});
}
const A=V(0,1.20,0),B=V(0,-1.30,0),L=V(-.68,0,0);
const flip=v=>V(-v.x,v.y,v.z);
function cut(){
 // Facets between the outer girdle and the heart's outline (left half).
 const e=(p,q,u,z=0)=>p.clone().lerp(q,u).add(V(0,0,z));
 const c0=V(0,.77,.15),c1=V(-.215,.235,.25),c2=V(-.42,.055,.17),d1=V(-.265,-.35,.235),d2=V(-.135,-.80,.15),d3=V(-.045,-1.10,.06);
 const e1=e(A,L,.36),e2=e(A,L,.70),m1=V(-.16,.70,.17),m2=V(-.335,.36,.215),m3=V(-.47,.15,.12);
 const g1=e(L,B,.30),g2=e(L,B,.62),n1=V(-.43,-.20,.17),n2=V(-.295,-.55,.17),n3=V(-.155,-.93,.09);
 const up=[[A,e1,m1],[A,m1,c0],[m1,c1,c0],[e1,m2,m1],[m1,m2,c1],[e1,e2,m2],[m2,c2,c1],[e2,m3,m2],[m2,m3,c2],[e2,L,m3],[m3,L,c2]];
 const dn=[[L,g1,n1],[L,n1,c2],[n1,d1,c2],[g1,n2,n1],[n1,n2,d1],[g1,g2,n2],[n2,d2,d1],[g2,n3,n2],[n2,n3,d2],[g2,B,n3],[n3,B,d3],[n3,d3,d2]];
 return {tris:[...up,...dn],chain:[c0,c1,c2,L,d1,d2,d3,B],girdle:[A,L,B],lines:[[A,c0],[e1,m1],[m2,c1],[e1,m2],[e2,m3],[L,n1],[g1,n2],[n1,d1],[g2,n3],[n2,d2]]};
}
const shell=(list,half)=>{
 const f=new Forge(),r=rng(half?5:9);
 for(const [a,b,c]of list){const k=.72+.55*r(),t=new T.Color(k*(.92+.16*r()),k*(.94+.1*r()),k*1.06);half?f.tri(flip(a),flip(c),flip(b),t):f.tri(a,b,c,t)}
 return f;
};
function shard(s,seed){
 const f=new Forge(),r=rng(seed),mid=[0,1,2,3].map(i=>V([.22,.02,-.24,-.03][i]*(.9+.3*r()),(r()-.5)*.24,[.03,.17,.0,-.16][i])),a=V(.1,.62,0),b=V(-.09,-.62,0);
 for(let i=0;i<4;i++){const j=(i+1)%4,k=.7+.5*r();f.tri(mid[j],mid[i],a,new T.Color(k,k,k*1.05));f.tri(mid[i],mid[j],b,new T.Color(k*.8,k*.8,k))}
 const g=new T.Group(),m=f.mesh(gem({opacity:.92,scale:2}));m.material.side=T.DoubleSide;g.add(m);
 g.add(neon([[a,mid[0],b],[a,mid[2],b],[a,mid[1],b],[mid[0],mid[1],mid[2]]],{width:.045,core:.2,power:.6,color:0xb58aff}));
 g.scale.setScalar(s);return g;
}
export async function create({renderer,low}){
 const boss=new T.Group(),body=new T.Group();boss.add(body);
 const cutL=cut(),pieces=[],glass=[];
 await rest();
 // back of the crystal, seen through the front
 const K=V(0,.02,-.46),rear=new Forge();
 for(const [a,b]of[[A,L],[L,B]]){rear.tri(a,K,b,new T.Color(.5,.5,.62));rear.tri(flip(a),flip(b),K,new T.Color(.42,.42,.6))}
 const rearMat=gem({side:T.DoubleSide,opacity:.94});body.add(rear.mesh(rearMat));glass.push(rearMat);
 await rest();
 // the heart: a black star with a keel, closed at the back
 const heart=new Forge(),ch=cutL.chain,keel=[V(0,.77,.15),V(0,.30,.345),V(0,.02,.375),V(0,-.30,.345),V(0,-.80,.2),V(0,-1.30,0)],tailB=V(0,0,-.2);
 for(const s of[0,1]){
  const q=p=>s?flip(p):p,T3=(a,b,c)=>s?heart.tri(q(a),q(c),q(b)):heart.tri(q(a),q(b),q(c));
  T3(keel[0],ch[1],keel[1]);T3(ch[1],ch[2],keel[2]);T3(keel[1],ch[1],keel[2]);T3(ch[2],ch[3],keel[2]);T3(ch[3],ch[4],keel[2]);T3(ch[4],keel[3],keel[2]);T3(ch[4],ch[5],keel[3]);T3(ch[5],keel[4],keel[3]);T3(ch[5],ch[6],keel[4]);T3(ch[6],ch[7],keel[4]);
  for(let i=0;i<7;i++)T3(ch[i+1],ch[i],tailB);
 }
 const heartMat=gem({mode:'heart'}),core=heart.mesh(heartMat);core.position.z=.004;body.add(core);
 for(const half of[0,1]){const m=gem({opacity:.86}),o=shell(cutL.tris,half).mesh(m);glass.push(m);body.add(o)}
 const both=l=>[l,l.map(flip)];
 const girdle=neon(both(cutL.girdle),{width:.055,core:.2,power:1,color:0xa15cff,depthTest:false});body.add(girdle);
 const bezel=neon([...both(ch),...cutL.lines.flatMap(both)].map(points=>({points,color:0xc9b4ff})),{width:.02,core:.26,power:.8});body.add(bezel);
 const aura=halo(0x7a3cff,3.7,.5,{x:.82,y:1.1,order:-1});aura.position.z=-.6;boss.add(aura);
 await rest();
 // the eyes: pale gold, lens-shaped, set just proud of the black
 const eye=[[-.305,.105],[-.235,.088],[-.165,.052],[-.105,.008],[-.055,-.042],[-.11,-.034],[-.175,-.022],[-.225,.004],[-.262,.046]].map(([x,y])=>[x*.98,y-.155]);
 const ef=new Forge();
 for(const s of[-1,1]){
  const p=eye.map(([x,y])=>V(s<0?x:-x,y,.352-Math.abs(x)*.36));
  const c=p.reduce((a,b)=>a.clone().add(b),V()).multiplyScalar(1/p.length);
  for(let i=0;i<p.length;i++)ef.tri(c,p[i],p[(i+1)%p.length],hex(i<4?0xffe2a0:0xffc668));
 }
 const eyeMat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false,side:T.DoubleSide,transparent:true,depthTest:false});
 const eyes=ef.mesh(eyeMat);eyes.renderOrder=21;body.add(eyes);
 const stare=[-1,1].map(s=>{const h=halo(0xffc878,.5,.42,{x:1.5,y:.7,order:20});h.position.set(s*.18,-.15,.42);body.add(h);return h});
 const orb=[[-.97,.09,.50,.42],[.98,.235,.52,-.62],[.80,-.36,.31,-.55],[-.80,-.52,.25,.5],[.72,.80,.22,-.3]].map(([x,y,s,a],i)=>{const o=shard(s,30+i);boss.add(o);return {o,x,y,s,a,i}});
 const dust=motes(90,{size:[3,3,1.6],color:0xb08aff,color2:0x9fe8ff,px:.05,speed:.35,mode:2,seed:4,power:.9});boss.add(dust);
 await rest();
 // a hard white beam drawn in while the split winds up
 const ray=neon([[V(0,-.12,.4),V(0,-2.4,.6)]],{width:.12,core:.3,power:0,color:0xc9a6ff,additive:true});body.add(ray);

 await rest();
 // ---- setting: ribs of ice that meet in pointed vaults over a black mirror
 await rest();
 const world=new T.Group(),deep=new T.Group();world.add(deep);
 const ice=gem({mode:'ice',scale:.085,fog:true}),frost=gem({mode:'ice',scale:.16,fog:true});
 frost.uniforms.light.value=1.45;
 const ribs=new Forge(),r=rng(808);
 await rest();
 // One blade of ice along a curve. Facets keep their width from foot to crown.
 const beam=(pts,w,k,{sides=5,taper=.5,flat=.62}={})=>{
  const bite=Array.from({length:sides},()=>.72+.55*r()),shade=Array.from({length:sides},()=>.5+.85*r()),tw=r()*2;
  const rings=pts.map((p,i)=>{
   const u=i/(pts.length-1),d=(pts[Math.min(i+1,pts.length-1)].clone().sub(pts[Math.max(0,i-1)])).normalize(),s=V(0,0,1).cross(d).normalize(),q=d.clone().cross(s),ww=w*(1-taper*u);
   return Array.from({length:sides},(_,j)=>{const a=tw+j/sides*TAU+u*.5,m=ww*bite[j]*(1+.10*(r()-.5));return p.clone().addScaledVector(s,Math.cos(a)*m*flat).addScaledVector(q,-Math.sin(a)*m)});
  });
  ribs.loft(rings,{col:(l,i)=>new T.Color(k,k,k).multiplyScalar((shade[i]||1)*(.95+.07*((l*3+i)%4)/4))});
 };
 const lancet=(s,W,H,z,n=11,p=2.05,lean=0)=>Array.from({length:n},(_,j)=>{const u=j/(n-1);return V(s*W*(1-u**p),H*u**.94,z+lean*u)});
 for(let i=0;i<8;i++){
  const z=-7-i*23,W=17.5+i*2.1,H=41+i*3.4,k=.98-.05*i;
  for(const s of[-1,1]){
   beam(lancet(s,W,H,z),2.5+i*.2,k);
   beam(lancet(s,W+3.4,H+5,z-4,11,1.8),1.7,k*.72);
   beam(lancet(s,W+8.5,H*1.24,z-9,11,1.55,-5),2.9,k*.5);
   beam([V(s*W*.93,H*.26,z),V(s*W*.62,H*.62,z-7),V(s*W*.1,H*.93,z-17)],1.15,k*.9,{taper:.6});
   beam([V(s*W*.55,H*.72,z-2),V(s*W*.95,H*.98,z-6),V(s*W*1.45,H*1.2,z-10)],1.3,k*.8,{taper:.3});
   beam([V(s*(W+12),-1,z-13),V(s*(W+12.5),H*.7,z-14),V(s*(W+11),H*1.35,z-15)],3.4,k*.34,{taper:.1});
   for(let j=0;j<3;j++){const u=.34+j*.17,x=s*W*(1-u**2.05),y=H*u;beam([V(x,y,z),V(x+s*(2+3*r()),y+4+5*r(),z+2),V(x+s*(3+4*r()),y+8+9*r(),z+1)],.75,k*1.1,{taper:1,sides:4})}
  }
 }
 deep.add(ribs.mesh(ice));
 const field=new Forge();
 const crystal=(x,z,h,w,lx,lz,k)=>{
  const n=5,a0=r()*6,bite=Array.from({length:n},()=>.7+.6*r()),ring=(u,q)=>Array.from({length:n},(_,i)=>{const a=a0+i/n*TAU;return V(x+lx*u+Math.sin(a)*w*q*bite[i],h*u*(1+(u>.3?.08*(bite[i]-1):0))-.4,z+lz*u+Math.cos(a)*w*q*bite[i])});
  const tip=V(x+lx,h,z+lz),sh=Array.from({length:n},()=>.42+1.05*r());
  field.loft([ring(0,.7),ring(.26,1),ring(.62,.74),Array.from({length:n},()=>tip.clone())],{capA:false,capB:false,col:(l,i)=>{const q=k*(sh[i]||1)*(l===2?1.35:.8+.12*l);return new T.Color(q*(i%3===1?1.05:.9),q*.95,q*1.05)}});
 };
 await rest();
 // clusters fan out from a shared root
 const cluster=(x,z,size,k,count=8)=>{for(let i=0;i<count;i++){const a=r()*TAU,u=i/count,h=size*(1-.68*u)*(.75+.4*r()),l=.12+.75*u;crystal(x+Math.sin(a)*size*.1*u*2,z+Math.cos(a)*size*.1*u*2,h,.16+h*.082,Math.sin(a)*h*l,Math.cos(a)*h*l*.6+h*.05,k*(.75+.5*r()))}};
 for(let i=0;i<34;i++){const s=i%2?1:-1,d=Math.pow(i/34,1.25)*128,near=1-d/170;cluster(s*(10.4+d*.07+r()*3.4+(i%6>3?6:0)),1-d,(3.2+4.6*r()+(i%6>3?5.5:0))*(.6+.55*near),.95+.35*r(),7+(r()*4|0))}
 for(let i=0;i<9;i++){const a=(i-4)/4;cluster(a*13,-108-r()*8,13*(1-Math.abs(a)*.62),1.75,9)}
 deep.add(field.mesh(frost));
 await rest();
 // mirror: the same meshes, upside down under a thin dark sheet
 const under=new T.Group();if(!low)deep.children.forEach(m=>under.add(new T.Mesh(m.geometry,m.material)));under.userData.mirror=true;under.scale.y=-1;under.position.y=-.02;world.add(under);
 const cracks=once('icefloor',()=>{const n=512,a=crackField(n,3,8,.12),b=crackField(n,9,12,.06),c=noiseField(n,5,6,3);return dataMap(n,(x,y,i)=>{const w=Math.max(0,1-a[i]/(.012+.022*c[i])),v=Math.max(0,1-b[i]/.035)*ease(.5,.66,c[i])*.55,g=Math.max(0,1-a[i]/.28)**2*.22;return [Math.min(1,Math.max(w,v)+g),c[i],Math.max(w,v)]})});
 const floorMat=new T.ShaderMaterial({transparent:true,depthWrite:true,uniforms:{map:{value:cracks},time:{value:0},charge:{value:0},solid:{value:low?1:0},veil:{value:1},fogC:{value:new T.Color()}},
  vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:`varying vec3 w;uniform sampler2D map;uniform float time,charge,solid,veil;uniform vec3 fogC;void main(){
   vec3 e=normalize(cameraPosition-w);float f=pow(1.-max(0.,e.y),4.);vec3 m=texture2D(map,w.xz*vec2(.052,.030)+.21).rgb,b=texture2D(map,w.xz*.13).rgb;
   float d=length(w.xz-vec2(0.,-6.));vec3 c=mix(vec3(.018,.045,.13),vec3(.07,.22,.48),f)+vec3(.05,.14,.3)*(b.g-.4)*.6;
   float side=smoothstep(1.5,9.,abs(w.x));c+=(vec3(.05,.30,.72)*m.r*m.r*(.85+.35*sin(time*.9+w.z*.12))+vec3(.40,.80,1.)*m.b*m.b*.30)*smoothstep(110.,8.,d)*(.18+.82*side);
   c+=vec3(.38,.16,.9)*exp(-abs(w.x)*.42)*smoothstep(-78.,4.,w.z)*(.16+.5*charge);
   float far=smoothstep(-40.,-150.,w.z);c=mix(c,vec3(.22,.50,.82),far*.8);
   float mist=(1.-veil)*(1.-exp(-pow(length(cameraPosition-w)*.0055,2.)));c=mix(c,fogC,mist);
   gl_FragColor=vec4(c,mix(mix(.80,.42,f),1.,max(max(solid,far),mist)));}`});
 // the ice shelf this hall stands on, seen only on the way in
 const shore=new T.Group();{const f=new Forge(),q=rng(4242);
  const blade=(x,y,z,h,w,ax,az,k)=>{const n=5,a0=q()*6,b=Array.from({length:n},()=>.7+.6*q()),ring=(u,s)=>Array.from({length:n},(_,i)=>{const a=a0+i/n*TAU;return V(Math.sin(a)*w*s*b[i],h*u,Math.cos(a)*w*s*b[i])}),sh=Array.from({length:n},()=>.5+q());
   f.at(x,y,z,ax,0,az).loft([ring(0,.86),ring(.3,1),ring(.7,.66),Array.from({length:n},()=>V(0,h,0))],{capA:true,capB:false,col:(l,i)=>new T.Color(1,1,1).multiplyScalar(k*(sh[i]||1)*(1.1-.34*l))})};
  for(let row=0;row<4;row++)for(let x=-112+row*2;x<112;x+=4.6+2.6*q()){const near=Math.abs(x)<12;blade(x,.35-row*7+(near?-.3:q()*.7),71.5+(near?1:3*q())+row*-.6,15+22*q()+row*4,2.9+1.6*q(),PI+.06*(q()-.5),.16*(q()-.5),1.15-.2*row)}
  for(let x=-110;x<110;x+=3.2+2.4*q()){const near=Math.abs(x)<11;blade(x,-.6,70.6+1.4*q(),near?.9+.5*q():2+7*q()*Math.min(1,Math.abs(x)/30),near?1.5:1.1+.8*q(),.5*(q()-.3),1.1*(q()-.5),1.3)}
  shore.add(f.mesh(frost));shore.visible=false;world.add(shore)}
 // at the far end of the tunnel the hall emerges from the dark, it does not appear
 const curtain=new T.Mesh(new T.PlaneGeometry(420,300),new T.MeshBasicMaterial({color:0x03050d,transparent:true,opacity:0,fog:false,depthWrite:false,toneMapped:false}));curtain.position.set(0,0,82);curtain.renderOrder=30;curtain.visible=false;world.add(curtain);
 const floor=new T.Mesh(new T.PlaneGeometry(420,420),floorMat);floor.rotation.x=-PI/2;floor.position.set(0,0,-140);floor.renderOrder=1;floor.userData.veil=floorMat.uniforms.veil;floor.userData.keep=true;floor.onBeforeRender=(_,scene)=>{if(scene.fog&&floorMat.uniforms.veil.value<1){floorMat.uniforms.fogC.value.copy(scene.fog.color).convertLinearToSRGB();floorMat.uniformsNeedUpdate=true}};world.add(floor);
 await rest();
 // light behind the vault
 const back1=new T.Mesh(new T.SphereGeometry(1400,40,24),new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,uniforms:{map:{value:veins()},time:{value:0},veil:{value:1}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.9998;}',
  fragmentShader:`varying vec3 d;uniform sampler2D map;uniform float time,veil;void main(){vec3 n=normalize(d);float a=atan(n.x,-n.z);vec3 m=texture2D(map,vec2(a*1.6,n.y*.35)).rgb;
   float shaft=texture2D(map,vec2(a*2.2+time*.002,.37)).r;
   vec3 c=mix(vec3(.10,.30,.60),vec3(.03,.085,.22),smoothstep(.02,.34,n.y));
   c+=vec3(.36,.74,1.)*exp(-pow((n.y-.012)/.06,2.))*exp(-a*a*2.6)*.95;
   c+=vec3(.18,.52,.95)*smoothstep(.44,.72,shaft)*exp(-a*a*1.7)*.42;
   c+=vec3(.28,.72,1.)*smoothstep(.40,.95,n.y)*(.35+.9*m.g);
   gl_FragColor=vec4(c,veil);}`}));back1.frustumCulled=false;back1.renderOrder=-10;back1.userData.veil=back1.material.uniforms.veil;back1.userData.order=[-10,2];world.add(back1);
 const shafts=[-1,0,1].map(i=>{const o=mist({w:40,h:62,color:0x4aa8f0,power:.22,seed:5+i,scale:[1.4,.22],speed:.012,fade:.12});o.position.set(i*17,30,-72-Math.abs(i)*14);world.add(o);return o});
 const vapour=[[0,2.5,-66,120,11,.42],[-15,2,-30,44,7,.22],[17,2,-34,44,7,.22]].map(([x,y,z,w,h,p],i)=>{const o=mist({w,h,color:0x9fdcff,power:p,seed:9+i,scale:[2,.6],speed:.03});o.position.set(x,y,z);world.add(o);return o});
 const snow=motes(150,{size:[60,40,110],color:0x8fe2ff,color2:0xd8c2ff,px:1.3,speed:.14,mode:1,seed:6,power:.85});snow.position.set(0,17,-46);world.add(snow);

 const shatter=[];
 for(const c of body.children)if(c!==ray)shatter.push(c);
 const boom=burst([...orb.map(o=>o.o)],5),flare=halo(0xd6b8ff,5,1);boss.add(flare);
 return {boss,world,shore,curtain,fog:{color:0x2c6aa6,density:.0074},light:{hemi:[0x9fd0ff,0x24305c,1],key:[0xbfe6ff,2.2,-3,9,-4],fill:[0xc8b8ff,1.4,4,3,6],kick:[0x7aa8ff,.6,-3,-4,5]},
  depth:56,tilt:.105,fit:1,bloom:1,vignette:.22,
  strikes:true,
  frame(s){
   const {t,arrive:k,phase,flash,thump,heat,rage,act}=s,m=s.motion,W=swing(act,null,{draw:.80,snap:.12,rest:.42}),wind=W.wind*(1-W.blow),blow=W.blow,look=s.look?.[0]||0,g=gather(act);
   for(const x of[ice,frost,rearMat,heartMat,...glass]){x.uniforms.time.value=t}
   floorMat.uniforms.time.value=t;floorMat.uniforms.charge.value=heat+thump*.18;back1.material.uniforms.time.value=t;
   shafts.forEach(o=>o.tick(t));vapour.forEach(o=>o.tick(t));snow.tick(t);dust.tick(t);
   const lit=1.22+.1*thump;ice.uniforms.light.value=lit*.92;frost.uniforms.light.value=lit;
   if(s.dead!=null){
    const d=s.dead,v=Math.max(0,1-d*1.5);boom(d);flare.power(1.9*Math.exp(-d*2.8));body.scale.setScalar(1+d*1.4);
    for(const x of glass)x.uniforms.opacity.value=.86*v;heartMat.uniforms.flash.value=v*.4;core.scale.setScalar(Math.max(.001,1-d*1.7));rear.visible=v>0;
    girdle.power(v*1.4);bezel.power(v);eyeMat.opacity=v;stare.forEach(h=>h.power(v*.4));aura.power(v);ray.power(0);body.visible=v>.01;return;
   }
   flare.power((1-ease(0,.35,Math.abs(k-.66)))*.6*(k<1?1:0));
   const grow=back(.34,.72,k),sway=m?Math.sin(t*.42):0;
   body.position.y=m?.03*Math.sin(t*1.1):0;
   body.rotation.set((m?.035*Math.sin(t*.63):0)-flash*.05+wind*.26-blow*.40,sway*.17+(1-out(.2,.8,k))*3.4+look*.14+wind*.22*(act?.side?1:-1),(m?.018*Math.sin(t*.5):0)-look*.05);
   body.position.y+=wind*.10-blow*.07;body.position.z=-wind*.20+blow*.34;
   body.scale.set(Math.max(.02,grow),Math.max(.02,.10+.90*out(.24,.66,k)),Math.max(.02,grow));
   for(const x of glass){x.uniforms.flash.value=flash*.34;x.uniforms.charge.value=heat+thump*.12}
   heartMat.uniforms.charge.value=heat*1.5+rage*.5+thump*.2;heartMat.uniforms.flash.value=flash*.15;
   girdle.power(.9+.22*thump+heat*.6+flash*.5);bezel.power(.52+heat*.5+flash*.5+(phase>1?.16*Math.sin(t*21):0));
   aura.power(.72+.2*thump+heat*.7+flash*.4);
   const blink=(t*.17%1)<.022?0:1,w=ease(.74,.9,k)*blink;eyeMat.opacity=w;eyeMat.color.setScalar(1+heat*.4);stare.forEach(h=>h.power(w*(.55+heat*1.5+.12*thump+rage*.3)));
   ray.power(0);
   orb.forEach(({o,x,y,s:z,a,i})=>{
    const q=out(.02+i*.05,.56+i*.05,k),show=i<3||phase>=i-2,u=m?t*.5+i*1.9:i,near=1-heat*.26;
    o.visible=show;o.position.set(x*near*(2.4-1.4*q)+(m?.035*Math.sin(u):0),y*near+(m?.05*Math.cos(u*1.3):0)+(1-q)*(i%2?1:-1),.05+(m?.18*Math.sin(u*.8):0));
    o.rotation.set(m?.1*Math.sin(u):0,(m?u*.7:0)*.35+(1-q)*5,a+(m?.07*Math.sin(u*.9):0));o.scale.setScalar(z*q);
    // three of its shards are lenses. They swing down between the point and the
    // lanes, and the light goes through them.
    if(act&&i<3){const lane=[0,2,1][i],w=lens(act,lane);if(w.k>0){const p=s.reach(lane,1.05);p.y+=1.02;p.x*=.80;o.updateMatrixWorld();release(boss,o,p,DOWN,w.k*q,1);o.scale.setScalar(mix(z*q,.34,w.k)*(1+w.b*.25));lenses[lane]=o}}
   });
   if(act){const tip=s.from(body,V(0,-1.02*.62,.30)),z=act.size;for(const e of act.strikes)if(e.aim)for(const l of e.aim){const a=-e.to,mid=lenses[l]?lenses[l].getWorldPosition(V()):tip,to=act.at[l],end=to.clone().addScaledVector(to.clone().sub(mid).normalize(),z);
     if(e.to>0&&e.to<.55&&e.age>=0){const q=1-e.to/.55;s.fury.beam(tip,mid,{w0:z*.08,w1:z*.06,power:q*.8,color:0xb58cff,core:.45});s.fury.beam(mid,to,{w0:z*.03,w1:z*.05,power:q*.45,color:0xb58cff,core:.5});s.fury.glow(mid,{size:z*(.6+1.6*q),power:q,color:0xc8a4ff})}
     else if(a>=-.001&&a<.30){const v=a>.12?ease(.12,.30,a):0;s.fury.beam(tip,mid,{w0:z*.42,w1:z*.22,tail:v*.96,power:1.1,color:0xa974ff});s.fury.beam(mid,end,{w0:z*.20,w1:z*1.0,tail:v*.96,power:1.15,color:0xa974ff});s.fury.glow(mid,{size:z*2.4,power:1-v,color:0xd8bcff})}}
    s.fury.glow(tip,{size:z*(1+2.2*g),power:g*(1-blow*.3)+blow*.6,color:0xb58cff});land(s,{color:0xb07cff,size:z*2.6})}
  },
  dispose(){}};
}

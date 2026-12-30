// VORAXIS, the higher form: the Hydra. Three throats fed by the star it ate,
// caged where its heart was, under wings of its own cooling skin. Each head
// keeps a lane, so the one that rears is the one to fear.
import {T,V,PI,TAU,clamp,mix,ease,out,back,hex,Forge,alloy,brushed,neon,halo,motes,ngon,inset,dataMap,noiseField,crackField,once,rest} from '../kit.mjs';
import {swing,gather,now} from '../fury.mjs';
import {dragon,neck} from './maw.mjs';
import {breathe} from '../breath.mjs';
import {horn} from '../voraxis.mjs';

// One wing: four long fingers from a hooked wrist, and between them a skin of
// crust with the fire still moving under it.
function wing(s,metal){
 const g=new T.Group(),f=new Forge(1.4),W=V(s*.80,.62,-.10),R=V(s*.16,-.20,0),tips=[[1.18,1.86,-.34],[2.02,1.38,-.30],[2.34,.50,-.22],[2.02,-.42,-.14],[1.10,-.86,-.05]].map(([x,y,z])=>V(s*x,y,z)),edge=[];
 const bow=(a,b,k)=>a.clone().lerp(b,k).add(V(s*.10,.20-.05*k,-.05)),dark=[0x4b3f46,0x1d171b,0x141013,0x2f272c],red=[0x8e1a18,0x34090d,0x1c0d11,0x5e1115];
 horn(f,R,V(s*.18,.30,-.10),V(s*.50,.70,-.14),V(s*.80,.98,-.12),.105,dark,9,.8);horn(f,R,V(s*.40,-.05,-.04),V(s*.66,.28,-.08),W,.085,red,8,.8);
 horn(f,W,V(s*.86,.86,0),V(s*.80,1.10,.06),V(s*.66,1.30,.16),.062,red,7,.7);
 const lines=tips.map((t,i)=>{const a=i>3?R:W,p=bow(a,t,.35),q=bow(a,t,.75);horn(f,a,p,q,t,.098-.008*i,i%2?dark:red,11,.8);return new T.CubicBezierCurve3(a,p,q,t)});
 for(const c of lines)edge.push({points:c.getPoints(12).map((p,i)=>p.add(V(0,.012,.03*(1-i/12)))),width:.8});g.add(f.mesh(metal));
 // the skin: scalloped at the hem, sagging between the fingers
 const pos=[],uv=[],ix=[],N=12,M=8;for(let k=0;k<lines.length-1;k++){const A=lines[k],B=lines[k+1],o=pos.length/3;for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const u=i/N,v=j/M,cut=1-.24*Math.sin(v*PI)*u,p=A.getPoint(u*cut*.97).lerp(B.getPoint(u*cut*.97),v);p.z-=.16*Math.sin(v*PI)*u;pos.push(p.x,p.y,p.z);uv.push(k+v,u)}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const q=o+i*(M+1)+j;ix.push(q,q+1,q+M+1,q+1,q+M+2,q+M+1)}}
 const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setAttribute('uv',new T.Float32BufferAttribute(uv,2));G.setIndex(ix);
 const map=once('wing',()=>{const n=256,a=crackField(n,6,19,.10),b=noiseField(n,6,5,23),c=noiseField(n,18,3,29,true);return dataMap(n,(x,y,i)=>[Math.max(0,1-a[i]/.075),b[i],c[i]])});
 const m=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:true,uniforms:{map:{value:map},time:{value:0},power:{value:1}},vertexShader:'varying vec2 q;varying vec3 e,w;void main(){q=uv;vec4 v=modelViewMatrix*vec4(position,1.);e=v.xyz;w=position;gl_Position=projectionMatrix*v;}',
  fragmentShader:`varying vec2 q;varying vec3 e,w;uniform sampler2D map;uniform float time,power;void main(){vec3 n=normalize(cross(dFdx(e),dFdy(e)));vec3 a=texture2D(map,w.xy*.42+.3).rgb,b=texture2D(map,w.xy*.17-vec2(time*.012,time*.03)).rgb;
   float v=abs(fract(q.x)-.5)*2.,hem=smoothstep(.80,1.,q.y),crack=a.r*smoothstep(.30,.75,b.g+.25*b.b),lit=.35+.65*abs(n.z);
   if(q.y>.985-.10*a.b)discard;
   vec3 c=mix(vec3(.085,.014,.022),vec3(.36,.040,.040),smoothstep(.3,.8,b.g))*lit*(.6+.8*a.b);c*=.55+.45*v;
   c+=vec3(1.,.13,.02)*smoothstep(.0,.5,a.r)*.22*power+vec3(1.,.26,.03)*crack*(.45+.65*power)+vec3(1.,.70,.28)*pow(crack,3.)*power;c+=vec3(1.,.20,.03)*(1.-smoothstep(.0,.42,q.y))*.55*power+vec3(1.,.34,.05)*hem*(.35+.9*b.b)*(.5+.7*power);
   gl_FragColor=vec4(c,.97);}`});
 const skin=new T.Mesh(G,m);skin.renderOrder=-1;g.add(skin);const rim=neon(edge,{width:.028,core:.3,power:.8,color:0xff4a18});g.add(rim);
 return {g,m,rim,s};
}

function sun(R){
 const map=once('sunmap',()=>{const n=256,a=noiseField(n,8,5,41),b=noiseField(n,20,4,43,true);return dataMap(n,(x,y,i)=>[a[i],b[i],a[(i*7+91)%(n*n)]])});
 const m=new T.ShaderMaterial({fog:false,uniforms:{map:{value:map},time:{value:0},power:{value:1}},vertexShader:'varying vec3 n,p,e;void main(){vec4 v=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);p=normalize(position);e=-v.xyz;gl_Position=projectionMatrix*v;}',
  fragmentShader:`varying vec3 n,p,e;uniform sampler2D map;uniform float time,power;
   void main(){vec2 q=vec2(atan(p.x,p.z)*.318,p.y*.62);vec3 a=texture2D(map,q+vec2(time*.03,time*.02)).rgb,b=texture2D(map,q*2.3-vec2(time*.05,-time*.03)+a.rg*.12).rgb;
    float f=clamp(dot(normalize(n),normalize(e)),0.,1.),k=a.r*.55+b.g*.42+b.r*.2;
    vec3 c=mix(vec3(.62,.05,.0),vec3(1.,.36,.03),smoothstep(.34,.62,k));c=mix(c,vec3(1.,.86,.46),smoothstep(.56,.86,k+.10*power-.06));c*=.55+.75*f;c+=vec3(1.,.42,.10)*pow(1.-f,2.2)*.9;gl_FragColor=vec4(c*(.62+.5*power),1.);}`});
 return new T.Mesh(new T.SphereGeometry(R,48,32),m);
}
export async function build({env,low}){
 const group=new T.Group(),metal=alloy({plate:brushed(4),envMap:env,envMapIntensity:.75,roughness:.95,metalness:.88,fog:false},{rim:0xff7a4a,rimPower:.22,rimWidth:2.8,rimDir:[-.3,.8,.1]});
 // ---- the star and the seven-sided cage it burns in
 const core=new T.Group();core.position.set(0,-.36,-.12);group.add(core);
 const star=sun(.30);core.add(star);const corona=halo(0xff7a1c,1.75,.95),heart=halo(0xffd27a,.95,.8);corona.position.z=.1;heart.position.z=.32;core.add(corona,heart);
 const cage=new T.Group();core.add(cage);{
  const f=new Forge(1.6),N=7,O=ngon(N,.56),I=ngon(N,.40);f.frame(O,I,-.12,.12,{bevel:.028,cap:0x4a4148,lip:0x93858c,side:0x241c21,wall:0x3a1712});
  const g=new Forge(1.8);for(let i=0;i<N;i++){const a=PI/2+i*TAU/N,b=a+PI/N;
   g.at(Math.cos(a)*.52,Math.sin(a)*.52,.0,0,0,a-PI/2);g.box(0,0,.02,.17,.14,.30,{bevel:.022,side:0x2b2328,cap:0x7a1d1c,lip:0xb8685a});g.box(0,.085,.0,.09,.08,.18,{bevel:.016,side:0x221a1f,cap:0x3b3238,lip:0x8d7f86});
   // a claw from each clamp closes over the star
   const R=[[.02,-.06,.12,.050,.036],[0,-.16,.24,.040,.030],[0,-.27,.27,.024,.020],[0,-.36,.22,.003,.003]].map(([x,y,z,w,d])=>[V(x,y,z+d),V(x+w,y,z),V(x,y,z-d),V(x-w,y,z)]);g.loft(R.map(r=>[...r].reverse()),{col:(l,k)=>hex([0x6a5f66,0x2b2328,0x1b1518,0x453b41][k<0?0:k%4]).multiplyScalar(1-.08*l)});
   g.at(Math.cos(b)*.49,Math.sin(b)*.49,.0,0,0,b-PI/2);g.box(0,0,.125,.20,.045,.03,{bevel:.008,side:0x1c1518,cap:0x382f35,lip:0x6d5f66})}
  g.at();cage.add(f.mesh(metal),g.mesh(metal));
  cage.rim=neon([{points:inset(I,.010).map(p=>V(p[0],p[1],.112)),closed:true}],{width:.034,core:.28,power:1,color:0xff6a1a});cage.add(cage.rim)}
 await rest();
 // ---- the wings
 const wings=[-1,1].map(q=>wing(q,metal));for(const w of wings){w.g.position.set(0,-.12,-.62);group.add(w.g)}await rest();
 // ---- three heads on three living necks
 const SEAT=[{at:V(-.86,-.10,.22),s:.47,path:[[-.86,-.10,.05],[-1.02,.04,-.24],[-1.26,-.32,-.36],[-.98,-.80,-.36],[-.34,-.58,-.34]]},{at:V(0,.33,.26),s:.64,path:[[0,.33,.02],[.03,.66,-.34],[.30,.62,-.64],[.36,.14,-.66],[.06,-.22,-.40]]},{at:V(.86,-.10,.22),s:.47,path:[[.86,-.10,.05],[1.02,.04,-.24],[1.26,-.32,-.36],[.98,-.80,-.36],[.34,-.58,-.34]]}];
 const heads=[];for(const [i,q]of SEAT.entries()){const D=dragon({env,crown:i===1?2:1,seed:i*2.1}),N=neck({env,count:14,fins:!low});await rest();group.add(D.head,N.group);const pts=q.path.map(p=>V(...p));heads.push({...q,D,N,i,pts,home:pts.map(p=>p.clone()),curve:new T.CatmullRomCurve3(pts,false,'centripetal')})}
 const sparks=motes(80,{size:[2.8,2.2,1.4],color:0xff5a18,color2:0xffc060,px:.055,speed:.7,seed:5,power:.9});group.add(sparks);
 const flare=halo(0xffa050,5,1);flare.position.z=.6;group.add(flare);
 return {group,fit:.92,low:-1.05,frame(s){
  const {t,arrive:k,flash,thump,heat,rage,act}=s,m=s.motion?1:0,d=s.dead,look=s.look?.[0]||0;sparks.tick(t);star.material.uniforms.time.value=t;
  const lit=ease(.02,.30,k),g=gather(act),carry=s.carry||0,spread=back(.30,.78,k);
  wings.forEach(({g:w,m:u,rim,s:q})=>{const beat=m*Math.sin(t*1.25),fold=1-spread;w.rotation.set(-.10-.05*beat+g*.10,q*(-.16+fold*1.15-.13*beat-g*.10+rage*.05),q*(-.04-fold*.75+.035*beat));w.scale.setScalar(Math.max(.02,mix(.45,1,spread))*1.0);u.uniforms.time.value=t;const p=(d!=null?Math.max(0,1-d*1.5):1)*lit*(.55+.22*thump+g*.7+rage*.2+flash*.4);u.uniforms.power.value=p;rim.power(p*1.1);if(d!=null){w.position.y=-.12-d*d*.8;w.rotation.z+=q*-d*.9;w.rotation.x-=d*.5}else w.position.y=-.12});
  cage.rotation.z=m*t*.12;cage.rotation.x=m*.10*Math.sin(t*.5);core.scale.setScalar((1+thump*.03)*mix(.05,1,back(.0,.34,k)));
  heads.forEach(h=>{
   const {D,N,i}=h,H=D.head,held=i===1?carry:0,up=held>0||i===1&&s.carry!=null?1:out(.18+i%2*.10,.62+i%2*.10,k),W=swing(act,i,{draw:.72,snap:.15,rest:.42}),w=W.wind*(1-W.blow),b=W.blow,ph=i*2.1,x=i-1;
   const own=act?act.strikes.some(e=>e.aim?.includes(i)&&e.to<.12&&-e.to<.34):false,roar=ease(.66,.80,k)*(1-ease(.93,1,k));
   const face=(look-x)*.24;                                           // each one watches the ship from where it hangs
   H.position.set(h.at.x+m*.05*Math.sin(t*.8+ph)-x*(.10*w+.20*b),h.at.y+m*.05*Math.sin(t*1.15+ph)+.20*w-.20*b-(1-up)*2.2,h.at.z-.35*w+.95*b+roar*.22-flash*.06);
   H.rotation.set(.14+m*.05*Math.sin(t*.93+ph)-.34*w+.26*b-roar*.3,face*(1-.5*b)+m*.07*Math.sin(t*.61+ph),-x*.10+m*.05*Math.sin(t*.47+ph),'YXZ');H.scale.setScalar(h.s*(1+thump*.02+b*.06));
   // the first head was always its own: it keeps its place while the others tear free
   if(held){H.position.lerp(V(look*.04,.02+m*.035*Math.sin(t*1.15),0),held);H.scale.setScalar(mix(h.s,.93,held))}
   h.pts.forEach((p,j)=>{const u=j/(h.pts.length-1),e=h.home[j],f=(1-u)**1.6;p.copy(e);if(!j)p.copy(H.position).add(V(0,-.02,-.12));else p.add(V((H.position.x-h.at.x)*f+m*.03*Math.sin(t*1.3-u*4+ph),(H.position.y-h.at.y)*f+m*.03*Math.cos(t*1.1-u*4+ph),(H.position.z-h.at.z)*f*.9))});
   N.set(h.curve,.092*h.s/.47,.17,{up:i===1?V(0,0,1):V(x*.8,.3,.6),shed:d!=null?d*1.1:0,from:.05});
   const light=clamp(g*.25+w*.75+(own?1:0)+roar*.8,0,1.5),wake=Math.max(held>0||i===1&&s.carry!=null?1:0,ease(.34+i%2*.1,.60+i%2*.1,k)),open=clamp(.14+rage*.06+m*.05*Math.max(0,Math.sin(t*1.4+ph))+roar*.8+w*.42+(own?.6:0)+b*.3);
   if(d!=null){const v=Math.max(0,1-d*1.4);D.live({open:.9,light:v,wake:v,t});N.fire.color.setScalar(v);H.position.x+=x*d*.9;H.position.y-=d*d*.9-(i===1?d*.5:0);H.rotation.z+=(x||.6)*d*1.6;return}
   D.live({open,light,wake,flash,rage,t:t+ph,flicker:s.phase>i?.84+.16*Math.sin(t*19+ph):1});N.fire.color.setScalar(wake*(.72+light*.75+.12*Math.sin(t*4+ph)));
  });
  if(d!=null){const c=ease(0,.5,d);star.scale.setScalar(Math.max(.01,1+c*1.4-ease(.5,1.1,d)*2.4));corona.power(1.6*Math.exp(-d));heart.power(1.4*Math.exp(-d*1.4));flare.power(d<.45?d*1.4:1.35*Math.exp(-(d-.45)*2.4));cage.scale.setScalar(1+d*1.3);cage.rotation.z+=d*2;cage.rim.power(Math.max(0,1-d));return}
  star.scale.setScalar(1+.05*heat+.03*Math.sin(t*2));cage.scale.setScalar(1);flare.power(0);const p=lit*(.72+.25*thump+g*.6+rage*.2);star.material.uniforms.power.value=p;corona.power(p*.8);heart.power(p*.55);cage.rim.power(lit*(.8+.3*thump+g*.5));
  if(act)breathe(s,heads.map(h=>h.D.gape),l=>l);
 }};
}

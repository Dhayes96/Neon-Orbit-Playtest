// ARCHON, the Iron Verdict. Marble plate over a black iron frame, one arm
// rebuilt from someone else's machine, and the scales it weighs you with.
import {T,V,PI,TAU,clamp,mix,ease,out,back,rng,hex,Forge,alloy,brushed,studio,neon,halo,motes,mist,burst,noiseField,crackField,dataMap,normals,once,rest} from './kit.mjs';
import {swing,gather,land} from './fury.mjs';
import {mirrorFloor,mirrored,fbm,value} from './land.mjs';

const IVORY=0xe9e4da,PALE=0xcfc9c0,IRON=0x33363e,DARK=0x1d2027,RUST=0xb8461c,RUST2=0x8c3315,GOLD=0xffc070,ICE=0x4fd4ff;
const v3=a=>V(a[0],a[1],a[2]||0);
// A chamfered beam that follows a bone. sections: [u, halfWidth, halfDepth, dx, dz]
function limb(f,a,b,sections,col,{cut=.30,roll=0,cap}={}){
 const d=b.clone().sub(a),y=d.clone().normalize(),x=V(1,0,0).applyAxisAngle(V(0,1,0),roll);x.addScaledVector(y,-x.dot(y)).normalize();const z=x.clone().cross(y);
 const rings=sections.map(([u,w,h,dx=0,dz=0])=>{const o=a.clone().addScaledVector(d,u).addScaledVector(x,dx).addScaledVector(z,dz),c=Math.min(w,h)*cut;
  return [[w,h-c],[w-c,h],[-w+c,h],[-w,h-c],[-w,-h+c],[-w+c,-h],[w-c,-h],[w,-h+c]].map(([p,q])=>o.clone().addScaledVector(x,p).addScaledVector(z,q)).reverse()});
 const base=hex(col);f.loft(rings,{col:(l,i)=>base.clone().multiplyScalar(i<0?.8:[1.06,.86,1,.92,.8,.88,1,.94][i%8]*(.95+.07*(l%2)))});
}
// Shaped plate: outline in its own xy, bent slightly along x, set by a matrix.
function plate(f,m,outline,thick,col,{lip=GOLD,bow=0,bevel=.012}={}){
 const o=f.m.clone();f.m.multiply(m);const area=T.ShapeUtils.area(outline.map(p=>new T.Vector2(...p)));
 f.extrude(area>0?outline:[...outline].reverse(),-thick,0,{bevel,cap:hex(col),lip:hex(lip),side:hex(col).multiplyScalar(.62)});f.m.copy(o);
}
const M=(x,y,z,rx=0,ry=0,rz=0,s=1)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),V(s,Math.abs(s),Math.abs(s)));
export async function create({renderer,low}){
 const rt=studio(renderer,{sky:0xb9c0cc,ground:0x5a5a60,power:.85,blur:.03,panels:[[0xffffff,5.5,[0,1,-.35],5,5],[0xfff0dc,3.0,[-1,.4,.4],2,7],[0xdfeaff,2.2,[1,.5,.3],2,6],[0xffd9a8,1.6,[0,-1,.4],8,3],[0x101218,1,[.3,.05,1],5,3.2]]});
 const env=rt.texture,boss=new T.Group(),figure=new T.Group(),body=new T.Group();boss.add(figure);figure.add(body);figure.scale.setScalar(.966);figure.position.y=-.10;
 await rest();
 // ivory with gold in the breaks
 const vein=once('kintsugi',()=>{const n=512,a=crackField(n,3,23,.08),b=crackField(n,8,37,.07),c=noiseField(n,5,6,9),h=new Float32Array(n*n),k=new Float32Array(n*n);for(let i=0;i<h.length;i++){k[i]=Math.max(Math.max(0,1-a[i]/.020)*(.35+.65*ease(.4,.6,c[i])),Math.max(0,1-b[i]/.028)*ease(.5,.64,c[i])*.7);h[i]=c[i]*.10-k[i]*.10}
  return {n:normals(h,n,2.4),map:dataMap(n,(x,y,i)=>{const g=.90+.22*(c[i]-.5),q=k[i];return [mix(g,.70,q),mix(g*.985,.52,q),mix(g*.96,.30,q)]},true),orm:dataMap(n,(x,y,i)=>[1,clamp(.42+.3*(c[i]-.4)-k[i]*.2),k[i]*.8])}});
 const marble=new T.MeshStandardMaterial({vertexColors:true,color:0xdbe7f8,map:vein.map,normalMap:vein.n,roughnessMap:vein.orm,metalnessMap:vein.orm,roughness:1,metalness:1,envMap:env,envMapIntensity:.62,fog:false});
 const iron=alloy({plate:brushed(4),envMap:env,envMapIntensity:1.0,roughness:.7,metalness:.9,fog:false});
 const enamel=alloy({plate:brushed(9),envMap:env,envMapIntensity:.7,roughness:.8,metalness:.35,fog:false});
 await rest();
 // each limb is a pair of meshes (armour, frame) so the figure can breathe
 const part=(px=0,py=0,pz=0)=>{const g=new T.Group();g.position.set(px,py,pz);const a=new Forge(1.7),b=new Forge(2.2),c=new Forge(1.8),l=[];return {g,a,b,c,l,done(){if(a.p.length)g.add(a.mesh(marble));if(b.p.length)g.add(b.mesh(iron));if(c.p.length)g.add(c.mesh(enamel));if(l.length){const n=neon(l,{width:.020,core:.36,power:1,color:ICE});g.add(n);g.line=n;lines.push(n)}return g}}},lines=[];
 const cable=(f,pts,r)=>{for(let i=0;i<pts.length-1;i++)f.rod(v3(pts[i]),v3(pts[i+1]),r,7,{col:DARK})};

 await rest();
 // ---------------- torso
 const torso=part(0,.30,0);{const {a,b,l}=torso;
  limb(b,V(0,-.16,0),V(0,.36,-.01),[[0,.115,.10],[.25,.135,.115],[.5,.15,.12],[.75,.21,.14],[1,.25,.15]],IRON);
  for(let i=0;i<5;i++){const y=-.12+i*.062;limb(b,V(-.13-i*.008,y,.055),V(.13+i*.008,y,.055),[[0,.018,.05],[.5,.026,.078],[1,.018,.05]],i%2?0x4a4e58:0x272a32);l.push([V(-.028,y,.142),V(.028,y,.142)])}
  for(const s of[-1,1]){cable(b,[[s*.10,-.12,.06],[s*.15,.02,.08],[s*.17,.12,.06]],.018);cable(b,[[s*.07,-.10,.1],[s*.10,.03,.115],[s*.09,.13,.1]],.013);
   // breast: two broad facets meeting at a keel, collar above
   const P=(x,y,z)=>V(s*x,y,z),t=(p,q,r,c)=>s>0?a.tri(p,q,r,hex(c)):a.tri(p,r,q,hex(c)),K0=P(0,.40,.18),K1=P(0,.24,.265),K2=P(0,.045,.20),A=P(.17,.43,.145),B=P(.335,.36,.115),C=P(.325,.225,.145),D=P(.20,.135,.175),E=P(.19,.29,.225);
   t(K0,E,A,IVORY);t(K0,K1,E,0xf4f0e8);t(K1,D,E,0xdcd6cc);t(K1,K2,D,0xc8c2b8);t(A,E,B,0xf2eee6);t(E,C,B,0xe2dcd2);t(E,D,C,0xcdc7bd);
   const back=P(.30,.30,-.12);t(B,back,A,0xb8b2a8);t(B,C,back,0xa8a298);t(C,D,back,0x8f8a82);
   plate(a,M(s*.24,.085,.13,.25,s*.5,s*-.25,s),[[-.075,.07],[.085,.09],[.10,-.02],[.02,-.105],[-.05,-.05]],.05,0xd8d2c8);
   plate(a,M(s*.115,.435,.12,-.5,s*.2,s*.1,s),[[-.08,.03],[.10,.045],[.13,-.02],[-.05,-.035]],.05,PALE);
   l.push([P(.20,.315,.205),P(.272,.302,.178)],[P(.235,.262,.196),P(.262,.255,.186)]);
  }
  l.push({points:[V(0,.41,.185),V(0,.24,.271),V(0,.05,.206)],width:1.35});
 }torso.done();body.add(torso.g);
 await rest();
 // ---------------- head
 const head=part(0,.80,.015);{const {a,b,l}=head;
  limb(b,V(0,-.10,-.01),V(0,.02,0),[[0,.055,.05],[1,.05,.05]],IRON);
  limb(a,V(0,-.005,-.012),V(0,.185,-.02),[[0,.060,.060],[.22,.078,.082],[.55,.082,.092],[.80,.066,.080],[1,.032,.045]],IVORY,{cut:.55});
  for(const s of[-1,1]){
   plate(b,M(s*.079,.075,.0,0,s*PI/2,0,1),[[-.045,.06],[.03,.075],[.045,.02],[.03,-.05],[-.03,-.045]],.02,0x4a4e58,{lip:0x8a8f9a});
   plate(a,M(s*.086,.125,-.02,.12,s*1.2,s*.12,s),[[-.02,-.05],[.045,-.05],[.062,.075],[.03,.03]],.018,PALE);
   plate(a,M(s*.036,.022,.072,.16,s*.42,0,s),[[-.030,.036],[.036,.044],[.040,-.012],[.010,-.056],[-.030,-.044]],.024,0xd6d0c6);
   l.push({points:[V(s*.014,.076,.092),V(s*.060,.092,.074)],width:1.0});
  }
  plate(b,M(0,.078,.074,0,0,0),[[-.066,.02],[.066,.02],[.058,-.018],[0,-.03],[-.058,-.018]],.03,0x14161b,{lip:0x2a2d35});
  plate(a,M(0,.108,.082,-.22,0,0),[[-.070,-.012],[0,-.030],[.070,-.012],[.052,.034],[-.052,.034]],.03,IVORY);
  limb(b,V(0,.10,.088),V(0,.205,-.03),[[0,.012,.012],[.5,.016,.022],[1,.010,.02]],0x2a2d35);
  l.push({points:[V(0,.075,.098),V(0,.005,.090)],width:.7});
 }head.done();body.add(head.g);
 const gaze=[-1,1].map(s=>{const h=halo(0x59d8ff,.17,.7,{x:1.6,y:.7});h.position.set(s*.038,.085,.12);head.g.add(h);return h});
 await rest();
 // ---------------- shoulders: great folded wings of plate
 const pauldron=s=>{const p=part(s*.385,.63,.0),{a,b,l}=p;p.g.scale.setScalar(1.14);
  limb(b,V(s*-.10,-.02,0),V(s*.10,-.06,0),[[0,.085,.085],[1,.095,.09]],IRON);b.rod(V(s*.04,-.05,.07),V(s*.04,-.05,.13),.055,14,{col:0x4a4e58});
  const Q=(x,y,z)=>V(s*x,y,z),t=(p,q,r,c)=>s>0?a.tri(p,q,r,hex(c)):a.tri(p,r,q,hex(c));
  const A=Q(-.06,.215,.05),B=Q(.10,.185,.16),C=Q(.285,.055,.14),D=Q(.30,-.095,.09),E=Q(.06,.02,.20),F=Q(-.05,.09,.15),G=Q(.26,.06,-.12),H=Q(.0,.21,-.12),I=Q(.29,-.11,-.08);
  t(A,F,B,IVORY);t(F,E,B,0xdfd9cf);t(B,E,C,0xf3efe7);t(E,D,C,0xd2ccc2);t(A,B,H,0xf6f2ea);t(B,C,G,0xe6e0d6);t(B,G,H,0xe6e0d6);t(C,D,I,0xb9b3a9);t(C,I,G,0xb9b3a9);t(E,Q(.10,-.05,.16),D,0x8f8a82);t(F,Q(.0,-.0,.12),E,0x9a948b);
  plate(a,M(s*.19,-.045,.155,.1,s*.30,s*-.60,s),[[-.12,.045],[.12,.055],[.145,-.02],[.02,-.075],[-.11,-.04]],.03,0xdcd6cc);
  plate(a,M(s*.05,.15,.165,-.35,s*.16,s*-.18,s),[[-.10,.03],[.12,.035],[.10,-.025],[-.08,-.03]],.02,PALE);
  p.done();return p.g};
 const padL=pauldron(-1),padR=pauldron(1);body.add(padL,padR);
 await rest();
 // ---------------- left arm (viewer's left): grips the staff
 const EL=[-.62,.27,.03],FI=[-.845,.545,.13];
 const armL=part();{const {a,b,l}=armL;
  limb(b,V(-.40,.55,.0),v3(EL),[[0,.075,.075],[.5,.062,.064],[1,.072,.07]],IRON);
  limb(a,V(-.44,.50,.02),V(-.60,.31,.04),[[0,.078,.085],[.3,.098,.100],[.75,.090,.09],[1,.06,.07]],IVORY);
  b.rod(V(-.62,.27,-.07),V(-.62,.27,.12),.062,14,{col:0x4a4e58});
  limb(b,v3(EL),v3(FI),[[0,.058,.058],[1,.045,.045]],DARK);
  limb(a,V(-.645,.225,.05),V(-.825,.475,.115),[[0,.075,.08,0,0],[.16,.118,.110,-.02,0],[.55,.108,.105,-.012,0],[.9,.085,.085],[1,.062,.065]],0xe2dcd2,{roll:.3});
  plate(a,M(-.74,.265,.145,.05,-.35,.95),[[-.20,.045],[-.02,.075],[.16,.04],[.12,-.06],[-.05,-.10],[-.27,-.045]],.035,0xd2ccc2);
  plate(a,M(-.655,.13,.05,.1,-.3,.55),[[-.10,.06],[.06,.05],[.04,-.02],[-.10,-.13]],.03,0xb9b3a9);
  l.push([V(-.70,.345,.185),V(-.775,.445,.205)]);
  // fist: four stacked fingers and a thumb round the pole
  limb(b,V(-.80,.46,.11),V(-.85,.60,.12),[[0,.055,.055],[.5,.072,.075],[1,.06,.06]],0x3a3d46);
  for(let i=0;i<4;i++){const y=.605-i*.044;b.rod(V(-.905,y-.012,.165),V(-.795,y+.006,.205),.0245,8,{col:[0x5a5e68,0x4a4e58][i%2]});b.rod(V(-.795,y+.006,.205),V(-.768,y+.004,.12),.022,8,{col:0x3a3d46});b.rod(V(-.905,y-.012,.165),V(-.915,y-.01,.09),.022,8,{col:0x3a3d46})}
  b.rod(V(-.79,.625,.14),V(-.875,.645,.185),.022,8,{col:0x5a5e68});
 }armL.done();body.add(armL.g);
 await rest();
 // ---------------- right arm (viewer's right): the borrowed one
 const ER=[.565,.225,.02],HR=[.70,-.20,.09];
 const armR=part();{const {b,c}=armR;
  limb(b,V(.42,.55,0),v3(ER),[[0,.07,.07],[1,.058,.06]],IRON);
  limb(c,V(.455,.455,.015),V(.55,.27,.03),[[0,.078,.082],[.2,.092,.094],[.8,.084,.086],[1,.062,.066]],RUST);
  plate(c,M(.485,.37,.118,.05,.15,-.42),[[-.06,.09],[.055,.085],[.065,-.05],[.0,-.105],[-.058,-.06]],.03,0xc8542a,{lip:0xe08a58});
  b.rod(V(.57,.225,-.07),V(.57,.225,.115),.058,14,{col:0x4a4e58});b.rod(V(.57,.225,.10),V(.57,.225,.128),.030,12,{col:0x8a8f9a});
  limb(b,v3(ER),v3(HR),[[0,.050,.05],[1,.042,.044]],DARK);
  limb(c,V(.585,.185,.03),V(.685,-.13,.08),[[0,.066,.072],[.14,.108,.104,.012],[.45,.112,.106,.014],[.8,.086,.086],[1,.066,.07]],RUST);
  plate(c,M(.66,.10,.142,.08,.38,-.32),[[-.055,.14],[.05,.165],[.085,.05],[.075,-.13],[.0,-.17],[-.058,-.08]],.035,0xcc5a2c,{lip:0xe89a62});
  plate(c,M(.735,.135,.04,.1,1.1,-.30),[[-.06,.15],[.05,.10],[.05,-.12],[-.03,-.16]],.03,RUST2,{lip:0xc86a3a});
  plate(c,M(.60,.02,.128,.05,-.25,-.30),[[-.04,.09],[.03,.09],[.03,-.06],[-.02,-.11]],.025,RUST2,{lip:0xc86a3a});
  for(const [x,y,z]of[[.61,.155,.155],[.70,-.03,.16],[.625,-.09,.15]])b.rod(V(x,y,z-.02),V(x,y,z+.008),.012,8,{col:0x9a9fa8});
  // open hand
  limb(b,V(.695,-.18,.09),V(.715,-.285,.115),[[0,.044,.034],[.5,.058,.036],[1,.05,.03]],0x4a4e58);
  for(let i=0;i<4;i++){const x=.672+i*.030,y=-.285;const p=[V(x,y,.12),V(x+.004*(i-1),y-.062,.142),V(x-.004,y-.112,.125),V(x-.012,y-.145,.095)];for(let j=0;j<3;j++)b.rod(p[j],p[j+1],.0145-.002*j,7,{col:j%2?0x3a3d46:0x5a5e68})}
  b.rod(V(.655,-.215,.12),V(.622,-.27,.15),.016,7,{col:0x5a5e68});b.rod(V(.622,-.27,.15),V(.628,-.325,.15),.0135,7,{col:0x3a3d46});
 }armR.done();body.add(armR.g);
 await rest();
 // ---------------- hips, tabard, cloak
 const hips=part(0,.05,0);{const {a,b,l}=hips;
  limb(b,V(-.24,.02,0),V(.24,.02,0),[[0,.075,.08],[.5,.095,.10],[1,.075,.08]],IRON);for(const s of[-1,1]){b.rod(V(s*.21,-.02,-.06),V(s*.21,-.02,.11),.082,16,{col:0x3f434d});b.rod(V(s*.21,-.02,.10),V(s*.21,-.02,.125),.04,12,{col:0x7a7f8a});
   plate(a,M(s*.155,.10,.115,-.12,s*.35,s*-.42,s),[[-.05,.085],[.12,.075],[.16,-.03],[.03,-.10],[-.055,-.04]],.035,IVORY);
   plate(a,M(s*.315,-.10,.085,-.05,s*.62,s*-.60+s*1.02,s),[[-.075,.20],[.05,.23],[.125,.03],[.115,-.23],[.03,-.17],[-.085,-.02]],.04,0xe4ded4);
   plate(a,M(s*.375,-.16,-.02,0,s*1.15,s*.40,s),[[-.08,.20],[.07,.22],[.12,-.05],[.09,-.30],[-.03,-.18]],.035,0xc6c0b6);
  }
  plate(a,M(0,.02,.165,-.09,0,0),[[-.105,.235],[-.055,.165],[.055,.165],[.105,.235],[.128,.05],[.095,-.44],[.018,-.72],[-.018,-.72],[-.095,-.44],[-.128,.05]],.04,0xece7dd,{bevel:.018});
  plate(a,M(0,.02,.190,-.09,0,0),[[-.045,.10],[.045,.10],[.055,-.06],[.03,-.50],[0,-.62],[-.03,-.50],[-.055,-.06]],.02,0xd8d2c8,{bevel:.010});
  l.push({points:[V(0,.10,.205),V(0,-.10,.215),V(0,-.54,.245)],width:.95});
 }hips.done();body.add(hips.g);
 const cloak=new Forge(1.2);for(const [x,w,h,z,k]of[[-.14,.20,1.05,-.10,1],[.06,.22,1.16,-.14,.86],[.24,.17,.86,-.09,.95],[-.32,.15,.78,-.12,.8]]){const q=[];for(let i=0;i<=6;i++){const u=i/6;q.push([V(x-w*(.5+.18*u)+.03*Math.sin(u*5+x*9),.10-h*u*(i===6?.93:1),z-.05*u),V(x+w*(.5+.18*u),.10-h*u*(i===6?1.12:1),z-.09*u+.02*Math.sin(u*6))])}for(let i=0;i<6;i++){const c=hex(0x8a8c94).multiplyScalar(k*(1-.05*i));cloak.face([q[i][0],q[i+1][0],q[i+1][1],q[i][1]],c);cloak.face([q[i][1],q[i+1][1],q[i+1][0],q[i][0]],c)}}
 const cape=cloak.mesh(alloy({plate:brushed(9),envMap:env,envMapIntensity:.5,roughness:.9,metalness:.2,fog:false}));body.add(cape);
 await rest();
 // ---------------- legs
 const leg=(s,H,Kn,F,k)=>{const p=part(),{a,b,l}=p,h=v3(H),n=v3(Kn),o=v3(F);
  limb(b,h,n,[[0,.085,.085],[.5,.070,.075],[1,.075,.08]],IRON);
  limb(a,h.clone().lerp(n,.10).add(V(s*.012,0,.02)),h.clone().lerp(n,.93).add(V(0,0,.025)),[[0,.098,.10],[.22,.125,.118],[.62,.112,.112],[.9,.084,.092],[1,.066,.08]],0xe8e2d8);
  plate(a,M((h.x+n.x)/2+s*.02,(h.y+n.y)/2,.155,-.04,s*.22,Math.atan2(n.x-h.x,h.y-n.y),1),[[-.062,.17],[.062,.17],[.085,.02],[.045,-.15],[-.045,-.15],[-.085,.02]],.03,0xf0ebe2);
  l.push([h.clone().lerp(n,.36).add(V(s*.025,0,.175)),h.clone().lerp(n,.68).add(V(s*.015,0,.168))]);
  b.rod(n.clone().add(V(0,0,-.09)),n.clone().add(V(0,0,.12)),.082,16,{col:0x3f434d});b.rod(n.clone().add(V(0,0,.11)),n.clone().add(V(0,0,.135)),.045,12,{col:0x8a8f9a});
  const ax=Math.atan2(o.x-n.x,n.y-o.y);
  // knee shield
  plate(a,M(n.x+s*.005,n.y-.05,.175,-.10,s*.12,ax),[[-.070,.135],[.070,.135],[.088,.03],[.045,-.10],[-.045,-.10],[-.088,.03]],.04,0xf2eee5);
  plate(b,M(n.x+(o.x-n.x)*.16,n.y-.17,.178,-.02,s*.1,ax),[[-.045,.09],[.045,.09],[.058,.0],[.022,-.16],[-.022,-.16],[-.058,.0]],.03,0x262a33,{lip:0x4a4e58});
  l.push({points:[V(n.x+(o.x-n.x)*.05,n.y-.10,.198),V(n.x+(o.x-n.x)*.26,n.y-.30,.202)],width:1.25});
  // greave flares into a bell over the foot
  limb(b,n,o.clone().add(V(0,.05,0)),[[0,.065,.07],[.5,.075,.085],[1,.11,.12]],DARK);
  limb(a,n.clone().lerp(o,.12),n.clone().lerp(o,.90),[[0,.085,.085,0,-.01],[.18,.118,.108],[.45,.125,.118,s*.008],[.8,.150,.150,s*.022],[1,.176,.176,s*.034]],0xe4ded4);
  for(const q of[-1,1]){const c=n.clone().lerp(o,.52);plate(a,M(c.x+q*.115,c.y,.085,-.05,q*.62,ax+q*.10,q),[[-.055,.27],[.05,.31],[.115,.05],[.150,-.30],[.02,-.22],[-.06,-.05]],.035,q*s>0?0xd8d2c8:0xede8de);l.push([V(c.x+q*.090,c.y+.14,.175),V(c.x+q*.116,c.y+.0,.176)])}
  plate(a,M(o.x+s*.19,o.y+.36,-.03,0,s*1.05,ax+s*.30,s),[[-.06,.30],[.06,.34],[.16,-.02],[.21,-.38],[.03,-.24],[-.06,-.05]],.035,0xc8c2b8);
  // foot
  limb(b,o.clone().add(V(0,.015,-.06)),o.clone().add(V(s*.02,.015,.27)),[[0,.10,.05],[.5,.125,.06],[1,.075,.035]],0x3a3d46,{cut:.3});
  plate(a,M(o.x+s*.012,o.y+.115,.20,-.82,0,0),[[-.10,.13],[.10,.13],[.155,-.02],[.13,-.15],[-.13,-.15],[-.155,-.02]],.06,0xece7dd);
  for(const q of[-1,1])plate(a,M(o.x+q*.13,o.y+.075,.17,-.35,q*.9,0,q),[[-.09,.09],[.07,.10],[.12,-.075],[-.10,-.075]],.04,0xdad4ca);
  p.done();return p.g};
 const legL=leg(-1,[-.20,.02,0],[-.30,-.44,.05],[-.45,-1.30,.05],0),legR=leg(1,[.20,.02,0],[.345,-.45,.05],[.52,-1.30,.05],1);body.add(legL,legR);
 await rest();
 // ---------------- the staff of judgement
 const staff=new T.Group();staff.position.set(-.845,0,.145);body.add(staff);{const f=new Forge(2.4),g=new Forge(2);
  f.rod(V(.0,-1.32,0),V(0,1.22,0),.026,12,{col:0x24262d});for(let i=0;i<9;i++)f.rod(V(0,-.9+i*.13,0),V(0,-.885+i*.13,0),.031,12,{col:0x4a4e58});
  g.rod(V(0,-1.36,0),V(0,-1.10,0),.062,8,{r2:.040,col:0xd8a860,smooth:false});g.rod(V(0,-1.37,0),V(0,-1.32,0),.085,8,{col:0xb98a48,smooth:false});
  g.rod(V(0,.70,0),V(0,.90,0),.038,8,{col:0xd8a860,smooth:false});g.rod(V(0,1.03,0),V(0,1.12,0),.044,8,{col:0xe8bc78,smooth:false});g.rod(V(0,1.2,0),V(0,1.28,0),.034,8,{r2:.012,col:0xe8bc78,smooth:false});
  staff.add(f.mesh(iron));
  const N=48,R0=.30;for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU,P=(r,y,t)=>V(Math.sin(t)*r,1.08+y,Math.cos(t)*r);const c=i%8===0?0xf0c888:0xcaa066;
   g.face([P(R0+.022,-.022,a),P(R0+.022,-.022,b),P(R0+.022,.022,b),P(R0+.022,.022,a)],c);g.face([P(R0-.022,.022,a),P(R0-.022,.022,b),P(R0-.022,-.022,b),P(R0-.022,-.022,a)],c);g.face([P(R0+.022,.022,a),P(R0+.022,.022,b),P(R0-.022,.022,b),P(R0-.022,.022,a)],0xf0d8b0);g.face([P(R0-.022,-.022,a),P(R0-.022,-.022,b),P(R0+.022,-.022,b),P(R0+.022,-.022,a)],0x9a7440)}
  for(let i=0;i<4;i++){const a=i*PI/2+.4;g.rod(V(Math.sin(a)*.03,1.075,Math.cos(a)*.03),V(Math.sin(a)*.285,1.08,Math.cos(a)*.285),.011,6,{col:0xd8a860})}
  const brass=alloy({plate:brushed(4),envMap:env,envMapIntensity:1.0,roughness:.6,metalness:1,emissive:0x6a4010,emissiveIntensity:.5,fog:false});staff.add(g.mesh(brass));
  staff.add(neon([{points:Array.from({length:49},(_,i)=>V(Math.sin(i/48*TAU)*(R0+.001),1.105,Math.cos(i/48*TAU)*(R0+.001)))}],{width:.026,core:.4,power:.85,color:0xffc887}));
  staff.brass=brass;}
 const ringGlow=halo(0xffd8a0,.95,.4,{x:1,y:.42});ringGlow.position.y=1.09;staff.add(ringGlow);
 const pans=[-1,1].map(s=>{const g=new T.Group();g.position.set(s*.285,1.06,.06);const f=new Forge(2.5);const h=.27;for(const a of[.4,2.5,4.6])f.rod(V(0,0,0),V(Math.sin(a)*.112,-h,Math.cos(a)*.112),.0045,5,{col:0xb8a080});
  f.at(0,-h,0).lathe([[1e-4,-.052],[.05,-.047],[.095,-.026],[.128,.004],[.136,.010],[.130,.014],[.09,-.012],[1e-4,-.030]],28,{col:0xd8c4a0});g.add(f.mesh(staff.brass));
  const m=halo(ICE,.40,.85,{x:1.25,y:.62});m.position.y=-h-.028;g.add(m);const m2=halo(0xc8f4ff,.16,.8,{x:1.6,y:.5});m2.position.y=-h-.02;g.add(m2);staff.add(g);return {g,m,s}});
 await rest();
 // light pooled under the feet
 const base=new T.Group();base.position.y=-1.34;figure.add(base);{const p=(a,b,z)=>[V(a,0,z),V(b,0,z)];const n=neon([p(-1.08,-.20,.36),p(.24,1.0,.36),p(-.98,-.26,.42),p(.30,.92,.42)],{width:.05,core:.4,power:.8,color:0xffd8a8});base.add(n);base.n=n;}
 const pool=[-.45,.52].map(x=>{const h=halo(0xffd9a8,.9,.42,{x:1.3,y:.42});h.position.set(x,-1.28,.45);figure.add(h);return h});

 await rest();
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
 const heaven=new T.Mesh(new T.SphereGeometry(900,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',fragmentShader:'varying vec3 d;void main(){vec3 n=normalize(d);float a=atan(n.x,-n.z);vec3 c=mix(vec3(.56,.58,.63),vec3(.20,.22,.27),smoothstep(.0,.42,abs(a)));c+=vec3(.42,.42,.42)*exp(-a*a*34.)*smoothstep(-.1,.7,n.y);c*=mix(.86,1.05,smoothstep(0.,.5,n.y));gl_FragColor=vec4(min(c,vec3(1.)),1.);}'}));heaven.frustumCulled=false;heaven.renderOrder=-10;world.add(heaven);
 const shafts=[[-3,40,-118,16,92,.55],[5,42,-124,9,96,.5],[-14,38,-112,10,86,.28],[15,40,-112,9,86,.28]].map(([x,y,z,w,h,p],i)=>{const o=mist({w,h,color:0xfff6e8,power:p,seed:2+i*3,scale:[1,.12],speed:.008,fade:.02});o.position.set(x,y,z);world.add(o);return o});
 const veil=[[0,7,-70,150,18,.20],[0,16,-100,170,34,.26]].map(([x,y,z,w,h,p],i)=>{const o=mist({w,h,color:0xe8ecf4,power:p,seed:7+i,scale:[2,.5],speed:.02});o.position.set(x,y,z);world.add(o);return o});
 const twin=low?null:mirrored(set);if(twin)world.add(twin);
 const floor=mirrorFloor({deep:[.36,.37,.40],sheen:[.62,.64,.69],far:[.62,.64,.68],farRange:[-96,-150],clear:.46,map:st.map,gold:[1,.80,.52],body:`
   c=mix(vec3(.20,.21,.24),vec3(.50,.52,.57),f)*(.62+grain*.5);
   float tile=max(seam(p.x*.125+.5,.0035),seam(p.y*.105,.0035));c*=1.-.62*tile;
   float ring=length((p-vec2(0.,-46.))*vec2(1.,1.));float g=line(ring-33.,.09)+line(p.y+44.5,.06)*step(abs(p.x),30.);
   c+=gold*(min(g,1.)*.75+haze(ring-33.,.8)*.18)*(1.+charge);c+=vec3(.30,.26,.20)*haze(p.x,3.4)*smoothstep(10.,-52.,p.y);`});world.add(floor);
 const dust=motes(110,{size:[56,40,70],color:0xfff0d8,color2:0xffffff,px:1.0,speed:.10,mode:1,seed:9,power:.55});dust.position.set(0,18,-34);world.add(dust);
 const pieces=[torso.g,head.g,padL,padR,armL.g,armR.g,hips.g,legL,legR,staff,cape],home=pieces.map(o=>({o,p:o.position.clone(),q:o.quaternion.clone()}));
 const dirs=[[0,.4,.3],[.1,1.2,.5],[-1.1,.7,.4],[1.1,.8,.4],[-1.2,.2,.5],[1.3,.0,.5],[.1,-.2,.6],[-.8,-.5,.3],[.8,-.5,.3],[-1.3,.5,.6],[0,-.3,-.5]];
 const nova=halo(0xd8efff,3.8,1);figure.add(nova);const q0=new T.Quaternion(),ax=V();
 return {boss,world,env:rt,fog:{color:0x8b909d,density:.0046},light:{hemi:[0xe2eaf8,0x5a544c,.62],key:[0xffffff,2.1,1,9,-5],fill:[0xfff2e0,2.0,-5,6,7],kick:[0xbfe4ff,.8,6,2,3]},depth:58,tilt:.105,fit:1,bloom:.72,vignette:.24,knee:.80,ground:-1.415,strikes:true,
  frame(s){
   const {t,arrive:k,phase,flash,thump,heat,rage}=s,m=s.motion;
   shafts.forEach(o=>o.tick(t));veil.forEach(o=>o.tick(t));dust.tick(t);floor.tick(t,heat+thump*.3);lights.power(.88+.12*thump);
   home.forEach(({o,p,q})=>{o.position.copy(p);o.quaternion.copy(q)});
   const w=m?1:0,b=Math.sin(t*1.15)*w,sway=Math.sin(t*.52)*w;
   if(s.dead!=null){
    const d=s.dead,e=1-Math.exp(-Math.max(0,d-.3)*1.9);nova.power(d<.3?d*1.6:Math.max(0,1.05*Math.exp(-(d-.3)*2.2)));
    home.forEach(({o},i)=>{const [x,y,z]=dirs[i];o.position.x+=x*e*1.1;o.position.y+=y*e*.8-Math.max(0,d-.3)**2*.55;o.position.z+=z*e;ax.set(z,x,-y).normalize();o.quaternion.premultiply(q0.setFromAxisAngle(ax,e*(1.2+i%3*.6)*(i%2?1:-1)))});
    const v=Math.max(0,1-d*1.3);lines.forEach(n=>n.power(v*(.6+.4*Math.sin(d*50))));gaze.forEach(h=>h.power(v));pans.forEach(p=>p.m.power(v));ringGlow.power(v*.4);base.n.power(v);pool.forEach(h=>h.power(v*.4));return;
   }
   nova.power(0);
   // it was kneeling before you came. It stands, then its light climbs the frame
   const stand=out(0,.56,k),slam=k<1?ease(.58,.66,k)*(1-ease(.70,.95,k)):0,lift=(k<1?ease(.36,.56,k)*(1-ease(.56,.64,k))*.20:0)+heat*.09;
   body.position.y=-(1-stand)*.42;body.scale.setScalar(1);
   const breath=b*.006+thump*.005;torso.g.position.y+=breath;head.g.position.y+=breath*1.4;padL.position.y+=breath*1.6;padR.position.y+=breath*1.6;armR.g.position.y+=breath;
   const lx=(s.look?.[0]||0);head.g.rotation.set(.10+(1-stand)*.7+heat*.10-flash*.12,lx*.34+sway*.06,sway*.02);torso.g.rotation.set((1-stand)*.3,lx*.06+sway*.022,flash*.02);
   padR.rotation.z=sway*.012;armR.g.rotation.z=.02*b+heat*.16;armR.g.rotation.x=-heat*.22;
   const act=s.act,W=swing(act,null,{draw:.80,snap:.14,rest:.5}),wind=W.wind*(1-W.blow),blow=W.blow;
   if(act){staff.position.y+=wind*.30-blow*.10;armL.g.position.y+=wind*.24-blow*.05;staff.rotation.x=-wind*.10+blow*.34;torso.g.rotation.x+=-wind*.06+blow*.16;head.g.rotation.x+=blow*.16;body.position.y-=blow*.05;armR.g.rotation.x-=wind*.5-blow*.3;
    const z=act.size,from=s.from(staff,V(0,1.09,0));for(const e of act.strikes)if(e.aim)for(const l of e.aim){const to=act.at[l],a=-e.to,end=to.clone().addScaledVector(to.clone().sub(from).normalize(),z);
     if(e.to>0&&e.to<.7)s.fury.beam(from,to,{w0:z*.03,w1:z*.05,power:.6*(1-e.to/.7),color:0x4fd4ff,core:.5});else if(a>=0&&a<.30){const v=ease(.12,.30,a);s.fury.beam(from,end,{w0:z*.22,w1:z*1.0,tail:v*.97,power:1.1,color:0x4fc4ff,core:.28})}}
    s.fury.glow(from,{size:z*(1+2.4*gather(act)+2*blow),power:.3+.7*gather(act),color:0x6fd8ff});land(s,{color:0x6fd8ff,size:z*2.6})}
   staff.position.y+=lift;armL.g.position.y+=lift*.8;staff.rotation.z=.010*sway+flash*.02;
   pans.forEach(({g,m:h,s:q})=>{const tip=(m?.055*Math.sin(t*1.3)*q:0)+q*heat*.17+q*rage*.05;g.position.y=1.06+tip*.5;g.rotation.z=(m?.05*Math.sin(t*1.7+q):0);h.power((.75+.2*thump+heat*1.0)*ease(.7,.9,k))});
   cape.rotation.x=(m?.03*Math.sin(t*.8):0)+.02;cape.rotation.z=m?.012*Math.sin(t*1.1):0;
   lines.forEach((n,i)=>{const o=[2,4,6,1,0,0,3][i%7]*.05;const on=ease(.42+o,.54+o,k);n.power((.78+.2*thump+heat*.8+flash*.6)*on*(phase>1&&(i+phase)%3===0?(Math.sin(t*23+i*2)>-.1?1:.25):1))});
   gaze.forEach(h=>h.power(ease(.74,.84,k)*(.62+heat*1.5+.12*thump+rage*.3)));ringGlow.power(.36+.16*thump+heat*.6+slam);base.n.power((.7+.2*thump)*ease(.5,.7,k)+slam);pool.forEach(h=>h.power(.36+.1*thump+slam*.9));
   marble.emissive.setRGB(.7,.9,1);marble.emissiveIntensity=flash*0.082;enamel.emissive.setRGB(1,.3,.08);enamel.emissiveIntensity=flash*0.096+heat*.10+(phase>2?.10:0);
  },
  dispose(){rt.dispose()}};
}

import * as T from './vendor/three.module.min.js';
import {unit,TAU} from './tri-laser.mjs';
const lime=0x91ff33,ice=0xc6ffc3;
const smooth=(x,a,b)=>{const u=unit((x-a)/(b-a));return u*u*(3-2*u)};
const wings=[[0x166c4a,0x82ff5d,0x7dff3b],[0xa6264c,0xff8579,0xff3b52],[0x2166ad,0x8ae1ff,0x44baff]];

// One static draw for the flagship, from its armoured silhouette down to
// the window ribbons, rotating hangar vanes and the collector aperture.
function flagship(){
 const pos=[],col=[],shade=new T.Color();
 function face(a,b,c,d,hex,k=1){
  shade.setHex(hex).multiplyScalar(k);
  for(const p of [a,b,c,a,c,d]){pos.push(...p);col.push(shade.r,shade.g,shade.b)}
 }
 const point=(i,r,h)=>[Math.cos(i*TAU)*r,h,Math.sin(i*TAU)*r];
 function strip(n,r,h,R,H,color,fraction=1,offset=0){
  for(let i=0;i<n;i++){
   const a=(i+offset)/n,b=(i+fraction+offset)/n;
   const q=typeof color==='function'?color(i):color;
   face(point(a,r,h),point(b,r,h),point(b,R,H),point(a,R,H),q,.86+.14*Math.sin(i*2.5));
  }
 }
 const profile=[[0,1.61],[1.6,1.52],[2.7,1.02],[5.1,.79],[7.1,.31],[8.1,-.04],[8.1,-.45],[7.6,-.71],
  [6.7,-.81],[6.6,-1.08],[5.14,-1.21],[4.33,-1.42],[2.88,-1.68],[2.68,-1.32],[1.9,-1.39],[1.51,-1.7],[0,-1.65]];
 const body=[0x8089a1,0x2c4962,0x657380,0x41586a,0x1c293d,0x040919,0x1f3348,0x080d1d,
  0x314e61,0x13213b,0x294152,0x192032,0x050b14,0x408476,0x0c1927,0x92fad0];
 for(let i=0;i<body.length;i++)strip(80,...profile[i],...profile[i+1],body[i]);
 strip(64,8.11,-.07,8.11,-.16,0xf12821,.91);
 strip(192,8.12,-.24,8.12,-.31,i=>i%7===0?0xff8755:i%3===0?0x6883ae:0xacfff4,.52);
 strip(80,7.99,-.56,7.78,-.66,0xe81828,.76);
 strip(96,7.32,-.81,6.88,-.91,i=>i%6?0x35506a:0x658095,.85);
 strip(48,6.64,-1.12,5.48,-1.35,i=>i%8===0?0x43688f:i%2?0x20304b:0x2b4162,.94);
 strip(48,6.35,-1.26,5.93,-1.36,i=>i%4?0x81f5d7:0x47799b,.25,.3);
 strip(80,5.2,-1.29,5.05,-1.32,0x80e9c3,.96);
 strip(24,4.7,-1.43,3.1,-1.8,i=>i%3?0x202e44:0x395866,.87);
 strip(72,3.74,-1.74,3.62,-1.79,0x91cc38,.74);
 strip(72,2.91,-1.73,2.78,-1.74,0x8cff70,.95);
 strip(24,2.64,-1.41,1.6,-1.81,0x334724,.83);
 strip(24,1.6,-1.81,1.39,-1.84,0xbaff4f,.90);
 for(let k=0;k<12;k++){
  const a=k/12,b=a+.026,A=point(a,7.85,-.7),B=point(b,7.85,-.7);
  const C=point(a,6.4,-1.8),D=point(b,6.4,-1.8),E=point(a,4.2,-1.41),F=point(b,4.2,-1.41);
  face(A,B,D,C,0x50677a);face(C,D,F,E,0x162b41);
  face(A,C,E,A,0x273954);face(B,F,D,B,0x131924);
  face(C,D,point(b,6.1,-1.77),point(a,6.1,-1.77),k%2?0x6aff66:0xa1ffda);
 }
 // Thick segmented armour around the ventral airlock. Recessed into
 // the underside, the shutters funnel towards a lit, octagonal collar.
 strip(8,1.61,-1.87,1.13,-2.01,0x253428,.988);
 strip(8,1.14,-2.02,1.03,-2.04,0xb2ff3a,.965);
 strip(8,1.03,-2.04,.91,-1.87,0x568521,.978);
 strip(8,.91,-1.87,.40,-1.81,0x97f835,.94);
 strip(8,.40,-1.81,0,-1.80,0xf2ffc4);
 for(let i=0;i<12;i++){
  const at=(part,r,h)=>point((i+part)/12,r,h);
  const A=at(.06,7.7,-1.05),B=at(.93,7.7,-1.05),C=at(.84,4.3,-1.65),D=at(.16,4.3,-1.65);
  face(A,B,C,D,0x131721);
  face(A,B,at(.93,7.9,-.57),at(.06,7.9,-.57),0x2b3039);
  face(C,D,at(.18,4,-1.5),at(.82,4,-1.5),0x292f3b);
  face(A,D,at(.19,4.3,-1.68),at(.09,7.7,-1.08),0x545865);
  face(at(.19,6.8,-1.25),at(.79,6.8,-1.25),at(.79,6.7,-1.27),at(.19,6.7,-1.27),0xd72925);
  for(let k=0;k<4;k++){
   const a=.2+.15*k,b=a+.113;
   face(at(a,5,-1.6),at(b,5,-1.6),at(b,4.83,-1.64),at(a,4.83,-1.64),k===0?0xc2ff7e:0x53674a);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
 return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false,fog:false}));
}
function membrane(){
 const mat=new T.ShaderMaterial({
  uniforms:{age:{value:0},power:{value:0}},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec3 N,V,P;
  void main(){vec4 p=modelViewMatrix*vec4(position,1.);N=normalMatrix*normal;V=-p.xyz;P=position;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec3 N,V,P;uniform float age,power;
  void main(){
   vec3 p=normalize(P);float rim=pow(1.-max(.0,dot(normalize(N),normalize(V))),2.6);
   vec2 uv=vec2(atan(p.z,p.x)*3.82,p.y*4.44),r=vec2(1.,1.732);
   vec2 a=mod(uv,r)-r*.5,b=mod(uv+r*.5,r)-r*.5;
   vec2 q=abs(dot(a,a)<dot(b,b)?a:b);
   float seam=smoothstep(.454,.49,max(q.x,dot(q,vec2(.5,.866))));
   float pulse=pow(.5+.5*cos(7.*p.y-4.*age),8.);
   float k=.037+.09*pulse+rim*.86+seam*(.043+.19*rim+.08*pulse);
   gl_FragColor=vec4(vec3(.22,1.,.39)*k+vec3(.68,1.,.74)*rim*rim,power);
  }`
 });
 const mesh=new T.Mesh(new T.SphereGeometry(1,32,18),mat);
 mesh.renderOrder=8;return mesh;
}
const LEVEL=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,0,-1),new T.Vector3(-1,0,0),new T.Vector3(0,1,0))),AXIS=new T.Vector3(0,0,1),CLS=['viper','raptor','hammer'];
function fighter({line,flare,tri,wing},c,s,t,index,u){
 const side=Math.sign(index),i=Math.abs(index)-1,colors=wings[i];
 const entry=1-smooth(t,i*.07,.54+i*.07),away=smooth(u,.64+i*.025,.89+i*.02);
 const x=s.x+side*(2.18+i*1.12+entry*1.8+away*4+.17*Math.sin(t*3.13+i));
 const y=s.y+.04+i*.97+entry*1.22+away*7+.19*Math.sin(t*2.38+index);
 const z=-2.1-i*3.72+entry*(i+7.4)-away*15+.46*Math.cos(2.2*t+index);
 const bank=side*(-.13+.19*Math.sin(2.16*t+i)-entry*.49+away*.91);
 const zoom=1+i*.09;
 const p=(a,b,d)=>[x+zoom*(a*Math.cos(bank)-b*Math.sin(bank)),y+zoom*(b*Math.cos(bank)+a*Math.sin(bank)+.17*d),z+zoom*d];
 const nose=p(0,.06,i===1?-1.54:-1.07),fin=p(0,.34,.19),tail=p(0,.01,.76);
 const recent=c.fx.filter(q=>q.side===index).at(-1),charge=recent?1-unit((t-(recent.age??0))/.16):0;
 if(wing)wing.push({cls:CLS[i],sq:i,x,y,z,q:new T.Quaternion().setFromAxisAngle(AXIS,bank).multiply(LEVEL),s:1.22*zoom,a:1,charge});
 if(!wing)for(const j of [-1,1]){
  const B=p(j*.28,.01,.19),C=p(j*.21,0,.76),wing=p(j*.81,-.03,[.76,-.58,.09][i]);
  const tip=p(j*.92,-.08,[.95,-.21,.55][i]),edge=p(j*.27,.01,[-.29,.55,-.24][i]);
  tri(nose,B,fin,j<0?0x99bed0:0x435572);tri(fin,B,C,0x586981);tri(fin,C,tail,j<0?0x2b3551:0x253243);
  tri(B,C,tip,colors[0]);tri(wing,tip,B,colors[0]);tri(wing,edge,B,colors[0]);
  tri(B,p(j*.22,.08,.56),p(j*.33,.37,.73),colors[1]);
  line(...wing,...edge,.064,colors[1],.77);
  line(...tip,...C,.052,colors[2],.87);
  line(...p(j*.16,.11,-.29),...p(j*.11,.27,.06),.05,ice,.91);
  flare(...wing,.27,colors[2],.9);
  const engine=p(j*.24,.02,.78);
  flare(...engine,.33,colors[2]);line(...engine,...p(j*.24,.03,1.42+entry*2),.13,colors[2],.74);
  if(i===2)line(...p(j*.81,-.01,.45),...p(j*.81,-.01,-.58),.079,ice);
 }
 if(!wing)flare(...p(0,.36,.07),.19,ice);
 for(const shot of c.fx){
  const k=unit((t-(shot.age??0))/.22);
  if(shot.side!==index||k>=1)continue;
  line(...nose,shot.x,shot.y,shot.z,.23,colors[2],1-k,t*5);
  flare(...nose,.72,colors[1],.96*(1-k));
 }
}
export function fleetScene(group){
 const root=new T.Group(),mother=flagship(),guard=membrane(),look=new T.Vector3();
 root.add(mother,guard);group.add(root);root.visible=false;
 const saucer=new T.Vector3();
 function draw(fx,c,s,u){
  const t=c.age,arrival=smooth(u,.36,.68),beam=smooth(u,.62,.72),lift=smooth(u,.705,.961);
  const {ring,line,flare,reduced}=fx;
  root.visible=true;
  for(let i=3;i>=1;i--)for(let j of [-1,1])fighter(fx,c,s,t,j*i,u);
  mother.visible=u>.32;
  const x=s.x*.69,y=7.55+s.y*.44+(1-arrival)*17,z=-10.5-(1-arrival)*43;
  mother.position.set(x,y,z);mother.rotation.set(-.235,reduced?0:t*.18,0);
  const bayY=y-2.00,bayZ=z+.48;
  saucer.set(s.x+(x-s.x)*lift,s.y+(bayY-s.y)*lift,(bayZ+.08)*lift);
  const w=1-.88*lift;
  guard.visible=true;guard.position.copy(saucer);guard.scale.set(1.87*w,1.29*w,1.76*w);
  guard.material.uniforms.age.value=reduced?0:t;guard.material.uniforms.power.value=smooth(u,0,.059)*(1-smooth(u,.91,.96));
  ring(saucer.x,saucer.y,saucer.z,1.87*w,1.29*w,.062*w,lime,.48,0,48);
  if(!mother.visible)return;
  for(let i=0;i<3;i++){
   const r=[1.11,2.84,7.93][i];
   ring(x,bayY+[0,.04,1.28][i],z+[.425,.410,.102][i],r,r*.233,.128, i===2?0xf43428:lime,.65,reduced?0:t*.18,i?48:8,r*.97);
  }
  for(let i=0;i<12;i++){
   const a=i*TAU/12-(reduced?0:t*.18)+.085;
   flare(x+Math.cos(a)*6.53,y-1.77+Math.sin(a)*1.5,z+Math.sin(a)*6.39+.41,.65,i%3?lime:0xff1824,.69);
  }
  flare(x,bayY,bayZ,2.8+1.68*beam,lime,.54+.43*beam);
  flare(x,bayY,bayZ,6.84,ice,.54*arrival,.045);
  if(!beam)return;
  // Tapered volume, climbing bands and flecks drawn from the player to
  // the open bay. Keep it translucent so the craft stays legible inside.
  for(let i=0;i<16;i++){
   const a=i*TAU/16;
   line(s.x+1.8*Math.cos(a),s.y-.32,1.63*Math.sin(a),x+.86*Math.cos(a),bayY,bayZ+.72*Math.sin(a),i%2?.63:.145,lime,beam*(i%2?.132:.39));
  }
  if(reduced)return;
  for(let i=0;i<6;i++){
   const v=(i/6+t*.55)%1,r=1.84-v;
   ring(s.x+(x-s.x)*v,s.y+(bayY-s.y)*v,bayZ*v,r,.07,.083,lime,Math.sin(v*Math.PI)*.76*beam,t,29,r);
  }
  for(let i=0;i<29;i++){
   const v=(i/29+t*.64)%1,q=i*2.3999;
   flare(s.x+Math.cos(q)*1.7+(x-s.x)*v,s.y+(bayY-s.y)*v,bayZ*v+Math.sin(q)*1.3,.14,ice,Math.sin(v*Math.PI)*beam,1.7);
  }
 }
 function pose(cam,ship,c,s,u,reduced){
  const focus=smooth(u,.43,.69),lift=smooth(u,.705,.961);
  ship.position.copy(saucer);ship.position.y+=.65;ship.position.z+=2.7;
  if(!reduced){ship.rotateZ(Math.sin(lift*Math.PI)*.28);ship.rotateY(lift*2.65)}
  ship.scale.multiplyScalar(1-.88*lift);
  if(reduced)return;
  cam.position.x+=(mother.position.x-cam.position.x)*focus*.71;
  cam.position.z-=lift*5.3;cam.position.y+=lift*.75;
  look.set(s.x*.46,.65+s.y*.35,-10).lerp(new T.Vector3(mother.position.x,.65+1.65+s.y*.6+lift*4,-5.5),focus);
  cam.lookAt(look);
 }
 return {reset(){root.visible=false},draw,pose};
}

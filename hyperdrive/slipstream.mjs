// Nearby dust and roll response only. The three optical traces live on
// the actual rear lenses of the shared saucer in every flying view.
import * as T from './vendor/three.module.min.js';
export function tapBank(){
 // A tap can change only angular velocity. Sample a damped oscillator at
 // render time so consecutive inputs don't stack up rotations at low FPS.
 let at=-Infinity,slope=0,start=0,direction=1;
 function angle(t){
  const dt=t-at;
  if(dt<0||dt>.52)return 0;
  return (start*Math.cos(20*dt)+slope*Math.sin(20*dt))*Math.exp(-10*dt);
 }
 function pulse(t){
  start=angle(t);at=t;direction=-direction;
  slope=.251*direction;
 }
 function sample(t,reduced=false){
  return reduced?0:Math.min(.146,Math.max(-.146,angle(t)));
 }
 function reset(){start=slope=0;at=-Infinity;}
 return {pulse,sample,reset};
}
export function slipstream(scene,bank=tapBank()){
 const clock={value:0};
 const field=new T.Group();scene.add(field);
 const points=[];
 const hash=i=>{const x=Math.sin(i*742.76)*4733;return x-Math.floor(x)};
 for(let i=1;i<=210;i++)points.push((hash(i)-.5)*72,(hash(i+385)-.5)*57,hash(i+731));
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
 const dust=new T.Points(geometry,new T.ShaderMaterial({
  uniforms:{clock},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
  vertexShader:`uniform float clock;varying float opacity;
   void main(){
    float d=5.+80.*fract(position.z-clock*.186);
    vec4 p=projectionMatrix*modelViewMatrix*vec4(position.xy,-d,1.);
    gl_Position=p;gl_PointSize=clamp(58./d,1.,4.6);
    opacity=.65*smoothstep(5.,15.,d)*(1.-smoothstep(49.,85.,d));
    opacity*=.25+.75*smoothstep(.06,.48,abs(p.x)/d);
   }`,
  fragmentShader:`varying float opacity;
   void main(){
    float a=1.-smoothstep(.04,.53,length(gl_PointCoord-.5));
    gl_FragColor=vec4(.75,.84,1.,opacity*a);
   }`
 }));
 dust.frustumCulled=false;field.add(dust);
 // Broken stone, knocked flat on some sides: no two faces catch the same light.
 const lump=new T.IcosahedronGeometry(1,4),lp=lump.attributes.position,q=new T.Vector3(),cuts=[];
 for(let i=0;i<9;i++)cuts.push([new T.Vector3(hash(i*3+900)-.5,hash(i*3+901)-.5,hash(i*3+902)-.5).normalize(),.60+.30*hash(i+940)]);
 for(let i=0;i<lp.count;i++){q.fromBufferAttribute(lp,i).normalize();let r=1.04;for(const [n,d]of cuts){const k=q.dot(n);if(k>.05)r=Math.min(r,d/k)}r*=1+.05*Math.sin(q.x*9+q.y*5)*Math.sin(q.z*11-q.x*4)+.025*Math.sin(q.y*27+q.z*19);lp.setXYZ(i,q.x*r,q.y*r,q.z*r)}
 lump.computeVertexNormals();
 const shards=new T.InstancedMesh(lump,
  new T.MeshStandardMaterial({color:0x77767e,roughness:.92}),32);
 shards.frustumCulled=false;field.add(shards);
 const tmp=new T.Object3D();
 function hide(){
  field.visible=false;
  bank.reset();
 }
 // Arena rhythm uses only the hull rotation. The camera, dust and
 // geometry for the approach never move into a boss fight.
 function tilt(ship,t,reduced,fade=1){
  field.visible=false;
  const k=bank.sample(t,reduced)*fade;
  ship.rotation.z+=k;ship.rotation.y-=k*.42;ship.rotation.x-=Math.abs(k)*.31;
  return k;
 }
 function update(cam,ship,t,reduced,fade){
  const k=tilt(ship,t,reduced,fade);
  clock.value=reduced?0:t;
  field.visible=!reduced&&fade>0;
  if(field.visible){
   field.position.copy(cam.position);field.quaternion.copy(cam.quaternion);
   // Pass down both sides of a clear central lane. Perspective alone
   // increases angular speed as the nearest fragments pass out of frame.
   for(let i=0;i<shards.count;i++){
    const d=6+87*(1-((t*.164+hash(i+20))%1));
    const s=fade*(.11+hash(i+82)**2*.63)*Math.min(1,(93-d)/19,(d-6)/9);
    tmp.position.set((i%2?1:-1)*(6+hash(i+47)*16)*cam.aspect,(hash(i+12)-.5)*33,-d);
    tmp.rotation.set(t*.21+i*4,i+t*.14,i*.31);
    tmp.scale.set(s,s*.68,s*1.12);tmp.updateMatrix();
    shards.setMatrixAt(i,tmp.matrix);
   }
   shards.instanceMatrix.needsUpdate=true;
  }
  return k;
 }
 hide();
 return {update,tilt,pulse:bank.pulse,hide};
}

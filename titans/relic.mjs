// THE RELIC'S HAND. One script runs through everything it made: the hat of the ronin, the ring behind
// the phantom, the steel they carry, and the stones it left standing. Letters are a few strokes on a
// small grid and, now and then, one open ring. No two lines of it are the same.
import {T,V,TAU,PI,once,hex,texture} from './kit.mjs';
const rand=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
function letter(c,x,y,h,seed){
 const r=rand(seed*7919+13),P=(i,j)=>[x+h*(.22+.28*i),y+h*(.14+.36*j)],pick=()=>[Math.floor(r()*3),Math.floor(r()*3)];let a=pick();c.lineWidth=h*.085;c.beginPath();
 for(let k=0;k<4;k++){const b=pick();if(b[0]!==a[0]||b[1]!==a[1]){c.moveTo(...P(...a));c.lineTo(...P(...b))}a=r()<.75?b:pick()}
 c.stroke();if(r()<.7){const [u,v]=P(1,Math.floor(r()*3));c.beginPath();c.arc(u,v,h*.12,0,TAU);c.stroke()}
}
// A line of n letters. Red: the strokes. Green: the light they throw on what they are cut in.
export const script=(n=32,seed=1)=>once('script'+n+'.'+seed,()=>{
 const h=64,w=Math.round(h*.8),cv=document.createElement('canvas');cv.width=2048;cv.height=128;const c=cv.getContext('2d',{willReadFrequently:true});c.fillStyle='#000';c.fillRect(0,0,2048,128);c.lineCap=c.lineJoin='round';c.strokeStyle='#fff';
 const k=2048/(n*w);c.save();c.scale(k,2);for(let i=0;i<n;i++)letter(c,i*w-(h-w)/2,0,h,seed*997+i);c.restore();
 const soft=document.createElement('canvas');soft.width=2048;soft.height=128;const s=soft.getContext('2d',{willReadFrequently:true});s.filter='blur(9px)';s.drawImage(cv,0,0);s.filter='none';
 const A=c.getImageData(0,0,2048,128),B=s.getImageData(0,0,2048,128);for(let i=0;i<A.data.length;i+=4){A.data[i+1]=Math.min(255,B.data[i]*1.9);A.data[i+2]=0}c.putImageData(A,0,0);
 const t=texture(cv,{aniso:8});t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;return t;
});
// The script as light, on a strip whose uv runs along the line (u) and across it (v).
export function ink(color,{n=32,seed=1,power=1,repeat=1,run=0,fade=false}={}){
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{map:{value:script(n,seed)},tint:{value:hex(color).convertLinearToSRGB()},k:{value:power},t:{value:0},rep:{value:repeat},run:{value:run},hot:{value:0}},
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 st;uniform sampler2D map;uniform vec3 tint;uniform float k,t,rep,run,hot;void main(){vec2 q=vec2(st.x*rep,st.y);vec2 a=texture2D(map,q).rg;float w=.62+.38*pow(.5+.5*sin(st.x*18.85-t*run),4.)+hot;
   vec3 c=tint*(a.r*1.6+a.g*.62)*w+vec3(1.)*pow(a.r,2.)*.42*w;gl_FragColor=vec4(c*k,1.);}`});
 m.userData.u=m.uniforms;return m;
}
// A band round an axis: radius r0 to r1 in the plane z=0, looking along +z; u runs round, v outward.
export function band(r0,r1,n=128,z=0,lift=0){
 const p=[],u=[],ix=[];for(let i=0;i<=n;i++){const a=i/n*TAU;for(const [r,v]of[[r0,0],[r1,1]]){p.push(Math.sin(a)*r,Math.cos(a)*r,z+(v?0:lift));u.push(i/n,v)}if(i<n){const k=i*2;ix.push(k,k+2,k+3,k,k+3,k+1)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
// Plain light: rims, lamps, slits.
export const lamp=(color,k=1)=>{const m=new T.MeshBasicMaterial({color:hex(color).multiplyScalar(k),toneMapped:false,fog:false});m.userData.base=m.color.clone();m.userData.power=v=>m.color.copy(m.userData.base).multiplyScalar(v);return m};
// ------------------------------------------------------------------ a thing seen through
// What is not there yet, or not there any more: an edge of light and a little of the inside.
export const spectre=(color=0x58f0ff)=>{const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{tint:{value:hex(color).convertLinearToSRGB()},k:{value:0},t:{value:0},hot:{value:0}},
 vertexShader:'varying vec3 n,e;varying float y;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;y=position.y;gl_Position=projectionMatrix*m;}',
 fragmentShader:`varying vec3 n,e;varying float y;uniform vec3 tint;uniform float k,t,hot;void main(){float d=abs(dot(normalize(n),normalize(e))),f=pow(1.-d,1.6);float w=.80+.20*sin(y*34.-t*5.);
  vec3 c=mix(tint,vec3(1.,.16,.80),hot*.72)*(.24+1.25*f+hot*.42)*w+vec3(1.)*pow(f,3.4)*(.80-.25*hot);gl_FragColor=vec4(c*k,(.46+.34*f+.12*hot)*k);}`});m.userData.u=m.uniforms;return m};

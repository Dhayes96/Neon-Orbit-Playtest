// The lens every 3D view is seen through: a multisampled scene, bloom in two
// widths, shafts from a low sun, speed at the edges of the frame, a grade for
// each world and one shock ripple. The scene is tone-mapped into an 8-bit
// display-referred target, so a shader keeps the colours of the plain path.
import * as T from '../hyperdrive/vendor/three.module.min.js';
const vs='varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function createLens(renderer,{samples=4}={}){
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),stage=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
 quad.frustumCulled=false;stage.add(quad);
 const make=(o={})=>new T.WebGLRenderTarget(4,4,{depthBuffer:false,generateMipmaps:false,...o});
 const shot=make({depthBuffer:true,samples});
 // Documented three.js seam: this flag asks materials to tone-map and encode
 // for the target instead of leaving linear radiance in it.
 shot.isXRRenderTarget=true;shot.texture.internalFormat='RGBA8';shot.texture.colorSpace=T.SRGBColorSpace;
 const a=make(),b=make(),c=make(),d=make(),r=make();
 const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false});
 const bright=pass(`uniform sampler2D map;uniform vec2 px;uniform float knee;varying vec2 p;
  void main(){vec3 s=texture2D(map,p+px*vec2(-1.,-1.)).rgb+texture2D(map,p+px*vec2(1.,-1.)).rgb+texture2D(map,p+px*vec2(-1.,1.)).rgb+texture2D(map,p+px).rgb;s*=.25;
  float m=max(s.r,max(s.g,s.b)),l=dot(s,vec3(.3,.59,.11));float k=smoothstep(knee,1.,m*.72+l*.36);gl_FragColor=vec4(s*k,1.);}`,
  {map:{value:null},px:{value:new T.Vector2()},knee:{value:.6}});
 const blur=pass(`uniform sampler2D map;uniform vec2 px;varying vec2 p;
  void main(){vec3 s=texture2D(map,p).rgb*.227;
  s+=(texture2D(map,p+px*1.385).rgb+texture2D(map,p-px*1.385).rgb)*.316;
  s+=(texture2D(map,p+px*3.231).rgb+texture2D(map,p-px*3.231).rgb)*.0703;gl_FragColor=vec4(s,1.);}`,{map:{value:null},px:{value:new T.Vector2()}});
 // light that has to pass something on its way here
 const shafts=pass(`uniform sampler2D map;uniform vec2 sun;varying vec2 p;
  void main(){vec2 s=(sun-p)*.052;float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 q=p+s*n;vec3 c=vec3(0.);float k=1.;for(int i=0;i<16;i++){c+=texture2D(map,q).rgb*k;k*=.91;q+=s;}gl_FragColor=vec4(c*.105,1.);}`,{map:{value:null},sun:{value:new T.Vector2()}});
 const comp=pass(`uniform sampler2D map,near,far,rays;uniform float gain,vignette,shock,ratio,shine,rush,punch;uniform vec2 focus,ahead;uniform vec3 hue,lift;varying vec2 p;
  void main(){vec2 q=p;float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  if(shock>0.&&shock<1.){vec2 d=(p-focus)*vec2(ratio,1.);float r=length(d),w=(r-shock*1.15)*7.;q-=normalize(d+1e-5)/vec2(ratio,1.)*exp(-w*w)*.02*(1.-shock);}
  vec3 s=texture2D(map,q).rgb;
  #ifdef RUSH
  vec2 e=(p-ahead)*vec2(min(ratio,1.6),1.);float far_=smoothstep(.38,.95,length(e))*rush;
  if(far_>.01){vec2 v=(p-ahead)*far_*-.0095;vec2 t=q+v*(n-.5);for(int i=0;i<6;i++){t+=v;s+=texture2D(map,clamp(t,vec2(.001),vec2(.999))).rgb;}s/=7.;}
  #endif
  vec3 g=(texture2D(near,q).rgb*.62+texture2D(far,q).rgb*.78)*gain;
  #ifdef SHINE
  g+=texture2D(rays,q).rgb*shine;
  #endif
  s=1.-(1.-s)*(1.-clamp(g,0.,1.));
  s=mix(s,s*s*(3.-2.*s),punch);s=s*hue+lift*(1.-s);
  vec2 v=(p-.5)*vec2(1.,.92);s*=1.-vignette*smoothstep(.16,.62,dot(v,v)*2.);
  gl_FragColor=vec4(s+(n-.5)/255.,1.);}`,
  {map:{value:null},near:{value:null},far:{value:null},rays:{value:null},gain:{value:1},vignette:{value:.26},shock:{value:0},ratio:{value:1},shine:{value:0},rush:{value:0},punch:{value:0},focus:{value:new T.Vector2(.5,.66)},ahead:{value:new T.Vector2(.5,.56)},hue:{value:new T.Vector3(1,1,1)},lift:{value:new T.Vector3()}});
 comp.defines={};
 const size=new T.Vector2(),P=new T.Vector3();let w=0,h=0;
 function draw(m,to){quad.material=m;renderer.setRenderTarget(to);renderer.render(stage,eye)}
 const define=(k,on)=>{if(!!comp.defines[k]!==on){if(on)comp.defines[k]=1;else delete comp.defines[k];comp.needsUpdate=true}};
 // o: bloom, vignette, knee, shock, focus, sun (a direction), shine, rush, punch, hue, lift
 function render(scene,cam,o={},to=null){
  renderer.getDrawingBufferSize(size);
  if(size.x!==w||size.y!==h){
   w=size.x;h=size.y;shot.setSize(w,h);
   const q=[Math.max(2,w>>2),Math.max(2,h>>2)],e=[Math.max(2,w>>4),Math.max(2,h>>4)];
   a.setSize(...q);b.setSize(...q);c.setSize(...e);d.setSize(...e);r.setSize(...q);
  }
  const auto=renderer.info.autoReset;
  renderer.setRenderTarget(shot);renderer.clear();renderer.render(scene,cam);
  bright.uniforms.map.value=shot.texture;bright.uniforms.px.value.set(1/w,1/h);bright.uniforms.knee.value=o.knee??.6;draw(bright,a);
  const B=(src,x,y,dst)=>{blur.uniforms.map.value=src.texture;blur.uniforms.px.value.set(x,y);draw(blur,dst)};
  let shine=0;
  if(o.sun&&o.shine>0){
   P.copy(o.sun).multiplyScalar(5000).add(cam.position).project(cam);
   if(P.z<1){const m=Math.max(Math.abs(P.x),Math.abs(P.y));shine=o.shine*Math.min(1,Math.max(0,(1.7-m)/.7));if(shine>.01){shafts.uniforms.map.value=a.texture;shafts.uniforms.sun.value.set(P.x*.5+.5,P.y*.5+.5);draw(shafts,b);B(b,0,1.2/b.height,r)}}
  }
  B(a,1/a.width,0,b);B(b,0,1/a.height,a);
  B(a,2.4/a.width,0,c);B(c,0,1.4/c.height,d);B(d,1.6/c.width,0,c);B(c,0,1.6/c.height,d);
  const u=comp.uniforms;u.map.value=shot.texture;u.near.value=a.texture;u.far.value=d.texture;u.rays.value=r.texture;
  define('SHINE',!!(o.sun&&o.shine>0));define('RUSH',!!o.rush);
  u.gain.value=o.bloom??1;u.vignette.value=o.vignette??.26;u.shock.value=o.shock||0;u.ratio.value=w/h;u.shine.value=shine;u.rush.value=o.rush||0;u.punch.value=o.punch||0;
  u.hue.value.set(...(o.hue||[1,1,1]));u.lift.value.set(...(o.lift||[0,0,0]));
  if(o.focus)u.focus.value.set(o.focus[0],1-o.focus[1]);
  if(o.ahead)u.ahead.value.set(o.ahead[0],1-o.ahead[1]);
  draw(comp,to);renderer.info.autoReset=auto;
 }
 function dispose(){[shot,a,b,c,d,r,bright,blur,shafts,comp,quad.geometry].forEach(x=>x.dispose())}
 // every pass and every mix of the last one, asked for before the first picture is taken through it
 async function warm(turn){
  const ask=(m,to)=>{const was=renderer.getRenderTarget();quad.material=m;renderer.setRenderTarget(to);try{renderer.compile(stage,eye)}finally{renderer.setRenderTarget(was)}};
  ask(bright,a);ask(blur,b);ask(shafts,b);
  for(const [s,r]of[[1,1],[0,1],[0,0],[1,0]]){await turn();define('SHINE',!!s);define('RUSH',!!r);ask(comp,null)}
 }
 const samplesAre=n=>{if(shot.samples!==n){shot.samples=n;shot.dispose()}};
 return {warm,samples:samplesAre,render,dispose};
}

// The boss lens: multisampled scene, a two-stage bloom and one shock ripple.
// The scene is tone-mapped into an 8-bit display-referred target, so every
// existing route shader keeps the exact colours it has on the plain path.
import * as T from '../hyperdrive/vendor/three.module.min.js';
const vs='varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function createLens(renderer,{samples=4}={}){
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),stage=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
 quad.frustumCulled=false;stage.add(quad);
 const make=(o={})=>{const t=new T.WebGLRenderTarget(4,4,{depthBuffer:false,generateMipmaps:false,...o});return t};
 const shot=make({depthBuffer:true,samples});
 // Documented three.js seam: this flag asks materials to tone-map and encode
 // for the target instead of leaving linear radiance in it.
 shot.isXRRenderTarget=true;shot.texture.internalFormat='RGBA8';shot.texture.colorSpace=T.SRGBColorSpace;
 const a=make(),b=make(),c=make(),d=make();
 const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false});
 const bright=pass(`uniform sampler2D map;uniform vec2 px;uniform float knee;varying vec2 p;
  void main(){vec3 s=texture2D(map,p+px*vec2(-1.,-1.)).rgb+texture2D(map,p+px*vec2(1.,-1.)).rgb+texture2D(map,p+px*vec2(-1.,1.)).rgb+texture2D(map,p+px).rgb;s*=.25;
  float m=max(s.r,max(s.g,s.b)),l=dot(s,vec3(.3,.59,.11));float k=smoothstep(knee,1.,m*.72+l*.36);gl_FragColor=vec4(s*k,1.);}`,
  {map:{value:null},px:{value:new T.Vector2()},knee:{value:.6}});
 const blur=pass(`uniform sampler2D map;uniform vec2 px;varying vec2 p;
  void main(){vec3 s=texture2D(map,p).rgb*.227;
  s+=(texture2D(map,p+px*1.385).rgb+texture2D(map,p-px*1.385).rgb)*.316;
  s+=(texture2D(map,p+px*3.231).rgb+texture2D(map,p-px*3.231).rgb)*.0703;gl_FragColor=vec4(s,1.);}`,{map:{value:null},px:{value:new T.Vector2()}});
 const comp=pass(`uniform sampler2D map,near,far;uniform float gain,vignette,shock,ratio;uniform vec2 focus;varying vec2 p;
  void main(){vec2 q=p;
  if(shock>0.&&shock<1.){vec2 d=(p-focus)*vec2(ratio,1.);float r=length(d),w=(r-shock*1.15)*7.;q-=normalize(d+1e-5)/vec2(ratio,1.)*exp(-w*w)*.02*(1.-shock);}
  vec3 s=texture2D(map,q).rgb,g=(texture2D(near,q).rgb*.62+texture2D(far,q).rgb*.78)*gain;
  s=1.-(1.-s)*(1.-clamp(g,0.,1.));
  vec2 v=(p-.5)*vec2(1.,.92);s*=1.-vignette*smoothstep(.16,.62,dot(v,v)*2.);
  float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  gl_FragColor=vec4(s+(n-.5)/255.,1.);}`,
  {map:{value:null},near:{value:null},far:{value:null},gain:{value:1},vignette:{value:.26},shock:{value:0},ratio:{value:1},focus:{value:new T.Vector2(.5,.66)}});
 const size=new T.Vector2();let w=0,h=0;
 function draw(m,to){quad.material=m;renderer.setRenderTarget(to);renderer.render(stage,eye)}
 function render(scene,cam,o={}){
  renderer.getDrawingBufferSize(size);
  if(size.x!==w||size.y!==h){
   w=size.x;h=size.y;shot.setSize(w,h);
   const q=[Math.max(2,w>>2),Math.max(2,h>>2)],e=[Math.max(2,w>>4),Math.max(2,h>>4)];
   a.setSize(...q);b.setSize(...q);c.setSize(...e);d.setSize(...e);
  }
  const auto=renderer.info.autoReset;
  renderer.setRenderTarget(shot);renderer.clear();renderer.render(scene,cam);
  bright.uniforms.map.value=shot.texture;bright.uniforms.px.value.set(1/w,1/h);bright.uniforms.knee.value=o.knee??.6;draw(bright,a);
  const B=(src,x,y,dst)=>{blur.uniforms.map.value=src.texture;blur.uniforms.px.value.set(x,y);draw(blur,dst)};
  B(a,1/a.width,0,b);B(b,0,1/a.height,a);
  B(a,2.4/a.width,0,c);B(c,0,1.4/c.height,d);B(d,1.6/c.width,0,c);B(c,0,1.6/c.height,d);
  const u=comp.uniforms;u.map.value=shot.texture;u.near.value=a.texture;u.far.value=d.texture;
  u.gain.value=o.bloom??1;u.vignette.value=o.vignette??.26;u.shock.value=o.shock||0;u.ratio.value=w/h;
  if(o.focus)u.focus.value.set(o.focus[0],1-o.focus[1]);
  draw(comp,null);renderer.info.autoReset=auto;
 }
 function dispose(){[shot,a,b,c,d,bright,blur,comp,quad.geometry].forEach(x=>x.dispose())}
 return {render,dispose};
}

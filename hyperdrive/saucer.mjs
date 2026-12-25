import * as T from './vendor/three.module.min.js';

// A single mipmapped wrap for the plate machining. Rivets and azimuth
// joints soften with distance instead of flickering as the craft banks.
function machining() {
  const c=document.createElement('canvas'), w=c.width=1536, h=c.height=256;
  const g=c.getContext('2d');
  let seed=753;
  const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  g.fillStyle='#aaa';g.fillRect(0,0,w,h);
  for(let j=0;j<4;j++)for(let i=0;i<32;i++){
    const x=i*48,y=j*64;
    const v=144+Math.round(rand()*35);
    g.fillStyle='rgb('+[v,v,v]+')';g.fillRect(x,y,48,64);
    g.fillStyle='#474747';g.fillRect(x+22,y,3,65);
    g.fillStyle='#d4d4d4';g.fillRect(x+25,y,1.5,65);
    for(const side of [-1,1]){
      for(const edge of [6,57]){
        const a=x+24+side*6,b=y+edge;
        g.fillStyle='#dedede';g.fillRect(a-1,b,3,3);
        g.fillStyle='#373737';g.fillRect(a-1,b-1,3,3);
      }
    }
    if(rand()<.26){
      g.fillStyle='#585858';g.fillRect(x+27,y+42,9,3);
      g.fillStyle='#c2c2c2';g.fillRect(x+27,y+45,9,1);
    }
  }
  const img=g.getImageData(0,0,w,h);
  for(let y=0;y<h;y++){
    const cut=(rand()-.5)*9;
    for(let x=0;x<w;x++){
      const k=(x+y*w)*4;
      img.data[k]+=cut+(rand()-.5)*35;
    }
  }
  g.putImageData(img,0,0);
  const map=new T.CanvasTexture(c);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}

// The same profile is used for the chase shot, playable flight and arrival.
// Each horizontal lip is actual geometry, with its own rounded transition.
function hull() {
  const profile=[
    // Convex cover inside a shallow, turned recess. The glass sits above
    // the retaining lip even at its lowest point.
    [0,-.428],[.078,-.425],[.163,-.411],[.245,-.388],[.296,-.368],
    [.31,-.368],[.32,-.436],[.34,-.448],[.386,-.448],[.41,-.434],[.79,-.426],[1.19,-.404],[1.349,-.357],[1.398,-.274],
    [1.453,-.147],[1.515,-.088],[1.58,-.03],[1.59,0],[1.587,.031],
    [1.567,.049],[1.316,.179],[1.304,.18],[1.295,.187],[1.284,.196],
    [1.023,.297],[1.014,.296],[1.005,.3],[.996,.306],
    [.821,.347],[.807,.346],[.793,.35],[.786,.37],[.758,.38],[.739,.379],
    [.733,.385],[.706,.43],[.661,.484],[.59,.55],[.503,.613],
    [.4,.67],[.292,.705],[.184,.726],[.08,.736],[0,.738]
  ];
  const geometry=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),80);
  // Store a strip coordinate matching the plate rows, including the bevels.
  const rows=[0,.005,.012,.018,.024,.029,.034,.04,.045,.05,.2,.4,.65,.92,1.27,1.62,1.8,2,2,2,2.99,3,3,3.02,3.99,4,4,4.02,4.98,5,5];
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setY(i,(rows[i%profile.length]??5)/4);
  return new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:{finish:{value:machining()}},
    vertexShader:`
      varying vec3 p,n,v;
      varying vec2 plates;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        p=position;n=normalMatrix*normal;v=-mv.xyz;
        plates=uv;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform sampler2D finish;
      varying vec3 p,n,v;
      varying vec2 plates;
      // Soft reflections of the skylight, the side gantries and the strip
      // above the pilot. No reflection probe or full-screen bloom pass.
      float lobe(vec3 r,vec3 d,float power) {
        return pow(max(dot(r,normalize(d)),0.),power);
      }
      void main(){
        vec3 N=normalize(n),V=normalize(v),R=reflect(-V,N);
        float edge=1.-clamp(dot(N,V),0.,1.);
        float r=length(p.xz);
        float grain=texture2D(finish,plates).r;
        vec3 c;
        if(p.y>.384){
          float sky=smoothstep(-.26,.68,R.y);
          c=mix(vec3(.003,.00055,.009),vec3(.018,.002,.073),sky);
          c+=vec3(.091,.015,.245)*smoothstep(.66,1.,R.y);
          c+=vec3(.31,.04,.83)*pow(edge,5.25);
          c+=vec3(.085,.005,.17)*pow(1.-smoothstep(0.,.06,abs(R.y-.3)),2.);
          c+=vec3(2.6,.6,5.)*lobe(R,vec3(-.54,.72,-.42),106.);
          c+=vec3(2.4,1.95,3.4)*lobe(R,vec3(-.54,.72,-.42),318.);
          c+=vec3(3.7,1.6,3.8)*lobe(R,vec3(.36,.65,.41),395.);
          float window=(1.-smoothstep(.042,.09,abs(abs(R.x)-.698)))*
            (1.-smoothstep(.22,.35,abs(R.y-.222)));
          float skyline=.067+.064*floor(4.*fract(sin(floor(12.*R.x))*91.75));
          c*=.39+.61*smoothstep(skyline-.035,skyline+.062,R.y);
          c+=vec3(.94,.145,1.62)*window;
          c+=vec3(.38,.186,.894)*lobe(R,vec3(-.12,.97,-.63),46.);
        }else{
          float top=smoothstep(-.02,.08,p.y);
          float sky=smoothstep(-.66,.68,R.y);
          float wash=lobe(R,vec3(-.85,.26,-.6),12.)+lobe(R,vec3(.72,.45,-.52),8.);
          vec3 steel=mix(vec3(.035,.028,.036),vec3(.081,.106,.155),sky);
          steel+=vec3(.096,.127,.18)*wash;
          steel+=vec3(.76,.84,1.08)*lobe(R,vec3(.345,.55,-.74),61.);
          steel+=vec3(.57,.59,.71)*lobe(R,vec3(-.37,.47,-.81),53.);
          steel+=vec3(.01,.127,.21)*lobe(R,vec3(-.62,.07,-.71),34.);
          steel+=vec3(.055,.036,.018)*edge;
          c=steel*mix(.39,1.,top)*grain*grain*2.2;
          c*=.72+.28*smoothstep(.78,1.02,r);
          if(r>1.585)c=mix(c,vec3(.17,.076,.021)*(.37+1.75*wash),.83);
          if(r<.815&&p.y>.31){
            c*=.42;
            c+=vec3(.41,.025,.55)*exp(-abs(r-.743)*95.);
          }
          if(p.y<-.055&&p.z>.69){
            // The three lenses follow the curvature of the lower apron.
            float side=step(.31,abs(p.x));
            vec2 axis=vec2(sign(p.x)*.424*side,mix(1.,.906,side));
            vec2 q=vec2(dot(p.xz,vec2(axis.y,-axis.x)),(p.y+.205)*1.25);
            float d=length(q);
            float aa=min(.024,fwidth(d)*.47);
            c+=vec3(0.,.066,.092)*exp(-d*5.);
            c=mix(c,vec3(.008,.012,.019),1.-smoothstep(.159-aa,.16+aa,d));
            c+=vec3(.04,.072,.118)*exp(-abs(d-.161)*130.);
            vec3 lamp=vec3(0.,.475,.626)+vec3(.045,1.1,1.25)*exp(-d*d*213.);
            lamp+=vec3(.05,.43,.76)*exp(-abs(d-.115)*175.);
            c=mix(c,lamp,1.-smoothstep(.122-aa,.123+aa,d));
          }
          if(p.y<-.34){
            // Concentric seat, smoked sapphire glass, internal refracted
            // diode. All light is clipped by the machined retaining ring.
            c+=vec3(.14,.17,.25)*exp(-abs(r-.365)*100.);
            c*=1.-.83*exp(-abs(r-.319)*65.);
            c+=vec3(.035,.058,.092)*exp(-abs(r-.596)*120.);
            if(r<.298){
              vec2 lens=p.xz/.298;
              float pulse=dot(lens,lens);
              c=vec3(.003,.012,.037);
              c+=vec3(.05,.33,.67)*pow(edge,3.);
              c+=vec3(.01,.42,.84)*exp(-pulse*4.8);
              c+=vec3(.23,1.14,1.95)*exp(-pulse*20.);
              c+=vec3(.006,.26,.39)*exp(-abs(r-.259)*250.);
              c+=vec3(.55,.74,1.)*lobe(R,vec3(-.43,-.67,.66),76.);
            }
          }
        }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
}

// Three lamp-centred traces, in one additive batch with their halos.
// Lamp positions rotate with the hull. The traces extend against world
// velocity, so a tap bank never points them down through the belly.
function rearLights(){
  const mesh=new T.BufferGeometry(),pos=[],uv=[],indices=[],kind=[];
  for(const side of [-1,0,1]){
    const x=.424*side,z=Math.sqrt(1-x*x);
    for(const trace of [0,1]){
      const k=kind.length;
      indices.push(k,k+1,k+2,k,k+2,k+3);
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        pos.push(x*1.439,-.205,z*1.439);
        uv.push(u,v);kind.push(trace);
      }
    }
  }
  mesh.setIndex(indices);
  mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  mesh.setAttribute('trace',new T.Float32BufferAttribute(kind,1));
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.AdditiveBlending,toneMapped:false,
    uniforms:{still:{value:0},aft:{value:new T.Vector3(0,0,1)},power:{value:1},quiet:{value:0}},
    vertexShader:`
      uniform vec3 aft;
      uniform float power,quiet,still;
      attribute float trace;
      varying float ribbon,alpha;
      varying vec2 coord;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        float size=length(modelViewMatrix[0].xyz);
        coord=uv;ribbon=trace;alpha=1.;
        if(trace>.5){
          vec3 dir=mat3(viewMatrix)*aft;
          vec2 tangent=dir.xy+dir.z*p.xy/max(.1,-p.z);
          float mag=length(tangent);
          vec2 normal=vec2(-tangent.y,tangent.x)/max(mag,.0001);
          float run=min(size*(1.65+1.08*power),max(0.,-p.z)*.235);
          float t=.5+.5*uv.y;
          p.xyz+=dir*t*run*(1.-quiet*.65);
          p.xy+=normal*size*uv.x*.095;
          alpha=(.41+.59*power)*(1.-quiet*.67)*smoothstep(.018,.094,mag)*(1.-still);
        }else{
          p.xy+=uv*vec2(.32,.255)*size;
        }
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying float ribbon,alpha;
      varying vec2 coord;
      void main(){
        if(ribbon>.5){
          float t=.5+.5*coord.y;
          float d=abs(coord.x);
          float pix=clamp(fwidth(coord.x)*.46,.012,.82);
          float w=.188-.083*t;
          float line=1.-smoothstep(max(0.,w-pix),w+pix,d);
          float halo=exp(-d*d*5.);
          float fall=1.-smoothstep(.13,1.,t);
          vec3 color=mix(vec3(.05,.86,1.),vec3(.006,.32,1.),t);
          gl_FragColor=vec4(color,alpha*fall*(line*.82+halo*.23));
        }else{
          float k=1.-smoothstep(0.,1.,length(coord));
          gl_FragColor=vec4(.005,.67,.93,.40*k*k);
        }
      }`
  });
  return new T.Mesh(mesh,mat);
}

export function createSaucer(){
  const ship=new T.Group(),light=rearLights();
  ship.add(hull(),light);
  // `still` folds the three wakes away: a craft that holds its ground leaves none.
  function animate(reduced,power,vx=0,vy=0,still=0){
    const u=light.material.uniforms;
    // All existing 3D routes cover 34 world units per flight second.
    u.aft.value.set(-vx,-vy,34).normalize();
    u.power.value=Math.min(1,Math.max(0,power));
    u.quiet.value=+!!reduced;u.still.value=still;
  }
  return {ship,animate};
}

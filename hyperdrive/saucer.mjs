// The craft: one turned hull of riveted plates, a violet glass dome, a copper
// rim and three lamps aft. Geometry and materials are shared by every stage it
// is seen on; whoever draws it next sets the state first.
import * as T from './vendor/three.module.min.js';
import {LIVERY,STOCK,near,coreNow,finishNow} from './livery.mjs';
import {tempest,solids} from './tempest.mjs';
export {coreNow,finishNow};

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
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
  return map;
}

// The same profile is used for the chase shot, playable flight and arrival.
// Each horizontal lip is actual geometry, with its own rounded transition.
const PROFILE=[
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
function hull(){
  const geometry=new T.LatheGeometry(PROFILE.map(([r,y])=>new T.Vector2(r,y)),128);
  // Store a strip coordinate matching the plate rows, including the bevels.
  const rows=[0,.005,.012,.018,.024,.029,.034,.04,.045,.05,.2,.4,.65,.92,1.27,1.62,1.8,2,2,2,2.99,3,3,3.02,3.99,4,4,4.02,4.98,5,5];
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setY(i,(rows[i%PROFILE.length]??5)/4);
  return geometry;
}
// The finishes of this hull: 0 Pulse, 1 Midnight, 2 Relic, 3 Original. The fifth ship, Tempest,
// has a hull of its own (tempest.mjs).
const HULLV=`
  varying vec3 p,n,v,o,e;
  varying vec2 plates;
  void main(){
    vec4 mv=modelViewMatrix*vec4(position,1.);
    p=position;o=normal;n=normalMatrix*normal;v=-mv.xyz;
    e=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-position;
    plates=uv;
    gl_Position=projectionMatrix*mv;
  }`;
const HULLF=`
  uniform sampler2D finish;
  uniform float beat,look,t,front,mark;
  uniform vec3 gA,gB,lA,lB;
  uniform mat3 normalMatrix;
  varying vec3 p,n,v,o,e;
  varying vec2 plates;
  // The core's colours. They arrive as a wave that starts under the glass and runs to the rim: ahead
  // of it the ship still wears the last ones. glass() turns the violet part of a colour, lit() the cyan part.
  float turned=1.;
  vec3 glass(vec3 c){return c+mix(gA,gB,turned)*max(0.,c.b-c.g)*1.053;}
  vec3 lit(vec3 c){return c+mix(lA,lB,turned)*max(0.,c.b-c.r);}
  float bar(float d,float w){return 1.-smoothstep(w,w+.012,abs(d));}
  // The core itself, small and bright under the dome: the outline of the boss it came from.
  float sign_(vec2 q){
    float a=atan(q.x,q.y),r=length(q),d=0.;vec2 b=abs(q);
    if(mark<1.5){d=bar(max(b.x,b.y)-.100,.012)+bar(q.y-.020-.28*b.x,.012)*step(.022,b.x)*step(b.x,.072);}
    else if(mark<2.5){float h=max(b.y*.866+b.x*.5,b.x);d=bar(h-.082,.012)+bar(r-.128,.011)*step(.35,fract(a*1.9099+t*.12))+bar(q.y-.004-.35*b.x,.010)*step(.016,b.x)*step(b.x,.052);}
    else if(mark<3.5){float g=mod(a+1.0472,2.0944)-1.0472;vec2 k=r*vec2(sin(g),cos(g));d=smoothstep(.030,.012,abs(k.x)+max(0.,k.y-.075)*.42)*step(.032,k.y)*step(k.y,.150)+1.-smoothstep(.022,.040,r);}
    else if(mark<4.5){d=bar(b.x*1.55+b.y-.140,.014)+bar(q.y-.030,.007)*step(b.x*1.55+b.y,.140)*.7;}
    else if(mark<5.5){d=bar(b.y-.075*(1.-pow(b.x/.150,2.)),.011)*step(b.x,.150)+(1.-smoothstep(.010,.022,b.x))*step(b.y,.052);}
    else if(mark<6.5){d=bar(r-.112,.012)+bar(q.x,.008)*step(0.,q.y)*step(q.y,.084)+bar(dot(q,vec2(.5,.866)),.008)*step(0.,dot(q,vec2(.866,-.5)))*step(r,.062);}
    else if(mark<7.5){float g=mod(a+.3927+t*.1,.7854)-.3927,k=mod(a+.3927+t*.1,1.5708);d=smoothstep(.016,.002,abs(sin(g))*r*(1.+r*7.))*step(r,.145)+1.-smoothstep(.026,.050,r);}
    else{d=bar(q.y+b.x*.9-.060,.015)*step(b.x,.110)+bar(q.y+b.x*.9+.012,.012)*step(b.x,.080);}
    return min(d,1.);
  }
  // Soft reflections of the skylight, the side gantries and the strip
  // above the pilot. No reflection probe or full-screen bloom pass.
  float lobe(vec3 r,vec3 d,float power) {
    return pow(max(dot(r,normalize(d)),0.),power);
  }
  float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
  float line(float d,float w,float px){return 1.-smoothstep(w,w+px*1.4,abs(d));}
  // What polished steel sees: night above, a low bright horizon, one long window.
  vec3 around(vec3 r){
    vec3 c=mix(vec3(.010,.010,.018),vec3(.040,.055,.105),smoothstep(-.5,.7,r.y));
    c+=vec3(.16,.21,.32)*exp(-pow((r.y-.12)*5.,2.));
    c+=vec3(.42,.50,.72)*exp(-pow((r.y-.56)*9.,2.))*(.15+.85*smoothstep(-.1,.9,-r.x*.7-r.z*.4));
    c+=vec3(.26,.15,.08)*exp(-pow((r.y+.12)*7.,2.))*smoothstep(0.,.9,r.x);
    return c;
  }
  // One letter of the script that is cut into the cabin floor.
  float letter(vec2 q,float id){
    float d=9.;for(int i=0;i<4;i++){float j=float(i);vec2 a=floor(vec2(hash(vec2(id,j)),hash(vec2(id,j+9.)))*3.)-1.,b=floor(vec2(hash(vec2(id+4.,j)),hash(vec2(id+7.,j+3.)))*3.)-1.;a*=vec2(.24,.33);b*=vec2(.24,.33);vec2 e=b-a,w=q-a;float k=clamp(dot(w,e)/max(dot(e,e),1e-4),0.,1.);d=min(d,length(w-e*k));}
    return min(d,abs(length(q-vec2(0.,(hash(vec2(id,21.))-.5)*.3))-.10));
  }
  void main(){
        vec3 N=normalize(n),V=normalize(v),R=reflect(-V,N);
        float edge=1.-clamp(dot(N,V),0.,1.);
        float r=length(p.xz);
        float grain=texture2D(finish,plates).r;
        vec3 c;
        float along=length(vec3(p.x,(p.y-.74)*.85,p.z))+max(0.,-p.y)*1.2,crest=0.;
        if(front<8.){turned=1.-smoothstep(front-.10,front+.02,along);crest=exp(-pow((along-front)*(along>front?34.:9.),2.));}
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
          c=glass(c);
          if(mark>.5){
            vec3 E=normalize(e),D=refract(-E,normalize(o),.90),C=vec3(0.,.505,0.),X=normalize(cross(vec3(0.,1.,0.),E)),Y=cross(E,X),h=p+D*(dot(C-p,E)/min(-.2,dot(D,E)))-C;
            vec2 q=vec2(dot(h,X),dot(h,Y));float s=sin(t*.55)*.22,on=sign_(mat2(cos(s),-sin(s),sin(s),cos(s))*q)*turned,g=exp(-dot(q,q)*95.)*turned;
            vec3 hue=glass(vec3(.37,.05,1.));c+=(hue*1.5+vec3(.75))*on*(.75+.45*beat)+hue*g*(.42+.34*beat);
          }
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
            c+=glass(vec3(.41,.025,.55)*exp(-abs(r-.743)*95.));
          }
          if(p.y<-.055&&p.z>.69){
            // The three lenses follow the curvature of the lower apron.
            float side=step(.31,abs(p.x));
            vec2 axis=vec2(sign(p.x)*.424*side,mix(1.,.906,side));
            vec2 q=vec2(dot(p.xz,vec2(axis.y,-axis.x)),(p.y+.205)*1.25);
            float d=length(q);
            float aa=min(.024,fwidth(d)*.47);
            c+=lit(vec3(0.,.066,.092)*exp(-d*5.));
            c=mix(c,vec3(.008,.012,.019),1.-smoothstep(.159-aa,.16+aa,d));
            c+=vec3(.04,.072,.118)*exp(-abs(d-.161)*130.);
            vec3 lamp=vec3(0.,.475,.626)+vec3(.045,1.1,1.25)*exp(-d*d*213.);
            lamp+=vec3(.05,.43,.76)*exp(-abs(d-.115)*175.);
            c=mix(c,lit(lamp),1.-smoothstep(.122-aa,.123+aa,d));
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
              c+=lit(vec3(.05,.33,.67)*pow(edge,3.)+vec3(.01,.42,.84)*exp(-pulse*4.8)+vec3(.23,1.14,1.95)*exp(-pulse*20.)+vec3(.006,.26,.39)*exp(-abs(r-.259)*250.));
              c+=vec3(.55,.74,1.)*lobe(R,vec3(-.43,-.67,.66),76.);
            }
          }
        }
        
    if(p.y<=.384&&look<2.5){
      // -------------------------------------------------- the same steel, finished
      float az=plates.x*32.,cell=floor(az+.01),f=fract(az+.01)-.4896,arc=6.2831853*r/32.,edge=abs(f)*arc,px=max(fwidth(edge),.0010);
      bool top=p.y>.049&&r>.82,rim=r>1.566&&abs(p.y)<.052,apron=p.y<-.03&&p.y>-.36&&r>1.2;
      vec3 tang=normalize(normalMatrix*vec3(p.z,0.,-p.x));
      // a bevel on every plate, so each one catches the light on its own
      float bevel=(top||apron)?smoothstep(.034,.010,edge)*step(.0075,edge):0.;
      vec3 M=normalize(N+tang*sign(f)*bevel*.38+tang*(hash(vec2(cell,7.))-.5)*.045),Q=reflect(-V,M);
      float sheen=pow(edge>0.?1.-clamp(dot(M,V),0.,1.):0.,4.);
      float tone=.82+.30*hash(vec2(cell,floor(plates.y*4.+.2)));
      bool dark=look>.5&&look<1.5;vec3 night=dark?vec3(.20,.215,.26):vec3(1.);
      if(top||apron){
        // turned steel: darker where it faces you, with the light drawn out in fans
        // from the hub, the way a brushed disc takes it
        c*=dark?vec3(.11,.112,.125):vec3(.60,.61,.64);
        vec3 k=vec3(0.);for(int i=-1;i<=1;i++)k+=around(normalize(Q+tang*float(i)*.22));k/=3.;
        vec3 H1=normalize(normalize(vec3(.62,.55,.25))+V),H2=normalize(normalize(vec3(-.70,.50,.10))+V);
        float a1=dot(tang,H1),a2=dot(tang,H2),fan=pow(max(0.,1.-a1*a1),60.)*max(0.,dot(M,H1))+.85*pow(max(0.,1.-a2*a2),60.)*max(0.,dot(M,H2));
        c+=k*(.20+.75*grain)*tone*(top?.55:.16)*night+vec3(.26,.34,.52)*sheen*.26;
        c+=vec3(.80,.86,1.)*fan*(.16+.42*grain)*tone*(top?.62:.20)*(dark?.55:1.);
        c*=.86+.22*smoothstep(1.02,1.55,r);
        c*=1.-.70*line(edge-.0035,.0035,px);
        // the two turned steps: a hairline of shadow with a lit lip outside it
        if(top){float w=max(fwidth(r),.001);c*=1.-.55*(line(r-1.296,.0030,w)+line(r-1.006,.0030,w));c+=vec3(.26,.30,.40)*night*(line(r-1.3045,.0022,w)+line(r-1.0145,.0022,w))*(.25+fan);}
      }
      if(rim){
        // copper: warm all round, bright where the horizon runs along it
        c=vec3(.95,.47,.20)*(around(Q)*1.7+.035)+vec3(1.5,.86,.46)*(lobe(Q,vec3(-.54,.62,-.42),26.)+lobe(Q,vec3(.62,.35,.55),20.))*.55+vec3(.42,.17,.06)*pow(edge>=0.?1.-clamp(dot(N,V),0.,1.):0.,3.)*.6;
      }
      if(p.y<-.055&&p.z>.69){
        // the three lamps: a cut-glass lens over the diode, light spilling on the apron
        float side=step(.31,abs(p.x));vec2 axis=vec2(sign(p.x)*.424*side,mix(1.,.906,side)),q=vec2(dot(p.xz,vec2(axis.y,-axis.x)),(p.y+.205)*1.25);float d=length(q),aa=min(.024,fwidth(d)*.6),a=atan(q.y,q.x);
        c*=.55;c+=lit(vec3(.0,.075,.105)*exp(-max(0.,d-.15)*20.));
        c=mix(c,vec3(.55,.60,.72)*(.10+.55*smoothstep(-.12,.14,q.y))*night,(1.-smoothstep(.170-aa,.171+aa,d)));
        c=mix(c,vec3(.004,.007,.012),1.-smoothstep(.146-aa,.147+aa,d));
        vec3 lamp=vec3(.0,.40,.56)*(.72+.28*cos(a*12.))+vec3(.10,1.25,1.42)*exp(-d*d*150.)+vec3(.9,1.05,1.05)*exp(-d*d*700.)+vec3(.05,.55,.86)*exp(-abs(d-.112)*150.);
        c=mix(c,lit(lamp)*(1.+.16*beat),1.-smoothstep(.126-aa,.127+aa,d));
        c+=vec3(.8,.95,1.)*.35*(1.-smoothstep(.012,.05,length(q-vec2(-.045,.055))));
      }
      // light from under the glass lies on the plates round it, and the lines burn it into the steel
      if(mark>.5){float own=turned;if(top)c+=glass(vec3(.37,.05,1.))*(.030+.10*beat)*exp(-(r-.82)*4.6)*own;
        if(look<.5)c*=1.-.72*own*max(top?line(r-1.300,.0040,max(fwidth(r),.001)):0.,r>1.40?line(p.y+.060,.0075,max(fwidth(p.y),.001)):0.);}
      if(look<.5){
        // PULSE, on the beat: one thin line of light in the groove under the copper, one at the glass
        float g=max(fwidth(p.y),.001),l=r>1.40?line(p.y+.060,.0075,g):0.,h=r>1.40?exp(-abs(p.y+.060)*34.):0.,on=.62+.95*beat;
        c+=lit((vec3(.10,.86,1.05)*l*1.25+vec3(.6)*l*beat)*on+vec3(.02,.30,.40)*h*on*.62*step(p.y,-.028));
        c+=glass(vec3(.62,.10,.95)*line(r-.748,.010,max(fwidth(r),.001))*(p.y>.36?1.:0.)*on*.9);
        // and a quiet one along the step of the upper plates
        c+=lit(vec3(.06,.62,.80)*line(r-1.300,.0040,max(fwidth(r),.001))*(top?1.:0.)*(.50+.60*beat));
      }
      if(dark&&top){
        // MIDNIGHT: copper let into the black steel
        float w=max(fwidth(r),.001),b=line(r-1.300,.0085,w)+line(r-1.010,.0085,w)+line(r-.835,.0075,w);
        vec3 cu=vec3(.95,.47,.20)*(around(Q)*1.5+.05)+vec3(1.4,.8,.42)*(lobe(Q,vec3(-.54,.62,-.42),22.)+lobe(Q,vec3(.62,.45,.40),18.))*.5;
        c=mix(c,cu,clamp(b,0.,1.));
      }
      if(look>1.5&&top){
        // RELIC: a band of script cut into the plates, violet deep in the cut
        float w=max(fwidth(r),.001),band=smoothstep(1.052,1.056,r)*(1.-smoothstep(1.254,1.258,r)),deep=smoothstep(1.040,1.050,r)*(1.-smoothstep(1.260,1.270,r));
        c*=1.-.50*deep;c+=vec3(.26,.30,.40)*(line(r-1.0405,.0022,w)+line(r-1.2695,.0022,w))*.5;
        vec2 q=vec2((fract(az*1.5+.23)-.5)*arc/1.5,r-1.155)/.150;float id=floor(az*1.5+.23)+3.,d=letter(q,id)*.150,cut=(1.-smoothstep(.0042,.0042+w*1.3,d))*band*step(abs(q.x),.42);
        float breath=.5+.5*sin(t*.7-az*.392);breath=.35+.65*breath*breath+.85*beat;
        c=mix(c,vec3(.006,.002,.012),cut);c+=glass(vec3(.42,.08,1.05)*cut*breath*1.05+vec3(.20,.03,.52)*exp(-d*34.)*band*breath*.15);
        c+=glass(vec3(.50,.08,.95)*line(r-.748,.008,w)*(p.y>.36?1.:0.)*.8);
      }
    }
    // the front of the wave itself, bright enough to hide the change
    if(crest>.002){turned=1.;c+=glass(vec3(.37,.05,1.))*(.95*crest+1.15*pow(crest,5.))+vec3(.95)*pow(crest,16.);}
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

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
    uniforms:{still:{value:0},aft:{value:new T.Vector3(0,0,1)},power:{value:1},quiet:{value:0},hue:{value:new T.Vector3()}},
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
      uniform vec3 hue;
      vec3 lit(vec3 c){return c+hue*max(0.,c.b-c.r);}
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
          gl_FragColor=vec4(lit(color),alpha*fall*(line*.82+halo*.23));
        }else{
          float k=1.-smoothstep(0.,1.,length(coord));
          gl_FragColor=vec4(lit(vec3(.005,.67,.93)),.40*k*k);
        }
      }`
  });
  return new T.Mesh(mesh,mat);
}

// Everything above, made once.
let kit=null;
const v3=()=>({value:new T.Vector3()});
function build(){
  const U={finish:{value:machining()},beat:{value:0},look:{value:0},t:{value:0},front:{value:9},mark:{value:0},gA:v3(),gB:v3(),lA:v3(),lB:v3()};
  return kit={U,hull:hull(),steel:new T.ShaderMaterial({uniforms:U,vertexShader:HULLV,fragmentShader:HULLF}),light:rearLights()};
}
const onBeat=()=>{try{const b=near('musicBeatFloat')();return Number.isFinite(b)?(1-((b%1)+1)%1)**2:0}catch{return 0}};
// For a still or a scene of its own: a finish, a core, or a change of core that is under way
// ({from,to,front}). Call animate after it, and dress() with nothing to go back to the game's own.
let forced=null;
export const dress=(look,core)=>{forced=look===undefined&&core===undefined?null:{look,core}};
const away=(id,k)=>(LIVERY[id]||STOCK)[k].map((v,i)=>v-STOCK[k][i]);
export const TEMPEST=4;
export function createSaucer(){
  const K=kit||build(),ship=new T.Group(),body=new T.Group(),glow=new T.Group();
  const hull=new T.Mesh(K.hull,K.steel),lights=new T.Mesh(K.light.geometry,K.light.material);let storm=null;
  body.add(hull);glow.add(lights);ship.add(body,glow);ship.userData={body,glow};
  // `still` folds the three wakes away: a craft that holds its ground leaves none.
  function animate(reduced,power,vx=0,vy=0,still=0){
    const u=K.light.material.uniforms,look=forced?.look??finishNow(),core=forced?.core===undefined?coreNow():forced.core,change=core&&core.to!==undefined?core:null;
    const to=change?change.to:core,from=change?change.from:core,front=change?change.front:9,wild=look===TEMPEST;
    // All existing 3D routes cover 34 world units per flight second.
    u.aft.value.set(-vx,-vy,34).normalize();
    u.power.value=Math.min(1,Math.max(0,power));
    u.quiet.value=+!!reduced;u.still.value=still;
    const U=K.U;U.beat.value=reduced?0:onBeat();U.t.value=reduced?0:performance.now()/1000%600;U.look.value=look;
    U.gA.value.set(...away(from,'glass'));U.gB.value.set(...away(to,'glass'));U.lA.value.set(...away(from,'lamp'));U.lB.value.set(...away(to,'lamp'));U.front.value=front;U.mark.value=LIVERY[to]?.mark||0;
    u.hue.value.copy(front>1.7?U.lB.value:U.lA.value);
    if(wild&&!storm){storm=tempest();body.add(storm.body);glow.add(storm.glow)}
    hull.visible=lights.visible=!wild;
    if(storm){storm.body.visible=storm.glow.visible=wild;if(wild)storm.animate(ship,{reduced,power,vx,vy,still,beat:U.beat.value,from:LIVERY[from]||null,to:LIVERY[to]||null,k:Math.min(1,Math.max(0,front/1.7))})}
  }
  return {ship,animate};
}
// A moment of the craft that has already passed: the same hull, only light.
export function ghost(){
 const K=kit||build(),u={tint:{value:new T.Color(0x40e0ff)},k:{value:0},cut:{value:0}},m=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:u,
  vertexShader:'varying vec3 n,e,p;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader:`varying vec3 n,e,p;uniform vec3 tint;uniform float k,cut;void main(){float f=1.-abs(dot(normalize(n),normalize(e)));float line=smoothstep(.35,.65,fract(gl_FragCoord.y*.25));float seam=smoothstep(.93,1.,abs(fract(atan(p.x,p.z)*2.8648)-.5)*2.);
   vec3 c=tint*(.16+1.15*pow(f,1.8)+.34*seam)*(.78+.22*line)+vec3(1.)*pow(f,6.)*.6;float a=k*(.20+.55*f);gl_FragColor=vec4(c*k,a*.55);}`});
 const g=new T.Group();{const o=new T.Mesh(K.hull,m);o.renderOrder=5;g.add(o)}g.visible=false;
 g.show=(k,c)=>{u.k.value=k;if(c!==undefined)u.tint.value.set(c).convertLinearToSRGB();g.visible=k>.01;if(!g.visible)return;
  const wild=finishNow()===TEMPEST;if(wild&&g.children.length<2)for(const q of solids()){const o=new T.Mesh(q,m);o.renderOrder=5;g.add(o)}
  g.children.forEach((o,i)=>{o.visible=wild?i>0:i===0})};return g;
}

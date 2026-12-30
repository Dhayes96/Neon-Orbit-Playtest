// Inertial sky above each flight. Planets, the rings, and the debris belt are
// independent depth-tested objects. Nothing here is aligned to screen space.
import * as T from './vendor/three.module.min.js';

import {createTerra,createSky,orb,eclipse,maw,raise,motes,mist} from './terra.mjs';
import {createDeep} from './deep.mjs';

export const courses={
 hexatron:{title:'Hexatron • Foundry',accent:'#68e9ff',haze:0x466c87,room:0x244566,depth:.0063,aim:9},
 triarch:{title:'Triarch • Shattered Moon',accent:'#ff8055',haze:0x72525a,room:0x4d424c,depth:.0044,aim:88},
 vantaPrism:{title:'Vanta Prism • Vault',accent:'#bbabff',haze:0x5583aa,room:0x495b8a,depth:.006,aim:15},
 eclipseSovereign:{title:'Eclipse • Cathedral',accent:'#ffd076',haze:0x966340,room:0x4e4156,depth:.0039,aim:24},
 metronox:{title:'Metronox • The Clockworks',accent:'#ffc061',haze:0x3f6a72,room:0x36505a,depth:.0050,aim:52},
 kagero:{title:'Kagero • The Stopped Sea',accent:'#ff5a48',haze:0x4a2f3a,room:0x33303c,depth:.0040,aim:60},
 nullstar:{title:'Nullstar • The Long Fall',accent:'#7fc4ff',haze:0x2c4470,room:0x2a3654,depth:.0036,aim:118},
 mothership:{title:'Mothership • The Trench',accent:'#8dff66',haze:0x3a5a48,room:0x33463e,depth:.0042,aim:70}
};
// Fixed points behind everything the forge has painted.
function stars(rand,clock){
  const geo=new T.BufferGeometry(),p=[],brightness=[];
  for(let i=0;i<18700;i++){
    const a=rand()*Math.PI*2, y=i<13400?rand()*2-1:Math.sin(a)*.49+(rand()-.5)*.19;
    const r=Math.sqrt(1-y*y);
    p.push(r*Math.sin(a)*19100,y*19100,r*Math.cos(a)*19100);
    brightness.push(rand()**5);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('f',new T.Float32BufferAttribute(brightness,1));
  return new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock},
    vertexShader:`
      attribute float f; varying vec3 light;uniform float clock;
      void main(){
        float peak=smoothstep(.64,1.,f);
        float gain=.29+f*.67+.12*peak*sin(clock*(.5+f)+position.z);
        light=mix(vec3(.59,.71,.99),vec3(.98,.86,.78),fract(position.x))*gain;
        gl_PointSize=1.17+f*1.13+peak*2.32;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 light; void main(){
        vec2 uv=gl_PointCoord-.5;
        gl_FragColor=vec4(light,exp(-dot(uv,uv)*16.));
      }`
  }));
}
// Ice and dust in a thousand lanes. The far half goes behind the planet, the
// near half in front of it, and the planet's shadow falls across the far one.
export function bands(planet,R,{tilt=.98,roll=.30,gain=1}={}){
 const g=new T.Group();
 for(const near of[0,1]){
  const m=new T.Mesh(new T.RingGeometry(R*1.24,R*2.28,220,1),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{R:{value:R},near:{value:near},k:{value:gain}},
   vertexShader:'varying vec2 xy;void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 xy;uniform float R,near,k;float h(float x){return fract(sin(x*91.7)*43758.5453);}float n(float x){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
   void main(){if((xy.y>0.)!=(near>.5))discard;float x=length(xy)/R,q=(x-1.24)/1.04,w=fwidth(x);
    float a=.30+.55*n(x*22.)*n(x*7.+3.)+.35*(n(x*90.)-.5)*(1.-smoothstep(.002,.008,w))+.25*(n(x*340.)-.5)*(1.-smoothstep(.0006,.002,w));
    a*=smoothstep(0.,.05,q)*(1.-smoothstep(.90,1.,q));a*=mix(.06,1.,smoothstep(.012,.022,abs(q-.62)));a*=mix(.35,1.,smoothstep(.004,.010,abs(q-.80)));a*=mix(.35,.95,smoothstep(.12,.34,q));
    vec3 c=mix(vec3(.30,.46,.66),vec3(.86,.90,.96),n(x*13.+7.));
    vec2 s=normalize(vec2(.62,.78));float side=abs(dot(xy/R,vec2(-s.y,s.x))),far_=dot(xy/R,s);float shade=smoothstep(.93,1.03,side);shade=max(shade,1.-smoothstep(0.,.1,far_));
    c*=mix(.03,1.,shade);gl_FragColor=vec4(c*k,clamp(a,0.,1.)*.92);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}));m.renderOrder=near?-39:-41;m.rotation.set(-tilt+Math.PI,0,0);g.add(m)}
 g.rotation.z=roll;g.onBeforeRender=()=>{};g.position.copy(planet.position);g.userData.follow=planet;return g;
}
// How much of a world this machine wants, set by the graphics settings. Both take
// hold when the next world is raised; the air thins at once.
export const dials={lite:false,parts:1};
const LIGHT=new Set(['home','hexatron','triarch','vantaPrism','eclipseSovereign','metronox','kagero','nullstar','mothership']);
export const nameOf=id=>dials.lite&&LIGHT.has(id)?id+'-lite':id;
// What each world asks of its air, its sun and the lens.
const LOOKS={
 home:{sky:'home',skyGain:1.4,dustGrid:.030,rockGrid:.072,panelGrid:.10,deckGrid:.060,deck:true,tiles:true,stone:'slab',stoneGrid:.05,movers:[19,20],sun:[.50,.55,.60],sunCol:[1.28,1.24,1.17],airLow:[.060,.052,.050],airHigh:[.040,.058,.090],air:[.0021,.0165,26,.10],
  far:[['jupiter',-3500,60,-7600,1900,{turn:-.10,gain:.52}],['moonlet',-1280,420,-7900,130]],
  rig:[0xa8b4cc,0x4a4036,1.1,0xfff2e0,2.2,0xffa850,.7,0x60c8ff,.5],
  optics:{bloom:.80,vignette:.28,knee:.64,punch:.24,hue:[1,1,1.0],lift:[.005,.007,.011],glass:-9.3}},
 hexatron:{sky:'hexatron',skyGain:1.4,panelGrid:.105,rockGrid:.07,waterGrid:.03,tiles:true,movers:[15,16,17],sun:[.55,.62,.42],sunCol:[2.1,2.04,1.98],airLow:[.024,.052,.078],airHigh:[.030,.052,.088],air:[.0024,.012,22,.18],heatA:[1,.15,.015],heatB:[1,.56,.13],seam:[.05,.5,.7],
  far:[['ringed',-2700,1750,-7700,2050,{turn:0,gain:.55}],['moonlet',2300,1900,-8300,170]],bands:[0,1905,{gain:.8}],
  rig:[0xa0b8dc,0x3a3040,1.1,0xf4f6ff,2.1,0xff9040,.7,0x40c8ff,.7],
  optics:{bloom:.88,vignette:.29,knee:.62,punch:.24,hue:[.99,1,1.02],lift:[.004,.007,.013],glass:-15}},
 // The halls of the late sectors and the secret realms. `dark` is how they look once their owner has changed.
 cyberDragon:{sky:'eclipse',skyGain:1.25,skyTone:[1.15,.30,.42],hall:true,stone:'slab',stoneGrid:.075,panelGrid:.13,rockGrid:.085,sun:[-.3,.5,-.8],sunCol:[.62,.20,.12],airLow:[.32,.060,.030],airHigh:[.075,.018,.028],air:[.0052,.030,14,.22],heatA:[1,.12,.01],heatB:[1,.50,.10],far:[],
  dark:{fill:.72,airLow:[.36,.045,.012],airHigh:[.030,.006,.010],tone:[.55,.10,.10]},
  rig:null,optics:{hue:[1.05,1,.98],lift:[.010,.003,.004],punch:.24}},
 archon:{sky:'prism',skyGain:.9,skyTone:[.62,.52,.60],hall:true,dressed:true,stone:'slab',stoneGrid:.030,panelGrid:.10,deck:true,deckTex:'slab',deckGrid:.050,sun:[.52,.66,-.12],sunCol:[2.25,1.70,1.10],airLow:[.20,.15,.12],airHigh:[.12,.13,.22],air:[.0034,.008,18,.10],far:[],
  dark:{fill:.30,sunCol:[.40,.24,.18],airLow:[.075,.020,.018],airHigh:[.030,.012,.016],tone:[.10,.05,.06]},
  optics:{hue:[1,1,1],lift:[.004,.005,.007],punch:.20,glass:-.5}},
 // The four beyond the crown: real places, like the first five, with a way in, a road and an end.
 metronox:{sky:'metronox',skyGain:1.35,stone:'slab',stoneGrid:.055,panelGrid:.085,waterGrid:.03,mirror:.16,movers:[17,18,19],sun:[-.72,.44,.30],sunCol:[2.9,1.90,1.02],airLow:[.011,.058,.074],airHigh:[.022,.034,.042],air:[.0038,.018,16,.22],veil:.72,under:[.004,.052,.066],sunGlow:[.12,.060,.020],seam:[.05,.5,.6],
  far:[['moonlet',2900,2700,-8000,190]],
  rig:[0xc0b8a8,0x243a40,1.0,0xffd8a0,2.2,0xffa040,.8,0x40d0f0,.8],
  optics:{bloom:.92,vignette:.30,knee:.62,punch:.25,hue:[1.02,1,.99],lift:[.004,.008,.011],glass:-15}},
 kagero:{sky:'kagero',skyGain:1.30,skyTone:[.55,1.70,1.45],dust:'snow',softDust:true,dustGrid:.075,stone:'stone',stoneGrid:.085,panelGrid:.13,rockGrid:.06,iceGrid:.040,waterGrid:.030,mirror:.30,still:true,thinIce:true,movers:[24,25],sun:[.16,.52,-.84],sunCol:[1.42,1.40,1.50],iceTone:[.24,.60,.68],airLow:[.026,.030,.038],airHigh:[.026,.031,.040],air:[.0030,.018,24,.30],veil:.72,sunGlow:[.08,.014,.010],seam:[.6,.05,.03],
  far:[['cutmoon',620,3050,-6500,1080,{turn:-.12,gain:.92}]],
  dark:{fill:.95,sunCol:[1.30,1.62,2.15],airLow:[.045,.088,.165],airHigh:[.052,.034,.115],tone:[.50,.62,1.35]},
  rig:[0xb8b0c4,0x3a1216,1.0,0xffe0d4,1.9,0xff3a28,.9,0x5a90b0,.6],
  optics:{bloom:.92,vignette:.33,knee:.60,punch:.27,hue:[1.02,1,1.0],lift:[.007,.004,.008],glass:-8}},
 nullstar:{sky:'nullstar',skyGain:.62,stone:'slab',stoneGrid:.060,panelGrid:.12,rockGrid:.055,iceGrid:.036,waterGrid:.034,mirror:.20,thinIce:true,movers:[16,17],heatA:[.05,.24,.80],heatB:[.55,.86,1.15],sun:[-.34,.60,-.46],sunCol:[1.20,1.27,1.46],skyTone:[1.04,.98,.90],airLow:[.016,.031,.060],airHigh:[.014,.025,.050],air:[.0024,.010,30,.36],veil:.70,sunGlow:[.02,.05,.12],seam:[.1,.4,.9],
  maw:[0,2300,-7660,1020],far:[],
  dark:{fill:.80,sunCol:[1.5,.62,.72],airLow:[.110,.012,.030],airHigh:[.060,.012,.032],tone:[1.1,.30,.42]},
  rig:[0x9ab8f0,0x1c2844,1.0,0xd8e8ff,1.9,0xffb060,.7,0x4a90ff,.8],
  optics:{bloom:.95,vignette:.31,knee:.61,punch:.29,hue:[1.01,1,1.0],lift:[.003,.005,.010],glass:-11,shine:.45,star:[0,2300,-7660]}},
 mothership:{sky:'mothership',skyGain:1.5,later:{sky:'hexatron',gain:.9,tone:[.55,1.0,.62]},panelGrid:.095,deck:true,deckGrid:.080,movers:[17,18],sun:[.52,.66,.36],sunCol:[1.9,2.1,1.95],airLow:[.014,.044,.029],airHigh:[.020,.050,.038],air:[.0026,.004,30,.20],veil:.50,
  far:[['earth',5200,3900,-6800,900,{gain:.5}],['moonlet',-4300,3300,-7600,240]],
  rig:[0xb8ccc0,0x26342c,1.0,0xeefff0,2.0,0xff5040,.6,0x60ff80,.7],
  optics:{bloom:.90,vignette:.29,knee:.62,punch:.25,hue:[.99,1.01,.99],lift:[.004,.009,.007],glass:-.6}},
 triarch:{sky:'triarch',skyGain:1.55,stone:'slab',stoneGrid:.052,sun:[-.56,.74,.38],sunCol:[2.1,1.97,1.93],airLow:[.120,.040,.026],airHigh:[.022,.032,.070],air:[.0036,.022,14,.30],heatA:[1,.13,.012],heatB:[1.0,.52,.10],
  far:[['scar',2700,1650,-7600,2050,{turn:.3}],['moonlet',-3300,2300,-8200,260]],
  rig:[0x8f9fd0,0x6a3420,1.2,0xffe6d6,1.9,0xff7a3a,.9,0x8090ff,.5],
  optics:{bloom:.85,vignette:.30,knee:.62,punch:.22,hue:[1.03,1,1.0],lift:[.004,.006,.014]}},
 vantaPrism:{sky:'prism',skyGain:1.5,dust:'snow',dustGrid:.055,softDust:true,iceGrid:.070,waterGrid:.040,seam:[.10,.62,.80],sun:[-.52,.70,-.12],sunCol:[.48,.57,.71],airLow:[.022,.070,.110],airHigh:[.024,.045,.095],air:[.0026,.030,24,.40],sunGlow:[.01,.018,.03],
  far:[['moon',-3300,1750,-7400,1750,{turn:-.2,gain:.8}]],
  rig:[0x9cc4ff,0x1f5a78,1.1,0xd6e8ff,1.5,0x3fc8e0,.8,0x8a6cff,.6],
  optics:{bloom:.95,vignette:.26,knee:.62,punch:.20,hue:[.98,1,1.03],lift:[.004,.010,.020],glass:-7.6}},
 eclipseSovereign:{sky:'eclipse',skyGain:1.6,stoneGrid:.075,sun:[.26,.40,-.88],sunCol:[2.3,1.33,.55],airLow:[.075,.040,.018],airHigh:[.060,.030,.012],air:[.0030,.024,16,.35],sunGlow:[.16,.075,.018],heatA:[1,.2,.02],heatB:[1,.6,.2],seam:[.5,.25,.05],
  eclipse:[-60,1560,-8000,2050],far:[],
  rig:[0xb08a5a,0x2a180c,.9,0xffb060,2.2,0xff8a30,.8,0x7a4a20,.4],
  optics:{bloom:.95,vignette:.32,knee:.60,punch:.26,hue:[1.03,1,.97],lift:[.010,.005,.004],glass:-9.2,shine:.85,star:[-60,1560,-8000]}}};
// What lives in the air of each world.
const EXTRAS={
 cyberDragon(group,terra){motes(group,terra,{count:900,box:[70,46,110],drift:[.4,3.2,0],sway:1.1,size:1.2,color:[1,.28,.03],color2:[1,.66,.20],gain:2.6,flicker:.6});motes(group,terra,{count:420,box:[90,50,130],drift:[1.4,-.6,0],sway:1.5,size:.95,color:[.22,.16,.16],gain:.8,flicker:.2});
  const banks=[];for(let i=0;i<14;i++)banks.push([(i%2?1:-1)*(14+i%5*13),-1+i%3*3,-20-i*9,74,18,.42]);mist(group,terra,banks,{color:[.42,.085,.045],gain:.6});return ()=>{}},
 archon(group,terra){motes(group,terra,{count:520,box:[60,44,90],drift:[.12,.10,0],sway:.7,size:1.0,color:[1,.90,.70],color2:[1,1,1],gain:.7,flicker:.35});
  const banks=[];for(let i=0;i<9;i++)banks.push([(i%2?1:-1)*(10+i*7),5+i%3*4,-52-i*8,90,26,.30]);mist(group,terra,banks,{color:[.62,.62,.66],gain:.42});return ()=>{}},
 // The shaft. Wheels turn a tooth at a time, on the second; the lamps between them swing.
 metronox(group,terra,look,world){
  motes(group,terra,{count:620,box:[70,46,120],drift:[.3,.8,0],sway:.9,size:1.0,color:[1,.62,.24],color2:[.40,.85,1],gain:1.4,flicker:.6});
  motes(group,terra,{count:260,box:[50,30,110],drift:[.1,2.6,0],sway:.7,size:1.0,color:[.25,.85,1],color2:[.6,.95,1],gain:1.3,flicker:.7,high:16});
  const banks=[];for(let i=0;i<26;i++)banks.push([(i%2?1:-1)*(3+i%5*4),-13+i%3*1.8,-24-i*32,46,10,.42]);for(let i=0;i<10;i++)banks.push([(i%2?1:-1)*(14+i*10),-12,-850-i*24,90,18,.42]);for(let i=0;i<14;i++)banks.push([(i%2?1:-1)*(6+i%4*9),-40+i%3*5,80+i*46,90,26,.40]);
  mist(group,terra,banks,{color:[.10,.36,.42],gain:.55});
  const lamps=[],wheels=[],arcs=[];
  world.then_(w=>{
   for(let b=0;b<12;b++){const g=w.spawn(17,0,30,-60);g.position.set(0,27.5,-34-b*66);g.userData.side=b%2?1:-1;lamps.push(g)}
   for(let i=0;i<13;i++){const s=i%2?1:-1,g=w.spawn(18,-25,12,-60);g.position.set(s*(21.4+i%3*.8),6+(i*7)%17,-58-i*60);g.rotation.order='YXZ';g.rotation.y=s>0?Math.PI:0;g.scale.setScalar(.55+(i*5%7)*.10);wheels.push(g)}
   for(const [x,y,z,r,k]of[[-250,60,-1240,1.35,.02],[250,95,-1300,1.5,-.016],[-330,190,180,1.7,.012],[330,210,-60,1.8,-.012]]){const g=w.spawn(19,-150,70,-1000);g.position.set(x,y,z);g.scale.setScalar(r);g.userData.k=k;arcs.push(g)}
  });
  // a clock's step: quick, a little too far, and back
  const tick=t=>{const i=Math.floor(t),f=Math.min(1,(t-i)*4.5),k=Math.min(1,(t-i)*2.2);return i+f*f*(3-2*f)+.10*Math.sin(k*Math.PI*3)*(1-k)},ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
  return (travel,t)=>{
   const near=z=>{const d=z+travel;return d<30&&d>-430};
   // they swing out over the quays and are never across the lane when you reach them
   lamps.forEach((g,i)=>{g.visible=near(g.position.z);const s=g.userData.side,d=-(g.position.z+travel),clear=ease(d,110,26);const w=.78*Math.sin(t*1.15+i*1.9);g.rotation.z=w*(1-clear)+s*(.86+.10*Math.sin(t*2.3))*clear});
   wheels.forEach((g,i)=>{g.visible=near(g.position.z);g.rotation.z=tick(t)*(i%2?.26:-.26)});
   arcs.forEach((g,i)=>{g.rotation.z=t*g.userData.k+i*1.3;g.rotation.y=.3*Math.sin(i*2)});
   terra.u.fill.value=1.45-.15*ease(travel,-420,-40)-.20*ease(travel,700,900);terra.u.gain.value=.42+.45*ease(travel,-180,20);
  };
 },
 // The sea that stopped. Nothing moves in it but the embers, and the rings that still hang from the gates.
 kagero(group,terra,look,world){
  motes(group,terra,{count:520,box:[70,44,120],drift:[.10,-.16,.05],sway:.35,size:1.25,color:[1,.16,.08],color2:[1,.48,.20],gain:2.2,flicker:.45});
  motes(group,terra,{count:620,box:[60,36,110],drift:[0,0,0],sway:.10,size:.95,color:[.45,.62,.70],color2:[.85,.92,.96],gain:.8,flicker:.15});
  const banks=[];for(let i=0;i<26;i++)banks.push([(i%2?1:-1)*(8+i%5*8),-7+i%3*1.4,-20-i*33,60,8,.40]);for(let i=0;i<20;i++)banks.push([(i%2?1:-1)*(30+(i*47)%150),-5,70+i*32,150,15,.42]);for(let i=0;i<12;i++)banks.push([(i%2?1:-1)*(20+i*11),-5,-870-i*24,120,16,.42]);
  mist(group,terra,banks,{color:[.20,.075,.085],gain:.55});
  const rings=[],blades=[];
  world.then_(w=>{for(const [x,y,z,s]of[[-24,17,-118,1],[22,20,-250,1.2],[-26,22,-384,1.1],[25,18,-520,1.2],[-23,21,-650,1.1],[20,19,-780,1]]){const g=w.spawn(24,0,30,-60);g.position.set(x,y,z);g.scale.setScalar(s);rings.push(g)}
   for(let i=0;i<9;i++){const g=w.spawn(25,30,30,-60);g.position.set((i%2?1:-1)*(15+i%3*4),6+i%4*4,-80-i*86);g.scale.setScalar(.8+.25*(i%3));blades.push(g)}});
  return (travel,t,lift,far)=>{const near=z=>{const d=z+travel;return d<30&&d>-430},ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
   // the moon comes down behind the last gate, until it stands between its legs
   const end=ease(travel,600,900),o=far[0];o.position.set(620-620*end,3050-1230*end,-6500-600*end);o.scale.setScalar(1080+330*end);o.material.uniforms.k.value=.92-.20*end;
   rings.forEach((g,i)=>{g.visible=near(g.position.z);g.rotation.set(.25*Math.sin(t*.5+i),t*.35+i,0)});
   blades.forEach((g,i)=>{g.visible=near(g.position.z);g.rotation.set(.5*Math.sin(i*2.1),t*.12+i,.35+i*.7+.05*Math.sin(t*.4+i))});
   terra.u.fill.value=1.35-.95*ease(travel,-320,20)+.38*ease(travel,700,900);terra.u.gain.value=.80-.52*ease(travel,-200,20)+.32*ease(travel,700,900)};
 },
 // Everything here is on its way to one place.
 nullstar(group,terra,look,world){
  motes(group,terra,{count:900,box:[80,54,140],drift:[.2,.55,-3.4],sway:.8,size:1.0,color:[.36,.62,1],color2:[.88,.95,1],gain:1.2,flicker:.4});
  motes(group,terra,{count:240,box:[70,44,120],drift:[0,.35,-2.0],sway:.9,size:1.1,color:[1,.62,.24],color2:[1,.82,.5],gain:1.3,flicker:.7});
  const banks=[];for(let i=0;i<24;i++)banks.push([(i%2?1:-1)*(16+i%5*13),-26+i%4*4,-120-i*34,120,30,.30]);for(let i=0;i<22;i++)banks.push([(i%2?1:-1)*(44+(i*53)%150),-7+i%3*3,40+i*30,150,18,.42]);for(let i=0;i<9;i++)banks.push([(i%2?1:-1)*(26+i*9),-24,-900-i*24,120,26,.36]);
  mist(group,terra,banks,{color:[.09,.17,.34],gain:.62});
  const houses=[],blocks=[];
  world.then_(w=>{for(let i=0;i<7;i++){const g=w.spawn(16,0,40,-60);g.position.set((i%2?1:-1)*(21+i%3*5),-6+(i*11)%26,-110-i*104);g.scale.setScalar(.7+.18*(i%4));houses.push(g)}
   for(let i=0;i<12;i++){const g=w.spawn(17,30,40,-60);g.position.set((i%2?1:-1)*(13+i%4*3.5),-5+(i*7)%22,-70-i*62);g.scale.setScalar(.7+.2*(i%3));blocks.push(g)}});
  return (travel,t)=>{const near=z=>{const d=z+travel;return d<30&&d>-430};
   houses.forEach((g,i)=>{g.visible=near(g.position.z);g.rotation.set(.35*Math.sin(t*.21+i),t*.07+i,.4*Math.sin(t*.17+i*2))});
   blocks.forEach((g,i)=>{g.visible=near(g.position.z);g.rotation.set(t*.31+i,t*.17+i*2,t*.23)});
   terra.u.fill.value=1.5-.40*T.MathUtils.smoothstep(travel,-380,30)};
 },
 // The Fleet does not drift. It holds station, and things fly between.
 mothership(group,terra,look,world,sky){
  motes(group,terra,{count:360,box:[70,46,120],drift:[.4,.15,0],sway:.8,size:.9,color:[.62,1,.40],color2:[.9,1,.92],gain:.9,flicker:.5});
  const banks=[];for(let i=0;i<24;i++)banks.push([(i%2?1:-1)*(6+i%4*4),-10+i%3,-24-i*33,44,8,.40]);for(let i=0;i<12;i++)banks.push([(i%2?1:-1)*(16+i*8),1+i%3*2,-961-i*9,96,18,.36]);
  mist(group,terra,banks,{color:[.14,.26,.19],gain:.5});
  // the light that stands behind the iris, all round its rim
  const crown=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0}},vertexShader:'varying vec2 p;void main(){p=position.xy*1.75;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 p;uniform float t;void main(){float r=length(p),a=atan(p.y,p.x),d=r-1.04;float ray=.72+.28*sin(a*56.)*sin(a*23.+t*.12)+.18*sin(a*131.-t*.2);
    float k=d>0.?exp(-d*13.)*ray+exp(-d*4.2)*.20:exp(d*60.);k*=smoothstep(1.75,1.2,r)*smoothstep(-.9,.1,p.y);float s=exp(-abs(p.x)*70.)*.5*smoothstep(1.7,1.0,abs(p.y));
    float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));gl_FragColor=vec4(vec3(.20,1.,.17)*(k*.62+s*.35)*(.94+.06*sin(t*.7))+(n-.5)/500.,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}));crown.position.set(0,410,-6260);crown.scale.setScalar(1720*1.75);crown.renderOrder=-30;group.add(crown);
  const darts=[],pickets=[],gate=[],u=terra.u,was=['sunCol','airLow','airHigh'].map(k=>[k,u[k].value.clone()]),top={sunCol:new T.Color(1.15,1.40,1.12),airLow:new T.Color(.050,.092,.070),airHigh:new T.Color(.030,.058,.046)};
  world.then_(w=>{for(const m of w.chunks.get(2)||[])gate.push([m,m.position.y]);for(let i=0;i<14;i++)darts.push(w.spawn(17,0,40,-60));for(let i=0;i<4;i++)pickets.push(w.spawn(18,60,40,-60))});
  return (travel,t)=>{
   // threes and fours of them, crossing high over the trench and the anchorage
   darts.forEach((g,i)=>{const w=i>>2,L=900,x=((t*(62+w*9)+w*270)%L+L)%L-L/2,s=w%2?-1:1,z0=travel<-60?-60+w*90:-travel-150-w*46;g.position.set(s*(x-(i&3)*9),34+w*17+(i&3)*2.5+(travel<-60?30:20),z0-(i&3)*8);g.rotation.set(0,s*Math.PI/2,.25*Math.sin(t*.7+w),'YXZ')});
   pickets.forEach((g,i)=>{g.position.set((i%2?1:-1)*(150+i*24),60+i*22,travel<-60?80+i*60:-travel-260-i*70);g.rotation.y=(i%2?-1:1)*.35+.02*Math.sin(t*.2+i)});
   const S=T.MathUtils.smoothstep,up=S(travel,790,905),set=S(travel,330,850),dy=-2700*set;
   crown.material.uniforms.t.value=t;crown.position.y=410+dy;crown.visible=set<.98;for(const [m,y]of gate){m.visible=set<.98;if(m.position.y!==y+dy){m.position.y=y+dy;m.updateMatrix()}}
   sky.dome.material.uniforms.there.value=up;                              // on her back the sky is another one: darker, and the gate has set behind her
   for(const [k,c]of was)u[k].value.copy(c).lerp(top[k],up);u.veil.value=.50+.5*up;
   u.gain.value=.72+.28*up;u.fill.value=1.9-.75*S(travel,-300,30)-.15*up};
 },
 home(group,terra,look,world){
  motes(group,terra,{count:700,box:[70,46,130],drift:[.5,.22,0],sway:1.1,size:.95,color:[.55,.50,.44],color2:[1,.70,.36],gain:.75,flicker:.35});
  motes(group,terra,{count:160,box:[40,30,90],drift:[.6,-3.4,.4],sway:.6,size:1.15,color:[1,.52,.12],color2:[1,.82,.4],gain:2.6,flicker:.85,high:34});
  const banks=[];for(let i=0;i<22;i++)banks.push([(i%2?1:-1)*(12+i%4*5),-7+i%3*2,40-i*36,54,13,.34]);for(let i=0;i<9;i++)banks.push([(i%2?1:-1)*(6+i*3),-60-i*5,150+i*70,110,46,.40]);
  mist(group,terra,banks,{color:[.20,.185,.18],gain:.55});
  // ore trains on both tracks, and the buckets of the hoists
  const trains=[],hung=[];
  world.then_(w=>{
   for(const [x,v,z0,n]of[[-14.2,-15,10,7],[-14.2,-15,-300,6],[-14.2,-15,-620,7],[14.2,21,-160,6],[14.2,21,-520,7]]){const cars=[];for(let i=0;i<n;i++){const g=w.spawn(19,-14.2,-8.85,-300);g.matrixAutoUpdate=true;cars.push(g)}trains.push({x,v,z0,cars})}
   for(const b of[1,4,5,7,10]){const s=b%2?1:-1,g=w.spawn(20,2.5,15,-34);g.position.set(s*2.5,20.6,62-b*66-45);hung.push(g)}
  });
  const low=terra.u.airLow.value,high=terra.u.airHigh.value,l0=low.clone(),h0=high.clone(),l1=new T.Color(.030,.072,.088),h1=new T.Color(.026,.070,.092),ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
  return (travel,t,lift,far)=>{
   const L=930;for(const o of trains)o.cars.forEach((g,i)=>{const z=70-((((70-(o.z0+o.v*t+i*7.0*Math.sign(-o.v)))%L)+L)%L),d=z+travel;g.visible=travel>-150&&d<20&&d>-420;g.position.set(o.x,-8.85+(Math.sin(z*1.9+i)*.012),z)});
   hung.forEach((g,i)=>{const d=g.position.z+travel;g.visible=travel>-150&&d<20&&d>-420;g.rotation.set(Math.sin(t*.9+i*2)*.07,t*.12+i,Math.sin(t*.73+i)*.10)});
   // the eye opens up in the shade of the quarry
   terra.u.fill.value=1+1.15*ease(travel,-330,-30)*(1-ease(travel,650,840))+.25*ease(travel,700,860)*(1-lift);
   const k=ease(travel,640,830);low.copy(l0).lerp(l1,k);high.copy(h0).lerp(h1,k);
   // Jupiter clears the walls once the craft is down between them
   const up=ease(travel,-330,-20);far[0].position.y=60+up*3300;far[0].position.x=-3500+up*900;far[1].position.y=420+up*3900;
   // seen from the roof, the giant hangs over the plain to port
   const roof=ease(lift,.05,.6);if(roof>0){far[0].position.set(-7600,1500,-935+900);far[0].scale.setScalar(2000);far[1].position.set(-6500,2300,-935+4300)}else far[0].scale.setScalar(1900);
  };
 },
 hexatron(group,terra,look,world){
  const embers=motes(group,terra,{count:800,box:[70,46,120],drift:[.3,3.4,0],sway:1.0,size:1.1,color:[1,.36,.05],color2:[1,.70,.22],gain:2.2,flicker:.7,high:42}),
   ice=motes(group,terra,{count:420,box:[80,50,130],drift:[-.5,.2,0],sway:1.0,size:.9,color:[.35,.60,.85],color2:[.6,.9,1],gain:.6,flicker:.4});
  const g0=embers.material.uniforms.o.value.z;
  const banks=[];for(let i=0;i<24;i++)banks.push([(i%2?1:-1)*(3+i%4*2.4),-13+i%3*1.6,-30-i*33,40,9,.42]);for(let i=0;i<9;i++)banks.push([(i%2?1:-1)*(12+i*9),-11,-830-i*24,80,18,.40]);
  mist(group,terra,banks,{color:[.13,.24,.32],gain:.6});
  const wheels=[],mills=[],presses=[],ships=[];
  world.then_(w=>{
   for(let i=0;i<15;i++){const s=i%2?1:-1,g=w.spawn(15,-26,14,-60);g.position.set(s*(30.2+i%3),8+(i*7)%13,-52-i*50);g.rotation.order='YXZ';g.rotation.y=s>0?Math.PI:0;g.scale.setScalar(.55+(i*5%7)*.09);wheels.push(g)}
   for(const [x,y,z,r]of[[-88,46,-1092,3.6],[92,34,-1088,3.1],[-128,14,-1070,2.6],[118,84,-1104,3.4]]){const g=w.spawn(15,-26,14,-60);g.position.set(x,y,z);g.rotation.order='YXZ';g.rotation.y=-Math.PI/2;g.scale.setScalar(r);mills.push(g)}
   for(let i=0;i<8;i++){const g=w.spawn(16,26,8,-430);g.position.set((i%2?1:-1)*27.5,6,-442-i*43);presses.push(g)}
   for(let i=0;i<3;i++){const g=w.spawn(17,-90,60,260);ships.push(g)}
  });
  const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
  return (travel,t,lift,far)=>{
   const near=z=>{const d=z+travel;return d<30&&d>-430};
   wheels.forEach((g,i)=>{g.visible=near(g.position.z);g.rotation.x=t*(i%3-.8)*.9});
   mills.forEach((g,i)=>{g.visible=travel>300;g.rotation.x=t*(i%2?.16:-.12)});
   presses.forEach((g,i)=>{g.visible=near(g.position.z);const c=((t*.62+i*.37)%1+1)%1;g.position.y=1.8+8.4*(c<.12?1-ease(c,0,.12):ease(c,.24,.95))});
   ships.forEach((g,i)=>{const L=1100,x=((t*(17+i*5)+i*390)%L+L)%L-L/2;g.visible=travel<-90;g.position.set(i%2?-x:x,26+i*34,-40+i*150);g.rotation.y=(i%2?-1:1)*Math.PI/2});
   embers.material.uniforms.o.value.z=g0*ease(travel,300,460);
   terra.u.fill.value=1.15+.45*ease(travel,-160,20)+.5*ease(travel,720,900);
   // the planet stands clear of the works during the run
   const up=ease(travel,-200,30);far[0].position.y=1750+up*1700;far[0].position.x=-2700+up*1100;
  };
 },
 triarch(group,terra){
  const sparks=motes(group,terra,{count:900,box:[64,44,120],drift:[.4,2.6,0],sway:1.1,size:1.15,color:[1,.30,.03],color2:[1,.62,.16],gain:2.4,flicker:.55,high:34}),
   ash=motes(group,terra,{count:500,box:[90,50,140],drift:[1.6,-.7,0],sway:1.6,size:.9,color:[.20,.20,.25],gain:.8,flicker:.2});
  const banks=[];for(let i=0;i<26;i++){const s=i%2?1:-1,z=70+i*22;banks.push([s*(70+(i*53)%170),-34-z*.03+(i*31)%14,z,150+(i*37)%90,34+(i*17)%22,.34])}
  for(let i=0;i<8;i++)banks.push([(i%2?1:-1)*(30+i*9),1+i%3*3,-900-i*22,90,20,.30]);
  mist(group,terra,banks,{color:[.085,.075,.115],gain:.8});
  return ()=>{};
 },
 vantaPrism(group,terra){
  motes(group,terra,{count:1100,box:[80,50,130],drift:[2.2,-1.5,.6],sway:1.2,size:.95,color:[.55,.75,1],color2:[.9,.97,1],gain:.75,flicker:.25});
  motes(group,terra,{count:240,box:[60,30,110],drift:[.2,.25,0],sway:.8,size:1.5,color:[.10,.85,.90],color2:[.62,.35,1],gain:1.7,flicker:.85,high:30});
  const banks=[];for(let i=0;i<30;i++){const s=i%2?1:-1,z=90+i*21;banks.push([s*(60+(i*61)%260),24+(i*17)%10,z,190+(i*41)%120,34+(i*13)%22,.55])}
  for(let i=0;i<16;i++)banks.push([(i%2?1:-1)*(7+i%5*3),-5,-30-i*36,46,11,.42]);for(let i=0;i<9;i++)banks.push([(i%2?1:-1)*(16+i*4),-4,-660-i*50,80,16,.42]);
  mist(group,terra,banks,{color:[.20,.33,.50],gain:.62});return ()=>{};
 },
 eclipseSovereign(group,terra){
  motes(group,terra,{count:900,box:[80,54,130],drift:[.5,.5,.8],sway:1,size:1.0,color:[1,.55,.16],color2:[1,.80,.45],gain:1.1,flicker:.6});
  motes(group,terra,{count:300,box:[60,40,110],drift:[1.2,-.4,0],sway:1.4,size:1.0,color:[.18,.13,.10],gain:.8,flicker:.1});
  const banks=[];for(let i=0;i<24;i++)banks.push([(i%2?1:-1)*(6+i%5*4),-6.5+i%3,-20-i*34,52,13,.40]);for(let i=0;i<8;i++)banks.push([(i%2?1:-1)*(20+i*9),-4,-860-i*24,90,18,.40]);
  for(let i=0;i<10;i++)banks.push([(i%2?1:-1)*(40+i*22),-60+i*5,60+i*40,190,70,.22]);
  mist(group,terra,banks,{color:[.42,.22,.085],gain:.55});
  // The black sun climbs clear of the nave roofs, and settles behind the front.
  const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
  return (travel,t,lift,far)=>{const run=ease(travel,-160,40)*(1-ease(travel,640,900)),end=ease(travel,640,900),o=far[0];o.position.y=1560+run*900+end*260;o.position.x=-60*(1-run);o.scale.setScalar(2*(2050-run*750+end*60))};
 }
};
// From the pilot's seat you can look back over your shoulder. Where a world's ground ends
// near the start of its road, the same ground goes on from that line, reflected: heights and
// pictures meet along it. [piece, the line, how much further, only this kind]. Only drawn from the seat.
const BEHIND={home:[[0,1127,0],[2,1127,0],[2,1127,826,0]]};
function around(world,id){
 const q=BEHIND[id];let g=null;
 return on=>{if(!q||!world.ready||!on&&!g)return;
  if(!g){g=new T.Group();for(const [c,line,on,kind]of q)for(const m of world.chunks.get(c)||[]){if(kind!==undefined&&m.userData.kind!==kind)continue;const o=new T.Mesh(m.geometry,m.material);o.position.set(m.position.x,m.position.y,2*line+on-m.position.z);o.scale.set(m.scale.x,m.scale.y,-m.scale.z);o.updateMatrix();o.matrixAutoUpdate=false;o.userData.shared=true;o.userData.kind=m.userData.kind;g.add(o)}world.group.add(g)}
  g.visible=on};
}
// Which lengths of a world can be seen from where.
const SPAN={metronox:{gate:[0],land:[1,2],from:-22,bays:[3,12],arena:[15,16],open:true},
 kagero:{gate:[0],land:[1,2],from:-22,bays:[3,12],arena:[15],long:[[20,12,-254],[21,-186,-452],[22,-384,-650],[23,-582,-848]],open:true},
 nullstar:{gate:[0],land:[1],from:-22,bays:[2,12],arena:[14,15],open:true,until:340},
 mothership:{gate:[0],land:[1],from:-22,bays:[3,12],arena:[15,16],open:true},
 hexatron:{gate:[0],land:[],from:-22,bays:[1,12],arena:[13,14],open:true},home:{gate:[3],until:868,deep:900,land:[0,1,2],back:[0,1,3],from:62,bays:[4,12],hall:[16],arena:[17,18]},
 triarch:{gate:[0],land:[1],bays:[2,13],arena:[15,16,17,18]},
 eclipseSovereign:{gate:[0],land:[1],from:-8,bays:[2,12],arena:[14,15]},
 vantaPrism:{gate:[22],land:[0,1,2,3,4,5,6,7,8,9,10,11],from:60,bays:[12,10],arena:[23,24,25,26,27]}};
function curtain(world,id){
 const s=SPAN[id];if(!s)return ()=>{};const [b0,n]=s.bays,z0=s.from??52;
 return (travel,lift=0)=>{if(!world.ready)return;const put=(c,on)=>{for(const m of world.chunks.get(c)||[])m.visible=on},up=lift>.3;
  for(const c of s.land)put(c,travel<(s.back?4:30)||up&&s.back?.includes(c));for(const c of s.gate)put(c,travel<(s.until||200)||up&&s.back?.includes(c));for(const c of s.hall||[])put(c,travel>-160);
  for(let i=0;i<n;i++){const near=z0-i*66+travel,far=near-66;put(b0+i,far<24&&near>(travel<-120?travel-(s.deep||210):-470))}
  for(const c of s.arena)put(c,travel>(s.open?-120:300));for(const [c,near,far]of s.long||[])put(c,far+travel<24&&near+travel>-520)};
}
function risen(group,id){
 const look=LOOKS[id],terra=createTerra({...look,lite:dials.lite}),sky=createSky(look),world=raise(group,nameOf(id),terra,{full:id,movers:look.movers||[]}),seen=curtain(world,id);group.userData.terra=true;group.userData.glass=look.optics.glass!==undefined;
 let seed=4839275;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),clock={value:0},points=stars(random,clock);
 const far=look.far.map(q=>orb(...q));if(look.eclipse)far.push(eclipse(clock,...look.eclipse));if(look.maw)far.push(maw(clock,...look.maw));if(look.bands){const [i,R,v]=look.bands;far.push(bands(far[i],R,v))}
 points.renderOrder=-45;group.add(sky.group,points,...far);
 const extra=EXTRAS[id]?.(group,terra,look,world,sky);
 // one that was ready before anyone looked is simply there; one that comes late comes up out of the dark
 let born=-1,seenAt=0,thick=0,first=0;terra.u.born.value=0;
 function frame(travel,t,reduced,lift,fog){
  const time=reduced?0:t;clock.value=time;terra.u.clock.value=time;terra.u.shift.value.set(0,0,travel);
  sky.group.position.z=points.position.z=-travel;
  // nothing of it is drawn until all of it can be; if that takes too long, the sky at least
  const now=performance.now();if(!world.ready&&!world.failed)first||=now;group.visible=world.ready||world.failed||dials.plain||now-first>9000;
  if(born<0)born=world.ready?1:0;else if(world.ready&&born<1)born=Math.min(1,born+Math.min(.05,(now-seenAt)/900));
  terra.u.born.value=born*born*(3-2*born);seenAt=now;
  if(thick!==dials.parts){thick=dials.parts;for(const [g,n]of terra.air)g.setDrawRange(0,Math.round(n*Math.min(1,thick/1.5)))}
  // pieces behind the glass, or beyond the haze of a deep valley, are not drawn
  seen(travel,lift);extra?.(travel,time,lift,far);if(frame.dusk&&SPAN[id])terra.u.fill.value*=frame.dusk;for(const f of far)if(f.userData.follow)f.position.copy(f.userData.follow.position);
 }
 const star=look.optics.star&&new T.Vector3(...look.optics.star).normalize();
 frame.optics={...look.optics,sun:star||null};frame.terra=terra;frame.rig=look.rig;frame.world=world;frame.around=around(world,id);
 // the owner's second body changes the light it stands in
 if(look.dark){const u=terra.u,q=look.dark,was={fill:1,sunCol:u.sunCol.value.clone(),airLow:u.airLow.value.clone(),airHigh:u.airHigh.value.clone(),tone:u.skyTone.value.clone()},to=k=>new T.Color(...(q[k]||was[k].toArray())),end={sunCol:to('sunCol'),airLow:to('airLow'),airHigh:to('airHigh'),tone:to('tone')};let now=-1;
  frame.mood=h=>{if(h===now)return;now=h;u.fill.value=frame.dusk=1+(q.fill-1)*h;for(const k of['sunCol','airLow','airHigh'])u[k].value.copy(was[k]).lerp(end[k],h);u.skyTone.value.copy(was.tone).lerp(end.tone,h);sky.dome.material.uniforms.tone.value.copy(u.skyTone.value)}}
 frame.dispose=()=>{world.gone=true;terra.dispose();extra?.dispose?.()};
 return frame;
}
export const hasLook=id=>!!LOOKS[id];
// how far along its road the owner of a realm waits; a realm with no road is all arena
export const arenaAt=id=>SPAN[id]?935:0;
export const createRealm=(group,id)=>id==='deep'?createDeep(group,dials):risen(group,id);
// open space has no land to send for
export const landed=id=>id!=='deep';

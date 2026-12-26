import * as T from '../hyperdrive/vendor/three.module.min.js';
import {cabin,CRADLES} from './cabin.mjs';
import {patient,turn} from '../hyperdrive/stagehand.mjs';
import {landmark} from './landmarks.mjs';
import {bay,clear,plan,story,when,LENGTH,BEATS} from './drive-bay.mjs';
import {createSaucer,dress} from '../hyperdrive/saucer.mjs';
import {cores,metals,forgetMetals} from '../titans/trophies.mjs';

function debris(route){
  const group = new T.Group(), relay = route==='ghost-relay', glass = route==='glass-nebula';
  let seed=1567;
  const rnd = () => (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const rock = new T.IcosahedronGeometry(1,3);
  const pos=rock.attributes.position;
  const v=new T.Vector3(), n=new T.Vector3(), sun=new T.Vector3(-1,.85,-.15).normalize();
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i);
    const f=1+.14*Math.sin(v.x*5+v.y*4)+.09*Math.sin(v.z*7+v.y*6)+.068*Math.sin(22*v.x+14*v.z)*Math.cos(v.y*27);
    pos.setXYZ(i,v.x*f,v.y*f*.8,v.z*f*.75);
  }
  rock.computeVertexNormals();
  const color=[];
  for(let i=0;i<pos.count;i++){
    n.fromBufferAttribute(rock.attributes.normal,i);
    const k=Math.pow(Math.max(0,n.dot(sun)),3)*(.42+rnd()*.2);
    color.push(.003+k*(glass?.06:1),.004+k*(relay?.53:1),.006+k*1.05);
  }
  rock.setAttribute('color',new T.Float32BufferAttribute(color,3));
  const count=glass?22:relay?24:16;
  const mesh = new T.InstancedMesh(rock,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),count);
  const transform=new T.Object3D();
  for(let i=0;i<count;i++){
    const d=.9+rnd()*.94, scale=(2.605-d)/2.605;
    let x=(rnd()-.5)*5,y=(rnd()-.5)*2,r=.006+Math.pow(rnd(),3)*.05;
    if(route.includes('-side')){
      const sign=route.endsWith('-1')?-1:1;
      x=sign*(-.76+i*.11);y=-.45+.21*x*sign+.15*(rnd()-.5);
      r*=.49;
      if(i===6)r=.048;
      if(i===11)r=.027;
    }else if(!relay&&!glass&&i<4){
      [x,y,r]=[[-.84,-.51,.145],[-.59,-.69,.058],[-.47,-.81,.037],[-.52,.54,.011]][i];
    } else if(Math.abs(x)<.6){ x+=Math.sign(x)*.55; }
    if(relay||glass) r*=.6;
    transform.position.set(x*scale,y*scale,d);
    transform.rotation.set(rnd()*.4,rnd()*.55,rnd()*.65);
    transform.scale.setScalar(r*scale);transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);
  }
  group.add(mesh);return group;
}
function release(scene){
  scene?.traverse(n=>{
    n.geometry?.dispose(); n.material?.map?.dispose(); n.material?.dispose(); if(n.isInstancedMesh)n.dispose();
  });
}
// The distant star sphere surrounds the fixed seat. Put the three-to-one
// high-resolution sky on its original tangent plane in the forward direction.
// Off-axis rays blend into the rest of the celestial sphere.
let starMap;
function stars(){
  if(!starMap){
    const sheet=document.createElement('canvas');
    const w=sheet.width=3456,h=sheet.height=1728,ctx=sheet.getContext('2d');
    let seed=31721;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    ctx.fillStyle='#010208';ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation='lighter';
    // Layered, irregular cirrus across the belt, behind the stars.
    for(let i=0;i<970;i++){
      const u=rand(),x=u*w;
      const r=16+rand()**3*155;
      const y=h*(.5+.045*Math.sin(u*6.283)+.09*(rand()-.5));
      const tint=u>.5?'103,118,167':'124,106,173';
      // Paint both halves of clouds crossing the equirectangular meridian.
      for(const cx of [x,x<w/2?x+w:x-w]){
        if(cx+r<0||cx-r>w)continue;
        const g=ctx.createRadialGradient(cx,y,0,cx,y,r);
        g.addColorStop(0,'rgba('+tint+',.025)');g.addColorStop(1,'rgba('+tint+',0)');
        ctx.fillStyle=g;ctx.fillRect(cx-r,y-r,2*r,2*r);
      }
    }
    for(let i=0;i<83000;i++){
      const x=w*rand(),y=i<38000?h*rand():h*(.5+.045*Math.sin(x/w*6.283)+(rand()-.5)*rand()*.196),r=.32+rand()**6*.95;
      ctx.globalAlpha=(.21+rand()*.78)*(i<38000?1:.40);
      ctx.fillStyle=i%6===0?'#e3b2ef':i%4?'#e7f0ff':'#aad2ff';
      ctx.fillRect(x,y,r,r);
      if(i%89===0){
        const q=2+rand()**3*3;
        const g=ctx.createRadialGradient(x,y,0,x,y,q);
        g.addColorStop(0,'#ddecff');g.addColorStop(.2,'#72aaff74');g.addColorStop(1,'#355fff00');
        ctx.fillStyle=g;ctx.fillRect(x-q,y-q,q*2,q*2);
      }
    }
    // A handful of brighter fixed stars give the pilot lateral bearings.
    for(const angle of [-1.89,-1.428,-1.035,-.81,.987,1.416,1.736,2.14]){
      const x=w*(.5+angle/(2*Math.PI)),y=h*(.435-.105*Math.sin(17*angle));
      const R=26+rand()*24;
      const g=ctx.createRadialGradient(x,y,0,x,y,R);
      g.addColorStop(0,'#fffaff');g.addColorStop(.055,'#cffbff');
      g.addColorStop(.14,'#84b8ffc0');g.addColorStop(.42,'#4766bd42');
      g.addColorStop(1,'#37238900');
      ctx.globalAlpha=.75;ctx.fillStyle=g;ctx.fillRect(x-R,y-R,R*2,R*2);
      ctx.strokeStyle='#caefff87';ctx.lineWidth=.45;
      for(let j=0;j<8;j++){
        const a=Math.PI*j/8,xr=Math.cos(a)*R,yr=Math.sin(a)*R;
        ctx.globalAlpha=j===0?.7:.14;
        ctx.beginPath();ctx.moveTo(x-xr,y-yr);ctx.lineTo(x+xr,y+yr);ctx.stroke();
      }
    }
    starMap=sheet;
  }
  const map=new T.CanvasTexture(starMap);
  map.wrapS=T.RepeatWrapping;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  return map;
}
function vault(image,size,route){
  const map=new T.Texture(image);
  map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  const backdrop=stars();
  const tint={hexatron:[.56,1.35,1.61],triarch:[.96,.68,.56],vantaPrism:[.91,.84,1.49],eclipseSovereign:[.97,.96,.61]};
  const material=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{liveAspect:{value:image.live?image.width/image.height:0},clock:{value:0},forward:{value:map},panorama:{value:backdrop},span:{value:size},
      skyTint:{value:new T.Vector3(...(tint[route]||[1,1,1]))}},
    vertexShader:`
      varying vec3 bearing;
      void main(){
        bearing=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 bearing;
      uniform sampler2D forward, panorama;
      uniform float span,clock,liveAspect;
      uniform vec3 skyTint;
      void main(){
        vec3 d=normalize(bearing);
        // Incline the Milky Way to cross overhead, away from the UV pole.
        vec3 s=vec3(d.z*.992-d.x*.126,d.x*.984+d.z*.125-d.y*.125,d.y*.992+d.x*.124+d.z*.016);
        vec2 spherical=vec2(atan(s.x,-s.z)*.159154943,asin(clamp(s.y,-1.,1.))*.31830989)+.5;
        vec3 sky=texture2D(panorama,spherical).rgb*skyTint;
        sky=mix(sky,vec3(.007,.009,.027),smoothstep(.96,1.,abs(s.y)));
        float light=min(length(d-vec3(.082,.987,-.139)),length(d-vec3(-.091,.219,.971)));
        sky+=vec3(.33,.51,1.)*(.61*exp(-light*57.)+3.*exp(-light*416.));
        // Only bright points in the star field scintillate. Vary their
        // phase and period by world direction, never screen position.
        float sparkle=smoothstep(.22,.51,sky.b);
        if(d.z<-.05){
          vec2 p=d.xy*(1.3025/-d.z);
          vec2 uv=(p-vec2(0.,.174))/vec2(3.*span,span)+.5;
          if(liveAspect>0.)uv=p/vec2(liveAspect,1.)+.5;
          vec2 edge=min(uv,1.-uv);
          // Feather in sky coordinates, well before the cropped plate ends.
          // Vary the width along the dust lanes to avoid a straight horizon.
          float feather=.168+.026*sin(13.*p.x+2.*p.y)+.014*sin(27.*p.x-9.*p.y);
          float alpha=smoothstep(0.,.075,edge.x)*smoothstep(0.,feather,edge.y);
          if(liveAspect>0.)alpha=smoothstep(0.,.052,edge.x)*smoothstep(0.,.09,edge.y);
          vec3 plate=texture2D(forward,uv).rgb;
          // The clear patch left of the Home moon excludes its satellite
          // and sun. Never modulate a planet, its rings or the station.
          float clearSky=step(.99,skyTint.r)*step(uv.x,.444)*step(.42,uv.y)
            *step(.068,length((uv-vec2(.364,.766))*vec2(3.,1.)))
            *step(.044,length((uv-vec2(.406,.581))*vec2(3.,1.)));
          sparkle=mix(sparkle,(liveAspect>0.?0.:clearSky)*smoothstep(.49,.82,plate.b),alpha);
          sky=mix(sky,plate,alpha);
        }
        float phase=dot(d,vec3(85.,-129.,73.));
        float second=dot(d,vec3(-61.,43.,125.));
        sky*=1.+sparkle*(.092*sin(clock*1.67+phase)+.043*sin(clock*2.29+second));
        gl_FragColor=vec4(sky,1.);
      }`
  });
  material.addEventListener('dispose',()=>{map.dispose();backdrop.dispose()});
  const dome=new T.Mesh(new T.BoxGeometry(24,24,24),material);
  dome.position.z=2.605;dome.renderOrder=-10;
  return dome;
}

// Geometric satellites outside the side panes, lit from the forward sun.
// Noise octaves describe alternating bright and dark atmospheric bands.
function satellite(s,route){
  const hex=route==='hexatron', g=new T.Group();
  const r=s<0?1.01:.681, d=8.7;
  const material=new T.ShaderMaterial({
    uniforms:{
      key:{value:new T.Vector3(-s*.32,.43,-.79).normalize()},
      pigment:{value:new T.Vector3(...(hex?(s<0?[.57,.77,1.]:[.79,.93,.43]):s<0?[.72,.57,1.]:[1.,.59,.32]))},
      tilt:{value:s<0?.26:-.58}
    },
    vertexShader:`
      varying vec3 N,E;
      void main(){N=normal;E=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec3 N,E;
      uniform vec3 key,pigment;
      uniform float tilt;
      float hash(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
      void main(){
        vec3 n=normalize(N);
        float diffuse=dot(n,key);
        float edge=pow(1.-abs(dot(n,normalize(E))),3.);
        vec2 q=vec2(n.z*cos(tilt)-n.y*sin(tilt),n.y*cos(tilt)+n.z*sin(tilt));
        q.y+=.029*noise(q*vec2(7.,13.))+.007*noise(q*45.);
        float density=.55+.14*noise(q*vec2(6.,82.))+.26*noise(q*vec2(2.,15.))+.07*noise(q*130.);
        if(tilt<0.){
          vec2 land=q*6.;
          float relief=.56*noise(land)+.24*noise(land*2.13)+.11*noise(land*5.6)+.051*noise(land*12.)+.038*noise(land*33.);
          float ice=smoothstep(.67,.73,relief);
          density=.38+.22*relief+.16*noise(q*78.)+.16*ice;
          density+=.16*exp(-90.*abs(relief-.48));
        }
        float white=smoothstep(.66,.89,density);
        float sun=smoothstep(-.07,.04,diffuse)*(.19+.81*sqrt(max(0.,diffuse)));
        vec3 rgb=mix(pigment*.55,vec3(1.),white*.63)*density*(sun+.039);
        rgb+=pigment*edge*(1.24*sun+.12)+.031*sun;
        gl_FragColor=vec4(rgb,1.);
      }
    `
  });
  const orb=new T.Mesh(new T.SphereGeometry(r,64,34),material);
  const a=s===1?1.478:1.624;
  g.position.set(s*d*Math.sin(a),s<0?.58:.84,2.605-d*Math.cos(a));
  g.add(orb);
  const atmosphere=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{pigment:material.uniforms.pigment,key:material.uniforms.key,ratio:{value:1/1.13}},
    vertexShader:material.vertexShader,
    fragmentShader:`
      varying vec3 N,E;
      uniform vec3 pigment,key;
      uniform float ratio;
      void main(){
        vec3 n=normalize(N);
        float d=dot(n,normalize(E));
        float h=max(0.,sqrt(max(0.,1.-d*d))-ratio);
        float sun=max(0.,dot(n,key));
        float a=(.77*exp(-h*83.)+.16*exp(-h*24.))*(.11+sun);
        gl_FragColor=vec4(pigment,a);
      }
    `
  });
  g.add(new T.Mesh(new T.SphereGeometry(r*1.13,48,28),atmosphere));
  if(s<0){
    const mat=new T.ShaderMaterial({
      side:T.DoubleSide,transparent:true,depthWrite:false,
      uniforms:{tint:{value:material.uniforms.pigment.value}},
      vertexShader:`
        varying vec2 q;
        void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
      `,
      fragmentShader:`
        varying vec2 q;
        uniform vec3 tint;
        void main(){
          float d=length(q);
          float shade=.51+.19*sin(d*35.)+.14*cos(d*76.)+.10*cos(d*341.);
          float gap=1.-smoothstep(.008,.016,abs(d-1.65));
          float a=smoothstep(1.21,1.53,d)*(1.-smoothstep(1.68,1.98,d));
          gl_FragColor=vec4(tint*shade, (.19+.7*a)*(1.-gap));
        }
      `
    });
    const belt=new T.Mesh(new T.RingGeometry(1.21,1.98,96),mat);
    belt.rotation.set(Math.PI/2+.29,.12,-.13);g.add(belt);g.userData.band=belt;
  }
  return g;
}

export function createScene(canvas,lost,baking=false){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,
    powerPreference:'low-power',preserveDrawingBuffer:baking});
  if(!gl)throw new Error('WebGL 2 unavailable');
  const renderer=patient(new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true}));
  renderer.autoClear=false;
  renderer.setClearColor(0,0);renderer.debug.checkShaderErrors=false;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.34;     // for the ship and the cores, as the game's own lens has it
  const outside=new T.Scene(),inside=new T.Scene();
  const lens=new T.PerspectiveCamera(42,1,.06,24);
  lens.position.set(0,0,2.605);
  let stationMode,eyeFrame,cosmos,hull,landmarkMesh,near,id,width,height,ratio;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost();});
  // ------------------------------------------------ the drive, and the core that goes into it
  const {sin,cos,max}=Math;
  let port=null,craft=null,yard=null,gone=false;const models=new Map(),asked=new Map(),eye=new T.PerspectiveCamera(38,1,.1,60),v=new T.Vector3(),turnTo=new T.Quaternion(),turnFrom=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),m4=new T.Matrix4();
  function dock(){if(!port)port=bay(hull.userData.metal);if(port.group.parent!==hull){hull.add(port.group);port.group.visible=false}return port}
  // The core itself, in the round: built off to the side and handed over when its shaders are ready.
  function want(id){
    if(!id||!cores[id]||asked.has(id)||gone)return asked.get(id);
    const job=(async()=>{await turn();const m=await metals(renderer);await turn();const model=await cores[id].build(m);if(gone)return;const g=new T.Group();g.add(model);clear(g);
      for(;;){if(hull)break;await turn()}const p=dock(),aside=new T.Group();aside.add(g);for(const o of p.group.children)if(o.isLight)aside.add(o.clone());await turn();await renderer.compileAsync(aside,lens);aside.remove(g);models.set(id,g);
      while(models.size>3){const [k,old]=models.entries().next().value;if(k===id||old===p.held)break;models.delete(k);asked.delete(k);old.traverse(o=>{o.geometry?.dispose();for(const x of[o.material].flat())if(x&&!x.userData.shared)x.dispose()})}
    })().catch(err=>{console.warn('This core keeps its picture.',id,err)});
    asked.set(id,job);return job;
  }
  // Everything the scene needs, before it is needed.
  let set=null;
  const rig=()=>set||=(async()=>{for(;;){if(gone)return;if(hull)break;await turn()}await metals(renderer);await turn();const g=dock().group,was=g.visible;g.visible=true;const made=renderer.compileAsync(inside,lens);g.visible=was;await made;await turn();outer();await turn();await renderer.compileAsync(yard,eye)})().catch(()=>{});
  const ready=id=>Promise.all([rig(),want(id)]);
  function outer(){if(craft)return craft;yard=new T.Scene();craft=createSaucer();yard.add(craft.ship);return craft}
  const project=(at,cam)=>{v.set(...at);if(cam===lens)v.z+=2.605;v.project(cam);return {x:(v.x*.5+.5)*width,y:(.5-v.y*.5)*height,z:v.z}};
  // `act` {id,old,kind,t,seat,look,ship}. Where the lens stands, and which way that looks out of the ship.
  const seat=i=>CRADLES[i]===undefined?hull?.userData.well()||[0,.02,-.72]:[.798*sin(CRADLES[i]),-.022,-.798*cos(CRADLES[i])];
  function stand(act,aspect){
    const tall=aspect<.8,p=plan(story(act.kind,act.t),{from:seat(act.seat),first:CRADLES[act.seat]===undefined?.036:.060,look:act.look,tall}),dir=new T.Vector3(0,0,-1);
    if(p.phase==='out'&&act.ship){const q=p.ship;eye.aspect=aspect;eye.fov=tall?46:34;eye.updateProjectionMatrix();eye.position.set(sin(q.yaw)*q.dist,q.high,cos(q.yaw)*q.dist);eye.lookAt(0,q.aim,0);dir.applyQuaternion(eye.quaternion)}
    else{ // back in your seat, facing forward, once it is over; and there all along if there is no hull to show
      const seated=p.phase==='out'||p.s>=BEATS.home,L=p.lens;lens.fov=seated?42:L.fov;lens.updateProjectionMatrix();lens.position.set(0,0,2.605);lens.quaternion.identity();
      if(!seated){lens.position.set(L.at[0],L.at[1],L.at[2]+2.605);e.set(-act.look[1]*Math.PI/2,-act.look[0]*Math.PI/2,0);turnFrom.setFromEuler(e);v.set(...L.aim);v.z+=2.605;m4.lookAt(lens.position,v,lens.up);turnTo.setFromRotationMatrix(m4);lens.quaternion.copy(turnFrom).slerp(turnTo,L.u)}
      lens.updateMatrixWorld();dir.applyQuaternion(lens.quaternion)}
    return {p,view:[Math.atan2(dir.x,-dir.z)/(Math.PI/2),-Math.asin(max(-1,Math.min(1,dir.y)))/(Math.PI/2)]};
  }
  // Returns where things are, for the ink drawn over it.
  function perform(act,t){
    const {p}=stand(act,lens.aspect),D=hull.userData,info={p,solid:false},outside=p.phase==='out'&&act.ship;
    if(outside){
      const c=outer(),q=p.ship;c.ship.position.set(0,q.lift,0);c.ship.rotation.set(.03,0,q.bank);
      dress(undefined,{from:act.old,to:act.id,front:q.front});c.animate(false,.42+.58*q.wake,0,0,1-q.wake);dress();renderer.clearDepth();renderer.render(yard,eye);
      info.glow=project([0,.5+q.lift,0],eye);info.size=1/q.dist;info.outside=true;return info;
    }
    const b=dock(),inner=p.s<BEATS.home&&p.phase==='in';b.group.visible=inner;D.dress(act.old,act.id,inner?p.front:9);D.moment(inner?p:null);
    if(inner){const g=models.get(act.id);b.hold(g||null);b.pose(p,t,act.id);info.solid=!!g;info.at=project(p.core.at,lens)}
    info.well=seat(null);info.see=at=>{const q=project(at,lens);v.set(...at);v.z+=2.605;q.k=1/max(.05,v.distanceTo(lens.position));q.ahead=q.z<1;return q};
    return info;
  }
  function draw(w,h,dpr,route,t,yaw,pitch,wear,layer='all',image=null,deck=null,mode='',held=null,act=null){
    const change=w!==width||h!==height||hull?.userData.top!==deck?.top;
    if(change||ratio!==dpr){
      renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false);
      ratio=dpr;
    }
    if(change){
      width=w;height=h;
      release(inside);inside.clear();
      lens.aspect=w/h;lens.updateProjectionMatrix();
      if(layer!=='outside'){
        port=set=null;hull=cabin(T,w,h,deck);hull.userData.top=deck.top;inside.add(hull);
      }
    }
    const view=window.RVRealm.checkpoint(route);
    if((change||route!==id||mode!==stationMode||(mode==='pause'&&view!==eyeFrame))&&layer!=='inside'){
      stationMode=mode;eyeFrame=view;
      release(outside);outside.clear();
      landmarkMesh=landmark(T,route,w/(h*.667));
      near=debris(route);
      // Place the station in the same angular frame as the gameplay sky.
      const {span}=window.RVRealm.pose(w,h,0);
      const framing=new T.Group(),Y=.174/(1.3025*span);
      framing.matrixAutoUpdate=false;
      framing.matrix.set(1,0,0,0, 0,1,-Y,2.605*Y, 0,0,1/span,2.605*(1-1/span), 0,0,0,1);
      // The shared frame already includes the surface, bay and gate.
      // Only add a separate landmark for routes without a world checkpoint.
      landmarkMesh.visible=!view;
      framing.add(landmarkMesh,near);
      outside.add(framing);
      if(image){

        cosmos=vault(window.RVRealm.horizon(image,route,w,h),span,route); outside.add(cosmos,satellite(-1,route),satellite(1,route));
        // Continuing the loose belt beside the hull gives nearby objects
        // a physical horizon as the pilot turns towards the side windows.
        for(const s of [-1,1]){
          const scatter=debris(route+'-side'+s);
          scatter.scale.setScalar(.61);
          scatter.position.set(-.61*s*2.605,-.04,2.605);
          scatter.rotation.y=s*Math.PI/2;
          outside.add(scatter);
        }
      }
      // An outer asteroid train crosses the zenith and continues aft.
      for(const [angle,elevation] of [[Math.PI,.37],[.09,1.46],[-1.29,.68],[2.52,.74]]){
        const arc=new T.Group(),belt=debris(route+'-side1');
        arc.position.z=2.605;arc.rotation.set(elevation,angle,0,'YXZ');
        belt.position.z=-2.605;belt.position.x=.048;arc.add(belt);outside.add(arc);
        arc.userData.orbit=angle;
      }
      id=route;
    }
    // Positive yaw is a rightward look. No camera translation or orbit.
    if(act)stand(act,w/h);else{lens.position.set(0,0,2.605);if(lens.fov!==42){lens.fov=42;lens.updateProjectionMatrix()}}
    if(!act||layer!=='inside')lens.rotation.set(-pitch*Math.PI/2,-yaw*Math.PI*.5,0,'YXZ');
    renderer.clear();
    if(layer!=='inside'){
      if(cosmos)cosmos.material.uniforms.clock.value=t;
      const a=window.RVRealm.pose(w,h,t,window.RVRealm.approach,id);
      if(id==='hexatron'||window.RVRealm.isGate(id)){
        const gate=landmarkMesh.children[0];
        gate.position.set((a.gx-w/2)*2/a.scale,(a.cy-a.gy)*2/a.scale,0);
        gate.scale.setScalar(a.size/a.scale*2.605/2.14);
        if(a.yaw!=null)gate.rotation.set(.041,-.09+a.yaw,.012-a.roll,'ZXY');
      }else landmarkMesh.rotation.z=-a.drift;
      near.position.set(.015*Math.sin(t*.27),.011*Math.sin(t*.32),0);
      for(const n of outside.children)if(n.userData.band)n.userData.band.rotation.z=-.13+.028*Math.sin(t*.12);
      for(const n of outside.children)if(n.userData.orbit!=null)n.rotation.y=n.userData.orbit+.042*Math.sin(t*.076+n.userData.orbit);
      renderer.render(outside,lens);
    }
    if(layer!=='outside'){
      renderer.clearDepth();
      hull.userData.update?.(t);hull.userData.cores?.(held);
      let info=null;
      if(act)info=perform(act,t);
      else{hull.userData.dress(wear?.from??wear?.to??null,wear?.to??null,wear?.front??9,wear?.k??1);hull.userData.moment(null);if(port)port.group.visible=false}
      if(!info?.outside)renderer.render(inside,lens);
      return info;
    }
  }
  // The cabin and its shaders, before the first time it is seen.
  async function warm(w,h,dpr,deck){
    await turn();if(!hull||w!==width||h!==height){renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false);ratio=dpr;width=w;height=h;release(inside);inside.clear();lens.aspect=w/h;lens.updateProjectionMatrix();const next=await cabin(T,w,h,deck,turn);if(w===width&&h===height&&!hull?.parent){port=null;hull=next;hull.userData.top=deck.top;inside.add(hull)}else release(next)}
    await turn();await renderer.compileAsync(inside,lens);await turn();
  }
  return {draw,warm,want,ready,lengths:{length:LENGTH,when},facing:(act,aspect)=>stand(act,aspect).view,has:id=>models.has(id),dispose(){gone=true;for(const g of models.values())g.traverse(o=>{o.geometry?.dispose();for(const x of[o.material].flat())if(x&&!x.userData.shared)x.dispose()});forgetMetals(renderer);release(inside);release(outside);renderer.dispose()}};
}

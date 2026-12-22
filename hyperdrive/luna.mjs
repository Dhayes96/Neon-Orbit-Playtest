import * as T from './vendor/three.module.min.js';

// Height and light are two channels of a single crater field, sculpted around
// the quarry. All maps are original procedural textures in local coordinates.
function lunarGround(highlands,relief) {
  // Concentrate vertices along the fracture and continue past the tangent of
  // the moon, instead of stretching a finite floor across the pilot's view.
  const axis=(list)=>{
    const result=[list[0]];
    for(let i=1;i<list.length;i+=2) {
      const a=result[result.length-1],b=list[i],n=list[i+1];
      for(let k=1;k<=n;k++)result.push(a+(b-a)*k/n);
    }
    return result;
  };
  const edge=axis([0,15,3,60,7,106,4,300,11,820,13,1450,6,3400,5,11800,9]);
  const xs=[...edge.slice(1).reverse().map(x=>-x),...edge];
  const zs=axis([-11800,-3700,14,-1120,9,-907,5,-665,8,42,19,225,30,770,33,1730,18,3600,9,11800,17]);
  const pos=[],idx=[],nx=xs.length;
  for(let j=0;j<zs.length;j++)for(let i=0;i<nx;i++){
    const x=xs[i],z=zs[j],d=Math.max(0,Math.hypot(x,z)-1220);
    pos.push(x,22-d*d/104000,z);
    if(i===0||j===0)continue;
    const a=j*nx+i,cx=Math.abs((x+xs[i-1])*.5);
    if((cx<15&&z>-665&&z<=42)||(cx<24&&z>-907&&z<=-665))continue;
    idx.push(a-nx-1,a-1,a,a-nx-1,a,a-nx);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setIndex(idx);
  const mat=new T.ShaderMaterial({
    uniforms:{albedo:{value:highlands},relief:{value:relief}},
    vertexShader:`
      uniform sampler2D relief;
      varying vec2 coord; varying vec3 rockPosition;
      varying float distanceToEye;
      void main(){
        vec3 p=position;
        coord=(p.xz+vec2(1024.,1030.))/vec2(2048.,2816.);
        p.y+=112.*(texture2D(relief,coord).r-.5);
        p.y+=smoothstep(12.,39.,abs(p.x))*(1.-smoothstep(39.,94.,abs(p.x)))*1.4;
        rockPosition=p;
        vec4 q=modelViewMatrix*vec4(p,1.);
        distanceToEye=length(q.xyz);
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`
      uniform sampler2D albedo;
      varying vec2 coord; varying vec3 rockPosition;
      varying float distanceToEye;
      void main(){
        // Preserve the scale of the craters beyond the station. A curved
        // remap would pinch the ground into stripes on the central axis.
        vec2 farUV=coord+vec2(.39,.37);
        float border=1.-smoothstep(-.055,.042,coord.y);
        vec3 light=mix(texture2D(albedo,coord).rgb,texture2D(albedo,farUV).rgb,border);
        vec3 rock=texture2D(albedo,coord*vec2(17.,23.)+vec2(.34,.25)).rgb;
        light+=min(1.,350./distanceToEye)*(rock-.39)*.49;
        vec3 n=abs(normalize(cross(dFdx(rockPosition),dFdy(rockPosition))));
        vec3 detail=texture2D(albedo,rockPosition.zy*vec2(.008,.008)+.246).rgb;
        float wall=smoothstep(.13,.78,n.x)*(1.-smoothstep(10.,24.,rockPosition.y));
        light=mix(light,detail*vec3(.83,.76,.72)+vec3(.104,.046,.016),wall*.92);
        float mist=smoothstep(860.,6500.,distanceToEye);
        light+=vec3(.12,.21,.32)*smoothstep(4650.,7700.,distanceToEye);
        vec3 color=mix(light,vec3(.68,.785,.97),mist*.92);
        gl_FragColor=vec4(color,1.);
      }`
  });
  return new T.Mesh(geo,mat);
}

function world(map,x,y,z,r,atmosphere){
  const mat=new T.ShaderMaterial({
    uniforms:{albedo:{value:map},gas:{value:atmosphere}},
    vertexShader:`
      varying vec3 n; varying vec3 v; varying vec2 coord;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        coord=uv;
        v=cameraPosition-p.xyz;
        n=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D albedo;
      uniform float gas;
      varying vec3 n; varying vec3 v; varying vec2 coord;
      void main(){
        vec3 a=normalize(n);
        float light=dot(a,normalize(vec3(.87,.31,-.35)));
        float view=max(0.,dot(a,normalize(v)));
        float rim=pow(1.-view,3.);
        vec3 reflectance=texture2D(albedo,coord).rgb;
        if(gas>.5){
          float t=coord.y+.004*sin(74.*coord.x+7.*sin(93.*coord.y))+.003*reflectance.r;
          float belt=smoothstep(.14,.80,sin(77.*t)+.28*sin(218.*t));
          float bands=.085*sin(77.*t)+.033*cos(263.*t)+.031*sin(148.*t)+.021*sin(483.*t);
          reflectance=reflectance*.78+vec3(.165,.173,.19)+bands;
          reflectance*=mix(vec3(.96,1.,1.06),vec3(1.10,.88,.73),belt);
        }
        reflectance=max(vec3(.05),1.24*reflectance-.146);
        float sun=pow(max(0.,light+.175),.64);
        vec3 shade=vec3(.046,.073,.114)+reflectance*vec3(.056,.062,.071);
        vec3 day=reflectance*vec3(1.14,1.08,1.07);
        vec3 ink=mix(shade,day,min(1.,sun));
        ink+=vec3(.47,.68,.97)*rim*(.21+.63*gas)*(.4+sun*.6);
        gl_FragColor=vec4(ink,1.);
      }`
  });
  const body=new T.Mesh(new T.SphereGeometry(r,atmosphere?80:32,atmosphere?46:20),mat);
  body.position.set(x,y,z); body.rotation.z=-.18;
  return body;
}

// The backdrop and the atmosphere are closed spheres. The latter sits just
// outside the ground to scatter light from the lunar limb onto the sky.
export function sky(){
  return new T.Mesh(new T.SphereGeometry(20400,48,30),new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,
    vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec3 d;
      void main(){
        vec3 p=normalize(d);
        float band=abs(p.y-p.x*.56-.084*cos(p.z*4.));
        float dust=.55+.27*sin(63.*p.x+37.*p.y)+.17*cos(117.*p.y-43.*p.z);
        vec3 a=p*27.;
        float lane=abs(.39*p.y-.76*p.x+.56*p.z+.067*sin(p.x*14.+p.z*5.));
        float cloud=.60+.22*sin(a.x+2.4*cos(a.y))+ .16*cos(a.z*3.1+a.y*2.1)+.13*sin(a.y*7.-a.z*12.);
        vec3 starlight=vec3(.015,.022,.048)+dust*vec3(.053,.065,.1)*exp(-band*12.);
        starlight+=mix(vec3(.105,.081,.183),vec3(.032,.138,.22),smoothstep(.06,.17,lane))*exp(-lane*11.)*cloud*cloud;
        gl_FragColor=vec4(starlight,1.);
      }`
  }));
}

export function stars(rand,clock){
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

export function rocks(rand){
  const geo=new T.IcosahedronGeometry(1,3),pos=geo.attributes.position;
  const colors=[],a=new T.Vector3();
  for(let i=0;i<pos.count;i++){
    a.fromBufferAttribute(pos,i);
    const v=.92+.128*Math.sin(4.17*a.x+3.6*a.y)*Math.sin(5.47*a.z)+.058*Math.sin(a.y*22+a.z*7);
    pos.setXYZ(i,a.x*v,a.y*v*.83,a.z*v);
    const k=.16+rand()*.19;
    colors.push(k,k,k*1.11);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const group=new T.InstancedMesh(geo,new T.MeshLambertMaterial({vertexColors:true,fog:false}),14);
  const o=new T.Object3D(),orbit=[];
  for(let i=0;i<14;i++){
    const a=i*2.4,b=760+rand()*1400;
    orbit.push([Math.cos(a)*b,370+rand()*690,500+Math.sin(a)*b,4+rand()**2*29]);
  }
  orbit[0]=[221,478,304,10.8];orbit[1]=[-199,587,48,21];
  orbit[2]=[357,427,-1098,15];orbit[3]=[-287,303,-1450,20];
  orbit[4]=[183,334,-1722,9.6];orbit[5]=[-101,420,-1371,8];
  return [group,t=>{
    for(let i=0;i<orbit.length;i++){
      const [x,y,z,r]=orbit[i],w=i*.47+.019*t;
      o.position.set(x+18*Math.sin(w),y+12*Math.cos(w),z+6*Math.cos(w*1.2));
      o.rotation.set(i+w,w*.56,1.8*i);
      o.scale.setScalar(r);o.updateMatrix();group.setMatrixAt(i,o.matrix);
    }
    group.instanceMatrix.needsUpdate=true;
  }];
}

export function createLuna(root){
  const load=new T.TextureLoader();
  const texture=(name,wrap=T.MirroredRepeatWrapping)=>{
    const map=load.load(new URL('./luna-'+name+'.webp',import.meta.url).href);
    map.flipY=false;map.wrapS=map.wrapT=wrap;return map;
  };
  const highlands=texture('highlands'),relief=texture('relief'),bands=texture('bands',T.RepeatWrapping);
  highlands.anisotropy=2;bands.flipY=true;
  const moon=lunarGround(highlands,relief);
  const giant=world(bands,-2250,137,-8200,2015,1);
  const other=world(highlands,628,741,-6450,133,0);
  let seed=273541;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const [debris,spin]=rocks(rand),clock={value:0},dome=sky(),points=stars(rand,clock);
  dome.renderOrder=5;
  root.add(dome,points,moon,giant,other,debris);
  return (travel,time,reduced,lift)=>{
    const t=reduced?0:time;
    clock.value=t;giant.rotation.y=.64+.0031*t;other.rotation.y=.15-.003*t;
    // Once down the shaft the quarry is opaque on all sides.
    moon.visible=travel<0||travel>680&&lift>.09;
    dome.visible=giant.visible=other.visible=points.visible=debris.visible=travel<687||lift>.01;
    spin(t);
  };
}

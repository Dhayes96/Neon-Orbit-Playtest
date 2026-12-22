// Sectors seen through the Iris canopy. Bake the key light and planet bounce
// into the flat metal facets at assembly time. No per-part nodes or shadow maps.
const TAU = Math.PI * 2;
function randomSequence(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function foundry(T, relay, gate=false) {
  const v = (x,y,z) => new T.Vector3(x,y,z);
  const p = [], c = [], indices = [];
  const normal = new T.Vector3(), point = new T.Vector3();
  const key = (gate?v(-.47,1,.24):v(-1,.6,relay?-.45:.04)).normalize();
  const bounce = v(.15,.4,1).normalize();
  const flare = key.clone().add(v(0,0,1)).normalize();
  const edge = v(.7,.2,-.45).normalize();
  const shapes = new Map(), colors = new Map();
  const cube = new T.BoxGeometry(1,1,1);
  const inv = new T.Matrix3(), xf = new T.Matrix4();
  const frame = new T.Matrix4();
  function place(shape,local,paint,lit) {
    xf.multiplyMatrices(frame,local);
    inv.getNormalMatrix(xf);
    if (!colors.has(paint)) colors.set(paint,new T.Color(paint));
    const metal = colors.get(paint);
    const base = p.length / 3;
    const { position, normal:n } = shape.attributes;
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position,i).applyMatrix4(xf);
      p.push(point.x,point.y,point.z);
      if (lit) { c.push(metal.r,metal.g,metal.b); continue; }
      // Four vertices share a face on box-shaped parts.
      if (shape===cube && (i&3)) {
        const j=c.length;
        c.push(c[j-3],c[j-2],c[j-1]);
        continue;
      }
      normal.fromBufferAttribute(n,i).applyMatrix3(inv).normalize();
      const sun = Math.max(0,normal.dot(key));
      const fill = Math.max(0,normal.dot(bounce));
      const rim = Math.max(0,normal.dot(edge));
      const spec = Math.pow(Math.max(0,normal.dot(flare)),19)*.54;
      if(gate){
        const l=.017+sun*1.37+fill*.087+rim*.3;
        c.push(metal.r*l+spec*1.11,metal.g*(l+.029)+spec,metal.b*(l+.066)+spec*.82);
      } else if (relay) {
        const glow = Math.max(0,1.0 - point.length()*4.85);
        c.push(metal.r*(.034 + sun*1.34 + fill*.077 + rim*.37) + spec + .10*glow,
               metal.g*(.023 + sun*.77 + fill*.049 + rim*.14) + spec*.63 + .025*glow,
               metal.b*(.050 + sun*.56 + fill*.14 + rim*.35) + spec*.62 + .27*glow);
      } else {
        const l = .009 + sun*1.46 + fill*.052 + rim*.20;
        c.push(metal.r*l + spec, metal.g*l + spec, metal.b*l + spec);
      }
    }
    for (const i of shape.index.array) indices.push(base+i);
  }
  const scale = v(0,0,0), up = v(0,1,0), q = new T.Quaternion(), m = new T.Matrix4();
  function box(x,y,z,w,h,d,col,lit=false) {
    place(cube,m.makeScale(w,h,d).setPosition(x,y,z),col,lit);
  }
  function beam(a,b,w,col,lit=false) {
    const dir=b.clone().sub(a), length=dir.length();
    q.setFromUnitVectors(up,dir.normalize());
    place(cube,m.compose(a.clone().lerp(b,.5),q,scale.set(w,length,w)),col,lit);
  }
  function drum(y,r,h,r2,col,lit=false) {
    const k=r2/r;
    if (!shapes.has(k)) shapes.set(k,new T.CylinderGeometry(k,1,1,32));
    place(shapes.get(k),m.makeScale(r,h,r).setPosition(0,y,0),col,lit);
  }
  function finish() {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    g.setIndex(indices);
    return new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true}));
  }
  // Fully closed, ridged plate with independently positioned tip and root.
  // Each half uses its own face normals for the two opposing highlights.
  function blade(y0,y1,x0,x1,w0,w1,z,h,col) {
    const shape=shapes.get('facet') || new T.BoxGeometry();
    shapes.set('facet',shape);
    const pos=shape.attributes.position;
    for(const side of [-1,1]){
      for(let i=0;i<pos.count;i++){
        const root=cube.attributes.position.getY(i)<0;
        const edge=cube.attributes.position.getX(i)*side>0;
        const top=cube.attributes.position.getZ(i)>0;
        pos.setXYZ(i,(root?x0:x1)+(edge?side*.5*(root?w0:w1):0),
          root?y0:y1,z+(top?(edge ? .34 : 1)*h:0));
      }
      shape.computeVertexNormals();
      place(shape,m.identity(),col,false);
    }
  }
  return {v,frame,box,beam,drum,blade,finish};
}

function miningRing(T) {
  const {v,frame,box,beam,finish}=foundry(T,false);
  const random=randomSequence(752);
  // Only build the visible arc. The far side disappears behind the lunar limb.
  const orbital = new T.Matrix4().makeRotationZ(.302)
    .multiply(new T.Matrix4().makeTranslation(1.55,-.276,-1.2))
    .multiply(new T.Matrix4().makeRotationX(-.03));
  const radius=2.30, step=.033, width=radius*step;
  const iron=0x333748, steel=0xc8d6df, dark=0x161b2b, gold=0xff9d43;
  for (let i=0; i<91; i++) {
    const a = i*step - .46;
    const x = -radius*Math.cos(a), z=radius*Math.sin(a);
    frame.multiplyMatrices(orbital,new T.Matrix4().makeRotationY(a-Math.PI/2).setPosition(x,0,z));
    box(0,0,0,width*1.02,.021,.044,iron);
    box(0,-.002,.024,width*.86,.032,.007,dark);
    box(0,0,.028,width*.69,.009,.005,i%3?iron:dark);
    for(const side of [-1,1]){
      box(0,side*.019,.025,width*1.04,.003,.006,steel);
      box(0,side*.018,-.017,width*1.04,.003,.003,steel);
      box(-.032,side*.016,0,.006,.013,.05,iron);
    }
    box(.010,.014,0,.026,.016,.027,i%3?steel:iron);
    box(-.013,.013,-.006,.012,.026,.019,i%2?iron:steel);
    box(-.006,.020,.022,.002,.004,.005,0xe8f5ff,true);
    box(.017,-.002,.032,.004+random()*.008,.0028,.002,i%5?gold:0xdaefff,true);
    beam(v(-.032,-.018,.031),v(.044,.019,.031),.0016,0x536274);
    box(-.018,.005,.031,.017,.008,.003,dark);
    box(-.019,.004,.033,.008,.0025,.002,i%4?0x7ba2ae:gold,true);
    if (i%3===1) {
      const h=.042+random()*.048;
      box(.021,.012,0,.020,.040,.05,steel);
      box(.021,.025,0,.010,h,.025,iron);
      box(.021,h*.6,0,.006,h*.36,.009,steel);
      box(.021,h*.8,0,.004,.004,.005,gold,true);
      box(.02,-.036,-.02,.009,.035,.007,steel);
      box(.02,-.057,-.02,.003,.011,.003,steel);
    }
    if (i%8===0 || i===33) {
      box(0,0,0,.047,.051,.054,iron);
      box(0,.027,0,.027,.018,.032,steel);
      box(0,.048,0,.017,.038,.018,iron);
      box(0,.084,0,.006,.062,.007,steel);
      box(0,.120,0,.0027,.041,.0027,steel);
      box(0,.141,0,.003,.003,.004,gold,true);
      for (const side of [-1,1]) beam(v(side*.035,.018,0),v(0,.069,0),.0032,steel);
      box(0,-.006,.029,.020,.003,.003,0xff933e,true);
    }
  }
  return finish();
}

function ghostRelay(T) {
  const {v,frame,box,beam,drum,finish}=foundry(T,true);
  const random=randomSequence(201);
  const hull=0x564963, steel=0xa695ad, iron=0x322f40, black=0x221f30;
  const amber=0xffa42e, lilac=0xe6bbff;
  const tilt=new T.Matrix4().makeRotationZ(-.31)
    .multiply(new T.Matrix4().makeRotationX(.31)).setPosition(-.012,-.046,0);
  frame.copy(tilt);
  // Tapered transmitter hull, telescope collars and the suspended feed.
  drum(.03,.127,.76,.089,hull);
  drum(.041,.159,.126,.142,iron);
  drum(.002,.173,.054,.173,hull);
  drum(.085,.174,.048,.086,steel);
  drum(-.061,.096,.075,.169,steel);
  drum(.274,.085,.19,.075,black);
  drum(.44,.084,.166,.058,hull);
  drum(.58,.035,.13,.035,iron);
  drum(.625,.082,.035,.082,steel);
  drum(.652,.062,.051,.052,hull);
  drum(.623,.084,.009,.084,lilac,true);
  drum(.722,.016,.15,.009,hull);
  drum(.826,.006,.102,.003,steel);
  drum(.879,.004,.012,.004,amber,true);
  drum(-.37,.112,.20,.076,iron);
  drum(-.517,.076,.124,.049,steel);
  drum(-.632,.052,.19,.018,hull);
  drum(-.769,.017,.17,.015,black);
  drum(-.893,.007,.19,.003,iron);
  for (const [y,r] of [[-.54,.078],[-.37,.11],[-.234,.126],[-.145,.14],[.068,.173],[.24,.122],[.32,.11],[.418,.103],[.505,.075]]) {
    drum(y,r,.019,r,black);
    drum(y+.010,r,.004,r,steel);
  }
  for (const y of [.007,.023,.239]) drum(y,.174-Math.max(0,y-.026)*.24,.006,.174-Math.max(0,y-.026)*.24,0xc492ff,true);
  const delta=TAU/64, radius=.613, interval=radius*delta;
  for (let i=0; i<64; i++) {
    frame.multiplyMatrices(tilt,new T.Matrix4().makeRotationY(i*delta));
    for (const sign of [-1,1]) {
      box(0,.031*sign,radius,interval*1.06,.009,.047,steel);
      box(0,.017*sign,.491,.052,.006,.01,hull);
      box(0,.019*sign,.498,.05,.003,.006,steel);
    }
    box(0,0,radius,interval*.925,.067,.093,i%3?hull:iron);
    box(0,0,.681,interval*.82,.038,.015,black);
    box(0,.041,radius,interval*.74,.014,.073,i%2?iron:hull);
    box(0,.053,.637,interval*.64,.012,.035,i%5?black:steel);
    box(0,-.007,.69,interval*.5,.003,.002,i%5?0xb66d28:lilac,true);
    if (i%4===0) {
      box(0,.071,radius,.028,.029,.09,steel);
      box(0,.068,.656,.039,.032,.038,iron);
      box(0,0,.705,.052,.058,.095,black);
      box(0,0,.755,.018,.044,.014,amber,true);
      box(0,-.010,.74,.047,.084,.036,iron);
      box(0,0,.302,.012,.014,.401,iron);
      box(0,0,.567,.043,.031,.119,hull);
      if (i%8===0) {
        for(const s of [-1,1]) {
          beam(v(0,.07*s,.136),v(0,.034*s,.588),.018,hull);
          beam(v(0,.27*s,.093),v(0,.039*s,.617),.0075,steel);
          beam(v(.033,.228*s,.119),v(0,.031*s,.60),.006,iron);
          beam(v(0,.084*s,.13),v(0,.38*s,.114),.011,black);
        }
        box(0,.035,.595,.079,.073,.144,iron);
        box(0,.070,.535,.059,.038,.049,steel);
        box(0,.022,.739,.034,.026,.021,amber,true);
        box(0,-.021,.466,.028,.018,.116,steel);
        if(i%16===0){
          beam(v(0,.054,.544),v(0,.237,.586),.007,black);
          beam(v(0,-.052,.55),v(0,-.166,.611),.0085,steel);
        }
        box(0,.109,.539,.008,.080,.012,hull);
        box(0,.153,.54,.009,.013,.008,i%16?amber:lilac,true);
      }
    }
    if (i%4===2) {
      box(0,.128,.12,.016,.25,.027,iron);
      box(0,.233,.129,.015,.010,.021,lilac,true);
      box(0,-.418,.086,.016,.017,.018,i%3?amber:steel,true);
      if(i%8===2) {
        beam(v(0,-.165,.128),v(0,-.717,.073),.012,iron);
        beam(v(0,-.712,.073),v(0,-.823,.01),.009,black);
        beam(v(.003,.251,.122),v(.003,.419,.088),.003,steel);
      }
      box(0,.303,.103,.011,.166,.007,steel);
      box(0,-.283,.107,.014,.33,.017,hull);
      box(0,.022,.176,.022,.021,.005,i%3?lilac:amber,true);
      if (i%16===2) {
        const top=.708+random()*.078;
        box(0,(top+.636)*.5,.054,.010,top-.636,.009,hull);
        box(0,top,.054,.006,.012,.006,lilac,true);
      }
    }
    if (i===15 || i===47) {
      box(0,.037,.754,.064,.071,.164,iron);
      box(0,.037,.89,.012,.016,.28,hull);
      for(let j=0;j<6;j++){
        box(0,.038,.828+j*.036,.014,.091-j*.009,.010,black);
        box(0,.059,.828+j*.036,.018,.008,.006,steel);
      }
      box(0,.037,1.024,.013,.014,.013,amber,true);
    }
  }
  return finish();
}


// A single small, tileable field provides the inclusions inside every facet.
// Different ray directions sample the material along different crystal axes.
function inclusions(T) {
  const n=128, field=new Float32Array(n*n), random=randomSequence(7101);
  for(let grid=4;grid<=n;grid*=2) {
    const layer=Float32Array.from({length:grid*grid},random);
    const f=(x,y)=>layer[(y%grid)*grid+(x%grid)];
    const s=t=>t*t*(3-2*t), w=Math.pow(4/grid,.72);
    for(let y=0;y<n;y++) {
      const j=Math.floor(y*grid/n),v=s(y*grid/n-j);
      for(let x=0;x<n;x++) {
        const i=Math.floor(x*grid/n),u=s(x*grid/n-i);
        const a=f(i,j)*(1-u)+f(i+1,j)*u, b=f(i,j+1)*(1-u)+f(i+1,j+1)*u;
        field[y*n+x]+=w*((1-v)*a+v*b-.5);
      }
    }
  }
  const tex=new T.DataTexture(Uint8Array.from(field,x=>Math.max(0,Math.min(255,128+206*x))),n,n,T.RedFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

function glass(T) {
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const random=randomSequence(336), pts=[], uv=[], info=[];
  const project=(x,y,z)=>v((x-597)/198*(1-z/2.605),(262-y)/198*(1-z/2.605),z);
  function crystal(x0,y0,x1,y1,r,z,brightness,lean=0) {
    const base=project(x0,y0,z), tip=project(x1,y1,z+lean);
    const spine=tip.clone().sub(base).normalize();
    const a=spine.clone().cross(v(0,0,1)).normalize();
    const b=spine.clone().cross(a).normalize();
    const rotation=random()*TAU;
    const sides=6, start=[], end=[], fraction=.65+random()*.11;
    for(let i=0;i<sides;i++) {
      const t=rotation+i*TAU/sides;
      const radial=a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b,Math.sin(t)).multiplyScalar(r/198*(1-z/2.605));
      start.push(base.clone().addScaledVector(radial,.87));
      end.push(base.clone().lerp(tip,fraction).add(radial));
    }
    for(let i=0;i<sides;i++) {
      const j=(i+1)%sides;
      const seed=random();
      function add(pt,u,t,cap) {
        pts.push(pt.x,pt.y,pt.z);
        uv.push(u,t);
        info.push(seed,brightness,cap);
      }
      add(start[i],0,0,0);add(start[j],1,0,0);add(end[i],0,1,0);
      add(end[i],0,1,0);add(start[j],1,0,0);add(end[j],1,1,0);
      add(end[i],0,0,1);add(end[j],1,0,1);add(tip,.5,1,1);
    }
  }
  // Crystals are rooted at varying depths. Leave the stellar nursery and
  // dark satellite exposed just to the right of the central shard.
  crystal(34,474,67,238,49,-.61,.46);
  crystal(47,440,315,171,80,-.39,.52,-.03);
  crystal(112,474,336,275,42,-.26,.49);
  crystal(115,481,140,362,26,-.09,.55);
  crystal(1046,477,977,176,53,-.62,.46);
  crystal(991,502,1095,243,39,-.42,.55);
  crystal(1074,494,1126,257,29,-.24,.43);
  crystal(1031,504,920,247,58,-.09,.48);
  crystal(996,482,865,274,29,-.02,.43);
  crystal(528,530,513,327,21,-.27,.87);
  crystal(501,487,454,240,38,-.18,1,.20);
  crystal(471,490,580,139,49,.026,1.05,-.13);
  crystal(498,488,650,275,35,.11,1.03,-.06);
  crystal(552,484,654,367,24,.25,.96);
  crystal(495,479,424,347,24,.30,1.08,.063);
  crystal(479,458,392,381,20,.321,1.08);
  crystal(517,552,393,416,21,.324,.94);
  crystal(571,479,627,395,15,.29,.92);
  crystal(485,508,519,370,30,.349,1.05);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('facet',new T.Float32BufferAttribute(info,3));
  geo.computeVertexNormals();
  const mat=new T.ShaderMaterial({
    uniforms:{map:{value:inclusions(T)}},
    vertexShader:`
      attribute vec3 facet;
      varying vec3 data,ray,n;
      varying vec2 st;
      void main(){
        data=facet;
        st=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        ray=-p.xyz;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D map;
      varying vec3 data,ray,n;
      varying vec2 st;
      void main(){
        vec3 normal=normalize(n);
        vec3 refl=reflect(-normalize(ray),normal);
        float seed=data.x, cap=data.z;
        vec2 p=st+seed*8.+refl.xy*.33;
        float cut=texture2D(map,p*vec2(.65,1.)).r;
        float cloud=texture2D(map,p*vec2(.8,1.4)+.18*cut).r;
        float vein=texture2D(map,p*vec2(3.8,.41)-.07*cloud).r;
        float haze=texture2D(map,p*vec2(.54,1.36)+vec2(.67*st.y,.65*st.x)).r;
        float edge=min(st.x,1.-st.x)-.5*cap*st.y;
        float facetEdge=1.-smoothstep(0.,.018,min(edge,mix(1.-st.y,st.y,cap)));
        float band=pow(max(0.,1.-abs(.66+cut*.2-st.x)*2.4),3.);
        float sparkle=pow(max(0.,dot(refl,normalize(vec3(-.85,.4,-.26)))),14.);
        float key=max(0.,dot(normal,normalize(vec3(-.7,.2,.6))));
        float light=.14+key*.58+.12*cap+.17*sin(seed*32.);
        float frost=.42*cut+.52*cloud+.45*vein+.32*haze;
        float fissure=pow(max(0.,1.-abs(haze-.51)*13.),4.);
        vec3 rgb=mix(vec3(.02,.10,.16),vec3(.19,.80,.94),
            light*(frost-.08)+band*.11+sparkle*.27);
        rgb+=vec3(.10,.26,.36)*pow(1.-edge,7.)*(vein+.10);
        rgb+=vec3(.13,.28,.32)*(facetEdge+.21*fissure);
        rgb+=vec3(.03,.04,.13)*cloud;
        rgb+=vec3(.04,.13,-.06)*smoothstep(.48,.88,haze)*key;
        rgb*=.87+.24*texture2D(map,p*vec2(3.6,4.1)).r;
        rgb*=data.y*(.51+.49*smoothstep(.05,.78,st.y+.66*cap));
        gl_FragColor=vec4(pow(clamp(rgb,.005,1.),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`
  });
  mat.addEventListener('dispose',()=>mat.uniforms.map.value.dispose());
  return new T.Mesh(geo,mat);
}

// Hexatron's flight gate. Local +Y is outward along each of the six faces.
// The same contiguous indexed mesh also supplies the distant arena sprites.
export function hexGate(T) {
  const {v,frame,box,beam,finish}=foundry(T,false,true);
  const rnd=randomSequence(84020);
  const silver=0xb7cbd7,tungsten=0x516479,plate=0x8498a4,shadow=0x122232,
    iron=0x35414d,copper=0xc08748,lamp=0xffac4b,arc=0x59ffea,ice=0xc2fcff;
  const R=.465, face=.8660254038*R;
  for(let i=0;i<6;i++){
    const a=i*TAU/6, out=new T.Matrix4().makeRotationZ(a-Math.PI*.5+Math.PI/6);
    frame.copy(out);
    // Back channel, open lattice, inset girders and the main cladding courses.
    box(0,face-.018,-.071,R*1.01,.034,.026,shadow);
    box(0,face-.028,-.083,R,.006,.013,plate);
    box(0,face-.029,-.052,R*.974,.004,.009,arc,true);
    box(0,face,.006,R*1.02,.066,.056,tungsten);
    box(0,face-.022,.043,R,.020,.027,shadow);
    box(0,face-.021,.058,R,.004,.004,arc,true);
    box(0,face+.027,.043,R*1.024,.004,.009,plate);
    box(0,face-.044,.013,R*.806,.009,.041,tungsten);
    box(0,face-.047,.033,R*.81,.004,.012,arc,true);
    box(0,face+.060,.016,R*.855,.006,.009,plate);
    box(0,face+.066,.016,R*.85,.004,.005,iron);
    for(let j=0;j<12;j++){
      const gap=R/12,x=(j-5.5)*gap;
      const mat=rnd()>.46?plate:iron;
      box(x,face,.045,gap*.95,.035,.021,mat);
      box(x,face-.002,.057,gap*.68,.014,.006,shadow);
      box(x,face-.002,.061,gap*.38,.0028,.001,j%3?ice:lamp,true);
      box(x,face-.025,.035,gap*.90,.012,.026,iron);
      box(x,face+.027,-.005,gap*.9,.021,.06,j%4?mat:silver);
      const slope=j%2?1:-1;
      beam(v(x-.5*gap,face-.025,-.062),v(x+.5*gap,face-.025,-.024),.005,plate);
      beam(v(x-.5*gap,face+.048-.013*slope,.016),v(x+.5*gap,face+.048+.013*slope,.016),.004,tungsten);
      if(j%2)box(x,face+.005,-.035,.013,.042,.06,iron);
      if(j===1||j===10) {
        box(x,face+.040,-.010,.019,.037,.084,silver);
        box(x,face+.061,-.019,.018,.009,.038,shadow);
        box(x,face+.072,-.019,.007,.037,.016,plate);
        box(x,face+.096,-.019,.002,.014,.003,lamp,true);
      }
    }
    // Midpoint antenna spines and two maintenance tines pointing into the bore.
    box(0,face+.009,.004,.082,.107,.112,iron);
    box(0,face+.035,.051,.063,.058,.031,copper);
    box(0,face+.025,.067,.033,.064,.012,shadow);
    box(0,face+.031,.078,.012,.030,.009,ice,true);
    for(const s of [-1,1]){
      box(.028*s,face+.021,0,.015,.087,.149,plate);
      box(.025*s,face-.024,.054,.009,.059,.030,iron);
      box(.025*s,face-.049,.065,.008,.031,.011,arc,true);
      beam(v(.084*s,face+.035,0),v(0,face+.122,0),.006,tungsten);
      beam(v(.066*s,face+.066,.019),v(.020*s,face+.108,0),.005,plate);
      for(let j=0;j<4;j++)box(.052*s,face+.009+j*.007,.030,.030,.003,.061,shadow);
    }
    box(0,face+.085,0,.022,.053,.029,plate);
    box(0,face+.116,0,.010,.063,.014,iron);
    box(0,face+.143,0,.003,.071,.005,silver);
    box(0,face+.178,0,.004,.008,.007,lamp,true);
    // Wing-mounted couplers on the junction between adjacent faces.
    frame.makeRotationZ(a-Math.PI*.5);
    box(0,R,-.013,.096,.091,.153,iron);
    box(0,R-.023,.077,.064,.028,.040,shadow);
    box(0,R-.019,.099,.038,.004,.005,lamp,true);
    box(0,R+.022,.061,.056,.052,.043,plate);
    box(0,R+.047,.039,.105,.047,.043,shadow);
    box(0,R+.058,.066,.053,.006,.007,lamp,true);
    for(const s of [-1,1]){
      box(.040*s,R-.008,.031,.014,.073,.094,tungsten);
      box(.039*s,R+.012,.083,.009,.041,.013,copper);
      box(.021*s,R+.017,.088,.010,.026,.009,lamp,true);
      box(.028*s,R+.046,-.019,.022,.052,.105,plate);
      box(.028*s,R+.034,-.070,.025,.063,.012,iron);
      box(.028*s,R+.043,-.079,.014,.029,.005,arc,true);
    }
    if(i===0||i===3) {
      box(0,R+.098,0,.016,.182,.012,plate);
      box(0,R+.117,0,.009,.280,.009,shadow);
      box(0,R+.262,0,.009,.015,.007,lamp,true);
      for(const s of [-1,1]) {
        beam(v(.028*s,R+.044,0),v(0,R+.179,0),.006,iron);
        for(let j=0;j<3;j++){
          box(s*.047,R+.119+j*.031,0,.065,.025,.006,tungsten);
          box(s*.048,R+.119+j*.031,.004,.058,.023,.002,0x32537a);
          box(s*.048,R+.119+j*.031,.006,.004,.022,.002,plate);
        }
      }
    }
  }
  return finish();
}

// Gate work is baked once for the scoring canvas, and fused into one opaque
// mesh when seen from the seat. All distances use the Warforge camera units.
function buildGate(T,id) {
  const {v,frame,box,beam,blade,finish}=foundry(T,false,true);
  const random=randomSequence(12774);
  const steel=0x98aabe,carbon=0x182036,iron=0x495264,black=0x0e1021;
  const brass=0xcd894e,ice=0xe8fcff;
  // Point the local +Y axis away from the center.
  const radial=(phase)=>frame.makeRotationZ(phase*TAU);
  const line=(x0,y0,x1,y1,z,d,color,lit=false)=>beam(v(x0,y0,z),v(x1,y1,z),d,color,lit);
  // Armored rectangular raceway, with a second inset rail at the back.
  function raceway(n,r,depth,paint,lamp,step=0){
    const w=2*Math.tan(Math.PI/n);
    for(let i=0;i<n;i++){
      radial((i+step)/n);
      box(0,r,depth,w*(r+.024),.049,.069,paint);
      box(0,r-.027,depth+.024,w*r,.018,.036,carbon);
      box(0,r-.027,depth+.044,w*(r-.027),.005,.004,lamp,true);
      box(0,r+.021,depth+.036,w*(r+.023),.004,.006,steel);
      box(0,r-.011,depth-.07,w*r,.020,.021,iron);
      box(0,r-.021,depth-.069,w*(r-.021),.004,.018,lamp,true);
    }
  }
  function modules(length,count,r,z,paint,lit){
    const w=length/count;
    for(let j=0;j<count;j++){
      const x=(j-(count-1)*.5)*w, h=.034+random()*.012;
      box(x,r,z,w*.96,h,.026,random()<.33?iron:paint);
      box(x,r-.004,z+.014,w*.69,.016,.005,black);
      box(x,r-.005,z+.017,w*(.24+random()*.35),.003,.004,j%5?lit:ice,true);
      if(j%3===1){
        box(x,r+.025,z-.025,w*.36,.026,.083,steel);
        box(x,r+.039,z-.028,w*.22,.006,.038,carbon);
      }
      const slope=j%2?1:-1;
      line(x-w*.5,r+.046+slope*.015,x+w*.5,r+.046-slope*.015,z-.032,.004,steel);
      box(x,r+.062,z-.032,w*1.014,.005,.011,paint);
    }
  }
  if(id==='triarch'){
    // Triarch: a triangular accelerator truss. Paired copper sabres guard
    // the long track on each edge, with three independent razor tips.
    const red=0xff3455,gold=0xffd67d,oxblood=0x852a3b;
    for(let i=0;i<3;i++){
      radial((i+.5)/3);
      box(0,.313,-.012,1.093,.067,.082,oxblood);
      box(0,.286,.032,.992,.017,.028,black);
      box(0,.286,.048,.985,.006,.006,red,true);
      box(0,.253,.010,.799,.011,.019,iron);
      box(0,.254,.022,.795,.004,.005,gold,true);
      box(0,.294,-.095,.997,.029,.021,iron);
      box(0,.283,-.082,.978,.004,.007,red,true);
      modules(.85,20,.321,.038,brass,gold);
      for(const s of [-1,1]){
        for(let k=0;k<6;k++){
          const x=s*(.037+k*.067);
          line(x,.252,x+s*.041,.29,.009,.005,brass);
          beam(v(x,.317,-.039),v(x+s*.056,.296,-.094),.008,iron);
        }
        blade(.274,.307,s*.31,s*.033,.039,.006,.058,.025,steel);
        blade(.273,.294,s*.31,s*.033,.027,.001,.073,.016,oxblood);
        line(.259*s,.276,.033*s,.289,.092,.005,red,true);
        line(.082*s,.378,.173*s,.312,.031,.01,iron);
      }
      box(0,.32,.027,.075,.125,.109,carbon);
      box(0,.32,.088,.039,.082,.024,oxblood);
      box(0,.319,.104,.009,.055,.014,gold,true);
      radial(i/3);
      // Long socket nose and canted fins on either side of its hot core.
      blade(.425,.707,0,0,.196,.008,-.025,.113,iron);
      blade(.459,.748,0,0,.1,.002,.051,.068,brass);
      blade(.467,.688,0,0,.062,.003,.085,.045,carbon);
      box(0,.535,.129,.009,.128,.006,gold,true);
      for(const s of [-1,1]){
        blade(.397,.611,s*.114,s*.060,.093,.008,.05,.045,oxblood);
        line(s*.123,.409,s*.057,.596,.093,.007,red,true);
        box(s*.049,.476,.072,.019,.073,.078,steel);
        for(let j=0;j<5;j++)box(s*.059,.489+j*.019,.099,.035,.008,.020,j===4?brass:carbon);
      }
      box(0,.744,.056,.006,.012,.008,red,true);
    }
  }else if(id==='vantaPrism'){
    // Four violet prisms are suspended between two offset diamond planes.
    const plasma=0x96ffbd,uv=0xbd74ff,amethyst=0x6750a0,opal=0x8bdbdf;
    raceway(4,.375,-.022,amethyst,plasma,.5);
    for(let i=0;i<4;i++){
      radial((i+.5)/4);
      modules(.586,14,.375,.027,amethyst,uv);
      box(0,.313,-.086,.624,.013,.024,opal);
      box(0,.312,-.072,.62,.004,.009,uv,true);
      for(const s of [-1,1]){
        line(.22*s,.317,.144*s,.385,-.088,.009,iron);
        line(.25*s,.317,.174*s,.385,-.088,.005,opal);
        line(.19*s,.385,.061*s,.481,-.019,.012,steel);
        line(.137*s,.414,.02*s,.48,-.018,.004,plasma,true);
        blade(.348,.516,s*.031,s*.025,.053,.003,.058,.042,amethyst);
      }
      blade(.33,.465,0,0,.072,.001,.089,.054,opal);
      box(0,.377,.146,.007,.069,.007,plasma,true);
      radial(i/4);
      blade(.363,.554,0,0,.002,.163,-.047,.136,amethyst);
      blade(.554,.699,0,0,.163,.003,-.047,.136,amethyst);
      // A polished keel splits every emitter into two specular faces.
      for(const s of [-1,1]){
        blade(.411,.527,.001*s,s*.029,.002,.057,.088,.049,opal);
        blade(.527,.671,.029*s,s*.017,.057,.002,.088,.049,opal);
        line(.028*s,.512,.018*s,.628,.14,.004,uv,true);
        blade(.442,.649,s*.133,s*.084,.046,.001,.009,.041,steel);
        blade(.412,.588,s*.165,s*.131,.025,.001,.023,.021,amethyst);
        line(.156*s,.424,.133*s,.564,.047,.004,uv,true);
        line(.134*s,.488,.074*s,.539,.025,.011,iron);
      }
      box(0,.51,.104,.009,.142,.014,plasma,true);
    }
  }else if(id==='eclipseSovereign'){
    // Coronal collector: gold-edged shadow ring and eight flared arches.
    const gold=0xffcf68,uv=0xd46dff,purple=0x49315e;
    raceway(56,.401,-.035,purple,gold);
    for(let i=0;i<56;i++){
      radial(i/56);
      box(0,.349,.002,.040,.017,.032,i%2?brass:iron);
      box(0,.34,.012,.041,.005,.022,gold,true);
      box(0,.407,.012,.039,.03,.023,i%3?carbon:brass);
      box(0,.406,.025,.021,.004,.005,i%7===0?ice:uv,true);
      if(i%7) {
        const d=Math.abs(i%7-3.5),y=.486+d*.016;
        blade(.414,y,0,.009,.035,.003,-.02,.025,i%2?brass:purple);
        box(0,.451,.006,.003,.039,.007,gold,true);
      }
    }
    for(let i=0;i<8;i++){
      radial(i/8);
      const top=i%2 ? .583 : .68;
      blade(.332,top,0,0,.111,.002,-.044,.13,purple);
      blade(.369,top-.037,0,0,.051,.003,.078,.045,brass);
      box(0,.465,.128,.008,.117,.011,gold,true);
      for(const s of [-1,1]){
        // Curved, fluted buttresses cling to the dark inner halo.
        let x=.007,y=top-.021;
        for(let j=1;j<=7;j++){
          const f=j/7,nx=.174*f*f,ny=top-.021-(top-.393)*f;
          line(x*s,y,nx*s,ny,.036,.013,brass);
          line(x*s,y,nx*s,ny,.045,.004,gold,true);
          if(j%2===0)line(nx*s,ny,nx*.72*s,ny-.037,.026,.007,iron);
          x=nx;y=ny;
        }
        blade(.32,.488,s*.024,s*.06,.014,.007,.058,.033,steel);
      }
      box(0,top,0,.005,.011,.013,uv,true);
    }
  }
  return finish();
}

const campaignGates=new Set(['triarch','vantaPrism','eclipseSovereign']);

export function landmark(THREE,route,aspect) {
  const group = new THREE.Group();
  group.name = 'Iris · ' + route;
  if(route==='hexatron'||campaignGates.has(route)){
    const gate=route==='hexatron'?hexGate(THREE):buildGate(THREE,route);
    if(route==='hexatron')gate.rotation.set(.23,-.49,-.129,'ZXY');
    else gate.rotation.set(.041,-.09,.012,'ZXY');
    gate.position.set(.248,-.248,0);
    group.add(gate);
  }
  else if(route==='ghost-relay') group.add(ghostRelay(THREE));
  else if (route==='glass-nebula') group.add(glass(THREE));
  else group.add(miningRing(THREE));
  return group;
}

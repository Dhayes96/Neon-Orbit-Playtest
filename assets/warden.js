// Campaign portraits. Everything runs in the original boss transform and on
// the game's clocks. Only material textures are cached; there is no update loop.
(() => {
  'use strict';
  const tau=Math.PI*2, clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
  const caches=new Map();
  function cached(id,w,h,paint){
    if(!caches.has(id)){
      const surface=document.createElement('canvas');
      surface.width=w;surface.height=h;
      paint(surface.getContext('2d'));
      caches.set(id,surface);
    }
    return caches.get(id);
  }
  function seed(n){
    return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  }
  function grad(g,...colors){
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  const linear=(c,x,y,u,v,...cols)=>grad(c.createLinearGradient(x,y,u,v),...cols);
  function path(c,points,closed=true){
    c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    if(closed)c.closePath();
  }
  function stroke(c,col,w){
    c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  function poly(c,p,fill,line,w=.55){
    path(c,p);
    if(fill){c.fillStyle=fill;c.fill()}
    if(line)stroke(c,line,w);
  }
  function beam(c,p,col,w){
    path(c,p,false);stroke(c,col,w);
  }
  function spot(c,x,y,r,col){
    const glow=grad(c.createRadialGradient(x,y,0,x,y,r),col+'ee',col+'42',col+'00');
    c.fillStyle=glow;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function glint(c,x,y,r,col='#fff9de'){
    c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
    spot(c,0,0,r,col);
    c.scale(2,.085);spot(c,0,0,r,col);
    c.restore();
  }
  // Burnished grain and tiny scratches, shared across faces and clipped in
  // object space. Stable noise is important when approaching in portrait.
  function brushed(c,p,alpha=.32){
    const tex=cached('plate',512,512,g=>{
      const rnd=seed(72);
      for(let i=0;i<8800;i++){
        const x=rnd()*512,y=rnd()*512;
        g.fillStyle=rnd()>.55?'#bec8d223':'#02030f4a';
        g.fillRect(x,y,1+9*rnd(),rnd()*2+.5);
      }
      for(let i=0;i<160;i++){
        const x=rnd()*512,y=rnd()*512,l=2+21*rnd();
        beam(g,[[x,y],[x+l,y-l*.56]],'#ebd7bd4d',rnd()*1.3);
      }
    });
    c.save();path(c,p);c.clip();c.globalAlpha*=alpha;c.drawImage(tex,-132,-132,264,264);c.restore();
  }
  function projector(yaw,pitch,roll,size){
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
    return (x,y,z)=>{
      const X=x*cy+z*sy, Z=z*cy-x*sy, Y=y*cp-Z*sp,d=(y*sp+Z*cp);
      const m=size/(1-.0013*d);
      return [(X*cr-Y*sr)*m,(Y*cr+X*sr)*m];
    };
  }
  // A strike only vents once the live sequence has locked. The original
  // reticles retain exclusive control over lane and feint information.
  function heat(attack,t){
    if(!attack?.called||!attack.locked||attack.done)return 0;
    const next=attack.strikes?.find(s=>!s.done&&t>=s.from);
    return next?smooth(t,next.from,next.at):0;
  }
  function cube(c,o){
    const {clock:t,phase,flash,thump,arrival,heat:charge}=o;
    const yaw=.30+.211*Math.sin(t*.62),pitch=.235+.104*Math.sin(t*.91);
    const P=projector(yaw,pitch,.054*Math.sin(t*.45),.62+.014*thump);
    const crack=phase*6+flash*4, lime=flash>.55?'#fffde9':'#ceff26';
    // The four gate catches lock at their original staggered times.
    for(let i=0;i<4;i++){
      const k=smooth(arrival,.035+i*.195,.295+i*.195);
      if(k<.999){
        c.save();c.rotate(i*tau/4);c.globalAlpha*=Math.sin(Math.PI*k);
        const b=136+58*(1-k);
        beam(c,[[-b,-b*.53],[-b,-b],[-b*.53,-b]],'#ffb72d',2);
        c.restore();
      }
    }
    function bits(front){
      for(let i=0;i<2+phase;i++){
        const a=t*(.9+phase*.15)+i*tau/(2+phase),f=Math.sin(a);
        if((f>=0)!==front)continue;
        c.save();c.translate(122*Math.cos(a),34*f+5);c.rotate(a*.6);
        c.globalAlpha*=.62+f*.23;
        poly(c,[[-5,-5],[2,-7],[7,-4],[7,3],[0,6],[-5,2]],'#142231',lime,.7);
        beam(c,[[-5,-5],[0,-2],[7,-4]],'#c5ef89',.8);
        beam(c,[[0,-2],[0,6]],lime,.6);c.restore();
      }
    }
    bits(false);
    if(crack>0)spot(c,0,0,80,'#ed8209');
    // Face-local u,v grids project every joint with the plate that carries it.
    for(const side of [1,2,0]){
      const d=100+crack;
      const q=side===1?(u,v)=>P(-d,v,u):side===2?(u,v)=>P(u,d,-v):(u,v)=>P(u,v,d);
      const map=arr=>arr.map(p=>q(...p)), rect=(x,y,u,v)=>map([[x,y],[u,y],[u,v],[x,v]]);
      const face=rect(-100,-100,100,100);
      const paint=(...colors)=>linear(c,...q(92,-100),...q(-84,90),...colors);
      poly(c,face,paint(...(side===0?['#6c7582','#303746','#171c23','#07090d']:side===1?['#252a34','#070a0f','#18202d','#07090d']:['#3d361e','#161511','#060b14','#292816'])),'#050508',2.6);
      const panel=map([[-99,-52],[-52,-52],[-39,-41],[39,-41],[52,-52],[99,-52],[99,52],[52,52],[39,41],[-39,41],[-52,52],[-99,52]]);
      poly(c,panel,paint('#515864','#161c26','#0d1118','#070807'),'#000205',2.4);
      for(let i=0;i<4;i++){
        const a=i%2?1:-1,b=i>1?1:-1;
        const corner=map([[a*99,b*98],[a*63,b*98],[a*45,b*79],[a*45,b*49],[a*98,b*49]]);
        const lost=side===0&&phase>([1,0,9,2][i]);
        if(lost){
          poly(c,corner,'#060706','#d26716',1);
          for(let j=0;j<3;j++)poly(c,rect(a*53,b*(59+8*j),a*90,b*(63+8*j)),j===1?'#ffc453':'#813104');
          continue;
        }
        poly(c,corner,paint('#ffffff15','#00020644','#262e3233'),'#080a0e',1.3);
        beam(c,corner.slice(1,4),'#cfe6ee60',.7);
        beam(c,map([[a*100,b*100],[a*76,b*76],[a*65,b*76],[a*48,b*54]]),'#070909',1.55);
        for(const [x,y]of [[87,58],[51,72],[79,92]]){
          poly(c,rect(a*x,b*y,a*(x+2),b*(y+2)),'#00030a','#7a8289',.5);
        }
      }
      brushed(c,face,.58);
      if(side===0){
        for(const s of [-1,1]){
          const dark=rect(s*24,-22,s*61,15),lens=rect(s*28,-18,s*57,11);
          poly(c,dark,'#100804','#885527',1.6);
          poly(c,lens,linear(c,...q(s*28,-18),...q(s*58,13),'#f07500','#ffc928','#ffc133'),'#ff9c19',1);
          for(let i=0;i<7;i++)beam(c,[q(s*28,i*4-16),q(s*57,i*4-16)],'#fffccc66',.52);
          c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=.34+charge*.45+flash*.21;
          spot(c,...q(s*43,-4),28,'#ff8106');c.restore();
          const y=charge*5+phase*1.4;
          const brow=map([[s*16,-29+y],[s*63,-51+y],[s*66,-40+y],[s*18,-18+y]]);
          poly(c,brow,'#080910','#080706',5);
          poly(c,brow,paint('#eee4c5','#e0dcbb','#baa57f','#ffefab'),'#f0ebc9',.65);
          beam(c,brow.slice(2),'#b97030',1);
        }
        poly(c,rect(-17,22,17,31),'#050608');
        poly(c,rect(-15,24,15,28+charge*3),'#ffba22');
      }else{
        poly(c,rect(-15,-52,15,52),'#111512','#454621',1.2);
        for(let i=0;i<6;i++)poly(c,rect(-10,-42+15*i,10,-36+15*i),i<phase?'#ff822f':'#3a4934');
      }
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=.18+thump*.09;
      poly(c,face,null,'#9ddb00',6);c.restore();
      poly(c,face,null,lime,side===0?1.18:.78);
      for(let i=0;i<4;i++){
        const a=face[i],b=face[(i+1)%4];
        beam(c,[a,[a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25]],'#e8ff78',1.9);
      }
      if(flash){c.save();c.globalAlpha*=flash*.41;poly(c,face,'#fff5d8');c.restore()}
    }
    bits(true);
    glint(c,...P(100,-100,100+crack),4+thump*3,'#ceff38');
  }
  // Hexatron Reforged. A separate pivot on each side of the hexagonal
  // chassis carries the ram, hinge and shield, all in the same projection.
  function hex(c,o){
    const {clock:t,phase,flash,thump,arrival,heat:charge,attack,motion}=o;
    const live=attack?.called&&attack.locked&&!attack.done;
    const deploy=live?smooth(o.t,attack.lockAt,attack.T):0;
    const close=attack?.done?1-smooth(o.t,attack.last,attack.last+.36):0;
    const open=motion?Math.max(deploy,close,1-smooth(arrival,.28,.81)):0;
    const yaw=-.20+.235*Math.sin(.64*t),pitch=-.18+.074*Math.sin(.88*t);
    const P=projector(yaw,pitch,.047*Math.sin(.45*t),1);
    // It winds its blades up the way it plays its signal: a click of the wheel
    // to a beat, once round and home before any of them is thrown.
    const spun=live&&motion?wind((o.t-attack.lockAt)/attack.b,Math.round((attack.T-attack.lockAt)/attack.b)-1)*tau/6:0;
    const away=o.saws||[],base0=c.getTransform();
    const rim=(r,z)=>Array.from({length:6},(_,i)=>{
      const a=(i-.5)*tau/6;
      return P(Math.cos(a)*r,Math.sin(a)*r,z);
    });
    const sides=Array.from({length:6},(_,i)=>{
      const a=i*tau/6+spun,n=Math.cos(a),m=Math.sin(a);
      return {i,n,m,depth:-n*Math.sin(yaw)*Math.cos(pitch)+m*Math.sin(pitch)};
    }).sort((a,b)=>a.depth-b.depth);
    function shield({i,n,m},ram){
      const q=(x,y,z)=>P(n*x-m*y,m*x+n*y,z);
      const k=motion?Math.max(open,1-smooth(arrival,.28+i*.04,.62+i*.04)):0;
      const reach=57+28*k+phase*1.8+thump*1.35;
      const tilt=.035+.26*k,ca=Math.cos(tilt),sa=Math.sin(tilt);
      const F=(x,y,z=20)=>q(reach+x*ca+z*sa,y,z*ca-x*sa);
      const face=(p,z)=>p.map(([x,y])=>F(x,y,z));
      const hot=flash>.5?'#fffdf1':'#54faff';
      // Twin hydraulic arms meet a cross-pin just inside the moving cap.
      if(ram){
        const steel=linear(c,...q(56,-12,9),...q(56,12,9),'#101624','#8897a9','#26394c','#151d2c','#657c8d','#060d1c');
        poly(c,[q(45,-11,0),q(45,11,0),q(reach+6,11,0),q(reach+6,-11,0)],steel,'#06111e',2);
        for(const s of [-1,1]){
          const rod=[q(49,s*8,9),q(reach+3,s*8,9)];
          beam(c,rod,'#060909',6);beam(c,rod,'#52687a',3.5);beam(c,rod,'#b6cfde',1.12);
        }
        for(const x of [59,reach-5]){
          const pin=[q(x,-13,9),q(x,13,9)];
          beam(c,pin,'#090e19',8);beam(c,pin,steel,6);
          for(const s of [-1,1]){
            c.beginPath();c.arc(...q(x,s*11,11),2,0,tau);
            c.fillStyle='#0c1017';c.fill();stroke(c,'#a37034',.85);
          }
        }
        return;
      }
      // where this blade sits right now, so it can be thrown from there
      const at=base0.transformPoint(new DOMPoint(...q(reach+20,0,10)));seats[i]=[at.x,at.y];
      if(away.includes(i)){ // gone: the empty mount, still hot
        c.save();c.globalCompositeOperation='lighter';spot(c,...q(reach+4,0,12),20,'#ff8a2a');spot(c,...q(reach+4,0,12),9,'#ffe2b0');c.restore();return;
      }
      // six cutting teeth on every shield, all hooked the way it turns
      const bite=8.5+5.5*charge;
      for(let j=0;j<6;j++){
        const y0=-46+j*15.4,y1=y0+15,tip=F(39+bite,y1-1.5,14);
        poly(c,[F(38,y0,20),tip,F(38,y1,20)],linear(c,...F(38,y0),...tip,'#5b6c7c','#eef6fb'),'#060b14',1.1);
        poly(c,[F(38,y0,2),F(38,y0,20),tip],'#1c2734');
        beam(c,[F(38,y0,20),tip],charge>.25?'#ffd9a0':'#f4fbff',.9);
        if(charge>.05){c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=charge;spot(c,...tip,8,'#ff9a3a');c.restore()}
      }
      const edge=[[0,-28],[36,-49],[39,-47],[39,47],[36,49],[0,28]];
      const front=face(edge),back=face(edge,-19);
      for(let j=0;j<6;j++){
        const b=(j+1)%6;
        const [x,y]=front[j],[u,v]=front[b],[a,h]=back[j];
        if((u-x)*(h-y)-(v-y)*(a-x)>=0)continue;
        const wall=[back[j],back[b],front[b],front[j]];
        poly(c,wall,linear(c,...back[j],...front[j],'#060e1b','#24485c','#0a1017','#0e2034'),'#020b16',1);
        beam(c,wall.slice(0,2),'#4291b3',.7);
        if(j===2||j===5){
          for(let d=-3;d<=3;d++){
            const l=[F(j===2?39:0,d*(j===2?11:7),-16),F(j===2?39:0,d*(j===2?11:7),13)];
            beam(c,l,'#030a10',4.5);beam(c,l,'#365165',.86);
          }
        }
      }
      const sun=-.65*n-.76*m;
      const finish=sun>.45?['#202532','#506072','#8398ab','#31394c']:['#121b27','#424c5a','#182632','#101621'];
      poly(c,front,linear(c,...front[5],...front[2],...finish),'#030914',1.8);
      // The armour is bevelled back around a set of recessed cooling vanes.
      const inset=face([[3,-26],[34,-43],[35,43],[3,26]]);
      poly(c,inset,'#100e182b','#0e131b',1);
      const vent=face([[11,-10],[28,-20],[28,20],[11,10]]);
      poly(c,vent,linear(c,...vent[0],...vent[2],'#03050d','#1b2430','#05070c'),'#090e16',1.4);
      for(let x=14;x<27;x+=5)beam(c,face([[x,-2-x*.57],[x,2+x*.57]]),'#899aa857',1.12);
      for(const s of [-1,1]){
        const cap=face([[1,27*s],[1,13*s],[9,9*s],[29,20*s],[36,47*s]]);
        poly(c,cap,sun>.45?'#bfcee033':'#192435b2','#1a1b27',.85);
        beam(c,cap.slice(2,4),'#91a3b985',.64);
        for(const [x,y] of [[5,24],[30,39]]){
          c.beginPath();c.arc(...F(x,y*s),1.55,0,tau);
          c.fillStyle='#060d16';c.fill();stroke(c,'#a1a4a9',.54);
        }
      }
      brushed(c,front,.66);
      beam(c,[front[5],front[0],front[1]],sun>.45?'#d7e6ff':'#9d8c7e',.86);
      beam(c,[front[1],front[2],front[3],front[4]],sun>.45?'#e5ecfa':'#64c3e0',1);
      beam(c,[front[4],front[5]],'#ad7650',.7);
      const strip=face([[35,-14],[35,14]]);
      beam(c,strip,'#06121e',6);
      // The same three contact strips fail in the same damage phases.
      const failed=(i===1&&phase>=2)||(i===5&&phase>=3),weak=i===3&&phase>=1;
      if(failed||weak){
        const crack=face([[3,15],[10,17],[19,7],[20,11],[31,4],[39,8]]);
        beam(c,crack,'#040810',3.2);beam(c,crack,'#dc7330',.91);
      }
      if(!failed){
        c.save();c.globalCompositeOperation='lighter';
        c.globalAlpha*=weak?.24+.09*Math.cos(t*4):.78+.22*charge;
        beam(c,strip,'#07dfff36',8);beam(c,strip,'#03dfff',2.62);beam(c,strip,hot,1.15);
        spot(c,...F(35,0),16,'#007baf');c.restore();
      }
      if(flash){c.save();c.globalAlpha*=flash*.51;poly(c,front,'#f9faff');c.restore()}
    }
    const base=rim(62,-17),edge=rim(63,15),mask=rim(54,25);
    for(const s of sides)shield(s,true);
    for(const s of sides)if(s.depth<=0)shield(s,false);
    for(let j=0;j<6;j++){
      const b=(j+1)%6;
      poly(c,[base[j],base[b],edge[b],edge[j]],'#0a1924','#047887',1.05);
    }
    poly(c,edge,linear(c,-41,-50,22,53,'#00637c','#001021','#00707f','#081627'),'#0b1b29',2);
    const nose=P(0,3,32);
    for(let j=0;j<6;j++){
      const b=(j+1)%6;
      const ring=[edge[j],edge[b],mask[b],mask[j]];
      poly(c,ring,linear(c,...edge[j],...mask[j],j%2?'#063948':'#00202e','#088ba1','#004155'),'#091a26',.78);
      beam(c,[mask[j],mask[b]],'#52e3f6',.97);
      poly(c,[mask[j],mask[b],nose],linear(c,...mask[j],...nose,j===4?'#00acc1':'#064961',j<3?'#006a7b':'#009aaf',j===5?'#20c7d8':'#077588'),'#072d3c',.58);
    }
    brushed(c,edge,.78);
    for(const s of sides)if(s.depth>0)shield(s,false);
    // A tight ion arc follows the real SIGNAL FIRE lock and strike window.
    // It conveys no lane information ahead of the game's existing reticles.
    const cable=rim(62,19);
    c.save();c.globalCompositeOperation='lighter';
    for(let j=0;j<6;j++){
      const a=cable[j],b=cable[(j+1)%6];
      const line=[a];
      for(let k=1;k<15;k++){
        const f=k/15,w=.42+1.18*charge;
        line.push([a[0]+(b[0]-a[0])*f+w*Math.sin(t*6+j+k*11),a[1]+(b[1]-a[1])*f+w*Math.cos(t*6+j+k*15)]);
      }
      line.push(b);
      beam(c,line,'#00deff3c',4+3*charge);beam(c,line,'#14d7ff',.94+.64*charge);
      glint(c,...a,5+charge*4,'#00d2ec');
    }
    c.restore();
    for(const s of [-1,1]){
      const eye=[P(s*7,4,32),P(s*34,-9-charge*3,28),P(s*27,9,28),P(s*10,9,32)];
      poly(c,eye,'#020915','#040b12',6.5);
      poly(c,eye,linear(c,...eye[1],...eye[0],'#fb7c04','#ffbe2d','#fff29a'),'#f09209',1.3);
      beam(c,[P(0,3,32),P(s*41,-16,28)],'#07121b',2.7);
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=.48+.28*charge;
      spot(c,...P(s*21,3,30),19,'#ff7508');c.restore();
    }
    if(flash){c.save();c.globalAlpha*=flash*.47;poly(c,mask,'#eaf8ff');c.restore()}
  }
  // Basalt Regent. A single mass with a chipped brow, a deep eye socket and
  // a keel that carries the same three hot seams all the way through the fight.
  function basalt(){
    return cached('basalt',640,448,g=>{
      const rand=seed(528);
      // Broad cleavage planes under a fine granular surface. Bake once in
      // stone coordinates so the facets stay attached during the entrance.
      for(let i=0;i<5900;i++){
        const x=rand()*640,y=rand()*448,a=(x>320?-1:1)*(rand()*.82+.51);
        const h=1+rand()**5*22,w=h*(.61+rand()*1.35);
        g.fillStyle=rand()>.52?'#f6e5f511':'#01010940';
        g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y-a*h);
        g.lineTo(x+w*.73,y-a*h*.16);g.lineTo(x+w*.22,y+a*h*.38);g.fill();
      }
      for(let i=0;i<17000;i++){
        g.fillStyle=rand()>.65?'#eee5ff32':'#05051368';
        g.fillRect(rand()*640,rand()*448,rand()*2+1,rand()*2+.7);
      }
    });
  }
  function tri(c,o){
    const {clock:t,phase,flash,thump,arrival,heat:charge}=o;
    const enter=1-smooth(arrival,.13,.72),burn=phase*.12+charge*.43+thump*.11;
    const yaw=Math.sin(.54*t)*.155;
    const P=projector(yaw,-.07+.054*Math.sin(t*.63)-enter*.23,.024*Math.sin(t*.51),1-enter*.17);
    const point=P(0,95,0),brow=P(0,-15,28),chin=P(0,52,23);
    const ridge=P(0,-54,12),jaw=P(0,28,21),toe=P(0,60,28);
    const peak=s=>P(s*116,-63,1);
    const outline=[peak(-1),P(-71,-59,5),P(-68,-55,11),P(68,-55,11),P(71,-59,5),peak(1),
      P(96,-19,-11),P(89,-14,4),P(23,65,6),point,P(-23,65,6),P(-89,-14,4),P(-96,-19,-11)];
    const shadow='#080611';
    // Only the projected silhouette expands. The tip and molten seams stay
    // inside the space above the note lane, including at full warning heat.
    poly(c,outline,shadow,'#100b19',4);
    const stone=[];
    for(const s of [-1,1]){
      const q=(x,y,z=0)=>P(x*s,y,z);
      const tip=peak(s),lock=q(89,-14,4),seam=q(74,-32,25),inner=q(56,-34,10);
      const cap=q(71,-59,5),ridgeEnd=q(68,-55,11),bevel=q(70,-51,23);
      const base=q(23,65,6),heel=q(21,39,23),corner=q(29,-18,3);
      // Shadowed lower bevel, lit by the forge floor.
      const slab=[lock,base,heel,q(74,-22,18)];
      poly(c,slab,linear(c,...lock,...base,'#130e19','#080810','#2f1923','#110d18'),'#130915');
      beam(c,[lock,base,point],'#c94c3e',.77);
      beam(c,[lock,q(27,59,5)],'#f5704145',1.3);
      const cheek=[inner,corner,jaw,chin,heel,q(74,-22,18),seam];
      poly(c,cheek,linear(c,...inner,...chin,'#090710','#25212d','#37303a','#1d131d','#783133'),'#0a0810',1);
      beam(c,[inner,corner,jaw],'#b8634a',.56);
      beam(c,[q(57,-30,11),q(17,15,19),jaw],'#62505c66',.5);
      // Massive brow, ending in a chipped edge above the deeply set eyes.
      const crown=[ridge,ridgeEnd,inner,q(45,-30,14),q(42,-30,15),q(38,-27,16),
        q(26,-24,20),q(22,-21,22),q(17,-21,22),q(13,-18,24),brow];
      poly(c,crown,linear(c,...ridgeEnd,...brow,'#3f3847','#191722',s*yaw>0?'#40303b':'#2e222d','#683136'));
      beam(c,crown.slice(2),'#110912',1.7);
      beam(c,crown.slice(-5),'#db654d',.76);
      beam(c,[ridge,ridgeEnd],'#a797a6',1.45);
      beam(c,[q(2,-53,12),q(32,-53,12),q(38,-54,12)],'#f3e2d7',.52);
      // Faceted shoulders and their polished, silver-grey hammered edge.
      const side=[tip,q(96,-19,-11),lock,seam];
      poly(c,side,linear(c,...tip,...lock,'#565465','#120f19','#0a0812','#33232d'));
      poly(c,[seam,lock,q(70,-21,12),inner],'#0f0911','#321821');
      poly(c,[seam,q(70,-21,12),inner],'#421a22');
      const socket=[tip,bevel,seam];
      poly(c,socket,linear(c,...bevel,...seam,'#574955','#241d28','#451e25'));
      poly(c,[bevel,seam,inner,ridgeEnd],linear(c,...bevel,...inner,'#4a414c','#24171f','#654045'));
      const chamfer=[tip,cap,ridgeEnd,bevel,q(102,-55,13)];
      poly(c,chamfer,linear(c,...cap,...tip,'#6d5c6c','#b1a1a5','#7c7885','#36333e'),'#d1bdc5',.63);
      beam(c,[q(102,-55,13),bevel,inner],'#ead3ca',.65);
      // Heavy tip with a recessed cleft down its spine.
      const keel=[heel,base,point,toe];
      poly(c,keel,linear(c,...heel,...point,'#512328','#150e16','#30161d','#0c0812'),'#150c16',.8);
      poly(c,[heel,base,q(16,65,12)],'#29161e','#673031',.45);
      poly(c,[heel,toe,chin],linear(c,...heel,...toe,'#2c1a21','#693338','#b75142'),'#cb674e',.67);
      beam(c,[heel,chin],'#1c0813',1.22);
      stone.push(slab,cheek,crown,side,socket,chamfer,keel);
    }
    c.save();
    c.beginPath();
    for(const face of stone){
      c.moveTo(...face[0]);for(let i=1;i<face.length;i++)c.lineTo(...face[i]);c.closePath();
    }
    c.clip();c.globalAlpha*=.8;
    c.drawImage(basalt(),...P(-117,-65,12),235,165);
    c.restore();
    // Amber eyes under a black stone hood, fixed over the original aim point.
    const mask=z=>[P(-29,-18,z),P(29,-18,z),P(0,20,z)];
    poly(c,mask(6),linear(c,0,-18,0,22,'#100a0e','#5b1a18','#a52e20'),'#07050d',1.54);
    poly(c,[P(-24,-16,9),P(24,-16,9),P(0,14,9)],'#080611','#973426',.64);
    poly(c,[P(-27,-18,7),brow,P(27,-18,7),P(0,-9,11)],'#140b11');
    for(const s of [-1,1]){
      const q=(x,y,z=11)=>P(s*x,y,z);
      const eye=[q(4,-2),q(10,-6),q(16,-7-2*charge),q(10,-2.7),q(5,-1.8)];
      poly(c,eye,'#c33207','#922604',2);
      poly(c,eye,linear(c,...eye[0],...eye[2],'#ff8600','#fff8ac','#ff9e14'),'#ffb223',.84);
      c.save();c.globalCompositeOperation='lighter';
      c.globalAlpha*=.67+.31*charge;
      spot(c,...q(10,-4),11+charge*3,'#e94902');glint(c,...q(10,-4),2.5,'#ffe481');
      c.restore();
    }
    // All three creases heat together. Never signal a safe lane before
    // the feint reveal. Damage travels inward without breaking the silhouette.
    function fissure(a,b,d){
      const grad=linear(c,...a,...d,'#ce1c0000','#ff4628','#ffac69','#ff4421','#c42b0000');
      c.save();c.globalCompositeOperation='lighter';
      c.globalAlpha*=.35+.38*burn;
      beam(c,[a,b,d],'#cd250f',2.4+burn*2);
      c.restore();
      beam(c,[a,b,d],grad,.82+burn*.69);
      glint(c,...b,4+5*burn,'#ff4225');
    }
    for(const s of [-1,1]){
      const q=(x,y,z=15)=>P(s*x,y,z);
      fissure(q(103,-55),q(74,-32,25),q(52,-21));
      if(phase>0){
        const crack=[q(72,-34,25),q(65,-40,20),q(59,-39,19),q(54,-44,18),q(48,-44,18),
          q(40,-48,16),q(31,-47,16),q(22,-51,15),q(14,-50,15),ridge];
        const cut=crack.slice(0,1+3*phase);
        beam(c,cut,shadow,2.6);beam(c,cut,'#e45025',.58+phase*.13);
      }
      if(phase>=2){
        const crack=[q(19,45,24),q(23,31,22),q(30,29,20),q(31,23,19),q(45,16,17)];
        beam(c,crack,'#0a090e',2.7);beam(c,crack,'#f47732',.92);
      }
    }
    fissure(P(0,45,22),toe,P(0,88,4));
    if(flash){
      c.save();c.globalAlpha*=.35*flash;poly(c,outline,'#ffce9c');c.restore();
    }
  }

  // Tiny inclusions are baked at the same scale as the internal reflections.
  function inclusions(){
    return cached('quartz',288,544,g=>{
      const rnd=seed(711);
      for(let i=0;i<1850;i++){
        const x=rnd()*288,y=rnd()*544,u=20*(rnd()-.5),v=-rnd()*38;
        poly(g,[[x,y],[x+u,y+v],[x+u*.49,y+v*.69]],['#4322a11f','#93bcff2c','#dc78ff1b','#05135922'][i%4]);
      }
      for(let i=0;i<540;i++){
        const x=rnd()*288,y=rnd()*544;
        g.fillStyle='#e2cfff66';g.fillRect(x,y,.9+rnd()*2,.7+rnd()*2);
      }
    });
  }
  function prism(c,o){
    const {clock:t,phase,thump,flash,heat:charge}=o;
    const align=Math.min(1,phase/3),yaw=.45*t;
    const P=projector(yaw,-.14+.045*Math.sin(t*.6),0,.93);
    const offset=12*Math.sin(.76*t);
    c.rotate(Math.sin(t*.5)*.042);
    const shards=[];
    for(let i=0;i<5-phase;i++){
      const a=i*tau/5+t*.7*(1-align*.7),z=Math.sin(a);
      // Keep the closest satellites below the eyes, including on a feint.
      const x=Math.cos(a)*(131-12*align),lane=smooth(Math.abs(x),43,84);
      const y=lane*(17*Math.sin(2*a+t)*(1-align)+18*z)+(1-lane)*50*z;
      shards.push({x,y,z,a});
    }
    function drawShards(front){
      for(const {x,y,z,a} of shards){
        if((z>=0)!==front)continue;
        c.save();c.translate(x,y);c.rotate(.54+.15*Math.sin(a));c.scale(.84+.23*z,.85+.27*z);
        c.globalAlpha*=.46+.52*smooth(Math.abs(x),36,90);
        const gem=[[0,-21],[11,0],[0,19],[-12,1]],joint=[6*Math.cos(yaw*3+a),1];
        poly(c,gem,linear(c,-9,-9,12,14,'#a946ff','#151038','#047bff','#7517d9'),'#edbcff',1.2);
        poly(c,[gem[0],joint,gem[1]],'#a7f7ff88','#caf7ff',.9);
        poly(c,[gem[2],joint,gem[3]],'#26147699','#d483fe',.8);
        if(front)glint(c,0,-20,3,'#a767ff');
        c.restore();
      }
    }
    drawShards(false);
    // Rotating hexagonal equator and two opposite apices of a bipyramid.
    const up=P(0,-125,0),down=P(0,125,0);
    const girdle=Array.from({length:6},(_,i)=>{
      const a=i*tau/6;
      return {p:P(Math.cos(a)*64,0,Math.sin(a)*64),z:Math.sin(a-yaw),i};
    });
    const extreme=girdle.map(v=>v.p).sort((a,b)=>a[0]-b[0]);
    const border=[up,extreme[5],down,extreme[0]];
    poly(c,border,'#0e0627','#7857e8',2.4);
    for(let i=0;i<6;i++){
      const a=girdle[i],b=girdle[(i+1)%6];
      if(a.z+b.z<0)continue;
      for(const tip of [up,down]){
        const k=tip===up?1:-1;
        const spec=.5+.5*Math.cos(t*.96+i*1.19);
        const facet=[tip,a.p,b.p],sky=k>0?'#43e1ff':'#9d5aff';
        poly(c,facet,linear(c,...tip,...a.p,'#ecd6ff',k>0?'#3826ba':'#410ea0','#130435','#0b0621'),'#9eb5ff99',.7);
        const v=[a.p[0]*.46+b.p[0]*.23+tip[0]*.31,a.p[1]*.46+b.p[1]*.23+tip[1]*.31];
        c.save();c.globalAlpha*=.36+spec*.57;
        poly(c,[tip,v,b.p],linear(c,...tip,...v,sky,'#d982ff','#4931a8','#0c133a'),'#dcafffc9',.53);
        poly(c,[a.p,v,b.p],linear(c,...a.p,...v,'#f5aaff','#2d297b','#170834'),'#c4adfcad',.64);
        poly(c,[tip,v,a.p],linear(c,...a.p,...tip,sky,'#343c99','#241247'),'#c1f6ffac',.58);
        c.restore();
      }
    }
    // Dark obsidian inner crystal cuts a tall concave mask against the ice.
    const core=[[0,-83],[17,-38],[31,-12],[47,0],[26,28],[0,94],[-24,29],[-47,0],[-31,-13],[-17,-38]];
    poly(c,core,linear(c,-36,-30,33,31,'#774ac8','#2f1763','#0c051a','#09011a','#380770'),'#bc89f8',.8);
    poly(c,[[0,-83],[offset,-2],[-47,0],[-18,-36]],'#090922be');
    poly(c,[[0,-83],[offset,-2],[47,0],[18,-36]],'#0c0118c8');
    poly(c,[[0,94],[offset,25],[29,22]],'#33126899');
    c.save();path(c,border);c.clip();
    c.globalCompositeOperation='lighter';c.globalAlpha*=.76;
    c.drawImage(inclusions(),-63,-118,126,236);
    c.restore();
    // Face and bright, cold cleave lines on the lost-shard side.
    for(const s of [-1,1]){
      const eye=[[s*5,15],[s*29,4],[s*19,15],[s*12,16]];
      poly(c,eye,linear(c,s*6,15,s*28,9,'#ffc33a','#fffbce','#fff1bd'),'#fff3cc',.55);
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=.32+charge*.48;
      spot(c,s*16,13,13,'#ff9a1a');c.restore();
      const ax=s===1?extreme[5]:extreme[0];
      beam(c,[up,ax,down],linear(c,...up,...down,'#d5cbff','#b0f6ff','#c37fff','#e5d3ff'),1.52);
      const amount=.47+.16*Math.sin(t*1.3+s);
      const vein=[s*35,-31],ice=[s*30,-29],joint=[s*46,-5];
      const luster=.5+.5*Math.cos(t*1.5+s*2);
      c.save();path(c,border);c.clip();
      c.globalCompositeOperation='lighter';c.globalAlpha*=.31+.56*luster;
      poly(c,[up,ice,vein,ax],linear(c,...up,...ax,'#19274d','#3b8be2','#b9f9ff','#738ef4','#d9d6ff'),'#68dbff',.7);
      poly(c,[ax,joint,vein],linear(c,...ax,...vein,'#ad79ff','#9d83da','#102552'));
      poly(c,[ax,[s*31,32],[s*34,45],down],linear(c,...ax,...down,'#ac59ee','#161f79','#a954df','#edb2ff'),'#d9acff',.67);
      beam(c,[ax,[s*19,-9],up],'#6d96e9',.64);c.restore();
      glint(c,ax[0]*amount+up[0]*(1-amount),ax[1]*amount+up[1]*(1-amount),5+thump*3,'#6ecbff');
    }
    for(let i=0;i<phase;i++){
      const s=i===1?-1:1;
      c.save();if(i===2)c.scale(1,-1);
      beam(c,[[6*s,84],[11*s,56],[8*s,49],[23*s,45],[21*s,38],[35*s,23]],'#e78aff',1.26);
      glint(c,23*s,45,6,'#db69ff');c.restore();
    }
    if(flash){c.save();c.globalAlpha*=flash*.57;poly(c,border,'#dcf5ff');c.restore()}
    glint(c,...up,7+charge*6,'#7ebaff');glint(c,...down,8+thump*3,'#d544ff');
    drawShards(true);
  }

  function obsidian(){
    return cached('obsidian',512,512,g=>{
      const rnd=seed(44);
      g.translate(256,256);g.beginPath();g.arc(0,0,255,0,tau);g.clip();
      const shell=g.createRadialGradient(22,44,4,0,0,255);
      for(const [at,tint]of [[0,'#020104'],[.65,'#040309'],[.84,'#0d0a20'],[.94,'#05030d'],[.985,'#292445'],[1,'#f9894b']])shell.addColorStop(at,tint);
      g.fillStyle=shell;g.fillRect(-256,-256,512,512);
      // Black polished plates pick up the curved reflections of the cathedral.
      const rim=linear(g,0,-250,0,-105,'#9dbbff','#364779','#0a0a13','#070711');
      g.fillStyle=rim;g.beginPath();g.arc(0,0,251,3.63,5.87);g.bezierCurveTo(160,-180,-103,-237,-221,-113);g.fill();
      for(let j=0;j<6;j++){
        const r=245-18*j;
        g.beginPath();g.ellipse(-25,17,r,r-9,-.44,4.25,5.62);
        stroke(g,j%2?'#19102d':'#0a0b17',j+2);
      }
      for(let i=0;i<10;i++){
        g.save();g.rotate(3.66+i*.216);
        beam(g,[[263,-12],[234,-8],[228,-17],[189,-11],[136,-16]],'#070914',4);
        beam(g,[[263,-9],[234,-5],[228,-14],[189,-8]],'#adc5ff54',1);
        g.restore();
      }
      // Fine branching cracks catch light under the glossy outer layer.
      for(let i=0;i<5;i++){
        const pathPoints=[];
        for(let j=0;j<12;j++){
          const y=-268+48*j;
          pathPoints.push([(i<3?141+i*48:-185-(i-3)*46)+rnd()*42-y*y*.00124*(i<3?1:-1),y]);
        }
        beam(g,pathPoints,'#00010b',5);
        for(let j=0;j<11;j++){
          const [x,y]=pathPoints[j],next=pathPoints[j+1];
          const branch=[[x,y],[x+16,y-5],[x+29,y-2],[x+46,y-18]];
          beam(g,branch,'#00010b',3.5);
          if(i>2)continue;
          const width=1+rnd()*1.2;
          beam(g,[[x,y],next],'#761ec454',7);
          beam(g,[[x,y],next],'#c682ffbd',width);
          beam(g,branch,'#9c51ff95',1);
          if(j%2===0){spot(g,x,y,19,'#7522bf');spot(g,x,y,5,'#ffe6ff')}
        }
      }
      g.globalAlpha=.34;
      for(let i=0;i<460;i++)g.fillRect((rnd()-.5)*512,(rnd()-.5)*512,1.6,1.8);
    });
  }
  function iris(){
    return cached('pupil',256,256,g=>{
      const rnd=seed(168);g.translate(128,128);
      const color=g.createRadialGradient(0,0,0,0,0,127);
      for(const [k,col]of [[0,'#fff3ff'],[.18,'#efa7ff'],[.39,'#b143f6'],[.76,'#491480'],[.955,'#15092d'],[1,'#f4cd7d']])color.addColorStop(k,col);
      g.beginPath();g.arc(0,0,127,0,tau);g.fillStyle=color;g.fill();
      for(let i=0;i<180;i++){
        g.rotate(tau/180);
        beam(g,[[23+rnd()*34,0],[115-rnd()*23,(rnd()-.5)*13]],i%2?'#e695ff6c':'#18012392',.9+rnd()*2.4);
      }
    });
  }

  // Reuse the Sovereign's projected ring segments, including their original
  // beat locks, missing sectors, depth sort and attack-independent rotation.
  function orbits(c,r,rings,front,flash,phase,alpha){
    c.save();c.scale(r/100,r/100);
    const gold=linear(c,-115,15,115,-15,'#b27832','#fff1b4','#9c5a1f','#f1c977','#fff6d9','#9e6027','#ffe8a0');
    const cool=linear(c,-30,-70,73,66,'#b07d4b','#fff7de','#705034','#cea059','#ffe093');
    c.lineCap='round';c.lineJoin='round';
    for(let i=0;i<rings.length;i++){
      const ring=rings[i];if(!ring)continue;
      for(const s of ring.segs){
        let pen=false,first=null;
        c.beginPath();
        for(const p of s.pts){
          if((p[2]>=0)!==front){pen=false;continue}
          const x=100*p[0],y=100*p[1];
          if(!pen){c.moveTo(x,y);if(!first)first=[x,y]}else c.lineTo(x,y);
          pen=true;
        }
        if(!first)continue;
        c.globalAlpha=alpha*ring.alpha*(front?.95:.78);
        const w=ring.w*100/r*(front?.29:.22);
        stroke(c,'#211621',w+1.35);
        stroke(c,s.gold?gold:cool,w);
        stroke(c,'#fff7dd88',w*.26);
        if(ring.lockFlash>.02){
          c.globalAlpha*=ring.lockFlash;
          stroke(c,'#fff7d0',w*1.75);
        }
        if(front&&i<phase)glint(c,...first,3.5+flash*3,'#ff902a');
      }
    }
    c.restore();
  }
  function eclipse(c,r,{appear,open,gx,charge,flash,ph,thump,motion}){
    if(!(r>0&&appear>0))return;
    c.save();c.globalAlpha*=appear;c.scale(r/100,r/100);
    c.drawImage(obsidian(),-100,-100,200,200);
    c.beginPath();c.arc(0,0,99.5,0,tau);
    stroke(c,linear(c,0,-99,0,99,'#fee9b4','#7184c6','#34213c','#b88943','#fff5db'),1.5+1.7*flash);
    const rim=linear(c,-81,5,81,-2,'#fff3d4','#b9853e','#fff09f','#c78944','#ffefbf','#a5692f','#fff0ac');
    const x=gx*34,h=50*open,beat=motion?thump:0;
    function lens(y){
      c.beginPath();c.moveTo(-81,0);
      c.bezierCurveTo(-52,0,-37,-y,0,-y);c.bezierCurveTo(37,-y,52,0,81,0);
      c.bezierCurveTo(52,0,37,y,0,y);c.bezierCurveTo(-37,y,-52,0,-81,0);
      c.closePath();
    }
    lens(h);stroke(c,'#462316',8);stroke(c,rim,5.5);
    if(open>.02){
      c.save();lens(h);c.clip();
      c.fillStyle=linear(c,-72,0,72,0,'#ffd372','#653e20','#1d0a13','#180413','#482d1a','#ffde83');
      c.fillRect(-85,-55,170,110);
      const ir=30+ph*2;
      c.drawImage(iris(),x-ir,-ir+1,ir*2,ir*2);
      const half=(6-3.3*charge+.65*beat);
      c.beginPath();c.moveTo(x,-ir);
      c.quadraticCurveTo(x-half*2,1,x,ir);
      c.quadraticCurveTo(x+half*2,1,x,-ir);c.closePath();
      c.fillStyle='#04000a';c.fill();stroke(c,'#ffc2ff',1.2);
      glint(c,x+half*.65,-h*.54,3.4+charge*6,'#ffe6ff');
      if(charge||flash){
        c.globalCompositeOperation='lighter';c.globalAlpha*=Math.min(.85,charge*.53+flash*.37);
        c.fillStyle='#fff2d6';c.fillRect(-85,-52,170,106);
      }
      c.restore();
    }
    lens(h);stroke(c,flash>.5?'#fff9ec':rim,1.35+charge*1.4);
    glint(c,-14,-h-1.3,4+beat*2.7+charge*4,'#fecd82');
    if(ph>=3)glint(c,62,-78,14+beat*4,'#ffe2a5');
    c.restore();
  }

  // sixths of a turn after `beats`, spread over `n` clicks; the last ones are the longest
  function wind(beats,n){
    n=Math.max(1,Math.min(6,n));let sum=0;
    for(let i=0;i<n;i++)sum+=smooth(beats,i,i+.42)*(i<n-(6%n)?Math.floor(6/n):Math.floor(6/n)+1);
    return sum%6;
  }
  const seats=[];                          // Hexatron's six blades, in canvas pixels
  const painters={cube,hex,tri,prism};
  function draw(c,kind,r,o){
    if(!Object.prototype.hasOwnProperty.call(painters,kind)||!(r>0))return false;
    c.save();
    try{
      // Keep the shard satellites and rotating plate corners under the HUD.
      // Only the art is fitted. Boss anchors and shot origins are unchanged.
      const fit=kind==='prism'?.83:kind==='hex'?.94:1;
      c.scale(r*fit/100,r*fit/100);c.lineJoin='round';c.lineCap='round';
      painters[kind](c,{...o,clock:o.motion?o.t:0,thump:o.motion?(1-o.beat)**3:0,heat:heat(o.attack,o.t)});
    }finally{c.restore()}
    return true;
  }
  window.RVWarden=Object.freeze({draw,eclipse,orbits,seats});
})();

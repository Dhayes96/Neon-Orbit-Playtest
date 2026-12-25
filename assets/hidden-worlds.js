// Read-only encounter artwork. Keep a single landscape and the current actor
// in memory. No frame loop, RNG, input listeners, save or clock ownership.
(() => {
'use strict';
const pi=Math.PI, tau=pi*2, {sin,cos}=Math;
const rnd=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const frac=x=>x-Math.floor(x);
function paint(g) {
  const line=(color,w)=>{if(color){g.strokeStyle=color;g.lineWidth=w;g.stroke();}};
  function fill(c){if(c){g.fillStyle=c;g.fill();}}
  function path(points,c,s,w=.6) {
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    if(c)g.closePath();
    fill(c);line(s,w);
  }
  function oval(x,y,u,v,c,s,w=.6){
    g.beginPath();g.ellipse(x,y,u,v,0,0,tau);fill(c);line(s,w);
  }
  function box(x,y,u,v,c){g.fillStyle=c;g.fillRect(x,y,u,v);}
  function grad(x,y,X,Y,...colors){
    const l=g.createLinearGradient(x,y,X,Y);
    colors.forEach((c,i)=>l.addColorStop(i/(colors.length-1),c));return l;
  }
  function flare(x,y,u,v,c,a=1){
    g.save();g.translate(x,y);g.scale(u,v);g.globalAlpha*=a;
    const l=g.createRadialGradient(0,0,0,0,0,1);
    l.addColorStop(0,c);l.addColorStop(.32,c+'86');l.addColorStop(1,c+'00');
    box(-1,-1,2,2,l);g.restore();
  }
  return {g,path,oval,box,grad,flare};
}
let world,actor;
function bake(w,h,scale,fn){
  const c=document.createElement('canvas');
  c.width=Math.ceil(w*scale);c.height=Math.ceil(h*scale);
  const g=c.getContext('2d');g.scale(c.width/w,c.height/h);
  g.lineJoin='round';fn(paint(g));return c;
}
// Background coordinates span 1000 units vertically. Width grows with the display.
function orbital(p,w,green,R){
  const {g,box,oval,path,grad,flare}=p;
  box(0,0,w,1000,grad(0,0,0,870,...(green?['#030708','#17271e','#0a1412']:['#040711','#0a1327','#325381'])));
  for(let i=0;i<690;i++){
    const x=w*R(),y=750*R(),s=R()**6*1.7+.44;
    box(x,y,s,s,i%6?'#adc4f078':'#f6f1ffd8');
    if(s>2)flare(x,y,6,6,'#a1bfff',.3);
  }
  // Split atmospheric rim, dark terminator and fractured surface.
  const x=w*.73,y=green?275:169,r=green?375:Math.min(w*.185,176);
  const air=green?'#bdffa3':'#65b7ff';
  flare(x+r*.58,y-r*.62,r*1.2,r*1.1,air,.25);
  g.save();g.translate(x,y);g.rotate(.65);
  oval(0,0,r,r,grad(0,-r,0,r*.36,air,green?'#29402a':'#153565','#0c171d','#040916'));
  g.clip();
  for(let i=0;i<875;i++){
    const a=R()*tau,b=R()*r;
    oval(cos(a)*b,sin(a)*b,1+R()*r*.085,1+R()*r*.039,i%2?'#01091534':'#e5fff317');
  }
  oval(-.08*r,.19*r,r*1.05,r*1.09,grad(0,-r,0,0,'#02071175','#03060ae6'));
  oval(0,0,r,r,null,grad(0,-r,0,0,'#fff','#fff0'),5);
  g.restore();
  if(green){
    for(const [xx,yy,k,tilt] of [[w*.38,352,690,-.38],[w*.45,100,630,.31]]){
      g.save();g.translate(xx,yy);g.rotate(tilt);g.scale(1,.73);
      oval(0,0,k,k,null,'#11191b',62);oval(0,0,k+29,k+29,null,'#697164',3);
      for(let j=0;j<135;j++){
        g.rotate(tau/135);box(-13,k-31,26,56,grad(0,k-30,0,k+27,'#566056','#27302f','#111a16','#394133'));
        for(let q=0;q<5;q++)box(-10+R()*17,k-23+R()*42,3,4,R()<.17?'#bded68':'#0c1715');
      }
      g.restore();
    }
    return;
  }
  const cy=568+w*2.15,rad=w*2.15;
  flare(w*.59,572,w*.89,133,'#60a9ff',.66);
  oval(w*.5,cy,rad,rad,grad(0,568,0,973,'#81baf6','#1b3552','#0a1929','#050b18'),air,6);
  g.save();g.clip();
  for(let i=0;i<1750;i++){
    const x=R()*w,d=R()**2*460;
    oval(x,568+d,4+42*R(),.6+7*R(),i%3?'#060f241e':'#bddbff16');
  }
  g.restore();
  flare(w*.63,570,w*.5,17,'#bef5ff',.8);
}
function industrial(p,w,R){
  const {g,box,grad,path,flare}=p;
  box(0,0,w,1000,grad(0,0,0,625,'#180818','#641932','#8c2735','#45142a'));
  for(let i=0;i<85;i++)flare(R()*w,650-R()*490,15+R()*100,60+R()*85,i%3?'#291326':'#eb4737',.26);
  for(let j=0;j<3;j++){
    for(let i=0;i<26;i++){
      const x=w*R(),s=(8+R()*36)*(j+1)*.68,y=570-(.2+Math.abs(x/w-.5))*R()*600;
      box(x,y,s,660-y,grad(x,y,x+s,y,'#4e1d28','#230f1d','#76242e'));
      box(x+s*.28,y-40,s*.18,40,'#261223');
      for(let n=0;n<20;n++)box(x+R()*s,y+R()*(570-y),R()*6+1,1+R()*3,n%6?'#ab2e24':'#ff8739');
      if(i%5===1)for(let k=0;k<13;k++)flare(x+s*.36+sin(k)*6-k,y-42-7*k,k*2+13,k*2+18,'#be7679',.21);
    }
    g.save();g.translate(0,290+j*117);g.transform(1,(j%2?1:-1)*.08,0,1,0,0);
    box(0,0,w,16,'#1c0c16');
    for(let k=0;k<w;k+=38){
      path([k,1,k+19,-15,k+38,1],null,'#2e1017',3);
      box(k+3,5,9,2,'#fc4c18');
      if(k%152===0)box(k,16,9,300,'#1d0c18');
    }
    box(0,-17,w,2,'#36131c');g.restore();
  }
  flare(w*.5,590,w*.9,345,'#ff3820',.67);
}
function court(p,w,R){
  const {g,box,path,oval,grad,flare}=p;
  box(0,0,w,1000,grad(0,0,0,610,'#565764','#e2ddd9','#bca98f'));
  for(let j=0;j<3;j++){
    const radius=145+j*119;
    oval(w*.5,23,radius,radius*.4,null,'#424451',24);
    oval(w*.5,26,radius,radius*.4,null,'#f6dcb7',4);
  }
  for(const dir of [-1,1]){
    g.save();g.translate(w/2,0);g.scale(dir,1);
    for(let i=0;i<14;i++){
      const x=(i+1)*w/25,u=w/23;
      g.save();g.translate(x,0);g.transform(1,0,.025+i*.005,1,0,0);
      box(0,0,u,655,grad(0,0,u,0,'#474450','#9d9894','#696976','#383845'));
      box(2,80+100*R(),3+R()*4,300,'#fffde1');box(10,2,u*.21,470,'#ffffff40');
      for(let j=0;j<5;j++)box(0,R()*430,u,2,'#20212b88');
      g.restore();
    }
    for(let j=0;j<14;j++){
      const x=w*(.06+j*.035),y=545-j*11;
      box(x,y,w*.05,680-y,grad(x,y,x+w*.05,y,'#746b6d','#d7cabb','#857d7c'));
      box(x+1,y,2,82,'#fffddd');box(x,y,w*.05,1.6,'#f9ecd4');
    }
    g.restore();
  }
  for(let i=0;i<28;i++){
    const u=w*(.06+i*.0105),y=504+i*5;
    box(w*.5-u,y,u*2,5,'#605b62');box(w*.5-u,y,u*2,1.7,'#c6bcb1');
  }
  flare(w*.5,22,183,750,'#ffffff',.86);
  flare(w*.5,627,w*.77,117,'#fff4cf',.53);
}
function deck(p,w,kind,R){
  const {g,box,grad,path,flare}=p,hell=kind==='hell',hall=kind==='ascend';
  const y0=hall?639:605;
  const edge=hall?'#f7dfbe':hell?'#ff6121':'#bbef55';
  box(0,y0,w,1000-y0,grad(0,y0,0,1000,...(hell?['#693041','#241824','#0b0912']:hall?['#b9ae9f','#474451','#222333']:['#4d5146','#1a2225','#050a10'])));
  for(let k=-12;k<13;k++){
    const x=w*.5+k*w*.035;
    path([x,y0,w*.5+k*w*.28,1005],null,'#0a0e1985',1);
  }
  for(let j=0;j<16;j++){
    const z=(j/15)**2, y=y0+z*(1010-y0),s=4+z*71;
    box(0,y,w,.9+z*2,'#0507137d');box(0,y+1,w,.8,'#fff3bf38');
    if(hall)continue;
    for(const dir of [-1,1]){
      g.save();g.translate(w*.5,y);g.scale(dir,1);
      const x=w*(.10+z*.29+R()*.10);
      if(hell){
        box(x,0,w,s,grad(0,0,0,s,'#4b0a16','#ff5716','#fff177'));
        for(let i=0;i<17;i++)box(x+R()*w*.3,0,s*R()*.35,s*R(),'#20091599');
      }
      const d=hell?0:-s*.72;
      path([x,d,x+s,-s*.34+d,w,-s*.34+d,w,d],hell?'#482732':'#62645d',edge,.6);
      box(x,d,w,s*.26,hell?'#240d16':'#101614');
      for(let i=0;i<6;i++)box(x+R()*w*.4,d+2,s*.32,.7+s*.04,edge);
      flare(x,d+s*.27,s*1.42,s,edge,hell?.56:.18);
      g.restore();
    }
  }
  for(let j=0;j<1600;j++)box(R()*w,y0+R()*(1000-y0),R()*14,.9,R()<.5?'#00000035':'#fff8e424');
  if(hall)for(const k of [.18,.35,.68,.84]){
    flare(w*k,y0,6,240,'#fff5de',.45);flare(w*k,y0,83,4,edge);
  }
  box(0,0,w,1000,grad(0,0,0,960,'#03061375','#0c051016','#05061955','#03071859'));
}
function sky(ctx,kind,W,H,t,motion,alpha,dpr){
  if(!['hell','contact','ascend','fleet'].includes(kind)||W<=0||H<=0)return false;
  const w=W*1000/H,key=[kind,W,H,dpr].join('/');
  if(!world||world.key!==key){
    world=null;
    const image=bake(w,1000,Math.min(1.52,(dpr||1)*H/1000,1700/w),p=>{
      const R=rnd(1007);
      if(kind==='hell')industrial(p,w,R);
      else if(kind==='ascend')court(p,w,R);
      else orbital(p,w,kind==='fleet',R);
      if(kind!=='contact')deck(p,w,kind,R);
    });
    world={key,image};
  }
  ctx.save();
  ctx.globalAlpha*=alpha;
  ctx.drawImage(world.image,-3,-3,W+6,H+6);
  if(motion){
    const c=kind==='hell'?'#ff6b23':kind==='fleet'?'#c0f842':kind==='ascend'?'#fff7d9':'#d1f1ff';
    ctx.fillStyle=c;
    for(let i=0;i<42;i++){
      const u=frac(i*.278+t*(kind==='contact'?0:.025+.009*(i%4)));
      const x=frac(i*.618)*W+sin(i+t*.36)*3;
      ctx.globalAlpha=alpha*(.39+.24*sin(i+t*1.47))*sin(u*pi);
      ctx.fillRect(x,(kind==='contact'?.54:.91)*H*(1-u),.7+i%2,kind==='hell'?3:1.4);
    }
  }
  ctx.restore();return true;
}

// Cache fine engraving and the separate articulated pieces, in local model space.
function plates(id,body,extent=150,factor=3) {
  if(!actor||actor.id!==id){
    actor=null;
    const layers=body.map(fn=>bake(extent*2,extent*2,factor,p=>{
      p.g.translate(extent,extent);
      fn(p);
      const R=rnd(384);
      p.g.globalCompositeOperation='source-atop';
      for(let k=0;k<13800;k++){
        p.box(R()*extent*2-extent,R()*extent*2-extent,R()*1.85+.12,.31+R()*.5,R()<.48?'#c5e0ff27':'#00000032');
      }
    }));
    actor={id,layers};
  }
  return (g,i=0)=>g.drawImage(actor.layers[i],-extent,-extent,extent*2,extent*2);
}
function serpent(p){
  const {g,grad,oval,box,path,flare}=p;
  const R=rnd(407);
  // A segmented spine, with the convex edge swapping sides as it turns.
  const tracks=[
    [-148,68,-90,8,-55,109,-4,101],
    [-4,101,92,75,77,51,30,39],
    [30,39,-45,20,-106,11,-65,-37],
    [-65,-37,-48,-64,-10,-67,39,-43]
  ];
  function curve(f){
    const i=Math.max(0,Math.min(3,Math.floor(f))),q=f-i,n=1-q,a=tracks[i];
    const v=j=>n*n*n*a[j]+3*n*n*q*a[j+2]+3*n*q*q*a[j+4]+q*q*q*a[j+6];
    return [v(0),v(1)];
  }
  for(let i=0;i<49;i++){
    const f=i/12,[x,y]=curve(f),[u,v]=curve(f+.018),[a,b]=curve(f-.018);
    const r=(8+Math.min(18,i*.98))*(i>39?1-.027*(i-39):1);
    const side=cos(Math.atan2(v-b,u-a))>0?1:-1;
    g.save();
    g.translate(x,y);g.rotate(Math.atan2(v-b,u-a));g.scale(r/24,r/24*side);
    oval(0,0,24,24,grad(0,-23,0,24,'#6c1e32','#230b1b','#ed4c17','#310817'));
    path([-14,-19,-28-R()*16,-34,-12,-31,5,-20,11,-13],grad(-22,-30,-1,-10,'#eb4f46','#5c1526','#0f0910'),'#812936');
    path([-12,-18,-2,-27,17,-22,13,-16,12,9,-2,18,-19,10],grad(-7,-23,7,11,'#ff7555','#911b33','#330c1c','#1e0c13'),'#100814');
    path([-15,-15,3,-25,9,-25,-1,-16,-6,-1],grad(-11,-19,6,-4,'#fe5853','#571225','#240e16'));
    path([-1,-16,12,-14,6,-4,-12,6,-3,-5],'#521020','#972333',.45);
    path([-5,-19,9,-24,14,-21],null,'#fc5956',.55);
    path([-3,9,3,8,12,1,9,17,3,23,-4,20],grad(0,6,3,23,'#360715','#150815','#ff3f11'),'#130914');
    for(let k=0;k<3;k++){
      const xx=2+2.5*k;
      path([xx,7-k,xx+1.1,7-k,xx-1.7,17+k,xx-3.4,17+k],grad(1,5,3,17,'#eb3210','#ffdb55','#ff4213'));
    }
    flare(5,14,10,14,'#ff5812',.37);
    for(let k=0;k<5;k++)box(-7+R()*14,-20+R()*20,1,.35,'#ffd7c199');
    g.restore();
  }
  // Swept crown, cheek vents and a serrated upper snout.
  g.save();g.translate(33,-48);
  function blade(points,x,y) {
    path(points,grad(x,y,x+3,y+14,'#ffa889','#ad2436','#351024','#180911'),'#26091b',.6);
    path(points.slice(0,6),null,'#ff6861',.5);
  }
  blade([-39,-53,-21,-38,9,-34,35,-10,13,-10,-15,-23],-15,-37);
  blade([-45,-37,-16,-24,17,-25,31,-9,14,0,-17,-11],-16,-26);
  blade([-28,-47,-5,-32,24,-29,44,-4,28,-4,2,-19],-4,-31);
  path([-11,-9,10,-21,40,-10,65,7,72,16,66,25,26,17,-8,24,-30,1],
    grad(0,-17,0,25,'#b12330','#3d101e','#120916','#6d1417'),'#120719',1);
  for(let j=0;j<3;j++){
    const h=2+j*7;
    path([-19+j*4,h-4,10+j*3,h+1,21,h+7,-5,h+5],grad(-10,h,20,h,'#ce2109','#ffcd3d','#dc2505'));
    path([-22,h-7,8,h-3,18,h+2,-16,h-3],'#310d16','#c42e22');
  }
  blade([-22,-11,15,-15,39,-8,52,2,25,0,0,-3],4,-14);
  blade([0,-28,15,-25,32,-16,54,1,36,-6,19,-10],21,-19);
  path([20,-4,35,-3,51,6,34,10,19,6],'#080411');
  path([26,-2,40,1,46,6,35,5],'#ff6416');
  path([33,0,41,3,43,5,36,4],'#fff57f');
  flare(38,3,18,7,'#ff5900',.78);
  blade([23,10,39,8,52,6,62,8,42,14,22,13,3,8],34,7);
  blade([42,-7,61,1,72,12,72,18,63,11,50,6],52,1);
  path([55,3,62,6,66,11,58,9],'#0b0713');
  path([33,15,66,12,66,18,42,21],'#ff590a');
  for(let i=0;i<9;i++){
    const x=34+i*3.7,y=17-i*.22;
    path([x,y,x+3.5,y-.6,x+1,23+R()*6],grad(x,y,x,26,'#ff7722','#fff8ce'));
  }
  flare(34,24,30,20,'#ff3c09',.55);g.restore();
}
function jaw(p){
  const {path,grad,flare}=p;
  path([0,0,12,3,35,5,43,0,37,11,29,11,34,17,19,11,11,17,8,9,-5,5],
    grad(10,-2,12,15,'#ff7315','#68121c','#150910','#e24429'),'#3a0f1e');
  path([2,1,15,4,36,7,39,4,26,5,11,2],'#ff6119');
  for(let j=0;j<7;j++){
    const x=9+4*j;
    path([x,4,x+3,5,x+3,1-j*.7],'#ffc87a');
  }
  flare(4,1,15,9,'#ff7e0d');
}
function serpentLive(p,t,o,put){
  const {g,path,flare}=p;
  g.save();g.translate(61,-28);
  g.rotate(.37+.22*(1-o.hp)+sin(t*2.1)*.08+(o.attack?.locked?.12:0));put(g,1);g.restore();
  put(g);
  flare(70,-45,10,4,'#ffb72e',.4+o.flash*.51);
  flare(67,-26,18,16,'#ff920d',.48+.27*sin(t*2)+o.flash*.37);
  for(let i=0;i<o.phase;i++){
    const x=[15,-60,39][i],y=[-48,-3,44][i];
    path([x,y,x-7,y-2,x+1,y+6,x-2,y+12],null,'#f83',1.1);
    flare(x,y,15,11,'#ff360e',.52);
  }
  if(o.flash>.01)flare(22,-34,78,50,'#ffd280',o.flash*.72);
}
function saucer(p){
  const {g,grad,path,oval,flare}=p;
  flare(0,0,135,55,'#8947f8',.26);
  const rim=grad(-119,0,119,0,'#b2ceff','#032341','#222133','#020314','#a5b7ed','#050818','#040b19','#283148','#f7f6ff');
  const dome=grad(-119,-11,119,0,'#6f8dca','#0b1325','#0a0d23','#261638','#08091d','#252e48','#e9eaff');
  for(const s of [1,-1]){
    g.save();g.scale(1,s);
    g.beginPath();g.moveTo(-120,0);
    g.bezierCurveTo(-93,-20,-58,-16,-28,-27);
    g.quadraticCurveTo(0,-35,28,-27);
    g.bezierCurveTo(62,-16,91,-22,120,0);
    g.quadraticCurveTo(0,11,-120,0);
    g.fillStyle=s===1?dome:grad(0,-28,0,3,'#52316f','#020614','#17182a','#040819');
    g.fill();g.strokeStyle=rim;g.lineWidth=.76;g.stroke();g.clip();
    for(let i=-14;i<=14;i++){
      const u=i/15,x=sin(u*1.57)*118;
      path([x,4,x*.89,-7,x*.59,-14,x*.42,-25],null,'#899bad43',.43);
      path([x+.68,4,x*.89+.68,-7,x*.59+.68,-14,x*.42+.68,-25],null,'#010613',.59);
    }
    for(let j=0;j<4;j++){
      const x=58-j*12,y=-16-j*4;
      oval(0,y,x,7-j,grad(-x,0,x,0,'#5f597f','#0d0920','#362150','#0b0819','#a695cc'),rim,.56);
      oval(0,y-1,x*.94,5.5-j,'#0d0a22','#cf85ff',.57);
    }
    flare(0,-28,29,12,'#a63dff',.85);oval(0,-28,11,1.6,'#f3c2ff');
    g.restore();
  }
  oval(0,0,119,9,'#0507199c',rim,.9);
  for(const s of [-1,1]){
    g.save();g.scale(s,1);
    for(const [x,y,w]of [[47,8.1,27],[101,4.5,11]]){
      g.save();g.translate(x,y);g.rotate(x>99?-.21:-.052);
      path([0,0,w,-.6],null,'#16c9ff',1.8);
      path([1,0,w-2,-.6],null,'#ebffff',.82);
      flare(w*.49,0,w*.83,4,'#32b7ff',.41);g.restore();
    }
    g.restore();
  }
  flare(0,7,38,2,'#9354ff',.6);flare(0,0,1.7,22,'#ab79ff',.42);
  flare(0,-30,40,16,'#b020ff',.62);oval(0,-29,8,1.4,'#fff3ff');
}
function saucerLive(p,t,o,put){
  const {g,grad,oval,path,flare}=p;
  g.rotate(.046*sin(t*.86)-.16*(1-o.arrival));
  const power=o.attack?.locked?.45:.24;
  path([-8,28,8,28,49,136,-49,136],grad(0,28,0,136,'#a777ff66','#8132fc0d','#8d37ff00'));
  put(g);
  for(const y of [-29,29]){
    flare(0,y,32,16,'#aa60ff',power+.23*(1-o.beat));
    flare(0,y,17,4,'#ffdeff',power+.18*sin(t*1.6));
  }
  for(let j=0;j<o.phase;j++){
    const x=[63,-83,-47][j];
    oval(x,6,9,2.7,'#090812');flare(x,6,10,4,'#ffa552',.48);
  }
  if(o.flash>.01)flare(0,0,113,35,'#babdfa',o.flash*.78);
}

// Ivory ceramic over nested gunmetal pistons. The scales hang separately so
// their beam can pivot without affecting the staff, its hand or the attack clock.
function archon(p){
  const {g,path,grad,box,oval,flare}=p;
  const R=rnd(711);
  function shell(points,x,y,u,v,burn=false){
    const face=burn?['#ffcb82','#b46c41','#4a251b','#f98548']:['#fffefa','#d1cabc','#71737a','#e5dfd0'];
    path(points,grad(x,y,u,v,...face),'#181a20',.85);
    path(points.slice(0,6),null,burn?'#ffcf97':'#fffcea',.53);
  }
  const joint=(x,y,r)=>{
    oval(x,y,r,r,grad(x-r,y-r,x+r,y+r,'#090c13','#666a70','#141415','#858688','#151417'),'#0a0b0f',1);
    oval(x,y,r*.68,r*.68,'#15181e','#7b838b',.7);
    oval(x,y,r*.33,r*.33,'#303338','#0a0f12',.73);
  };
  const dark=(x,y,X,Y)=>grad(x,y,X,Y,'#7c8385','#0b1017','#393e44','#0e1015','#72767c');
  // Ground contact. Tall contra-rotating hip and knee armour sets.
  oval(-2,105,83,6,'#231d2065');
  for(const d of [-1,1]){
    g.save();g.scale(d,1);
    g.transform(1,0,d<0?.065:-.014,1,0,0);
    path([7,2,20,-14,38,7,44,51,30,66,12,35],'#181923');
    joint(14,6,11);
    path([17,3,31,8,44,33,30,39,17,23],dark(18,0,40,0),'#090a0f');
    shell([12,0,22,-8,33,2,47,34,35,26,25,13],18,1,42,23);
    shell([18,12,30,16,35,28,30,49,20,38,16,28],18,20,36,30);
    path([34,22,42,32,42,39,31,49],dark(34,19,42,25),'#252326');
    path([27,22,23,35,26,42],null,'#393533',.7);
    joint(34,44,11);
    path([25,44,47,41,55,90,45,99,28,96,23,59],dark(23,33,49,41),'#161618');
    for(let j=0;j<9;j++)path([25,54+j*4,47,50+j*4],null,'#808389',.8);
    shell([44,40,51,55,60,83,48,77,43,59,39,51],40,48,60,76);
    shell([34,33,43,43,45,58,35,78,24,58,25,40],26,43,45,54);
    shell([25,56,34,75,46,56,50,92,39,97,24,87,21,74],25,64,47,87);
    path([28,48,35,55,41,46,36,67,32,61],'#242832');
    path([34,53,35,64],null,'#91f9ff',1.04);
    path([25,75,36,79,46,71],null,'#37373e',.67);
    joint(37,91,7);
    shell([30,87,44,84,59,95,65,104,27,104,24,100],30,91,60,98);
    path([44,84,57,89,61,97,44,94],'#343440');
    path([28,98,44,94,56,98,65,104,24,104],'#92918d','#282835');
    path([24,103,65,102,68,106,23,106],'#302e2b');
    for(let j=0;j<4;j++)box(32+j*7,98,1.2,4,'#454340');
    for(let j=0;j<22;j++)box(26+R()*10,40+R()*48,.55,.74,'#342622aa');
    g.restore();
  }
  // Waist, overlapping abdominal plates and breastplate.
  path([-27,-41,25,-43,14,-2,0,18,-16,0],dark(-14,-26,14,-27),'#090b0e');
  for(let j=0;j<6;j++){
    const y=-43+6*j,l=22-j;
    path([-l,y,0,y+8,l,y,l-2,y+7,0,y+14,2-l,y+7],dark(-l,y,l,y+2),'#292527',.64);
    path([0,y+9,0,y+12],null,'#8de9ff',1.25);
  }
  for(const d of [-1,1]){
    g.save();g.scale(d,1);
    shell([0,-7,15,-14,23,-2,13,32,4,43,0,14],0,0,18,8);
    path([1,1,10,-5,6,19,2,28],'#b3b1ae','#595b5d',.53);
    joint(39,-49,15);
    path([13,-70,36,-66,47,-53,31,-37,4,-32,0,-48],dark(4,-69,16,-34),'#181717');
    shell([0,-62,13,-68,33,-62,36,-54,29,-39,17,-42,0,-28],0,-68,25,-32);
    path([1,-61,23,-59,32,-53,22,-56,6,-55],'#f3f2e8');
    path([0,-30,11,-53,28,-49,31,-43,19,-45,12,-44],grad(3,-44,28,-40,'#33343b','#737577','#aca99e'));
    path([2,-34,11,-50,19,-50],null,'#89e9ff',.86);
    shell([28,-58,37,-72,56,-61,65,-41,51,-49,39,-47],39,-69,52,-44);
    shell([31,-61,40,-73,59,-59,43,-61,32,-55],39,-71,54,-59);
    path([41,-58,60,-50,63,-45,44,-52],'#3e4148');
    for(let j=0;j<4;j++)box(40+3*j,-57+j,1.2,2,'#888686');
    g.restore();
  }
  // Helmet and gorget.
  path([-11,-60,-8,-75,8,-76,12,-62,0,-58],dark(-11,-74,11,-68),'#171621');
  path([-10,-79,-4,-86,5,-86,10,-81,8,-69,0,-64,-8,-69],'#20242b','#080914',1.2);
  for(const d of [-1,1]){
    g.save();g.scale(d,1);
    shell([0,-86,5,-88,12,-80,7,-76,1,-79],0,-88,10,-78);
    shell([6,-76,11,-79,10,-67,5,-69],4,-74,11,-69);
    path([1,-74,8,-76,4,-73,1,-72],'#bdfaff');
    flare(4,-74,7,2.9,'#2cb3ff',.75);
    path([2,-70,6,-72,3,-66,0,-65],'#979897');
    g.restore();
  }
  // Right arm bears the permanent thermal scars.
  path([39,-47,51,-54,67,-29,71,-8,56,-2,43,-30],dark(40,-38,56,-43),'#140d10');
  shell([42,-43,54,-52,61,-31,49,-25],45,-41,59,-35,true);
  joint(56,-23,8);
  shell([49,-19,63,-27,72,-7,65,3,54,-7],54,-17,68,-13,true);
  for(let j=0;j<3;j++)path([52+j*3,-18-j,60+j*4,-6-j],null,'#442318',1.6);
  joint(63,0,7);
  for(let i=0;i<4;i++){
    const x=57+i*4;
    path([x,1,x+3,-1,x+4,9,x+1,14-i,x-1,8],dark(x,2,x+4,3),'#13141a');
    box(x+1,6,2,.66,'#ff9f5a');
  }
  // Bent arm and the staff clasp.
  path([-42,-50,-55,-52,-72,-33,-88,-55,-100,-47,-83,-20,-65,-17,-50,-26],dark(-69,-51,-70,-17),'#1d1821');
  shell([-42,-43,-55,-49,-70,-28,-64,-21,-51,-28],-61,-48,-55,-26);
  joint(-69,-27,10);
  shell([-66,-26,-80,-23,-95,-39,-85,-51,-73,-39],-85,-47,-77,-25);
  box(-93,-92,6,196,grad(-93,0,-87,0,'#99836d','#221b19','#8d7460','#f6d6af','#523923'));
  for(const y of [-87,-77,-37,68,84,101])box(-95,y,10,2,grad(-95,0,-86,0,'#473532','#ffcf81','#3d302d'));
  path([-93,93,-87,93,-82,105,-99,105],dark(-97,99,-82,99));
  for(let i=0;i<4;i++){
    const y=-54+i*4;
    path([-98,y,-86,y-2,-83,y+3,-98,y+4],dark(-96,y,-85,y),'#100f15');
    path([-96,y,-90,y-.7],null,'#ddd8ca',.83);
  }
  flare(-90,105,33,4,'#ffc367',.94);
}
function archonLive(p,t,o,put){
  const {g,box,oval,path,grad,flare}=p;
  put(g);
  g.save();g.translate(-90,-90);
  const angle=sin(t*1.2)*.095;
  g.rotate(angle);
  oval(0,0,25,7,null,'#ffdb9c',1.22);
  path([-27,-1,-11,-6,0,-8,12,-6,27,-1],null,'#fff9e6',1.47);
  path([0,-13,3,-6,0,4,-3,-6],grad(-2,-2,3,-1,'#49392e','#f3eee7','#282623'));
  for(const d of [-1,1]){
    g.save();g.translate(23*d,1);g.rotate(-angle);
    path([-12,21,0,0,12,21],null,'#e3d5bb',.63);
    path([0,0,0,21],null,'#c7a982',.53);
    path([-12,21,12,21,8,25,-8,25],grad(0,21,0,25,'#fffce3','#78533a'));
    oval(0,21,12,2,'#c5f8ff');flare(0,23,18,6,'#8edfff',.75);
    g.restore();
  }
  g.restore();
  const flick=.65+.18*sin(t*1.21);
  flare(0,-37,4,14,'#6cd8ff',flick);
  if(o.attack?.locked)flare(-90,-90,30,15,'#ffe398',.67);
  if(o.flash>.01)flare(0,-36,64,42,'#cefbff',o.flash*.86);
  for(let i=0;i<o.phase;i++){
    const x=[48,-47,4][i],y=[-56,-56,-45][i];
    path([x-5,y-3,x+1,y-1,x,y+3,x+6,y+6],null,'#3d2721',2);
    path([x-5,y-3,x+1,y-1,x,y+3,x+6,y+6],null,'#ff912b',.76);
    flare(x,y,10,8,'#ff6810',.45);
  }
}
const models={dragon:[serpent,jaw],ufo:[saucer],mech:[archon]};
function draw(ctx,kind,r,o) {
  if(!Object.hasOwn(models,kind)||!Number.isFinite(r)||r<=0)return false;
  const put=plates(kind,models[kind],150,kind==='dragon'?2.6:3);
  const t=o.motion?o.t:0;
  const scale=kind==='ufo'?Math.min(o.W*.00355,r*.0148):
    kind==='dragon'?Math.min(o.W*.00375,r*.0112):Math.min(o.W*.0042,r*.0107);
  ctx.save();
  ctx.scale(scale,scale);
  const p=paint(ctx);
  if(kind==='dragon')serpentLive(p,t,o,put);
  else if(kind==='ufo')saucerLive(p,t,o,put);
  else archonLive(p,t,o,put);
  ctx.restore();
  return true;
}
// The hull uses the existing transform and core height. All attack cues, deck
// damage, gun positions and launch timings are still painted by Fleet.
function carrier(low){
  const R=rnd(9189),U=low?560:1000,cw=2.1*U,ch=.78*U,ox=cw/2,oy=ch*.4;
  const c=bake(2100,780,U/1000,p=>{
    const {g,path,box,grad,flare}=p;
    g.translate(1050,312);
    function plates(x,y,w,h,n,light){
      for(let i=0;i<n;i++){
        const a=x+w*R(),b=y+h*R(),l=Math.min(x+w-a,2+R()*w*.13);
        box(a,b,l,1+R()*7,R()<.48?'#060b119e':'#adbec72e');
        if(i%9===0)box(a,b,l,1.6,light);
      }
    }
    // An offset stack of command decks, antennae and recessed red windows.
    for(let i=0;i<48;i++){
      const x=R()*612-306,w=3+R()*29,h=R()*86+55;
      box(x,-86-h,w,h+20,grad(x,0,x+w,0,'#04090e','#66737d','#19212d'));
      if(i%4===0){box(x,-130-h,2,h+24,'#738287');box(x,-131-h,3,3,'#ec5749')}
    }
    for(let i=0;i<6;i++){
      const x=30-i*8,w=90+i*68,y=-206+i*19;
      path([x-w,y+25,x-w*.76,y,x+w*.64,y,x+w,y+18,x+w,y+38,x-w,y+39],
        grad(0,y,0,y+43,'#a7a8a3','#364049','#0a0e13','#485359'),'#171b20',2);
      box(x-w*.72,y+12,w*1.35,5,'#160303');plates(x-w*.7,y+11,w*1.34,10,68,'#fd3024');
    }
    path([-985,-37,-665,-99,-274,-145,288,-143,716,-91,998,-48,943,56,545,156,130,244,-113,243,-674,138,-975,69],
      grad(0,-144,0,233,'#70757b','#111923','#262f39','#04070a','#1c2523'),'#090d11',6);
    for(let side of [-1,1]){
      g.save();g.scale(side,1);
      for(let i=0;i<15;i++){
        const x=i*66,y=-110+x*.074,w=62,h=188-x*.084;
        g.save();g.translate(x,y);g.transform(1,.072,-.21,1,0,0);
        path([0,0,w,0,w+8,24,w+7,h-15,w-6,h,0,h],
          grad(0,0,0,h,'#5a6570','#262d37','#12171a','#38434c','#040509'),'#0c1013',3);
        plates(2,1,w,Math.max(30,h-6),64,'#91a3a0');
        box(0,27,w,8,'#0c0910');box(0,30,w-6,2,'#ff3b29');
        if(i%3===0){box(6,55,25,16,'#0e151b');box(9,56,19,2,'#b3bac1')}
        g.restore();
      }
      path([0,-36,350,-50,995,-19,951,15,283,2,0,25],grad(0,-48,0,25,'#9aa09c','#303944','#080b10'),'#151a20',3);
      for(let j=0;j<23;j++){
        const x=j*42+R()*8,y=-23+x*.02;
        box(x,y,34,7,'#0b0d10');box(x,y,28,2,j%4?'#c12116':'#ff4c28');
      }
      for(let i=0;i<10;i++){
        const x=i*71+104,y=50-i*2;
        path([x,y,x+54,y-5,x+24,y+123-i*6,x-15,y+126-i*6],grad(x,0,x+55,0,'#0b0c0f','#44505b','#10141c'),'#050607',4);
      }
      g.restore();
    }
    for(let i=-2;i<=2;i++){
      g.save();g.translate(i*257,95-19*Math.abs(i));g.transform(1,-i*.051,0,1,0,0);
      const w=i?113:133,h=i?81:105;
      for(let k=0;k<5;k++){
        const a=w-k*8,b=h-k*9;
        path([-a,-24+k*6,a,-24+k*6,a-7,b-12,a-22,b,-a+15,b,-a,b-18],
          ['#15181e','#4c545d','#0b1415','#2f4021','#0c130b'][k],'#050907',3);
      }
      const q=w-43;
      box(-q,8,2*q,h-47,grad(0,8,0,h-40,'#111a05','#506a12','#b8ff39'));
      plates(-q,11,2*q,h-50,83,'#e0ff68');flare(0,h*.44,q*1.24,h*.8,'#aeff17',.39);
      for(let j=-2;j<=2;j++)box(j*q*.43-3,8,6,h-49,'#182411');
      box(-q-3,h-43,2*q+6,3,'#d5ff78');g.restore();
    }
    for(let i=0;i<7800;i++)box(R()*1370-685,R()*124-83,1+R()*2,1,R()<.5?'#00000044':'#b2c1df33');
  });
  return {c,cw,ch,ox,oy,U,key:low?'lo':'hi'};
}
window.RVVeil={sky,draw,carrier};
})();

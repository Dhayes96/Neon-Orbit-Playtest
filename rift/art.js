/* Rhythm Void / Rift Break. Key art drawn in native path ink.
   Obsidian eyes and a reclaimed flight suit for the Eclipse pilot. */
(() => {
'use strict';
const K='#080a1d',P='#fff8de',C='#7affeb',G='#ffce47',M='#ff3698',V='#9963ff',tau=Math.PI*2;
const {sin,cos,abs,min,max,PI}=Math;
const sat=n=>max(0,min(1,n)),smooth=n=>sat(n)**2*(3-2*sat(n));
const seed=x=>{let h=Math.sin(x*1.85+7.9)*22445;return h-Math.floor(h)};
const shapes=new Map();
let g;
function path(d,f,s=K,l=3){
 let p=shapes.get(d); if(!p){p=new Path2D(d);shapes.set(d,p)}
 if(f){g.fillStyle=f;g.fill(p)}
 if(s){g.strokeStyle=s;g.lineWidth=l;g.stroke(p)}
 return p;
}
function done(f,s,w){if(f){g.fillStyle=f;g.fill()}if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke()}}
function poly(a,f,s,w=1){g.beginPath();g.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath();done(f,s,w)}
function line(a,c,w=1){g.beginPath();g.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);done(null,c,w)}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function el(x,y,w,h,f,s,l=1,rot=0){g.beginPath();g.ellipse(x,y,w,h,rot,0,tau);done(f,s,l)}
function dot(x,y,r,c,s,w=1){el(x,y,r,r,c,s,w)}
function arc(x,y,r,from,to,c,w){g.beginPath();g.arc(x,y,r,from,to);done(null,c,w)}
function grad(a,...colors){colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a}
function wash(x,y,r,c){const l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,c);l.addColorStop(1,c.slice(0,7)+'00');rect(x-r,y-r,r*2,r*2,l)}
function use(ctx,x=0,y=0,r=1,a=0){g=ctx;g.save();g.lineJoin='round';g.lineCap='round';g.translate(x,y);if(a)g.rotate(a);if(r!==1)g.scale(r,r)}
function glint(x,y,r,col){poly([x-r,y,x-r*.2,y-r*.17,x,y-r*1.4,x+r*.17,y-r*.2,x+r,y,x+r*.19,y+r*.15,x,y+1.4*r,x-r*.17,y+r*.2],col)}
function weapon(gun,fire,t,big){
 // Orbit pistol, plasma fan, hard-light blade. Hand pivots with the selected tool.
 g.save();g.translate(-fire*5,0);
 path('M7 5L19 -4L34 -4L40 8L27 15L9 16Z','#344554');
 path('M11 8L21 -1 29 0 17 8Z','#e9c88a',null);
 path('M22 -4L30 -6L36 13L28 16Z',G,K,2.3);
 if(gun===2){
  g.save();g.translate(36,3);g.rotate(-.44-.21*fire);
  const reach=big?1.1:1;
  g.scale(reach,1);
  path('M7 -4L68 -7L88 0L67 7L7 5Z','#f752c2',K,4);
  path('M7 -4L68 -7L88 0 68 3 7 4Z','#ffaafd',null);
  path('M8 -2L68 -4L85 0L67 2L8 3Z','#fffde5',null);
  path('M-15 -3L4 -4L9 -16L16 -19 12 0 16 16 9 14 4 5 -15 4Z','#6e50ba');
  dot(9,0,5,G,K,2);dot(9,0,2.1,K);
  if(big)glint(66+sin(t*8)*5,-5,4,P);
  g.restore();
 }else {
  const fan=gun===1,col=fan?'#ff6d36':'#28c8ca';
  path('M30 -7L37 -15 54 -14 62 -8 71 -8 71 6 43 8 41 17 33 17Z',col);
  path('M31 -5L38 -12 54 -11 59 -7 38 -7 32 -2Z',fan?'#ffd464':C,null);
  path('M34 0L64 0 62 7 42 7 40 14 35 14Z',fan?'#ba335a':'#185088',null);
  dot(44,-3,6,K);dot(44,-3,3.5,fan?G:C);dot(45,-4,1.7,P);
  if(fan){
   for(const j of [-1,1]){
    poly([51,0,56,j*13,76,j*17,75,j*3],K,K,2);
    line([61,j*8,74,j*11],G,2.8);line([63,j*8,74,j*11],P,1);
   }
   path('M54 -8L77 -6 77 6 54 8Z','#be446a',K,2.5);
   line([56,-3,76,-3],P,1.5);
   path('M64 -11L69 -11 69 11 64 11Z',G,K,2);
  }else {
   for(let i=0;i<3;i++){el(57+i*6,-1,3.4,11.5-i*1.5,i?C:G,K,2.2)}
   el(74,-1,4,7,K);el(76,-1,2,5,C);
  }
  if(fire>.1){g.save();g.globalAlpha*=fire;poly([76,-1,87,-9,84,-3,100,0,84,3,88,9],P);g.restore()}
 }
 path('M27 3Q33 -4 38 -2Q43 -3 43 4L41 9Q37 14 29 10Z','#272548',K,2.75);
 line([32,3,39,2],P,1.6);
 g.restore();
}
// Three exaggerated pose keys for Phantom Step.
function fist(type,pow,t){
 const kick=type===2,up=type===1;
 const q=pow*pow*(3-2*pow);
 const reach=30+(kick?54:up?38:47)*q;
 g.save();g.rotate(up?(.20-.55*q):kick?(.1-.19*q):-.03);
 if(q>.1){
  g.save();g.globalAlpha*=q;
  for(let i=0;i<5;i++)poly([5,12-i*5,reach+5,7-i*5,reach+3,13-i*5],i%2===0?C:'#345dc1');
  g.restore();
 }
 if(kick){
  poly([3,15,10,27,reach-14,8,reach-9,-5],V,K,4);
  line([14,17,reach-12,0],P,2.3);
  g.translate(reach,0);
  path('M-13 -6L-8 -12L-2 -19L10 -18L10 10L-7 12L-12 10Z','#312664',K,3.9);
  path('M-11 -6L-7 -11L4 -14L3 5L-7 8Z','#7a54ec',null);
  line([7,-15,7,8],C,4);
  line([-6,-6,1,-6],P,2);line([-7,-1,0,-1],P,2);
 }else{
  poly([8,4,15,14,reach-6,9,reach-4,-8,15,-6],V,K,3.5);
  line([15,-3,reach-12,-4],'#d7acff',3);
  use(g,reach,0,1+q*.37,up?-.66:0);
  path('M-8 -9L-16 -6L-14 9L-7 10Z',G,K,3.2);
  path('M-10 -10Q0 -17 9 -10L14 -3L12 6L5 11L-10 10Z','#5130a7',K,3.1);
  path('M-10 -10L1 -12 9 -9 12 -3 7 1 -2 1 -4 6 -10 4Z',C,null);
  line([3,-9,6,-5],K,1.9);line([-3,-9,0,-5],K,1.9);
  line([-8,1,-5,-3,1,-2],K,2.3);g.restore();
 }
 if(q>.58)glint(12,-9,4+q*3,P);
 g.restore();
}
function hero(ctx,p,t=0){
 const big=p.r>45, walk=sin(t*17)*(p.move||0), hurt=sat(p.hurt||0), f=sat(p.fire||0), a=p.a||0;
 const side=p.facing||((cos(a)<0)?-1:1),look=Math.atan2(sin(a),abs(cos(a)));
 use(ctx,p.x,p.y,p.r/45);
 if(!big){el(0,34,35,10,'#0504159b');el(0,35,24,6,'#030411aa')}
 g.scale(side,1);
 if(p.gun===3){g.rotate((p.moveType===2?-.5:p.moveType===1?.24:.18)*f);g.translate(f*5,-f*4)}
 g.translate(-f*1.1,abs(walk)*-3.2+sin(t*3.2)*1.35-hurt*4);
 // Carbon rescue harness, layered flight boots, worn mantle and scavenged optics.
 for(const j of [-1,1]){
  use(ctx,j*13+j*walk*7,28+j*walk*4,1,j*walk*.4);
  path('M-10 -9L7 -8L8 6 15 11 14 17 -10 17 -12 11Z','#202838');
  path('M-10 6L6 3 13 10 -8 11Z','#776046',null);
  line([-9,0,4,-2],'#b59465',2.3);line([-8,14,9,14],C,1.65);g.restore();
 }
 use(ctx,-15,1,1,sin(6*t)*.14+walk*.15);
 path('M0 -6Q-20 -5 -42 -15L-34 -2 -48 3Q-30 10 5 4Z','#24525b');
 path('M-12 -2L-25 5 -44 16 -35 18 -38 26Q-13 21 1 5Z','#192d3f',K,2.6);
 line([-8,5,-30,17],C,1.5);
 line([-14,0,-35,-8],'#94e5ca',2);
 g.restore();
 path('M-31 -10L-21 -14L17 -13L28 -3 24 13 26 27 10 33 -12 33 -26 28 -25 9Z','#273342',K,4);
 path('M-26 -4L-16 1 -21 19 -13 25 5 18 20 21 20 27 2 22 -13 27 -26 25Z','#151b26',null);
 path('M-17 4L-11 20 4 23 17 17 20 1Z','#475464',K,2);
 line([-9,21,-8,31],'#96724d',3);line([14,20,15,30],'#96724d',3);
 line([-8,26,16,24],K,3);rect(-3,24,9,3,'#9e8864');
 path('M-19 1L-16 9L-6 17 7 18 6 14 -4 12 -10 4Z','#231f2a',K,2);
 path('M-19 -2L9 14 21 10 21 15 6 21 -20 7Z','#9f6945',K,2.25);
 line([-12,4,9,16],'#e4c07a',1.6);
 path('M-29 -1Q-43 0 -43 16L-32 21 -22 13 -20 2Z','#344658',K,3);
 path('M-38 -2L-28 -9 -18 0 -23 13 -39 11 -43 7Z','#ab8046',K,2.7);
 path('M-38 -2L-28 -8 -22 1 -28 7 -39 6Z','#e5d9ac',null);
 line([-35,-1,-29,-5],P,2);line([-39,8,-28,9],K,1.7);
 path('M-44 10L-29 14 -30 20 -45 16Z','#405356',K,2);
 line([-42,14,-33,16],C,1.5);
 path('M-42 17L-32 19 -30 27 -37 31 -46 26Z','#242e36');
 line([-43,21,-39,25],P,1.8);
 dot(-9,11,7.7,'#d19843',K,2.8);dot(-8,10,5.4,K);dot(-7,10,2.1,C);
 if(big)glint(-14,7,3,P);
 const behind=look<-.53;
 const tool=()=>{use(ctx,1,2,1,look);if(p.gun===3)fist(p.moveType||0,f,t);else weapon(p.gun||0,f,t,big);g.restore()};
 if(behind)tool();
 use(ctx,0,-21+walk*.72,1,look*.21+sin(2*t)*.04);
 // Soft triangular cranium with dark lacquer eyes and tiny environmental glints.
 const outline='M-35 -9C-35 -44 26 -48 34 -17Q40 1 23 16L14 25Q7 31 0 28Q-8 26 -17 17Q-34 4 -35 -9Z';
 path(outline,hurt>.42?'#f8ffb5':'#87ed55',K,4.5);
 path('M-33 -10Q-23 8 -4 15Q9 23 26 11Q11 32 1 26Q-28 11 -33 -10Z','#23af62',null);
 path('M-30 -10Q-26 -36 6 -35Q20 -33 26 -24Q3 -35 -20 -15L-20 -21Z','#cfff8c',null);
 path('M19 -29Q27 -23 31 -15Q31 -23 19 -29Z',P,null);
 if(big){
  for(let i=0;i<12;i++){let xx=-20+i%5*2.8,yy=4+(i%5)*1.2+Math.floor(i/5)*1.9;dot(xx,yy,.55,'#287b52')}
  line([-22,-24,-15,-29],P,1.9);
 }
 const blink=(t%4.7)>4.59||hurt>.52;
 if(!blink){
  path('M-22 -13Q-9 -17 2 -4Q6 2 6 10Q-19 12 -22 -13Z','#050916',K,1.5);
  path('M14 8Q13 -6 31 -16Q34 4 14 8Z','#050916',K,1.5);
  path('M-17 -10Q-6 -10 0 1Q-6 -5 -15 -4Z','#20413a',null);
  path('M17 2L29 -12Q26 -4 17 2Z','#254838',null);
  path('M-17 -5Q-12 6 3 8Q-15 8 -17 -5Z','#5c9d43',null);
  path('M19 4Q26 -1 29 -5Q27 3 19 4Z','#529944',null);
  el(-11,-8,3.1,1.1,'#b7ff98',null,1,.55);
  el(25,-8,2.6,.85,'#abff94',null,1,-.8);
  if(big){dot(-6,-4,.9,'#dbffcc');dot(22,-5,.58,'#dbffcc')}
 }else{
  path('M-22 -5Q-13 7 4 8M14 7Q24 3 31 -8',null,K,3);
 }
 path('M2 16Q8 19 15 14Q10 21 2 16Z',K,null);
 line([7,12,8,11],K,1);line([11,11,11,12],K,1);
 path('M-37 -14L-29 -18 -23 -6 -22 4 -33 7 -40 0Z','#3e4852',K,2.8);
 path('M-37 -10L-31 -15 -27 -8 -25 2 -32 3 -37 -3Z','#a57347',null);
 line([-34,-9,-30,0],C,2.2);
 g.restore();
 if(!behind)tool();
 g.restore();
}
// Baked ink layer: floor, geometry and shadows. One backing store per active arena.
function shade(x,y,w,h,colors,horiz=false){rect(x,y,w,h,grad(g.createLinearGradient(x,y,horiz?x+w:x,horiz?y:y+h),...colors))}
function bounded(x,y,w,h){g.beginPath();g.rect(x,y,w,h);g.clip()}
function points(x,y,r,n,a=0,sy=1){
 const p=[];
 for(let i=0;i<n;i++){let q=a+tau*i/n;p.push(x+cos(q)*r,y+sin(q)*r*sy)}
 return p;
}
function stipple(x,y,w,h,c,space=6,r=1){
 for(let i=0;i<h/space;i++)for(let j=0;j<w/space;j++){
  const z=(.3+.7*(1-j*space/w))*(.8+seed(j+i*2)*.2);
  dot(x+(j+(i%2)*.5)*space,y+i*space,r*z,c);
 }
}
function stars(w,h,n){
 for(let i=0;i<n;i++){
  let x=w*seed(i*5),y=h*seed(i*11+200),b=seed(i*3+.8);
  if(i%33===3)glint(x,y,1.8+b*2,'#ffdea489');else dot(x,y,.3+b*.92,i%3?'#bde2ff80':'#fac4af9a');
 }
}
function cable(x,y,mirror,c){
 use(g,x,y);g.scale(mirror,1);
 path('M-3 0Q55 15 52 72T106 140',null,K,6);path('M-3 0Q55 15 52 72T106 140',null,c,1.3);
 path('M-3 0Q56 0 61 70T112 146',null,K,3);
 g.restore();
}
function hatches(x,y,w,h,color){
 for(let i=0;i<h;i+=11)poly([x,y+i,x+w,y+i-6,x+w,y+i-1,x,y+i+5],color);
}
function rotor(x,y,R,col,beam){
 use(g,x,y,R/30);
 dot(0,2,29,'#070e1b',K,1.8);dot(0,-1,27,'#182835','#365268',1.9);
 for(let j=0;j<12;j++){g.rotate(tau/12);poly([-4,-23,5,-23,11,-6,-3,-4],j%2?'#0e1427':col,K,1.5)}
 dot(0,0,9,K,col,2);dot(0,0,4,beam);g.restore();
}
function grave(w,h,u){
 shade(0,0,w,h,['#152635','#17223b','#091223']);stars(w,h,390);
 // Drydock rails; hull corridors in the ground, shadowed nose of wrecks at edges.
 for(let j=0;j<2;j++){
  use(g,j?w:0,0);g.scale(j?-1:1,1);
  wash(-8,h*(.28+j*.31),w*.54,'#4abdc438');
  rect(15,0,u*.145,h,'#132c38');rect(19,0,u*.08,h,K);
  for(let z=0;z<h;z+=23){line([12,z+10,53,z-1],'#29494b',5);line([12,z,53,z+12],'#1e2e3d',3)}
  g.restore();
 }
 const L=u*.116;
 shade(L,0,w-2*L,h,['#192838','#1b3041','#142737'],true);
 for(let i=0;i<w;i+=u*.206)line([i,0,i,h],'#071629cc',1.8);
 for(let y=0;y<h;y+=u*.21){
  line([L,y,w*.41,y,w*.41+9,y+9,w-L,y+9],'#0c1525',2.6);
  line([L,y+2,w*.41,y+2,w*.41+9,y+11,w-L,y+11],'#345061',.9);
  for(let x=L+12;x<w-L;x+=61){dot(x,y+16,1.7,'#0b1726');dot(x,y+15,1,'#375869')}
 }
 for(let j=0;j<2;j++){
  use(g,j?w:0,0);g.scale(j?-1:1,1);
  line([L,0,L,h],K,8);line([L,0,L,h],'#29747b',2.4);
  line([L+6,0,L+6,h],'#599da454',1.3);
  for(let y=0;y<h;y+=125){
   rect(6,y,14,107,'#263949');rect(11,y+2,5,89,'#162035');rect(7,y+6,2,15,'#6cb1b3');
   hatches(L-6,y+6,11,54,'#b3804890');
   line([L-14,y+65,L+11,y+65,L+14,y+75,L+24,y+75],'#0b1d29',3);
   rect(L-10,y+97,17,4,'#45a3aa');rect(L-11,y+102,6,2,'#65d8d4');
  }
  g.restore();
 }
 const r=u*.27;
 for(let j=0;j<2;j++){
  const y=h*(j?.72:.24);
  cable(j?w:0,y+36,j?-1:1,'#427488');
  use(g,j?w+2:-2,y,r/100,j?2.8:-.32);
  // Severed half of a saucer with broken armor, ribbing and an exposed turbine.
  el(-1,4,101,83,'#061326a6');
  for(let i=0;i<13;i++){
   const q=i*.414-2.2,rr=i===6?76:100;
   const x=cos(q),z=sin(q),xx=cos(q+.39),zz=sin(q+.39);
   poly([x*56,z*40,x*rr,z*rr*.8,xx*rr,zz*rr*.8,xx*55,zz*40],i%2?'#335261':'#234151',K,2.7);
   line([x*(rr-9),z*(rr-9)*.8,xx*(rr-9),zz*(rr-9)*.8],i%3?'#57aab0':'#d1874f',2.2);
   line([x*70,z*56,xx*70,zz*56],'#0b1d2b',4);
  }
  el(0,0,58,48,'#112938',K,3);el(0,0,49,41,'#2f4d60',K,2);
  rotor(19,3,32,'#23475b','#68c6c8');
  line([36,-6,59,-18,75,-11,66,-2,82,5,101,0],K,4);
  line([67,-1,83,8,99,2],'#b36e36',1.7);
  g.restore();
 }
 g.save();g.translate(w*.5,h*.49);
 g.strokeStyle='#5e95af2b';g.setLineDash([27,5]);g.lineWidth=4;
 g.beginPath();g.arc(0,0,u*.19,0,tau);g.stroke();g.setLineDash([]);
 g.font='italic 900 '+Math.round(u*.201)+'px sans-serif';g.fillStyle='#a0c3d01f';g.textAlign='center';g.fillText('09',0,u*.074);
 g.restore();
 for(let i=0;i<72;i++){
  let x=seed(i*19+39)*w,y=seed(i*33+8)*h;
  let near=x<w*.18||x>w*.82;
  if(near)poly([x,y,x+8,y-2,x+12,y+7,x-5,y+10],'#1d3849',K,1.3);
  line([x-4,y,x+9,y+4],'#0e1a2a83',1);
 }
 stipple(5,0,L,h,'#030b1599',5,1.5);
}
function bay(w,h,u){
 // Out across the bay: sunset, cold fog, towers and the coastline.
 shade(0,0,w,h,['#451f51','#1c2449','#10203a','#1c3247']);
 wash(w*.78,h*.23,u*.44,'#e0596066');
 const r=u*.146,sx=w-r*.64,sy=h*.22;
 dot(sx,sy,r,grad(g.createLinearGradient(0,sy-r,0,sy+r),'#ffc979','#fa6062','#bb365d'));
 for(let i=0;i<10;i++)rect(sx-r,sy+i*r*.1,r*2,1+i*.4,'#3a2049');
 for(let j=0;j<2;j++) {
  use(g,j?w:0,0);g.scale(j?-1:1,1);
  let yy=h*(j?.34:.73);
  for(let layer=0;layer<2;layer++){
   for(let i=0;i<w*.32;i+=11){
    const th=u*(.05+seed(i+layer+j)*.14)-layer*u*.045;
    let y=yy-th;
    rect(i,y,14,th+10,layer?'#130f26':'#352444');
    if(i%22===0)rect(i+4,y-5,5,6,'#140f29');
    for(let k=0;k<th-5;k+=5){
     if(seed(k+i+j*472)>.34)rect(i+2,y+k+3,3,1.7,k%3?'#ee978571':'#bba4ff54');
     if(seed(k+i*2+8)>.56)rect(i+7,y+k+3,3,2,'#de97fa55');
    }
   }
  }
  // Transamerica spire, the stepped crown of an adjacent tower and their reflection.
  let tx=.071*u;
  poly([tx-15,yy,tx-5,yy-u*.19,tx,yy-u*.255,tx+5,yy-u*.19,tx+15,yy],'#15102b');
  poly([tx,yy,tx+1,yy-u*.227,tx+12,yy],'#402749');
  line([tx-3,yy-u*.183,tx,yy-u*.255,tx+4,yy-u*.183],'#fea48f',1.4);
  rect(0,yy,u*.29,h-yy,'#14243c');
  for(let i=0;i<105;i++){
   const x=seed(5*i+j)*u*.29,y=yy+seed(i*17+2)*(h-yy);
   const c=abs(x-tx)<14?'#ee666549':'#5c99b52a';
   line([x-5,y,x+22*seed(i),y],c,1+seed(i+50)*1.6);
  }
  g.restore();
 }
 const l=u*.148,L=w-l*2;
 // Rain-dark bridge deck.
 shade(l,0,L,h,['#242037','#342538','#232236'],true);
 rect(l+3,0,2.5,h,'#6d4050');rect(w-l-6,0,2.5,h,'#704654');
 rect(w/2-4,0,2,h,'#8f6049');rect(w/2+1,0,2,h,'#8f6049');
 for(let y=-10;y<h;y+=49){
  rect(w/2-L*.25,y,2,28,'#9d84905c');rect(w/2+L*.25,y,2,28,'#9d84905c');
  line([l,y+3,w-l,y+3],'#100e20',1.7);line([l,y+5,w-l,y+5],'#50354a',1.4);
 }
 for(let j=0;j<2;j++){
  use(g,j?w:0,0);g.scale(j?-1:1,1);
  const x=l-6;
  line([x,0,x,h],'#0f0b1c',14);line([x,0,x,h],'#a34142',6);line([x+2,0,x+2,h],'#ff7866',1.3);
  for(let y=0;y<h;y+=27){
   let px=x-12-16*cos(y*tau/h+.14);
   line([px,y,x,y+7],K,3);line([px,y,x,y+7],'#e97c66',1);
   el(x+2,y+7,1.5,2.2,'#ffac72');
  }
  for(let i=-1;i<h;i+=6){
   line([x-12-16*cos(i*tau/h+.14),i,x-12-16*cos((i+6)*tau/h+.14),i+6],'#742747',5);
   line([x-10-16*cos(i*tau/h+.14),i,x-10-16*cos((i+6)*tau/h+.14),i+6],'#ffa06e',1.6);
  }
  g.restore();
 }
 // Perspective towers: tapered twin pylons and open crossbars on the upper and lower span.
 for(let j=0;j<2;j++){
  use(g,0,j?h:0);g.scale(1,j?-1:1);
  const top=h*.064,b=h*.225;
  for(let side=0;side<2;side++){
   use(g,side?w:0,0);g.scale(side?-1:1,1);
   poly([l-17,b,l-3,top-13,l+12,top-13,l+14,b],'#a9333d','#1c1025',3);
   poly([l-4,b,l+2,top-11,l+10,top-11,l+11,b],'#da5346');
   line([l+13,b,l+10,top-12],'#ffab75',1.8);
   rect(l-1,top-15,10,3,'#fda17a');dot(l+4,top-18,2.5,'#ffcc63');wash(l+4,top-18,10,'#fd4f4880');
   for(let i=0;i<7;i++)rect(l+3,top+i*10,3,4,'#50183174');
   g.restore();
  }
  for(let i=0;i<3;i++){
   let y=top+(b-top)*.27*i;
   rect(l+9,y,w-2*l-17,9,'#571c34');rect(l+9,y+1,w-2*l-17,2.7,'#98504f');
  }
  g.restore();
 }
}
function kelp(x,y,h,c,d){
 const k=d*h*.14;
 use(g,x,y);
 for(let i=0;i<6;i++){
  let u=i/6,v=(i+.7)/6,dx=k*sin(u*3);
  poly([dx,-h*u,dx+(i%2?-.16:.19)*h,-h*v,dx+4,-h*v],c);
  line([dx,-h*u,k*sin((u+1/6)*3),-h*(u+1/6)],c,2.4);
 }
 g.restore();
}
function trench(w,h,u){
 shade(0,0,w,h,['#14435a','#0b2e49','#08213f','#130f31']);
 for(let j=0;j<8;j++){
  const x=j*w/7;
  poly([x,0,x+w*.09,0,x-w*.38,h*.76,x-w*.51,h*.83],grad(g.createLinearGradient(0,0,0,h*.75),'#35d4d636','#3dd5de0d','#4deed500'));
 }
 // Distant rings of the submerged observatory
 for(let j=0;j<4;j++){
  const x=w*.52,y=h*.55,r=u*(.31+j*.043);
  arc(x,y,r,.4,4.2,'#09182f66',8);
  arc(x,y,r,.4,4.2,'#4393b536',2);
 }
 for(let j=0;j<2;j++){
  use(g,j?w:0,0);g.scale(j?-1:1,1);
  for(let i=0;i<15;i++){
   const y=i*h/13,x=seed(i+j*193)*u*.12,v=seed(2*i+j)*17;
   poly([0,y+11,x+13,y-33,x+22,y+16,x-6,y+39,0,y+66],'#072133');
   poly([0,y,x+9,y-34,x+21,y-20,x-5,y+8],'#144767');
   line([x,y,x+8,y-34,x+21,y-20],'#2b6c85',1.6);
   if(i%3===0){
    for(let k=0;k<6;k++){
     const q=i*4+k*4+j,d=seed(q+13),xx=x+seed(q+1)*19,yy=y-v*d;
     poly([xx-4,yy,xx-5,yy-19*d-6,xx+2,yy-24*d-8,xx+8,yy-19*d-4,xx+7,yy+3],'#1b3561','#14234a',2);
     poly([xx-3,yy-18*d-5,xx+3,yy-23*d-6,xx+7,yy-18*d-4,xx+1,yy-7],k%2?'#896dcc':'#357ea5');
     line([xx+2,yy-22*d-6,xx+7,yy-18*d-4],'#96c8e3',1);
    }
   }
   kelp(x+5,y+70,43+32*seed(i+j+7),i%2?'#174550':'#176873',j?1:-1);
  }
  for(let j=0;j<8;j++){
   const x=seed(j*7+3)*u*.115,y=seed(j+7)*h;
   wash(x,y,58,'#7968ec42');for(let i=0;i<9;i++){const xx=x+seed(i+j*3)*20,yy=y+seed(i+j*9)*8;line([x,y+16,xx,yy],'#634288',2);dot(xx,yy,1+seed(i)*1.6,'#c889f4')}
  }
  g.restore();
 }
 // A fractured pressure tube through the floor.
 use(g,w*.5,h*.6,1,-.39);
 rect(-w*.69,-19,w*1.38,43,'#06142a69');
 for(const d of [-1,1]){
  rect(-w*.69,d*18,w*1.38,3,'#338aa754');rect(-w*.69,d*18+3,w*1.38,2,'#0614278a');
 }
 for(let x=-w*.62;x<w*.62;x+=56)rect(x,-16,4,34,'#21395095');
 g.restore();
 for(let i=0;i<w;i+=34){
  for(let j=0;j<h;j+=41){
   const x=i+14*cos(i*.071+j*.3),y=j+20*cos(j*.13+i*.8);
   line([x-13,y,x,y-6,x+9,y,x+9,y+6],'#77e5dc0d',1.4);
  }
 }
 // Foreground ocean floor silhouetted against the abyss.
 for(let j=0;j<w;j+=11){
  const hh=(22+seed(j)*34)*(1+abs(j/w-.5));
  kelp(j,h,hh,j%2?'#171534':'#211947',j%2?1:-1);
 }
}
function cinder(w,h,u){
 shade(0,0,w,h,['#191126','#401834','#141127']);
 stars(w,h,350);
 // Distant star, torn open by the orbiting relay.
 wash(w*.83,h*.26,u*.71,'#e4522e65');
 const sx=w*.75,sy=-u*.11,sr=u*.58;
 dot(sx,sy,sr,grad(g.createRadialGradient(sx,sy,0,sx,sy,sr),'#5d1b36','#7b202d','#cb492b','#f28636'));
 arc(sx,sy,sr,0,PI,'#ffc54e',2);
 for(let i=0;i<130;i++){
  const a=seed(i)*PI,r=sr*(.5+.48*seed(i*19+45));
  arc(sx,sy,r,a,a+seed(i+18)*.38,'#63173965',1.7*seed(i+37)+.75);
 }
 const x=w/2,y=h/2;
 for(let j=0;j<8;j++){
  use(g,x,y,u/405,j*PI/4);
  const reach=max(w,h)*450/u;
  const end=reach*.079;
  poly([-37,86,-end,reach,end,reach,37,86],'#2f1f32',K,4);
  line([-31,100,-end+6,reach],'#905049',3.5);
  line([19,112,end-9,reach],'#692944',5);
  for(let i=145;i<reach;i+=57){
   rect(-24,i,47,33,'#160f21');
   rect(-20,i+2,40,3,'#644453');rect(-16,i+6,31,20,'#2a2233');
   rect(-13,i+17,23,4,'#7f342a');
  }
  g.restore();
 }
 const r=u*.49;
 for(let i=0;i<12;i++){
  const a=i*tau/12;
  const b=a+tau/12-.024;
  let q=points(x,y,r,12);poly([x+cos(a)*r,y+sin(a)*r,x+cos(b)*r,y+sin(b)*r,x+cos(b)*r*.45,y+sin(b)*r*.45,x+cos(a)*r*.45,y+sin(a)*r*.45],i%2?'#2f2334':'#312736','#100e20',3);
  arc(x,y,r*.939,a+.01,b-.01,i%3?'#8b3640':'#a34e2f',3);
  arc(x,y,r*.826,a+.047,b-.047,'#512539',4);
  arc(x,y,r*.775,a+.04,b-.04,'#181529',2);
 }
 dot(x,y,r*.63,'#160f24',K,4);
 dot(x,y,r*.58,'#251626','#663032',3);
 for(let i=0;i<20;i++){
  use(g,x,y,r/197,i*tau/20);
  poly([-10,-106,9,-106,17,-59,-1,-56],i%2?'#3b1f2d':'#482231',K,1.8);
  if(i%2===0)rect(-8,-103,15,4,'#bf522c');
  g.restore();
 }
 dot(x,y,r*.31,'#541f32','#130d20',5);dot(x,y,r*.245,'#8d3428','#b94a29',2);
 dot(x,y,r*.205,'#220f24');dot(x,y,r*.15,'#371528');
 for(let i=0;i<36;i++){
  const x=seed(i+8)*w,y=seed(i+119)*h;
  if(Math.hypot(x-w/2,y-h/2)>r*1.05){
   const s=seed(i*3+.2)*11+3;
   poly(points(x,y,s,5,i*23),'#341c2e','#160e21',1.8);line([x-s,y,x-s*.21,y-s*.8,x+s*.45,y-s*.5],'#9e493d',1.6);
  }
 }
}
function cover(o,m,index){
 const {x,y,r}=o; const c=['#65e3d3','#ffad6a','#80e4ff','#ff9b4e'][m];
 use(g,x,y,r/30);
 el(0,7,33,29,'#0304126b');
 if(m===0){
  poly(points(0,1,31,8,PI/8),'#11162c',K,3);
  poly(points(0,-3,30,8,PI/8),'#385069',K,2.4);
  poly(points(0,-4,27,8,PI/8),'#1d354e','#638095',1.7);
  rect(-19,-21,38,33,'#172139');
  for(let j=0;j<5;j++){rect(-18+j*8,-19,4,28,'#374e66');rect(-18+j*8,-19,1.4,23,'#718799')}
  rect(-25,-12,50,14,'#141a2a');rect(-22,-10,44,5,'#976433');
  for(let j=0;j<5;j++)poly([-22+j*8,-5,-18+j*8,-10,-14+j*8,-10,-18+j*8,-5],K);
  rect(-9,15,18,3,c);
 }else if(m===1){
  el(0,2,29,29,'#471c34',K,3);dot(0,-3,28,'#ac4542','#33142d',2);
  dot(0,-3,24,'#49192c','#fd9869',1.5);
  for(let j=0;j<7;j++){
   const q=j*tau/7;
   dot(19*cos(q),19*sin(q)-3,2.3,'#ffd087');
  }
  poly(points(0,-3,16,6,PI/2),'#9e4940',K,2);
  poly(points(0,-6,11,6,PI/2),'#df6b47');
  line([-8,-10,0,-15,8,-10],P,1.6);line([-10,0,0,6,11,0],'#60334a',1.7);
 }else if(m===2){
  poly(points(0,0,31,7,-1),'#153056','#080f24',3);
  for(let j=0;j<6;j++){
   const q=j*tau/6-.2,a=17*cos(q),b=17*sin(q);
   poly([a-9,b+7,a-11,b-8,a+1,b-17,a+9,b-11,a+9,b+7],j%2?'#3e4ca0':'#166f92','#09203a',2);
   poly([a-9,b-8,a+2,b-16,a+7,b-10,a+1,b],j%2?'#b899f6':'#83d8eb');
   line([a+1,b+3,a+2,b-13],c,1.5);
  }
  poly([0,9,-10,-11,0,-23,9,-10],c,K,1.6);
  line([0,-16,0,2],P,2);
 }else{
  poly(points(0,2,32,8,PI/8),'#331726',K,3);
  poly(points(0,-2,30,8,PI/8),'#684151','#211325',2);
  dot(0,-2,23,'#1c1425','#f5793e',2);
  for(let j=0;j<7;j++){use(g,0,-2,1,j*tau/7);poly([-4,-18,5,-17,8,-3,-1,-7],'#98453c');line([-3,-17,4,-16],c,2);g.restore()}
  dot(0,-2,6,'#ffb761');dot(0,-2,3,'#fff4bd');
 }
 g.restore();
}
function damage(o,m){
 const frac=(o.maxHp&&o.hp>=0)?1-o.hp/o.maxHp:0;
 if(!(frac>0||o.hurt>0))return;
 use(g,o.x,o.y,o.r/30,seed((o.id||o.x)+22)*tau);
 const c=['#7affdc','#ffc27c','#aefffa','#ff8439'][m];
 if(frac>.01){
  const crack=[-11,-25,-13,-16,-6,-11,-11,-8,1,-2];
  if(frac>.27)crack.push(-4,4,6,9,-3,14,8,24);
  line(crack,'#080819',5);line(crack,c,1.6);
  if(frac>.46){
   const b=[-4,4,-13,6,-19,13,-25,11];line(b,K,4);line(b,c,1.2);
   if(frac>.73){const a=[1,-2,9,-7,14,-5,24,-14];line(a,K,5);line(a,c,2)}
  }
 }
 if(o.hurt>0){g.globalAlpha*=sat(o.hurt)*.75;dot(0,0,29,P,c,3)}
 g.restore();
}
function animate(m,w,h,u,t){
 if(m===0){
  // Welding sparks from the ships.
  for(let j=0;j<2;j++){
   const phase=(t*.71+j*.5)%1,sx=j?w-u*.20:u*.21,sy=j?h*.72+u*.06:h*.24-u*.05;
   if(phase<.64){
    g.save();g.globalAlpha*=1-phase/.64;
    if(phase<.19)glint(sx,sy,7+sin(phase*53)*3,'#91fff4');
    for(let i=0;i<13;i++){
     const a=seed(i+4)*tau,r=phase*(14+seed(i)*92),x=sx+cos(a)*r,y=sy+sin(a)*r+phase*phase*108;
     line([x,y,x+cos(a)*4,y+sin(a)*4+phase*4],i%2?'#ffc65c':C,1.4);
    }
    g.restore();
   }
  }
  for(let i=0;i<25;i++){let x=(i%2?w:0)+(i%2?-1:1)*(seed(i+4)*u*.15),y=((seed(i)+t*.032)%1)*h;dot(x,y,seed(i+44)+.4,'#65cbd589')}
 }else if(m===1){
  // Low banks of bay fog; wind-driven streaks.
  for(let i=0;i<17;i++){
   const x=((t*.041+seed(i+1))%1)*(w+200)-100,y=h*((i%2?.77:.26)+seed(i*13)*.06);
   el(x,y,u*(.08+seed(i+6)*.21),5+seed(i+7)*12,'#c2b4eb0b',null,1,-.027);
  }
  for(let i=0;i<47;i++){
   const x=((seed(i+1)+.15*t)%1)*w,y=((seed(i+22)+t*.59)%1)*h;
   line([x,y,x-4,y-11],'#b8cef921',1.1);
  }
 }else if(m===2){
  for(let j=0;j<23;j++){
   let y=h*(1-((seed(j+8)+t*(.026+.027*seed(j)))%1)),x=w*seed(j*9+4)+3*sin(t*3+j);
   dot(x,y,.7+2.2*seed(7+j),'#51ebff12','#9df7fc51',.9);
  }
  for(let j=0;j<9;j++){
   const x=(t*u*.064+j*15+27*sin(j*4))%(w+150)-75,y=h*.29+33*sin(j+2)+2*sin(t*3+j);
   poly([x-3,y,x-8,y-3,x-8,y+3],'#07142aab');el(x,y,6,2.1,'#07142aad');
  }
 }else{
  for(let j=0;j<3;j++)arc(w*.5,h*.5,u*.157,t*.43+2.09*j,t*.43+2.09*j+.59,'#f867346b',2.6);
  for(let j=0;j<29;j++){
   const x=w*seed(j*7+1)+sin(t+j*4)*11,y=h*(1-((seed(j+22)+t*.09)%1));
   line([x,y,x+1,y+2+j%3],j%2?'#fa916e75':'#ff685d59',1.45);
  }
 }
}
let cached;
function stage(ctx,world,t=0){
 const {map:m=0,w,h}=world,u=min(w,h),d=min(3,world.dpr||1,Math.sqrt(2600000/(w*h)));
 const key=[m,w,h,d].join(':');
 if(!cached||cached.key!==key){
  const raster=document.createElement('canvas');raster.width=Math.max(1,Math.round(w*d));raster.height=Math.max(1,Math.round(h*d));
  const paint=raster.getContext('2d',{alpha:false});
  if(paint){
   use(paint);g.scale(raster.width/w,raster.height/h);[grave,bay,trench,cinder][m](w,h,u);
   rect(0,0,w,h,m===3?'#07081b30':'#0306131a');
   const shade=grad(g.createLinearGradient(0,0,0,h*.15),'#030616a4','#03061500');
   rect(0,0,w,h*.15,shade);
   g.restore();cached={key,raster};
  }else cached=null;
 }
 use(ctx);
 if(cached)g.drawImage(cached.raster,0,0,w,h);else [grave,bay,trench,cinder][m](w,h,u);
 animate(m,w,h,u,t);
 // Cover must be a live draw pass. Only the same solid geometry the sim sees is painted.
 for(const o of world.obstacles||[]){if(o.hp<=0)continue;cover(o,m);damage(o,m)}
 g.restore();
}
const dyes=[
 ['#ec516b','#762446','#ffba67','#fef4bd'],
 ['#ff6749','#a22643','#f9b344','#ffe5ad'],
 ['#ff6ccd','#6528a0','#b48cff','#b9fbff'],
 ['#ff9736','#942032','#ff4034','#fff574']
];
function enemy(ctx,e,t=0){
 const {x,y,r,kind:k=0,map:m=0,a=0,elite,hurt=0,wind=0}=e;
 const blink=hurt>.3,h=blink?'#fff9ca':dyes[m][0],s=blink?'#ff8076':dyes[m][1],light=blink?P:dyes[m][2],gl=dyes[m][3];
 const bob=sin(t*5+(e.id||0)*.78),buzz=sin(t*14+(e.id||0)*.52),w=sat(wind);
 use(ctx,x,y,r/21);
 el(0,14,19,6,'#02041687');g.translate(0,bob*1.6);
 if(elite){
  const a=t*.9;
  for(let i=0;i<5;i++){const angle=a+i*tau/5;arc(0,0,24,angle,angle+.86,G,1.4)}
  glint(0,-22,4,G);
 }
 if(w>.05||hurt>.06){g.save();g.globalAlpha*=sat(w*.7+hurt);dot(0,0,21,hurt>.2?'#fff7c795':'#ff54329d');g.restore()}
 // The taper always faces the movement cue.
 if(k===1||m===0||m===3)g.rotate(a);
 else{if(cos(a)<0)g.scale(-1,1);g.rotate(Math.atan2(sin(a),abs(cos(a)))*.34)}
 const pairs=f=>{for(let j=-1;j<=1;j+=2){g.save();g.scale(1,j);f(j);g.restore()}};
 if(m===0){
  // Salvage crab, scrapper lance, nail-eye, crusher.
  pairs(()=>{
   if(k===0){
    line([-4,9,-14,15,-15+buzz*2,21],K,5);line([-4,9,-14,15,-15+buzz*2,21],h,2.2);
    poly([-3,9,7,14+buzz,15,9+buzz,21,14+buzz,5,20+buzz,-7,14],light,K,2.4);
   }else if(k===1){
    poly([-24,19,-15,6,16,2,23,6,1,11,-8,18,-10,13],h,K,2.6);line([-18,15,-11,9,4,7],light,2.2);
   }else if(k===2){
    poly([-19,8,-12,19,8,20,16,11,9,6],s,K,3);poly([-12,9,-9,17,9,13,8,9],light);
    rect(8,10,13,4,K);rect(10,11,10,1.9,gl);
   }else{
    poly([-17,6,-19,15,-12,20,11,20,19,14,13,5],h,K,3);
    poly([-13,12,-9,17,7,17,9,11],s);line([-11,15,-7,15,1,9],light,2);
   }
  });
  poly([-16,-8,-7,-14,9,-11,16,-5,16,5,9,11,-7,14,-16,8],s,K,3);
  poly([-13,-5,-7,-11,7,-9,11,-5,-5,-3,-8,7],h);
  if(k===1)poly([3,-7,16,-6,29,0,16,6,3,7],light,K,2.7);
  if(k===3){line([-10,-8,-10,8],K,3);line([-6,-7,-6,7],K,3)}
  dot(5,0,k===2?12:9,K);dot(5,0,k===2?8:5.5,light);dot(7,0,k===2?5:3.2,K);dot(8,0,2.1,gl);
 }else if(m===1){
  // Winged fog sirens, each with a different silhouette.
  pairs(j=>{
   g.rotate(buzz*.075);
   if(k===0){
    poly([-1,5,3,16,-17,26,-14,17,-21,14,-12,13,-17,8],h,K,2.7);
    poly([-7,11,-14,21,0,14],s);
   }else if(k===1){
    poly([17,1,-9,5,-23,19,4,12],light,K,2.6);
    poly([-1,8,-16,14,-11,5],s);
   }else if(k===2){
    poly([3,7,8,16,-2,20,-25,14,-12,11,-19,6],light,K,3);
    line([-17,14,-2,16,4,13],h,3);
   }else {
    poly([-15,0,-22,13,-12,19,-4,14,14,19,23,12,18,8,17,14,9,7],s,K,3);
    poly([-19,11,-14,16,-5,13,-11,7],h);
   }
  });
  if(k===1){
   poly([-12,-9,1,-12,26,0,1,12,-12,9,-5,0],h,K,3);
   poly([7,-5,18,0,7,5],K);dot(0,0,6,K);dot(2,0,3.5,gl);
  }else{
   path('M-14 -3L-17 -20L-4 -13Q1 -15 9 -11L15 -20L16 -1L12 12L0 18L-10 14Z',h,K,2.8);
   poly([-12,2,0,7,15,0,10,11,1,16,-10,11],s);
   poly([-11,-7,2,-1,14,-7,11,4,1,5,-10,3],K);
   line([-8,-3,-2,0],gl,2.9);line([6,0,10,-3],gl,2.9);
   poly([-3,7,6,7,2,14],light,K,1.9);
   if(k===2){dot(1,-10,5,K);glint(1,-10,4,gl)}
   if(k===3)line([-12,-10,-6,-6,0,-10,6,-6,12,-10],light,2);
  }
 }else if(m===2){
  // Glass swimmers: ribbons and jelly bells, crystalline fins.
  if(k===1){
   poly([-23,-14,-16,0,-23,14,-10,6,1,11,24,0,1,-11,-10,-6],h,K,3);
   pairs(()=>poly([-10,4,-17,17,9,8,17,5,-1,3],light,K,2.2));
   poly([0,-5,15,0,0,5],K);dot(6,0,2.7,gl);
  }else{
   for(let i=0;i<4;i++){
    let x=-13+i*8,co=i%2?light:h,ph=buzz*3*(i%2?-1:1);
    line([x,4,x-3,9,x+ph,14,x-4+ph,20],K,5);
    line([x,4,x-3,9,x+ph,14,x-4+ph,20],co,2.5);
   }
   if(k===2){line([-11,-5,-21,-16,-10,-23,4,-21,6,-17],K,4.5);line([-11,-5,-21,-16,-10,-23,4,-21,6,-17],light,2.1);dot(6,-18,4,gl)}
   if(k===3){path('M-13 0L-23 -8L-9 -6L-11 -19L1 -9L8 -21L12 -8L21 -11 16 1Z',light,K,2.6)}
   path('M-19 6Q-18 -17 2 -17Q17 -16 18 6Q0 14 -19 6Z',s,K,2.8);
   path('M-17 0Q-10 -20 7 -14Q18 -9 16 3Q6 -4 -17 0Z',h,null);
   path('M-12 -6Q-4 -16 5 -12',null,gl,1.9);
   el(3,2,10,7,K);el(5,2,4.5,5,gl);dot(6,1,2.3,s);
   if(k===3){line([-11,8,0,12,13,8],gl,2.5)}
  }
 }else{
  // Ember forge masks: flying cinders, acolytes, furnace knights.
  pairs(()=>{
   if(k===0)poly([-25,7,-15,0,-16,16,-5,10,8,13,-5,4],h,K,2.4);
   if(k===1)poly([-23,17,-11,2,15,5,8,12,-5,9],light,K,2.7);
   if(k===2)poly([-22,5,-17,18,0,22,18,14,8,9,-3,15,-10,11],h,K,2.8);
   if(k===3)poly([-22,2,-17,14,1,22,19,17,20,5,13,8,-8,9],light,K,2.7);
  });
  const far=k===1?26:18;
  poly([-16,0,0,-16,far,0,0,16],s,K,3);
  poly([-12,0,0,-13,far-3,0,1,-6],h);poly([0,12,-10,1,0,5,far-4,0],light);
  poly([-7,0,2,-8,far-5,0,2,8],K);glint(3,0,7,gl);
  if(k===3){glint(-4,-15,3,gl);glint(-4,15,3,gl)}
 }
 if(w>.3){g.save();g.globalAlpha*=w;glint(7,0,5+w*6,P);g.restore()}
 g.restore();
}
window.RiftArt={hero,enemy,stage};
})();

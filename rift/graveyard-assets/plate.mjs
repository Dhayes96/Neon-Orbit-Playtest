/* Graveyard Nine / berth casting. Painted once, in deck coordinates.
   No external texture requests or per-frame canvas redraws. */
export function dockPlate(){
 const cv=document.createElement('canvas');cv.width=1920;cv.height=1640;
 const c=cv.getContext('2d'),{PI,sin,cos,floor}=Math,TAU=2*PI;
 let seed=18477;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const path=(pts,closed=true)=>{c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);if(closed)c.closePath()};
 const line=(pts,col,w=1)=>{path(pts,false);c.strokeStyle=col;c.lineWidth=w;c.stroke()};
 const poly=(pts,col)=>{path(pts);c.fillStyle=col;c.fill()};
 const R=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill()};
 const O=(x,y,r,col,w=1,a=0,b=TAU)=>{c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke()};
 const halo=(x,y,w,h,col,inside=.05)=>{c.save();c.translate(x,y);c.scale(w,h);let g=c.createRadialGradient(0,0,inside,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');fill(-1,-1,2,2,g);c.restore()};
 const metal=(x,y,d,e,hemi)=>{let g=c.createLinearGradient(x,y,x+d,y+e);hemi.forEach((v,i)=>g.addColorStop(i/(hemi.length-1),v));return g};
 const print=(s,x,y,size,col,font='sans-serif',max=2000)=>{c.font='900 '+size+'px '+font;c.textAlign='center';c.fillStyle=col;c.fillText(s,x,y,max)};
 const slab=(x,y,w,h,cut=5,c0='#263952',c1='#192739')=>{
   let p=[x+cut,y,x+w-cut,y,x+w,y+cut,x+w,y+h-cut,x+w-cut,y+h,x+cut,y+h,x,y+h-cut,x,y+cut];
   poly(p,metal(x,y,w,h,[c0,c1]));line(p.slice(0,6),'#8ca5b261',1.5);line(p.slice(6,14),'#050e1d',1.6);
   line([x,y+h-cut,x,y+cut,x+cut,y],'#7c93ad50',.75);
 };
 const stripe=(x,y,w,h,col,step=17)=>{
   c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
   for(let i=x-h;i<x+w;i+=step)poly([i,y,i+step*.57,y,i+step*.57+h,y+h,i+h,y+h],col);
   c.restore();
 };
 c.scale(2,2);
 fill(0,0,960,820,'#0a1020');
 // Main gunmetal field. Deep seams, pressed hatches and weld plates.
 for(let y=-2,id=0;y<820;y+=68,id++){
   for(let x=(id%3)*-40;x<960;x+=120){
     const u=rand(),d=x+1.1,f=y+1.1;
     slab(d,f,117.8,65.8,4,u<.35?'#314157':u<.75?'#2b4057':'#28354b',u<.35?'#1c283e':'#1c2c40');
     line([x+6,y+8,x+6,y+24,x+14,y+32,x+14,y+54,x+22,y+61,x+112,y+61],'#142134',1.1);
     line([x+7,y+8,x+7,y+24,x+15,y+32,x+15,y+54,x+23,y+60,x+112,y+60],'#9dbad82d',.9);
     for(let p=0;p<4;p++){
       let a=x+(p%2===1?111:8),b=y+(p<2?7:60);R(a,b+.62,1.6,'#66809b77');R(a,b,1.45,'#0b1b30');
     }
     if(rand()>.54){
       fill(x+79,y+5,24,5,'#101b2a');for(let j=0;j<5;j++)fill(x+82+j*4,y+5,1.3,4,'#344460');
     }
     if(u<.15){
       slab(x+36,y+23,49,18,2,'#1c2638','#132134');
       for(let k=0;k<11;k++)fill(x+39+k*4,y+25,1.2,12,'#506073');
     }
     for(let i=0;i<10;i++)fill(x+11+rand()*95,y+9+rand()*50,rand()*19,.5,'#bedef013');
   }
 }
 // Cargo rails: welded, interrupted and inset. These are visual paths, not colliders.
 for(const [x,z,tilt,L,ww] of [[122,0,0,820,25],[851,0,0,820,25],[0,618,-PI*.5,960,18],[0,182,-PI*.5,960,18],[100,820,-.51,1100,10],[832,0,-.53,1060,10]]){
   c.save();c.translate(x,z);c.rotate(tilt);fill(-ww/2-1,0,ww+2,L,'#090e19');
   for(let d of [-1,1]){fill(ww/2*d-1,0,2.4,L,'#495e72');fill(ww/2*d-1,0,.8,L,'#7895aa')}
   for(let j=0;j<L;j+=13){fill(-ww*.37,j,ww*.74,7,'#26364b');fill(-ww*.37,j,ww*.74,1.3,'#3d5670');if(j%4===0)fill(-2,j+1,4,1.2,'#958368')}
   c.restore();
 }
 // Central loading strip, transverse alignment thresholds and launch arrows.
 for(let s of [-1,1]){
   let x=480+s*80;
   fill(x-2,28,4,744,'#070e1d');fill(x,28,1.5,744,'#6a7c8d');
   for(let i=0;i<8;i++){fill(x-5,53+i*91,10,42,'#162330');fill(x-2,61+i*91,4,26,'#9c7541')}
   for(let j of [90,225,570,691])stripe(373,j,214,7,'#d49a466f',18);
   for(let d of [306,546]){
     let xx=s<0?159:614;
     line([xx,d,xx+150,d,xx+169,d+(d>450?-19:19),xx+202,d+(d>450?-19:19)],'#839ca16a',1.8);
     for(let j=0;j<7;j++)fill(xx+j*20,d-4,2,9,'#91adac77');
   }
 }
 for(let y of [202,217,593,608,691])poly([455,y,480,y-11,505,y,505,y+6,480,y-3,455,y+6],'#dec09a6e');
 // Side service hatches and power conduits.
 for(const [u,v,a] of [[235,174,-.2],[820,520,.3],[182,515,.2],[680,210,0],[325,689,0],[620,690,0]]){
   c.save();c.translate(u,v);c.rotate(a);slab(-38,-26,76,52,8,'#101c30','#24344a');
   for(let j=-19;j<=19;j+=4){
     fill(-30,j,60,2.45,'#08101c');fill(-30,j,60,.6,'#62768f');
     if(j%3===0)fill(-30,j+1,19,1,'#216490');
   }
   fill(-3,-25,6,50,'#1b2e42');fill(-2,-23,1.3,46,'#567995');
   c.restore();
 }
 // Dock registration: paint wears off over the undamaged deck structure.
 c.save();c.globalAlpha=.54;c.translate(265,418);c.rotate(-.01);
 print('09',0,26,88,'#9eb8bd','Arial Black, sans-serif',116);
 fill(-80,-5,160,3,'#22364b');fill(-62,-37,4,59,'#d8a65f');fill(60,-37,4,59,'#d8a65f');
 print('D R Y   D O C K',0,43,11,'#a7cace','sans-serif',114);c.restore();
 c.save();c.globalAlpha=.52;c.translate(722,455);c.rotate(-PI/2);
 print('SALVAGE',0,14,29,'#9bc7cc','sans-serif',135);
 fill(-68,-16,136,2,'#a4a49b');stripe(-68,20,136,6,'#dc9433',14);c.restore();
 // Ports are deliberately flush with the top surface.
 for(let [x,y,id] of [[480,83,'N'],[57,383,'W'],[903,398,'E'],[470,733,'S'],[149,131,'NW'],[800,119,'NE'],[139,670,'SW'],[806,686,'SE']]){
   R(x,y,42,'#121a2b');O(x,y,40,'#577087',1.5);O(x,y,33,'#415064',5);O(x,y,29,'#3c849575',1.8);
   for(let i=0;i<8;i++){
     O(x,y,37,'#b79869',1.5,i*TAU/8,i*TAU/8+.3);
     O(x,y,23,'#66baca79',2.2,i*TAU/8,i*TAU/8+.16);
   }
   print(id,x,y+6,15,'#8b9dad');halo(x,y,72,72,'#48e3ff25');
 }
 // The walkable turntable is real glass. The deep fan beneath it is a separate 3-D object.
 const x=480,y=430;
 R(x,y,122,'#10192b');O(x,y,121,'#344d64',3);O(x,y,118,'#071122',1.5);
 for(let i=0;i<28;i++){
   let a=i*TAU/28,b=a+TAU/28-.016;
   O(x,y,108,i%2?'#26374a':'#304558',17,a,b);
   O(x,y,115,'#7595ac93',1.6,a,b);
   O(x,y,104,'#101927',1.2,a,b);
   O(x,y,111,i%7===0?'#e0ac63':'#5d8399',3.6,a+.022,b-.022);
   R(x+106*cos(a+.042),y+106*sin(a+.042),1.25,'#081526');
 }
 R(x,y,98,'#080f1c');O(x,y,96,'#428397',2);O(x,y,92,'#14324e',4);
 // Baked painted light across hard surfaces plus shadow cast by the carrier.
 for(let [u,v] of [[238,305],[702,300],[310,585],[846,356],[484,270],[48,160],[882,700]]){
   halo(u,v,132,113,'#ff8a2a39');halo(u,v,70,56,'#ffb4371e');
 }
 for(let [u,v] of [[76,497],[861,121],[677,650],[245,590],[419,434],[650,365]])halo(u,v,195,147,'#00bdfe2b');
 for(let [u,v] of [[380,272],[580,272],[625,561]])halo(u+8,v+7,95,77,'#01040cca',.47);
 c.save();c.translate(255,0);c.rotate(-.36);
 for(let j=0;j<11;j++){
   let h=j%4===0?42:10;
   fill(-780,j*126,740,h,'#04071e40');fill(-752,j*126+h+8,740,3,'#030b1838');
 }
 c.restore();
 const edge=metal(0,0,0,820,['#080c1d6e','#13141d04','#074a6800','#04102500','#09021670']);
 fill(0,0,960,820,edge);
 // Chips, soot patches, diagonal scoring and abrasion.
 for(let i=0;i<57;i++){
   let sx=rand()*960,sy=rand()*820,sz=13+rand()*42;
   halo(sx,sy,sz*1.4,sz,'#03071c5c');
   for(let j=0;j<26;j++){
     let dx=(rand()-.5)*1.7*sz,dy=(rand()-.5)*sz;
     line([sx+dx,sy+dy,sx+dx+rand()*9,sy+dy-1-rand()*7],j%3?'#060f2259':'#c7e3f333',.4+rand()*1.15);
   }
 }
 for(let i=0;i<16000;i++){
   fill(rand()*960,rand()*820,.3+rand()**3*3,.28+rand()*.7,i%3?'#06122068':'#acbdc841');
 }
 // Chamfered peripheral coamings and a thin, readable flight boundary.
 for(const [u,v,a,len] of [[0,38,0,960],[960,780,PI,960],[0,780,-PI/2,742],[960,38,PI/2,742]]){
   c.save();c.translate(u,v);c.rotate(a);
   fill(0,-44,len,44,'#0d1626');fill(0,-1,len,3,'#486777');
   for(let j=0;j<len;j+=63){
     slab(j+1,-31,61,27,5,'#233b50','#192137');
     if(j%2===0)stripe(j+5,-10,52,6,'#c48b44',11);
     if(j%3===0)fill(j+8,1,46,1.2,'#81cfd6');
   }
   c.restore();
 }
 c.globalCompositeOperation='destination-out';R(x,y,89,'#ffffff');
 return cv;
}

// Read-only portraits and distant scenery for the two existing late encounters.
// Normalised, bounded atlases are made only after reaching the corresponding duel.
(() => {
  'use strict';
  const turn = Math.PI * 2, cos = Math.cos, sin = Math.sin;
  const rand = n => { const v = sin(n * 42.631 + .685) * 18291.54; return v - Math.floor(v); };
  const clamp = x => Math.max(0, Math.min(1, x));
  const layers = new Map();
  function plate(key, size, radius, paint) {
    if (!layers.has(key)) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const c = canvas.getContext('2d');
      c.translate(size/2, size/2);
      c.scale(size/(2*radius), size/(2*radius));
      paint(c);
      layers.set(key, canvas);
    }
    return layers.get(key);
  }
  function stamp(c, image, radius, angle = 0) {
    c.save();
    c.rotate(angle);
    c.drawImage(image, -radius, -radius, radius*2, radius*2);
    c.restore();
  }
  function dye(g, ...stops) {
    for (let i = 0; i < stops.length; ++i) {
      const s = stops[i];
      if (Array.isArray(s)) g.addColorStop(s[0], s[1]);
      else g.addColorStop(i / (stops.length-1), s);
    }
    return g;
  }
  const wash = (c, a, b, x, y, ...stops) => dye(c.createLinearGradient(a,b,x,y), ...stops);
  function disc(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath(); c.arc(x,y,r,0,turn); c.fill();
  }
  function bloom(c, x, y, r, color) {
    disc(c, x,y,r, dye(c.createRadialGradient(x,y,0,x,y,r),color,color.slice(0,7)+'00'));
  }
  function arc(c, r, color, width, start=0, end=turn) {
    c.strokeStyle = color; c.lineWidth=width;
    c.beginPath(); c.arc(0,0,r,start,end); c.stroke();
  }
  function line(c, x, y, u, v, color, width) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(u,v);
    c.strokeStyle=color; c.lineWidth=width; c.stroke();
  }
  function toothed(c, teeth, root, hole, width) {
    const step=turn/teeth;
    c.beginPath();
    for(let j=0;j<teeth;j++) {
      const angle = j*step;
      for (const [a,r] of [[0,root],[.10,root],[.10+width,100],[.68-width,100],[.68,root],[.82,root]]) {
        const u=angle+a*step;
        c.lineTo(r*cos(u),r*sin(u));
      }
    }
    c.closePath(); c.moveTo(hole,0); c.arc(0,0,hole,0,-turn,true);
  }
  function metal(c,a,b) {
    return wash(c,a,-75,b,65, '#151e2a','#705742','#d2ac7f','#574234','#231e22','#161c27','#86644c','#f3cc91','#513e36','#242937');
  }
  // Bronze escapement, machined as separate rings with an opening through the centre.
  function bezel(c) {
    const step=turn/12;
    for(let i=6;i>=0;i--) {
      c.save();c.translate(3*i/6,8*i/6);
      toothed(c,12,89,67,.04);
      c.fillStyle=i ? (i===6?'#070b10':wash(c,-81,0,81,0,'#0b1118','#6d472a','#191315','#815430','#10131a','#775034','#14181f')) :metal(c,-100,90);
      c.fill();
      if(!i||i===6) {c.strokeStyle=i?'#0c1018':'#ffe1b9'; c.lineWidth=i?1:.43;c.stroke();}
      c.restore();
    }
    c.save();
    for(let i=0;i<48;i++) arc(c,67+i*.44, i%2?'#0905032c':'#ffdfac20',.16);
    for(let i=0;i<820;i++) {
      const a=rand(i)*turn,r=rand(i+733)*20+68;
      c.fillStyle=i%2?'#0e182852':'#f1d6a539';
      c.fillRect(r*cos(a),r*sin(a),rand(i*21)*.96,.29);
    }
    for(let i=0;i<12;i++){
      c.rotate(step);
      line(c,67,-3.3,89,-3.3,'#100b0b',.59);
      line(c,67,-3.8,89,-3.8,'#ffeab570',.35);
      for(const y of [-9,2]){
        disc(c,81,y,1.18,'#fdd59d85');disc(c,81,y-.35,1,'#1b1c21');disc(c,81,y-.19,.56,'#7e694a');
      }
    }
    c.restore();
    arc(c,78,'#110e13a3',.64);arc(c,77,'#ffdb9575',.41);
    arc(c,68,'#100e14',2.3);arc(c,67,metal(c,82,-92),3.6);
  }
  function drive(c) {
    for(let i=0;i<3;i++) {
      c.rotate(turn/3);
      c.beginPath();c.moveTo(-10,4);c.lineTo(-11,-17);
      c.quadraticCurveTo(-4,-28,-6,-47);c.lineTo(-8,-55);c.arc(0,-55,8,Math.PI,turn);
      c.lineTo(6,-47);c.quadraticCurveTo(4,-28,11,-17);c.lineTo(10,4);c.closePath();
      c.fillStyle=wash(c,-9,0,9,0,'#56331e','#fecb91','#92663f','#584033','#c59464','#583b2a');c.fill();
      c.strokeStyle='#f3d391';c.lineWidth=.58;c.stroke();
      c.beginPath();c.moveTo(0,-42);c.lineTo(-3.4,-20);c.lineTo(3.4,-20);c.closePath();
      c.fillStyle='#100e12';c.fill();c.stroke();
      disc(c,0,-55,5,'#251f23'); disc(c,0,-55,3.5,metal(c,-12,18));
      line(c,-1.8,-53.5,1.8,-56.5,'#16100c',1);
    }
    disc(c,0,0,17,'#211d21');arc(c,15.7,metal(c,-90,80),2);
    disc(c,0,0,11.3,metal(c,75,-75));arc(c,11.3,'#f4d6ab',.5);
    disc(c,0,0,8.7,wash(c,-6,-6,5,7,'#775033','#fff2be','#b0784d','#3c2d27'));
  }
  function cog(c) {
    c.lineWidth=1;c.strokeStyle='#c5b89c';
    toothed(c,36,93,83,.14);
    c.fillStyle=wash(c,-63,-53,80,43,'#22222b','#b99a72','#343743','#856f5c');c.fill();c.stroke();
    for(let i=0;i<8;i++){
      c.rotate(turn/8);line(c,0,0,84,0,'#2b2930',7);line(c,0,-3,84,-3,'#a59b89',1);
    }
    arc(c,22,'#403832',8);arc(c,26,'#988568',1);
  }
  function clock(c,o,t,tick) {
    const yaw=.22+.10*sin(t*.65), phase=o.phase;
    const drift=o.motion ? .1*sin(Math.PI*o.beat) : 0;
    const rot=t*.083+drift-.21;
    c.transform(1,-.135,.045,cos(yaw)*.958,0,0);
    c.save();
    c.globalCompositeOperation='lighter';
    const ray=wash(c,-175,0,175,0,'#00eaff00','#23dfff95','#00eeff','#23dfff95','#00eaff00');
    for(const side of [-1,1]){
      for(const [width,alpha] of [[14,.07],[8,.17],[4,.34],[1.7,.91]]){
        c.save();c.globalAlpha*=alpha;
        line(c,side*50,0,side*171,0,ray,width);c.restore();
      }
      line(c,side*52,0,side*165,0,'#c9ffff',.76);
    }
    c.restore();
    stamp(c,plate('inner',344,102,cog),48,-rot*2);
    arc(c,62,'#080e16',8);arc(c,62,'#3d311f',1.5);arc(c,58,'#c08c55',.64);
    arc(c,63,'#26ddff',1.3+tick*.8,1.18+rot,5.56+rot);
    stamp(c,plate('clock',550,111,bezel),111,rot);
    for(let i=0;i<phase;i++) {
      const a=rot + i*turn/3+.4;
      arc(c,72,'#0a1620',8,a-.065,a+.065);
      arc(c,72,'#2fe6ff',1.6,a-.065,a+.065);
    }
    stamp(c,plate('arms',344,67,drive),67, o.motion ? .49*cos(Math.PI*o.beat) + (1-o.arrival)*turn : 0);
    if (tick>.02) {c.save();c.globalAlpha*=tick;bloom(c,0,-1,13,'#ffe99970');c.restore();}
    if (o.flash>0) arc(c,79,'#fff3d4',o.flash*4);
  }
  function spiral(c, crimson) {
    const plume = crimson ? '#fb306e' : '#729bde';
    bloom(c,0,0,87,plume+'2a');
    // Tight spiral bands, broadening and cooling as the dust drifts out.
    const arms = crimson ? 3 : 2;
    for(let j=0;j<arms;j++){
      const base=j*turn/arms;
      for(let n=0;n<24;n++){
        const off=(rand(j*122+n)-.5)*.76;
        const tail=35+rand(n+758)*60;
        c.beginPath();
        for(let r=.8;r<tail;r+=1.36){
          const a=base+off+1.45*Math.log(r+1)+.077*sin(r*.149+n);
          c.lineTo(r*cos(a),r*sin(a));
        }
        c.strokeStyle=wash(c,0,-78,0,78,plume+'00',plume+'20',plume+'00');
        c.lineWidth=.54+rand(n+142)**3*3.3;
        c.stroke();
      }
      c.beginPath();
      for(let r=.2;r<57;r+=.75){
        const a=base+1.45*Math.log(r+1);
        c.lineTo(r*cos(a),r*sin(a));
      }
      c.strokeStyle=dye(c.createRadialGradient(0,0,0,0,0,58),'#fff1eacd',plume+'60',plume+'00');
      c.lineWidth=.88;c.stroke();
    }
    for(let i=0;i<2350;i++){
      const r=1+rand(i+3)**1.43*94;
      const a=1.45*Math.log(r+1)+i%arms*turn/arms+(rand(i+190)-.5)*rand(i+333)*3.1;
      const v=clamp(1-r/96);
      c.fillStyle= i%10 ? plume+'7a' : '#fff3e1cc';
      c.fillRect(r*cos(a),r*sin(a),1.05*v,.81*v);
    }
    bloom(c,0,0,21,plume+'88');bloom(c,0,0,9,'#ffdedea0');disc(c,0,0,2.1,'#fff3ef');
  }
  function lens(c) {
    const haze=dye(c.createRadialGradient(0,0,76,0,0,152),
      '#3e78bb00',[.15,'#62a9ff93'],[.37,'#477ad14b'],'#2357b900');
    disc(c,0,0,152,haze);
    for(let i=0;i<525;i++) {
      const r=97+rand(i)**2.8*51,a=turn*rand(i+1099);
      arc(c,r,i%5?'#76b2ff18':'#eaf9ff4b',.08+rand(i+777)*.46,a,a+.05+rand(i+137)*.31);
    }
    // Background starlight shears into two tangent streams at the photon ring.
    for(let j=0;j<2;j++) {
      c.save();c.rotate(j*Math.PI);
      c.beginPath();c.arc(0,0,98,0,turn);c.rect(-152,-152,304,304);c.clip('evenodd');
      for(let i=0;i<92;i++){
        const s=rand(i)-.5;
        c.beginPath();c.moveTo(-46,85+s*5);
        c.quadraticCurveTo(77+s*47,151+s*27,151+s*14,-21+s*68);
        c.strokeStyle=i%7?'#5795ee10':'#bccfff27';c.lineWidth=.23+rand(i+201)*.69;c.stroke();
      }
      c.restore();
    }
    for(let i=0;i<4;i++){
      c.save();c.rotate(i*turn/4);
      bloom(c,93,32,31,'#7ec1ff90');bloom(c,93,32,12,'#ccedff87');c.restore();
    }
    c.save();
    c.globalCompositeOperation='destination-in';
    const edge=dye(c.createRadialGradient(0,0,101,0,0,151),'#fff','#ffffffbb','#ffffff00');
    c.fillStyle=edge; c.fillRect(-152,-152,304,304); c.restore();
    const r=dye(c.createRadialGradient(0,0,0,0,0,99),'#140615',[.52,'#020108'],[.89,'#040613'],[.96,'#0d244b'],'#93caff');
    disc(c,0,0,98,r);
    arc(c,98,'#cbebff',1.7);arc(c,98,'#f5ffff',.75);
  }
  function voidstar(c,o,t,tick) {
    const r=o.flight?83:93;
    stamp(c,plate('ring',672,152,lens),r*1.52,t*.082);
    const k=Math.min(3,o.phase);
    stamp(c,plate('vortex',352,96,g=>spiral(g,true)),r*(.585+.055*k+.017*tick),-t*.33);
    // Swallowed fragments remain inside the horizon, one count per lost phase.
    if(k>0&&!o.flight) {
      const scars=[0,2,4,5][k];
      for(let i=0;i<scars;i++) {
        const a=t*.115+i*turn/5;
        arc(c,r*.79,'#af568596',.76,a-.09,a+.09);
        disc(c,cos(a)*r*.79,sin(a)*r*.79,.78,'#ff8fca');
      }
    }
    if(o.flash>0) arc(c,r*.98,'#ffffff',3.6*o.flash);
  }
  function draw(c,kind,r,o) {
    if (kind!=='clock' && kind!=='nullstar') return false;
    const t=o.motion?o.t:0, tick=o.motion?Math.pow(1-(o.beat%1+1)%1,4):0;
    c.save();
    try {
      c.scale(r/100,r/100);
      if(kind==='clock')clock(c,o,t,tick);
      else voidstar(c,o,t,tick);
    } finally { c.restore(); }
    return true;
  }
  // Cracked moons carry a spray of iron along the same curved trajectory.
  function moon(c) {
    c.save();
    c.beginPath(); c.arc(0,0,84,.74,turn-.78);
    c.lineTo(42,-39); c.lineTo(52,-14); c.lineTo(19,11); c.lineTo(41,22);
    c.lineTo(33,41);c.closePath();c.clip();
    const shade=dye(c.createRadialGradient(54,42,0,26,25,122),'#04050d','#070e1e','#131e32','#788eac');
    disc(c,0,0,86,shade);
    for(let i=0;i<660;i++){
      const x=rand(i)*175-87,y=rand(i+2211)*173-86;
      const r=rand(i+101)**8*7+.33;
      disc(c,x,y,r,'#c5d7ed1f');disc(c,x-.2*r,y-.3*r,r,'#03041240');
    }
    arc(c,83,'#a9d5ff',1.2);
    c.restore();
    for(let i=0;i<26;i++){
      c.save();c.translate(49+rand(i)*75,(rand(i+81)-.5)*94);
      const r=3+rand(i+66)**3*18;
      c.rotate(i*.61);
      c.beginPath(); c.moveTo(-r*.8,-r*.65); c.lineTo(.27*r,-r);
      c.lineTo(r,r*.45);c.lineTo(0,r);c.lineTo(-r,r*.21);c.closePath();
      c.fillStyle=wash(c,-r,-r,r,r,'#c5dbf5','#405370','#030714','#090f20');c.fill();
      c.restore();
    }
  }
  function edgeMoon(c,x,y,r,angle,len) {
    c.save();
    c.translate(x,y);c.rotate(angle);
    for(let i=0;i<13;i++){
      c.beginPath();c.moveTo(r*.6,0);
      c.quadraticCurveTo(len*.65, r*(-.36+rand(i)*.4),len,r*(1.2+rand(i+5)));
      c.strokeStyle=wash(c,0,0,len,0,'#89aefd15','#689ee834','#366dbe00');c.lineWidth=.45; c.stroke();
    }
    for(let i=0;i<150;i++){
      const u=rand(i+400),x=r*.75+u*len;
      const y=(u*u*1.55 + (rand(i+888)-.5)*.68*(1-u))*r;
      disc(c,x,y,.17+rand(i+615)**5*r*.084*(1-u),'#b9d6ff59');
    }
    stamp(c,plate('moon',252,144,moon),r*1.65); c.restore();
  }
  function deepspace(c,w,y,s) {
    const dust=plate('spiral',288,96,g=>spiral(g,false));
    const tilt=[[.09,.39,.19,-.77],[.74,.15,.17,-.58],[.39,.12,.15,-.61],
                [.86,.76,.19,-.87],[.17,.84,.17,.18],[.65,.96,.14,-.55]];
    for(const [u,v,q,a] of tilt){
      c.save(); c.translate(u*w,v*y); c.rotate(a);c.scale(1,.27);
      stamp(c,dust,s*q);c.restore();
    }
    for(let i=0;i<1750;i++) {
      const x=w*rand(i+99), py=y*rand(i+911), f=rand(i+143)**10;
      c.fillStyle=i%4?'#bcd9ff94':'#e1bdff83';
      c.fillRect(x,py,.38+f,.41+f);
      if(f>.958) bloom(c,x,py,4,'#78acff75');
    }
    edgeMoon(c,w*.092,y*.25,s*.077,-.34,s*.35);
    edgeMoon(c,w*.92,y*.34,s*.051,2.68,s*.3);
    edgeMoon(c,w*.85,y*.78,s*.043,2.83,s*.22);
  }
  function works(c,w,y,s) {
    const tooth=plate('vaultCog',512,102,cog);
    // Different scales and angles in the intervening mist separate the gear trains.
    function wheel(x,h,r,rot,squash,alpha) {
      c.save(); c.translate(x*w,h*y);c.rotate(rot);c.scale(1,squash);
      c.globalAlpha*=alpha;
      stamp(c,tooth,r*s,rot*.84);
      c.restore();
    }
    wheel(.62,.11,.81,.43,.93,.22);
    wheel(.44,.73,.52,.62,.62,.34);
    wheel(-.1,.62,.57,-.48,.7,.44);
    wheel(1.14,.57,.52,.56,.78,.48);
    wheel(.11,.03,.52,-.6,.62,.41);
    wheel(.09,.17,.74,.93,.79,.31);
    wheel(.94,.08,.48,.63,.68,.55);
    for(let i=0;i<17;i++){
      const x=rand(i)*w, py=y*(.51+rand(i+122)*.61);
      bloom(c,x,py,s*(.1+rand(i+55)*.32),'#527faa29');
    }
    wheel(.39,1.15,.31,.36,.7,.52);
    wheel(.02,1.05,.43,.63,.69,.83);
    wheel(1.07,1.14,.61,-.56,.81,.72);
    for(let i=0;i<500;i++){
      const x=rand(i)*w,h=rand(i+610)*y;
      c.fillStyle=i%5?'#95d8f433':'#ffca7973';
      c.fillRect(x,h,.42+rand(i+400)*1.2,.8);
    }
  }
  function runway(c,w,h,y,s,clock) {
    const depth=h-y;
    c.fillStyle=wash(c,0,y,0,h,'#243649','#0d1826','#060a14','#080b12','#03060c');
    c.fillRect(0,y,w,depth);
    c.save();c.beginPath();c.rect(0,y,w,depth);c.clip();
    for(const side of [-1,1]){
      c.save();
      c.translate(w*(.5+side*.26),y);
      c.transform(1,0,side*.27,1,0,0);
      c.scale(.25,1);
      bloom(c,0,0,depth*.91,clock?'#ffbf7a55':'#84abec40');
      c.restore();
    }
    for(let i=0;i<400;i++) {
      c.fillStyle=i%2?'#b5cff410':'#00000836';
      c.fillRect(rand(i)*w, y+depth*rand(i+77),s*rand(i+178)*.21,.42);
    }
    for(let i=0;i<=14;i++){
      const py=y+Math.pow(i/14,2.55)*depth;
      line(c,0,py,w,py,'#00000b',1);line(c,0,py+1,w,py+1,'#507aaa49',.7);
    }
    for(const d of [-1,1]) {
      for(const k of [.47,1,1.07,1.5,2.3,2.74]) {
        const x=w*(.5+.116*d*k), far=w*(.5+.99*d*k);
        line(c,x,y,far,h,'#060915',1.4);
        line(c,x+1,y,far+2,h,'#6093bb59',.65);
      }
      const x=w*(.5+.116*d), far=w*(.5+.99*d);
      line(c,x,y,far,h,'#28caff25',6);
      line(c,x,y,far,h,'#7edfff',1.7);
      line(c,x,y,far,h,'#d0fcff',.64);
    }
    c.restore();
    line(c,0,y,w,y,wash(c,0,0,w,0,'#5889be00','#bae7ffab','#5889be00'),1.1);
    c.save(); c.translate(w/2,y); c.scale(1,.13);
    bloom(c,0,0,w*.47,'#7cbdf35b');
    c.restore();
  }
  let vista;
  function arena(c,kind,w,h,t,mix,motion,detail) {
    if((kind!=='clock'&&kind!=='nullstar') || detail==='off'|| w<1 || h<1)return false;
    const clock=kind==='clock', low=detail==='low';
    const y=h*(w/h>1.5 ? .76 : .641), s=Math.min(w,y);
    if(!vista||vista.w!==w||vista.h!==h||vista.kind!==kind||vista.low!==low) {
      const surface=document.createElement('canvas');
      const scale=Math.min(low ? .9 : 1.48,(low?768:1380)/Math.max(w,h));
      surface.width=Math.ceil(w*scale);surface.height=Math.ceil(h*scale);
      const g=surface.getContext('2d');g.scale(surface.width/w,surface.height/h);
      g.fillStyle=clock?wash(g,0,0,0,y,'#020610','#14202e','#3b5365'):wash(g,0,0,0,y,'#030510','#070d1f','#142342');
      g.fillRect(0,0,w,h);
      if(clock)works(g,w,y,s);else deepspace(g,w,y,s);
      g.fillStyle=wash(g,0,0,0,y,'#00020aaa','#0608192b','#0d162b00','#00041536','#689cc24f');
      g.fillRect(0,0,w,y);
      runway(g,w,h,y,s,clock);
      vista={surface,w,h,kind,low};
    }
    c.save();
    c.globalAlpha*=mix;
    c.drawImage(vista.surface,-6,-6,w+12,h+12);
    if(motion&&!low) {
      const count=clock?32:57;
      c.fillStyle=clock?'#f4ce9c':'#b6d6ff';
      for(let i=0;i<count;i++){
        const f=((rand(i+55)+t*(.009+.014*rand(i+9)))%1+1)%1;
        const x=rand(i+114)*w+s*.02*sin(t*.32+i),py=(clock?1-f:f)*y;
        c.globalAlpha=mix*.48*sin(f*Math.PI)*(.57+.43*sin(t*1.15+i*7.1));
        c.fillRect(x,py,1.2,1.25);
      }
    }
    c.restore();return true;
  }
  window.RVOuter={draw,arena};
})();

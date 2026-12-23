// Small, presentation-only painters in target space. Nothing here owns a clock,
// changes a note, consumes the gameplay RNG, or registers an input.
(() => {
  'use strict';
  const tau=Math.PI*2, {sin,cos}=Math, cuts=[];
  const sat=x=>Math.max(0,Math.min(1,x));
  function line(c,a,b,x,y,col,w){
    c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  function facet(c,col,...p){
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath();c.fillStyle=col;c.fill();
  }
  function dot(c,x,y,r,col){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function halo(c,x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col+'c0');g.addColorStop(.23,col+'61');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function lamps(c,x,y,r,drive,moving){
    c.save();c.globalCompositeOperation='source-over';
    for(let i=-1;i<=1;i++){
      const px=x+i*r*.355,py=y+r*(.223-.021*Math.abs(i));
      const length=r*(moving?.64+drive*.21:.19);
      const g=c.createLinearGradient(px,py,px,py+length);
      g.addColorStop(0,'#b2fbff');g.addColorStop(.27,'#37e6ffcc');g.addColorStop(1,'#177aff00');
      line(c,px,py,px,py+length,g,Math.max(.75,r*.027));
      dot(c,px,py,r*.068,'#060d21');dot(c,px,py,r*.047,'#00a4fe');
      halo(c,px,py,r*.12,'#08cfff');dot(c,px,py,r*.031,'#d9ffff');
    }
    c.restore();
  }
  // The parts the powers are made of are photographs of the bosses' own: see
  // titans/trophies.mjs. Each painter below keeps a drawn stand-in for a
  // browser that has none.
  const part=id=>window.RVCubex?.trophies?.part(id)||null;
  function put(c,p,x,y,k,a=0,img=p.img){
    c.save();c.translate(x,y);if(a)c.rotate(a);c.drawImage(img,-p.w*k/2,-p.h*k/2,p.w*k,p.h*k);c.restore();
  }
  // A bevelled, cleaved volcanic stone, pointing along local +X.
  function wedge(c,x,y,r,a,heat=0){
    const p=part('razor');
    if(p){
      c.save();c.globalCompositeOperation='source-over';put(c,p,x+cos(a)*r*.10,y+sin(a)*r*.10,r*1.02,a);
      c.globalCompositeOperation='lighter';halo(c,x-cos(a)*r*.86,y-sin(a)*r*.86,r*(.42+.3*heat),'#ff5a20');
      if(heat>.02){halo(c,x+cos(a)*r*1.06,y+sin(a)*r*1.06,r*.62*heat,'#ffd08a');c.globalAlpha*=heat*.55;put(c,p,x+cos(a)*r*.10,y+sin(a)*r*.10,r*1.06,a)}
      c.restore();return;
    }
    c.save();c.translate(x,y);c.rotate(a);c.scale(r,r);c.globalCompositeOperation='source-over';
    const g=c.createLinearGradient(-.8,-.6,.42,.4);
    g.addColorStop(0,'#b8a5a0');g.addColorStop(.29,'#59474b');g.addColorStop(.67,'#150f1a');g.addColorStop(1,'#35171a');
    facet(c,'#0c0810',-.75,-.76,1.02,0,-.75,.76);
    facet(c,g,-.75,-.76,.86,0,-.17,-.045);
    facet(c,'#261a24',-.75,.76,.96,0,-.17,-.045);
    facet(c,'#120e17',-.75,-.76,-.17,-.045,-.75,.76);
    for(let k=0;k<8;k++){
      const h=.55-k*.066;
      line(c,-.66+k*.065,-h,-.42+k*.058,-h*.52,'#f2dccc26',.013);
    }
    line(c,-.75,-.747,.96,0,'#c9aca2',.027);
    line(c,-.75,.76,.98,0,'#9b4330',.032);
    line(c,-.75,-.76,-.17,-.045,'#766676',.018);
    line(c,-.17,-.045,.13,-.064,'#ed4225',.026);line(c,.13,-.064,.32,.012,'#ff6b25',.034);
    line(c,.32,.012,1,0,'#ffbc57',.047);
    halo(c,.79,0,.38,'#ff4417');line(c,.67,0,1,0,'#fff4b8',.03);
    c.restore();
  }
  function split(x,y,r,t,n,a){
    if(cuts.length>=4)cuts.shift();
    cuts.push({x,y,r,t,n,a:n===3?-Math.PI/2:a});
  }
  function pieces(c,t,moving){
    for(let j=cuts.length-1;j>=0;j--){
      const {x,y,r,t:t0,n,a}=cuts[j],u=(t-t0)/(moving?.36:.14);
      if(u<0||u>=1){cuts.splice(j,1);continue}
      const s=moving?u:0, step=tau/n, col=n===3?'#ff6919':'#06e5ff';
      c.save();c.translate(x,y);c.lineCap='round';
      for(let i=0;i<n;i++){
        const v=a+step*i,b=v+step*.5,f=(1-u)**1.6;
        c.save();c.globalAlpha=f;
        c.translate(cos(b)*r*s*.22,sin(b)*r*s*.22);
        c.rotate((i%2?1:-1)*s*(n===2?.35:.19));
        const gap=.057+.28*s;
        c.beginPath();c.arc(0,0,r,v+gap,v+step-gap);
        c.strokeStyle=col+'58';c.lineWidth=8;c.stroke();
        c.strokeStyle=col;c.lineWidth=3.5;c.stroke();
        c.strokeStyle='#fff4cc';c.lineWidth=1.45;c.stroke();c.restore();
        c.save();c.rotate(v);c.translate(r,0);c.globalAlpha=f;
        halo(c,0,0,17*(1-.5*s),col);
        for(let k=0;k<7;k++){
          const d=(7+(k*37%32))*s,ang=k*2.38+i,dx=cos(ang),dy=sin(ang);
          line(c,d*dx,d*dy,(d+5)*dx,(d+5)*dy,k%2?col:'#fffadb',1.25);
        }
        c.restore();
      }
      c.restore();
    }
  }
  function basalt(c,x,y,r,t,moving,notes,radius){
    // Aim toward the nearest approaching note. Each point meets its own cut.
    let reach=r*2.04, best=Infinity;
    for(const n of notes){
      if(n.hit||n.missed||n.created>t)continue;
      const d=radius(n,t);if(d>=4.2*r&&d<best)best=d;
    }
    if(moving)reach+=sat((5.8*r-best)/(1.6*r))**2*2.16*r;
    for(let i=cuts.length-1;i>=0;i--){
      const k=cuts[i],u=(t-k.t)/.245;
      if(k.n===3&&moving&&u>=0&&u<1){
        reach=Math.max(reach,r*2.04+(k.r-r*2.04)*(1-u)**2);
        x+=(k.x-x)*(1-u);y+=(k.y-y)*(1-u);break;
      }
    }
    if(!part('razor')){for(let i=0;i<3;i++){
      const a=-Math.PI*.5+i*tau/3;
      wedge(c,x+cos(a)*(reach-r*.64),y+sin(a)*(reach-r*.64),r*.64,a);
    }return}
    // Triarch's own guard: three razors on a burning triangle, thrown out to
    // meet a ring and back on their mounts before the next.
    const out=sat((reach/r-2.04)/2.16),k=r*.80,base=r*1.36,turn=moving?.05*sin(t*1.3):0,tri=[];
    c.save();c.lineCap='round';c.lineJoin='round';
    for(let i=0;i<3;i++){const a=-Math.PI*.5+i*tau/3+turn;tri.push([x+cos(a)*base*.92,y+sin(a)*base*.92])}
    c.globalCompositeOperation='lighter';
    for(const [w,col] of [[r*.16,'#ff3a1424'],[r*.055,'#ff5a20a0'],[r*.018,'#ffe0b0']]){c.beginPath();tri.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.strokeStyle=col;c.lineWidth=w;c.stroke()}
    c.restore();
    for(let i=0;i<3;i++){
      const a=-Math.PI*.5+i*tau/3+turn,d=base+out*(reach-r*2.04)+k*.18,px=x+cos(a)*d,py=y+sin(a)*d;
      if(out>.03){c.save();c.globalCompositeOperation='lighter';const g=c.createLinearGradient(tri[i][0],tri[i][1],px,py);g.addColorStop(0,'#ff3a1400');g.addColorStop(1,'#ff6a2ab0');line(c,...tri[i],px,py,g,r*.30*(1-.4*out));line(c,...tri[i],px,py,'#ffd9a060',r*.05);c.restore()}
      wedge(c,px,py,k,a,out);
    }
  }
  function saw(c,x,y,r,t,moving){
    const p=part('saw');
    if(p){
      const k=r*1.02,a=moving?t*5.1:.3,glow=.72+.28*sin(t*21);
      c.save();c.globalCompositeOperation='source-over';
      put(c,p,x,y,k,a);if(moving){c.globalAlpha*=.34;put(c,p,x,y,k,a-.10,p.blur)}c.restore();
      // hot at the rim, and lit from inside by the same signal that drove it
      c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
      const g=c.createRadialGradient(x,y,k*.52,x,y,k*1.16);g.addColorStop(0,'#00d8ff00');g.addColorStop(.06,'#28f0ff55');g.addColorStop(.30,'#00a8ff10');g.addColorStop(.82,'#28e8ff18');g.addColorStop(.93,'#a8f8ff48');g.addColorStop(1,'#00c8ff00');
      dot(c,x,y,k*1.16,g);
      if(moving)for(let i=0;i<3;i++){const q=t*13+i*tau/3;for(let j=0;j<4;j++){c.beginPath();c.arc(x,y,k*(1.01+.012*i),q-j*.16-.16,q-j*.16);c.strokeStyle=['#ffffff','#a8f8ff','#40e8ff','#0098c8'][j];c.globalAlpha=(.62-j*.14)*glow;c.lineWidth=k*(.040-j*.006);c.stroke()}}
      c.restore();return;
    }
    c.save();c.translate(x,y);c.rotate(moving?t*1.41:0);
    c.scale(r,r);c.globalCompositeOperation='source-over';
    const steel=c.createLinearGradient(0,-1.02,0,-.68);
    for(const [p,v] of [[0,'#b0ccd7'],[.1,'#394453'],[.54,'#0b1322'],[.86,'#16324a'],[1,'#3af4fe']])steel.addColorStop(p,v);
    for(let i=0;i<6;i++){
      c.rotate(tau/6);
      facet(c,steel,-.51,-.9,.51,-.9,.418,-.733,-.418,-.733);
      line(c,-.385,-.881,.39,-.881,'#788da4',.012);
      line(c,-.31,-.86,.32,-.86,'#060a18',.031);
      line(c,-.32,-.849,.18,-.849,'#57ebf8',.014);
      for(let j=0;j<9;j++){
        const a=-.4+j*.088;
        facet(c,'#33effc',a,-.742,a+.086,-.742,a+.068,-.653);
        facet(c,'#13758b',a,-.742,a+.037,-.735,a+.068,-.653);
      }
      line(c,-.39,-.737,.39,-.737,'#adffff',.021);
      dot(c,.47,-.814,.103,'#667686');dot(c,.47,-.814,.085,'#0b121f');
      dot(c,.47,-.814,.051,'#354559');dot(c,.47,-.814,.026,'#06131d');
      halo(c,.42,-.839,.17,'#0bcff1');
    }
    c.restore();
  }
  function grid(c,x,y,r,t,moving,snap,left){
    const p=part('corner');
    if(p){
      // four corners of its plating stand round you and slam shut on every ring
      const beat=moving?.035*sin(t*2.6):0,s=(1.30+beat-.20*snap)*r,k=r*.82,tilt=moving?.05*sin(t*1.2):0;
      c.save();c.translate(x,y);c.rotate(tilt);
      c.globalCompositeOperation='lighter';
      const g=c.createLinearGradient(0,-s,0,s);g.addColorStop(0,'#a6ff3d1c');g.addColorStop(.5,'#a6ff3d08');g.addColorStop(1,'#a6ff3d22');c.fillStyle=g;c.fillRect(-s,-s,2*s,2*s);
      for(let i=1;i<4;i++){const q=-s+i*s*.5;line(c,q,-s,q,s,'#a6ff3d26',r*.014);line(c,-s,q,s,q,'#a6ff3d26',r*.014)}
      if(moving){const q=-s+((t*.9)%1)*2*s;line(c,-s,q,s,q,'#dcff8a55',r*.03)}
      if(snap>.02){c.globalAlpha=snap;c.strokeStyle='#eaffb0';c.lineWidth=r*.05;c.strokeRect(-s,-s,2*s,2*s);c.globalAlpha=1}
      c.globalCompositeOperation='source-over';
      for(let i=0;i<4;i++){c.save();c.rotate(i*Math.PI*.5);put(c,p,-s+k*.50,-s+k*.50,k);
        c.globalCompositeOperation='lighter';halo(c,-s+k*.125,-s+k*.125,r*(.22+.34*snap),'#b8ff30');
        if(moving)for(let j=0;j<3;j++){const u=(t*.7+i*.27+j*.33)%1;c.fillStyle='#d8ff70';c.globalAlpha=(1-u)*.8;const e=r*.055*(1-u*.5);c.fillRect(-s-u*r*.34-e,-s+j*r*.24-u*r*.10,e,e)}
        c.restore();}
      line(c,-s+k*.6,s+r*.10,-s+k*.6+(2*s-k*1.2)*sat(left),s+r*.10,'#f4ffd0',r*.045);
      c.restore();return;
    }
    c.save();c.translate(x,y);c.scale(r,r);
    const a=moving?.1*sin(t*1.45):0, s=1.13+.1*snap;
    c.rotate(a);c.scale(s,s);
    c.fillStyle='#9cff090b';c.fillRect(-.98,-1.12,1.96,2.24);
    for(let i=0;i<4;i++){
      c.rotate(Math.PI*.5);
      const a=i%2?1.12:.98,b=i%2?.98:1.12;
      line(c,-a,-b,a,-b,'#99ff172e',.13);
      line(c,-a,-b,a,-b,'#acff20',.027);
      line(c,-a,-b,-a*.79,-b*.78,'#c3ff4f',.018);
      line(c,-a*.79,-b*.78,a*.79,-b*.78,'#a1ff1a80',.012);
      halo(c,-a,-b,.42,'#c5ff0c');
      c.fillStyle='#f6ff9e';c.fillRect(-a-.055,-b-.055,.11,.11);
      for(let j=0;j<6;j++){
        const k=moving?(t*.8+i*.24+j*.39)%1:.46;
        c.fillStyle=j%2?'#aaff2166':'#befb21ba';
        c.fillRect(-a+sin(j*4+i)*k*.41,-b-k*.45,.046,.046);
      }
    }
    line(c,-.98,1.13,-.98+1.96*sat(left),1.13,'#fffecb',.045);
    c.restore();
  }
  function prism(c,x,y,r,t,moving,flash,fans,colors){
    const A=part('shard0'),B=part('shard1');
    if(A&&B){
      const turn=moving?t*.22:0,n=9,open=1.22+(moving?.035*sin(t*1.7):0)-.12*flash,k=r*.92;
      c.save();c.translate(x,y);
      // inside the stone: dark, with the light it is holding
      const g=c.createRadialGradient(0,0,r*.35,0,0,r*1.42);g.addColorStop(0,'#1a083a00');g.addColorStop(.55,'#12042e8c');g.addColorStop(.86,'#3a1078b0');g.addColorStop(1,'#1a083a00');dot(c,0,0,r*1.42,g);
      for(const pass of [0,1])for(let i=0;i<n;i++){
        if(i%2!==pass)continue;const a=turn+i*tau/n,p=i%2?A:B,d=r*(open+(i%2?.30:.12)),s=k*(i%2?1.02:.80);
        c.save();c.rotate(a);c.translate(d,0);c.rotate(Math.PI*.5+(i%2?.10:-.12));put(c,p,0,0,s);c.restore();
      }
      c.globalCompositeOperation='lighter';
      for(let i=0;i<n;i++){const a=turn+i*tau/n,b=a+tau/n,q=r*open*.80;line(c,cos(a)*q,sin(a)*q,cos(b)*q,sin(b)*q,'#c79affa0',r*.022)}
      if(flash>.02){c.globalAlpha=flash;halo(c,0,0,r*1.7,'#b070ff');c.globalAlpha=1}
      c.restore();
      // white light in, a spectrum out
      for(const f of fans.slice(-2)){
        const u=sat((t-f.t0)/.55),L=r*(moving?2.2+u*3.2:2.4),w=.44;
        c.save();c.translate(x,y);c.rotate(f.dir);c.globalCompositeOperation='lighter';c.globalAlpha=(1-u)**1.5;
        colors.forEach((col,i)=>{const q=(i/6-.5)*w,z=q+w/6*1.12,g=c.createLinearGradient(r*.7,0,L,0);g.addColorStop(0,col+'f0');g.addColorStop(.5,col+'8c');g.addColorStop(1,col+'00');facet(c,g,r*.72,r*q*.30,L*cos(q),L*sin(q),L*cos(z),L*sin(z),r*.72,r*z*.30)});
        halo(c,r*.78,0,r*(.55+.35*flash),'#fff0dc');dot(c,r*.78,0,r*.085,'#ffffff');c.restore();
      }
      return;
    }
    c.save();c.translate(x,y);c.scale(r,r);
    const phase=moving?sin(t*.95)*.09:0;
    for(let i=0;i<8;i++){
      c.save();c.rotate(i*tau/8+phase);
      const d=i%2?.92:1.14;
      facet(c,'#080417e3',-.49,-.95,.34,-.82,.11,-1.52*d);
      facet(c,'#30134e',-.49,-.95,-.12,-1.11,.11,-1.52*d);
      facet(c,'#935ece',-.49,-.95,-.39,-.97,.11,-1.52*d);
      facet(c,'#592295',-.12,-1.11,.34,-.82,.04,-1.04);
      line(c,-.41,-.943,-.14,-1.096,'#f2c8ff',.02);
      line(c,.11,-1.52*d,.34,-.82,'#ae58ef',.016);c.restore();
    }
    for(const f of fans.slice(-2)){
      const u=sat((t-f.t0)/.55),a=f.dir,L=moving?1.3+u*1.19:1;
      c.save();c.rotate(a);c.translate(1.1,0);c.globalAlpha=(1-u)**1.6;
      colors.forEach((color,i)=>{
        const dy=(i-2.5)*.119*L;
        line(c,0,0,L,dy,color+'65',.115);line(c,0,0,L,dy,color,.036);
      });
      halo(c,0,0,.39+flash*.23,'#ffcc8b');dot(c,0,0,.084,'#fffad5');c.restore();
    }
    c.restore();
  }
  function phantom(c,x,y,r,t,events,moving){
    const p=part('dial'),q=part('hand'),craft=window.RVCubex?.portrait;
    if(p&&q){
      const hit=events.at(-1),age=hit?t-hit.t0:2,flash=moving?sat(1-age/.42):0,R=r*1.62;
      c.save();c.globalAlpha*=.94;put(c,p,x,y,R,moving?Math.floor(t*2)*tau/60+tau/60*sat((t*2%1)*7):0);c.restore();
      c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(x,y,R*.30,x,y,R*.72);g.addColorStop(0,'#38e0ff00');g.addColorStop(.92,'#38e0ff20');g.addColorStop(1,'#38e0ff00');dot(c,x,y,R*.72,g);c.restore();
      // the hands keep its time, not yours
      const h=(a,L,w)=>{c.save();c.translate(x,y);c.rotate(a);c.drawImage(q.img,-w/2,-L,w,L*1.16);c.restore()};
      c.save();c.globalAlpha*=.80;h(moving?t*.52:.6,R*.50,R*.17);h(moving?t*3.1+flash*1.2:2.2,R*.70,R*.14);c.restore();
      // where you were a moment ago
      if(craft){const dir=hit?Math.atan2(hit.dy,hit.dx):0,w=craft.w*r*.83,z=craft.h*r*.83;
        for(let i=3;i>0;i--){const d=r*i*(moving?.20+.05*sin(t*2.2)+.42*flash:.25),dx=hit?-cos(dir)*d:-d,dy=hit?-sin(dir)*d:0;
          c.save();c.globalAlpha*=(.42-i*.10)*(1+.6*flash);c.drawImage(craft.hull,x+dx-w/2,y+dy-z/2,w,z);c.globalCompositeOperation='lighter';c.globalAlpha*=.9;c.drawImage(craft.lights,x+dx-w/2,y+dy-z/2,w,z);
          c.beginPath();c.ellipse(x+dx,y+dy+r*.04,r*.84,r*.24,0,0,tau);c.strokeStyle='#5ff0ff';c.lineWidth=r*.024;c.stroke();c.restore()}}
      return;
    }
    c.save();c.translate(x,y);c.scale(r,r);
    const hit=events.at(-1),age=hit?t-hit.t0:2;
    const flash=moving?sat(1-age/.42):0;
    const dir=hit?Math.atan2(hit.dy,hit.dx):0;
    c.rotate(moving?dir*flash:0);
    for(let i=3;i>0;i--){
      c.save();c.globalAlpha=(.49-i*.1)*(1+flash);
      c.translate(-i*(.55+flash*.24),.14*i);
      c.fillStyle='#44c6fc54';c.strokeStyle='#95edff';c.lineWidth=.026;
      c.beginPath();c.ellipse(0,0,.72,.154,0,0,tau);c.fill();c.stroke();
      c.beginPath();c.ellipse(0,-.05,.35,.26,0,Math.PI,tau);c.stroke();
      line(c,-.7,0,.64,0,'#76f3ff',.057);c.restore();
    }
    c.rotate(moving?t*.71:0);
    for(let i=0;i<16;i++){
      c.rotate(.109);
      line(c,0,-1.13,0,-(i%4?1.23:1.31),'#e5ae77',i%4?.024:.049);
    }
    c.strokeStyle='#ffc47c';c.lineWidth=.033;
    c.beginPath();c.arc(0,0,1.1,-Math.PI*.5-1.77,-Math.PI*.5);c.stroke();c.restore();
  }
  function escort(c,x,y,r,t,moving){
    const p=part('collar');
    if(p){
      const k=r*1.16,a0=moving?t*.42:0;
      c.save();const g=c.createRadialGradient(x,y,r*.5,x,y,r*1.42);g.addColorStop(0,'#5cf60000');g.addColorStop(.78,'#8cff2a14');g.addColorStop(.92,'#b8ff7748');g.addColorStop(1,'#8cff2a00');c.globalCompositeOperation='lighter';dot(c,x,y,r*1.42,g);
      for(let i=0;i<24;i++){const a=i*tau/24-a0*1.6;line(c,x+cos(a)*r*1.06,y+sin(a)*r*1.06,x+cos(a)*r*(i%6?1.10:1.17),y+sin(a)*r*(i%6?1.10:1.17),'#c8ff8a90',r*.018)}c.restore();
      for(let i=0;i<4;i++){const a=a0+i*tau/4;c.save();c.translate(x,y);c.rotate(a);put(c,p,0,-k*1.09,k);c.globalCompositeOperation='lighter';if(moving&&((t*2.4+i*.25)%1)<.22)halo(c,0,-k*1.07,r*.34,'#c8ff60');c.restore()}
      return;
    }
    c.save();c.translate(x,y);c.scale(r,r);
    const g=c.createRadialGradient(-.14,-.15,.39,0,0,1.15);
    g.addColorStop(0,'#5cf60000');g.addColorStop(.8,'#8faf1f0f');g.addColorStop(1,'#b8ff773e');
    dot(c,0,0,1.13,g);
    for(let i=0;i<3;i++){
      c.lineWidth=.027;c.strokeStyle='#bef876';
      const a=i*tau/3+(moving?t*.26:0);
      c.beginPath();c.arc(0,0,1.12,a,a+1.44);c.stroke();
      halo(c,cos(a)*1.12,sin(a)*1.12,.15,'#c1ff66');
    }
    c.restore();
  }
  function tide(c,x,y,r,t,moving){
    if(r<1)return;
    const p=part('orbit');
    if(p){ // the Sovereign's ring, still going round what it kept
      c.save();c.globalCompositeOperation='lighter';halo(c,x,y,r*1.7,'#a040ff');c.globalCompositeOperation='source-over';dot(c,x,y,r*.80,'#04020c');
      c.lineWidth=r*.05;c.strokeStyle='#ffd890';c.beginPath();c.arc(x,y,r*.80,0,tau);c.stroke();
      for(let i=0;i<2;i++)put(c,p,x,y,r*1.02,(moving?t*.9:0)+i*Math.PI);c.restore();return;
    }
    c.save();c.globalCompositeOperation='source-over';c.translate(x,y);c.scale(r,r);
    dot(c,0,0,.91,'#060613');
    for(let i=0;i<10;i++){
      c.rotate(.63);c.beginPath();c.lineWidth=i%3?.012:.037;
      c.strokeStyle=i%3?'#e9761d':'#ffdc87';
      c.arc(.13,0,.74+i*.024,moving?t*.81:0,(moving?t*.81:0)+1.37);c.stroke();
    }
    c.restore();
  }
  // Gothic ribs around the existing Rift transition. Its mask, duration and
  // pilot portrait stay owned by the transition.
  function arch(c,r,t){
    c.save();c.scale(r,r);
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      for(let i=0;i<4;i++){
        const s=1.04+i*.046;
        c.beginPath();c.moveTo(-s,1.34);c.lineTo(-s,-.08);
        c.bezierCurveTo(-s,-.65,-.54*s,-.95,0,-1.42*s);
        c.strokeStyle=i%2?'#ffce68':'#21172b';c.lineWidth=i%2?.018:.087;c.stroke();
      }
      facet(c,'#69401e',-.99,-.08,-1.29,.09,-1.18,-.62);
      facet(c,'#f4a83f',-.99,-.08,-1.18,-.62,-1.09,-.1);c.restore();
    }
    const p=part('orbit');if(p)for(let i=0;i<2;i++)put(c,p,0,0,1.42,t*.5+i*Math.PI);
    halo(c,0,-1.4,.28,'#f19c32');facet(c,'#fff9a5',0,-1.63,.06,-1.42,0,-1.28,-.06,-1.42);
    c.restore();
  }
  // The Black Star's blades, still closed, with a star in them instead.
  function cage(c,x,y,r,t,moving,pulse,k=1){
    const g=part('girdle'),f=part('fang');if(!g||!f||k<=.01)return false;
    const a0=moving?t*.34:0,open=1.0+.05*pulse;
    c.save();c.globalCompositeOperation='source-over';
    for(let i=0;i<8;i++){const a=a0+i*tau/8,s=r*(i%2?.52:.74)*k;c.save();c.translate(x,y);c.rotate(a);put(c,f,0,-r*open-s*.44,s);c.restore()}
    put(c,g,x,y,r*k,-a0*.6);c.restore();return true;
  }
  // The moment you let it out: for a breath the whole trophy stands behind you.
  function loose(c,id,x,y,r,age,moving){
    const k=window.RVCubex?.trophies?.core(id);if(!k||age<0||age>=.62)return;
    const u=age/.62,s=r*(moving?1.5+1.9*(1-(1-u)**3):2.6);c.save();c.globalAlpha*=(1-u)**1.4*.9;c.drawImage(k.frames[k.frames.length>>1],x-s,y-s,2*s,2*s);
    c.globalCompositeOperation='lighter';halo(c,x,y,s*1.1,k.color);c.restore();
  }
  // One of Hexatron's blades in flight. `spin` in turns, `squash` tips it over.
  function disc(c,x,y,r,spin,{squash=1,lean=0,heat=0,alpha=1,fast=1}={}){
    const p=part('disc');c.save();c.globalCompositeOperation='source-over';c.translate(x,y);c.rotate(lean);c.scale(1,squash);c.globalAlpha*=alpha;c.rotate(spin*tau);
    if(p){const k=r/1.06;put(c,p,0,0,k);if(fast>.05){const a=c.globalAlpha;c.globalAlpha=a*.42*fast;put(c,p,0,0,k,-.1,p.blur);c.globalAlpha=a}}
    else{ // drawn stand-in: a steel wheel with six cutting edges
      c.scale(r,r);const g=c.createLinearGradient(-1,-1,1,1);g.addColorStop(0,'#c8d8e4');g.addColorStop(.45,'#5a6a7a');g.addColorStop(1,'#18222e');
      c.beginPath();for(let i=0;i<24;i++){const a=i*tau/24;c.lineTo(cos(a)*.84,sin(a)*.84);c.lineTo(cos(a+.20)*1.04,sin(a+.20)*1.04)}c.closePath();c.fillStyle=g;c.fill();c.strokeStyle='#e8f6ff';c.lineWidth=.03;c.stroke();
      dot(c,0,0,.56,'#0a1018');c.beginPath();for(let i=0;i<6;i++)c.lineTo(cos(i*tau/6)*.44,sin(i*tau/6)*.44);c.closePath();c.fillStyle='#0f8492';c.fill();c.strokeStyle='#40f0ff';c.lineWidth=.05;c.stroke();
    }
    c.restore();
    if(heat>.02){c.save();c.translate(x,y);c.rotate(lean);c.scale(1,squash);c.globalCompositeOperation='lighter';c.globalAlpha*=alpha*heat;c.strokeStyle='#ff9a3c';c.lineWidth=r*.10;c.beginPath();c.arc(0,0,r*.98,0,tau);c.stroke();c.strokeStyle='#fff2d0';c.lineWidth=r*.035;c.stroke();c.restore()}
  }
  window.RVDrive={cage,loose,disc,lamps,wedge,split,pieces,basalt,saw,grid,prism,phantom,escort,tide,arch,clear(){cuts.length=0}};
})();

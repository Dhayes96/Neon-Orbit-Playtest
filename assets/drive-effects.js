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
  // A bevelled, cleaved volcanic stone, pointing along local +X.
  function wedge(c,x,y,r,a){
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
    for(let i=0;i<3;i++){
      const a=-Math.PI*.5+i*tau/3;
      wedge(c,x+cos(a)*(reach-r*.64),y+sin(a)*(reach-r*.64),r*.64,a);
    }
  }
  function saw(c,x,y,r,t,moving){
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
    halo(c,0,-1.4,.28,'#f19c32');facet(c,'#fff9a5',0,-1.63,.06,-1.42,0,-1.28,-.06,-1.42);
    c.restore();
  }
  window.RVDrive={lamps,wedge,split,pieces,basalt,saw,grid,prism,phantom,escort,tide,arch,clear(){cuts.length=0}};
})();

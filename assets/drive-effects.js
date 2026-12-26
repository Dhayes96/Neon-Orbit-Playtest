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
  // The steam that Tempest rides on (hyperdrive/tempest.mjs), for skies that are painted:
  // a few soft billows, made once per paint, spilling over the rim and thinning out below it.
  const clouds=new Map();
  function billows(){
    let q=clouds.get(0);if(q)return q;q=[];let k=11;const rnd=()=>{k=(k*16807)%2147483647;return k/2147483647};
    const low='136,84,255';
    for(let n=0;n<4;n++){
      const e=document.createElement('canvas');e.width=e.height=112;const g=e.getContext('2d');
      for(let i=0;i<34;i++){
        const a=rnd()*tau,d=Math.sqrt(rnd())*30,x=56+cos(a)*d,y=56+sin(a)*d*.86,r=9+rnd()*17,up=sat(.5-(y-56)/52),f=g.createRadialGradient(x,y,0,x,y,r),col=i%3?(up>.5?'196,238,255':'104,150,255'):low;
        f.addColorStop(0,'rgba('+col+','+(.17+.30*up)+')');f.addColorStop(1,'rgba('+col+',0)');g.fillStyle=f;g.fillRect(x-r,y-r,2*r,2*r);
      }
      q.push(e);
    }
    clouds.set(0,q);return q;
  }
  function steam(c,x,y,r,t,side,{beat=0,moving=true,plain=false,alpha=1}={}){
    const q=billows(),N=plain?13:22,u1=r/1.59,s=moving?t%600:0;c.save();c.globalCompositeOperation='source-over';
    for(let i=0;i<N;i++){
      const w=(i*.7548)%1,u=((i+.5*w)/N+s*.17*(.75+.5*((i*.569)%1)))%1,a=((i*.61803)%1)*tau+s*.16+u*(.5+.5*w),z=cos(a);
      if((z<0?-1:1)!==side)continue;
      const R=1.40+.50*sin(u*2.5)+.12*(w-.5),h=-.10-.98*Math.pow(u,1.35)+.10*sin(u*3.14),g=(.30+.92*Math.pow(u,.8))*(.75+.5*w)*u1,al=Math.min(1,u*10)*Math.pow(1-u,.95)*alpha*(1+.4*beat)*(side<0?1:.85);
      if(al<.02)continue;
      c.globalAlpha=Math.min(1,al);c.save();c.translate(x+R*sin(a)*u1,y-h*u1*.985+R*z*u1*.17);c.rotate((w-.5)*1.5+(u-.5)*.7);c.drawImage(q[i%4],-g,-g,g*2,g*2);c.restore();
    }
    if(side>0&&!plain){                                    // grit that has let go of the ground
      c.globalCompositeOperation='lighter';
      for(let i=0;i<14;i++){const w=(i*.7548)%1,u=(i/14+s*(.10+.09*w))%1,a=((i*.61803)%1)*tau+s*(.22+.2*w)+u*2.4,R=(2.05-.77*u*u*(3-2*u))*(.55+.5*((w*7.3)%1)),h=-2.05+1.75*u,b=sin(u*Math.PI)*(.55+.45*sin(s*(3+5*w)+i*40))*alpha;if(b<=.03)continue;const e=(.013+.017*((w*3.7)%1))*u1;c.globalAlpha=Math.min(1,b);c.fillStyle=w>.72?'#d58cff':'#a8f0ff';c.beginPath();c.ellipse(x+R*sin(a)*u1,y-h*u1*.985+R*cos(a)*u1*.17,e,e*(1.3+1.2*(1-u)),0,0,tau);c.fill()}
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
  function thrown(r,t,moving,notes,radius){
    let reach=r*2.04,best=Infinity;
    for(const n of notes){if(n.hit||n.missed||n.created>t)continue;const d=radius(n,t);if(d>=4.2*r&&d<best)best=d}
    if(moving)reach+=sat((5.8*r-best)/(1.6*r))**2*2.16*r;
    for(let i=cuts.length-1;i>=0;i--){const k=cuts[i],u=(t-k.t)/.245;if(k.n===3&&moving&&u>=0&&u<1){reach=Math.max(reach,r*2.04+(k.r-r*2.04)*(1-u)**2);break}}
    return reach;
  }
  function basalt(c,x,y,r,t,moving,notes,radius){
    // Aim toward the nearest approaching note. Each point meets its own cut.
    const reach=thrown(r,t,moving,notes,radius);
    for(let i=cuts.length-1;i>=0;i--){const k=cuts[i],u=(t-k.t)/.245;if(k.n===3&&moving&&u>=0&&u<1){x+=(k.x-x)*(1-u);y+=(k.y-y)*(1-u);break}}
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
  // The moon over Kagero's water, cut in two, and the circle it drew in one breath.
  function phantom(c,x,y,r,t,events,moving){
    const craft=window.RVCubex?.portrait,hit=events.at(-1),age=hit?t-hit.t0:2,flash=moving?sat(1-age/.42):0,R=r*1.42;
    const dx=.85,dy=.527,nx=-dy,ny=dx,gap=r*(.05+.10*flash);
    c.save();c.translate(x,y);
    for(const s of[-1,1]){
      c.save();c.beginPath();c.moveTo(-3*r*dx+nx*s*gap,-3*r*dy+ny*s*gap);c.lineTo(3*r*dx+nx*s*gap,3*r*dy+ny*s*gap);c.lineTo(3*r*dx+nx*s*3*r,3*r*dy+ny*s*3*r);c.lineTo(-3*r*dx+nx*s*3*r,-3*r*dy+ny*s*3*r);c.closePath();c.clip();
      c.translate(s*(nx*gap+dx*gap*1.7),s*(ny*gap+dy*gap*1.7));
      const g=c.createRadialGradient(-R*.35,-R*.5,R*.1,0,0,R);g.addColorStop(0,'#cfe4ff52');g.addColorStop(.7,'#5a7ab038');g.addColorStop(1,'#16223c70');dot(c,0,0,R,g);
      c.globalCompositeOperation='lighter';c.beginPath();c.arc(0,0,R,0,tau);c.strokeStyle='#8fc4ff66';c.lineWidth=r*.12;c.stroke();c.strokeStyle='#eaf6ff';c.lineWidth=r*.035;c.stroke();c.restore();
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=.5+.5*flash;line(c,-R*dx+nx*s*gap,-R*dy+ny*s*gap,R*dx+nx*s*gap,R*dy+ny*s*gap,'#dff8ff',r*.03);c.restore();
    }
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.rotate(moving?t*.22:0);
    for(let i=0;i<7;i++){const q=r*(1.58+i*.034),k=Math.sin(i*2.4)*.16;c.globalAlpha=(.62-.06*Math.abs(i-3))*(1+.4*flash);c.strokeStyle=i===3?'#ff8ca0':'#ff2448';c.lineWidth=r*(.045-.003*i);
      c.beginPath();c.arc(0,0,q,2.3+k*.3,4.9+k);c.stroke();c.beginPath();c.arc(0,0,q,5.15+k*.2,8.0+k*1.6);c.lineWidth*=.55;c.stroke();}
    c.restore();c.restore();
    // where you were a moment ago
    const dir=hit?Math.atan2(hit.dy,hit.dx):0,w=craft?craft.w*r*.83:0,z=craft?craft.h*r*.83:0;
    for(let i=3;i>0;i--){const d=r*i*(moving?.20+.05*sin(t*2.2)+.42*flash:.25),ox=hit?-cos(dir)*d:-d,oy=hit?-sin(dir)*d:0;
      c.save();c.globalAlpha*=(.42-i*.10)*(1+.6*flash);
      if(craft){c.drawImage(craft.hull,x+ox-w/2,y+oy-z/2,w,z);c.globalCompositeOperation='lighter';c.globalAlpha*=.9;c.drawImage(craft.lights,x+ox-w/2,y+oy-z/2,w,z);}
      else{c.fillStyle='#44c6fc54';c.strokeStyle='#95edff';c.lineWidth=r*.026;c.beginPath();c.ellipse(x+ox,y+oy,r*.72,r*.154,0,0,tau);c.fill();c.stroke();c.beginPath();c.ellipse(x+ox,y+oy-r*.05,r*.35,r*.26,0,Math.PI,tau);c.stroke();}
      c.globalCompositeOperation='lighter';c.beginPath();c.ellipse(x+ox,y+oy+r*.04,r*.84,r*.24,0,0,tau);c.strokeStyle='#5ff0ff';c.lineWidth=r*.024;c.stroke();c.restore();}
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

  // ----------------------------------------------------- light that travels
  // A tapered stroke along a curve: wide sleeve, colour, white heart.
  function ray(c,x0,y0,cx,cy,x1,y1,u0,u1,w,col,a,heart=1){
    if(u1<=u0||a<.01)return;const N=10,P=[];
    for(let i=0;i<=N;i++){const u=u0+(u1-u0)*i/N,v=1-u;P.push([v*v*x0+2*v*u*cx+u*u*x1,v*v*y0+2*v*u*cy+u*u*y1])}
    const L=[],R=[];for(let i=0;i<=N;i++){const p=P[Math.max(0,i-1)],q=P[Math.min(N,i+1)],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1,k=(.12+.88*(i/N)**1.3)*(i===N?.55:1);L.push([P[i][0]-dy/l*k,P[i][1]+dx/l*k,dy/l*k,-dx/l*k])}
    const band=(m,style)=>{c.beginPath();for(let i=0;i<=N;i++){const q=P[i],n=L[i];c[i?'lineTo':'moveTo'](q[0]+(n[0]-q[0])*m,q[1]+(n[1]-q[1])*m)}for(let i=N;i>=0;i--){const q=P[i],n=L[i];c.lineTo(q[0]-(n[0]-q[0])*m,q[1]-(n[1]-q[1])*m)}c.closePath();c.fillStyle=style;c.fill()};void R;
    c.globalAlpha=a*.22;band(w*2.6,col);c.globalAlpha=a*.75;band(w,col);if(heart){c.globalAlpha=a*heart;band(w*.36,'#ffffff')}c.globalAlpha=1;
  }
  // What the black crystal gives back: one ring in, six colours out. In a
  // fight they bow apart and meet again on the giant.
  function spectrum(c,x,y,r,t,moving,fans,colors,aim){
    c.save();c.globalCompositeOperation='lighter';
    for(const f of fans.slice(-3)){
      const age=t-f.t0,u=sat(age/.62);if(age<0||u>=1)continue;
      // the ring itself, gone to pieces on the glass
      const q=sat(age/.20);if(q<1&&moving)colors.forEach((col,i)=>{c.globalAlpha=(1-q)*.8;c.strokeStyle=col;c.lineWidth=r*.045;c.beginPath();c.ellipse(x+(i-2.5)*r*.05*(1-q),y,r*(1.10-.95*q*(1+i*.02)),r*(1.10-.80*q),0,0,tau);c.stroke()});
      const dx=cos(f.dir),dy=sin(f.dir),x0=x+dx*r*.85,y0=y+dy*r*1.15,head=moving?sat(age/.10):1,tail=moving?sat((age-.13)/.34)**1.6:0,fade=(1-u)**1.2;
      const X=aim?aim[0]:x+dx*r*9,Y=aim?aim[1]:y+dy*r*9,ex=X-x0,ey=Y-y0,d=Math.hypot(ex,ey)||1,nx=-ey/d,ny=ex/d;
      if(aim){ray(c,x0,y0,(x0+X)/2,(y0+Y)/2,X,Y,tail,head,r*.055,'#b9a0ff',fade*.8,.35)}
      colors.forEach((col,i)=>{const o=(i-2.5)/2.5,s=o*d*(aim?.31:.0),fan=aim?0:o*d*.30;
        ray(c,x0+nx*o*r*.16,y0+ny*o*r*.16,(x0+X)/2+nx*s,(y0+Y)/2+ny*s,X+nx*fan,Y+ny*fan,tail,head*(1-.05*Math.abs(o)),r*(aim?.092:.17),col,fade*.95,aim?.38:.65)});
      halo(c,x0,y0,r*(1.1-.5*u),'#e8d8ff');if(aim&&head>=1){c.globalAlpha=fade;halo(c,X,Y,r*(1.5+1.2*u),'#ffffff');colors.forEach((col,i)=>{const a=i*tau/6+f.t0*3;c.globalAlpha=fade*.8;facet(c,col,X+cos(a)*r*.2,Y+sin(a)*r*.2,X+cos(a+.05)*r*(1+2.2*u),Y+sin(a+.05)*r*(1+2.2*u),X+cos(a+.16)*r*.2,Y+sin(a+.16)*r*.2)})}
      c.globalAlpha=1;
    }
    c.restore();
  }
  // One of Cubex's blocks, seen from below and a little to one side.
  function cube(c,x,y,h,turn=0,lit=1){
    c.save();c.translate(x,y);c.rotate(turn);c.globalCompositeOperation='source-over';
    const d=h*.34,g=c.createLinearGradient(-h,-h,h,h);g.addColorStop(0,'#aab8c6');g.addColorStop(.45,'#5b6875');g.addColorStop(1,'#262e36');
    facet(c,'#1a2026',-h,h,h,h,h-d*.7,h+d,-h+d*.7,h+d);facet(c,'#0e1216',h,-h,h+d*.55,-h+d*.7,h+d*.55,h-d*.1,h,h);
    c.fillStyle=g;c.fillRect(-h,-h,2*h,2*h);
    c.strokeStyle='#e8f4ff';c.lineWidth=h*.05;c.beginPath();c.moveTo(-h,h);c.lineTo(-h,-h);c.lineTo(h,-h);c.stroke();
    c.fillStyle='#14191e';c.fillRect(-h*.66,-h*.66,h*1.32,h*1.32);
    for(const [a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){facet(c,'#73808d',a*h*.96,b*h*.96,a*h*.40,b*h*.96,a*h*.62,b*h*.62,a*h*.96,b*h*.40);dot(c,a*h*.80,b*h*.80,h*.06,'#141a20')}
    c.globalCompositeOperation='lighter';c.strokeStyle='#b4ff2a';c.lineWidth=h*.10;c.globalAlpha*=lit;c.strokeRect(-h*.42,-h*.42,h*.84,h*.84);c.fillStyle='#ffc83c';c.fillRect(-h*.20,-h*.20,h*.40,h*.40);halo(c,0,0,h*1.5,'#b4ff2a');
    c.strokeStyle='#c8ff5a';c.lineWidth=h*.035;c.strokeRect(-h,-h,2*h,2*h);c.restore();
  }
  // A block let go over its head: it hangs for an instant on its guide lines,
  // then it is simply down. `p` is the flight, `age` the time since it landed.
  function block(c,x,y,R,p,age,seed){
    const h=R*.30,top=y-R*2.3,turn=((seed*37)%7/7-.5)*.30;
    if(p<1){
      const fall=p<.45?0:((p-.45)/.55)**2.2,yy=top+(y-top)*fall,k=Math.min(1,p/.28);c.save();c.globalCompositeOperation='lighter';
      for(const s of[-1,-.5,.5,1])line(c,x+s*h,top-R*.6,x+s*h,yy,'#b4ff2a'+(Math.abs(s)>.9?'90':'38'),h*.05);
      if(fall>0){const g=c.createLinearGradient(0,top,0,yy);g.addColorStop(0,'#b4ff2a00');g.addColorStop(1,'#d8ff8a66');c.fillStyle=g;c.fillRect(x-h,top,2*h,yy-top)}
      c.restore();c.globalAlpha=k;cube(c,x,yy,h*(1.5-.5*k),turn*(1-fall),k);c.globalAlpha=1;return;
    }
    const u=sat(age/.42);if(u>=1)return;
    c.save();c.globalAlpha=1-u;c.globalCompositeOperation='lighter';c.strokeStyle='#dcff96';c.lineWidth=h*.28*(1-u)+1;const q=h*(1+3.4*(1-(1-u)**3));c.strokeRect(x-q,y-q,2*q,2*q);halo(c,x,y,h*3.2*(1-u*.6),'#b4ff2a');
    for(let i=0;i<12;i++){const a=i*2.399+seed,v=h*(1.2+(i*7%5)*.55)*(1-(1-u)**2)*2.2,e=h*.20*(1-u)*(1+(i%3)*.4),px=x+cos(a)*v,py=y+sin(a)*v+h*3*u*u;c.fillStyle=i%3?'#b4ff2a':'#f4ffd8';c.fillRect(px-e/2,py-e/2,e,e)}
    c.restore();if(u<.45){c.globalAlpha=1-u/.45;cube(c,x,y+h*.10,h,0,1);c.globalAlpha=1}
  }
  // A cut: there for three frames, longer than it is wide by a hundred to one.
  function slash(c,x,y,a,L,w,u,col='#46f0ff',other='#ff4fd0'){
    if(u<0||u>=1)return;const grow=sat(u/.22),fade=(1-u)**1.4,dx=cos(a),dy=sin(a),l=L*(.55+.45*grow),W=w*(1-u*.8);
    const blade=(ox,oy,k,style,al)=>{c.globalAlpha=al;c.beginPath();c.moveTo(x-dx*l+ox,y-dy*l+oy);c.quadraticCurveTo(x-dy*W*k+ox,y+dx*W*k+oy,x+dx*l+ox,y+dy*l+oy);c.quadraticCurveTo(x+dy*W*k*.35+ox,y-dx*W*k*.35+oy,x-dx*l+ox,y-dy*l+oy);c.fillStyle=style;c.fill()};
    c.save();c.globalCompositeOperation='lighter';blade(-dy*w*.30,dx*w*.30,2.1,col,fade*.6);blade(dy*w*.30,-dx*w*.30,2.1,other,fade*.55);blade(0,0,1.25,'#ffffff',Math.min(1,fade*1.5));c.restore();
  }
  // The craft's own shot: a bead of plasma with the air still ringing behind it.
  function bolt(c,x0,y0,cx,cy,x1,y1,p,r,col){
    const tail=Math.max(0,p-.42);c.save();c.globalCompositeOperation='lighter';ray(c,x0,y0,cx,cy,x1,y1,tail,p,r*.13,col,1,.95);
    const v=1-p,px=v*v*x0+2*v*p*cx+p*p*x1,py=v*v*y0+2*v*p*cy+p*p*y1;halo(c,px,py,r*.62,col);dot(c,px,py,r*.10,'#ffffff');
    if(p<.5){c.globalAlpha=1-p*2;c.strokeStyle=col;c.lineWidth=r*.05*(1-p*1.6)+.5;c.beginPath();c.ellipse(x0,y0,r*(.25+p*1.5),r*(.10+p*.55),0,0,tau);c.stroke()}c.restore();
  }
  // ---------------------------------------------------------- PHANTOM STEP
  // A dodge is drawn like a page of manga: on held frames, twenty-four a
  // second and most of them the same. The ring shuts on where you were and is
  // cut in two there. The big ones stop the page: ink, then a panel across it.
  const hs=n=>{const q=sin(n*91.7+17.3)*43758.5453;return q-Math.floor(q)};
  function focus(c,cx,cy,r0,r1,n,seed,col,a,w){
    c.fillStyle=col;
    for(let i=0;i<n;i++){
      const u=hs(i*7.1+seed*13.7),v=hs(i*3.3+seed*5.9+1);if(u<.16)continue;
      const g=(i+v*.8)/n*tau,k=w*(.45+u),q=r0*(1+v*.55);c.globalAlpha=a*(.55+.45*u);
      facet(c,col,cx+cos(g)*q,cy+sin(g)*q,cx+cos(g-k)*r1,cy+sin(g-k)*r1,cx+cos(g+k)*r1,cy+sin(g+k)*r1);
    }
    c.globalAlpha=1;
  }
  // Lettering that was struck, not set: ink round it, two colours out of register.
  function word(c,W,txt,x,y,size,rot,col,f){
    const k=[1.55,1.14,1.02,1][Math.min(3,f)];c.save();c.font='italic 900 '+size+'px Inter, system-ui, sans-serif';const half=(c.measureText(txt).width/2+size*.3)*k;
    x=Math.max(half+4,Math.min(W-half-4,x));c.globalAlpha=1;c.globalCompositeOperation='source-over';c.translate(x,y);c.rotate(rot);c.transform(1,0,-.20,1,0,0);c.scale(k,k*1.06);c.textAlign='center';c.textBaseline='middle';c.lineJoin='miter';c.miterLimit=3;
    c.lineWidth=size*.34;c.strokeStyle='#05050c';c.strokeText(txt,0,0);c.fillStyle='#ff3fc6';c.fillText(txt,-size*.055,size*.045);c.fillStyle='#35e6ff';c.fillText(txt,size*.055,-size*.035);
    c.lineWidth=size*.05;c.strokeStyle=col;c.strokeText(txt,0,0);c.fillStyle='#ffffff';c.fillText(txt,0,0);c.restore();
  }
  // The panel. A slanted strip clear of the rings, on for a third of a second:
  // speed, the ship close to, and the sound it made. Below the craft on a
  // phone held upright, down one side on a wide screen.
  const OPEN=[.12,.74,1,1,1,1,1,1,1,.84,.28];
  function panel(c,W,H,d,f,r,art){
    if(f<0||f>=OPEN.length)return;
    const side=d.dx<0?-1:1,wide=W>H*1.12,dark=d.counter||d.intro,go=1-.72**(f+1);
    const X=wide?(d.intro?W*.5:W*(.5+side*.415)):W/2,Y=wide?(d.intro?H*.80:H*.56):Math.min(H-Math.max(64,H*.10),d.y+r*3.6);
    const flat=!wide||d.intro,h=(flat?Math.max(80,Math.min(156,H*.175)):Math.min(W*.205,270))*OPEN[f],L=(flat?W*.62:H*.70)+80,tilt=flat?-.075*side:Math.PI/2-.16*side;
    c.save();c.translate(X,Y);c.rotate(tilt);c.globalCompositeOperation='source-over';
    const strip=k=>{c.beginPath();c.moveTo(-L,-h*k/2);c.lineTo(L,-h*k/2*.86);c.lineTo(L,h*k/2);c.lineTo(-L,h*k/2*.86);c.closePath()};
    c.globalAlpha=.96;strip(1.12);c.fillStyle='#06060f';c.fill();strip(1.055);c.fillStyle=d.col;c.fill();strip(1.014);c.fillStyle='#ffffff';c.fill();
    c.save();strip(1);c.clip();c.globalAlpha=1;c.fillStyle=dark?'#0a0a16':'#ece6d9';c.fillRect(-L,-h,2*L,2*h);
    const ink=dark?'#f6f3ff':'#0b0b16',ox=-side*L*.96;
    for(let i=0;i<40;i++){const u=hs(i*5.3+d.n*3.1+(f>>1)*17),v=hs(i*2.9+d.n),yy=(v-.5)*h*1.3,w=h*(.005+.042*u*u),q=side*L*(.35+1.5*hs(i*8.1+f));c.globalAlpha=.25+.6*u;facet(c,i%7===0?d.col:ink,ox,yy*.30,ox+q,yy-w,ox+q+side*h*.5,yy,ox+q,yy+w)}
    c.globalAlpha=1;const g=c.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,dark?'#00000000':'#ffffff00');g.addColorStop(1,dark?'#3a1470a0':'#c9bfe0a0');c.fillStyle=g;c.fillRect(-L,-h,2*L,2*h);c.restore();
    c.restore();
    // the ship breaks the frame it is in
    const p=art?.length?art[(d.counter?2:d.intro?0:1+d.n)%art.length]:null;
    if(p&&f>0&&f<10){const w=flat?Math.min(W*.74,h*2.9):h*1.62,k=w*p.height/p.width,in_=(1-go)*side;c.save();c.translate(X+(flat?in_*W*.30+(d.intro?0:side*W*.17):0),Y+(flat?-h*(wide?.52:d.intro?.16:.10):-h*.34+in_*H*.18));c.rotate(flat?tilt*.8:-.10*side);if(side<0)c.scale(-1,1);c.globalAlpha=f>8?.6:1;c.drawImage(p,-w/2,-k/2,w,k);c.restore()}
    if(f>0&&f<10){const size=flat?Math.max(24,Math.min(W*(d.intro?.098:.112),h*.56)):h*.27,x=flat?(d.intro?X:X-side*W*.24):X,y=flat?Y+h*(d.intro?.26:.10):Y+h*.62;word(c,W,d.word,x,y,size,flat?tilt:-.12*side,d.col,f-1)}
  }
  // d: {t0,x,y,dx,dy,col,counter,big,cut,intro,word,n}; art: the ship as a comic would draw it
  function manga(c,W,H,d,t,r,{art=null,still=false,inked=false}={}){
    const f=Math.floor((t-d.t0)*24);if(f<0)return;const hx=d.x,hy=d.y,D=r*(d.counter?.95:1.36),ang=Math.atan2(d.dy,d.dx),px=-d.dy,py=d.dx,far=Math.hypot(W,H)*.62;
    c.save();c.lineCap='round';
    if(d.cut&&!still&&f<=2){
      // the page stops: lines from every edge drive in on you
      c.globalCompositeOperation='source-over';
      if(!inked){c.globalAlpha=[.62,.42,.20][f];c.fillStyle=f?'#efe9dc':'#07070f';c.fillRect(-20,-20,W+40,H+40);c.globalAlpha=1}
      focus(c,hx+d.dx*D*.5,hy+d.dy*D*.5,r*(3.0+f*.5),far*1.7,64,d.n*7+f,f?'#07070f':'#f6f3ff',[.92,.86,.5][f],.022);
    }
    if(!d.intro){
      c.globalCompositeOperation='lighter';
      // smear: from the ghost to where you went
      if(f<=2)for(let k=-4;k<=4;k++){const o=k*r*.13,len=.45+.55*hs(k+d.n*3+f);c.globalAlpha=[.85,.5,.22][f]*(1-Math.abs(k)/5);line(c,hx+px*o,hy+py*o,hx+px*o+d.dx*D*len,hy+py*o+d.dy*D*len,k%2?'#ffffff':'#7ff0ff',r*.030)}
      // the ring: shut on the ghost, then two halves that never touched you
      const col=d.col;
      if(f<=1){c.globalAlpha=1;for(const [w,q]of[[r*.20,col+'44'],[r*.075,col],[r*.028,'#ffffff']]){c.strokeStyle=q;c.lineWidth=w;c.beginPath();c.arc(hx,hy,r*(1.02-f*.10),0,tau);c.stroke()}}
      else if(f<13){const g=f-1,sep=r*.20*g*(1-.02*g),al=Math.max(0,1-g/12)**1.3;for(const s of[-1,1]){c.save();c.translate(hx+px*sep*s,hy+py*sep*s+r*.012*g*g);c.rotate(ang+.085*g*s);c.globalAlpha=al;for(const [w,q]of[[r*.20,col+'44'],[r*.080,col],[r*.030,'#ffffff']]){c.strokeStyle=q;c.lineWidth=w;c.beginPath();c.arc(0,0,r*.90,s<0?Math.PI:0,s<0?tau:Math.PI);c.stroke()}
          for(const e of[-1,1]){halo(c,e*r*.90,0,r*.34*al,col);for(let k=0;k<4;k++){const q=hs(k+d.n*5+e*9+s*3)*.9-.45,v=g*r*(.05+.05*hs(k*3+d.n));line(c,e*r*.90+cos(q)*v*e,sin(q)*v,e*r*.90+cos(q)*(v+r*.16)*e,sin(q)*(v+r*.16),k%2?'#ffffff':col,r*.022)}}c.restore()}}
      // the cut itself
      if(f<=5){const u=f/6,a=ang+Math.PI/2+.35;slash(c,hx,hy,a,r*(d.big?3.3:2.2),r*(d.big?.26:.17),u);if(d.counter)slash(c,hx,hy,a-1.15,r*3.3,r*.26,u)}
      if(!d.cut&&f<=2&&!still)focus(c,hx,hy,r*1.9,r*(d.big?5.2:3.7),d.big?40:24,d.n*7+f,'#ffffff',d.big?.42:.26,.016);
      if(!d.cut&&f<9){const s=d.dx<0?1:-1;word(c,W,d.word,hx+s*r*1.5,hy-r*1.75,Math.max(18,r*(d.big?.52:.40)),s*-.16,d.col,f)}
    }
    c.restore();
  }
  window.RVDrive={steam,panel,manga,focus,word,reach:thrown,ray,spectrum,cube,block,slash,bolt,cage,loose,disc,lamps,wedge,split,pieces,basalt,saw,grid,prism,phantom,escort,tide,arch,clear(){cuts.length=0}};
})();

/* Rhythm Void | Two powers that end in the dark.
   Classic-script game bindings are read only after the main game initialises.

   TOTALITY (the Sovereign's core, id eventHorizon). The sun goes out for 16 seconds. A miss costs nothing
     and nothing drains; what you hit scores double and feeds the corona. When the sun comes back, all of
     it goes at once.
   DEVOUR (Nullstar's core, id bigBang). A black hole opens under the ship: every ring falls in on its beat,
     and so does anything a boss throws. Then it lets go. While it is charged it will not let you die. */
function createDark(){
  'use strict';
  const GOLD='#ffd76b',PALE='#fff3d0',VIOLET='#a46bff';
  let E=null,ate=0,burst=null,saved=null;
  const clamp=x=>x<0?0:x>1?1:x,ease=x=>(x=clamp(x),x*x*(3-2*x)),now=()=>clockNow()-startTime,sfx=()=>save.settings.sfx,moving=()=>BossArrival.motion();
  const falling=()=>abActive&&abilityId==='eventHorizon',open=()=>abActive&&abilityId==='bigBang';
  const worn=id=>{const g=window.RVCubex?.gear;return !!(g&&g.shown===id);};

  // --------------------------------------------------------------- totality
  function fall(t){E={t0:t,stored:0,light:0,seen:0,fed:-9};burst=null;}
  const FULL=54;                                                 // PERFECTs times three: a corona that cannot take any more
  function fed(note,text){
    if(!falling()||!E)return;const v=text==='GOOD'?2:text==='OK'?1:3;E.stored+=v;E.light=clamp(E.stored/FULL);E.fed=now();
    if(sfx()&&v===3)tone(523*Math.pow(2,Math.floor(E.light*12)/12),.10,'sine',.018,.03);
  }
  function forgive(){if(!falling())return false;showToast('IN THE DARK',GOLD,'IT COSTS YOU NOTHING');if(sfx())tone(180,.1,'sine',.03);return true;}
  function lift(t,reason){
    const q=E;E=null;if(!q||reason==='travel'||state==='gameover')return;
    let swept=0;for(const n of notes)if(!n.hit&&!n.missed&&!n.death&&!n.clash){n.hit=true;swept++;awardAbilityPerfect(n.tx,n.ty,GOLD,'TOTALITY',true,true);}
    energy=Math.min(100,energy+20+Math.min(40,q.stored));energyBar.style.width=energy+'%';
    burst={t0:t,x:tgt.x,y:tgt.y,k:.45+.55*q.light};shake=Math.max(shake,8+8*q.light);bgPulse=1;buzz([40,30,60+Math.round(100*q.light)]);
    for(const c of['#ffffff',GOLD,'#ff8a3a'])createBurst(tgt.x,tgt.y,c,Math.round(24+30*q.light),1.9);
    shockwaves.push({x:tgt.x,y:tgt.y,r:targetR,alpha:1,speed:1300,width:12,color:GOLD});
    showToast('THE SUN COMES BACK',GOLD,q.light>=1?'FULL CORONA':Math.round(q.light*100)+'% CORONA');
    if(bossActive&&state==='bossBattle')fireBossShot('bang',Math.round((14+Math.min(FULL,q.stored)*1.75+bossMaxHealth*.05*q.light)*(save.overclock?1.5:1)),true,true,PALE);
    if(sfx()){tone(41,1.3,'sine',.13);[262,330,392,523,659,784].forEach((f,i)=>tone(f,.9-.08*i,'triangle',.028,i*.03));}
    // something slipped across the sun while it was out
    if(state==='playing'&&!doomMode){riftWakeUntil=t+30;}
    trackEvent('totality',{stored:q.stored,swept});
  }

  // ----------------------------------------------------------------- devour
  // A boss's strike goes in, and comes back out at it.
  function swallow(a,s,t){
    if(!open())return false;ate++;gearStruck(t,1);bangPulse=1;
    fireBossShot('star',Math.min(26,10+4*ate),true,true,VIOLET);showToast('DEVOURED',VIOLET,'BACK TO SENDER');
    createBurst(tgt.x,tgt.y,VIOLET,30,1.4);shockwaves.push({x:tgt.x,y:tgt.y,r:targetR*2.4,alpha:.9,speed:-620,width:7,color:VIOLET});
    if(sfx()){sfxGlide(320,40,.5,'sine',.12);sfxSwish(.22,.06,5200,500);}buzz([20,20,50]);return true;
  }
  // Charged, it opens by itself when there is nothing left of you.
  function spare(){
    if(abilityId!=='bigBang'||!abReady||abActive||state==='gameover'||!(state==='playing'||state==='bossBattle')||!canActivateAbility())return false;
    energy=100;energyBar.style.width='100%';ate=0;activateAbility();saved={t:now()};
    showToast('NOT YET','#ffffff','DEVOUR OPENED BY ITSELF · FULL ENERGY');shake=Math.max(shake,16);buzz([120,40,120,40,200]);
    if(sfx()){tone(30,2,'sine',.15);[1568,1175,784,523,262].forEach((f,i)=>tone(f,.3,'sine',.035,i*.07));}
    trackEvent('devour_saved',{stage});return true;
  }

  // ---------------------------------------------------------------- pictures
  const HAZE=new Map();
  function haze(rgb){let c=HAZE.get(rgb);if(!c){c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),q=g.createRadialGradient(128,128,0,128,128,128);q.addColorStop(0,`rgba(${rgb},1)`);q.addColorStop(.3,`rgba(${rgb},.42)`);q.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=q;g.fillRect(0,0,256,256);HAZE.set(rgb,c);}return c;}
  const spot=(rgb,x,y,r,a)=>{if(a<.004)return;ctx.globalAlpha=Math.min(1,a);ctx.drawImage(haze(rgb),x-r,y-r,2*r,2*r);};
  const noise=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x);};
  // The whole stage goes dark round the ship. Drawn under the rings.
  function shade(t){
    if(falling()&&E){const k=ease((t-E.t0)/.5)*(1-ease((t-abUntil+.35)/.35));ctx.save();const g=ctx.createRadialGradient(tgt.x,tgt.y,targetR*1.5,tgt.x,tgt.y,Math.max(W,H)*.8);g.addColorStop(0,'rgba(6,3,10,'+.10*k+')');g.addColorStop(.35,'rgba(6,3,10,'+.52*k+')');g.addColorStop(1,'rgba(2,1,5,'+.74*k+')');ctx.fillStyle=g;ctx.fillRect(-40,-40,W+80,H+80);ctx.restore();}
    else if(open()){const k=ease(powerAge(t)/.4)*.5*(1-ease((t-abUntil+.4)/.4));ctx.save();const g=ctx.createRadialGradient(tgt.x,tgt.y,targetR*2,tgt.x,tgt.y,Math.max(W,H)*.75);g.addColorStop(0,'rgba(4,2,12,0)');g.addColorStop(1,'rgba(2,1,8,'+k+')');ctx.fillStyle=g;ctx.fillRect(-40,-40,W+80,H+80);ctx.restore();}
    behind(t);
  }
  // Without a rig: the black sun and the pit, drawn before the craft so that it stands in front of them.
  function behind(t){
    const x=tgt.x,y=tgt.y;
    if(falling()&&E){
      const age=t-E.t0,end=ease((t-abUntil+.35)/.35),k=ease(age/.5)*(1-end),m=moving(),r=targetR,beat=Math.pow(1-musicBeatPhase(),2),kick=Math.max(0,1-(t-E.fed)*3.2),L=E.seen;ctx.save();
      if(!worn('eventHorizon')){
      ctx.globalAlpha=k;ctx.fillStyle='#030106';ctx.beginPath();ctx.arc(x,y,r*1.28*(1+.6*(1-ease(age/.6))),0,7);ctx.fill();ctx.globalCompositeOperation='lighter';
      spot('255,190,90',x,y,r*(2.5+1.6*L+.2*beat),.55*k);
      const n=44;for(let i=0;i<n;i++){const a=i/n*Math.PI*2+(m?t*.05:0),v=noise(i,1),w=.5+.5*Math.sin((m?t:0)*(1.1+v)+i*2.4),len=r*(.22+.55*v*w+(.5+1.5*v)*L+.35*kick*v),wd=.030+.030*v;ctx.globalAlpha=k*(.35+.5*w);ctx.fillStyle=i%5?'#ffcf6a':'#ffffff';ctx.beginPath();ctx.moveTo(x+Math.cos(a-wd)*r*1.27,y+Math.sin(a-wd)*r*1.27);ctx.lineTo(x+Math.cos(a)*(r*1.27+len),y+Math.sin(a)*(r*1.27+len));ctx.lineTo(x+Math.cos(a+wd)*r*1.27,y+Math.sin(a+wd)*r*1.27);ctx.fill();}
      ctx.globalAlpha=k;ctx.strokeStyle='#fff0c4';ctx.lineWidth=2.4+1.4*beat;ctx.beginPath();ctx.arc(x,y,r*1.28,0,7);ctx.stroke();
      for(let i=0;i<3;i++){const a=(m?t*(i%2?-.32:.26):0)+i*2.1;ctx.globalAlpha=k*.9;ctx.strokeStyle='#c8923c';ctx.lineWidth=r*.09;ctx.beginPath();ctx.arc(x,y,r*(1.52+.12*i),a,a+1.15);ctx.stroke();}
    }
      ctx.restore();
    }else if(open()){
      const age=powerAge(t),left=abUntil-t,k=ease(age/.45)*(1-ease(1-left/.5)),m=moving(),r=targetR,b=bangPulse;ctx.save();ctx.translate(x,y);
      if(!worn('bigBang')){
      ctx.globalCompositeOperation='lighter';ctx.save();ctx.scale(1,.42);const R=r*2.5*k;for(let i=0;i<34;i++){const v=noise(i,3),q=.42+.58*v,sp=(m?t:0)*(1.9/Math.pow(q,1.5))+i*2.4,l=.35+.6*noise(i,5);ctx.globalAlpha=k*(.22+.5*noise(i,7))*(1+.4*b);ctx.strokeStyle=v<.35?'#ffffff':v<.65?'#ffc98a':'#a06bff';ctx.lineWidth=r*(.03+.05*noise(i,9));ctx.beginPath();ctx.arc(0,0,R*q,sp,sp+l);ctx.stroke();}ctx.restore();
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=k;ctx.fillStyle='#010003';ctx.beginPath();ctx.arc(0,0,r*.98*k,0,7);ctx.fill();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='#ffe8c8';ctx.lineWidth=2.6+2*b;ctx.beginPath();ctx.arc(0,0,r*1.02*k,0,7);ctx.stroke();
      ctx.fillStyle='#3a4468';ctx.globalCompositeOperation='source-over';for(let i=0;i<8;i++){const a=i*Math.PI/4+(m?t*.25:0);ctx.save();ctx.rotate(a);ctx.beginPath();ctx.moveTo(-r*.09,-r*1.5*k);ctx.lineTo(0,-r*2.05*k);ctx.lineTo(r*.09,-r*1.5*k);ctx.lineTo(0,-r*1.36*k);ctx.fill();ctx.restore();}
    }
      ctx.restore();
    }
  }
  function corona(t,x,y){
    if(!E)return;const age=t-E.t0,end=ease((t-abUntil+.35)/.35),k=ease(age/.5)*(1-end),m=moving(),r=targetR,beat=Math.pow(1-musicBeatPhase(),2),kick=Math.max(0,1-(t-E.fed)*3.2),L=E.seen+=((E.light-E.seen)*.08);ctx.save();
    // how full it is: a bright arc round the edge of the sun
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=k*(.8+.2*kick);ctx.lineCap='round';ctx.strokeStyle=L>=.99?'#ffffff':GOLD;ctx.lineWidth=3.2;ctx.shadowColor=GOLD;ctx.shadowBlur=8;ctx.beginPath();ctx.arc(x,y,r*1.40,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(.004,L));ctx.stroke();ctx.restore();
  }
  function hole(t,x,y){
    const age=powerAge(t),left=abUntil-t,k=ease(age/.45)*(1-ease(1-left/.5)),m=moving(),r=targetR,b=bangPulse;ctx.save();ctx.translate(x,y);
    // what is on its way in: short falling arcs, faster the closer they get
    ctx.globalCompositeOperation='lighter';ctx.lineCap='round';const n=SpaceFX.low?7:13;for(let i=0;i<n;i++){const u=((m?t*.75:.4)+i/n)%1,q=u*u,rr=r*(3.6-2.5*q),a=i*2.39+q*3.4;ctx.globalAlpha=.55*Math.sin(Math.PI*u)*k;ctx.strokeStyle=i%3?'#a98bff':'#ffd9a0';ctx.lineWidth=1.2+2.2*q;ctx.beginPath();ctx.ellipse(0,0,rr,rr*(.80-.25*q),0,a,a+.55+.4*q);ctx.stroke();}
    ctx.globalAlpha=k*.95;ctx.strokeStyle='#d9c8ff';ctx.lineWidth=2.4;const f=clamp(left/Math.max(.1,abTuning()?.dur||16));ctx.beginPath();ctx.arc(0,0,r*1.24,-Math.PI/2,-Math.PI/2+Math.PI*2*f);ctx.stroke();
    ctx.restore();
  }
  // The light that comes back: one ring of fire, and long rays that thin out.
  function drawBurst(t){
    if(!burst)return;const a=t-burst.t0,k=a/1.0;if(k>=1){burst=null;return;}if(k<0)return;const {x,y}=burst,s=burst.k,R=Math.max(W,H)*(.04+1.05*(1-Math.pow(1-k,2.2))),f=Math.pow(1-k,1.6);ctx.save();ctx.globalCompositeOperation='lighter';
    spot('255,214,130',x,y,targetR*(3+9*s*k),.8*f*s);const g=ctx.createRadialGradient(x,y,R*.72,x,y,R);g.addColorStop(0,'rgba(255,150,40,0)');g.addColorStop(.7,'rgba(255,190,80,'+.42*f*s+')');g.addColorStop(.94,'rgba(255,246,214,'+.72*f*s+')');g.addColorStop(1,'rgba(255,220,150,0)');ctx.globalAlpha=1;ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,R,0,7);ctx.fill();
    if(moving())for(let i=0;i<26;i++){const an=i/26*Math.PI*2+.2*noise(i,2),r0=targetR*1.3+R*.25*noise(i,4)*k,r1=r0+R*(.35+.6*noise(i,6))*s,w=.012+.012*noise(i,8);ctx.globalAlpha=.55*f*s;ctx.fillStyle=i%3?'#ffcf70':'#ffffff';ctx.beginPath();ctx.moveTo(x+Math.cos(an-w)*r0,y+Math.sin(an-w)*r0);ctx.lineTo(x+Math.cos(an)*r1,y+Math.sin(an)*r1);ctx.lineTo(x+Math.cos(an+w)*r0,y+Math.sin(an+w)*r0);ctx.fill();}
    ctx.restore();
  }
  // Kept charged, it breathes under the ship: this is what stands between you and the end.
  function waiting(t){
    if(abilityId!=='bigBang'||!abReady||abActive||!(state==='playing'||state==='bossBattle')||Hyper.active||Flight.arena)return;const r=targetR,b=.5+.5*Math.sin(t*2.1);ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='#b79bff';ctx.globalAlpha=.20+.16*b;ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(tgt.x,tgt.y+r*.34,r*(1.02+.05*b),r*.26,0,0,7);ctx.stroke();ctx.restore();
  }
  return {fall,lift,falling,fed,forgive,swallow,spare,shade,corona,hole,drawBurst,waiting,clear(){E=burst=saved=null;ate=0;},began(){ate=0;},get light(){return E?E.light:0;},get kick(){return E?Math.max(0,1-(now()-E.fed)*3.2):0;}};
}

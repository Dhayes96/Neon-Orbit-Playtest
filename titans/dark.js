/* Rhythm Void | Two powers taken from the end of the campaign.
   Classic-script game bindings are read only after the main game initialises.

   ALIGNMENT (the Sovereign's core, id eventHorizon). Three gold rings hang between the ship and what it is
     facing. Every hit pulls the next one into line; when all three stand in line, a beam of black sunlight
     goes through them. Then they come apart, and you line them up again. For its 16 seconds a miss costs
     nothing and nothing drains.
   THE FOLD (Nullstar's core, id bigBang). Two doors in space: one at the ship, one behind whatever you
     fight. Every ring falls in on its beat, and so does anything a boss throws, and it leaves by the other
     door, at the boss's back. While it is charged it will not let you die. */
function createDark(){
  'use strict';
  const GOLD='#ffd76b',PALE='#fff3d0',BLUE='#8fc4ff',SET=3,FULL=9;
  let E=null,ate=0,saved=null,out=null,beam=null;
  const clamp=x=>x<0?0:x>1?1:x,ease=x=>(x=clamp(x),x*x*(3-2*x)),now=()=>clockNow()-startTime,sfx=()=>save.settings.sfx,moving=()=>BossArrival.motion();
  const lining=()=>abActive&&abilityId==='eventHorizon',open=()=>abActive&&abilityId==='bigBang';
  const worn=id=>{const g=window.RVCubex?.gear;return !!(g&&g.shown===id);};
  const fighting=()=>bossActive&&state==='bossBattle';

  // -------------------------------------------------------------- alignment
  // Where the rings point: the boss, or the far end of the road.
  function mark(){return fighting()?[bossX(),bossY()+bossR()*.06]:[W*.5+(tgt.x-W*.5)*.25,Math.max(H*.10,tgt.y-Math.min(H*.52,targetR*8.2))];}
  function fall(t){E={t0:t,charge:0,shots:0,fed:-9,set:[-9,-9,-9]};beam=null;}
  function fed(note,text){
    if(!lining()||!E)return;const v=text==='GOOD'?.75:text==='OK'?.4:1,was=Math.floor(E.charge/SET+1e-6),t=now();
    E.charge=Math.min(FULL,E.charge+v);E.fed=t;const is=Math.floor(E.charge/SET+1e-6);
    if(is>was){for(let i=was;i<is&&i<3;i++)E.set[i]=t;shake=Math.max(shake,3+is);buzz(12+8*is);if(sfx()){tone([392,523,784][is-1]||784,.5,'triangle',.05);tone([98,131,196][is-1]||196,.35,'sine',.08);sfxSwish(.10,.03,5200,2400);}}
    else if(sfx())tone(262*Math.pow(2,E.charge/FULL*1.5),.09,'sine',.016,.03);
    if(E.charge>=FULL)fire(t,1);
  }
  // A beam of black sunlight. k: how many of the rings it had to go through.
  function fire(t,k,last){
    const [mx,my]=mark();beam={t0:t,k,x:mx,y:my,last:!!last};E&&(E.charge=0,E.shots++);
    let swept=0;for(const n of notes)if(!n.hit&&!n.missed&&!n.death&&!n.clash&&n.hitTime-t<leadTime*(.35+.65*k)){n.hit=true;swept++;awardAbilityPerfect(n.tx,n.ty,GOLD,'IN LINE',true,true);}
    energy=Math.min(100,energy+Math.round(20*k));energyBar.style.width=energy+'%';
    shake=Math.max(shake,6+9*k);bgPulse=1;buzz([30,20,60+Math.round(90*k)]);gearStruck(t,1);
    if(fighting()){fireBossShot('beam',Math.round((40+bossMaxHealth*.022)*k*(save.overclock?1.5:1)),true,true,GOLD,tgt.x,tgt.y);}
    for(const c of['#ffffff',GOLD,'#ff8a3a'])createBurst(mx,my,c,Math.round(10+22*k),1.2+.7*k);
    if(k>=1)showToast('ALIGNMENT',GOLD,fighting()?'BLACK SUNLIGHT':'THE ROAD IS CLEAR');
    if(sfx()){tone(41,1.1,'sine',.14*k);tone(55,.8,'sawtooth',.05*k,.02);[523,784,1047].forEach((f,i)=>tone(f,.7-.1*i,'triangle',.026*k,i*.02));sfxSwish(.40,.08*k,900,9000);}
    return swept;
  }
  function forgive(){if(!lining())return false;showToast('NO HARM DONE',GOLD,'KEEP THEM TURNING');if(sfx())tone(180,.1,'sine',.03);return true;}
  function lift(t,reason){
    const q=E;if(!q){return;}if(reason==='travel'||state==='gameover'){E=null;return;}
    const k=q.charge/FULL,n=k>.12?fire(t,Math.max(.34,k),true):0;E=null;
    // something slipped across the sun while they were turning
    if(state==='playing'&&!doomMode){riftWakeUntil=t+30;}
    trackEvent('alignment',{beams:q.shots,swept:n});
  }

  // ---------------------------------------------------------------- the fold
  // The other door: at the boss's shoulder, or up the road.
  function door(){
    if(fighting()){const r=bossR(),s=bossX()>W*.5+4?-1:1;return [Math.max(r*.55,Math.min(W-r*.55,bossX()+s*r*1.02)),Math.max(r*.62,bossY()-r*.66),r*.47];}
    const s=tgt.x>W*.5+4?-1:1;return [W*.5+s*Math.min(W*.27,targetR*2.4),Math.max(H*.13,tgt.y-Math.min(H*.46,targetR*7)),targetR*.72];
  }
  // Something has come out of it.
  function leaves(t,k=1){const [x,y]=door();out={t,k};createBurst(x,y,'#ffffff',Math.round(6+10*k),1+.5*k);createBurst(x,y,k>1?'#ffb45a':BLUE,Math.round(8+12*k),1.1+.5*k);return [x,y];}
  function swallow(a,s,t){
    if(!open())return false;ate++;gearStruck(t,1);bangPulse=1;
    const [x,y]=leaves(t,1.6);fireBossShot('star',Math.min(26,10+4*ate),true,true,'#ffb45a',x,y);showToast('FOLDED',BLUE,'IN ONE DOOR, OUT THE OTHER');
    createBurst(tgt.x,tgt.y,BLUE,30,1.4);shockwaves.push({x:tgt.x,y:tgt.y,r:targetR*2.4,alpha:.9,speed:-620,width:7,color:BLUE});
    if(sfx()){sfxGlide(320,40,.5,'sine',.12);sfxSwish(.22,.06,5200,500);tone(1175,.3,'triangle',.03,.12);}buzz([20,20,50]);return true;
  }
  // Charged, it opens by itself when there is nothing left of you.
  function spare(){
    if(abilityId!=='bigBang'||!abReady||abActive||state==='gameover'||!(state==='playing'||state==='bossBattle')||!canActivateAbility())return false;
    energy=100;energyBar.style.width='100%';ate=0;activateAbility();saved={t:now()};
    showToast('NOT YET','#ffffff','THE FOLD OPENED BY ITSELF · FULL ENERGY');shake=Math.max(shake,16);buzz([120,40,120,40,200]);
    if(sfx()){tone(30,2,'sine',.15);[1568,1175,784,523,262].forEach((f,i)=>tone(f,.3,'sine',.035,i*.07));}
    trackEvent('fold_saved',{stage});return true;
  }

  // ---------------------------------------------------------------- pictures
  // The stage steps back while either of them is up. Drawn under the rings.
  function shade(t){
    const on=lining()&&E?.62:open()?.46:0;
    if(on){const k=on*ease(powerAge(t)/.5)*(1-ease((t-abUntil+.35)/.35)),warm=lining();ctx.save();const g=ctx.createRadialGradient(tgt.x,tgt.y,targetR*1.8,tgt.x,tgt.y,Math.max(W,H)*.8);g.addColorStop(0,'rgba(4,2,8,0)');g.addColorStop(.4,(warm?'rgba(10,5,2,':'rgba(3,4,12,')+.55*k+')');g.addColorStop(1,(warm?'rgba(6,2,1,':'rgba(1,2,8,')+k+')');ctx.fillStyle=g;ctx.fillRect(-40,-40,W+80,H+80);ctx.restore();}
    behind(t);
  }
  const ringAt=(i,k)=>{const [mx,my]=beam&&now()-beam.t0<.7?[beam.x,beam.y]:mark(),u=[.20,.50,.76][i],t=now(),off=1-ease(k),s=[1.25,.78,.48][i];return [tgt.x+(mx-tgt.x)*u+off*Math.sin(t*1.3+i*2.1)*targetR*1.1,tgt.y+(my-tgt.y)*u+off*Math.cos(t*1.1+i*1.7)*targetR*.5,targetR*s,off];};
  const held=i=>{const q=beam&&now()-beam.t0<.55;return q&&beam.k>=(i+1)/3-.01?1:E?clamp(E.charge/SET-i):0;};
  // Without a rig: the rings, the beam and the doors, drawn flat.
  function behind(t){
    if(lining()&&E&&!worn('eventHorizon')){
      const k=ease((t-E.t0)/.5)*(1-ease((t-abUntil+.35)/.35)),m=moving();ctx.save();
      for(const i of[2,1,0]){const h=held(i),[x,y,r,off]=ringAt(i,h),tilt=m?off*(t*1.4+i*2):off*.6;ctx.save();ctx.translate(x,y);ctx.rotate(tilt*.4);ctx.scale(1,.58+.34*off*Math.abs(Math.sin(tilt)));ctx.globalAlpha=k;ctx.lineWidth=r*.24;ctx.strokeStyle='#1a1008';ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.stroke();ctx.lineWidth=r*.045;ctx.strokeStyle=h>=1?'#fff0c4':'#c8923c';for(const q of[.86,1.13]){ctx.beginPath();ctx.arc(0,0,r*q,0,7);ctx.stroke();}ctx.restore();}
      ctx.restore();
    }
    if(beam&&!worn('eventHorizon')){const a=t-beam.t0,q=a/.55;if(q<1&&q>=0){const w=targetR*.30*beam.k*(1-ease((q-.5)/.5)),u=ease(a/.07),x=tgt.x+(beam.x-tgt.x)*u,y=tgt.y+(beam.y-tgt.y)*u,L=Math.hypot(x-tgt.x,y-tgt.y)||1,nx=-(y-tgt.y)/L,ny=(x-tgt.x)/L;ctx.save();ctx.lineCap='round';ctx.globalCompositeOperation='lighter';ctx.shadowColor='#ff9a30';ctx.shadowBlur=18;ctx.strokeStyle=GOLD;ctx.lineWidth=2.4*w;ctx.globalAlpha=.8;ctx.beginPath();ctx.moveTo(tgt.x,tgt.y);ctx.lineTo(x,y);ctx.stroke();ctx.globalCompositeOperation='source-over';ctx.shadowBlur=0;ctx.globalAlpha=1;ctx.fillStyle='#050208';ctx.beginPath();ctx.moveTo(tgt.x+nx*w,tgt.y+ny*w);ctx.lineTo(x+nx*w*.5,y+ny*w*.5);ctx.lineTo(x-nx*w*.5,y-ny*w*.5);ctx.lineTo(tgt.x-nx*w,tgt.y-ny*w);ctx.fill();ctx.restore();}}
    if(open()&&!worn('bigBang')){
      const age=powerAge(t),left=abUntil-t,k=ease(age/.45)*(1-ease(1-left/.5)),m=moving(),[dx,dy,dr]=door();
      for(const [x,y,r,s]of[[tgt.x,tgt.y,targetR*1.55,1],[dx,dy,dr,-1]]){ctx.save();ctx.translate(x,y);ctx.rotate(s*-.22);ctx.scale(.82*k,k);const g=ctx.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'#01020a');g.addColorStop(.62,'#0a1c3c');g.addColorStop(.92,'#5aa0f0');g.addColorStop(1,'#ffffff');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='#bfe0ff';ctx.lineWidth=2+2*bangPulse;for(let i=0;i<9;i++){const a=i*.7+(m?t*1.6*s:0),q=.25+.08*i;ctx.globalAlpha=.35;ctx.beginPath();ctx.arc(0,0,r*q,a,a+1.5);ctx.stroke();}ctx.restore();}
    }
  }
  // Round the ship: which of the three is in line.
  function corona(t,x,y){
    if(!E)return;const k=ease((t-E.t0)/.5)*(1-ease((t-abUntil+.35)/.35)),r=targetR;ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    for(let i=0;i<3;i++){const h=held(i),a0=-Math.PI/2+(i-1)*.74-.31,a1=a0+.62,hot=clamp(1-(t-E.set[i])/.5);ctx.globalAlpha=k*.28;ctx.strokeStyle='#c8923c';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,r*1.40,a0,a1);ctx.stroke();
      if(h>.02){ctx.globalAlpha=k*(.85+.15*hot);ctx.strokeStyle=h>=1?'#fff4d2':GOLD;ctx.lineWidth=3.4+3*hot;ctx.shadowColor=GOLD;ctx.shadowBlur=8;ctx.beginPath();ctx.arc(x,y,r*1.40,a0,a0+.62*h);ctx.stroke();ctx.shadowBlur=0;}}
    ctx.restore();
  }
  // Round the ship: how long the doors stay open.
  function hole(t,x,y){
    const age=powerAge(t),left=abUntil-t,k=ease(age/.45)*(1-ease(1-left/.5)),r=targetR,m=moving();ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    const n=SpaceFX.low?6:11;for(let i=0;i<n;i++){const u=((m?t*.8:.4)+i/n)%1,q=u*u,rr=r*(3.4-2.3*q),a=i*2.39+q*3.0;ctx.globalAlpha=.42*Math.sin(Math.PI*u)*k;ctx.strokeStyle=i%3?'#8fc4ff':'#ffffff';ctx.lineWidth=1.2+2*q;ctx.beginPath();ctx.ellipse(0,0,rr,rr*(.80-.25*q),0,a,a+.5+.4*q);ctx.stroke();}
    ctx.globalAlpha=k*.95;ctx.strokeStyle='#cfe6ff';ctx.lineWidth=2.4;const f=clamp(left/Math.max(.1,abTuning()?.dur||16));ctx.beginPath();ctx.arc(0,0,r*1.24,-Math.PI/2,-Math.PI/2+Math.PI*2*f);ctx.stroke();ctx.restore();
  }
  function drawBurst(t){
    if(!beam)return;const a=t-beam.t0,k=a/.8;if(k>=1){beam=null;return;}if(k<0)return;const f=Math.pow(1-k,1.8)*beam.k,R=targetR*(1.2+5*(1-Math.pow(1-k,2)));ctx.save();ctx.globalCompositeOperation='lighter';
    const g=ctx.createRadialGradient(beam.x,beam.y,0,beam.x,beam.y,R);g.addColorStop(0,'rgba(255,248,220,'+.85*f+')');g.addColorStop(.25,'rgba(255,190,80,'+.42*f+')');g.addColorStop(1,'rgba(255,120,20,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(beam.x,beam.y,R,0,7);ctx.fill();
    if(moving())for(let i=0;i<14;i++){const an=i*2.399,r0=R*.16,r1=R*(.5+.45*((i*37)%10)/10),w=.016;ctx.globalAlpha=.6*f;ctx.fillStyle=i%3?'#ffcf70':'#ffffff';ctx.beginPath();ctx.moveTo(beam.x+Math.cos(an-w*3)*r0,beam.y+Math.sin(an-w*3)*r0);ctx.lineTo(beam.x+Math.cos(an)*r1,beam.y+Math.sin(an)*r1);ctx.lineTo(beam.x+Math.cos(an+w*3)*r0,beam.y+Math.sin(an+w*3)*r0);ctx.fill();}
    ctx.restore();
  }
  // Kept charged, a door stands ajar under the ship: this is what is between you and the end.
  function waiting(t){
    if(abilityId!=='bigBang'||!abReady||abActive||!(state==='playing'||state==='bossBattle')||Hyper.active||Flight.arena)return;const r=targetR,b=.5+.5*Math.sin(t*2.1);ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='#8fc4ff';ctx.globalAlpha=.20+.16*b;ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(tgt.x,tgt.y+r*.34,r*(1.02+.05*b),r*.26,0,0,7);ctx.stroke();ctx.restore();
  }
  // What the 3D rigs are told (see powerState). Places are in ship widths from the ship, up is up.
  const rel=(x,y)=>[(x-tgt.x)/targetR,(tgt.y-y)/targetR];
  function rig(p,t){
    if(p.id==='eventHorizon'){p.held=[held(0),held(1),held(2)];p.set=E?E.set.map(q=>t-q):[9,9,9];p.beam=beam?{since:t-beam.t0,k:beam.k}:null;p.aim=rel(...(beam&&t-beam.t0<.7?[beam.x,beam.y]:mark()));p.boss=fighting();}
    else{const [x,y,r]=door();p.door=rel(x,y);p.wide=r/targetR;p.boss=fighting();p.out=out?t-out.t:9;p.gush=out?out.k:0;}
  }
  return {fall,lift,falling:lining,fed,forgive,swallow,spare,shade,corona,hole,drawBurst,waiting,rig,door,leaves,clear(){E=saved=out=beam=null;ate=0;},began(){ate=0;out=null;},get light(){return E?E.charge/FULL:0;},get kick(){return E?Math.max(0,1-(now()-E.fed)*3.2):0;}};
}

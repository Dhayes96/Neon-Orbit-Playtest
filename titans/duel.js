/* Rhythm Void | The duel. Kagero's rules (Stage 70), and the blade it leaves you.
   Classic-script game bindings are read only after the main game initialises.
   Every strike still lands on the song's own beat; the dodge engine keeps the time.

   KAGERO fights the way the ship does: a step or a tap, on the beat.
     iai         it sheathes, waits, there is a glint, and two lanes are cut.
     flurry      a cut on every beat, always where you were: step on every beat.
     mirage      three of it trade places. The one with a shadow is real. Step away from it.
     clash       steel on steel: the cut fills the row, so there is nowhere to step. TAP as it lands.
     twin        (two swords) the ends, the middle, the ends.
     lastBreath  (finale) draw, draw, draw, then three it means to land. Deflect them.
   POSTURE: a dodge on the beat and a clean deflection wear its guard down. When it breaks, one red
   ring falls: hit it for a DEATHBLOW.

   THE BLADE: once Kagero is beaten, its sword circles the ship in every boss fight that is fought with
   Phantom Step loaded. Hold your ground and tap as a strike lands, and it turns the strike back on the
   boss. Three times a fight. */
function createDuel(){
  'use strict';
  const BLADES=3,DEATH=.14,COUNTER=.05,EARLY=.15,LATE=.11,STEEL='#8fe9ff',GOLD='#ffe9b0',RED='#ff2a4c';
  let B=null,D=null,lent=null,told={};
  const clamp=x=>x<0?0:x>1?1:x,ease=x=>(x=clamp(x),x*x*(3-2*x)),now=()=>clockNow()-startTime,sfx=()=>save.settings.sfx;
  const here=()=>!!(D&&activeBoss&&activeBoss.id==='kagero');
  const owned=()=>save.bossUnlocks.kagero===true;
  const drawn=()=>!!(B&&dodge&&abilityId==='phantomStep');
  const armed=()=>drawn()&&B.left>0&&state==='bossBattle';
  const hash=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};

  // ------------------------------------------------------------ in and out
  function enter(def){
    B=D=null;told={};
    if(def.id==='kagero'){D={posture:0,shown:0,broke:0,wait:null,cut:null,clash:[],mir:null,since:-9};lend();}
    else if(owned())B={left:BLADES,swing:null,born:now(),hint:false};
    bar(true);
  }
  function leave(){giveBack();B=D=null;bar(false);}
  // On that water every ship can step out of time. The core that was loaded waits, exactly as it was.
  function lend(){
    if(abActive)endAbility('travel');
    lent={id:abilityId,stages:abStagesLeft,ready:abReady,held:abHeld};
    abilityId='phantomStep';abReady=true;abActive=false;abStagesLeft=0;abHoldStart=abHoldProgress=0;updateAbilityHud();
  }
  function giveBack(){
    if(!lent)return;const q=lent;lent=null;
    if(abilityId!=='phantomStep')return;                         // another core was loaded in the meantime
    if(abActive)endAbility('travel');
    abilityId=q.id;abStagesLeft=q.stages;abReady=q.ready;abHeld=q.held;abActive=false;updateAbilityHud();
  }
  function begun(){if(here())showToast('PHANTOM STEP',STEEL,'IT IS YOURS HERE · HOLD THE SAUCER');}
  function risen(){if(here()&&!abActive){abReady=true;abStagesLeft=0;updateAbilityHud();}}

  // ---------------------------------------------------------------- posture
  let meter=null,fill=null,meterKey='';
  function bar(on){
    if(!meter){const host=$('bossHud');if(!host)return;meter=document.createElement('div');meter.id='postureBar';meter.setAttribute('aria-hidden','true');fill=document.createElement('i');meter.append(fill);host.append(meter);}
    meter.classList.toggle('on',!!(on&&D));meterKey='';
  }
  function add(v){
    if(!here()||state!=='bossBattle'||D.wait||bossHealth<=0||Flight.arena||dodge&&dodge.fin==='active')return;      // its last stand is won by surviving it
    D.posture=Math.max(0,Math.min(100,D.posture+v*(runWasDaily||save.difficulty!=='chill'?1:1.25)));D.since=now();
    if(D.posture>=100){
      D.wait='pending';D.broke++;bossHitFlash=1;bossRecoil=1;shake=Math.max(shake,8);buzz([40,30,90]);
      createBurst(bossX(),bossY(),'#ffb03a',34,1.4);showToast('GUARD BROKEN','#ffb03a','WAIT FOR THE RED RING');
      if(sfx()){tone(98,.9,'sine',.10);tone(1175,.5,'triangle',.03);tone(1760,.4,'triangle',.02,.05);}
    }
  }
  // Nothing new is planned while the guard is down: one red ring, on a downbeat, alone.
  function holds(t){
    if(!here()||!D.wait)return false;
    const b=Conductor.beatDur();
    if(D.wait==='pending'){
      const T=dodgeDownbeat(t+leadTime+.35*b);
      notes=notes.filter(n=>n.hit||n.missed||n.hitTime<T-1.4*b);
      spawnNote(T,beatIndex++);const n=notes[notes.length-1];n.death=true;n.color=RED;n.charged=true;
      D.wait={at:T,note:n,from:t};dodge.nextAfter=T+4.5*b;
      if(sfx()){tone(2093,.6,'sine',.03,Math.max(0,T-t-b));}
      return true;
    }
    if(t>=D.wait.at+.7)D.wait=null;
    return true;
  }
  const blocks=T=>!!(here()&&D.wait&&(D.wait==='pending'||T>=D.wait.at-1.4*Conductor.beatDur()&&T<D.wait.at+1.2*Conductor.beatDur()));

  // --------------------------------------------------------------- the rows
  // Clash notes are ordinary rings the song did not write: they stand on the strikes themselves.
  function plan(a){
    if(!a.K.clashAt)return;
    a.clash=a.K.clashAt(a.phase,a).map((k,i)=>{const at=a.T+k*a.cb;spawnNote(at,beatIndex++);const n=notes[notes.length-1];n.clash={a,i,at};n.color=GOLD;return {i,at,note:n,met:null};});
  }
  function lock(a){
    if(a.kind!=='mirage')return;
    // where the real one stands, beat by beat. It only ever trades with a neighbour.
    const m=a.phase>=2?5:a.phase>=1?4:3,n=dodge.seq;let at=[a.side?2:0,1,a.side?0:2];const path=[at];
    for(let i=0;i<m;i++){const r=at[0],to=r===1?(hash(n,i)<.5?0:2):1;at=at.map(x=>x===to?r:x===r?to:x);
      if(hash(n,i+9)<.5){const g=at.slice();[g[1],g[2]]=[g[2],g[1]];at=g;}path.push(at);}
    D&&(D.mir={a,path,times:path.map((_,i)=>i?a.T-(2+(m-i)*(a.phase>=2?.75:1))*a.cb:-9),lane:at[0]});
  }
  function tell(a){                                               // the first time you meet each of them
    if(!here()||told[a.kind])return;told[a.kind]=1;
    const say={iai:['THE DRAW','LEAVE THE LINE'],flurry:['A THOUSAND CUTS','STEP ON EVERY BEAT'],mirage:['MIRAGE','ONLY ONE HAS A SHADOW'],clash:['STEEL ON STEEL','TAP AS THE BLADES MEET'],twin:['TWO SWORDS','THE ENDS, THEN THE MIDDLE']}[a.kind];
    if(say)showToast(say[0],a.kind==='clash'?GOLD:STEEL,say[1]);
  }
  function call(a){
    tell(a);
    if(armed()&&!B.hint&&(save.bladeTold||0)<3){B.hint=true;save.bladeTold=(save.bladeTold||0)+1;persist();showToast('THE BLADE IS READY',STEEL,'STAND YOUR GROUND · TAP AS IT LANDS');}
    if(!sfx())return;const k=a.kind;
    if(k==='iai'){sfxSwish(.30,.03,3200,900);tone(110,.7,'sine',.06,.1);}
    else if(k==='flurry'||k==='twin'){[1319,1760,1319].forEach((f,i)=>tone(f,.05,'triangle',.028,i*.09));sfxSwish(.2,.04,1500,5200,.24);}
    else if(k==='mirage'){[659,698,988].forEach((f,i)=>tone(f,.5,'sine',.026,i*.11));sfxSwish(.5,.03,600,3000,.1);}
    else if(k==='clash'){tone(2637,.30,'sine',.022);tone(1319,.35,'triangle',.028);tone(147,.35,'sine',.08);}
    else if(k==='lastBreath'){tone(41,2.4,'sine',.10);[659,698,880,988].forEach((f,i)=>tone(f,1.1,'sine',.018,.3+i*.28));}
  }
  // While an attack is under way.
  function update(t,dt){
    if(here()){
      const calm=t-D.since>1.1&&!D.wait;if(calm&&D.posture>0)D.posture=Math.max(0,D.posture-dt*(1.4+4.2*bossHealth/Math.max(1,bossMaxHealth)));
      D.shown+=((D.wait?100:D.posture)-D.shown)*Math.min(1,dt*12);
      const key=(D.shown|0)+(D.wait?'b':'');if(meter&&key!==meterKey){meterKey=key;fill.style.transform='scaleX('+(D.shown/100).toFixed(3)+')';meter.classList.toggle('full',!!D.wait);}
      D.clash=D.clash.filter(q=>t-q.at<.6);
      const M=D.mir;if(M){const a=M.a;
        for(let i=1;i<M.times.length;i++)if(!M['s'+i]&&t>=M.times[i]){M['s'+i]=1;if(sfx()){sfxSwish(.10,.045,i%2?2400:5200,i%2?6800:1800);tone([587,698,880][M.path[i][0]],.09,'triangle',.024);}}
        if(a.locked&&!M.shown&&t>=M.times[M.times.length-1]){M.shown=true;const s=a.strikes&&a.strikes[0];if(s&&!s.done){s.danger=[M.lane];a.danger=s.danger;s.from=t;}}
        if(dodge&&dodge.atk!==a&&t>a.last+.8)D.mir=null;}
      if(D.cut&&t-D.cut.t>1)D.cut=null;
      // a deathblow ring nobody hit
      if(D.wait&&D.wait.note&&D.wait.note.lost&&!D.wait.said){D.wait.said=true;D.posture=45;D.wait=null;showToast('IT RECOVERS','#ffb03a');}
    }
    if(B&&B.swing&&t-B.swing.t>1)B.swing=null;
  }
  // How long a strike waits for a tap that could still turn it aside.
  function grace(s){
    if(s.clash)return windows().ok+Math.max(0,audioOffset())+.045;
    return armed()&&!s.parried&&s.danger.indexOf(dodge.st)!==-1?LATE+Math.max(0,audioOffset()):0;
  }
  // Out of time: there is nothing in the lane but an afterimage.
  const slips=()=>here()&&phantomActive();
  function slipped(){showToast('PHANTOM',STEEL,'IT CUT AN AFTERIMAGE');add(4);if(sfx())sfxSwish(.14,.05,5200,1500);}
  function clang(i,k=1){if(!sfx())return;const f=[2637,2349,3136,2794][i%4];[f,f*1.498,f*2.01].forEach((q,j)=>tone(q,.42-j*.1,'sine',(.026-j*.006)*k,j*.003));tone(1319,.12,'triangle',.03*k);sfxGlide(170,62,.2,'sine',.08*k);sfxSwish(.07,.06*k,7600,3200);}
  function sparks(x,y,n,k=1){for(const c of['#ffffff',GOLD,'#ff9a3a'])createBurst(x,y,c,Math.round(n*k),1.7*k);}
  // A ring was hit: does it mean something here?
  function met(n,how){
    if(!here())return null;
    if(n.clash){
      const {a,i,at}=n.clash,s=a.strikes&&a.strikes.find(q=>q.clash&&Math.abs(q.at-at)<.02);if(s)s.parried=true;const c=a.clash&&a.clash[i];if(c)c.met=true;
      D.clash.push({i,at:now()});clang(i,how==='perfect'?1:.75);sparks(tgt.x,tgt.y-targetR*.55,how==='perfect'?22:12);shake=Math.max(shake,how==='perfect'?8:5);buzz(how==='perfect'?[12,10,26]:14);
      shockwaves.push({x:tgt.x,y:tgt.y-targetR*.4,r:targetR*.3,alpha:1,speed:900,width:5,color:GOLD});
      add(how==='perfect'?12:how==='good'?8:how==='phantom'?6:5);return 'DEFLECT';
    }
    if(n.death){deathblow(n);return 'DEATHBLOW';}
    if(how==='perfect')add(1.7);return null;
  }
  function deathblow(){
    const t=now(),dmg=Math.ceil(bossMaxHealth*DEATH);D.cut={t,turn:D.broke%2?.62:-.62};D.posture=0;if(D.wait&&D.wait.note)D.wait.at=Math.min(D.wait.at,t);
    fireBossShot('slash',dmg,true,true,'#ffffff');bossHitFlash=1;bossRecoil=1;bgPulse=1;shake=Math.max(shake,20);buzz([30,20,160,40,60]);
    sparks(bossX(),bossY(),40,1.3);createBurst(bossX(),bossY(),RED,70,2.1);
    if(sfx()){clang(2,1.2);sfxSwish(.34,.10,9000,700,.02);tone(36,1.5,'sine',.15);tone(55,.8,'sawtooth',.05,.05);[659,698,988].forEach((f,i)=>tone(f,1.2,'sine',.02,.25+i*.09));}
  }
  const missed=n=>{if(n.clash)return true;if(n.death){n.lost=true;return true;}return false;};
  // Steel kept for a boss's strike. `on`: a step or a counter landed on the beat.
  function dodged(on){add(on?16:4);}
  function struck(){if(here())add(-14);}

  // --------------------------------------------------------------- the blade
  function tap(t){
    if(!armed())return false;const a=dodge.atk;if(!a||!a.locked||!a.strikes)return false;const q=t-audioOffset();
    const s=a.strikes.find(x=>!x.done&&x.danger&&!x.clash&&!x.parried&&x.danger.indexOf(dodge.st)!==-1&&q>=x.at-EARLY&&q<=x.at+LATE+.02);
    if(!s)return false;
    s.parried=true;B.left--;B.swing={t,n:BLADES-B.left,dir:B.left%2?1:-1};a.perfect=true;a.perfects++;dodge.perfects++;dodge.clean++;
    awardAbilityPerfect(tgt.x,tgt.y,STEEL,'COUNTER ×2',true,true);
    fireBossShot('slash',Math.max(22,Math.ceil(bossMaxHealth*COUNTER)),true,true,STEEL);
    clang(B.left,1.1);sparks(tgt.x,tgt.y-targetR*.7,26,1.1);createBurst(tgt.x,tgt.y,STEEL,30,1.6);shake=Math.max(shake,12);buzz([16,14,60]);bgPulse=1;
    shockwaves.push({x:tgt.x,y:tgt.y,r:targetR*.5,alpha:1,speed:1100,width:7,color:STEEL});
    trackEvent('blade_counter',{boss:activeBoss.id,left:B.left});
    if(!B.left)setTimeout(()=>{if(B&&!B.left&&state==='bossBattle')showToast('THE BLADE RESTS',STEEL,'IT WAKES AT THE NEXT BOSS');},900);
    return true;
  }

  // ------------------------------------------------------- what the 3D sees
  function extra(t,x){
    if(!here())return;const a=dodge&&dodge.atk;if(state==='bossDefeat'&&meter&&meter.classList.contains('on'))meter.classList.remove('on');
    if(a&&a.clash)x.clash=a.clash.map(c=>({i:c.i,to:c.met?-Math.max(0,t-c.at):c.at-t,met:c.met?true:c.at<t-.02?false:null}));
    const M=D.mir;if(M&&a===M.a){const T=M.times;let i=0;while(i+1<T.length&&t>=T[i+1])i++;const u=i?ease((t-T[i])/.13):1,p=M.path[Math.max(0,i-1)],q=M.path[i];
      x.mirage={at:q.map((v,j)=>p[j]+(v-p[j])*u),age:t-a.callAt,over:Math.max(0,t-a.T-.18),fade:i===T.length-1?clamp((t-T[i])/Math.max(.2,a.T-T[i]))*.55:0,to:a.T-t,lane:M.lane};}
    if(D.cut){x.death=t-D.cut.t;x.deathTurn=D.cut.turn;}
  }
  // the page turns white and black for a few frames when the cut goes through
  const ink=t=>{if(!BossArrival.motion())return null;const c=D&&D.cut?D.cut.t:B&&B.swing?B.swing.t:null;if(c===null)return null;const f=Math.floor((t-c)*24),big=!!(D&&D.cut);if(f<0||f>=(big?5:3))return null;
    return {k:(big?[1,1,1,.8,.4]:[.9,.75,.35])[f],x:big?bossX()/W:tgt.x/W,y:big?bossY()/H:tgt.y/H,invert:big&&f===1,seed:(big?40:60)+f};};
  function blade(t){
    if(!drawn()||state==='gameover')return null;const s=B.swing;
    return {t,age:t-B.born,left:B.left,of:BLADES,beat:musicBeatPhase(),swing:s?{since:t-s.t,dir:s.dir,n:s.n}:null,ready:B.left>0&&!!(dodge.atk&&dodge.atk.locked&&!dodge.atk.done),still:!BossArrival.motion()};
  }

  // ------------------------------------------------------------- on the glass
  function mark(x,y,r,a,col,alpha){                              // a small sword
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.globalAlpha=alpha;ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(-r*.09,r*.30);ctx.quadraticCurveTo(-r*.12,-r*.4,r*.05,-r);ctx.quadraticCurveTo(r*.10,-r*.4,r*.08,r*.30);ctx.closePath();ctx.fill();
    ctx.fillRect(-r*.24,r*.30,r*.48,r*.09);ctx.fillRect(-r*.06,r*.42,r*.12,r*.46);ctx.restore();
  }
  function drawBack(t){
    if(!here()||!dodge)return;const a=dodge.atk,sts=dodge.sts,C=sts[1],r=targetR;ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    if(a&&a.clash&&a.locked)for(const c of a.clash){const to=c.at-t;if(c.met||to<-.1||to>1.15*a.cb)continue;const k=1-clamp(to/(1.15*a.cb)),w=(sts[2].x-sts[0].x)*.5+r*1.3,s=c.i%2?1:-1;
      ctx.globalAlpha=.10+.55*k*k;ctx.strokeStyle=GOLD;ctx.lineWidth=1.5+3*k;const L=w*(1.25-.25*k),lift=(1-k)*r*2.6;for(const q of[-1,1]){ctx.beginPath();ctx.moveTo(C.x-L*q,C.y-lift*q*s-r*.10*q*s);ctx.lineTo(C.x+L*q,C.y-lift*q*s+r*.10*q*s);ctx.stroke();}}
    ctx.restore();
  }
  function drawFront(t){
    if(!dodge)return;const r=targetR;
    if(here()){
      ctx.save();
      // the red point: here
      const w=D.wait&&D.wait.note?D.wait:null;if(w&&!w.note.hit&&state==='bossBattle'){const k=clamp((t-w.from)/Math.max(.2,w.at-w.from)),x=bossX(),y=bossY()+bossR()*.12,q=bossR()*(.10+.05*Math.pow(1-musicBeatPhase(),2));ctx.globalCompositeOperation='lighter';
        const g=ctx.createRadialGradient(x,y,0,x,y,q*3.2);g.addColorStop(0,'rgba(255,90,110,'+(.95*ease(k*4))+')');g.addColorStop(.28,'rgba(255,30,60,.55)');g.addColorStop(1,'rgba(255,0,40,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,q*3.2,0,7);ctx.fill();
        ctx.fillStyle='#fff';ctx.globalAlpha=ease(k*4);for(const [sx,sy]of[[q*4.2*(.4+.6*k),1.3],[1.3,q*4.2*(.4+.6*k)]]){ctx.beginPath();ctx.ellipse(x,y,sx,sy,0,0,7);ctx.fill();}}
      // the cut, corner to corner
      if(D.cut){const age=t-D.cut.t,k=clamp(age/.42);if(k<1){const L=Math.hypot(W,H),u=ease(age/.07),f=1-k;ctx.translate(W/2,bossY());ctx.rotate(-D.cut.turn);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.5*f*f;ctx.fillStyle='#000';ctx.fillRect(-L,-L,2*L,2*L);ctx.globalCompositeOperation='lighter';
        for(const [h,c,al]of[[r*.42,RED,.55],[r*.16,'#fff',1]]){ctx.globalAlpha=al*f;ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(-L,0);ctx.quadraticCurveTo(0,-h*f,-L+2*L*u,0);ctx.quadraticCurveTo(0,h*f,-L,0);ctx.fill();}}}
      ctx.restore();return;
    }
    if(!drawn()||state!=='bossBattle')return;
    // three marks under the ship: what the blade has left
    const x=tgt.x,y=tgt.y+r*2.04,a=dodge.atk,s=a&&a.locked?a.strikes.find(q=>!q.done&&q.danger&&t>=q.from&&q.danger.indexOf(dodge.st)!==-1):null;ctx.save();
    for(let i=0;i<BLADES;i++){const on=i<B.left;mark(x+(i-1)*r*.34,y,r*.20,.42,on?STEEL:'#2a3350',on?.95:.7);}
    // standing in it with the blade ready: the moment closes in
    if(s&&B.left>0){const k=clamp(1-(s.at-t)/Math.max(.3,Math.min(1,s.at-s.from)));ctx.globalCompositeOperation='lighter';ctx.strokeStyle=STEEL;ctx.lineCap='round';ctx.globalAlpha=.25+.7*k*k;ctx.lineWidth=2+2*k;const q=r*(1.9-.85*k);for(let i=0;i<2;i++){const an=-.72+i*Math.PI/2+.72*2*(i?0:0);ctx.beginPath();ctx.moveTo(x-Math.cos(an)*q,tgt.y-Math.sin(an)*q);ctx.lineTo(x-Math.cos(an)*q*.66,tgt.y-Math.sin(an)*q*.66);ctx.moveTo(x+Math.cos(an)*q,tgt.y+Math.sin(an)*q);ctx.lineTo(x+Math.cos(an)*q*.66,tgt.y+Math.sin(an)*q*.66);ctx.stroke();}}
    ctx.restore();
    const c=window.RVCubex;if(!(c&&c.ready&&c.blade&&c.blade.shown))flatBlade(t);
    if(B.swing){const age=t-B.swing.t,k=clamp(age/.40);if(k<1){const f=1-k,u=ease(age/.06),L=r*3.1;ctx.save();ctx.globalCompositeOperation='lighter';ctx.translate(tgt.x,tgt.y-r*.35);ctx.rotate(B.swing.dir*-.55);for(const [h,cc,al]of[[r*.62,STEEL,.6],[r*.20,'#fff',1]]){ctx.globalAlpha=al*f;ctx.fillStyle=cc;ctx.beginPath();ctx.moveTo(-L,r*.3);ctx.quadraticCurveTo(0,-r*.5-h*f,-L+2*L*u,r*.3);ctx.quadraticCurveTo(0,-r*.5+h*.5*f,-L,r*.3);ctx.fill();}ctx.restore();}}
  }
  // The same sword without a 3D stage under it.
  function flatBlade(t){
    const r=targetR,s=B.swing,a=s&&t-s.t<.5?s.dir*(-1.9+3.8*ease((t-s.t)/.16)):t*1.15,x=tgt.x+Math.sin(a)*r*1.42,y=tgt.y-Math.cos(a)*r*.52-r*.1,g=ctx.createLinearGradient(0,-r,0,r*.4);g.addColorStop(0,'#fff');g.addColorStop(.5,'#9fc4d8');g.addColorStop(1,'#5a7488');
    ctx.save();ctx.globalAlpha=B.left?1:.35;ctx.shadowColor=STEEL;ctx.shadowBlur=8;mark(x,y,r*.62,s&&t-s.t<.5?a:.35+.12*Math.sin(t*1.7),g,B.left?1:.35);ctx.restore();
  }
  // Kagero without 3D: the helmet, the moon it wears, the face, the sword.
  function flat(t,r,o){
    const {flash=0,low=1}=o||{},K='#12121c',G='#e0b060',beat=Math.pow(1-musicBeatPhase(),2);ctx.save();ctx.lineJoin='round';
    ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,42,76,.75)';ctx.lineWidth=r*.10;ctx.beginPath();ctx.arc(0,-r*.05,r*1.12,2.4,5.0);ctx.stroke();ctx.lineWidth=r*.045;ctx.beginPath();ctx.arc(r*.05,-r*.02,r*1.12,5.25,8.3);ctx.stroke();ctx.globalCompositeOperation='source-over';
    const shape=(p,c,l)=>{ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x*r,y*r):ctx.moveTo(x*r,y*r));ctx.closePath();ctx.fillStyle=c;ctx.fill();if(l){ctx.strokeStyle=l;ctx.lineWidth=Math.max(1.2,r*.018);ctx.stroke();}};
    for(let i=0;i<5;i++){const x=-.42+i*.21,s=Math.sin(t*1.6+i)*.05;shape([[x-.10,.42],[x+.12,.42],[x+.16+s,1.05+.06*(i%2)],[x+.02+s,.96],[x-.12+s,1.10]],i%2?'#7c1022':'#5c0a18');}
    shape([[-.46,-.12],[.46,-.12],[.36,.46],[-.36,.46]],K,G);for(let i=0;i<4;i++){ctx.strokeStyle='#a01530';ctx.lineWidth=r*.02;ctx.beginPath();ctx.moveTo(-r*(.42-.02*i),r*(.02+.11*i));ctx.lineTo(r*(.42-.02*i),r*(.02+.11*i));ctx.stroke();}
    for(const s of[-1,1])for(let i=0;i<4;i++)shape([[s*.44,-.14+i*.11],[s*(.78+.02*i),-.06+i*.12],[s*(.78+.02*i),.04+i*.12],[s*.46,-.03+i*.11]],K,G);
    for(const s of[-1,1])shape([[s*.20,-.42],[s*.46,-.18],[s*.30,-.12],[s*.16,-.20]],'#1a1a28',G);
    shape([[-.21,-.46],[.21,-.46],[.19,-.26],[.08,-.12],[-.08,-.12],[-.19,-.26]],'#4a0e1a');
    ctx.fillStyle='#e8fbff';ctx.shadowColor='#7df0ff';ctx.shadowBlur=r*.10*(1+beat);for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(s*r*.03,-r*.355);ctx.lineTo(s*r*.16,-r*.42);ctx.lineTo(s*r*.13,-r*.345);ctx.closePath();ctx.fill();}ctx.shadowBlur=0;
    ctx.fillStyle='#f0e6d6';for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(r*(i*.035-.014),-r*.24);ctx.lineTo(r*(i*.035+.014),-r*.24);ctx.lineTo(r*i*.035,-r*.19);ctx.fill();}
    ctx.beginPath();ctx.arc(0,-r*.50,r*.26,Math.PI,0);ctx.closePath();ctx.fillStyle='#1a1a28';ctx.fill();ctx.strokeStyle=G;ctx.lineWidth=r*.02;ctx.stroke();shape([[-.30,-.50],[.30,-.50],[.26,-.45],[-.26,-.45]],K,G);
    ctx.fillStyle='#ffd27a';ctx.beginPath();ctx.arc(0,-r*.80,r*.38,Math.PI*1.12,Math.PI*-.36,true);ctx.arc(0,-r*.86,r*.345,Math.PI*-.34,Math.PI*1.10);ctx.closePath();ctx.fill();
    ctx.save();ctx.translate(r*.30,r*.28);ctx.rotate(.42);const g=ctx.createLinearGradient(0,-r*1.4,0,0);g.addColorStop(0,'#fff');g.addColorStop(1,'#7f98aa');ctx.fillStyle=g;ctx.shadowColor='#7df0ff';ctx.shadowBlur=r*.06;ctx.beginPath();ctx.moveTo(-r*.03,0);ctx.quadraticCurveTo(-r*.05,-r*.8,r*.04,-r*1.35);ctx.quadraticCurveTo(r*.07,-r*.8,r*.045,0);ctx.fill();ctx.fillStyle=G;ctx.fillRect(-r*.11,0,r*.22,r*.045);ctx.fillStyle='#7c1022';ctx.fillRect(-r*.028,r*.045,r*.056,r*.36);ctx.restore();
    if(flash>.02){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=flash*.22;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();}
    ctx.restore();
  }

  // -------------------------------------------------------------- its music
  // Over the song that is already playing, in its key: war drums, a plucked line in the in-scale with
  // its half-step bite, low strings bowed hard, a flute with too much breath, and guitars for the last half.
  const IN=[0,1,5,7,8,12,13,17,19,20],PLUCK=[[0,-1,0,4,-1,3,-1,1,0,-1,0,4,-1,5,4,3],[0,-1,0,4,-1,3,-1,1,5,-1,4,3,-1,1,0,-1],[7,-1,6,5,-1,4,-1,3,4,-1,3,1,-1,0,-1,1],[0,0,4,-1,3,1,0,-1,5,5,7,-1,6,5,4,3]];
  function layer(step,bar,when,stepDur,mix){
    if(!here())return;const ph=music.active&&music.active.phase,root=ph&&ph.prog?ph.prog[bar%ph.prog.length]:45,g=x=>x*mix,hard=dodge&&dodge.form?1:bossPhase>=2?.7:.35;
    if(step===0||step===6||step===10||bar%2&&step===13){glideVoice(when,160,44,.55,{type:'sine',gain:g(step?.13:.19),cutoff:720,attack:.002,glide:.2,busGain:1});noiseVoice(when,.09,g(.07),'lowpass',420,.8,1);}
    if([3,7,11,14,15].includes(step)&&(hard>.5||step!==7))glideVoice(when,360,215,.10,{type:'sine',gain:g(.05+.02*(step>13)),cutoff:2600,attack:.002,glide:.4,busGain:1});
    if(step===4||step===12){noiseVoice(when,.035,g(.055),'bandpass',3200,5,1);synthVoice(when,1760,.03,{type:'square',gain:g(.011),cutoff:4200,busGain:1});}
    const k=PLUCK[bar%4][step];if(k>=0){const f=midiHz(root+12+IN[k]);synthVoice(when,f,stepDur*1.5,{type:'sawtooth',gain:g(.030),cutoff:3000,attack:.001,busGain:1});synthVoice(when,f*2.004,stepDur*.6,{type:'square',gain:g(.009),cutoff:5600,attack:.001,busGain:1});noiseVoice(when,.012,g(.02),'bandpass',f*4,3,1);}
    if(step%8===0)synthVoice(when,midiHz(root-12+(step?1:0)),stepDur*7,{type:'sawtooth',gain:g(.020+.014*hard),cutoff:620,attack:.05,detune:9,busGain:1});
    if(step===0&&bar%2===0){glideVoice(when,midiHz(root+24+(bar%4?8:5)),midiHz(root+24+7),stepDur*13,{type:'sine',gain:g(.026),cutoff:2800,attack:.22,glide:.22,busGain:1});noiseVoice(when,stepDur*9,g(.012),'bandpass',midiHz(root+31),8,1);}
    if(hard>.5&&(step===0||step===3||step===6||step===8||step===11||step===14))guitarChord(when,root,stepDur*(step===0||step===8?1.6:.55),{gain:g(.044*hard),cutoff:2200,drive:58,busGain:1});
  }
  return {enter,leave,begun,risen,holds,blocks,plan,lock,call,update,grace,slips,slipped,met,missed,dodged,struck,tap,extra,ink,blade,drawBack,drawFront,flat,layer,get open(){return !!(here()&&D.wait)},get lent(){return !!lent},get state(){return {blade:B&&{...B},duel:D&&{posture:D.posture,wait:!!D.wait,broke:D.broke}}}};
}

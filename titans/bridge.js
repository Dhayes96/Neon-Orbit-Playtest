/* Rhythm Void | Titans. Reads a fight and hands the picture to the 3D stage.
   Classic-script game bindings are read only after the main game initialises.
   Nothing here owns a clock, a hit, a save or an input. */
function createTitanStage(){
  'use strict';
  const FLAT=()=>false;
  const giants=new Set(['triarch','vantaPrism','eclipseSovereign','cyberDragon','ufo','archon','mothership','metronox','nullstar','kagero']);
  const quietQuery=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
  const reduced=()=>save.settings.spaceMotion===false||!!quietQuery?.matches;
  const lite=()=>SpaceFX.low||save.settings.spaceQuality==='lite';
  const director=()=>window.RVCubex?.ready?window.RVCubex.titans:null;
  const clamp=x=>x<0?0:x>1?1:x, smooth=x=>(x=clamp(x),x*x*(3-2*x));
  let past=null,leaveAt=null;
  let who=null,deadAt=null,phaseSeen=0,shockAt=-9,shown=false,revealAt=null,gazeX=0,lastT=0,rang=false,form=0,torn=null,was='';

  const name=()=>bossActive&&activeBoss&&giants.has(activeBoss.id)?activeBoss.id:null;
  // The 3D giant is up as soon as it is built; until then the flat portrait plays.
  function on(){const id=name(),d=director();return !!(id&&d&&d.ready(id));}
  const solo=()=>on()&&!FirstJump.spatial;

  // Beyond the campaign, and in the secret realms, the stages run through the
  // world of whoever waits at the end of them.
  let road=null,roadAt=null,nearBy=0;
  function owner(){
    if(FirstJump.spatial||Fleet.active||Hyper.active||Flight.arena||FlightBridge.open)return null;
    if(doomMode&&doomCfg)return doomCfg.boss().id;
    if(runWasDaily||stage<=50)return null;
    return beyond(stage);
  }
  // Ten stages each, in the order they stand; after the last of them, round again.
  const HALLS=['metronox','kagero','nullstar','mothership'],beyond=st=>HALLS[Math.floor((st-51)/10)%4];
  function along(){
    if(doomMode&&doomCfg)return clamp((stage-1)/Math.max(1,doomCfg.stages-1));
    return ((stage-51)%10)/9;
  }
  // Which giant is coming next. Built in slices, long before its entrance.
  let wall=0;
  // The cores and the parts the powers are made of: pictured between songs. Only
  // what is equipped may be finished while one is playing.
  let asked='',cabin=false;
  function shelve(){
    const shelf=window.RVCubex?.trophies;if(!shelf)return;
    const core=(state==='menu'?save.equippedAbility:abilityId)||'none',key=state+core+stage;if(key===asked)return;asked=key;
    shelf.hold||=id=>!window.RVCubex.tempo.curtain&&(state==='playing'||state==='bossBattle'||state==='bossIntro'||state==='bossDefeat'||state==='levelup'&&FirstJump.phase!=='base')&&!(window.RVCubex.slow===false&&(id===abilityId||shelf.GEAR[abilityId]?.includes(id)||id==='disc'&&activeBoss?.id==='hexatron'||state==='bossIntro'&&id===activeBoss?.ability));
    if(window.RVCubex.slow)return;                                    // no graphics chip: the drawn stand-ins play, and only the loadout asks for pictures
    const gear=window.RVCubex.gear;if(gear){gear.hold=shelf.hold;gear.want(core);if(core==='hexSaw')gear.want('sawVolley');}
    if(core==='phantomStep'&&save.bossUnlocks.kagero===true)window.RVCubex.blade?.want(()=>shelf.hold('phantomStep'));
    if(core!=='none')shelf.rush(...(shelf.GEAR[core]||[]),core);
    if(activeBoss?.id==='hexatron')shelf.rush('disc');else shelf.want('disc');if(stage>10&&stage<=20)shelf.rush('disc');
    if(activeBoss?.ability)shelf.rush(activeBoss.ability);             // its core, before it is torn out
    for(const gate of BOSS_STAGES){const def=BOSSES[gate];if(def?.ability&&!save.bossUnlocks[def.id]&&(gate>=stage||state==='menu')){shelf.want(def.ability);break;}}
    if(state==='menu'){shelf.want(...abilityOrder());                  // and in the quiet of the menu, all the rest
      if(!cabin){cabin=true;Promise.all([import('../assets/cabin.mjs'),import('../hyperdrive/stagehand.mjs')]).then(([c,s])=>c.prepare(s.turn)).catch(()=>{})}}   // the inside of the craft, for the first time you sit in it
  }
  // A world is a few megabytes. The first one is fetched once a run is on, or after some quiet seconds in the
  // menu; never while the menu is playing something, nor ahead of time on a slow or metered connection.
  let stirred=false,quiet=0;
  function supply(run,calm,now){
    if(stirred)return;
    const c=navigator.connection,thrifty=!!c&&(c.saveData||/2g|3g/.test(c.effectiveType||'')),slow=window.RVCubex.slow,idle=calm&&!ZeroFiles.open;
    if(run?!slow||stage>=5:idle&&quiet&&now-quiet>1600&&!thrifty&&!slow){stirred=true;window.RVCubex.stir();}
    quiet=idle?quiet||now:0;
  }
  function warm(){
    shelve();
    const d=director();if(!d)return;
    // Wall time is read only to judge the load, never to place anything.
    const now=performance.now(),run=state==='playing'||state==='bossIntro'||state==='bossBattle',calm=state==='menu',T_=window.RVCubex.tempo;
    T_.song=run;if(T_.curtain&&!hold)T_.curtain=false;
    d.insist(save.settings.spaceQuality==='ultra');supply(run,calm,now);
    // the menu shows what this screen can do; every 3D view is held against it
    if((run||calm)&&!document.hidden)d.pace(wall?now-wall:0,!calm&&(on()||!!road||FirstJump.spatial));
    wall=run||calm?now:0;
    let next=name();
    if(!next){
      if(doomMode&&doomCfg)next=doomCfg.boss().id;
      else if(Fleet.active)next='mothership';
      else if(state==='playing'||state==='levelup'){
        const gate=Math.ceil(stage/10)*10,def=BOSSES[gate];
        if(def&&giants.has(def.id)&&!bossDefeatedStagesThisRun.has(gate)&&(stage>50?gate-stage<=9:runWasDaily&&gate-stage<=4))next=def.id;
      }
    }
    if(!next&&(state==='playing'||state==='levelup'))next=owner();
    // the next road is built while the gate that leads to it is still falling, or behind the choice it brings
    if((state==='bossDefeat'||state==='paused'||state==='levelup')&&!doomMode&&!runWasDaily&&stage>=50&&stage%10===0&&bossDefeatedStagesThisRun.has(stage))next=beyond(stage+1);
    if(next)d.prepare(next,lite());
  }

  // How close the current strike is. Same window the reticles already show.
  function heat(t){
    const a=dodge&&dodge.atk;if(!a||!a.called||a.done)return 0;
    if(!a.locked)return .16*smooth((t-a.callAt)/Math.max(.2,(a.lockAt||a.T)-a.callAt));
    const s=a.strikes&&(a.strikes.find(k=>!k.done&&t>=k.from)||a.strikes.find(k=>!k.done));
    return s?.16+.84*smooth((t-s.from)/Math.max(.05,s.at-s.from)):0;
  }
  // The attack as the picture needs it: when each strike lands, which lanes it
  // takes and where they are. Read only, and only what the reticles already show.
  function deed(t){
    const a=dodge&&dodge.atk;if(!a||!a.called||state!=='bossBattle'||Flight.arena)return null;
    const plan=a.strikes||[];
    return {kind:a.kind,side:a.side,phase:a.phase,from:a.from,beat:a.cb||a.b,call:t-a.callAt,lead:a.T-t,locked:a.locked,done:a.done,hurt:a.hit,ship:dodge.st,
      lanes:dodge.sts.map(p=>[p.x/W,p.y/H]),r:targetR/H,
      strikes:plan.map((s,i)=>({i,to:s.at-t,age:t-s.from,aim:s.danger,done:s.done,burn:s.lingerUntil?s.lingerUntil-s.at:0,hold:s.holdUntil?s.holdUntil-s.at:0,holds:s.holds||null,drag:s.dragAt?s.dragAt-t:null,fold:s.foldAt?s.foldAt-t:null,folded:!!s.folded,was:s.preFold||null,turned:s.foldT?t-s.foldT:null,pre:!s.danger&&!!s.pre}))};
  }
  function eclipseArrival(t,x){
    const E=ecl;if(!E||activeBoss.kind!=='eclipse')return 1;
    if(state==='bossIntro'){
      x.appear=clamp((t-E.t0)/E.lead);x.dark=1-smooth((t-E.t0)/(E.lead*1.6));
      const span=Math.max(.5,E.gap*E.b*1.6);
      x.lock=E.lock.map(l=>{const k=clamp((t-(l-span))/span);return BossArrival.motion()?1-(1-k)**3:k>0?1:0;});
    }
    const age=t-E.tOpen;if(age<1.2)x.open=age<=0?0:smooth(age/(E.fast?.20:.34))*(1+.14*(1-smooth((age-.5)/.6)));
    return state==='bossIntro'?clamp((t-E.t0)/Math.max(.1,E.tOpen+.45-E.t0)):1;
  }
  function portrait(t){
    const id=name(),dt=Math.max(0,Math.min(.1,t-lastT));lastT=t;
    // a new fight always starts with a whole giant, even the same one again
    const fresh=state==='bossIntro'&&was!=='bossIntro';was=state;
    if(who!==id||fresh){who=id;deadAt=null;phaseSeen=bossPhase;shockAt=-9;rang=false;gazeX=0;form=0;torn=null;}
    // half beaten, some of them become something worse
    let asc=null;if(dodge){form=dodge.form;const q=dodge.asc;if(q&&q.t1){asc={u:clamp((t-q.t0)/(q.t1-q.t0)),dur:q.t1-q.t0};if(!torn&&asc.u>=.40){torn=1;shockAt=t;}}else if(form&&torn===1){torn=2;shockAt=t;}}
    if(deadAt!==null&&asc){asc=null;form=torn?1:0;}                 // beaten in the act: whichever body was standing falls
    const arena=!!Flight.arena,x={},motion=BossArrival.motion();
    if(state==='bossDefeat'||bossHealth<=0){if(deadAt===null){deadAt=t;shockAt=t+(id==='nullstar'?.6:.05);}}
    if(bossPhase!==phaseSeen){if(bossPhase>phaseSeen)shockAt=t;phaseSeen=bossPhase;}
    let arrive=BossArrival.at(t);
    if(id==='eclipseSovereign')arrive=eclipseArrival(t,x);
    if(state==='bossIntro'&&!rang&&(ecl?ecl.opened:arrive>.80)){rang=true;shockAt=t;}
    let h=heat(t),look=dodge?dodge.st-1:0;
    const a=dodge&&dodge.atk;
    if(a&&a.kind==='gaze'&&a.locked)look=a.from-1;
    if(arena){const [ex,ec]=Flight.courtEye(t);look=ex;h=Math.max(h,ec||0);}
    if(a&&a.called&&id==='mothership'){
      if(a.kind==='cannon'){const s=a.strikes&&a.strikes[0];x.cannon=a.locked?(s&&s.done?Math.max(0,1-(t-s.at)/.4):clamp((t-a.lockAt)/(a.T-a.lockAt))):.15;}
      if(a.kind==='broadside'&&a.locked)for(let i=0;i<a.strikes.length;i++){const s=t-a.strikes[i].at;if(s>=-.12&&s<.25){x.gun={i:(i+(a.side?1:0)*2)%4,k:s<0?.4:1-s/.25};break;}}
    }
    if(a&&id==='metronox'){x.slow=a.kind==='slow';x.quick=a.kind==='quick';}
    Duel.extra(t,x);
    gazeX+=(look-gazeX)*(motion?1-Math.exp(-dt*7):1);
    const lay=dodge&&!arena?dodge.lay:null,max=Math.max(1,bossMaxHealth);
    // The picture swells a little as a strike gathers. The aim point never moves.
    const zoom=(arena?1.42:1)*(1+(BossArrival.portrait(t)-1)*.42)*(speech(t)?.zoom||1);
    const say=speech(t);if(say){h=Math.max(h,say.heat);if(say.look!==null)gazeX=say.look;if(x.open!==undefined)x.open*=say.open;}
    return {x:(bossX()+(say?say.x*bossR():0))/W,y:(bossY()+(say?say.y*bossR():0))/H,r:bossR()/H,base:lay?[lay.by/H,lay.r/H]:arena?null:undefined,zoom,
      arrive,phase:bossPhase,flash:.30*Math.min(1,bossHitFlash), // a glint on the beat, never a strobe
      hp:bossHealth/max,rage:1-clamp(bossHealth/max),beat:musicBeatFloat(),
      thump:motion?Math.pow(1-musicBeatPhase(),3):0,heat:clamp(h),look:[gazeX,-.4],motion,dead:deadAt===null?null:Math.max(0,t-deadAt),act:asc?null:deed(t),form,asc,
      shock:clamp((t-shockAt)/.75),finale:arena,extra:x};
  }

  // A guardian says its one line with its whole body: how far along it is, and what that looks like.
  function speech(t){
    const s=typeof guardianSpeech==='undefined'?null:guardianSpeech;if(!s||!activeBoss||activeBoss.id!==s.id||reduced())return null;
    const k=(t-s.at)/s.dur;if(k<0||k>=1)return null;
    const env=smooth(k/.12)*(1-smooth((k-.78)/.22)),hit=u=>k<u?0:Math.exp(-(k-u)*s.dur*6.5),o={x:0,y:0,turn:0,zoom:1,heat:0,look:null,open:1};
    if(s.id==='cubex'){o.y=.05*env*Math.max(0,Math.sin(k*Math.PI*5));o.turn=.055*env*Math.sin(k*Math.PI*1.6+.4);}                       // looks you over, and nods the count
    else if(s.id==='hexatron'){const a=hit(.05),b=hit(.33);o.y=.11*(a+b);o.zoom=1+.07*(a+b);o.turn=.05*(b-a);}                          // stamps, twice
    else if(s.id==='triarch'){o.zoom=1+.075*env*smooth(k/.7);o.heat=.42*env*smooth((k-.28)/.4);o.look=-.8*(1-smooth(k/.45));}          // turns to you, leans in, and its blades warm
    else if(s.id==='vantaPrism'){const n=Math.floor(k*s.dur*15),j=Math.sin(n*127.1)*43758.5,q=j-Math.floor(j),bad=k<.2||k>.60&&k<.74;o.x=bad?(q-.5)*.13:0;o.heat=bad?.35*q:.08*env;o.look=(q-.5)*(bad?1.2:.1);} // skips
    else if(s.id==='kagero'){o.y=.07*env*smooth(k/.5);o.heat=.30*env*smooth((k-.55)/.3);o.zoom=1+.05*env*smooth(k);o.look=0;}                  // bows, and does not take its eyes off you
    else if(s.id==='eclipseSovereign'){o.open=1-.22*env*smooth(k/.5);o.zoom=1+.03*env;o.look=0;}                                      // narrows its eye
    return o;
  }

  // Draws the stage under the game canvas. Returns true when it covers the view.
  function begin(t){
    warm();
    if(FirstJump.spatial){shown=false;return false;}
    if(!on()){
      // The arena dissolves back into the sector it stood in. Nothing cuts.
      const run=state==='playing'||state==='levelup';
      if(shown&&past&&run&&!Fleet.active&&!reduced()&&deadAt!==null){
        if(leaveAt===null)leaveAt=t;
        const k=smooth((t-leaveAt)/.7);
        if(k<1&&window.RVCubex.duel({...past,t,x:tgt.x,y:tgt.y,craft:0,power:null,titan:{...past.titan,dead:Math.max(0,t-deadAt)}})){
          drawBackground(t);
          ctx.save();ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=1-k;ctx.fillStyle='#000';ctx.fillRect(-40,-40,W+80,H+80);ctx.restore();
          window.RVCubex.opacity(1-k);return true;
        }
      }
      if(shown)window.RVCubex?.opacity(1);
      shown=false;revealAt=leaveAt=past=null;return ride(t)||hold?.dark(t)||late();
    }
    leaveAt=null;if(road){if(road===name()){shown=true;revealAt=t-9;}road=null;}
    const p=portrait(t),po=phantomOffset(t),arena=!!Flight.arena;
    const steer=arena?Flight.helm():null;
    past={id:name(),t,w:W,h:H,x:arena?steer[3]:tgt.x+(po?.[0]||0),y:arena?steer[4]:tgt.y+(po?.[1]||0),craft:targetR*.83*(arena?steer[5]:1),orb:craftIsZero(),
      bank:arena?(reduced()?0:-steer[2]*.62):!reduced()&&state==='bossBattle'?window.RVTapBank?.sample(t)||0:0,low:lite(),reduced:reduced(),steer,titan:p,power:arena?null:powerState(t),blade:arena?null:Duel.blade(t),ink:reduced()?null:Duel.ink(t)};
    const ok=window.RVCubex.duel(past);
    if(!ok){shown=false;return false;}
    if(!shown){shown=true;revealAt=t;}
    // Dissolve the sector's own sky into the arena instead of cutting to it.
    const k=arena?1:smooth((t-revealAt)/(reduced()?.2:.7));
    window.RVCubex.opacity(k);
    if(k<1){
      if(Fleet.active)Fleet.drawBack(t);else drawBackground(t);
      ctx.save();ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=k;ctx.fillStyle='#000';ctx.fillRect(-40,-40,W+80,H+80);ctx.restore();
    }else ctx.clearRect(-40,-40,W+80,H+80);
    // The judgement hall is bright: keep the boss name and bar readable over it.
    const lit=1-(p.form?1:p.asc?smooth((p.asc.u-.4)/.3):0);            // until its lamps go out
    if(name()==='archon'&&lit>.01){
      const top=safeInsets().top+190,g=ctx.createLinearGradient(0,0,0,top);
      g.addColorStop(0,'rgba(16,18,26,.74)');g.addColorStop(.62,'rgba(16,18,26,.50)');g.addColorStop(1,'rgba(16,18,26,0)');
      ctx.save();ctx.globalAlpha=k*lit;ctx.fillStyle=g;ctx.fillRect(-40,-40,W+80,top+40);ctx.restore();
      // and the words of its fall
      if(deadAt!==null){
        const y0=H*.22,y1=H*.66,q=ctx.createLinearGradient(0,y0,0,y1);
        q.addColorStop(0,'rgba(16,18,26,0)');q.addColorStop(.35,'rgba(16,18,26,.66)');q.addColorStop(.7,'rgba(16,18,26,.60)');q.addColorStop(1,'rgba(16,18,26,0)');
        ctx.save();ctx.globalAlpha=k*smooth((t-deadAt)/.45);ctx.fillStyle=q;ctx.fillRect(-40,y0,W+80,y1-y0);ctx.restore();
      }
    }
    return true;
  }
  // ---------------------------------------------------------------- arrival
  // A run opens on its world, not on an empty sky that fills up later. If the world is not up yet the craft is
  // already under way in the dark, the song is already playing, and the first ring waits for the land to appear.
  let hold=null,out=null,veil=1,roadDark=false,dim=false;
  // A secret realm that is still on its way is dark, not the flat place it used to be. The old
  // picture is left for machines without 3D, and for a world that will not load.
  function late(){
    const id=doomMode&&doomCfg?owner():null,c=window.RVCubex;dim=!!(id&&c?.ready&&(state==='playing'||state==='levelup'||state==='bossIntro')&&director()?.coming(id));
    if(dim)night();return dim;
  }
  // The cockpit window past Stage 50: the hall outside. True when it can be seen, null while it is still
  // on its way (then the window is dark, never some other place), false when this machine draws it flat.
  function moor(t){
    const c=window.RVCubex,d=director(),id=runWasDaily||stage<=50?null:owner();
    if(!c?.ready||!d||!id)return false;
    if(c.hall)return true;
    if(d.ready(id)&&c.vista({id,t,w:W,h:H,x:tgt.x,y:tgt.y,craft:0,orb:true,bank:0,low:lite(),reduced:reduced(),near:bossActive?1:along()}))return true;
    return d.coming(id)?null:false;
  }
  const night=()=>{ctx.fillStyle='#04030a';ctx.fillRect(-40,-40,W+80,H+80);};
  function there(){
    const c=window.RVCubex;if(!c?.ready||c.slow)return true;
    const id=owner();if(id)return !!c.titans.ready(id)||!c.titans.grade;
    return FirstJump.spatial?c.up:true;
  }
  function arrive(){
    hold=out=null;dim=false;const c=window.RVCubex;c?.titans?.again?.();if(!c?.ready||c.slow||there())return;
    c.stir();c.fit(W,H,lite());const at=clockNow()-startTime;state='levelup';levelPauseUntil=Infinity;notes=[];lastScheduledHitT=-Infinity;
    const lines=[];let n=9173;const rnd=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);for(let i=0;i<90;i++)lines.push([rnd()*6.2832,rnd(),.5+rnd(),rnd()]);
    hold={at,lines,dark(){if(!owner())return false;night();return true;}};c.tempo.curtain=true;
  }
  // called while the game waits: true as long as it has to
  function waiting(t){
    if(!hold)return false;
    const c=window.RVCubex,age=t-hold.at;if(age>=.35&&(there()||age>12)){out={at:t,lines:hold.lines,from:hold.at};hold=null;c.tempo.curtain=false;levelPauseUntil=t;return false;}
    return true;
  }
  function streaks(t){
    if(hold&&state!=='levelup'&&state!=='paused'){hold=null;const c=window.RVCubex;if(c)c.tempo.curtain=false;} // something else began: the wait is over
    const q=hold||out;if(!q)return;
    const a=hold?smooth((t-q.at)/.35):1-smooth((t-q.at)/1.1);if(!hold&&a<=0){out=null;return;}
    if(!hold&&(state==='menu'||state==='gameover')){out=null;return;}
    const still=reduced(),x0=W/2,y0=H*.40,R=Math.hypot(W,H)*.62,tint=doomMode&&doomCfg?doomCfg.enter[1]:'#bfe6ff',from=q.from??q.at;
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=tint;ctx.lineCap='round';
    for(const [w,p,v,b]of q.lines){
      const u=still?p:((t-from)*.42*v+p)%1,r0=R*u*u*1.1+R*.05,len=still?1.5:R*(.012+.15*u*u)*v,c=Math.cos(w),n=Math.sin(w);
      ctx.globalAlpha=a*Math.min(1,u*2.4)*(.16+.5*b);ctx.lineWidth=.6+1.5*u*b;ctx.beginPath();ctx.moveTo(x0+c*r0,y0+n*r0);ctx.lineTo(x0+c*(r0+len),y0+n*(r0+len));ctx.stroke();
    }
    const wait=hold?smooth((t-q.at-1.6)/.6):0;
    if(wait>0){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=wait*(.62+.18*Math.sin(t*3.2));ctx.fillStyle='#dcecff';ctx.textAlign='center';ctx.font='600 12px Inter, system-ui, sans-serif';ctx.fillText('A P P R O A C H I N G',x0,H*.80);}
    ctx.restore();
  }
  function ride(t){
    const run=state==='playing'||state==='levelup'||state==='bossIntro',d=director();
    let id=owner();if(id&&road&&road!==id&&d&&!d.ready(id)&&d.ready(road))id=road;      // the old road runs on until the new one is there
    if(!id||!run||!d||!d.ready(id)){if(road)window.RVCubex?.opacity(1);road=null;return false;}
    const po=phantomOffset(t),goal=along();if(road!==id){roadDark=!!(hold||out||dim);dim=false;road=id;roadAt=t;nearBy=goal;}nearBy=goal;
    if(!window.RVCubex.vista({id,t,w:W,h:H,x:tgt.x+(po?.[0]||0),y:tgt.y+(po?.[1]||0),craft:targetR*.83,orb:craftIsZero(),bank:reduced()?0:window.RVTapBank?.sample(t)||0,low:lite(),reduced:reduced(),near:goal,power:powerState(t)})){road=null;return false;}
    veil=smooth((t-roadAt)/(reduced()?.3:roadDark?.9:1.6));const k=veil;window.RVCubex.opacity(k);
    if(k<1){if(roadDark)night();else drawBackground(t);ctx.save();ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=k;ctx.fillStyle='#000';ctx.fillRect(-40,-40,W+80,H+80);ctx.restore();}
    else ctx.clearRect(-40,-40,W+80,H+80);
    return true;
  }
  // For the campaign arenas: the giant's state travels with the existing view.
  function campaign(t){
    if(!on()||!FirstJump.spatial)return null;
    const p=portrait(t);
    past={id:name(),t,w:W,h:H,x:tgt.x,y:tgt.y,craft:0,orb:false,bank:0,low:lite(),reduced:reduced(),steer:null,titan:p};
    return p;
  }
  // A run that ends in front of a giant ends in front of it. The arena holds
  // behind the result for a breath, then gives way to the title sky.
  let lingerAt=null;
  function linger(now){
    if(state!=='gameover'||!past||!director()){lingerAt=null;if(past||shown){past=null;shown=false;leaveAt=revealAt=null;window.RVCubex?.opacity(1);}return 0;}
    if(lingerAt===null)lingerAt=now;
    const age=now-lingerAt,k=1-smooth((age-(reduced()?.6:1.5))/(reduced()?.4:1.1)),t=past.t+age;
    const ok=k>0&&window.RVCubex.duel({...past,t,w:W,h:H,craft:0,power:null,steer:null,titan:{...past.titan,flash:0,heat:0,shock:0,finale:false,dead:deadAt===null?null:Math.max(0,t-deadAt)}});
    if(!ok){past=null;shown=false;window.RVCubex.opacity(1);return 0;}
    window.RVCubex.opacity(k);return k;
  }
  // A legend darkens the world, not the giant.
  function shade(t,m){
    const x=bossX(),y=bossY(),r=bossR()*BossArrival.portrait(t),g=ctx.createRadialGradient(x,y,r*.95,x,y,r*2.5);
    g.addColorStop(0,'rgba(2,1,8,0)');g.addColorStop(1,'rgba(2,1,8,.62)');
    ctx.globalAlpha=m;ctx.fillStyle=g;ctx.fillRect(-20,-20,W+40,H+40);ctx.globalAlpha=1;
  }
  // Cubex, Hexatron and every flat portrait: the same body language, in two
  // dimensions. It draws back as a strike gathers and is all the way in on it.
  function pose(t){
    const a=deed(t);if(reduced())return null;
    const say=a?null:speech(t);if(say)return {x:say.x,y:say.y,turn:say.turn,sx:say.zoom,sy:say.zoom,wind:0,blow:0};
    if(!a)return null;
    let wind=0,blow=0,x=0,sum=1e-4;
    for(const k of a.strikes){
      if(!k.aim)continue;
      const w=k.to>=0?Math.max(0,1-k.to/.8):Math.max(0,1+k.to/.4);for(const i of k.aim){x+=(i-1)*w;sum+=w;}
      if(k.to>=0){const all=Math.min(.74,k.to+Math.max(0,k.age)),cut=Math.min(.12,all*.45);
        if(k.to>cut&&k.to<all)wind=Math.max(wind,smooth((all-k.to)/(all-cut)));
        else if(k.to<=cut){wind=1;blow=Math.max(blow,Math.pow(1-k.to/cut,2.4));}
      }else if(-k.to<.44)blow=Math.max(blow,1-smooth(-k.to/.44));
    }
    wind*=1-blow;const side=x/sum*clamp(sum);
    return {x:side*(-.05*wind+.16*blow),y:-.15*wind+.34*blow,turn:side*(.07*wind-.13*blow),sx:1-.05*wind+.13*blow,sy:1+.05*wind+.08*blow,wind,blow};
  }
  // Where the weapon is on screen, for the line of fire. Null: the body's centre.
  function muzzle(){const m=on()&&(shown||FirstJump.spatial)?director()?.muzzle:null;return m?[m[0]*W,m[1]*H]:null;}
    const foresee=id=>{const c=window.RVCubex;if(c?.ready&&!c.slow){c.titans.again?.();c.stir();c.titans.prepare(id,lite());}};
  return {begin,moor,campaign,linger,foresee,shade,warm,muzzle,pose,arrive,waiting,streaks,get arriving(){return !!hold;},get strikes(){return on()&&(shown||FirstJump.spatial)&&!!director()?.strikes;},get on(){return on();},get covers(){return !!road||shown&&(solo()||leaveAt!==null);},get hull(){return !!road&&veil>=1||shown&&solo()&&leaveAt===null&&(revealAt===null||lastT-revealAt>=(reduced()?.2:.7));}};
}

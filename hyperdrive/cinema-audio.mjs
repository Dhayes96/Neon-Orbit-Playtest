// Sustained motion cues, independent of Void Metal's mix and transport.
export function cinematicSound(ctx,id){
 if(!ctx||ctx.state!=='running'||!['eventHorizon','starWarrior','phantomStep'].includes(id))return null;
 const t=ctx.currentTime,bus=ctx.createGain();bus.gain.value=.74;bus.connect(ctx.destination);
 const voices=[];
 function voice({offset=0,len,from,to,peak=.03,attack=.08,type='sine',cut}){
  const b=t+offset,e=b+len,osc=ctx.createOscillator(),env=ctx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(from,b);osc.frequency.exponentialRampToValueAtTime(to??from,e);
  env.gain.setValueAtTime(.0001,b);env.gain.exponentialRampToValueAtTime(peak,b+attack);
  env.gain.exponentialRampToValueAtTime(.0001,e);
  osc.connect(env);
  let filt;
  if(cut){filt=ctx.createBiquadFilter();filt.type='lowpass';filt.frequency.value=cut;env.connect(filt);filt.connect(bus)}else env.connect(bus);
  osc.start(b);osc.stop(e+.01);voices.push(osc);
  osc.onended=()=>{osc.disconnect();env.disconnect();filt?.disconnect();if(osc===voices[voices.length-1])bus.disconnect()};
 }
 if(id==='eventHorizon'){
  voice({len:.65,from:98,to:30,peak:.07,attack:.012});
  voice({offset:.20,len:4.9,from:47,to:114,peak:.08,attack:2.8,type:'triangle',cut:212});
  voice({offset:.37,len:4.68,from:271,to:770,peak:.025,attack:3.15,type:'sawtooth',cut:790});
  voice({offset:3.52,len:1.53,from:211,to:38,peak:.061,attack:.22,cut:520});
  voice({offset:4.50,len:.7,from:125,to:30,peak:.066,attack:.066});
 }else if(id==='starWarrior'){
  voice({len:2.7,from:66,to:80,peak:.031,attack:.32,type:'triangle',cut:240});
  [293.66,440,587.33,880].forEach((from,k)=>voice({offset:4.10+k*.23,len:2.47-k*.22,from,to:from*1.017,attack:.39,peak:.022,type:'triangle',cut:1150}));
  voice({offset:5.52,len:1.09,from:91,to:347,peak:.031,attack:.32,cut:510});
 }else{
  voice({len:.30,from:850,to:205,peak:.033,attack:.011,type:'triangle',cut:1190});
  voice({offset:.1,len:.52,from:251,to:60,peak:.047,attack:.038});
 }
 return ()=>{
  try {const n=ctx.currentTime;bus.gain.cancelScheduledValues(n);bus.gain.setTargetAtTime(.0001,n,.018);
    for(const osc of voices)try{osc.stop(n+.10)}catch{}
  }catch{}
 };
}
// Time catching its breath: the room drops an octave and a half, a glassy ring
// hangs while the round goes past from one ear to the other, and air rushes back
// in at the end. The first of a power is the long one; the rest are only a step.
let hiss=null;
export function dodgeSound(ctx,dash=null,plain=false){
 if(!ctx||ctx.state!=='running')return;
 const n=ctx.currentTime,long=!!dash&&!dash.n&&!plain,T=long?1.18:plain?.64:.80,bus=ctx.createGain();bus.gain.value=.9;bus.connect(ctx.destination);const all=[];
 const env=(g,peak,at,up,len)=>{const v=g.gain,h=Math.max(0,len-up)*.45;v.setValueAtTime(.0001,n);v.setValueAtTime(.0001,n+at);v.exponentialRampToValueAtTime(peak,n+at+up);v.exponentialRampToValueAtTime(peak*.5,n+at+up+h);v.exponentialRampToValueAtTime(.0001,n+at+len)};
 const pan=(node,a,b,at,len)=>{if(!ctx.createStereoPanner)return node;const p=ctx.createStereoPanner();p.pan.setValueAtTime(a,n+at);p.pan.linearRampToValueAtTime(b,n+at+len);node.connect(p);return p};
 function tone(type,from,to,peak,at,up,len,cut){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(from,n+at);o.frequency.exponentialRampToValueAtTime(to,n+at+len);env(g,peak,at,up,len);let out_=o;if(cut){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;o.connect(f);out_=f}out_.connect(g);g.connect(bus);o.start(n+at);o.stop(n+at+len+.02);all.push(o)}
 function air(from,to,q,peak,at,up,len,L=0,R=0){if(!hiss||hiss.sampleRate!==ctx.sampleRate){hiss=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=hiss.getChannelData(0);let s=7;for(let i=0;i<d.length;i++){s=(s*16807)%2147483647;d[i]=s/1073741823.5-1}}
  const b=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();b.buffer=hiss;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(from,n+at);f.frequency.exponentialRampToValueAtTime(to,n+at+len);env(g,peak,at,up,len);b.connect(f);f.connect(g);pan(g,L,R,at,len).connect(bus);b.start(n+at,at%1);b.stop(n+at+len+.02);all.push(b)}
 const side=dash?.side||1;
 tone('sine',long?168:120,long?38:52,long?.11:.05,0,.012,long?.62:.30);                     // the drop
 if(plain){tone('triangle',85,480,.030,0,.06,.25)}
 else{
  air(2600,240,.8,long?.050:.030,0,.010,long?.34:.20);                                        // the slam
  if(long)for(const [f,p]of[[1318.5,.016],[1975.5,.010],[2637,.006]])tone('sine',f,f*.985,p,.05,.22,T-.12);   // the ring that hangs
  air(long?1900:1700,long?520:560,7,long?.26:.15,T*.30,T*.20,T*.55,-side*.85,side*.85);      // the round
  air(380,3400,1.1,long?.060:.034,T*.70,T*.24,T*.36);tone('triangle',70,long?320:260,long?.030:.018,T*.72,T*.2,T*.32,900);   // back up to speed
 }
 const last=all.at(-1);last.onended=()=>setTimeout(()=>bus.disconnect(),60);
}

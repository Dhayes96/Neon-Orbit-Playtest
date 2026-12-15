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
export function dodgeSound(ctx){
 if(!ctx||ctx.state!=='running')return;
 const o=ctx.createOscillator(),g=ctx.createGain(),n=ctx.currentTime;
 o.type='triangle';o.frequency.setValueAtTime(85,n);o.frequency.exponentialRampToValueAtTime(480,n+.21);
 g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(.035,n+.065);g.gain.exponentialRampToValueAtTime(.0001,n+.25);
 o.connect(g);g.connect(ctx.destination);o.onended=()=>{o.disconnect();g.disconnect()};o.start(n);o.stop(n+.26);
}

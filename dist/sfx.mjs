// Short, local one-shots. Each layer has a start time, length, start and
// end frequencies (Hz), amplitude and optional texture. No battle RNG.
const cues={
 intercept:[[0,.09,370,75,.25],[.015,.15,1720,510,.31,'air'],[.045,.24,820,737,.15]],
 restore:[[0,.21,480,1060,.16],[.036,.23,1320,2450,.08],[.09,.21,670,920,.11]],
 shock:[[0,.08,3100,370,.27,'crackle'],[.04,.18,510,95,.29,'buzz']],
 scorch:[[0,.19,2900,170,.39,'air'],[.02,.16,220,68,.21],[.04,.25,1600,130,.18,'crackle']],
 tap:    [[0,.065,740,380,.21]],
 close:  [[0,.08,450,210,.17]],
 cast:   [[0,.14,320,1600,.36,'air']],
 fail:   [[0,.19,215,95,.29,'buzz']],
 network:[[0,.09,580,310,.23,'buzz'],[.14,.16,365,160,.21,'buzz']],
 win:    [[0,.35,300,1200,.16,'air'],[.045,.52,660,685,.23],[.08,.44,1447,1450,.1]],
 loss:   [[0,.52,185,56,.32],[.008,.48,650,80,.23,'air'],[0,.36,201,60,.13]],
 reward: [[0,.31,980,1070,.21],[.02,.36,2040,2050,.08],[.046,.28,2810,2840,.06]],
 wood:   [[0,.105,280,148,.33],[0,.068,970,210,.25,'air'],[.09,.12,375,234,.2]],
 metal:  [[0,.15,1700,530,.18,'air'],[0,.25,680,657,.22],[0,.31,1763,1749,.11],[0,.28,2280,2260,.09]],
 crystal:[[0,.48,1300,1300,.17],[0,.36,2620,2620,.07],[.018,.4,3480,3480,.06]],
 ember:  [[0,.29,2200,270,.42,'crackle'],[0,.21,170,75,.22]],
 tide:   [[0,.18,310,900,.27],[.052,.17,510,1460,.16],[.09,.23,1600,370,.12,'air']],
 volt:   [[0,.12,1850,155,.22,'buzz'],[.064,.16,2700,230,.38,'crackle']],
 terra:  [[0,.3,156,46,.32],[.02,.32,600,94,.37,'air'],[.065,.16,210,60,.24]],
 wind:   [[0,.36,480,3140,.39,'air'],[.07,.23,860,470,.08]],
 lumen:  [[0,.33,780,1160,.21],[0,.39,1580,2330,.09],[.04,.29,2330,3460,.06]],
 shade:  [[0,.37,330,77,.26,'buzz'],[0,.35,350,68,.19],[0,.4,110,54,.17]]
};

export function renderCue(name,rate){
 const layers=cues[name];
 const pcm=new Float32Array(Math.ceil(rate*Math.max(...layers.map(([start,len])=>start+len))));
 const noiseGain=1.6*Math.sqrt(rate/44100);
 let seed=73;
 for(const [start,len,from,to,amp,texture] of layers){
  let phase=0,filtered=0;
  const offset=Math.floor(start*rate),length=Math.floor(len*rate);
  for(let i=0;i<length;i++){
   const t=i/length,hz=from+(to-from)*t;
   phase+=2*Math.PI*hz/rate;
   let sample=Math.sin(phase);
   if(texture==='buzz')sample*=Math.sin(phase*.17)*.7+.3;
   if(texture==='air'||texture==='crackle'){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    filtered+=Math.min(1,2*Math.PI*hz/rate)*(noise-filtered);
    sample=texture==='air'?filtered*noiseGain:noise*(Math.abs(noise)>.92?1:.27);
   }
   const attack=Math.min(1,i/(rate*(name==='wind'?.05:.002)));
   pcm[offset+i]+=amp*sample*attack*(1-t)**3;
  }
 }
 return pcm;
}

export function impactCues(result){
 const names=[result.actor.b.element];
 if(result.events.some(e=>e.kind==='shield'||e.absorbed>0))names.push('metal');
 return names;
}

export function musicOn(s){
 return s.music??!globalThis.navigator?.connection?.saveData;
}
export class SoundEffects{
 constructor(){
  this.active=new Set();
  this.buffers=new Map();
  this.volume=0;
  this.scene='city';this.music=0;
 }
 soundtrack(scene=this.scene){
  this.scene=scene;
  if(!this.ctx||!this.volume||!this.unlocked)return;
  if(this.score)return this.score.mix(scene,this.music);
  if(!this.music||this.loading)return;
  this.loading=import('./score.mjs').then(({Score})=>{
   this.score=new Score(this.ctx,this.master);
   this.soundtrack();
  }).catch(()=>{});
 }
 configure(settings,paused){
  const level=settings.sound&&!paused?settings.volume/100:0;
  const music=musicOn(settings)?(settings.musicVolume??32)/100:0;
  if(this.volume===level&&this.music===music)return;
  this.music=music;
  this.volume=level;
  if(!this.ctx)return;
  this.master.gain.setTargetAtTime(level,this.ctx.currentTime,.008);
  if(!level){
   for(const node of this.active){node.stop();node.disconnect();}
   this.active.clear();
   this.ctx.suspend().catch(()=>{});
  }else{
   this.ctx.resume().catch(()=>{});
   this.soundtrack();
  }
 }
 play(name){
  if(!this.volume||!Object.hasOwn(cues,name))return;
  try{
   if(!this.ctx){
    const ctx=new (window.AudioContext||window.webkitAudioContext)();
    this.master=ctx.createGain();
    this.master.gain.value=this.volume;
    this.master.connect(ctx.destination);
    this.ctx=ctx;
   }
   const ctx=this.ctx;
   if(ctx.state!=='running')ctx.resume().catch(()=>{});
   if(!this.unlocked&&(globalThis.navigator?.userActivation?.hasBeenActive??true))this.unlocked=true;
   if(!this.score?.track)this.soundtrack();
   if(!this.buffers.has(name)){
    const pcm=renderCue(name,ctx.sampleRate);
    const buffer=ctx.createBuffer(1,pcm.length,ctx.sampleRate);
    buffer.copyToChannel(pcm,0);
    this.buffers.set(name,buffer);
   }
   // Bound overlapping taps, including on devices with delayed audio unlock.
   if(this.active.size>=6){
    const old=this.active.values().next().value;
    old.stop();old.disconnect();this.active.delete(old);
   }
   const node=ctx.createBufferSource();
   node.buffer=this.buffers.get(name);
   node.connect(this.master);
   node.onended=()=>{this.active.delete(node);node.disconnect();};
   node.start();this.active.add(node);
  }catch{/* An unavailable audio device must not interrupt a battle or reward. */}
 }
}

export function duelCue(events,element){
 if(events.some(e=>e.kind==='block'))return 'intercept';
 if(events.some(e=>e.kind==='stun'))return 'shock';
 if(events.some(e=>e.kind==='heal'&&e.n>0))return 'restore';
 if(events.some(e=>e.kind==='shield'||e.kind==='absorb'))return 'metal';
 if(element==='ember'&&events.some(e=>e.kind==='damage'))return 'scorch';
 return element;
}

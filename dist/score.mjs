// Download only after audio unlock. Decoded PCM loops without a media-element
// seek. Keep one track in memory, except for a short crossfade between scenes.
export class Score{
 constructor(ctx,master){
  this.ctx=ctx;
  this.master=ctx.createGain();
  this.master.gain.value=0;
  this.master.connect(master);
 }
 mix(scene,volume){
  const level=Math.min(1,Math.max(0,volume));
  this.master.gain.setTargetAtTime(level,this.ctx.currentTime,.045);
  if(!level){
   this.loading?.abort();this.loading=null;
   this.stop();return;
  }
  if(scene===this.loading?.scene)return;
  this.loading?.abort();this.loading=null;
  if(scene===this.track?.scene||performance.now()<(this.retryAfter||0))return;
  const controller=this.loading=new AbortController();
  controller.scene=scene;
  this.start(scene,controller).catch(()=>{
   if(this.loading!==controller)return;
   this.loading=null;this.retryAfter=performance.now()+15000;
   this.stop();
  });
 }
 async start(scene,controller){
  const res=await fetch('./music/'+scene+'.mp3',{signal:controller.signal,priority:'low'});
  if(!res.ok)throw Error('Music download');
  const bytes=await res.arrayBuffer();
  if(controller.signal.aborted)return;
  const buffer=await this.ctx.decodeAudioData(bytes);
  if(controller.signal.aborted)return;
  const source=this.ctx.createBufferSource(),fader=this.ctx.createGain();
  source.buffer=buffer;source.loop=true;source.connect(fader);fader.connect(this.master);
  source.onended=()=>{source.disconnect();fader.disconnect()};
  const now=this.ctx.currentTime;
  fader.gain.setValueAtTime(0,now);
  fader.gain.linearRampToValueAtTime(1,now+.68);
  source.start(now);
  this.stop();
  this.track={scene,source,fader};
  this.loading=null;
 }
 stop(){
  if(!this.track)return;
  const {source,fader}=this.track,now=this.ctx.currentTime;
  fader.gain.cancelScheduledValues(now);
  fader.gain.setTargetAtTime(0,now,.095);
  source.stop(now+.58);
  this.track=null;
 }
}

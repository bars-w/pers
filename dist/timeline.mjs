// Gameplay delays use monotonic time. Rewards and chest deadlines use wall time.
export class Timeline{
 #tasks=new Set();
 #paused=false;
 constructor(clock=performance,timers=globalThis){this.clock=clock;this.timers=timers}
 get paused(){return this.#paused}
 #arm(task){
  task.start=this.clock.now();
  task.id=this.timers.setTimeout(()=>{
   if(!this.#tasks.delete(task))return;
   task.fn();
  },task.left);
 }
 after(fn,ms){
  const task={fn,left:ms};
  this.#tasks.add(task);
  if(!this.#paused)this.#arm(task);
 }
 pause(value){
  if(this.#paused===value)return;
  this.#paused=value;
  const now=this.clock.now();
  for(const task of this.#tasks){
   if(value){
    this.timers.clearTimeout(task.id);
    task.left=Math.max(0,task.left-(now-task.start));
   }else this.#arm(task);
  }
 }
 clear(){
  for(const task of this.#tasks)if(!this.#paused)this.timers.clearTimeout(task.id);
  this.#tasks.clear();
 }
}
// A scene can be created or replaced while suspended. Only shift the part
// of the pause during which each individual animation already existed.
export function shiftPoses(scene,since,now){
 function move(item,key){
  const t=item?.[key];
  if(Number.isFinite(t))item[key]+=Math.max(0,now-Math.max(since,t));
 }
 move(scene,'start');
 move(scene.cast,'start');
 for(const record of scene.models){move(record,'start');move(record,'dead')}
 for(const hit of scene.hits)move(hit,'start');
}

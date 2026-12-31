import assert from 'node:assert/strict';
import {Timeline,shiftPoses} from '../dist/timeline.mjs';
let time=0,count=0;
const pending=new Map(),events=[];
const clock=new Timeline({now:()=>time},{
 setTimeout(fn,ms){pending.set(++count,{fn,at:time+ms});return count},
 clearTimeout(id){pending.delete(id)}
});
function advance(ms){
 const until=time+ms;
 while(pending.size){
  const [id,task]=[...pending].sort((a,b)=>a[1].at-b[1].at)[0];
  if(task.at>until)break;
  time=task.at;pending.delete(id);task.fn();
 }
 time=until;
}
clock.after(()=>events.push(['hit',time]),470);
clock.after(()=>events.push(['return',time]),1000);
advance(300);clock.pause(true);advance(20000);
clock.after(()=>events.push(['created',time]),10);
clock.pause(true);advance(700);
assert.equal(pending.size,0);
clock.pause(false);clock.pause(false);
advance(170);
assert.deepEqual(events,[['created',21010],['hit',21170]]);
clock.pause(true);advance(45);clock.pause(false);
advance(529);assert.equal(events.length,2);
advance(1);assert.deepEqual(events.at(-1),['return',21745]);
clock.after(()=>assert.fail(),0);
clock.clear();advance(1000);
clock.pause(true);clock.after(()=>assert.fail(),1000);
clock.clear();clock.pause(false);advance(2000);
assert.equal(pending.size,0);

const scene={start:5,cast:{start:280},models:[{start:290},{dead:100},{start:785},{}],hits:[{start:200},{start:780}]};
shiftPoses(scene,300,800);
assert.deepEqual(scene,{start:505,cast:{start:780},models:[{start:790},{dead:600},{start:800},{}],hits:[{start:700},{start:800}]});
console.log('v22 • delayed impact, overlapping pauses, hidden results, cancellation and suspended pose clocks OK');

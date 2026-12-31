import assert from 'node:assert/strict';
import {driver,recorder,summary,scenario} from '../dist/bench.mjs';

const data=recorder();
for(let i=1;i<=100;i++)data.add(i,1,NaN);
data.add(0,0,0);
const r=summary(data);
assert.equal(r.frameMs.p50,50);
assert.equal(r.frameMs.p95,95);
assert.equal(r.over50,50);assert.equal(r.gpuMs,null);
assert.equal(r.cpuMs.mean,1);
data.add(16,3,7);
assert.equal(summary(data).gpuMs.p95,7);
assert.equal(driver({backend:'three-webgl2',adapter:'ANGLE (NVIDIA)'}),'hardware-webgl2');
assert.equal(driver({backend:'three-webgl2',adapter:'WebGL generic'}),'unverified-webgl2');
assert.equal(driver({backend:'three-webgl2',adapter:'Google SwiftShader'}),'software-webgl2');
assert.equal(driver({backend:'sprite-atlas',reason:'software'}),'software-fallback');
function run(){
 let turns=0;
 const results=[];
 for(let index=0;index<20;index++){
  const {battle,next}=scenario(index);
  assert.equal(battle.units.length,8);
  let count=0;
  while(battle.result===null){
   const turn=next();
   assert(turn.apply().length>0);
   turn.end();count++;assert(count<=200);
  }
  turns+=count;
  results.push([count,battle.result,battle.round]);
 }
 return {turns,results};
}
const a=run(),b=run();
assert.deepEqual(a,b);
console.log('v22 • 20 deterministic arena fixtures, '+a.turns+' actions, timing percentiles and adapter labels OK');

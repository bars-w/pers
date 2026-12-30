import assert from 'node:assert/strict';
import {ROSTER} from '../dist/data.mjs';
import {makeCreature,animateCreature} from '../dist/creatures.mjs';
import {moveFor} from '../dist/motion.mjs';
import {periodFor} from '../dist/cast.mjs';
import {faces} from '../dist/visage.mjs';

// The four original actors have a different rig and are covered by expression-v12.
const cast=ROSTER.filter(b=>b.id>=4);
assert.deepEqual(new Set(Object.keys(faces).map(Number)),new Set(cast.map(b=>b.id)));
assert.equal(new Set(cast.map(({id})=>{
 const {w,h,tilt}=faces[id];return [w,h,tilt].join(',');
})).size,cast.length);
let samples=0;
for(const b of cast){
 const root=makeCreature(b,{lod:0}),r=root.userData.rig,period=periodFor(b.id);
 const channels=[r.jaw,r.tongue,...r.smile,...r.eyes,...r.ears,...r.gaze,...r.pupils,...r.catchlights,...r.brows,...r.lids.flatMap(l=>[l.upper,l.lower])];
 if(r.nose)channels.push(r.nose);
 function snapshot(pose,p){
  animateCreature(root,p*period,{loop:true,pose,phase:p});
  root.updateMatrixWorld(true);
  const a=channels.flatMap(o=>o.matrixWorld.elements);
  assert(a.every(Number.isFinite),b.name+' '+pose+' '+p);
  samples++;
  return a;
 }
 function same(a,b2){
  assert(a.every((v,i)=>Math.abs(v-b2[i])<1e-6),b.name+' drift');
 }
 const idle=snapshot('idle',0);
 same(idle,snapshot('idle',1));
 // The blink is phased per character. Check both lids and the unscaled eye behind them.
 const blink=(.743-b.id*.931/(Math.PI*2)%1+1)%1;
 snapshot('idle',blink);
 for(const [i,{upper,lower,ht}] of r.lids.entries()){
  assert(r.eyes[i].scale.y<.03&&upper.position.y<=-ht&&lower.position.y>=ht,b.name+' blink');
  assert.equal(r.gaze[i].scale.y,1);
 }
 const signature=snapshot('signature',.404);
 if(b.id===22||b.id===54)assert(r.eyes[0].scale.y>.8&&r.eyes[1].scale.y<.19,b.name+' wink');
 const smile=r.smile.map(o=>o.position.y);
 for(let slot=0;slot<4;slot++){
  snapshot(moveFor(b,slot),.47);
  assert(r.jaw.rotation.x>.24,b.name+' jaw');
  assert(r.tongue.scale.y>1);
  assert(r.smile.every((o,i)=>o.position.y<smile[i]),b.name+' mouth');
 }
 snapshot('defeat',1);
 assert(r.eyes.every(o=>o.scale.y<.03));
 same(signature,snapshot('signature',.404));
 same(idle,snapshot('idle',0));
 // The spin belongs to the pelvis. Watch the whole cycle to catch a
 // counter-rotation of the neck even when the end transforms match.
 for(const pose of ['signature','nova']){
  const start=snapshot(pose,0);
  for(let i=1;i<40;i++){
   snapshot(pose,i/40);
   assert(Math.abs(r.head.rotation.y)<1.52,b.name+' neck overextension');
   if(r.limbs.length)assert.equal(r.waist.rotation.y,0,b.name+' planted spin');
   if(i===20&&!r.limbs.length&&(pose==='nova'||b.id===40||b.id===54)){
    assert(Math.abs(r.waist.rotation.y-Math.PI)<.24,b.name+' half spin');
   }
  }
  same(start,snapshot(pose,1));
 }
}
console.log(cast.length+' facial rigs, '+samples+' poses, blinks, expressions and random access verified');

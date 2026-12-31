import assert from 'node:assert/strict';
import {T} from '../dist/sculpt.mjs';
import {ROSTER,getBeast} from '../dist/data.mjs';
import {melee,moveFor} from '../dist/move-set.mjs';
import {approach,reach} from '../dist/footwork.mjs';

let moves=0,cases=0;
for(const b of ROSTER)for(const k of b.skills.keys()){
 const pose=moveFor(b,k);
 if(!melee.has(pose))continue;
 moves++;
 for(const side of [-1,1])for(const x of [-3,-1,1,3]){
  const slot=(x+3)/2;
  const actor={b,base:new T.Vector3(x,0,4*side),u:{slot},fit:.9};
  for(const other of [slot,slot^1]){
   const target={b:getBeast(2),base:new T.Vector3(other*2-3,0,-4*side),rot:side>0?0:Math.PI,u:{slot:other},fit:.92};
   for(const portrait of [true,false]){
    const rig=approach(actor,target,pose,portrait);
    const sprite=approach(actor,target,pose,portrait,true);
    const range=reach(b.id,pose,target.b.id,rig.facing)*(.68*actor.fit+.32*target.fit);
    assert(Math.abs(rig.position.distanceTo(target.base)-range)<1e-8,'3D weapon reach changed');
    if(!portrait||slot!==other)assert.deepEqual(sprite,rig);
    else{
     assert(Math.abs(sprite.direction.length()-1)<1e-8);
     assert(sprite.position.distanceTo(target.base)>=range-1e-8);
     assert(Math.abs(sprite.position.z)<4);
     assert(Math.sign(target.base.x-sprite.position.x)===Math.sign(x));
    }
    cases++;
   }
  }
 }
}
assert.equal(moves,25);
console.log({moves,cases});

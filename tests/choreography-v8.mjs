import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ROSTER} from '../dist/data.mjs';
import {makeCreature,animateCreature,T} from '../dist/creatures.mjs';
import {moveFor,melee} from '../dist/motion.mjs';
import {home} from '../dist/sakura.mjs';
import {defaults} from '../dist/meta.mjs';

const near=(a,b,what)=>assert(Math.abs(a-b)<1e-5,what+' '+a+' vs '+b);
const position=o=>o.getWorldPosition(new T.Vector3());
const periods=[2.4,2.8,2.4,1.8];
const hit=.47;
let checks=0;
assert.match(home(defaults()),/class="meet-hero" data-act="detail" data-id="0"/);
for(const b of ROSTER.slice(0,4)){
 const model=makeCreature(b,{lod:0}),rig=model.userData.rig;
 const gear=rig.weapons.filter(Boolean).concat(rig.grip||[]);
 assert.equal(gear.length,b.id===3?2:1);
 const joints=[rig.waist,rig.body,rig.head,...rig.hands,...rig.feet,...gear,...rig.streamers.flat(),...rig.ears,...rig.tails];
 const sample=(t,args={})=>{
  animateCreature(model,t,args);
  model.updateMatrixWorld(true);
  checks++;
  const values=joints.flatMap(obj=>obj.matrixWorld.toArray());
  assert(values.every(Number.isFinite));
  return values;
 };
 const same=(a,b,what)=>a.forEach((v,i)=>near(v,b[i],what));
 const start=sample(0,{loop:true});
 same(start,sample(periods[b.id],{loop:true}),b.name+' idle seam');
 const feet=rig.feet.map(position);
 for(let i=0;i<80;i++){
  sample(i*.083,{active:i%2===1});
  for(const [j,foot] of rig.feet.entries()){
   near(foot.localToWorld(new T.Vector3(0,-.115,0)).y,0,'sole');
   near(position(foot).distanceTo(feet[j]),0,b.name+' sliding foot');
  }
 }
 const idle=sample(.64),motions=new Set();
 for(const key of [0,1,2,3,'guard','burst']){
  const pose=moveFor(b,key);
  const at=phase=>sample(.64,{pose,phase,travel:melee.has(pose)?Math.sin(Math.PI*phase):0});
  same(at(0),idle,b.name+' '+pose+' entry');
  same(at(1),idle,b.name+' '+pose+' exit');
  motions.add(at(hit).map(x=>x.toFixed(3)).join(' '));
  let prev;
  for(let i=0;i<=120;i++){
   at(i/120);
   const tips=gear.map(handle=>handle.localToWorld(new T.Vector3(0,.68,0)));
   gear.forEach((handle,j)=>{
    assert(rig.hands.includes(handle.parent));
    near(position(handle).distanceTo(position(handle.parent)),handle.position.length(),'detached gear');
    if(prev)assert(tips[j].distanceTo(prev[j])<.66,b.name+' '+pose+' gear jump');
   });
   prev=tips;
  }
 }
 assert.equal(motions.size,6,b.name);
 for(const suffix of ['','-1','-2','-idle']){
  const data=readFileSync(new URL('../dist/art/rigframes/'+b.id+suffix+'.webp',import.meta.url));
  assert.equal(data.toString('ascii',8,16),'WEBPVP8X');
  assert.deepEqual([data.readUIntLE(24,3)+1,data.readUIntLE(27,3)+1],suffix==='-idle'?[336*12,396]:[112*16,132*10]);
 }
}
console.log({heroes:4,samples:checks,actions:24,combatFrames:1920,idleFrames:48});

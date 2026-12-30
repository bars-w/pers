import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCreature,T,animateCreature} from '../dist/creatures.mjs';
import {ROSTER} from '../dist/data.mjs';
import {partners,spar} from '../dist/duel.mjs';
import {stride,reach} from '../dist/footwork.mjs';
import {moveFor,melee} from '../dist/motion.mjs';
const heroes=ROSTER.slice(0,4);
const actors=heroes.map(b=>makeCreature(b,{lod:0}));
const world=(node,x=0,y=0,z=0)=>node.localToWorld(new T.Vector3(x,y,z));
const cache=readFileSync(new URL('../dist/sw.js',import.meta.url),'utf8');
for(const f of ['showroom.html','duel.mjs','silk.mjs','footwork.mjs'])assert(cache.includes('"./'+f+'"'));
let count=0,minGap=Infinity,maxDrift=0,shieldGap=Infinity;
for(const hero of heroes){
 const id=hero.id,a=actors[id],b=actors[partners[id]],r=a.userData.rig;
 if(id===0||id===3){
  const fabric=r.flex.filter(layer=>layer.kind==='Silk');
  assert.equal(fabric.length,2);
  for(const sheet of fabric){
   assert(sheet.nodes.length>=12);
   assert(sheet.weight.some(w=>w>.1&&w<.9));
   assert.equal(sheet.nodes[0].children.filter(child=>child.name==='cel').length,1);
  }
 }
 for(const skill of [0,1,2,3]){
  const pose=moveFor(hero,skill);
  let fixed;
  for(const phase of [.435,.45,.47,.525,.585]){
   const s=spar(a,b,hero,skill,phase,2.4*phase);
   const p=s.point.toArray().concat(s.target.toArray());
   assert(p.every(Number.isFinite));
   assert.equal(s.support,['shield','heal','teamheal'].includes(hero.skills[skill].type));
   if(s.support)assert(Math.abs(b.position.y)<1e-8);
   if(melee.has(pose)){
    fixed??=a.position.clone();
    maxDrift=Math.max(maxDrift,fixed.distanceTo(a.position));
    assert(stride(id,pose,phase).travel===1);
   }
   if(phase===.47&&skill===0&&id!==2){
    const floor=Math.min(...r.feet.map(f=>world(f,0,-.115,.02).y));
    assert(Math.abs(floor)<1e-5,hero.name+' must plant the lead foot');
    assert(Math.abs(s.point.x-s.target.x)<.11);
    if(id===0)shieldGap=s.point.distanceTo(s.target);
   }
   count++;
  }
 }
 if(id!==3)continue;
 // Measure the actual rear knife curve against the deformed tail vertices.
 const tail=r.tails[0].children.find(o=>o.name==='cel'),P=tail.geometry.attributes.position;
 const v=new T.Vector3();
 for(const skill of ['idle',0,1,2,3]){
  const pose=skill==='idle'?skill:moveFor(hero,skill);
  for(let f=0;f<=40;f++)for(const start of [null,0,.45,.9,1.35]){
   const phase=f/40,loop=start===null;
   const travel=melee.has(pose)?(loop?Math.sin(phase*Math.PI)**2:stride(id,pose,phase).travel):0;
   animateCreature(a,loop?1.8*phase:start+.825*phase,{pose,phase,loop,travel});
   a.updateMatrixWorld(true);
   const inv=tail.matrixWorld.clone().invert();
   const edge=Array.from({length:14},(_,k)=>{
    const u=k/13;
    return world(r.weapons[1],-.236*u**3,.13+.557*u).applyMatrix4(inv);
   });
   for(let j=0;j<P.count;j++){
    v.fromBufferAttribute(P,j);
    for(const point of edge)minGap=Math.min(minGap,v.distanceToSquared(point));
   }
  }
 }
}
assert(maxDrift<1e-6);
assert(shieldGap<.055);
assert(reach(0,'slash',1,-1)<reach(0,'slash',1,1));
console.log({count,maxDrift,shieldGap,tailClearance:Math.sqrt(minGap)});
assert(Math.sqrt(minGap)>.085);

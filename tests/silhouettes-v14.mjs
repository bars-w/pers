import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ROSTER} from '../dist/data.mjs';
import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';
import {periodFor} from '../dist/cast.mjs';
import {partners,spar} from '../dist/duel.mjs';
import {raster} from '../dist/software.mjs';

const sw=readFileSync(new URL('../dist/sw.js',import.meta.url),'utf8');
for(const m of ['bestiary','wild-motion'])assert(sw.includes('./'+m+'.mjs'));
const cam=new T.OrthographicCamera(-2.082,2.082,2.082,-2.082,.1,80);
cam.position.set(0,5.75,9.5);cam.lookAt(0,1.32,0);cam.updateMatrixWorld(true);
const masks=[],actors=new Map();
const world=(foot)=>foot.localToWorld(new T.Vector3(0,-.115,0));
for(const b of ROSTER){
 const id=b.id;
 for(const suffix of ['','-1','-2']){
  const file='art/stances/'+id+suffix+'.webp';
  assert(sw.includes('./'+file));
  const data=readFileSync(new URL('../dist/'+file,import.meta.url));
  assert.deepEqual([data.readUIntLE(24,3)+1,data.readUIntLE(27,3)+1],[224*16,264]);
 }
 const m=makeCreature(b,{lod:0}),r=m.userData.rig;actors.set(id,m);
 m.rotation.y=.23;
 if(r.wild){
  const feet=[5,6,7,14,20].includes(id)?4:[28,45,55].includes(id)?2:0;
  assert.equal(r.feet.length,feet);assert(r.strike&&r.target);
  let fixed;
  for(let i=0;i<36;i++){
   animateCreature(m,periodFor(id)*i/36);m.updateMatrixWorld(true);
   fixed??=r.feet.map(world);
   for(const [j,foot] of r.feet.entries()){
    const v=world(foot);assert(Math.abs(v.y)<.00001&&fixed[j].distanceTo(v)<.00001,b.name+' foot drift');
   }
  }
 }
 animateCreature(m,.23);m.updateMatrixWorld(true);
 const pixels=new Uint32Array(112*112);
 raster([m],cam,112,112,pixels,new Float32Array(pixels.length));
 assert(pixels.some(v=>v));masks.push([b.name,pixels]);
}
let most=0,pair='',pairs=0;
for(const [i,[name,pixels]] of masks.entries())for(const [nameB,other] of masks.slice(i+1)){
 let intersection=0,union=0;
 for(let j=0;j<pixels.length;j++){
  if(pixels[j]||other[j])union++;
  if(pixels[j]&&other[j])intersection++;
 }
 const score=intersection/union;
 if(score>most){most=score;pair=name+' / '+nameB}
 pairs++;
}
assert(most<.85,'Near-identical silhouettes: '+pair);
for(const b of ROSTER.slice(4)){
 const a=actors.get(b.id),v=actors.get(partners[b.id]);
 const state=spar(a,v,b,0,.47,.47*2.4);
 if(!state.close)continue;
 const joint=a.userData.rig.strike.getWorldPosition(new T.Vector3());
 assert(joint.distanceTo(state.point)<1e-5,b.name+' detached fx');
 assert(joint.distanceTo(state.target)<.06,b.name+' missed the opponent');
}
console.log({pairs,pair,maxMaskIoU:most.toFixed(3)});

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCreature,animateCreature} from '../dist/creatures.mjs';
import {ROSTER} from '../dist/data.mjs';
import {periodFor} from '../dist/cast.mjs';
import {moveFor} from '../dist/motion.mjs';
import {batchRig} from '../dist/gpu-rig.mjs';
const manifest=readFileSync(new URL('../dist/sw.js',import.meta.url),'utf8');
let clips=0,samples=0,draws=0;
for(const b of ROSTER){
 const path='art/wardrobe/'+b.id+'.webp';
 const webp=readFileSync(new URL('../dist/'+path,import.meta.url));
 assert(manifest.includes('"./'+path+'"'));
 assert.equal(webp.subarray(8,16).toString(),'WEBPVP8X');
 assert.equal(1+webp.readUIntLE(24,3),168*12);
 assert.equal(1+webp.readUIntLE(27,3),198*2);
 for(const style of ['jade','eclipse']){
  const model=batchRig(makeCreature(b,{style,lod:0}));
  const {rig,skeleton,renderStats}=model.userData;
  assert.equal(renderStats.draws,1);draws+=renderStats.draws;
  const {arc,pendants,crest}=rig.starArc;
  assert.equal(rig.starArc.key,style);
  const channels=[arc,crest,...pendants];
  assert(channels.every(node=>skeleton.bones.some(bone=>bone.parent===node)));
  const mesh=model.getObjectByName('gpu-body');
  for(const field of ['position','normal','color','skinWeight']){
   assert(mesh.geometry.attributes[field].array.every(Number.isFinite));
  }
  const clipsForHero=['idle','signature','hit','victory','defeat',...[0,1,2,3,'guard','burst'].map(i=>moveFor(b,i))];
  function sample(pose,phase){
   animateCreature(model,phase*periodFor(b.id),{pose,phase:pose==='idle'?0:phase,loop:true});
   model.updateMatrixWorld(true);skeleton.update();
   assert(skeleton.boneMatrices.every(Number.isFinite),[b.id,style,pose,phase].join(' '));
   samples++;
   return channels.flatMap(node=>node.matrixWorld.elements);
  }
  for(const pose of clipsForHero){
   const start=sample(pose,0),mid=sample(pose,.35);
   sample(pose,.62);
   const end=sample(pose,1),replay=sample(pose,.35);
   assert.deepEqual(mid,replay);assert.notDeepEqual(start,mid);
   if(pose!=='defeat')assert(start.every((v,k)=>Math.abs(v-end[k])<1e-6),b.name+' '+pose+' seam');
   clips++;
  }
  mesh.geometry.dispose();skeleton.dispose();
 }
}
console.log({actors:ROSTER.length,styles:2,clips,samples,draws});

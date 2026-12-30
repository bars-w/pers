import assert from 'node:assert/strict';import {statSync} from 'node:fs';
import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';import {batchRig} from '../dist/gpu-rig.mjs';import {ROSTER} from '../dist/data.mjs';import {moveFor} from '../dist/motion.mjs';import {resolution,QUALITY,FrameMeter} from '../dist/render-runtime.mjs';
let maxError=0,baseDraws=0,draws=0,oldTris=0,newTris=0,assetBytes=0,detailTris=0,poses=0;
for(let b of ROSTER){
 const full=makeCreature(b),a=makeCreature(b,{lod:0}),r=batchRig(makeCreature(b,{lod:0})),parts=[];
 full.traverse(o=>{if(o.isMesh){baseDraws++;oldTris+=o.geometry.index.count/3}});
 a.traverse(o=>{if(o.name==='cel')parts.push(o)});
 const mesh=r.getObjectByName('gpu-body');assert(mesh.isSkinnedMesh);assert.equal(r.userData.renderStats.draws,1);
 draws++;newTris+=mesh.geometry.index.count/3;
 const vec=new T.Vector3(),dst=new T.Vector3(),idx=mesh.geometry.attributes.skinIndex.array,w=mesh.geometry.attributes.skinWeight.array;
 for(let i=0;i<w.length;i+=4){assert(Math.abs(w[i]+w[i+1]-1)<1e-6);
  assert(w[i]>=0&&w[i+1]>=0&&idx[i]<mesh.skeleton.bones.length&&idx[i+1]<mesh.skeleton.bones.length);
 }
 assert(w.some(weight=>weight>0&&weight<1),b.name+" needs weighted skin");
 for(let j of [0,1,2,3,'guard','burst']){
  let pose=moveFor(b,j);
  animateCreature(a,.82,{pose,phase:.47,travel:.65});animateCreature(r,.82,{pose,phase:.47,travel:.65});a.updateMatrixWorld(true);r.updateMatrixWorld(true);let n=0;
  for(let p of parts){let attr=p.geometry.attributes.position,k=attr.count>>1;vec.fromBufferAttribute(attr,k).applyMatrix4(p.matrixWorld);mesh.getVertexPosition(n+k,dst).applyMatrix4(mesh.matrixWorld);maxError=Math.max(maxError,vec.distanceTo(dst));n+=attr.count;}poses++
 }
 const hi=batchRig(makeCreature(b,{lod:2}),{outline:true});hi.traverse(o=>{if(o.isMesh)detailTris+=o.geometry.index.count/3});
 for(const suffix of ['','-1','-2','-idle']){
  assetBytes+=statSync(new URL('../dist/art/rigframes/'+b.id+suffix+'.webp',import.meta.url)).size;
 }
}
assert(maxError<1e-5);assert(draws===ROSTER.length);assert(baseDraws>draws*20);assert(newTris<oldTris*.5);
for(let quality of Object.keys(QUALITY))for(let [w,h,dpr] of [[390,650,3],[1920,1080,2],[800,400,1]]){
 let r=resolution(w,h,dpr,quality);assert(r.w*r.h<=Math.max(QUALITY[quality].pixels,w*h*.45**2)+5000);assert(r.w<=w*QUALITY[quality].dpr+1);
}
let meter=new FrameMeter();for(let i=0;i<60;i++)meter.push(100+i*16.667,3.2,4.4);assert(meter.stats().fps===60);assert(meter.stats().gpuMs===4.4);
console.log({beasts:ROSTER.length,poses,maxVertexError:maxError,oldDrawCalls:baseDraws,newDrawCalls:draws,oldTrianglesIncludingOutlines:oldTris,newTriangles:newTris,atlasMB:Math.round(assetBytes/1e6*10)/10,detailTris});

import assert from 'node:assert/strict';
import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';
import {ROSTER} from '../dist/data.mjs';
import {batchRig} from '../dist/gpu-rig.mjs';
import {moveFor,melee} from '../dist/motion.mjs';
let sampled=0,maxError=0;
for(const b of ROSTER.slice(0,4)){
 const raw=makeCreature(b,{lod:0}),gpu=batchRig(makeCreature(b,{lod:0}));
 const r=raw.userData.rig,mesh=gpu.getObjectByName('gpu-body'),samples=[];
 const a=new T.Vector3(),v=new T.Vector3(),weight=mesh.geometry.attributes.skinWeight;
 let offset=0;
 raw.traverse(o=>{
  if(o.name!=='cel')return;
  for(let i=0;i<o.geometry.attributes.position.count;i++){
   if(weight.getY(offset+i)>0&&weight.getX(offset+i)>0&&i%13===0)samples.push([o,i,offset+i]);
  }
  offset+=o.geometry.attributes.position.count;
 });
 assert(samples.length>15);
 const period=[2.4,2.8,2.4,1.8][b.id];
 const bones=[r.jaw,...r.brows,...r.eyes,...r.gaze,...r.flex.flatMap(c=>c.nodes)];
 const sample=phase=>{
  animateCreature(raw,phase*period,{loop:true});
  raw.updateMatrixWorld(true);
  return bones.flatMap(o=>o.matrixWorld.toArray());
 };
 if(b.id===3){
  for(const key of [0,1,2,3]){
   const pose=moveFor(b,key);
   for(let j=0;j<=60;j++){
    const phase=j/60;
    animateCreature(raw,phase*period,{loop:true,pose,phase,travel:melee.has(pose)?Math.sin(phase*Math.PI)**2:0});
    for(const [i,sword] of r.weapons.entries()){
     const tip=sword.localToWorld(v.set(i?-.236:.236,.687,0));
     assert(tip.y>.035,pose+' '+phase+' dagger below floor');
    }
   }
  }
 }
 const start=sample(0),end=sample(1);
 assert(start.every((x,j)=>Math.abs(x-end[j])<1e-6));
 let eye=1;
 for(let i=0;i<120;i++){sample(i/120);eye=Math.min(eye,r.eyes[0].scale.y)}
 assert(eye<.2);
 for(const key of [0,1,2,3,'burst','guard']){
  const pose=moveFor(b,key);
  for(const phase of [.154,.324,.47,.718,.819]){
   const args={pose,phase,travel:melee.has(pose)?Math.sin(phase*Math.PI)**2:0};
   for(const model of [raw,gpu]){
    animateCreature(model,phase*period,args);
    model.updateMatrixWorld(true);
   }
   for(const [o,i,j] of samples){
    a.fromBufferAttribute(o.geometry.attributes.position,i).applyMatrix4(o.matrixWorld);
    mesh.getVertexPosition(j,v).applyMatrix4(mesh.matrixWorld);
    maxError=Math.max(maxError,a.distanceTo(v));
    sampled++;
   }
   if(key===0&&phase===.47){
    assert(r.jaw.rotation.x>.144);
    if(b.id===0||b.id===3){
     const reach=r.weapons[1].localToWorld(a.set(-.236,b.id===0?.896:.687,0));
     assert(reach.z>1.41,'blade faces the target at impact');
    }
    if(b.id===1){
     const fist=r.hands[1].localToWorld(a.set(0,-.418,0));
     const shield=r.grip.localToWorld(v.set(0,0,.12));
     assert(fist.z>1.1&&fist.x-shield.x>.68);
    }
   }
  }
 }
}
assert(maxError<1e-5);
console.log({sampled,maxError});

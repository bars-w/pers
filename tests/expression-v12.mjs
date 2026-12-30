import assert from 'node:assert/strict';
import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';
import {capturePose,crossfade} from '../dist/choreography.mjs';
import {ROSTER} from '../dist/data.mjs';
import {moveFor,melee} from '../dist/motion.mjs';
import {readFileSync} from 'node:fs';
const world=v=>v.getWorldPosition(new T.Vector3());
const near=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<eps,a+' vs '+b);
const page=readFileSync(new URL('../dist/showroom.html',import.meta.url),'utf8');
assert(page.includes('id="character"')&&page.includes("'signature'"));
let poses=0,maxDelta=0,maxSlip=0;
for(const hero of ROSTER.slice(0,4)){
 const id=hero.id,period=[2.4,2.8,2.4,1.8][id];
 const root=makeCreature(hero,{lod:0}),r=root.userData.rig;
 const channels=[r.head,r.jaw,r.tongue,r.nose,r.lumbar,...r.smile,...r.eyes,...r.gaze,...r.pupils,...r.catchlights,...r.brows,...r.hands,...r.lids.flatMap(l=>[l.upper,l.lower])];
 const poseAt=(pose,p)=>{
  poses++;
  animateCreature(root,p*period,{loop:true,pose,phase:p,travel:melee.has(pose)?Math.sin(p*Math.PI)**2:0});
  root.updateMatrixWorld(true);
  const a=channels.flatMap(o=>o.matrixWorld.elements);
  assert(a.every(Number.isFinite));
  return a;
 };
 const same=(a,b)=>a.forEach((v,j)=>near(v,b[j]));
 const idle=poseAt('idle',0);
 same(idle,poseAt('idle',1));
 const scale=r.gaze.map(g=>g.getWorldScale(new T.Vector3()).y);
 poseAt('idle',[.615,.683,.516,.747][id]);
 r.lids.forEach(({upper,lower,ht},i)=>{
  assert(upper.position.y<=-ht&&lower.position.y>=ht);
  assert(r.eyes[i].scale.y<.03);
  near(r.gaze[i].scale.y,1);
  assert(r.gaze[i].parent!==r.eyes[i]);
  near(r.gaze[i].getWorldScale(new T.Vector3()).y,scale[i],.005);
 });
 const start=poseAt('signature',0);
 const feet=r.feet.map(world);
 let prior,peak=0;
 for(let j=0;j<=96;j++){
  const p=j/96;
  poseAt('signature',p);
  const pos=r.hands.map(world);
  if(prior)pos.forEach((v,i)=>maxDelta=Math.max(maxDelta,v.distanceTo(prior[i])));
  prior=pos;
  peak=Math.max(peak,r.jaw.rotation.x);
  r.feet.forEach((f,i)=>maxSlip=Math.max(maxSlip,feet[i].distanceTo(world(f))));
  const q=r.body.quaternion.clone().multiply(r.lumbar.quaternion);
  near(Math.abs(q.w),1);
  if(j===47&&id===3)assert(r.eyes[1].scale.y<.05&&r.eyes[0].scale.y>.8);
 }
 assert(peak>.03);
 same(start,poseAt('signature',1));
 // Seeking and returning from combat must produce exactly the same expression.
 const half=poseAt('signature',.49);
 for(let i=0;i<4;i++)poseAt(moveFor(hero,i),.47);
 same(half,poseAt('signature',.49));
 const snapshot=capturePose(root);
 const next=poseAt(moveFor(hero,0),.09);
 const actual=()=>{root.updateMatrixWorld(true);return channels.flatMap(o=>o.matrixWorld.elements)};
 crossfade(snapshot,root,0);
 same(half,actual());
 poseAt(moveFor(hero,0),.09);
 crossfade(snapshot,root,.5);
 assert(actual().every(Number.isFinite));
 poseAt(moveFor(hero,0),.09);
 crossfade(snapshot,root,1);
 same(next,actual());
}
console.log({poses,maxDelta,maxSlip});
assert(maxDelta<.09&&maxSlip<1e-6);

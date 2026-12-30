import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';
import {periodFor} from '../dist/cast.mjs';
import {ROSTER} from '../dist/data.mjs';
import {moveFor,melee} from '../dist/motion.mjs';
import {brocade,side} from '../dist/brocade.mjs';
import {inflateSync} from 'node:zlib';
import shadows from '../dist/art/costume-shading.mjs';

let maxError=0,poses=0,flexed=0;
const exportsById={0:'Iskra',1:'Brum',2:'Neri',3:'Zik',4:'Vetrik',5:'Blik',6:'Tuman',7:'Mokh',
 14:'Vulkano',17:'Nimb',20:'Solar',22:'Buzz',28:'Aurel',33:'Sumrak',36:'Fjord',40:'Vesper',
 45:'Raizen',51:'Levia',54:'Kitsune',55:'Inferno'};
for(const b of ROSTER){
 const id=b.id,name=exportsById[id];
 for(let lod=-1;lod<=2;lod++){
  let n=0;
  makeCreature(b,{lod}).traverse(o=>{if(o.name==='cel')n+=o.geometry.attributes.position.count});
  assert.equal(atob(shadows[id][lod+1]).length,n,'Re-bake costume shadows after geometry changes');
 }
 const buf=readFileSync(new URL('../design/build-v14/models/'+name+'.glb',import.meta.url));
 assert.equal(buf.toString('utf8',0,4),'glTF');
 assert.equal(buf.readUInt32LE(4),2);
 assert.equal(buf.readUInt32LE(8),buf.length);
 const end=20+buf.readUInt32LE(12);
 const json=JSON.parse(buf.toString('utf8',20,end));
 assert.equal(buf.readUInt32LE(end),buf.length-end-8);
 assert.equal(json.animations.length,11);
 assert(json.nodes.find(j=>j.name==='Jaw'));
 assert(json.nodes.find(j=>j.name==='Iris.L'));
 assert.equal(json.images[0].mimeType,'image/png');
 const view=json.bufferViews[json.images[0].bufferView],png=buf.subarray(end+8+view.byteOffset,end+8+view.byteOffset+view.byteLength);
 assert.equal(png.toString('ascii',1,4),'PNG');
 assert.equal(png.readUInt32BE(16),side);
 assert.equal(png.readUInt32BE(20),side);
 const image=inflateSync(png.subarray(41,41+png.readUInt32BE(33)));
 for(let j=0;j<side*side;j++)assert.equal(image[j+1+Math.floor(j/side)],brocade()[j*4]);

 function array(idx){
  const a=json.accessors[idx],view=json.bufferViews[a.bufferView];
  const Type={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType];
  assert(view.byteOffset+view.byteLength<=buf.length-end-8);
  return new Type(buf.buffer,buf.byteOffset+end+8+view.byteOffset,view.byteLength/Type.BYTES_PER_ELEMENT);
 }
 for(let i=0;i<json.accessors.length;i++)assert(array(i).every(Number.isFinite));
 const root=makeCreature(b,{lod:2}),joints=[];
 root.traverse(o=>{if(o.isGroup)joints.push(o)});
 assert.equal(json.skins[0].joints.length,joints.length);
 const skin=json.skins[0],attrs=json.meshes[0].primitives[0].attributes;
 const ids=array(attrs.JOINTS_0),weights=array(attrs.WEIGHTS_0),verts=array(attrs.POSITION);
 assert(array(attrs.TEXCOORD_0).every(x=>x>=0&&x<=1));
 const inverse=array(skin.inverseBindMatrices);
 const bind=skin.joints.map((_,j)=>new T.Matrix4().fromArray(inverse,16*j));
 const samples=[];
 let offset=0;
 root.traverse(o=>{
  if(o.name!=='cel')return;
  const n=o.geometry.attributes.position.count;
  let count=0;
  for(let i=0;i<n;i++){
   const k=(i+offset)*4;
   if(weights[k+1]>0&&weights[k]>0&&count++%19===0)samples.push([o,i,offset+i]);
  }
  offset+=n;
 });
 assert(samples.length>12);
 const keys=['idle',0,1,2,3,'guard','burst','hit','victory','defeat','signature'];
 for(const [a,clip] of json.animations.entries()){
  const key=keys[a],pose=typeof key==='number'||['guard','burst'].includes(key)?moveFor(b,key):key;
  assert.equal(clip.name,name+'.'+pose);
  const steps=array(clip.samplers[0].input).length-1;
  for(let i of [0,Math.round(steps*.47),steps]){
   const phase=i/steps,t=phase*periodFor(id);
   animateCreature(root,t,{loop:true,pose,phase,travel:melee.has(pose)?Math.sin(phase*Math.PI)**2:0});
   root.updateMatrixWorld(true);
   const nodes=json.nodes.map(o=>new T.Object3D());
   json.nodes.forEach((v,j)=>{
    if(!j)return;
    nodes[j].position.fromArray(v.translation);
    nodes[j].quaternion.fromArray(v.rotation);
    nodes[j].scale.fromArray(v.scale);
    for(const k of v.children||[])nodes[j].add(nodes[k]);
   });
   for(const {sampler,target} of clip.channels){
    const data=array(clip.samplers[sampler].output);
    const field={rotation:'quaternion',translation:'position',scale:'scale'}[target.path];
    nodes[target.node][field].fromArray(data,i*(field==='quaternion'?4:3));
   }
   nodes[1].updateMatrixWorld(true);
   joints.forEach((o,j)=>o.matrixWorld.elements.forEach((x,k)=>{
    maxError=Math.max(maxError,Math.abs(x-nodes[j+1].matrixWorld.elements[k]));
   }));
   // Compare actual deformed vertices to the exported two-joint skin, including
   // the bind-pose transform. Matching joint matrices alone cannot prove this.
   const matrices=skin.joints.map((j,k)=>new T.Matrix4().multiplyMatrices(nodes[j].matrixWorld,bind[k]));
   const point=new T.Vector3(),v=new T.Vector3(),expected=new T.Vector3();
   for(const [object,i,index] of samples){
    expected.fromBufferAttribute(object.geometry.attributes.position,i).applyMatrix4(object.matrixWorld);
    point.set(0,0,0);
    for(let k=index*4;k<index*4+2;k++){
     v.fromArray(verts,index*3).applyMatrix4(matrices[ids[k]]);
     point.addScaledVector(v,weights[k]);
    }
    maxError=Math.max(maxError,point.distanceTo(expected));flexed++;
   }
   poses++;
  }
 }
}
assert(maxError<1e-5);
console.log({models:ROSTER.length,clips:ROSTER.length*11,poses,flexed,maxError});

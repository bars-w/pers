import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {ROSTER} from '../dist/data.mjs';
import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';
import {raster} from '../dist/software.mjs';
import {moveFor,melee} from '../dist/motion.mjs';
import {effects} from '../dist/effects.mjs';
import {defaults} from '../dist/meta.mjs';
import {talentWheel,previewBar} from '../dist/sakura.mjs';
import {beastDetail} from '../dist/meta-ui.mjs';
let n=0,poses=new Set(),styles=new Set(),images=new Set(),triangles=[],fxSteps=0;
const profile=defaults();
const cam=new T.PerspectiveCamera(26,1,.1,100);
cam.position.set(0,1.96,7.36);cam.lookAt(0,1.38,0);
function snap(root){
 let res=new Uint32Array(196*196),d=new Float32Array(res.length);
 raster([root],cam,196,196,res,d);
 assert(res.filter(x=>x!==0).length>1020);
 return res
}
function poseKey(root,pose,phase){
 animateCreature(root,.671,{pose,phase,travel:melee.has(pose)?Math.sin(phase*Math.PI):0});
 root.updateMatrixWorld(true);
 let keys=[];
 root.traverse(o=>{
  assert(o.matrixWorld.elements.every(Number.isFinite),pose+' '+phase);
  if(o.isGroup)keys.push(...o.matrixWorld.elements);
 });
 return keys.map(n=>n.toFixed(5)).join(',')
}
// Exercise the same spell drawing functions with a finite-coordinate command sink.
function pen(){
 let gradient={addColorStop:args=>{assert(Number.isFinite(args))}};
 let balance=0;
 let ctx={globalAlpha:1,save(){balance++},restore(){balance--},done(){assert.equal(balance,0);this.globalAlpha=1}};
 for(let name of ('arc beginPath ellipse fill fillRect clearRect stroke moveTo lineTo quadraticCurveTo closePath translate scale rotate createLinearGradient createRadialGradient').split(' ')){
  ctx[name]=(...args)=>{assert(args.every((a,i)=>Number.isFinite(a)||(name==='ellipse'&&i===7&&typeof a==='boolean')),name+' '+args);return gradient}
 }
 return ctx
}
const floor=pen(),fg=pen();
// A party shield is granted during the slam, while its caster is still
// across the board. The shield must track that fighter on the way back.
{
 const ctx=pen(),centres=[];
 ctx.translate=(x,y)=>centres.push([x,y]);
 const r={base:{x:40,y:180},m:{position:{x:80,y:60}}};
 const shield={r,type:'shield',color:'#94ddff',start:0,duration:655};
 const stage={floor,fg:ctx,models:[],mode:'battle',reduced:true,gpuFloor:true,
  hits:[shield],w:242,h:224,size:60,point:pos=>pos};
 effects(stage,150,.15,.61);
 Object.assign(r.m.position,{x:60,y:120});
 effects(stage,300,.30,.74);
 assert.deepEqual(centres,[[80,60],[60,120]]);
 ctx.done();floor.done();
}
// Both allies are targeted. Only the ally who gained HP has a heal event.
// A plus sign has two strokes in a single path.
{
 const ctx=pen(),crosses=[],b=ROSTER[2];
 let strokes=[];
 ctx.beginPath=()=>{strokes=[]};
 ctx.moveTo=x=>strokes.push(x);
 ctx.stroke=()=>{if(strokes.length===2)crosses.push(strokes[0])};
 const targets=[60,180].map(x=>{
  const base={x,y:100};
  return {base,b,m:{position:base,visible:true}}
 });
 const [actor,target]=targets;
 const cast={actor,target,targets,skill:b.skills[2],index:2,element:b.element,pose:moveFor(b,2)};
 const stage={floor,fg:ctx,models:targets,mode:'battle',cast,gpuFloor:true,
  hits:[],w:242,h:224,size:60,point:pos=>pos};
 effects(stage,650,.65,.625);
 assert.equal(crosses.length,0);
 // A single heal on an already healthy ally must also wait for an event.
 Object.assign(cast,{skill:b.skills[1],index:1,pose:moveFor(b,1),targets:[target]});
 effects(stage,650,.65,.625);
 assert.equal(crosses.length,0);
 stage.hits.push({r:target,type:'heal',color:'#80ffac',start:490,duration:655});
 effects(stage,650,.65,.625);
 assert(crosses.length>0&&crosses.every(x=>x>120));
 ctx.done();floor.done();
}
function checkFX(b,index,pose,root){
 let actor={m:root,b,id:b.id},skill=b.skills[index]||{type:index==='burst'?'aoe':'guard'};
 const S={active:null,targets:[],hits:[],mode:'single',floor,fg,models:[actor],w:370,h:318,size:260,point:(_,dy)=>({x:185,y:290-dy*97}),cast:{actor,target:actor,targets:[actor],pose,index,element:b.element,skill,ult:index===3||index==='burst'}};
 for(let phase of [.04,.21,.38,.49,.58,.77,.94]){
  effects(S,950*phase,.414+phase,phase);fg.done();floor.done();fxSteps++;
 }
}
for(let b of ROSTER){
 const face=readFileSync(new URL('../dist/art/faces/'+b.id+'.webp',import.meta.url));
 assert.equal(face.toString('ascii',8,12),'WEBP');images.add(face.toString('base64',10,420));
 const m=makeCreature(b);
 let tris=0;
 m.traverse(o=>{if(o.name==='cel'){
  assert(o.geometry.attributes.position.array.every(Number.isFinite));
  assert(o.geometry.attributes.normal.array.every(Number.isFinite));
  assert(o.geometry.attributes.color.array.every(Number.isFinite));
  tris+=o.geometry.index.count/3
 }});
 triangles.push(tris);
 const idle=poseKey(m,'idle',0);
 assert.equal(b.skills.length,4);let variants=new Set();
 assert.equal(previewBar(b,profile).match(/data-act="preview"/g).length,4);
 assert(beastDetail(profile,b,'level').includes('detailCanvas'));
 for(let i of [0,1,2,3,'guard','burst']){
  let pose=moveFor(b,i);assert(pose,b.name+' '+i);poses.add(pose);
  if(typeof i==='number'){n++;variants.add(pose)}
  let keys=[.11,.224,.49,.712,.89].map(p=>poseKey(m,pose,p));
  assert.equal(new Set(keys).size,keys.length);
  assert(!keys.includes(idle));
  styles.add(keys[2]);
  checkFX(b,i,pose,m)
 }
 assert.equal(variants.size,4);
 for(let pose of ['victory','hit','defeat'])assert.notEqual(poseKey(m,pose,.331),idle);
 if([0,1,2,3,4,6,43,54].includes(b.id)){
  poseKey(m,'idle',0);
  let img=snap(m);
  poseKey(m,moveFor(b,3),.473);
  let after=snap(m);assert(after.filter((c,i)=>img[i]!==c).length>712)
 }
 m.traverse(o=>o.geometry?.dispose());
}
assert.equal(n,ROSTER.length*4);assert.equal(images.size,ROSTER.length);assert.equal(poses.size,20);
for(let i=0;i<6;i++)assert.equal(talentWheel(profile,ROSTER[0],i).match(/data-act="node"/g).length,6);
for(let name of ['extra','moon','gate','moves','brand','icons'])assert(statSync(new URL('../dist/art/'+name+'.webp',import.meta.url)).size>50000);
console.log({beasts:ROSTER.length,portraits:images.size,skills:n,actions:poses.size,fxSteps,distinctPoses:styles.size,triangles:[Math.min(...triangles),Math.max(...triangles)]});


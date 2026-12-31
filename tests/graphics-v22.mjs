import assert from 'node:assert/strict';
import {gpuOptions,isSoftware,openDevice,releaseContext,recordBackend,graphicsLabel} from '../dist/graphics.mjs';
import {FrameMeter,GpuTimer,resolution,QUALITY} from '../dist/render-runtime.mjs';
import {ROSTER,getBeast} from '../dist/data.mjs';
import {makeCreature,animateCreature} from '../dist/creatures.mjs';
import {batchRig} from '../dist/gpu-rig.mjs';
import {fitRig,fitAtlas} from '../dist/duel-fit.mjs';
import {attachForm} from '../dist/awaken.mjs';

const makeGL=(adapter='ANGLE (Adreno)',privateMode=false)=>{
 let lost=false;
 return {
  RENDERER:1,isContextLost:()=>lost,
  getExtension(name){
   if(name==='WEBGL_lose_context')return {loseContext(){lost=true}};
   if(name==='WEBGL_debug_renderer_info'){
    if(privateMode)throw Error('privacy');
    return {UNMASKED_RENDERER_WEBGL:2};
   }
  },
  getParameter(key){return key===2?adapter:'WebGL2'}
 };
};
const requests=[],gl=makeGL();
const canvas={getContext:(kind,attributes)=>{
 requests.push([kind,attributes]);return attributes.antialias?null:gl;
}};
const device=openDevice(canvas);
assert.equal(device.gl,gl);assert.equal(device.canvas,canvas);
assert.equal(device.adapter,'ANGLE (Adreno)');
assert.equal(requests.length,2);
assert.deepEqual(requests.map(([,v])=>v.antialias),[true,false]);
for(const [kind,v] of requests){
 assert.equal(kind,'webgl2');
 assert.equal(v.powerPreference,'high-performance');
 assert.equal(v.failIfMajorPerformanceCaveat,true);
 assert.equal(v.preserveDrawingBuffer,false);
}
assert(Object.isFrozen(gpuOptions));
releaseContext(gl);releaseContext(gl);
assert.equal(gl.isContextLost(),true);
assert.equal(openDevice({getContext:()=>gl}).reason,'lost');
assert.equal(openDevice({getContext:()=>null}).reason,'unavailable');
assert.equal(openDevice({getContext(){throw Error()}}).reason,'unavailable');
assert(openDevice({getContext:()=>makeGL('',true)}).gl);
for(const renderer of ['SwiftShader Device','ANGLE (Microsoft Basic Render Driver)','Mesa llvmpipe','softpipe',
 'lavapipe','Software Rasterizer','Software adapter','WARP D3D11','Apple Software Renderer','Mesa swrast']){
 const ctx=makeGL(renderer),res=openDevice({getContext:()=>ctx});
 assert(isSoftware(renderer));
 assert.equal(res.reason,'software');assert.equal(res.gl,undefined);
 assert(ctx.isContextLost());
}
for(const renderer of ['Adreno (TM) 720','Mali-G68','NVIDIA GeForce','AMD Radeon','Apple M2','Mesa Intel Iris Xe']){
 assert.equal(isSoftware(renderer),false);
}
const host={dataset:{}},storage=new Map();
globalThis.sessionStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
recordBackend(host,'duel','three-webgl2',device);
assert.equal(host.dataset.backend,'three-webgl2');
assert.match(graphicsLabel('duel',true),/Adreno/);
assert.doesNotMatch([...storage.values()].join(''),/Adreno/);
recordBackend(host,'duel','sprite-atlas',{reason:'lost'});
assert.match(graphicsLabel('duel'),/видеодрайвером/);
delete globalThis.sessionStorage;

const d=new FrameMeter();
d.push(0,0,null);
for(let i=1;i<=200;i++)d.push(i*16.667,i>193?31:4,3);
assert.deepEqual(d.stats(),{fps:60,frameP50:16.67,frameP95:16.67,cpuMs:5.58,p95Ms:31,gpuMs:3,gpuP95:3,samples:120});
d.pause();d.push(80000,10,null);assert.equal(d.stats().fps,60);
d.reset();assert.equal(d.stats().gpuMs,null);
const ext={TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2};
let disjoint=false,ready=false,created=0,ended=0;
const deleted=[];
const timer=new GpuTimer({...makeGL(),
 getExtension:()=>ext,
 QUERY_RESULT_AVAILABLE:3,QUERY_RESULT:4,
 createQuery:()=>++created,
 beginQuery(mode){assert.equal(mode,1)},
 endQuery(){ended++},
 getParameter(v){assert.equal(v,2);return disjoint},
 getQueryParameter(q,v){return v===3?ready:5250000},
 deleteQuery(q){deleted.push(q)}
});
for(let i=0;i<8;i++){timer.begin();timer.end()}
assert.equal(timer.sample(),null);assert.equal(created,4);
ready=true;assert.equal(timer.sample(),5.25);
disjoint=true;assert.equal(timer.sample(),null);
assert.deepEqual(deleted,[1,2,3,4]);assert.equal(ended,4);
timer.begin();timer.dispose();assert.equal(ended,5);
const none=new GpuTimer({getExtension(){throw Error()}});
none.begin();none.end();assert.equal(none.sample(),null);
for(const quality of Object.keys(QUALITY))for(const [w,h] of [[320,568],[768,1024],[390,844],[7680,4320]]){
 const r=resolution(w,h,3,quality);
 assert(r.w*r.h<QUALITY[quality].pixels+3000);
 assert(r.w>=1&&r.h>=1);
}
for(const {id} of ROSTER){
 assert(!/NaN|undefined|Infinity/.test(fitAtlas(id)));
 for(const pos of [0,1])for(const w of [67,92,159]){
  const pose=fitRig({hero:id,pos},{x:w/2,y:w/2,w,h:w});
  assert(pose.scale>0&&pose.x>0&&pose.x<w&&pose.y>0&&pose.y<w);
  assert.equal(pos?-.32:.32,pose.angle);
 }
}
for(const id of [0,1]){
 const model=batchRig(makeCreature(getBeast(id),{lod:0})),r=model.userData.rig;
 const form=attachForm(model),parts=[];
 model.traverse(o=>{if(o.name==='ember-tail'||o.name==='stone-plate')parts.push(o)});
 assert.equal(parts.length,id?2:6);
 const geometry=new Set();
 for(const visible of [true,false,true,false]){
  form(visible,3);animateCreature(model,3,{pose:'idle'});model.updateMatrixWorld(true);
  for(const p of parts){
   assert.equal(p.visible,visible);
   assert(id?r.mantle.includes(p.parent):p.parent===r.waist);
   p.traverse(o=>{
    if(!o.geometry)return;
    geometry.add(o.geometry);
    assert(o.geometry.attributes.position.array.every(Number.isFinite));
    assert(o.matrixWorld.elements.every(Number.isFinite));
   });
  }
 }
 assert(geometry.size>=parts.length);
 model.userData.skeleton.dispose();
}
console.log('WebGL2 preference, fallback, private adapter, asynchronous GPU timer, all 20 fits and both articulated forms OK');

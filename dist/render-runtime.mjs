import {openDevice,releaseContext} from './graphics.mjs';
import {frameFor,periodFor} from './cast.mjs';
import {T} from './sculpt.mjs';
export const QUALITY={low:{pixels:310000,dpr:1,fx:.70,fps:30,lod:-1},balanced:{pixels:650000,dpr:1.35,fx:.85,fps:60,lod:0},high:{pixels:1300000,dpr:1.75,fx:1,fps:60,lod:1}};
const scaleFor=(w,h,cap,dpr)=>Math.min(dpr,Math.sqrt(cap/(w*h)));
export function resolution(w,h,dpr,quality,sprite=false){
 const q=QUALITY[quality]||QUALITY.balanced;
 const factor=sprite?scaleFor(w,h,860000,Math.min(dpr,1.65)):scaleFor(w,h,q.pixels,Math.min(dpr,q.dpr));
 return {w:Math.max(1,Math.round(w*factor)),h:Math.max(1,Math.round(h*factor)),fx:sprite?.73:Math.min(q.fx,factor)}
}
export function gpuRenderer(device=openDevice()){
 const {gl,canvas}=device;
 if(!gl)return null;
 try{
  const out=new T.WebGLRenderer({canvas,context:gl,alpha:true,powerPreference:'high-performance'});
  out.setPixelRatio(1);
  out.setClearColor(0,0);out.sortObjects=true;
  return out;
 }catch{
  device.reason='renderer';releaseContext(gl);return null;
 }
}
const atlasCache=new Map(),W=112,H=132;
// Allow space for the duelist's blade, the staff and the long scarf in every
// animation. Compensate for these camera bounds when projecting a frame.
export function atlasBounds(id){
 if(id===55)return {x:2.824,y:2.423};
 if(id===28)return {x:3.194,y:3.016};
 if(id>=4)return {x:frameFor(id)===0?2.61:2.31,y:id===51?2.54:2.423};
 const y=id===2?2.31:2.18;
 return {x:id===0?2.433:id===1||id===3?1.965:y*W/H,y};
}
// Keep only two large transfers active, letting a new attack jump ahead of
// idle poses. Ignore queued views evicted from the eight-direction LRU.
const strips=[];
let inFlight=0;
function pump(){
 while(inFlight<2&&strips.length){
  const {key,atlas,img,url}=strips.shift();
  if(atlasCache.get(key)!==atlas)continue;
  inFlight++;
  img.onload=img.onerror=()=>{
   img.onload=img.onerror=null;
   inFlight--;pump();
  };
  img.src=url;
 }
}
function queueStrip(key,atlas,acting){
 const img=acting?atlas.image:atlas.stance;
 const url='./art/'+(acting?'rigframes/':'stances/')+key+'.webp';
 const item={key,atlas,img,url};
 if(acting)strips.unshift(item);else strips.push(item);
 pump();
}
function loadAtlas(id,dir=0,acting=false){
 const key=String(id)+(dir?'-'+dir:'');
 let a=atlasCache.get(key);
 if(a)atlasCache.delete(key);
 else{
  a={image:new Image(),stance:new Image(),portrait:new Image()};
  a.stance.decoding=a.image.decoding=a.portrait.decoding='async';
  a.portrait.src='./art/faces/'+id+'.webp';
 }
 atlasCache.set(key,a);if(atlasCache.size>8)atlasCache.delete(atlasCache.keys().next().value);
 if(!a.restQueued){a.restQueued=true;queueStrip(key,a,false)}
 if(!a.actionQueued&&(acting||a.stance.src&&a.stance.complete&&!a.stance.naturalWidth)){
  a.actionQueued=true;queueStrip(key,a,true);
 }
 return a;
}
export class SpriteRenderer{
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d',{alpha:true});this.info={render:{calls:0,triangles:0}}}
 setSize(w,h){if(this.domElement.width!==w)this.domElement.width=w;if(this.domElement.height!==h)this.domElement.height=h}
 renderStage(S,t){
  const c=this.ctx,canvas=this.domElement,scale=canvas.width/S.w;
  c.setTransform(scale,0,0,canvas.height/S.h,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';c.clearRect(0,0,S.w,S.h);
  const items=S.models.filter(r=>r.m.visible).map(r=>({r,p:S.point(r.m.position),top:S.point(r.m.position,1)})).sort((a,b)=>a.p.y-b.p.y);
  this.info.render.calls=0;
  for(let {r,p,top} of items){
   const {x:rx,y:ry}=atlasBounds(r.b.id);
   const h=Math.abs(p.y-top.y)*2*ry/.906*(r.m.scale.x/r.scale),w=h*rx/ry;
   if(!(h>0&&w>0))continue;
   const a=Math.atan2(Math.sin(r.m.rotation.y),Math.cos(r.m.rotation.y)),n=Math.abs(a),dir=n<Math.PI/4?0:n<Math.PI*.75?1:2;
   let key=r.pose==='defeat'||r.dead?'defeat':r.pose==='hit'?'hit':r.pose==='victory'?'victory':r.pose?r.atlasKey:'idle';
   let row=key==='idle'?0:typeof key==='number'?key+1:({guard:5,burst:6,hit:7,defeat:8,victory:9})[key]??0;
   const frames=16;
   const hz=frames/periodFor(r.b.id);
   const frame=row===0?Math.floor((t*hz+r.b.id*.35)%frames):Math.round(Math.min(1,Math.max(0,r.phase||0))*(frames-1));
   const atlas=loadAtlas(r.b.id,dir,row!==0);
   if(atlas.stance.naturalWidth||atlas.image.naturalWidth)r.atlas=atlas;
   const rec=r.atlas||atlas,rest=rec.stance.naturalWidth&&(!row||!rec.image.naturalWidth);
   const img=rest?rec.stance:rec.image;
   c.save();c.translate(p.x,p.y);if(a<0)c.scale(-1,1);
   if(img.complete&&img.naturalWidth){
    const factor=rest?2:1;
    c.drawImage(img,frame*W*factor,rest?0:row*H,W*factor,H*factor,-w*.5,-h*(.5+.5982/ry),w,h);
    this.info.render.calls++;
   }else if(rec.portrait.naturalWidth){
    const s=h*.55;
    c.beginPath();c.arc(0,-s*.55,s*.48,0,Math.PI*2);c.clip();c.drawImage(rec.portrait,-s*.5,-s,s,s);
    this.info.render.calls++;
   }
   c.restore()
  }
 }
 dispose(){this.ctx.clearRect(0,0,this.domElement.width,this.domElement.height);this.domElement.width=1;this.domElement.height=1}
}
export function makeShadowTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const c=canvas.getContext('2d'),g=c.createRadialGradient(32,32,1,32,32,32);
 g.addColorStop(0,'rgba(24,16,40,.75)');g.addColorStop(.42,'rgba(24,16,40,.55)');g.addColorStop(1,'rgba(24,16,40,0)');c.fillStyle=g;c.fillRect(0,0,64,64);
 return new T.CanvasTexture(canvas)
}
const round=x=>Math.round(x*100)/100;
function times(samples){
 const sorted=[...samples].sort((a,b)=>a-b);
 const percentile=p=>round(sorted[Math.max(0,Math.ceil(sorted.length*p)-1)]||0);
 return {avg:round(sorted.reduce((sum,n)=>sum+n,0)/(sorted.length||1)),p50:percentile(.5),p95:percentile(.95)};
}
export class FrameMeter{
 constructor(){this.reset()}
 reset(){this.samples=[];this.gpu=[];this.prev=null}
 pause(){this.prev=null}
 push(now,cpu,gpu){
  const dt=now-this.prev;
  if(this.prev!==null&&dt>0&&Number.isFinite(cpu)){
   this.onSample?.(dt,cpu,gpu);
   this.samples.push([dt,cpu]);
   if(this.samples.length>120)this.samples.shift();
  }
  this.prev=now;
  if(Number.isFinite(gpu)&&gpu>=0){this.gpu.push(gpu);if(this.gpu.length>60)this.gpu.shift()}
 }
 stats(){
  const frames=times(this.samples.map(v=>v[0])),cpu=times(this.samples.map(v=>v[1])),gpu=times(this.gpu);
  return {fps:frames.avg?Math.round(10000/frames.avg)/10:0,frameP50:frames.p50,frameP95:frames.p95,
   cpuMs:cpu.avg,p95Ms:cpu.p95,gpuMs:this.gpu.length?gpu.avg:null,gpuP95:this.gpu.length?gpu.p95:null,
   samples:this.samples.length};
 }
}
export function meterText(backend,d){
 const name=backend==='three-webgl2'?'WebGL2':backend==='cpu-model'?'3D · ЦП':'2D резерв';
 return name+' · '+d.fps+' FPS · CPU '+d.cpuMs+' мс'+(d.gpuMs!==null?' · GPU '+d.gpuMs+' мс':'');
}
// Never stall waiting for the driver. A disjoint clock invalidates all pending samples.
export class GpuTimer{
 constructor(gl){
  this.gl=gl;this.pending=[];this.current=null;
  try{this.ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')}catch{this.ext=null}
 }
 begin(){
  if(!this.ext||this.current||this.pending.length>=4||this.gl.isContextLost())return;
  const q=this.gl.createQuery();if(!q)return;
  this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT,q);this.current=q;
 }
 end(){
  if(!this.current)return;
  if(!this.gl.isContextLost()){
   this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
   this.pending.push(this.current);
  }
  this.current=null;
 }
 sample(){
  const {gl,ext,pending}=this;
  if(!ext||!pending.length||gl.isContextLost())return null;
  if(gl.getParameter(ext.GPU_DISJOINT_EXT)){this.dispose();return null}
  if(!gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE))return null;
  const q=pending.shift(),ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;
  gl.deleteQuery(q);return ms;
 }
 dispose(){
  this.end();
  if(!this.gl.isContextLost())for(const q of this.pending)this.gl.deleteQuery(q);
  this.pending.length=0;
 }
}

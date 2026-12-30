import {frameFor,periodFor} from './cast.mjs';
import {T} from './sculpt.mjs';
export const QUALITY={low:{pixels:310000,dpr:1,fx:.70,fps:30,lod:-1},balanced:{pixels:650000,dpr:1.35,fx:.85,fps:60,lod:0},high:{pixels:1300000,dpr:1.75,fx:1,fps:60,lod:1}};
const scaleFor=(w,h,cap,dpr)=>Math.min(dpr,Math.sqrt(cap/(w*h)));
export function resolution(w,h,dpr,quality,sprite=false){
 const q=QUALITY[quality]||QUALITY.balanced;
 const factor=sprite?scaleFor(w,h,860000,Math.min(dpr,1.65)):Math.max(.45,scaleFor(w,h,q.pixels,Math.min(dpr,q.dpr)));
 return {w:Math.max(1,Math.round(w*factor)),h:Math.max(1,Math.round(h*factor)),fx:sprite?.73:Math.min(q.fx,factor)}
}
export function gpuRenderer(){
 const canvas=document.createElement('canvas');
 try{
  // Reject software WebGL (SwiftShader or equivalent) instead of silently running
  // a heavy software 3D pipeline on a smartphone.
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance',failIfMajorPerformanceCaveat:true,depth:true,stencil:false,preserveDrawingBuffer:false});
  if(!gl)return null;
  let debug=gl.getExtension('WEBGL_debug_renderer_info');
  let renderer=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'';
  if(/swiftshader|llvmpipe|software renderer|softpipe/i.test(renderer)){gl.getExtension('WEBGL_lose_context')?.loseContext();return null}
  const out=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true,powerPreference:'high-performance'});out.setPixelRatio(1);
  out.setClearColor(0,0);out.sortObjects=true;
  return out
 }catch{return null}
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
export class FrameMeter{
 constructor(){this.reset()}
 reset(){this.samples=[];this.gpu=[];this.prev=0;this.ms=0;this.dt=0;this.lastMetric=0}
 push(now,cpu,gpu){if(this.prev&&now-this.prev<1000){this.dt+=now-this.prev;this.ms+=cpu;this.samples.push([now-this.prev,cpu]);if(this.samples.length>90)this.samples.shift()}this.prev=now;if(Number.isFinite(gpu)){this.gpu.push(gpu);if(this.gpu.length>40)this.gpu.shift()}}
 stats(){let n=this.samples.length,avg=i=>n?this.samples.reduce((a,x)=>a+x[i],0)/n:0,dt=avg(0),sort=this.samples.map(v=>v[1]).sort((a,b)=>a-b);return {fps:dt?Math.round(1000/dt*10)/10:0,cpuMs:Math.round(avg(1)*100)/100,p95Ms:sort.length?Math.round(sort[Math.floor((sort.length-1)*.95)]*100)/100:0,gpuMs:this.gpu.length?Math.round(this.gpu.reduce((a,b)=>a+b,0)/this.gpu.length*100)/100:null,samples:n}}
}
// Non-blocking GPU timer: never read a query until the driver marks it ready.
export class GpuTimer{
 constructor(gl){this.gl=gl;this.ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');this.pending=[];this.current=null}
 begin(){if(!this.ext||this.current||this.pending.length>3)return;let q=this.gl.createQuery();if(!q)return;this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT,q);this.current=q}
 end(){if(!this.current)return;this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);this.pending.push(this.current);this.current=null}
 sample(){let gl=this.gl,ext=this.ext;if(!ext||!this.pending.length)return null;let q=this.pending[0];if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))return null;this.pending.shift();let ms=gl.getParameter(ext.GPU_DISJOINT_EXT)?null:gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q);return ms}
 dispose(){if(this.current)this.end();for(let q of this.pending)this.gl.deleteQuery(q);this.pending=[]}
}

// One transparent WebGL2 scene per view. DOM controls stay usable while rigs
// are built, on slow downloads and after context loss. Coordinates are CSS pixels.
import {T,makeCreature,animateCreature} from './creatures.mjs';
import {batchRig} from './gpu-rig.mjs';
import {gpuRenderer,FrameMeter,GpuTimer,QUALITY,resolution} from './render-runtime.mjs';
import {lightHeroes} from './lighting.mjs';
import {releaseContext,recordBackend} from './graphics.mjs';
import {getBeast} from './data.mjs';
import {attachForm} from './awaken.mjs';

function disposeRig(root){
 root.removeFromParent();
 const geometries=new Set();
 root.traverse(o=>{if(o.geometry)geometries.add(o.geometry)});
 for(const geometry of geometries)geometry.dispose();
 root.userData.skeleton.dispose();
}
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const signature=unit=>[unit.hero,unit.style||'classic'].join('/');
export class RigScene{
 constructor(host,place,device,settings,{pose,measure,failed,ready}){
  this.host=host;this.place=place;this.device=device;
  this.pose=pose;this.measure=measure;this.failed=failed;this.ready=ready;
  this.rigs=new Map();this.units=new Map();
  this.renderer=gpuRenderer(device);
  if(!this.renderer)throw Error('WebGL2');
  this.scene=new T.Scene();
  this.camera=new T.OrthographicCamera(0,1,1,0,.1,5000);
  this.camera.position.z=2500;
  this.auto=!Object.hasOwn(QUALITY,settings.quality);
  this.quality=this.auto?'balanced':settings.quality;
  this.monitor=settings.monitor===true;
  this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  this.meter=new FrameMeter();
  this.timer=new GpuTimer(device.gl);
  this.origin=null;this.next=this.checked=0;
  this.onLoss=e=>{e.preventDefault();this.fail('lost')};
  const {canvas}=device;
  canvas.className='live-rigs';canvas.setAttribute('aria-hidden','true');
  canvas.addEventListener('webglcontextlost',this.onLoss);
  this.renderer.debug.onShaderError=()=>{this.failedShader=true};
  this.observer=new ResizeObserver(()=>this.resize());
  this.observer.observe(host);host.append(canvas);
  this.loop=this.loop.bind(this);
  this.resize();
 }
 resize(){
  if(this.disposed)return;
  const w=this.host.clientWidth,h=this.host.clientHeight;
  if(!w||!h)return;
  this.width=w;this.height=h;
  const size=resolution(w,h,Math.max(1.25,window.devicePixelRatio||1),this.quality);
  const {canvas}=this.device;
  if(canvas.width!==size.w||canvas.height!==size.h)this.renderer.setSize(size.w,size.h,false);
  this.camera.right=w;this.camera.top=h;this.camera.updateProjectionMatrix();
  this.host.dataset.quality=this.quality;
  this.invalidate();
 }
 invalidate(){
  if(this.disposed)return;
  this.dirty=true;
  if(!this.raf)this.raf=requestAnimationFrame(this.loop);
 }
 get paused(){return this.pausedAt!=null}
 set paused(value){
  if(this.disposed||this.paused===!!value)return;
  this.meter.pause();
  if(value){
   this.pausedAt=performance.now();
   cancelAnimationFrame(this.raf);this.raf=null;
  }else{
   if(this.origin!==null)this.origin+=performance.now()-this.pausedAt;
   this.pausedAt=null;this.invalidate();
  }
 }
 setUnits(entries){
  if(this.disposed)return;
  this.units=new Map(entries.map(u=>[u.id,u]));
  for(const [id,item] of this.rigs){
   const u=this.units.get(id);
   if(u&&item.key===signature(u))continue;
   disposeRig(item.model);this.rigs.delete(id);
  }
  this.invalidate();
  if(!this.units.size||this.rigs.size!==this.units.size){
   this.visible=false;this.host.classList.remove('has-rigs');
   if(this.units.size&&!this.building)this.build().catch(error=>{
    if(!this.disposed){console.warn('3D models unavailable',error);this.fail('renderer')}
   });
  }
 }
 async build(){
  this.building=true;
  const active=()=>!this.disposed;
  while(active()&&this.rigs.size<this.units.size){
   const pending=[...this.units.values()].filter(u=>!this.rigs.has(u.id));
   await lightHeroes(pending.map(u=>u.hero),active);
   for(const u of pending){
    // Build at most one fighter per frame. A replay, new opponent or outfit
    // change during loading cannot add a stale model to a different cell.
    await nextFrame();
    if(!active())return;
    if(!this.units.has(u.id)||signature(this.units.get(u.id))!==signature(u))continue;
    const city=this.place==='city';
    const lod=city?(this.quality==='low'?0:2):QUALITY[this.quality].lod;
    const model=batchRig(makeCreature(getBeast(u.hero),{lod,style:u.style}),{outline:city&&lod>0});
    this.scene.add(model);
    this.rigs.set(u.id,{key:signature(u),model,scale:model.scale.x});
   }
  }
  this.building=false;this.meter.reset();this.invalidate();
 }
 render(now){
  if(this.dirty){this.dirty=false;this.measure()}
  this.origin??=now;
  const t=this.reduced?0:(now-this.origin)*.001;
  for(const [id,item] of this.rigs){
   const model=item.model,u=this.units.get(id),pose=this.pose(u,now,t);
   model.visible=!!pose;
   if(!pose)continue;
   const {x,y,z=0,scale,angle,tilt=.12,roll=0}=pose;
   model.position.set(x,this.height-y,z);
   model.scale.setScalar(scale*item.scale);
   model.rotation.set(tilt,angle,roll,'XYZ');
   animateCreature(model,t+id*.43,pose);
   if(pose.look){
    const {head,gaze}=model.userData.rig;
    head.rotation.y+=pose.look.x*.29;head.rotation.x+=pose.look.y*.14;
    for(const eye of gaze){eye.position.x+=pose.look.x*.016;eye.position.y-=pose.look.y*.011}
   }
   if(pose.form&&!item.form)item.form=attachForm(model);
   item.form?.(!!pose.form,t);
  }
  if(this.monitor||this.auto&&this.quality!=='low')this.timer.begin();
  this.renderer.render(this.scene,this.camera);
  this.timer.end();
  if(this.failedShader)throw Error('Shader error');
  if(!this.visible){
   this.visible=true;
   this.host.classList.add('has-rigs');
   recordBackend(this.host,this.place,'three-webgl2',this.device);
   this.ready?.();
  }
 }
 loop(now){
  this.raf=null;
  if(this.disposed)return;
  if(!this.width||this.rigs.size!==this.units.size||!this.units.size)return;
  if(document.hidden||this.paused){
   this.meter.pause();
   return;
  }
  if(this.dirty||now>=this.next-1){
   const start=performance.now();
   try{
    if(this.device.gl.isContextLost())return this.fail('lost');
    this.render(now);
    this.meter.push(now,performance.now()-start,this.timer.sample());
   }catch(error){console.warn('3D rendering stopped',error);this.fail('renderer');return}
   const fps=QUALITY[this.quality].fps;
   this.next=now+1000/fps-.75;
   if(this.auto&&this.quality!=='low'&&this.meter.samples.length>=45&&now-this.checked>2200){
    this.checked=now;
    const d=this.meter.stats();
    if(d.fps<43||d.gpuMs>20||d.cpuMs>20){
     this.quality='low';this.resize();this.meter.reset();
    }
   }
  }
  if(!this.reduced&&!this.raf)this.raf=requestAnimationFrame(this.loop);
 }
 diagnostics(){
  const {calls,triangles}=this.renderer.info.render;
  return {backend:'three-webgl2',quality:this.quality,models:this.rigs.size,drawCalls:calls,triangles,...this.meter.stats()};
 }
 fail(reason){
  if(this.disposed)return;
  this.dispose();
  this.failed(reason);
 }
 dispose(){
  if(this.disposed)return;
  this.disposed=true;cancelAnimationFrame(this.raf);this.observer.disconnect();
  const {canvas,gl}=this.device;
  canvas.removeEventListener('webglcontextlost',this.onLoss);
  this.timer.dispose();
  for(const {model} of this.rigs.values())disposeRig(model);
  this.rigs.clear();this.units.clear();
  this.renderer.dispose();releaseContext(gl);canvas.remove();
  this.host.classList.remove('has-rigs');
 }
}

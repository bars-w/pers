import {shiftPoses} from './timeline.mjs';
import {openDevice,recordBackend,releaseContext} from './graphics.mjs';
import {T,makeCreature,animateCreature} from './creatures.mjs';
import {frameFor,angleFor} from './cast.mjs';
import {booth} from './booth.mjs';
import {raster} from './software.mjs';
import {batchRig} from './gpu-rig.mjs';
import {gpuRenderer,SpriteRenderer,QUALITY,resolution,FrameMeter,GpuTimer,meterText,makeShadowTexture} from './render-runtime.mjs';
import {melee,moveFor} from './motion.mjs';
import {capturePose,crossfade} from './choreography.mjs';
import {stride,approach,parry} from './footwork.mjs';
import {relics} from './relics.mjs';
import {effects} from './effects.mjs';
import {courtyard} from './scenery.mjs';
export const portrait=b=>'./art/faces/'+b.id+'.webp',cachedPortrait=id=>'./art/faces/'+Number(id)+'.webp';
const clamp=v=>Math.min(1,Math.max(0,v)),ease=t=>clamp(t)**2*(3-2*clamp(t)),PI=Math.PI;
const courtScale={4:.702,6:.89,7:.819,14:.847,17:.79,20:.879,28:.704,33:.729,36:.815,40:.703,51:.841,54:.719,55:.778};
const v=(...args)=>new T.Vector3(...args);
function layer(host,cls){let can=document.createElement('canvas');can.className=cls;host.append(can);return can.getContext('2d')}
function disposeTree(node){const gs=new Set(),sk=new Set(),ms=new Set();node.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.userData.skeleton)sk.add(o.userData.skeleton);if(o.material?.isMeshBasicMaterial)ms.add(o.material)});for(const g of gs)g.dispose();for(const k of sk)k.dispose();for(const m of ms)m.dispose();node.clear()}
export class Stage{
 constructor(host,{quality='auto',monitor=false,forceSprites=false}={}){
  this.reduced=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;this.host=host;this.scene=new T.Scene();this.world=new T.Group();this.units=new T.Group();
  this.camera=new T.PerspectiveCamera(26,1,.1,220);
  this.shadows=new T.Group();this.scene.add(this.world,this.units,this.shadows);
  this.requestedQuality=Object.hasOwn(QUALITY,quality)?quality:'auto';this.quality=this.requestedQuality==='auto'?'balanced':this.requestedQuality;this.meter=new FrameMeter();this.monitor=monitor;this.fxQuality=1;
  this.device=forceSprites?{reason:'forced'}:openDevice();
  this.terrain=layer(host,'terrain-art');this.floor=layer(host,'floor-fx');this.renderer=gpuRenderer(this.device)||new SpriteRenderer();this.soft=this.renderer instanceof SpriteRenderer;this.backend=this.soft?'sprite-atlas':'three-webgl2';
  if(this.soft)this.quality='low';else{this.gpuTimer=new GpuTimer(this.renderer.getContext());this.shadowTexture=makeShadowTexture()}
  this.host.dataset.backend=this.backend;this.host.dataset.quality=this.quality;
  if(!this.soft)this.renderer.debug.onShaderError=()=>{this.failedShader=true};
  this.renderer.domElement.className='actors';host.append(this.renderer.domElement);
  this.fg=layer(host,'spell-fx');
  if(!this.soft){this.floor.canvas.style.display='none';this.terrain.canvas.style.display='none';this.gpuFloor=true}
  if(monitor){this.monitorEl=document.createElement('div');this.monitorEl.className='performance-monitor';host.append(this.monitorEl)}
  this.models=[];this.labels=[];this.hits=[];this.targets=[];this.mode='single';this.start=performance.now();this.last=0;this.next=0;
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);
  if(typeof IntersectionObserver!=='undefined'){this.visible=true;this.intersection=new IntersectionObserver(entries=>{this.visible=entries[0]?.isIntersecting??true});this.intersection.observe(host)}
  let canvas=this.renderer.domElement;this.inputAbort=new AbortController();let listener={signal:this.inputAbort.signal};
  host.addEventListener('pointerdown',e=>{this.dragX=e.clientX;try{host.setPointerCapture?.(e.pointerId)}catch{}},listener);
  host.addEventListener('pointermove',e=>{if(this.mode==='single'&&this.dragX!=null&&this.models[0]){this.models[0].rot+=(e.clientX-this.dragX)*.013;this.dragX=e.clientX}},listener);
  host.addEventListener('pointercancel',()=>this.dragX=null,listener);
  host.addEventListener('pointerup',e=>{this.dragX=null;if(this.mode!=='battle'||!this.onPick)return;
   let rect=host.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,hit=null,best=Infinity;
   for(let rec of this.models){if(rec.u.hp<=0)continue;let p=this.point(rec.m.position,1.15),d=Math.hypot((p.x-x)*1.23,p.y-y);if(d<this.size*.72&&d<best){best=d;hit=rec.id}}
   if(hit)this.onPick(hit);
  },listener);
  if(!this.soft)canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.switchToSprites('lost')},listener);
  this.loop=this.loop.bind(this);this.raf=requestAnimationFrame(this.loop)
 }
 point(p,dy=0){let a=(this.scratch??=v()).copy(p);a.y+=dy;a.project(this.camera);return {x:(.5+a.x*.5)*this.w,y:(.5-a.y*.5)*this.h}}
 ground(x,y){
  let start=this.camera.position,d=v(2*x-1,1-y*2,.4).unproject(this.camera).sub(start);
  return start.clone().addScaledVector(d,-start.y/d.y)
 }
 resize(){
  let w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;
  if(this.w===w&&this.h===h&&this.layoutMode===this.mode&&!this.forceResize)return;this.layoutMode=this.mode;this.forceResize=false;
  this.w=w;this.h=h;let a=w/h;this.portrait=a<1.17;this.host.closest('.battle-stage')?.classList.toggle('portrait-field',this.portrait);
  this.applyResolution();
  let c=this.camera;c.aspect=a;
  if(this.mode==='battle'){
   let span=this.portrait?Math.max(9.3,9.28/a):Math.max(10.65,14.4/a);
   this.size=2.64*h/span;this.span=span;
   c.fov=17;let d=span/(2*Math.tan(PI*c.fov/360)),angle=this.portrait?.467:.552;
   c.position.set(0,d*Math.sin(angle),d*Math.cos(angle));c.lookAt(0,0,0);c.updateProjectionMatrix();c.updateMatrixWorld();
   for(let r of this.models){
    let {side,slot}=r.u,own=!side,x,y;
    if(this.portrait){x=(slot-1.5)*(own?.218:.213)+.5;y=(own?.827:.41)+(slot===1||slot===2?.014:0);r.rot=(own?PI:0)+(slot-1.5)*(own?.156:-.176)}
    else {x=.5+(own?-1:1)*((slot%2===0?.139:.30)*Math.min(1,2.1/a));y=slot<2?.865:.486;r.rot=(own?1.13:-1.13)+(slot<2?(own?.89:-.89):0)}
    // Give each outstretched wing or weapon room in a four-across formation.
    r.fit=this.portrait?(courtScale[r.b.id]??.943):1;
    r.m.scale.setScalar(r.scale*r.fit);
    r.base.copy(this.ground(x,y));r.m.position.copy(r.base)
   }
   this.host.style.setProperty('--bg-width',Math.max(w,h*1.14)+'px');
   this.buildFloor();
  }else{
   this.size=h*.84;c.fov=25;
   this.turn=null;
   this.fitSingle(0);
  }
  this.rest=c.position.clone();this.fov=c.fov;this.labelsDirty=true;
 }
 fitSingle(now){
  const r=this.models[0],c=this.camera;
  if(!r)return;
  const phase=r.pose?clamp((now-r.start)/r.duration):0;
  if(this.turn===r.rot&&this.viewPhase===phase&&this.viewPose===r.pose)return;
  this.turn=r.rot;this.viewPhase=phase;this.viewPose=r.pose;
  const {center,distance}=booth(r.b.id,c.aspect,r.rot,r.style,r.pose,phase);
  c.position.set(0,center+.527,distance);c.lookAt(0,center,0);
  c.updateProjectionMatrix();c.updateMatrixWorld();
 }
 buildFloor(){
  disposeTree(this.world);const court=courtyard(this,this.accent);this.world.add(court);this.lanterns=court.userData.lanterns;this.terrainDirty=true;
 }
 applyResolution(){
  if(!this.w||!this.h)return;
  const r=resolution(this.w,this.h,globalThis.devicePixelRatio||1,this.quality,this.soft);
  if(this.cpuPreview){
   const f=Math.min(1.5,Math.sqrt(235000/(r.w*r.h)));
   this.renderer.setSize(Math.round(r.w*f),Math.round(r.h*f));
  }else this.renderer.setSize(r.w,r.h,false);
  let d=Math.max(.5,r.fx);
  this.fxQuality=d;
  for(let ctx of [this.floor,this.fg]){const w=Math.round(this.w*d),h=Math.round(this.h*d);if(ctx.canvas.width!==w||ctx.canvas.height!==h){ctx.canvas.width=w;ctx.canvas.height=h}ctx.setTransform(w/this.w,0,0,h/this.h,0,0)}
  this.host.dataset.quality=this.quality;
  if(this.soft)this.terrainDirty=true;
 }
 renderCourt(){
  if(!this.soft)return;
  // Supersample the static floor only on resize. Smooth thin tile seams.
  const w=Math.min(1440,Math.max(1,Math.round(this.w*2)),Math.max(1,Math.floor(Math.sqrt(1800000*this.w/this.h)))),h=Math.max(1,Math.round(this.h*w/this.w));
  const c=this.terrain;c.canvas.width=w;c.canvas.height=h;const frame=c.createImageData(w,h);
  raster([this.world],this.camera,w,h,new Uint32Array(frame.data.buffer),new Float32Array(w*h));c.putImageData(frame,0,0);
  this.terrainDirty=false;
 }
 create(b,u){
  let m,atlas;const style=u?.style??this.style??'classic';
  if(this.soft&&this.mode==='single'){
   m=makeCreature(b,{lod:0,style});this.cpuPreview=true;
   this.host.dataset.backend=this.backend='cpu-model';
  }else if(this.soft){m=new T.Group();m.userData.rig={};}
  else{m=batchRig(makeCreature(b,{style,detail:this.mode==='single',lod:this.mode==='single'?(this.quality==='low'?0:2):QUALITY[this.quality].lod}),{outline:this.mode==='single'&&this.quality!=='low'});}
  let rec={m,b,u,style,id:u?u.id:b.id,rot:this.mode==='single'?(b.id===0?.89:angleFor(b.id)):-.37,scale:m.scale.x,base:v(),pose:null,atlas,phase:0};
  this.units.add(m);this.models.push(rec);
  if(!this.soft){
   const shadow=new T.Mesh(new T.PlaneGeometry(2.1,2.1),new T.MeshBasicMaterial({map:this.shadowTexture,transparent:true,depthWrite:false,opacity:.85}));shadow.rotation.x=-PI/2;shadow.renderOrder=2;
   const ring=new T.Mesh(new T.RingGeometry(.87,.91,40),new T.MeshBasicMaterial({color:0xffdc66,transparent:true,depthWrite:false,opacity:.9}));ring.rotation.x=-PI/2;ring.renderOrder=3;this.shadows.add(shadow,ring);rec.shadow=shadow;rec.ring=ring;
  }return rec
 }
 switchToSprites(reason='lost'){
  if(this.soft||this.disposed)return;
  this.gpuTimer?.dispose();this.gpuTimer=null;disposeTree(this.shadows);this.shadowTexture?.dispose();this.renderer.domElement.remove();this.renderer.dispose();releaseContext(this.device.gl);this.device={reason};const old=this.models.slice();disposeTree(this.units);
  this.renderer=new SpriteRenderer();this.renderer.domElement.className='actors';this.host.insertBefore(this.renderer.domElement,this.fg.canvas);this.soft=true;this.gpuFloor=false;this.backend='sprite-atlas';this.quality='low';this.host.dataset.backend=this.backend;this.floor.canvas.style.display='block';this.terrain.canvas.style.display='block';
  // Preserve record identities, battle state, target ids, phase and active cast.
  this.models=[];for(const rec of old){const next=this.create(rec.b,rec.u);Object.assign(rec,{m:next.m,atlas:next.atlas,scale:next.scale,shadow:null,ring:null});this.models[this.models.length-1]=rec}
  this.forceResize=true;this.resize();this.meter.reset();
  recordBackend(this.host,this.mode==='battle'?'battle':'hero',this.backend,this.device);
 }
 diagnostics(){
  return {backend:this.backend,reason:this.device.reason,quality:this.quality,...this.meter.stats(),drawCalls:this.renderer.info?.render.calls??0,triangles:this.renderer.info?.render.triangles??0,models:this.models.length,dpr:this.renderer.domElement.width/Math.max(1,this.w||1)}
 }
 showSingle(b,greeting=false,style='classic'){
  const same=this.models[0]?.b.id===b.id, angle=this.models[0]?.rot;
  // Reuse the GL context, canvas, observers and projection when changing outfits.
  if(this.models.length){
   disposeTree(this.units);disposeTree(this.shadows);
   this.models.length=0;this.hits.length=0;this.cast=null;this.dragX=null;
  }
  this.style=style;
  this.mode='single';this.floor.canvas.style.display='block';
  const r=this.create(b);
  recordBackend(this.host,'hero',this.backend,this.device);
  if(same)r.rot=angle;
  // ResizeObserver can have measured an empty booth while the first model
  // was still loading. Its generic projection is wrong for long wings/tails.
  this.forceResize=true;
  this.resize();
  if(greeting&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
   Object.assign(r,{pose:'signature',start:performance.now(),duration:2160});
  }
 }
 showBattle(units,accent){
  this.mode='battle';this.accent=accent;
  for(const u of units)this.create(u.b,u);
  this.resize();this.start=performance.now();
  recordBackend(this.host,'battle',this.backend,this.device);
 }
 attachLabels(map){this.labels=map;this.labelsDirty=true}
 setActive(id,targets=[]){this.active=id;this.targets=targets}
 burst(id,color,type='hit',event={}){
  let r=this.models.find(x=>x.id===id);if(!r)return;
  let hit=type==='hit'||type==='damage',speed=this.cast?.speed||1;
  this.hits.push({r,type,color,crit:event.crit,weak:event.weak,absorbed:event.absorbed,start:performance.now(),duration:655/speed});
  if(hit){if(!this.soft)r.previous=capturePose(r.m);r.pose='hit';r.start=performance.now();r.duration=471/speed}
 }
 preview(index){
  const r=this.models[0];
  if(!r)return;
  if(this.mode==='single'&&r.phase!=null)r.previous=capturePose(r.m);
  this.act(r.id,r.id,r.b.skills[index],index,.79);
 }
 act(from,to,skill,index=0,speed=1){
  const actor=this.models.find(x=>x.id===from),target=this.models.find(x=>x.id===to);if(!actor||!target)return;
  let pose=moveFor(actor.b,index),ult=index===3||index==='burst',duration=(ult?1560:index===0?825:1040)/speed;
  let targets=['teamheal','aoe'].includes(skill.type)||index==='burst'?this.models.filter(o=>o.u?.side===target.u?.side&&(!o.u||o.u.hp>0)):[target];
  let start=performance.now();
  // Keep the original approach if WebGL is lost part-way through a lunge.
  this.cast={actor,target,targets,skill,index,pose,ult,start,duration,speed,sprites:this.soft,color:actor.b.e.color,element:actor.b.element};
  if((!this.soft||this.cpuPreview)&&!actor.previous)actor.previous=capturePose(actor.m);
  Object.assign(actor,{pose,start,duration,atlasKey:index});return duration
 }
 frame(now,t){
  const {w,h,camera:c,cast:spell}=this;
  if(!this.rest)return;
  let z=spell?clamp((now-spell.start)/spell.duration):0;
  if(spell&&z>=1)this.cast=null;
  if(this.mode==='single')this.fitSingle(now);
  let moving=this.mode==='battle'&&!this.reduced&&!!spell&&!this.soft,updateCamera=moving||this.cameraMoving;this.cameraMoving=moving;
  if(updateCamera){c.position.copy(this.rest);c.fov=this.fov;
  if(spell&&this.mode==='battle'&&!this.soft){
   const area=spell.targets.length>1;
   const focus=Math.sin(z*PI)**2,amp=(area?.022:spell.ult?.079:.042)*focus;
   c.fov*=1-amp;
   if(!area)c.position.x+=(spell.actor.base.x+spell.target.base.x)*amp*.45;
   c.position.y+=(spell.ult?.113:.051)*Math.sin(z*86)*clamp(1-Math.abs(z-.49)*9);
  }
  c.updateProjectionMatrix();c.updateMatrixWorld();}
  for(let [i,r] of this.models.entries()){
   let {m,base,u}=r,dead=u&&u.hp<=0;
   let phase=r.pose?clamp((now-r.start)/r.duration):0;
   if(phase===1){r.pose=null;r.previous=null;phase=0}
   r.phase=phase;
   m.position.copy(base);m.rotation.y=r.rot;
   if(dead){
    r.dead??=now;let q=clamp((now-r.dead)/(755/(spell?.speed||1)));m.visible=q<1;if(r.shadow){r.ring.visible=false;r.shadow.visible=q<1;r.shadow.material.opacity=.85*(1-q)}
    if(!m.visible){if(r.shadow){r.shadow.visible=false;r.ring.visible=false}continue}
    r.phase=q;if(!this.soft||this.cpuPreview)animateCreature(m,t,{pose:'defeat',phase:q});m.rotation.z=q*q*1.35;m.scale.setScalar(r.scale*(r.fit??1)*(1-ease((q-.512)/.49)*.999));continue
   }
   let travel=0;
   if(spell&&r===spell.actor&&this.mode==='battle'&&spell.actor!==spell.target){
    let d=spell.target.base.clone().sub(base);
    if(melee.has(spell.pose)){
      const step=stride(r.b.id,spell.pose,z);
      travel=step.travel;
      const path=approach(r,spell.target,spell.pose,this.portrait,spell.sprites);
      spell.facing=path.facing;d=path.direction;
      m.position.lerp(path.position,travel);
      m.position.y=step.lift;
    }
    let dir=Math.atan2(d.x,d.z)-r.rot;m.rotation.y+=Math.atan2(Math.sin(dir),Math.cos(dir))*Math.sin(z*PI)
   }
   if(r.pose==='signature')m.rotation.y+=[-.464,-.055,.548,-.216][frameFor(r.b.id)]*Math.sin(phase*PI)**2;
   if(this.mode==='single'&&melee.has(r.pose)){
    travel=ease((phase-.12)/.295)*(1-ease((phase-.525)/.412));
    m.position.z+=.287*travel;
    m.position.x-=.113*travel;
    m.rotation.y+=Math.sin(phase*PI)*(r.b.id===0?.512:.332);
   }
   if(r.pose==='victory'&&this.portrait)m.rotation.y+=PI*ease(phase/.25);
   if(u&&!this.reduced){
    const landing=clamp((now-this.start-45*(u.slot+u.side))/530);
    if(landing<1){
      const inPlace=ease(landing),dz=(u.side?-1:1);
      m.position.z+=dz*.64*(1-inPlace);
      m.position.y+=.21*Math.sin(landing*PI);
      m.rotation.y+=dz*.21*(1-inPlace);
    }
   }
   if(r.pose==='hit'){let k=Math.sin(phase*PI);m.position.y+=k*.145;m.position.z+=(u?.side?-1:1)*k*.32}
   if(!this.soft||this.cpuPreview)animateCreature(m,t+i*.49,{active:r.id===this.active,pose:r.pose||'idle',phase,travel,stunned:u?.stun>0});
   if(r.previous){
    const fraction=(now-r.start)/Math.min(r.pose==='hit'?54:126,r.duration*.17);
    if(fraction>=1||r.m!==r.previous.root)r.previous=null;
    else crossfade(r.previous,m,fraction);
   }
   if(r.shadow){r.shadow.position.set(m.position.x,.019,m.position.z);r.shadow.visible=m.visible;r.ring.position.set(m.position.x,.027,m.position.z);let active=r.id===this.active,target=this.targets.includes(r.id);r.ring.visible=active||target||this.mode==='single';r.ring.material.color.set(active?'#ffdb68':target?'#ffdfae':r.b.e.color);r.ring.material.opacity=active?.96:.63}
  }
  if(!this.soft&&spell?.pose==='slash'&&this.mode==='battle'&&spell.actor!==spell.target){
   const {actor,target}=spell;
   parry(actor.m,target.m,z,spell.facing??0);
  }
  for(let {id,el} of this.labels){
   let r=this.models.find(x=>x.id===id);if(!r||r.u.hp<=0){el.style.opacity='0';el.style.pointerEvents='none';continue}
   let p=this.point(r.base,this.portrait&&!r.u.side?3.12:2.66),left=Math.round(p.x)+'px',top=Math.round(p.y-3)+'px',opacity=spell&&spell.actor===r&&melee.has(spell.pose)?'.44':'1';
   if(el.style.left!==left)el.style.left=left;if(el.style.top!==top)el.style.top=top;if(el.style.opacity!==opacity)el.style.opacity=opacity
  }
  this.hits=this.hits.filter(hit=>now-hit.start<hit.duration);
  effects(this,now,t,z);
  if(this.mode==='single'){
   const hero=this.models[0];
   if(hero)relics(this.fg,hero.m,p=>this.point(p),t,z,spell?(spell.trails??=[]):[]);
  }else if(spell&&spell.actor.m.userData.rig.weapons)this.bladeTrail(spell,z);
  if(this.soft){
   if(this.mode==='battle'&&this.terrainDirty)this.renderCourt();
   if(this.cpuPreview)this.renderInspection();
   else this.renderer.renderStage(this,t)
  }else{
   const measure=this.monitor||this.requestedQuality==='auto'&&this.quality!=='low';
   try{
    if(measure)this.gpuTimer.begin();
    this.renderer.render(this.scene,c);
    if(measure)this.gpuTimer.end();
    if(this.failedShader)this.switchToSprites('renderer');
   }catch(error){
    console.warn('3D rendering stopped',error);
    this.switchToSprites(this.device.gl.isContextLost()?'lost':'renderer');
   }
  }
 }
 // Trail points are the projected tip and guard of each moving blade.
 bladeTrail(cast,p){
  if(p<.19||p>.86||!(melee.has(cast.pose)||['sweep','inferno','thunder'].includes(cast.pose)))return;
  const {m,b}=cast.actor,ctx=this.fg;
  const trails=cast.trails??=[[],[]];
  m.userData.rig.weapons.forEach((sword,i)=>{
   const samples=trails[i]??=[];
   const project=(x,h)=>this.point(sword.localToWorld(v(x,h,0)));
   samples.push({a:project(0,.21),b:project(i?-.236:.236,frameFor(b.id)===0?.896:.687),p});
   while(samples.length>1&&samples[0].p<p-.137)samples.shift();
   if(samples.length<2)return;
   ctx.save();ctx.globalCompositeOperation='lighter';
   ctx.fillStyle=b.id>=4?b.e.color:b.id===0?'#ff600d':'#2094ff';
   ctx.strokeStyle=b.id===0?'#ffeda1':'#a8feff';ctx.lineWidth=1.8;
   for(let j=1;j<samples.length;j++){
    const u=samples[j-1],w=samples[j];
    ctx.globalAlpha=.6*j/samples.length*Math.min(1,(.86-p)*9);
    ctx.beginPath();ctx.moveTo(u.a.x,u.a.y);ctx.lineTo(u.b.x,u.b.y);ctx.lineTo(w.b.x,w.b.y);ctx.lineTo(w.a.x,w.a.y);ctx.fill();
    ctx.beginPath();ctx.moveTo(u.b.x,u.b.y);ctx.lineTo(w.b.x,w.b.y);ctx.stroke();
   }
   ctx.restore();
  });
 }
 // Inspect a single articulated lead at any angle without allocating eight CPU rigs.
 renderInspection(){
  const {ctx,domElement:{width:w,height:h}}=this.renderer;
  if(this.pixels?.width!==w||this.pixels.height!==h){
   this.pixels=ctx.createImageData(w,h);
   this.rgba=new Uint32Array(this.pixels.data.buffer);
   this.depth=new Float32Array(w*h);
  }
  raster([this.models[0].m],this.camera,w,h,this.rgba,this.depth);
  ctx.putImageData(this.pixels,0,0);
 }
 get pause(){return this.pausedAt!=null}
 set pause(value){
  if(!!value===this.pause)return;
  if(value){
   this.pausedAt=performance.now();
   this.meter.pause();
  }else{
   shiftPoses(this,this.pausedAt,performance.now());
   this.pausedAt=null;
   this.next=0;
  }
 }
 loop(now){
  if(this.disposed)return;
  const interval=1000/(this.soft?30:QUALITY[this.quality].fps);
  if(!this.pause&&this.visible!==false&&!document.hidden&&now>=this.next-1){
   this.next=now+interval-.75;const a=performance.now();this.frame(now,(now-this.start)/1000);let cpu=performance.now()-a,gpu=this.gpuTimer?.sample();this.meter.push(now,cpu,gpu);
   if(now-(this.checked||0)>2200){this.checked=now;let d=this.diagnostics();
    if(this.monitorEl)this.monitorEl.textContent=meterText(this.backend,d);
    if(!this.soft&&this.requestedQuality==='auto'&&this.quality!=='low'&&d.samples>12&&(d.fps<43||d.gpuMs>20||d.cpuMs>20)){this.quality=this.quality==='high'?'balanced':'low';this.applyResolution();this.meter.reset()}
   }
  }else if(document.hidden||this.pause||this.visible===false)this.meter.pause();
  this.raf=requestAnimationFrame(this.loop)
 }
 dispose(){
  if(this.disposed)return;
  this.disposed=true;this.inputAbort.abort();this.observer.disconnect();this.intersection?.disconnect();cancelAnimationFrame(this.raf);this.gpuTimer?.dispose();this.shadowTexture?.dispose();disposeTree(this.world);disposeTree(this.units);disposeTree(this.shadows);this.renderer.dispose();releaseContext(this.device.gl);this.device={};
  // A cancelled, slow load can finish after a new scene has taken over the host.
  for(const node of [this.terrain.canvas,this.floor.canvas,this.renderer.domElement,this.fg.canvas,this.monitorEl])node?.remove();
 }

}

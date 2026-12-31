import {openDevice,recordBackend,releaseContext} from './graphics.mjs';

// Keep the small city illustration until a complete first frame is available.
// The button over the hero, chests and navigation stay in the HTML at all times.
export class City{
 constructor(layer,settings,style){
  this.layer=layer;this.quality=settings.quality;this.style=style;
  this.monitor=settings.monitor===true;
  this.start=()=>{
   this.idle=requestAnimationFrame(()=>this.frame=requestAnimationFrame(()=>this.load(settings)));
  };
  if(document.readyState==='complete')this.start();
  else window.addEventListener('load',this.start,{once:true});
 }
 get active(){return !this.disposed&&this.layer.isConnected}
 async load(settings){
  if(!this.active)return;
  const connection=navigator.connection;
  if(connection?.saveData||['2g','slow-2g'].includes(connection?.effectiveType))return this.still('data');
  this.device=openDevice();
  if(!this.device.gl)return this.still(this.device.reason);
  recordBackend(this.layer,'city','illustration',{reason:'loading'});
  try{
   const {Terrace}=await import('./terrace.mjs');
   if(!this.active)return;
   this.scene=new Terrace(this.layer,this.device,settings,this.style,reason=>this.still(reason));
   this.scene.pause(this.paused);
  }catch(error){
   if(!this.active)return;
   console.warn('City scene unavailable',error);
   this.still(this.device.reason||'assets');
  }
 }
 still(reason){
  if(!this.active)return;
  this.scene?.dispose();this.scene=null;
  releaseContext(this.device?.gl);
  recordBackend(this.layer,'city','illustration',{reason});
  this.device=null;
  if(reason==='data'||this.quality==='low')return;
  if(this.quality==='high'||(this.quality==='auto'&&(innerWidth>760||devicePixelRatio>=2))){
   const picture=new Image();picture.fetchPriority='low';picture.src='./art/dawn.webp';
   picture.decode().then(()=>{
    if(this.active)this.layer.style.backgroundImage='url(./art/dawn.webp)';
   }).catch(()=>{});
  }
 }
 pause(value){
  this.paused=value;
  this.scene?.pause(value);
 }
 dispose(){
  this.disposed=true;
  window.removeEventListener('load',this.start);
  cancelAnimationFrame(this.idle);cancelAnimationFrame(this.frame);
  this.scene?.dispose();this.scene=null;
  releaseContext(this.device?.gl);this.device=null;
 }
}

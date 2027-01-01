import {trail,mark} from './duel-marks.mjs';
import {openDevice,recordBackend,releaseContext,graphicsLabel} from './graphics.mjs';
import {moveFor,melee} from './move-set.mjs';
import {hero} from './tactics.mjs';
import {fitRig,artKey} from './duel-fit.mjs';
import {hero as outfit} from './starlight.mjs';

const clamp=x=>Math.max(0,Math.min(x,1));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(a,b,t)=>a+(b-a)*t;
const receive=new Set(['damage','shield','heal','absorb','wall','interrupt','stun','cleanse']);
const paint={heal:'#64ffba',shield:'#76cfff',absorb:'#ace3ff',interrupt:'#ffbe4a',stun:'#ffc451'};
const codes={damage:'−',heal:'+',shield:'◈ +',absorb:'◈ −',steal:'ϟ −'};
const svgNS='http://www.w3.org/2000/svg';
function path(parent,d,color,width){
 const el=document.createElementNS(svgNS,'path');
 for(const [k,v] of Object.entries({d,stroke:color,'stroke-width':width,'stroke-linecap':'round',fill:'none',pathLength:1}))el.setAttribute(k,v);
 parent.append(el);
}
function getRect(el,bounds){
 const b=el.getBoundingClientRect();
 return {x:b.left+b.width/2-bounds.left,y:b.top+b.height/2-bounds.top,w:b.width,h:b.height};
}
function atlasRow(k){return typeof k==='number'?k+1:k==='burst'?6:5}

export class DuelView{
 constructor(host,save){
  this.host=host;this.save=save;
  this.particles=host.querySelector('.echoes');
  this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  this.cache=new Map();this.centres=new Map();
  this.device=openDevice();
  this.pausedAt=null;
  this.active=true;
  this.wake=()=>this.scene?.invalidate();
  document.addEventListener('visibilitychange',this.wake);
  window.addEventListener('pageshow',this.wake);
  this.hide=e=>{if(!e.persisted)this.dispose()};
  window.addEventListener('pagehide',this.hide);
  if(this.device.gl)this.load();
  else this.fallback(this.device.reason);
  if(save.settings.monitor){
   this.meter=document.createElement('output');
   this.meter.className='duel-meter';
   this.meter.setAttribute('aria-live','off');
   host.append(this.meter);
   this.monitor=setInterval(()=>this.report(),1000);
   this.report();
  }
 }
 async load(){
  recordBackend(this.host,'duel','sprite-atlas',{reason:'loading'});
  try{
   const {RigScene}=await import('./live-rigs.mjs');
   if(!this.active)return;
   this.scene=new RigScene(this.host,'duel',this.device,this.save.settings,{
    pose:(u,now)=>this.pose(u,now),
    measure:()=>this.measure(),
    failed:reason=>this.fallback(reason),
    ready:()=>this.report()
   });
   this.scene.paused=this.pausedAt!==null;
   if(this.state)this.supply();
  }catch(error){
   if(!this.active)return;
   console.warn('Duel 3D unavailable',error);
   this.fallback(this.device.reason||'assets');
  }
 }
 fallback(reason){
  this.scene?.dispose();this.scene=null;
  releaseContext(this.device.gl);
  this.device={reason,adapter:this.device.adapter};
  delete this.host.dataset.drawCalls;delete this.host.dataset.triangles;
  delete this.host.dataset.quality;
  recordBackend(this.host,'duel','sprite-atlas',this.device);
  this.sprites();this.report();
 }
 // Keep the portrait until a strip has decoded. Never substitute a blank frame.
 strip(id,action=false){
  const key=(action?'rigframes/':'stances/')+id;
  if(!this.cache.has(key)){
   const image=new Image();
   image.decoding='async';image.src='./art/'+key+'.webp';
   this.cache.set(key,image);
   if(this.cache.size>18)this.cache.delete(this.cache.keys().next().value);
  }
  return this.cache.get(key);
 }
 prepare(ids){
  if(this.reduced||this.device.gl||navigator.connection?.saveData)return;
  for(const id of new Set(ids))this.strip(id,true);
 }
 sprites(){
  if(!this.state)return;
  for(const u of this.state.units){
   const el=this.figure(u.id);
   if(!el)continue;
   const idle=this.strip(artKey(u));
   const done=()=>{if(idle.naturalWidth&&el.isConnected)el.classList.add('decoded')};
   if(idle.complete)done();else idle.onload=done;
  }
 }
 supply(){
  const units=this.state.units.filter(u=>this.figure(u.id)).map(u=>({
   id:u.id,hero:u.hero,style:u.side===this.side?outfit(this.save,u.hero).style:'classic'
  }));
  this.scene.setUnits(units);
 }
 sync(state,side,selected){
  this.state=state;this.side=side;this.selected=selected;
  if(this.scene)this.supply();
  else if(!this.device.gl)this.sprites();
  this.host.dataset.field=state.field;
 }
 figure(id){return this.host.querySelector('[data-unit="'+id+'"] .figure')}
 measure(){
  const bounds=this.host.getBoundingClientRect();
  this.centres.clear();
  for(const el of this.host.querySelectorAll('.tile[data-cell]')){
   const rect=getRect(el.querySelector('.figure')||el,bounds);
   if(!el.dataset.unit){rect.x-=rect.w*.25;rect.w*=.5}
   this.centres.set(el.dataset.cell,rect);
  }
 }
 at(unit){return this.centres.get(unit.side+'-'+unit.pos)}
 pose({id},now){
  const u=this.state.units[id],p=this.at(u);
  if(!p||!u.hp)return;
  const sense=u.pos%2?-1:1;
  const a=this.action;
  const form=a?.to.units[id].form||u.form;
  const result={...fitRig(u,p,form),z:0,
   active:id===this.selected,stunned:u.stun===this.state.round,form};
  if(!a||this.reduced)return result;
  const phase=clamp(((this.pausedAt??now)-a.start)/a.duration);
  const target=a.to.units[id];
  if(target.pos!==u.pos){
   const end=this.at(target),q=ease(phase);
   if(end){result.x+=q*(end.x-p.x);result.y+=q*(end.y-p.y)-p.h*.16*Math.sin(q*Math.PI)}
  }
  if(a.actor===id&&a.pose){
   result.pose=a.pose;result.phase=phase;
   const focus=ease((phase-.1)/.32)*(1-ease((phase-.54)/.41));
   const dst=this.at(this.state.units[a.target]||u);
   if(dst&&dst!==p){
    const dx=dst.x-p.x,dy=dst.y-p.y;
    result.angle=mix(result.angle,(Math.sign(dx)||sense)*(melee.has(a.pose)?1.21:.69),focus);
    if(melee.has(a.pose)){
     const length=Math.hypot(dx,dy)||1;
     const travel=focus*Math.max(0,1-p.h*.62/length);
     result.x+=dx*travel;result.y+=dy*travel-Math.sin(travel*Math.PI)*p.h*.28;
     result.travel=travel;
    }
   }
   result.z=focus*300;result.scale*=1+.13*focus;
  }
  if(phase>.45&&a.hits.has(id)){
   const q=clamp((phase-.45)/.55);
   result.phase=q;result.pose=target.hp?'hit':'defeat';
   result.x-=sense*Math.sin(q*Math.PI)*6;
   if(!target.hp){result.scale*=1-ease((q-.54)/.46)*.998;result.roll=sense*q*q*.9}
  }
  return result;
 }
 begin(before,to,events,order,duration){
  this.measure();
  const act=events.find(e=>e.kind==='act'||e.kind==='fire');
  const actor=act?.a,k=act?.kind==='fire'?3:order?.k;
  const hits=new Set(events.filter(e=>e.kind==='damage'&&e.n>0).map(e=>e.t));
  const aim=events.find(e=>e.a===actor&&receive.has(e.kind)&&e.t!==actor);
  const pose=act?moveFor(hero(before.units[actor]),typeof k==='number'||k==='burst'?k:'guard'):null;
  this.action={start:performance.now(),duration,actor,to,events,pose,hits,target:aim?.t};
  this.scene?.invalidate();
  if(act){
   const unit=before.units[actor],p=this.at(unit);
   if(p)mark(this.particles,p,hero(unit).element,hero(unit).e.color,true,this.reduced,duration);
  }
  if(this.reduced)return;
  for(const e of events)if(e.kind==='block')
   this.arc(before.units[e.a],before.units[e.t],'#6dffdb',duration);
  const el=this.figure(actor);
  if(el&&act){
   el.classList.add('acting');
   if(!this.device.gl){
    const art=artKey(before.units[actor],to.units[actor].form||before.units[actor].form);
    const strip=this.strip(art,true);
    const cast=()=>{
     if(!el.isConnected||!strip.naturalWidth)return;
     const elapsed=performance.now()-this.action.start;
     if(elapsed>=duration)return;
     el.style.setProperty('--motion','url(art/rigframes/'+art+'.webp)');
     el.style.setProperty('--y',atlasRow(k)/9*100+'%');
     el.style.setProperty('--elapsed',-Math.max(0,elapsed)+'ms');
     el.style.setProperty('--duration',duration+'ms');el.classList.add('casting');
    };
    if(strip.complete)cast();
    else{
     const playing=this.action;
     strip.decode().then(()=>{if(this.action===playing)cast()}).catch(()=>{});
    }
    const p=this.at(before.units[actor]),v=aim&&this.at(before.units[aim.t]);
    if(p&&v&&melee.has(pose)){
     const d=Math.hypot(v.x-p.x,v.y-p.y)||1,q=Math.max(0,1-p.h*.59/d);
     el.animate([{translate:'0'},{translate:(v.x-p.x)*q+'px '+(v.y-p.y)*q+'px',offset:.46},{translate:'0'}],{duration,easing:'ease-in-out'});
    }
   }
  }
  for(const u of before.units){
   const changed=to.units[u.id];
   if(u.hp&&changed.pos!==u.pos&&!this.device.gl){
    const p=this.at(u),v=this.at(changed);
    if(p&&v)this.figure(u.id)?.animate([{translate:'0'},{translate:(v.x-p.x)+'px '+(v.y-p.y)+'px'}],{duration,easing:'ease-in-out',fill:'forwards'});
   }
  }
  if(aim){
   for(const e of events.filter(e=>e.a===actor&&receive.has(e.kind)&&e.t!==actor)){
    if(events.find(other=>other.a===actor&&other.t===e.t&&receive.has(other.kind))!==e)continue;
    this.arc(before.units[actor],before.units[e.t],paint[e.kind]||hero(before.units[actor]).e.color,duration);
   }
  }
 }
 arc(from,to,color,duration){
  const a=this.at(from),b=this.at(to);
  if(!a||!b)return;
  const curve=trail(hero(from).element,a,b);
  const svg=document.createElementNS(svgNS,'svg');
  svg.style.setProperty('--ink',color);
  path(svg,curve,color,6);path(svg,curve,'#fff6d8',2);
  this.particles.append(svg);
  for(const line of svg.children)line.animate([{strokeDashoffset:1},{strokeDashoffset:0,offset:.77},{strokeDashoffset:-.34,opacity:0}],{duration:duration*.47,delay:duration*.09,fill:'both'});
 }
 impact(){
  const {events,to,hits}=this.action;
  const labels=new Map();
  const marked=new Map();
  for(const e of events){
   if(!['damage','heal','shield','stun','absorb'].includes(e.kind)||e.kind!=='stun'&&!e.n)continue;
   if(!marked.has(e.t)||e.kind==='stun')marked.set(e.t,e);
  }
  for(const [id,e] of marked){
   const p=this.at(this.state.units[id]);
   if(!p)continue;
   const h=hero(this.state.units[e.a]);
   const kind=e.kind==='damage'?h.element:e.kind==='absorb'?'shield':e.kind;
   mark(this.particles,p,kind,paint[e.kind]||h.e.color,false,this.reduced,this.action.duration);
  }
  for(const e of events){
   if(e.kind==='block'){
    const p=this.at(this.state.units[e.t]);
    if(p){
     const protectedUnit=document.createElement('span');
     protectedUnit.className='intercept-label';
     protectedUnit.textContent='⬡ Перехват';
     protectedUnit.style.left='clamp(48px,'+p.x+'px,100% - 48px)';
     protectedUnit.style.top=p.y+'px';
     this.particles.append(protectedUnit);
    }
   }
   const prefix=codes[e.kind];
   if(prefix&&e.n>0){
    const row=labels.get(e.t)||[];
    const existing=row.find(x=>x.kind===e.kind);
    if(existing)existing.amount+=e.n;
    else row.push({kind:e.kind,amount:e.n,color:paint[e.kind]||'#fff5bf'});
    labels.set(e.t,row);
   }
  }
  for(const [id,rows] of labels){
   const u=this.state.units[id],p=this.at(u);
   if(!p)continue;
   const el=document.createElement('span');
   el.className='impact'+(hits.has(id)?' hit':'');
   el.style.left=p.x+'px';el.style.top=p.y+p.h*.25+'px';
   el.style.fontSize=Math.min(24,p.w*.23,p.h*.56/rows.length)+'px';
   for(const {kind,amount,color} of rows){
    const label=document.createElement('b');label.textContent=codes[kind]+amount;label.style.color=color;
    el.append(label);
   }
   this.particles.append(el);
   const tile=this.host.querySelector('[data-unit="'+id+'"]');
   tile?.querySelector('.life')?.style.setProperty('--hp',to.units[id].hp/u.max*100+'%');
   const amount=tile?.querySelector('.info .life + b')?.firstChild;
   if(amount?.nodeType===Node.TEXT_NODE)amount.nodeValue=String(to.units[id].hp);
   if(tile&&hits.has(id)&&!this.reduced)tile.animate([{translate:'0'},{translate:'4px 2px'},{translate:'-2px -2px'},{translate:'0'}],{duration:190});
  }
 }
 clear(){
  this.action=null;this.particles.replaceChildren();this.scene?.invalidate();
 }
 pause(value){
  if(value&&this.pausedAt===null)this.pausedAt=performance.now();
  if(!value&&this.pausedAt!==null){
   if(this.action)this.action.start+=performance.now()-this.pausedAt;
   this.pausedAt=null;
  }
  this.host.classList.toggle('on-hold',value);
  if(this.scene){this.scene.paused=value;if(!value)this.scene.invalidate()}
  for(const animation of this.host.getAnimations({subtree:true})){
   if(value)animation.pause();
   else if(animation.playState==='paused')animation.play();
  }
 }
 report(){
  const d=this.scene?.visible&&this.scene.diagnostics();
  if(d){
   this.host.dataset.drawCalls=d.drawCalls;
   this.host.dataset.triangles=d.triangles;
  }
  if(!this.meter)return;
  this.meter.textContent=d?'WebGL2 · '+(this.reduced?'кадр':d.fps+' FPS · CPU '+d.cpuMs+' мс'+(d.gpuMs!==null?' · GPU '+d.gpuMs+' мс':'')):'2D · '+(this.device.gl?'Загрузка':'Резерв');
 }
 details(){
  const d=this.scene?.visible&&this.scene.diagnostics();
  const lines=[graphicsLabel('duel',true)];
  if(d){
   lines.push(d.models+' моделей · '+d.drawCalls+' вызовов отрисовки · '+d.triangles+' треугольников');
   if(d.samples&&!this.reduced)lines.push(d.fps+' FPS · p50 / p95 кадра '+d.frameP50+' / '+d.frameP95+' мс',
    'CPU '+d.cpuMs+' мс · GPU '+(d.gpuMs===null?'нет замера':d.gpuMs+' мс'));
  }
  return lines.join('\n');
 }
 dispose(){
  if(!this.active)return;
  this.active=false;
  clearInterval(this.monitor);
  window.removeEventListener('pagehide',this.hide);
  document.removeEventListener('visibilitychange',this.wake);window.removeEventListener('pageshow',this.wake);
  if(this.scene)this.scene.dispose();else releaseContext(this.device.gl);
  this.cache.clear();
 }
}

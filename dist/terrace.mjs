// The scenery is a separate, opaque pass behind the articulated hero. Small
// surface highlights, falling water, lanterns and a contact shadow share it.
import {T} from './sculpt.mjs';
import {RigScene} from './live-rigs.mjs';
import {meterText} from './render-runtime.mjs';

const vertexShader=`
 varying vec2 coord;
 void main(){
  coord=vec2(uv.x,1.-uv.y);
  gl_Position=vec4(position.xy*2.,1.,1.);
 }`;
const fragmentShader=`
 uniform sampler2D backdrop;
 uniform float elapsed,wide;
 uniform vec2 shift,span;
 uniform vec4 contact;
 varying vec2 coord;
 float glow(vec2 p,vec2 origin,vec2 radius){
  vec2 q=(p-origin)/radius;
  return exp(-dot(q,q));
 }
 float mist(vec2 uv,vec2 pos,vec2 size,float time){
  float fall=sin(uv.y*101.-time*6.2 + 5.*sin(uv.x*236.));
  return glow(uv,pos,size)*(.5+.5*fall);
 }
 void main(){
  vec2 p=(coord-shift)/span;
  float t=elapsed;
  vec3 c=texture2D(backdrop,vec2(p.x,1.-p.y)).rgb;
  vec2 point=vec2(abs(p.x-.5),p.y);
  vec2 lamp=mix(vec2(.411,.547),vec2(.269,.552),wide);
  vec2 radius=mix(vec2(.077,.059),vec2(.053,.081),wide);
  float candle=glow(point,lamp,radius);
  float light=.18+.055*sin(t*3.)+.047*cos(t*4.2+p.x*4.);
  c+=vec3(1.,.51,.116)*candle*light;
  if(p.y>.76){
   // Independent glints on the river, below the stone rim.
   float phase=p.y*361.+sin(p.x*9.+t*.73)*1.8;
   float ring=sin(phase+t*2.7)+cos(p.x*46.+p.y*64.-t*1.6)+sin(p.x*81.+sin(phase)+t);
   float gleam=smoothstep(1.74,2.95,ring)*smoothstep(.76,.83,p.y);
   c+=vec3(.39,.45,.48)*gleam*step(c.r,c.b);
  }
  float falls=mist(p,mix(vec2(.734,.33),vec2(.676,.355),wide),vec2(.023,.081),t)+
   mist(p,mix(vec2(.826,.349),vec2(.775,.376),wide),vec2(.013,.083),t+.93)+
   mist(p,mix(vec2(.21,.497),vec2(.242,.417),wide),vec2(.026,.05),t+.48);
  c+=vec3(.14,.155,.19)*falls;
  float shade=.4*glow(coord,contact.xy,contact.zw)+.28*glow(coord,contact.xy,contact.zw*vec2(.62,.42));
  c*=vec3(1.)-shade*vec3(.88,.96,.58);
  gl_FragColor=vec4(c,1.);
 }`;

export class Terrace{
 constructor(host,device,settings,style,failed){
  this.host=host;this.style=style;this.failed=failed;
  this.gaze={x:0,y:0};this.aim={x:0,y:0};
  this.world=new RigScene(host,'city',device,settings,{
   pose:(unit,now,t)=>this.pose(t),
   measure:()=>this.measure(),failed
  });
  this.uniforms={
   backdrop:{value:null},elapsed:{value:0},wide:{value:0},
   span:{value:new T.Vector2()},shift:{value:new T.Vector2()},contact:{value:new T.Vector4()}
  };
  const shader=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:this.uniforms,depthWrite:false,depthTest:false});
  this.land=new T.Mesh(new T.PlaneGeometry(1,1),shader);
  this.land.frustumCulled=false;this.land.renderOrder=-10;
  this.world.scene.add(this.land);
  this.controls=new AbortController();
  const options={signal:this.controls.signal,passive:true};
  window.addEventListener('pointermove',e=>{
   if(this.world.reduced||this.world.paused)return;
   const box=host.getBoundingClientRect();
   this.aim.x=Math.max(-1,Math.min(1,2*(e.clientX-box.left)/box.width-1));
   this.aim.y=Math.max(-1,Math.min(1,2*(e.clientY-box.top)/box.height-.7));
  },options);
  window.addEventListener('blur',()=>this.aim={x:0,y:0},options);
  this.observe=new ResizeObserver(()=>this.load());
  this.observe.observe(host);
  if(settings.monitor){
   this.meter=document.createElement('span');this.meter.className='city-meter';
   host.append(this.meter);
  }
  this.load();
 }
 async load(){
  const wide=this.host.clientWidth/this.host.clientHeight>1.03;
  if(this.requested===wide)return;
  this.requested=wide;
  const pic=new Image();
  pic.fetchPriority='low';pic.src='./art/terrace'+(wide?'-wide':'')+'.webp';
  try{await pic.decode()}
  catch{if(!this.disposed&&this.requested===wide&&!this.texture)this.failed('assets');return}
  if(this.disposed||this.requested!==wide)return;
  this.texture?.dispose();
  this.texture=new T.Texture(pic);
  this.texture.needsUpdate=true;
  this.wide=wide;
  this.uniforms.backdrop.value=this.texture;
  this.uniforms.wide.value=Number(wide);
  this.world.setUnits([{id:0,hero:0,style:this.style}]);
 }
 measure(){
  const {width:w,height:h}=this.world;
  const bar=this.host.parentNode.querySelector('.town-actions');
  const top=bar.getBoundingClientRect().top-this.host.getBoundingClientRect().top;
  const foot=Math.min(h*.647,top-Math.max(13,h*.041));
  const spanX=Math.max(1,this.wide?1.5*h/w:Math.min(1.14,h*2/(3*w)));
  const pivot=this.wide?.653:.64;
  const spanY=Math.max(1,(this.wide?2/3:1.5)*w/h,(1-foot/h)/(1-pivot));
  const shift=Math.min(0,Math.max(1-spanY,foot/h-spanY*pivot));
  const height=Math.max(1,Math.min(w*(this.wide?.45:.74),foot-h*(this.wide?.115:.165)));
  this.character={x:w*.5,y:foot,scale:height/2.42};
  this.uniforms.span.value.set(spanX,spanY);
  this.uniforms.shift.value.set((1-spanX)*.5,shift);
  this.uniforms.contact.value.set(.5,foot/h,height*.32/w,height*.046/h);
 }
 pose(t){
  this.uniforms.elapsed.value=t;
  if(this.meter&&(!this.checked||t-this.checked>1)){
   this.checked=t;this.meter.textContent=this.world.reduced?'WebGL2':meterText('three-webgl2',this.world.diagnostics());
  }
  const time=Math.max(0,t-(this.prev??t));this.prev=t;
  const follow=1-Math.exp(-time*6);
  this.gaze.x+=(this.aim.x-this.gaze.x)*follow;
  this.gaze.y+=(this.aim.y-this.gaze.y)*follow;
  const greet=t%19,greeting=!this.world.reduced&&greet>5&&greet<7.45;
  return {...this.character,tilt:.05,angle:.61+.04*Math.sin(t*.73),look:this.gaze,
   pose:greeting?'signature':'idle',phase:greeting?(greet-5)/2.45:0};
 }
 pause(paused){
  this.world.paused=paused;
  if(!paused)this.world.invalidate();
 }
 dispose(){
  if(this.disposed)return;
  this.disposed=true;this.observe.disconnect();this.controls.abort();
  this.meter?.remove();this.land.removeFromParent();this.land.geometry.dispose();
  this.texture?.dispose();this.land.material.dispose();this.world.dispose();
 }
}

// Orthographic comparison of the playable rigs. No sprite deformation or portrait images.
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';
import {getBeast} from '../dist/data.mjs';
import {angleFor} from '../dist/cast.mjs';
import {moveFor,melee} from '../dist/motion.mjs';
import {raster} from '../dist/software.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const W=1024,H=1256,S=488,fps=20,n=fps*4;
const canvas=createCanvas(W,H),ctx=canvas.getContext('2d');
const card=createCanvas(S,S),ink=card.getContext('2d'),frame=ink.createImageData(S,S);
const pixels=new Uint32Array(frame.data.buffer),depth=new Float32Array(S*S);
const outfile='design/build-v15/heroes.mp4';
const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r',String(fps),'-i','pipe:0','-an','-vcodec','libx264','-pix_fmt','yuv420p','-crf','17','-preset','veryfast','-threads','2','-movflags','+faststart',outfile],{stdio:['pipe','inherit','inherit']});
function text(str,x,y,size,color,face='DejaVu Sans'){
 ctx.fillStyle=color;ctx.font='bold '+size+'px "'+face+'"';ctx.fillText(str,x,y);
}
const groups=[[4,14,28,45],[7,20,36,55],[5,40,51,54],[6,17,22,33],[0,1,2,3]];
const titles=['Штурмовики','Защитники','Поддержка','Контроль','Стартовая четвёрка'];
function actor(id){
 const b=getBeast(id),obj=makeCreature(b,{lod:0}),bounds=new T.Box3();
 const cam=new T.OrthographicCamera(-1,1,1,-1,.1,100);
 function pose(t){
  const first=t<1.96,phase=Math.min(1,Math.max(0,first?t/1.94:(t-2.19)/1.52));
  const pose=first?'signature':moveFor(b,0);
  obj.rotation.y=angleFor(id)+.217*Math.sin(1.571*t);
  animateCreature(obj,t,{pose,phase,loop:true,travel:melee.has(pose)?Math.sin(phase*Math.PI)**2:0});
  obj.updateMatrixWorld(true);
 }
 for(let i=0;i<20;i++){pose(i*.2);bounds.expandByObject(obj,true)}
 bounds.min.y=Math.min(0,bounds.min.y);
 const size=bounds.getSize(new T.Vector3()),target=bounds.getCenter(new T.Vector3());
 const radius=Math.max(size.y,size.x)*.539;
 cam.left=cam.bottom=-radius;cam.right=cam.top=radius;cam.updateProjectionMatrix();
 cam.position.copy(target).add(new T.Vector3(0,1,10));cam.lookAt(target);cam.updateMatrixWorld(true);
 const ground=new T.Vector3().project(cam);
 return function draw(t,x,y){
  pose(t);raster([obj],cam,S,S,pixels,depth);ink.putImageData(frame,0,0);
  ctx.save();ctx.translate(x,y);
  ctx.beginPath();ctx.roundRect(0,0,S,S+63,20);ctx.clip();
  const g=ctx.createRadialGradient(.5*S,.48*S,21,.5*S,.48*S,.678*S);
  g.addColorStop(0,b.e.color+'80');g.addColorStop(1,'#211926');
  ctx.fillStyle=g;ctx.fillRect(0,0,S,S+63);
  ctx.save();ctx.translate((1+ground.x)*.5*S,(1-ground.y)*.5*S);ctx.scale(1,.17);
  const shadow=ctx.createRadialGradient(0,0,4,0,0,.371*S);
  shadow.addColorStop(0,'#11091ade');shadow.addColorStop(1,'#120b1b00');ctx.fillStyle=shadow;ctx.fillRect(-240,-240,480,480);ctx.restore();
  ctx.drawImage(card,0,0);ctx.fillStyle='#1a1626';ctx.fillRect(0,S,S,63);
  text(b.name,22,S+42,30,'#ffecce','DejaVu Serif');ctx.textAlign='right';text(b.e.name,S-19,S+41,21,b.e.color);ctx.restore();
 };
}
for(const [i,ids] of groups.entries()){
 const draw=ids.map(actor);
 for(let j=0;j<n;j++){
  ctx.fillStyle='#100e1a';ctx.fillRect(0,0,W,H);
  text('BEAST // BREAK',24,39,22,'#ecc184');
  text(titles[i],22,96,44,'#ffebc9','DejaVu Serif');
  ctx.textAlign='right';text('0'+(i+1)+'   /   05',W-23,39,21,'#b3a5bf');
  text(j<40?'Характер':'Базовая атака',W-23,94,26,'#f8cb84');ctx.textAlign='left';
  draw.forEach((f,k)=>f(j/fps,16+(k%2)*504,120+Math.floor(k/2)*566));
  ctx.fillStyle='#d5a361';ctx.fillRect(16,H-8,(W-32)*(j+1)/n,3);
  if(!ff.stdin.write(canvas.data()))await once(ff.stdin,'drain');
 }
 console.log(titles[i]);
}
ff.stdin.end();const [status]=await once(ff,'close');if(status)throw Error('ffmpeg '+status);

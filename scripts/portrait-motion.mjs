// Feed two independent game runtimes the same phase and use one camera for both.
// Usage: MESH_PATH=/absolute/path/to/previous/dist node scripts/portrait-motion.mjs
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {getBeast} from '../dist/data.mjs';
import {T} from '../dist/creatures.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const prev=process.env.MESH_PATH;
if(!prev)throw Error('Set MESH_PATH to the previous dist directory');
const versions=await Promise.all([prev,'../dist'].map(async base=>{
 const {makeCreature,animateCreature}=await import(base+'/creatures.mjs');
 const {raster}=await import(base+'/software.mjs');
 const {getBeast}=await import(base+'/data.mjs');
 return {makeCreature,animateCreature,raster,getBeast};
}));
const ids=[14,45,4,17,5,51,20,7],fps=24,frames=60;
const W=1280,S=612,H=780;
const canvas=createCanvas(W,H),ctx=canvas.getContext('2d');
const card=createCanvas(S,S),ink=card.getContext('2d'),frame=ink.createImageData(S,S);
const pixels=new Uint32Array(frame.data.buffer),depth=new Float32Array(S*S);
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,80);
const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r',String(fps),'-i','pipe:0','-an','-vcodec','libx264','-pix_fmt','yuv420p','-crf','16','-preset','veryfast','-threads','2','-movflags','+faststart','design/build-v15/comparison.mp4'],{stdio:['pipe','inherit','inherit']});
function text(str,x,y,size,color,face='Sans'){
 ctx.fillStyle=color;ctx.font='bold '+size+'px "DejaVu '+face+'"';ctx.fillText(str,x,y);
}
function surface(b,x,before){
 ctx.save();
 ctx.translate(x,92);ctx.beginPath();ctx.roundRect(0,0,S,S,19);ctx.clip();
 ctx.fillStyle='#160f24';ctx.fillRect(0,0,S,S);
 const g=ctx.createRadialGradient(.39*S,.415*S,0,.42*S,.42*S,.69*S);
 g.addColorStop(0,b.e.color+'cd');g.addColorStop(.59,b.e.color+'50');g.addColorStop(1,'#140c22');
 ctx.fillStyle=g;ctx.fillRect(0,0,S,S);
 ctx.drawImage(card,0,0);ctx.restore();
 text(before?'РАНЬШЕ    /    V14':'СЕЙЧАС    /    V15',x+6,749,25,before?'#bcb0cb':'#f7cf8e');
}
for(const [i,id] of ids.entries()){
 const b=getBeast(id),models=versions.map(v=>v.makeCreature(v.getBeast(id),{lod:1}));
 const head=models[1].userData.rig.head;
 for(let f=0;f<frames;f++){
  const p=f/(frames-1);
  ctx.fillStyle='#100e19';ctx.fillRect(0,0,W,H);
  text(b.name,22,63,46,'#ffecdb','Serif');
  ctx.textAlign='right';
  text('BEAST  //  BREAK',W-190,57,25,'#eeb773');
  text('0'+(i+1)+'   /   08',W-26,57,24,'#bbadcd');
  ctx.textAlign='left';
  for(const [j,obj] of models.entries()){
   versions[j].animateCreature(obj,p*2.16,{pose:'signature',phase:p,loop:true});
   obj.updateMatrixWorld(true);
  }
  const target=head.getWorldPosition(new T.Vector3()),s=head.getWorldScale(new T.Vector3()).y;
  const dir=new T.Vector3(0,0,1).applyQuaternion(head.getWorldQuaternion(new T.Quaternion()));
  const offset=.255+.442*Math.cos(p*Math.PI),yaw=Math.atan2(dir.x,dir.z)-offset;
  target.y-=s*.072;
  const range=s*(1.217-.174*Math.sin(Math.PI*p)**2);
  camera.left=camera.bottom=-range;camera.right=camera.top=range;camera.updateProjectionMatrix();
  camera.position.copy(target).add(new T.Vector3(10*Math.sin(yaw),dir.y*7+.354,10*Math.cos(yaw)));
  camera.lookAt(target);camera.updateMatrixWorld(true);
  for(const [j,obj] of models.entries()){
   versions[j].raster([obj],camera,S,S,pixels,depth);
   ink.putImageData(frame,0,0);surface(b,20+j*(S+16),j===0);
  }
  ctx.fillStyle='#443549';ctx.fillRect(20,H-10,W-40,3);
  ctx.fillStyle='#fcce88';ctx.fillRect(20,H-10,(W-40)*(i+p)/ids.length,3);
  if(!ff.stdin.write(canvas.data()))await once(ff.stdin,'drain');
 }
 console.log(b.name);
}
ff.stdin.end();const [status]=await once(ff,'close');if(status)throw Error('ffmpeg '+status);

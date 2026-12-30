import {relics} from '../dist/relics.mjs';
import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';
import {angleFor,periodFor,profiles,frameFor} from '../dist/cast.mjs';
import {ROSTER,ROLES} from '../dist/data.mjs';
import {raster} from '../dist/software.mjs';
import {melee,moveFor} from '../dist/motion.mjs';
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const dst=new URL('../design/build-v15/',import.meta.url).pathname;
const W=1280,H=720,N=84,fps=24;

const fog=['#67313d','#694337','#154956','#353889'];
const canvas=createCanvas(W,H),ctx=canvas.getContext('2d');
const width=936,height=936,screen=createCanvas(width,height),paint=screen.getContext('2d');
const pixels=paint.createImageData(width,height),buf=new Uint32Array(pixels.data.buffer),depth=new Float32Array(width*height);
const {PI,sin,cos}=Math;
const smooth=k=>k<=0?0:k>=1?1:k*k*(3-2*k);
const gold='#ecc184';
function radial(x,y,rx,ry,c,a,b){
 ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,c);g.addColorStop(.52,a);g.addColorStop(1,b);ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
function text(value,x,y,size,color,face='DejaVu Sans',weight=400){
 ctx.font=weight+' '+size+'px "'+face+'"';ctx.fillStyle=color;ctx.fillText(value,x,y);
}
let model,history;
const cam=new T.OrthographicCamera(-1,1,1,-1,.1,80);
const beats=['Лисий прищур','Клятва стража','Приветствие','Подмигивание'];
const port=554;
function draw(obj,aim,h,offset,w){
 cam.left=-h*w/H;cam.right=-cam.left;cam.top=h;cam.bottom=-h;
 cam.position.copy(aim).add(offset);cam.lookAt(aim);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 raster([obj],cam,width,height,buf,depth);
 paint.putImageData(pixels,0,0);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(screen,w===port?0:port,0,w,H);
}
function frame(index,n){
 const b=ROSTER[index],key=b.id,id=frameFor(key),obj=model,t=n/fps;
 const tone=key<4?fog[id]:'#'+[1,3,5].map(i=>Math.round(parseInt(b.e.color.slice(i,i+2),16)*.39+13).toString(16).padStart(2,'0')).join('');
 // Both views use the exact same animated rig at the same instant.
 const action=n>=45,k=action?(n-45)/(N-46):n/44;
 const p=action?k+.071*sin(2*PI*k):k;
 const skill=key<4?0:b.rarity===3?3:b.rarity===2?2:1;
 const pose=action?moveFor(b,skill):'signature';
 const power=action?sin(p*PI)**2:0;
 const period=periodFor(key);
 obj.rotation.y=0;
 animateCreature(obj,p*period,{loop:true,pose,phase:p,travel:melee.has(pose)?power:0});
 obj.updateMatrixWorld(true);
 const head=obj.userData.rig.head;
 const face=head.getWorldPosition(new T.Vector3()),dir=new T.Vector3(0,0,1).applyQuaternion(head.getWorldQuaternion(new T.Quaternion()));
 const yAngle=Math.atan2(dir.x,dir.z),tilt=Math.asin(dir.y);
 const yaw=yAngle+[-.268,.213,.325,.207][id]+.176*cos(t*.923+.56);
 const h=[.486,.661,.539,.526][id]*(1-.071*sin(PI*k));
 face.y+=key===2?.061:.027;
 ctx.fillStyle='#100e20';ctx.fillRect(0,0,W,H);
 radial(276,365,601,552,tone,tone+'a4','#100e2000');
 draw(obj,face,h,new T.Vector3(10*sin(yaw),10*Math.tan(tilt*.728+.041),10*cos(yaw)),port);
 const fade=ctx.createLinearGradient(0,0,0,H);
 fade.addColorStop(0,'#100d1de3');fade.addColorStop(.24,'#1b102500');fade.addColorStop(.655,'#1b102500');fade.addColorStop(1,'#0e0716fe');
 ctx.fillStyle=fade;ctx.fillRect(0,0,port,H);
 text('B E A S T    / /    B R E A K',39,57,17,gold,'DejaVu Sans',700);
 text(b.name,34,621,66,'#fff0d9','DejaVu Serif',700);
 text(ROLES[b.role]+'   /   '+b.e.name,39,667,25,'#ffdea6');
 ctx.save();ctx.beginPath();ctx.rect(port,0,W-port,H);ctx.clip();
 const cx=(port+W)*.5;
 radial(cx,388,507,572,tone,tone+'99','#100e2000');
 for(let i=0;i<64;i++){
  const y=(i*163.8+810-t*(6+(i%6)))%807,x=port+(i*73.83)%741+14*cos(i+t*.57);
  ctx.fillStyle=i%3?'#ffd18d73':'#eecab2a8';
  ctx.beginPath();ctx.arc(x,y,.58+i%5*.23,0,PI*2);ctx.fill();
 }
 const extent=[1.721,1.77,1.898,1.799][id]+(key>=4?.169:0)+power*[.412,.163,.245,.237][id];
 const focus=[1.079,1.22,1.24,.992][id]+.084*power;
 const base=H*(.5+.493*focus/extent),facing=(key<4?[.724,-.488,.203,-.395][id]:angleFor(key))+[.184,.717,-.857,-.354][id]*power+.084*cos(t+.43);
 ctx.strokeStyle='#ffcb855e';ctx.lineWidth=1.6;
 for(const r of [272,282]){
  ctx.beginPath();ctx.ellipse(cx,base,r,.166*r,0,0,PI*2);ctx.stroke();
 }
 radial(cx,base,285,56,'#080417ee','#0c061a95','#0b051600');
 const aim=new T.Vector3([.069,0,-.045,.102][id]+[.226,.115,0,-.071][id]*power,focus,0);
 draw(obj,aim,extent,new T.Vector3(-10*sin(facing),1.376,10*cos(facing)),W-port);
 const project=pt=>{const a=pt.clone().project(cam);return {x:cx+a.x*(W-port)/2,y:(1-a.y)*H/2}};
 relics(ctx,obj,project,t,action?p:0,history);
 ctx.restore();
 ctx.fillStyle='#e7cda667';ctx.fillRect(port,0,1,H);
 ctx.shadowColor='#08041e';ctx.shadowBlur=6;
 text(action?b.skills[skill].name:(profiles[key]?.action??beats[id]),port+33,48,23,'#ffedcd','DejaVu Sans',700);
 ctx.shadowBlur=0;
 ctx.textAlign='right';text(String(index+1).padStart(2,'0')+'   /   '+ROSTER.length,W-36,48,18,gold);ctx.textAlign='left';
 ctx.fillStyle='#fff4bc35';ctx.fillRect(port+34,H-31,W-port-68,3);
 ctx.fillStyle=gold;ctx.fillRect(port+34,H-31,(W-port-68)*p,3);
 const alpha=1-smooth(n/5)*smooth((N-1-n)/5);
 ctx.fillStyle='rgba(16,14,32,'+alpha+')';ctx.fillRect(0,0,W,H);
}
if(process.argv.includes('test')){
 for(const [i,b] of ROSTER.entries()){
  model=makeCreature(b,{lod:1});history=[];
  frame(i,16);writeFileSync('/tmp/hero13-'+i+'.jpg',canvas.toBuffer('image/jpeg',96));
 }
}else{
 const single=process.argv.find(s=>s.startsWith('--hero='))?.split('=')[1];
 const proc=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r',String(fps),'-i','pipe:0','-an','-vcodec','libx264','-preset','veryfast','-threads','2','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',single?'/tmp/reel'+single+'.mp4':dst+'heroes.mp4'],{stdio:['pipe','ignore','inherit']});
 for(const [id,b] of ROSTER.entries()){
  if(single&&Number(single)!==b.id)continue;
  model=makeCreature(b,{lod:1});history=[];
  for(let n=0;n<N;n++){
   if(!(n%30))console.log('frame',id,n);
   frame(id,n);
   if(!proc.stdin.write(canvas.data()))await once(proc.stdin,'drain');
  }
  console.log(id,'ok');
 }
 proc.stdin.end();const [code]=await once(proc,'close');process.exitCode=code;
}

import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';
import {ROSTER} from '../dist/data.mjs';
import {moveFor,melee} from '../dist/motion.mjs';
import {atlasBounds} from '../dist/render-runtime.mjs';
import {raster} from '../dist/software.mjs';
import {mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const angles=[.23,Math.PI/2,Math.PI-.23];
const actions=['idle',0,1,2,3,'guard','burst','hit','defeat','victory'];
import {angleFor,periodFor} from '../dist/cast.mjs';
import {attachForm} from '../dist/awaken.mjs';

function exportSheet(file,w,h,down,atlas,folder='rigframes'){
 if(String(file).startsWith('form')){
  const args=['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-i','pipe:0',
   '-vf','scale=iw/'+down+':ih/'+down+':flags=lanczos','-c:v','libwebp','-quality','90','-frames:v','1',
   'dist/art/'+folder+'/'+file+'.webp'];
  const result=spawnSync('ffmpeg',args,{input:atlas});
  if(result.status!==0)throw result.error||Error(result.stderr.toString());
  console.log(file,w/down,h/down);
  return;
 }
 const encode=`from PIL import Image
import os,sys
w,h,down=map(int,sys.argv[1:4])
im=Image.frombytes("RGBA",(w,h),sys.stdin.buffer.read())
if down>1: im=im.resize((w//down,h//down),Image.Resampling.LANCZOS)
# Concurrent previews must always see a complete WebP.
out=sys.argv[4]
tmp=out+'.'+str(os.getpid())+'.tmp'
try:
 im.save(tmp,"WEBP",quality=92 if down>1 else 82,method=3)
 os.replace(tmp,out)
finally:
 if os.path.isfile(tmp):os.unlink(tmp)`;
 const result=spawnSync('python',['-c',encode,String(w),String(h),String(down),'dist/art/'+folder+'/'+file+'.webp'],{input:atlas,maxBuffer:160*1024*1024});
 if(result.status!==0)throw Error(result.stderr.toString());
 console.log(file,w/down,h/down);
}

// Front, side and rear are separate downloads for every hero. Each new battle
// sheet decodes to about 9 MiB, comparable to a legacy 15 x 10 sheet.
function bake(b,inspect=false,direction=-1,rest=false,form=false){
 const frames=inspect?12:16;
 const sample=2,W=(inspect?336:rest?224:112)*sample,H=(inspect?396:rest?264:132)*sample;
 const dirs=inspect?[angleFor(b.id)]:[angles[direction]];
 const keys=inspect||rest?['idle']:actions,width=W*frames*dirs.length,height=H*keys.length;
 const buf=new Uint32Array(W*H),depth=new Float32Array(W*H),tile=new Uint8Array(buf.buffer);
 const root=makeCreature(b,{lod:inspect?1:0}),atlas=Buffer.alloc(width*height*4);
 const awaken=form?attachForm(root):null;
 const extended=inspect&&b.id!==1&&b.id!==2;
 // Long wings need additional room on the horizontal team strip.
 const half=({4:1.946,14:2.117,28:2.351,55:1.817})[b.id]??1.75;
 const {x,y}=form?{x:2.55,y:2.55*132/112}:inspect?(extended?{x:half,y:half*132/112}:{x:1.69*112/132,y:1.69}):atlasBounds(b.id);
 const cam=new T.OrthographicCamera(-x,x,y,-y,.1,100);
 cam.position.set(0,inspect?2.16:5.75,9.5);cam.lookAt(0,inspect?1.218:1.32,0);cam.updateMatrixWorld(true);
 for(let row=0;row<keys.length;row++)for(let d=0;d<dirs.length;d++)for(let f=0;f<frames;f++){
  const key=keys[row],pose=typeof key==='number'||['guard','burst'].includes(key)?moveFor(b,key):key;
  const p=key==='idle'?0:f/(frames-1);
  root.rotation.set(0,dirs[d],0);root.position.set(0,0,0);
  const t=row?p:periodFor(b.id)*f/frames;
  animateCreature(root,t,{pose,phase:p,loop:row===0,travel:melee.has(pose)?Math.sin(p*Math.PI)*.55:0});
  awaken?.(true,t);
  raster([root],cam,W,H,buf,depth);
  for(let y=0;y<H;y++){const off=((row*H+y)*width+(d*frames+f)*W)*4;atlas.set(tile.subarray(y*W*4,(y+1)*W*4),off)}
 }
 const suffix=inspect?'-idle':direction>0?'-'+direction:'';
 exportSheet((form?'form':'')+b.id+suffix,width,height,sample,atlas,rest?'stances':'rigframes');
}
mkdirSync('dist/art/stances',{recursive:true});
const forms=process.argv.includes('--forms');
const targets=forms?[0,1]:process.argv.slice(2).map(Number);
for(const b of ROSTER.filter(b=>!targets.length||targets.includes(b.id))){
  if(forms){
   bake(b,false,0,true,true);
   bake(b,false,0,false,true);
   continue;
  }
  if(!process.env.STANCES_ONLY)bake(b,true);
  if(process.env.IDLE_ONLY)continue;
  for(let d of [0,1,2]){
   if(!process.env.STANCES_ONLY)bake(b,false,d);
   bake(b,false,d,true);
  }

}

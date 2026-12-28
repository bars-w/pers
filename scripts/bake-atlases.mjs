import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';
import {ROSTER} from '../dist/data.mjs';
import {moveFor,melee} from '../dist/motion.mjs';
import {raster} from '../dist/software.mjs';
import {spawnSync} from 'node:child_process';
const W=112,H=132,F=5,ANGLES=[.23,Math.PI/2,Math.PI-.23],keys=['idle',0,1,2,3,'guard','burst','hit','defeat','victory'];
const width=W*F*ANGLES.length,height=H*keys.length,cam=new T.OrthographicCamera(-1.85,1.85,2.18,-2.18,.1,100);
cam.position.set(0,5.75,9.5);cam.lookAt(0,1.32,0);cam.updateMatrixWorld(true);
const anchor=new T.Vector3(0,0,0).project(cam);console.log('anchor',.5-anchor.y*.5);
const buf=new Uint32Array(W*H),depth=new Float32Array(W*H),tile=new Uint8Array(buf.buffer);
const targets=process.argv.slice(2).map(Number);
for(const b of ROSTER.filter(b=>!targets.length||targets.includes(b.id))){
 let root=makeCreature(b,{lod:0}),atlas=Buffer.alloc(width*height*4);
 for(let row=0;row<keys.length;row++)for(let d=0;d<ANGLES.length;d++)for(let f=0;f<F;f++){
  const key=keys[row],pose=typeof key==='number'||['guard','burst'].includes(key)?moveFor(b,key):key,p=key==='idle'?0:[0,.23,.47,.71,.96][f];
  root.rotation.set(0,ANGLES[d],0);root.position.set(0,0,0);
  animateCreature(root,f*.17,{pose,phase:p,travel:melee.has(pose)?Math.sin(p*Math.PI)*.55:0});
  raster([root],cam,W,H,buf,depth);
  for(let y=0;y<H;y++){const off=((row*H+y)*width+(d*F+f)*W)*4;atlas.set(tile.subarray(y*W*4,(y+1)*W*4),off)}
 }
 const result=spawnSync('python',['-c','from PIL import Image; import sys; w,h=map(int,sys.argv[1:3]); im=Image.frombytes("RGBA",(w,h),sys.stdin.buffer.read()); im.save(sys.argv[3],"WEBP",quality=82,method=3)',String(width),String(height),'dist/art/rigframes/'+b.id+'.webp'],{input:atlas,maxBuffer:40*1024*1024});
 if(result.status!==0)throw Error(result.stderr.toString());console.log(b.id,b.name);
}

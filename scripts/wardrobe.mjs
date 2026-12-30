// Two rows per hero, matching the existing twelve-frame parade animation.
// Run from the repository root with sharp installed. No build step at launch.
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';
import {ROSTER} from '../dist/data.mjs';
import {angleFor,periodFor} from '../dist/cast.mjs';
import {raster} from '../dist/software.mjs';
const sharp=createRequire(import.meta.url)('sharp');
const w=336,h=396,frames=12,width=w*frames,height=h*2;
const buf=new Uint32Array(w*h),depth=new Float32Array(w*h),tile=Buffer.from(buf.buffer);
mkdirSync('dist/art/wardrobe',{recursive:true});
const ids=process.argv.slice(2).map(Number);
for(const b of ROSTER.filter(b=>!ids.length||ids.includes(b.id))){
 const sheet=Buffer.alloc(width*height*4);
 const half=({4:1.946,14:2.117,28:2.351,55:1.817})[b.id]??1.75;
 const cam=new T.OrthographicCamera(-half,half,half*h/w,-half*h/w,.1,100);
 cam.position.set(0,2.16,9.5);cam.lookAt(0,1.218,0);cam.updateMatrixWorld(true);
 for(const [row,style] of ['jade','eclipse'].entries()){
  const root=makeCreature(b,{lod:0,style});
  root.rotation.y=angleFor(b.id);
  for(let f=0;f<frames;f++){
   animateCreature(root,periodFor(b.id)*f/frames,{pose:'idle',phase:0,loop:true});
   raster([root],cam,w,h,buf,depth);
   for(let j=0;j<h;j++)tile.copy(sheet,((row*h+j)*width+f*w)*4,j*w*4,(j+1)*w*4);
  }
 }
 const file='dist/art/wardrobe/'+b.id+'.webp';
 await sharp(sheet,{raw:{width,height,channels:4}}).resize(width/2,height/2).webp({quality:89}).toFile(file);
 console.log(file);
}

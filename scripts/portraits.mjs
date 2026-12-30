// Orthographic portrait renders use the same animated meshes as the game.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
const path=process.env.MESH_PATH||'../dist';
const {T,makeCreature,animateCreature}=await import(path+'/creatures.mjs');
const {getBeast}=await import(path+'/data.mjs');
const {raster}=await import(path+'/software.mjs');
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const ids=process.argv.slice(2).map(Number);
if(!ids.length)ids.push(4,14,28,45,7,20,36,55,5,40,51,54,6,17,22,33,0,1,2,3);
const size=+(process.env.PIXELS||538),cols=Math.min(4,ids.length);
const canvas=createCanvas(size*cols,size*Math.ceil(ids.length/cols)),ctx=canvas.getContext('2d');
const W=size*2,surface=createCanvas(W,W),ink=surface.getContext('2d'),image=ink.createImageData(W,W);
const pixels=new Uint32Array(image.data.buffer),depth=new Float32Array(pixels.length);
for(const [i,id] of ids.entries()){
 const b=getBeast(id),m=makeCreature(b,{lod:2}),rig=m.userData.rig;
 let t=[14,45].includes(id)?.39:.17;
 animateCreature(m,t);m.updateMatrixWorld(true);
 if(rig.eyes[0].scale.y<.865)animateCreature(m,t+.43);
 m.updateMatrixWorld(true);
 const target=rig.head.getWorldPosition(new T.Vector3()),s=rig.head.getWorldScale(new T.Vector3()).y;
 const dir=new T.Vector3(0,0,1).applyQuaternion(rig.head.getWorldQuaternion(new T.Quaternion()));
 // Keep the staff, shield and blades clear of the face.
 const offset=Number(process.env.YAW??(id===1||id===2||id===3?-.402:.526)),yaw=Math.atan2(dir.x,dir.z)-offset;
 const range=s*Number(process.env.RANGE??1.124);
 const cam=new T.OrthographicCamera(-range,range,range,-range,.1,80);
 target.y-=s*.084;
 cam.position.copy(target).add(new T.Vector3(10*Math.sin(yaw),dir.y*7+.354,10*Math.cos(yaw)));
 cam.lookAt(target);cam.updateMatrixWorld(true);
 raster([m],cam,W,W,pixels,depth);ink.putImageData(image,0,0);
 const x=i%cols*size,y=Math.floor(i/cols)*size;
 ctx.fillStyle='#160f24';ctx.fillRect(x,y,size,size);
 const g=ctx.createRadialGradient(x+size*.39,y+size*.413,0,x+size*.42,y+size*.42,size*.663);
 g.addColorStop(0,b.e.color+'cd');g.addColorStop(.59,b.e.color+'50');g.addColorStop(1,'#140c22');
 ctx.fillStyle=g;ctx.fillRect(x,y,size,size);
 ctx.imageSmoothingQuality='high';ctx.drawImage(surface,x,y,size,size);
}
writeFileSync(process.env.FILE||'design/build-v15/portraits.jpg',canvas.toBuffer('image/jpeg',96));

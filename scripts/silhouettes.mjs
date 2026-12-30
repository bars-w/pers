// Fixed angle, scale and floor height. All silhouettes come from the game meshes.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';
import {ROSTER,ROLES} from '../dist/data.mjs';
import {raster} from '../dist/software.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const W=2000,H=1680,S=374,pad=41,dx=386,dy=376;
const canvas=createCanvas(W,H),ctx=canvas.getContext('2d');
const card=createCanvas(S*2,S*2),ink=card.getContext('2d');
const pixels=ink.createImageData(S*2,S*2),rgba=new Uint32Array(pixels.data.buffer),depth=new Float32Array(S*S*4);
const cam=new T.OrthographicCamera(-2.082,2.082,2.082,-2.082,.1,80);
cam.position.set(0,5.75,9.5);cam.lookAt(0,1.32,0);cam.updateMatrixWorld(true);
const text=(str,x,y,size,c,font='DejaVu Sans')=>{ctx.fillStyle=c;ctx.font='bold '+size+'px "'+font+'"';ctx.fillText(str,x,y)};
ctx.fillStyle='#efe4ce';ctx.fillRect(0,0,W,H);
text('BEAST // BREAK',pad,62,28,'#974d34');
text('Силуэты на арене',pad,136,54,'#2b1d31','DejaVu Serif');
ctx.textAlign='right';text('Один ракурс и масштаб для всех героев',W-pad,131,28,'#764c3d');
for(const [row,role] of Object.keys(ROLES).entries()){
 const y=161+row*dy;
 for(const [col,b] of ROSTER.filter(b=>b.role===role).entries()){
  const x=pad+col*dx,m=makeCreature(b,{lod:0});
  m.rotation.y=.23;animateCreature(m,.23);m.updateMatrixWorld(true);
  raster([m],cam,2*S,2*S,rgba,depth);
  for(let i=0;i<rgba.length;i++)if(rgba[i])rgba[i]=0xff301e21;
  ink.putImageData(pixels,0,0);
  ctx.save();ctx.beginPath();ctx.roundRect(x,y,S,dy-14,21);ctx.clip();
  ctx.fillStyle='#fbf2df';ctx.fillRect(x,y,S,dy-14);
  ctx.imageSmoothingQuality='high';ctx.drawImage(card,x,y-37,S,S);
  ctx.textAlign='center';text(b.name,x+S/2,y+338,28,'#81452e','DejaVu Serif');
  ctx.restore();
 }
}
writeFileSync('design/build-v14/silhouettes.png',canvas.toBuffer('image/png'));

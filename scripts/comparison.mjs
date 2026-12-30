// Inputs are the two unlabelled boards from scripts/portraits.mjs at the same camera angle.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {getBeast} from '../dist/data.mjs';
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas');
const dest='design/build-v15/';
if(!process.argv[2])throw Error('Supply a v14 portrait board as the first argument.');
const old=await loadImage(process.argv[2]),now=await loadImage(dest+'portraits.jpg');
const ids=[4,14,28,45,7,20,36,55,5,40,51,54,6,17,22,33,0,1,2,3];
const subjects=[14,45,4,17,5,51,20,55];
const S=420,P=42,G=32,M=6,header=196,line=S+84,span=S*2+M;
const W=P*2+2*span+G,H=header+4*line+12,canvas=createCanvas(W,H),ctx=canvas.getContext('2d');
const type=(s,x,y,px,col,face='Sans')=>{
 ctx.font='bold '+px+'px "DejaVu '+face+'"';ctx.fillStyle=col;ctx.fillText(s,x,y);
};
ctx.fillStyle='#100e19';ctx.fillRect(0,0,W,H);
ctx.imageSmoothingQuality='high';
type('BEAST  //  BREAK',P,55,26,'#eeb773');
type('Портреты героев',P,123,55,'#ffefd8','Serif');
ctx.textAlign='right';
type('ИГРОВЫЕ  3D-МОДЕЛИ',W-P,54,22,'#bbadcd');
type('Один ракурс  /  две версии',W-P,116,29,'#e2d4d7');
ctx.textAlign='left';
for(const [i,id] of subjects.entries()){
 const b=getBeast(id),left=P+i%2*(span+G),y=header+Math.floor(i/2)*line,index=ids.indexOf(id);
 for(const [j,board] of [old,now].entries()){
  const x=left+j*(S+M),s=board.width/4;
  if(i<2)type(j?'СЕЙЧАС    /    V15':'РАНЬШЕ    /    V14',x,header-18,23,j?'#f7cf8e':'#bcb0cb');
  ctx.save();
  ctx.beginPath();ctx.roundRect(x,y,S,S,j?[2,18,0,0]:[18,2,0,0]);ctx.clip();
  ctx.drawImage(board,(index%4)*s,Math.floor(index/4)*s,s,s,x,y,S,S);
  ctx.restore();
 }
 ctx.fillStyle='#201a2a';ctx.beginPath();ctx.roundRect(left,y+S,span,62,[0,0,14,14]);ctx.fill();
 type(b.name,left+22,y+S+42,30,'#f9e6d3','Serif');
 ctx.textAlign='right';type(b.e.name,left+span-24,y+S+40,24,b.e.color);ctx.textAlign='left';
}
writeFileSync(dest+'comparison.jpg',canvas.toBuffer('image/jpeg',96));

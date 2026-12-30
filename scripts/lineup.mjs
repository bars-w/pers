// Render a contact sheet from the actual animated character rigs, without portrait art.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';
import {ROSTER,ROLES,RARITIES} from '../dist/data.mjs';
import {angleFor} from '../dist/cast.mjs';
import {raster} from '../dist/software.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const style=process.argv[3]||'classic',next=style!=='classic';
if(!['jade','eclipse','classic'].includes(style))throw Error('Use classic, jade or eclipse');
const S=456,H=458,top=166,pad=54,gap=13,W=S*5+pad*2+gap*4,R=H+143;
const canvas=createCanvas(W,top+R*4+pad),ctx=canvas.getContext('2d');
const c=createCanvas(S*2,H*2),screen=c.getContext('2d'),pixels=screen.createImageData(S*2,H*2);
const rgba=new Uint32Array(pixels.data.buffer),depth=new Float32Array(S*H*4);
const text=(v,x,y,s,color,font='DejaVu Sans',weight='bold')=>{ctx.fillStyle=color;ctx.font=weight+' '+s+'px "'+font+'"';ctx.fillText(v,x,y)};
ctx.fillStyle='#100e1a';ctx.fillRect(0,0,W,canvas.height);
text('BEAST // BREAK',pad,66,33,'#f3ca79');
text(next?(style==='jade'?'Нефрит':'Затмение'):'Двадцать героев',pad,128,54,'#fceacf','DejaVu Serif');
ctx.textAlign='right';text('ИГРОВЫЕ МОДЕЛИ    /    '+(next?'16':'15'),W-pad,66,20,'#b3a5bf');
let x=W-pad;
for(const tier of RARITIES.toReversed()){
 text(tier.name,x,123,24,tier.color);
 x-=ctx.measureText(tier.name).width+44;
}
const cam=new T.OrthographicCamera(-1,1,1,-1,.1,100);
for(const [row,role] of Object.keys(ROLES).entries()){
 const y=top+row*R+44;
 ctx.textAlign='left';text(ROLES[role].toUpperCase(),pad,y-14,24,'#dbc3a5');
 const a=ctx.measureText(ROLES[role].toUpperCase()).width;
 ctx.fillStyle='#594052';ctx.fillRect(pad+a+18,y-23,W-pad*2-a-18,2);
 const heroes=ROSTER.filter(b=>b.role===role);
 for(const [col,b] of heroes.entries()){
  const x=pad+col*(S+gap),m=makeCreature(b,{lod:2,style}),colour=b.e.color;
  m.rotation.y=angleFor(b.id);
  animateCreature(m,[14,45].includes(b.id)?.39:.17);m.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(m,true);bounds.min.y=Math.min(0,bounds.min.y);
  const target=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
  const range=Math.max(size.y*S/H,size.x)*.55;
  cam.left=-range;cam.right=range;cam.top=range*H/S;cam.bottom=-cam.top;cam.updateProjectionMatrix();
  cam.position.copy(target).add(new T.Vector3(0,.82,10));cam.lookAt(target);cam.updateMatrixWorld(true);
  raster([m],cam,S*2,H*2,rgba,depth);screen.putImageData(pixels,0,0);
  ctx.save();ctx.beginPath();ctx.roundRect(x,y,S,H+68,19);ctx.clip();
  ctx.fillStyle='#201a2a';ctx.fillRect(x,y,S,H+68);
  const g=ctx.createRadialGradient(x+S*.53,y+H*.47,8,x+S*.53,y+H*.47,S*.68);g.addColorStop(0,(next?(style==='jade'?'#149888':'#aa4ecc'):colour)+'77');g.addColorStop(1,'#1d1728');
  ctx.fillStyle=g;ctx.fillRect(x,y,S,H);
  ctx.save();ctx.translate(x+S*.5,y+H*.5+S*target.y/(range*2));ctx.scale(1,.17);
  let shadow=ctx.createRadialGradient(0,0,10,0,0,S*.35);shadow.addColorStop(0,'#0b0415c7');shadow.addColorStop(1,'#0b041500');ctx.fillStyle=shadow;ctx.fillRect(-S*.39,-S*.39,S*.78,S*.78);ctx.restore();
  ctx.imageSmoothingQuality='high';ctx.drawImage(c,x,y,S,H);
  ctx.textAlign='left';text(b.name,x+21,y+H+43,31,RARITIES[b.rarity].color,'DejaVu Serif');
  ctx.textAlign='right';text(b.e.name,x+S-21,y+H+41,23,colour);
  ctx.restore();
 }
}
writeFileSync(process.argv[2]||(next?'design/build-v16/'+style+'.jpg':'design/build-v15/roster.jpg'),canvas.toBuffer('image/jpeg',next?92:96));

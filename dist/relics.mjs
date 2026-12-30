import {T} from './sculpt.mjs';
const {sin,cos,PI}=Math;
const sat=x=>Math.max(0,Math.min(1,x));
const point=new T.Vector3();
// Weapon-space sampling. The same curved blade, gauntlet and orbiting staff
// gem drive the effects in live inspection, the showroom and the action reel.
export function relics(ctx,model,project,t,p,history=[]){
 const r=model.userData.rig,id=r.D.frame;
 if(id==null||!r.feet)return;
 model.updateMatrixWorld(true);
 const at=(joint,x,y,z)=>project(point.set(x,y,z).applyMatrix4(joint.matrixWorld));
 const intensity=sat((p-.126)*3.1)*sat((.806-p)*4.5);
 const flash=sat(1-Math.abs(p-.47)*9.25);
 const unit=(joint)=>{
  const a=at(joint,0,0,0),b=at(joint,1,0,0),c=at(joint,0,1,0),d=at(joint,0,0,1);
  return Math.hypot(a.x-b.x,a.x-c.x,a.x-d.x);
 };
 const scale=unit(r.waist);
 if(!scale)return;
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 const glow=({x,y},radius,hue,alpha)=>{
  const g=ctx.createRadialGradient(x,y,0,x,y,radius);
  g.addColorStop(0,hue);g.addColorStop(.33,hue+'95');g.addColorStop(1,hue+'00');
  ctx.globalAlpha=sat(alpha);ctx.fillStyle=g;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
 };
 const stroke=(path,color,width,alpha)=>{
  ctx.globalAlpha=sat(alpha);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
  path.forEach(({x,y},i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
 };
 const star=({x,y},size,angle,hue,alpha)=>{
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.fillStyle=hue;ctx.globalAlpha=sat(alpha);
  ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(.126*size,-.196*size);ctx.lineTo(.726*size,0);
  ctx.lineTo(.126*size,.196*size);ctx.lineTo(0,size);ctx.lineTo(-.126*size,.196*size);
  ctx.lineTo(-.726*size,0);ctx.lineTo(-.126*size,-.196*size);ctx.closePath();ctx.fill();ctx.restore();
 };
 const spark=(pos,i,a,hue,n)=>{
  const v=(t*1.521+i*.381)%1,k=i*2.39,b=v*n;
  const x=pos.x+scale*b*cos(k),y=pos.y+scale*b*(sin(k)-.46);
  star({x,y},scale*(.007+.031*sin(v*PI)),t+2*i,hue,a*(1-v));
 };
 if(r.wild){
  const gem=at(r.strike,0,0,0),color=r.D.b.e.color;
  glow(gem,scale*(.148+.241*flash),color,.71*intensity);
  if(intensity)for(let i=0;i<11;i++)spark(gem,i,intensity,color,.467);
  star(gem,scale*.236*flash,t,color,flash);ctx.restore();return;
 }
 if(id===1||id===2){
  const healer=id===2;
  const gem=healer?at(r.grip,0,1.032,0):at(r.hands[1],0,-.485,.065);
  const c=r.D.look?r.D.b.e.color:healer?'#76ffd4':'#ffb534';
  glow(gem,(.227+.099*intensity+.035*cos(t*5))*scale,healer?'#ffcd52':c,(healer?.41:.016)+.521*intensity);
  if(healer){
   star(gem,(.136+.076*cos(t*3))*scale,t*.616,'#fff6b8',.59);
   for(let j=0;j<7;j++){
    const a=2*PI*j/7+t*1.332;
    const bead=at(r.grip,.251*cos(a),1.032+.13*sin(a),.171*sin(a));
    star(bead,scale*(.017+.01*cos(t*4+j)),a,'#dbffac',.42+.45*intensity);
   }
  }
  if(intensity>.03){
   for(let i=0;i<32;i++)spark(gem,i,intensity,c,.542);
   for(let j=0;j<2;j++){
    const radius=scale*(healer?.375:.252)*(1+j*.21+flash*.42);
    const line=Array.from({length:44},(_,i)=>{
     const a=t*(j?1:-1)*3+i*.126;
     return {x:gem.x+cos(a)*radius,y:gem.y+sin(a)*radius};
    });
    stroke(line,j?'#ffe290':c,(j?.004:.011)*scale,intensity*.61);
    star(line.at(-1),scale*.058,t,c,intensity);
   }
  }
 }else r.weapons.forEach((sword,i)=>{
  const k=i?1:-1,fire=id===0,length=fire?.766:.557;
  const blade=(u,x=0,z=0)=>at(sword,-k*.236*u**3+x,.13+length*u,z);
  const color=r.D.look?r.D.b.e.color:fire?'#ff5715':'#1c9cff',lit=r.D.look?'#fff5cf':fire?'#ffe683':'#91faff';
  const base=blade(.04),tip=blade(1);
  const points=Array.from({length:11},(_,n)=>blade(n/10));
  const tail=history[i]??=[];
  if(!p||tail.length&&p<=tail.at(-1).p)tail.length=0;
  if(p>.174&&p<.779){
   tail.push({p,base,tip});
   while(tail[0]?.p<p-.113||tail.length>16)tail.shift();
   for(let j=1;j<tail.length;j++){
    const a=tail[j-1],b=tail[j];
    const d=j/tail.length*intensity;
    ctx.fillStyle=color;ctx.globalAlpha=.329*d;
    ctx.beginPath();ctx.moveTo(a.base.x,a.base.y);ctx.lineTo(a.tip.x,a.tip.y);
    ctx.lineTo(b.tip.x,b.tip.y);ctx.lineTo(b.base.x,b.base.y);ctx.closePath();ctx.fill();
    stroke([a.tip,b.tip],lit,scale*.016,d);
   }
  }
  for(const n of [2,5,8])glow(points[n],scale*(.137+.082*intensity),color,.423+.194*intensity);
  stroke(points,lit,scale*.012,.786);
  if(fire){
   for(let j=0;j<8;j++){
    const u=(t*1.83+j*.279)%1;
    const v=j*.096+.102;
    const pos=blade(v);
    const w=sin(u*PI)*(.025+.015*intensity)*scale,d=scale*(.103+.11*intensity)*u;
    ctx.globalAlpha=(1-u)*.835;ctx.fillStyle=j%3?color:lit;
    ctx.beginPath();ctx.moveTo(pos.x-w,pos.y);
    ctx.quadraticCurveTo(pos.x+w*1.8,pos.y-d*.541,pos.x-w*.49,pos.y-d-w*2);
    ctx.quadraticCurveTo(pos.x+w*2.1,pos.y-d*.293,pos.x+w,pos.y);ctx.fill();
   }
  }else{
   const arc=points.map(({x,y},j)=>{
    const d=scale*.031*sin(j*PI/10);
    return {x:x+sin(54*t+13.81*j)*d,y:y+cos(48*t-j*2.3)*d};
   });
   stroke(arc,lit,scale*.006,.754);
  }
  for(let n=0;n<12;n++)spark(points[n%10],n,.513+.461*intensity,lit,.207);
  star(tip,scale*(.031+.065*intensity),t*.88,lit,.733);
 });
 ctx.restore();
}

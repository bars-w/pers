// Synchronized action and reaction for the offline viewer and the video.
// Uses the same rigs, movement, reach and weapon sockets as the game.
import {T} from './sculpt.mjs';
import {animateCreature,melee,moveFor} from './motion.mjs';
import {reach,smooth,stride,parry} from './footwork.mjs';
const {sin,cos,PI}=Math;
export const partners={0:1,1:3,2:0,3:2,4:7,5:4,6:5,7:6,14:20,17:14,20:22,22:17,28:36,33:40,36:33,40:28,45:55,51:45,54:55,55:54};
const interval=(p,a,b)=>smooth((p-a)/(b-a));
const hit=.47;
export function spar(a,b,hero,skill,phase,t){
 const id=a.userData.rig.D.frame,pose=moveFor(hero,skill),close=melee.has(pose);
 const {travel,lift}=close?stride(hero.id,pose,phase):{travel:0,lift:0};
 const block=pose==='slash'&&b.userData.rig.D.id===1;
 const end=reach(hero.id,pose,b.userData.rig.D.id,cos(.313)),gap=3.844;
 const support=['shield','heal','teamheal'].includes(hero.skills[skill].type);
 const push=support?0:interval(phase,.469,.611)*(1-interval(phase,.714,.985));
 const side=id===3?-1:1;
 const flinch=!support&&phase>hit&&phase<.886?(phase-hit)/.416:0;
 const force=id===1?.425:id===0?.332:.254;
 a.position.set(side*(-gap*.5+(gap-end)*travel),lift,0);
 b.position.set(side*(gap*.5+force*push),.086*sin(PI*flinch),0);
 a.rotation.set(0,side*(PI*.5-.338*(1-interval(phase,.18,.38)*(1-interval(phase,.6,.87)))),0);
 b.rotation.set(0,-side*(PI*.5-.313-.286*push),0);
 animateCreature(a,t,{pose,phase,travel});
 animateCreature(b,t+.347,{pose:flinch?'hit':'idle',phase:flinch,active:true});
 a.updateMatrixWorld(true);b.updateMatrixWorld(true);
 const rig=a.userData.rig,other=b.userData.rig;
 const contactPoint=block?parry(a,b,phase,cos(.313)):null;
 const socket=id===2?rig.grip:id===1?rig.hands[1]:rig.weapons[1];
 const point=rig.wild?rig.strike.getWorldPosition(new T.Vector3()):socket.localToWorld(id===2?new T.Vector3(0,1.032,0):id===1?
   new T.Vector3(0,-.469,.051):new T.Vector3(-.236,id===0?.896:.687,0));
 const receiver=support?rig:other;
 const target=contactPoint??receiver.target?.getWorldPosition(new T.Vector3())??receiver.body.localToWorld(new T.Vector3(0,.381,.174));
 if(rig.wild&&receiver.chest&&close&&!support){
  for(const zone of [receiver.chest,receiver.lower]){
   if(!zone||point.y>=target.y)break;
   const lower=zone.getWorldPosition(new T.Vector3());
   if(target.y>lower.y)target.lerp(lower,Math.min(1,(target.y-point.y)/(target.y-lower.y)));
  }
  // Follow the line of attack on the ground, letting flying actors also
  // correct their altitude on the way in. Never pull a planted foot off court.
  const weight=interval(phase,.242,hit)*(1-interval(phase,hit,.674));
  const offset=target.clone().sub(point);
  if(rig.feet.length||hero.id===36)offset.y=0;
  offset.clampLength(0,1.14).multiplyScalar(weight);
  a.position.add(offset);point.add(offset);a.updateMatrixWorld(true);
 }
 return {id,hue:hero.id>=4?hero.e.color:null,side,phase,pose,point,target,travel,close,support,contact:interval(phase,.311,hit)*(1-interval(phase,hit,.728))};
}
// Projected contact sparks are anchored to the actual knuckles or blade.
// Neri's spell crosses the space between the staff and the opponent.
export function impact(ctx,state,project,unit){
 const {phase:p,id,point,target,side,close,support}=state;
 if(p<.226||p>.804)return;
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 const hue=state.hue??['#ff8032','#ffc36a','#52fff3','#639cff'][id];
 const glow=(a,w,alpha)=>{
  const g=ctx.createRadialGradient(a.x,a.y,0,a.x,a.y,w);
  g.addColorStop(0,'#fffae8');g.addColorStop(.21,hue);g.addColorStop(1,hue+'00');
  ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(a.x-w,a.y-w,w*2,w*2);
 };
 const u=Math.max(0,Math.min(1,(p-.255)/.215));
 const projectile=q=>{
  const v=point.clone().lerp(target,q);v.y+=.428*sin(q*PI);
  return project(v);
 };
 if(support){
  const c=project(target),f=state.contact;
  glow(c,unit*1.14,.186*f);
  for(let i=0;i<28;i++){
   const k=(i*.382+p*1.77)%1,theta=i*2.3999+4*p;
   const x=c.x+unit*.884*cos(theta),y=c.y+unit*(1.21-2.18*k+.089*sin(theta));
   glow({x,y},(.039+.031*sin(PI*k))*unit,f*.84*sin(PI*k));
  }
  ctx.restore();return;
 }
 if(!close&&p<hit){
  for(let n=0;n<12;n++){
   const k=n/12;
   glow(projectile(Math.max(0,u-k*.314)),(.143-.088*k)*unit,.517*(1-k));
  }
  glow(projectile(u),.257*unit,.783);
 }
 if(p<hit){ctx.restore();return}
 const q=(p-hit)/.334;
 const a=project(!close?target:point.clone().lerp(target,.185));
 const strike=project(target);
 const x=a.x+(strike.x-a.x)*interval(p,.48,.577);
 const y=a.y+(strike.y-a.y)*interval(p,.48,.577);
 glow({x,y},(.181+.336*q)*unit,.821*(1-q)**3);
 const radius=unit*(.178+.723*(1-(1-q)**3));
 for(let j=0;j<2;j++){
  ctx.beginPath();ctx.ellipse(x,y,radius*(.44+j*.31),radius*(.911+j*.081),-side*.203,.47,PI*1.893);
  ctx.strokeStyle=j?'#fffbd9':hue;ctx.lineWidth=(j?.005:.028)*unit;ctx.globalAlpha=(1-q)**4;ctx.stroke();
 }
 for(let j=0;j<30;j++){
  const theta=j*2.3999,sp=.468+.511*((j*31)%23)/23;
  const r=unit*sp*(.068+1.178*(1-(1-q)**2)),l=unit*sp*(1-q)**3*(j%3?.199:.473);
  const x1=x+r*(cos(theta)+.146*side),y1=y+r*sin(theta)+.343*q*q*unit;
  ctx.globalAlpha=(1-q)**1.734;ctx.lineWidth=(.005+.014*(j%4)/4)*unit;ctx.strokeStyle=j%3?hue:'#ffefd4';
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x1+l*cos(theta),y1+l*sin(theta));ctx.stroke();
 }
 ctx.restore();
}
export function shadows(ctx,models,project,unit){
 for(const obj of models){
  const pos=obj.position.clone();pos.y=0;
  const center=project(pos);
  ctx.save();
  ctx.translate(center.x,center.y);ctx.scale(unit,unit*.222);
  const g=ctx.createRadialGradient(0,0,.024,0,0,1.136);
  g.addColorStop(0,'#1c1029ab');g.addColorStop(1,'#29133000');
  ctx.fillStyle=g;ctx.fillRect(-1.156,-1.156,2.312,2.312);ctx.restore();
  for(const foot of obj.userData.rig.feet){
   const sole=foot.localToWorld(new T.Vector3(0,-.115,.077));
   const h=Math.max(0,sole.y);sole.y=0;
   const a=project(sole);
   ctx.save();ctx.globalAlpha=Math.max(.083,1-3.661*h);
   ctx.translate(a.x,a.y);ctx.scale(unit*.312,unit*.071);
   const spot=ctx.createRadialGradient(0,0,.09,0,0,1);
   spot.addColorStop(0,'#160d24e5');spot.addColorStop(1,'#27152e00');
   ctx.fillStyle=spot;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
 }
}

// Same orthographic framing in the offline model viewer and the action reel.
export function track(cam,state,actors,w,h,{scale=1,yaw=0,pitch=.136}={}){
 const ratio=w/h,travel=state.travel;
 const aim=(actors[0].position.x+actors[1].position.x)/2;
 const focus=1.21+.068*travel,extent=Math.max(1.8-.122*travel,(3.89-(state.id===0?.518:1.024)*travel)/ratio)/scale;
 cam.left=-extent*ratio;cam.right=extent*ratio;cam.top=extent;cam.bottom=-extent;
 cam.position.set(aim+10*sin(yaw)*cos(pitch),focus+10*sin(pitch),10*cos(yaw)*cos(pitch));
 cam.lookAt(aim,focus,0);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 const project=p=>{const v=p.clone().project(cam);return {x:(1+v.x)*w/2,y:(1-v.y)*h/2}};
 return {project,unit:h/(extent*2)};
}
export function courtyard(ctx,art,actors,project,unit){
 const {width:w,height:h}=ctx.canvas;
 const floor=project(new T.Vector3()),aspect=art.width/art.height;
 const hh=Math.max(h,w/aspect,unit*4.29),ww=hh*aspect;
 const x=Math.min(0,Math.max(w-ww,floor.x-ww*.5));
 const y=Math.min(0,Math.max(h-hh,floor.y-hh*.693));
 ctx.drawImage(art,x,y,ww,hh);
 const shade=ctx.createLinearGradient(0,0,0,h);
 shade.addColorStop(0,'#110925e3');shade.addColorStop(.4,'#200f386c');
 shade.addColorStop(.77,'#21133445');shade.addColorStop(1,'#180f2aba');
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
 shadows(ctx,actors,project,unit);
}

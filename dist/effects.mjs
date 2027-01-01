import {melee} from './motion.mjs';
const {PI,sin,cos}=Math,tau=2*PI,sat=x=>Math.min(1,Math.max(0,x)),fract=x=>x-Math.floor(x);
const tint={ember:'#ff5125',wind:'#5affbf',volt:'#ffdc41',terra:'#ffad42',tide:'#35dfff',shade:'#cb5aff',lumen:'#fff387'};
function glow(c,x,y,r,color,strength=.75){
 if(!(r>0))return;
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(.22,color);g.addColorStop(1,color+'00');
 c.save();c.globalAlpha*=strength;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}
function arc(c,x,y,r,col,lw,h=1,s=0,e=tau,rotation=0){
 c.beginPath();c.ellipse(x,y,r,r*h,rotation,s,e);c.strokeStyle=col;c.lineWidth=lw;c.stroke()
}
function rays(c,x,y,r,n,col,phase,t){
 c.save();c.translate(x,y);c.rotate(t);c.fillStyle=col;
 for(let i=0;i<n;i++){
  c.rotate(tau/n);let d=r*(.187+fract(i*3.419)*.816)*phase;
  let l=r*(.047+fract(i*2.425)*.209)*(1-phase);
  c.beginPath();c.moveTo(d,0);c.lineTo(d+l,.091*l);c.lineTo(d+l*1.41,0);c.lineTo(d+l,-.099*l);c.fill()
 }c.restore()
}
function lightning(c,x,y,x1,y1,color,t,r){
 c.beginPath();c.moveTo(x,y);
 for(let i=1;i<12;i++){let p=i/12;c.lineTo(x+(x1-x)*p+r*sin(i*215+Math.floor(t*23))*.068,y+(y1-y)*p+r*cos(i*189+t)*.056)}
 c.lineTo(x1,y1);c.lineWidth=r*.038;c.strokeStyle=color;c.stroke();c.lineWidth=r*.014;c.strokeStyle='white';c.stroke()
}
function slash(c,x,y,r,p,col,rot){
 c.save();c.translate(x,y);c.rotate(rot);
 let s=-2.69+p*.94,e=s+sat(p*4)*3.121;
 c.shadowBlur=Math.min(6,r*.08);c.shadowColor=col;
 for(let j=0;j<3;j++){
  c.translate(-r*.049,r*.109);
  c.beginPath();c.ellipse(0,0,r,r*.365,0,s,e);c.ellipse(0,0,r,r*.267,0,e,s,true);c.fillStyle=col;c.fill();
  arc(c,0,0,r,'white',r*.027,.338,s,e)
 }c.restore()
}
function stamp(c,x,y,r,col,p,kind){
 c.save();c.globalAlpha*=Math.sin(sat(p)*PI);c.lineCap='round';c.lineJoin='round';
 if(kind==='heal'||kind==='teamheal'||kind==='bless'||kind==='bloom'){
  for(let i=0;i<8;i++){let x1=x+r*.37*cos(i*2.379),y1=y+r*(.61-fract(p+i/8)*1.336);c.strokeStyle='#c2ffb5';c.lineWidth=r*.029;c.beginPath();c.moveTo(x1-r*.043,y1);c.lineTo(x1+r*.043,y1);c.moveTo(x1,y1-r*.043);c.lineTo(x1,y1+r*.043);c.stroke()}
  arc(c,x,y+.31*r,r*.413,col,2,.34);glow(c,x,y,.513*r,col,.51)
 }else if(kind==='shield'||kind==='guard'){
  c.translate(x,y);c.beginPath();for(let i=0;i<6;i++)c.lineTo(sin(i*PI/3)*r*.389,cos(i*PI/3)*r*.461);
  c.closePath();c.fillStyle='#5388ff4a';c.fill();c.strokeStyle='#91edff';c.lineWidth=r*.031;c.stroke();c.scale(.79,.79);arc(c,0,0,.261*r,'#cbfaff',2)
 }else if(kind==='haste'||kind==='charge'||kind==='steal'){
  const sign=kind==='steal'?-1:1;
  c.translate(x,y);c.strokeStyle=col;c.lineWidth=r*.023;
  for(let i=0;i<3;i++){
   const h=sign*r*(.31-p*.65-i*.115);
   c.beginPath();c.moveTo(-r*.13,h);c.lineTo(0,h-sign*r*.08);c.lineTo(r*.13,h);c.stroke();
  }
 }else if(kind==='cleanse'){
  for(let i=0;i<3;i++)arc(c,x,y+r*(.29-.64*p+i*.10),r*(.18+p*.24),col,2,.37);
 }else if(kind==='stun'||kind==='break'||kind==='skip'){
  for(let i=0;i<3;i++){let a=tau*i/3+p*tau;glow(c,x+r*.23*cos(a),y-r*.4+r*.086*sin(a),.12*r,'#ffb32a')}
 }else if(kind==='burn'){
  // Application is a warning at the feet. Reserve the full flash for damage.
  glow(c,x,y+.34*r,.28*r,col,.64);rays(c,x,y+.34*r,.49*r,12,col,p,1)
 }else if(kind==='burnTick'){glow(c,x,y,.49*r,'#ff5526');rays(c,x,y,.612*r,16,col,p,1)}
 else{glow(c,x,y,r*.422*(1-p),col);rays(c,x,y,r*.771,23,col,p,.7);arc(c,x,y,r*(.082+p*.345),col,1.96*(1-p),.81)}
 c.restore()
}
function impact(c,x,y,r,e,t,p,ul){
 // Opaque paint over a translucent core. Adding all the crystal faces and
 // sparks together would turn an entire row of targets solid white.
 let color=tint[e];c.save();c.translate(x,y);c.globalCompositeOperation='source-over';
 c.globalAlpha*=Math.sin(PI*sat(p))**.66*(1-.64*sat((p-.27)/.29));
 c.lineCap='round';c.shadowColor=color;c.shadowBlur=Math.min(3,r*.035);
 if(e==='volt'){for(let i=0;i<(ul?3:2);i++)lightning(c,r*.405*sin(i*8+t*4),-r*1.39,r*.125*sin(i*2.7),.12*r,color,t+i,r)}
 else if(e==='terra'){
  // Cut crystal faces catch light separately, then sink as the wave recedes.
  for(let i=-2;i<=2;i++){
   const k=i*.207,front=1-Math.abs(i)*.27,life=sat(p*6-Math.abs(i)*.38)*sat((1-p)*3.1);
   if(!life)continue;
   const height=r*life*(.48+.274*front+.12*cos(i*4.45)),base=r*(.354-.015*i*i);
   const x=r*k,tip=x+r*i*.053,y=base-height,join=x+.019*r;
   const face=(dx,bright)=>{
    const g=c.createLinearGradient(x,y,x,base);
    g.addColorStop(0,bright?'#fffbdc':'#ffd372');
    g.addColorStop(.38,bright?'#ffcd57':'#ef8027');
    g.addColorStop(.78,bright?'#e9842f':'#a83839');
    g.addColorStop(1,'#e53f2100');
    c.beginPath();c.moveTo(tip,y);c.lineTo(join,base-height*.62);c.lineTo(join,base);
    c.lineTo(x+r*dx,base);c.lineTo(x+r*dx*.71,base-height*.527);c.closePath();
    c.fillStyle=g;c.fill();
   };
   face(-.106,true);face(.104,false);
   c.beginPath();c.moveTo(tip,y);c.lineTo(join,base-height*.62);c.lineTo(join,base-.067*r);
   c.lineWidth=r*.008;c.strokeStyle='#fff3c8';c.stroke();
   glow(c,tip,y,r*.087,'#ffb638',.85);
  }
  arc(c,0,r*.338,r*(.27+p*.49),'#ffd488',r*.012*(1-p),.22);
  rays(c,0,r*.21,.92*r,36,'#ffce69',p,1.63);
 }else if(e==='ember'){
  for(let i=-3;i<=3;i++){
   const h=r*(.305+.437*Math.abs(cos(i+t*9)))*sat(p*5)*sat((1-p)*3.4);
   c.save();c.translate(i*r*.113,r*(.331-.014*i*i));c.rotate(i*.092);
   for(const core of [false,true]){
    const tall=h*(core?.703:1),w=r*(core?.085:.165);
    const fire=c.createLinearGradient(0,-tall,0,0);
    fire.addColorStop(0,core?'#ffffcd':'#ffce52');
    fire.addColorStop(.43,core?'#ffcf31':'#ff5816');
    fire.addColorStop(1,'#fb291300');
    c.beginPath();c.moveTo(-w,0);c.quadraticCurveTo(-.78*w,-.663*tall,.66*w,-tall);
    c.quadraticCurveTo(-.36*w,-.35*tall,.83*w,0);c.fillStyle=fire;c.fill();
   }
   c.restore();
  }
  rays(c,0,0,.72*r,20,'#fffbc8',p,t*.31)
 }else if(e==='lumen'){
  for(let i=0;i<6;i++){let x=r*.34*cos(9*i);let g=c.createLinearGradient(0,-r,0,r*.355);g.addColorStop(0,'#fff99400');g.addColorStop(1,'#fffedd');c.fillStyle=g;c.fillRect(x,-r,r*.066,r*1.211)}
 }else if(e==='shade'){
  c.rotate(p*3.81);for(let i=0;i<5;i++){c.rotate(1.2566);arc(c,0,0,.364*r,color,r*.068,.42,.3,4.76);arc(c,0,0,.36*r,'#ffd7fd',r*.012,.47,.3,4.21)}
 }else{
  for(let i=0;i<5;i++){let rr=r*(.243+i*.068),s=p*tau+i*1.411;
   arc(c,0,r*(.338-i*.116-p*.198),rr,color,r*.049,.39,s,s+3.99,.19);
   arc(c,0,r*(.338-i*.116-p*.198),rr,'white',r*.016,.43,s,s+3.42,.19)
  }
 }
 glow(c,0,0,r*.31,color,.36);c.restore()
}
// A projected crest follows the duelist's feet, beneath the model on both
// backends. Its outer petals open during the wind-up of the selected move.
function petalSeal(S,m,t,p){
 const c=S.floor,color=tint[m.b.element]||'#ffcb56';
 const {x,y}=S.point(m.m.position,-m.m.position.y);
 const time=S.reduced?0:t,charge=S.cast&&!S.reduced?sin(PI*sat(p/.68)):0;
 const r=Math.min(S.w*.446,S.size*(.47+charge*.047),(S.h-y-1)/.213);
 if(!(r>0))return;
 c.save();c.translate(x,y);c.scale(1,.208);c.globalCompositeOperation='lighter';
 c.globalAlpha=.72+charge*.24;
 const aura=c.createRadialGradient(0,0,r*.29,0,0,r*1.03);
 aura.addColorStop(0,'#ffb03b07');aura.addColorStop(.71,color+'8c');aura.addColorStop(.94,'#ffb93370');aura.addColorStop(1,'#ff7b1300');
 c.fillStyle=aura;c.beginPath();c.arc(0,0,r*1.04,0,tau);c.fill();
 arc(c,0,0,r*.94,'#ffc554',r*.028);
 arc(c,0,0,r*.84,'#fff5b4',r*.013);
 c.rotate(time*.31);const n=S.quality==='low'?8:12;
 for(let i=0;i<n;i++){
  const w=r*(.103+charge*.044);
  c.rotate(tau/n);c.beginPath();c.moveTo(r*.38,0);
  c.quadraticCurveTo(r*.57,w,r*.78,0);c.quadraticCurveTo(r*.57,-w,r*.38,0);
  c.strokeStyle=i%2?color:'#ffd56d';c.lineWidth=r*.016;c.stroke();
  c.fillStyle='#ffeda4';c.beginPath();c.arc(.94*r,0,r*.021,0,tau);c.fill();
 }
 c.restore();
 if(S.reduced)return;
 const count=S.quality==='low'?5:10;
 c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<count;i++){
  const q=fract(i*.618+time*.53),a=i*2.39+time*.42;
  c.globalAlpha=.91*sin(q*PI);
  star(c,x+cos(a)*r*(.8+q*.16),y+sin(a)*r*.18-q*r*(.24+.25*charge),r*(.018+.016*charge),'#ffdf84');
 }
 c.restore();
}
function statuses(c,S,r,t){
 for(let m of S.models){
  if(!m.m.visible||!m.u)continue;
  let a=S.point(m.m.position,1.16);
  if(m.u.shield)arc(c,a.x,a.y,r*.36,'#82c9ffac',2,1.236);
  if(m.u.stun)stamp(c,a.x,a.y,r,'#ffd799',fract(t*.9),'stun');
  if(m.u.burn)glow(c,a.x,a.y+r*.268,r*.22,'#ff4418',.36+.19*sin(t*12));
 }
}
// Fade overlapping spell light near each face, leaving impacts at ground
// level intact. Status icons and hit feedback are drawn above this pass.
function softenSpell(c,S,targets,r){
 c.save();c.globalCompositeOperation='destination-out';
 for(const m of targets){
  if(!m.m.visible)continue;
  const fit=m.fit??1,{x,y}=S.point(m.m.position,1.76*fit),radius=.44*r*fit;
  const fade=c.createRadialGradient(x,y,0,x,y,radius);
  fade.addColorStop(0,'rgba(0,0,0,.84)');
  fade.addColorStop(.52,'rgba(0,0,0,.72)');
  fade.addColorStop(1,'transparent');
  c.fillStyle=fade;c.fillRect(x-radius,y-radius,2*radius,2*radius);
 }
 c.restore()
}
export function effects(S,now,t,p,floorOnly=false){
 let {floor:l,fg:c,models,w,h,cast:q}=S,r=S.size,low=S.quality==='low';
 if(!floorOnly){if(!S.gpuFloor||S.mode==='single')l.clearRect(0,0,w,h);c.clearRect(0,0,w,h)}
 if(S.mode==='single'&&models[0])petalSeal(S,models[0],t,p);
 if(!S.gpuFloor)for(let m of models){
  if(!m.m.visible)continue;
  const {x,y}=S.point(m.m.position,-m.m.position.y);
  l.save();l.translate(x,y);l.scale(1,.258);
  let a=r*.441,g=l.createRadialGradient(0,0,0,0,0,a);
  g.addColorStop(0,'#100d22ce');g.addColorStop(.46,'#100d2285');g.addColorStop(1,'#100d2200');
  l.fillStyle=g;l.fillRect(-a,-a,a*2,a*2);l.restore();
  let active=m.id===S.active,target=S.targets.includes(m.id);
  if(active||target){
   let color=active?'#ffdb68':target?'#ffdfae':m.b.e.color;
   l.save();l.shadowBlur=low?0:6;l.shadowColor=color;l.globalAlpha=target?.66:.87;
   arc(l,x,y,r*.377,color,active?2.7:1.6,.295);
   for(let i=0;i<3;i++){let u=t*1.36+i*2.094;arc(l,x,y,r*.406,'#fffbe8',active?2:1.2,.295,u,u+.73)}
   l.restore()
  }
 }
 if(floorOnly)return;
 for(const m of models)if(m.style&&m.style!=='classic'&&m.m.visible&&!m.dead)mantle(S,m,t);
 // Spatial lanterns pulse softly; the near and far lights use projected positions.
 if(!low&&S.mode==='battle'&&S.lanterns){
  let lights=S.gpuFloor?c:l;lights.save();lights.globalCompositeOperation='lighter';
  for(let i=0;i<S.lanterns.length;i++){
   let p=S.point(S.lanterns[i]),radius=r*(.07+.013*(i%3)),f=.31+.12*sin(t*3+i*1.9);
   if(p.x>-radius&&p.x<w+radius&&p.y>0&&p.y<h)glow(lights,p.x,p.y,radius,'#ffc177',f);
  }lights.restore()
 }
 // Petals have individual depth, drift and roll.
 for(let i=0;i<(low?9:24);i++){
  let dep=fract(i*.618),u=t*(.048+dep*.041)+i*.1297;
  let x=fract(i*.3654+t*.024+.059*sin(u*6+i))*w,y=fract(u)*h;
  c.beginPath();c.ellipse(x,y,1.8+3*dep,.3+1.91*Math.abs(cos(t*2.2+i)),sin(u*8+i)*1.75,0,tau);
  c.fillStyle=i%4?'#ffabd3a4':'#fff3fae3';c.fill()
 }
 c.save();c.globalCompositeOperation='lighter';
 if(q&&p<1){
  const group=q.targets.length>1;
  let a=S.point(q.actor.m.position,1.16),b=S.point(q.target.m.position,1.151),heal=q.skill.type.includes('heal'),shield=q.pose==='guard',color=heal?'#43e89b':shield?'#74cbff':tint[q.element],pwr=q.ult?1.34:1;
  // Reserve foreground for the moving weapon when inspecting a single hero.
  // Large area spells are projected onto the effects canvas behind the actor.
  const inspecting=S.mode==='single',targetLayer=inspecting?l:c;
  if(!S.reduced)windup(targetLayer,q,a,r,color,p);
  signature(targetLayer,S,q,t,p,r,a,b);
  if(!inspecting&&melee.has(q.pose)&&p>.31&&p<.72){
   let x=sat((p-.31)/.41),n=Math.sin(x*PI),sp=q.actor.b.species;
   c.save();c.globalAlpha=n*.64;c.globalCompositeOperation='source-over';
   if(['cat','wolf','panther','lynx','tiger'].includes(sp)){
    slash(c,b.x,b.y+r*.066,r*.397,x,color,-.83)
   }else if(['bear','turtle','rhino','boar'].includes(sp)){
    arc(c,b.x,b.y+r*.42,r*(.27+.54*x),color,Math.max(1,4*(1-x)),.29);
    rays(c,b.x,b.y+r*.32,r*.72,12,'#ffd7a0',x,.5)
   }else if(sp==='bird'||sp==='griffin'){
    for(let i=0;i<3;i++)arc(c,b.x,b.y-r*.14,r*(.23+.1*i),color,2,.6,-1.7+x,1.6+x,.7)
   }
   c.restore()
  }
  let z=sat((p-.18)/.31);
  if(p<.49){
   c.save();c.globalAlpha=Math.sin(p*PI/.49);glow(targetLayer,a.x,a.y,r*.431,color,.58*Math.sin(p*PI/.49));rays(c,a.x,a.y,r*.646,18,color,1-z,t);c.restore()
  }
  if(!melee.has(q.pose)&&p>.15&&p<.51&&!shield){
   for(let m of q.targets){
    let u=S.point(m.m.position,1.11);
    for(let i=0;i<(low?5:10);i++){
     let f=sat(z-i*.012),self=m===q.actor,x=a.x+(u.x-a.x)*f,y=a.y+(u.y-a.y)*f-Math.sin(f*PI)*r*(self?.229:.63);
     if(self)x+=r*(.213+.19*Math.sin(f*PI))*(q.actor.rot>0?-1:1);
     glow(c,x,y,r*(.155-i*.01),color,self?.43:.67)
    }
   }
  }
  if(p>.355){
   let d=sat((p-.355)/.609);
   if(melee.has(q.pose)&&!inspecting&&!S.reduced){
    c.save();c.globalAlpha=Math.sin(d*PI)*.74;c.globalCompositeOperation='source-over';
    slash(c,b.x,b.y+r*.028,r*.475,d,color,q.actor.u?.side?.625:-.63);c.restore()
   }
   for(let [i,m] of q.targets.entries()){
    let u=S.point(m.m.position,1.12);
    if(!inspecting&&heal){
     // The actual heal event supplies the crosses and glow, only for HP gained.
     c.save();c.globalAlpha=Math.sin(d*PI);
     arc(c,u.x,u.y+.36*r,.36*r,color,2,.29);c.restore();
    }else if(heal||shield)stamp(targetLayer,u.x,u.y,r*pwr,color,d,q.skill.type);
    else if(S.reduced)arc(targetLayer,u.x,u.y+r*.25,r*.28,color,1.6,.38);
    else if(q.index!==0||q.pose==='spark'){
     // Keep the head above the strike. Neighbouring columns have slightly
     // different tongues of flame but the same gameplay contact frame.
     const offset=inspecting?0:group?.173:.119;
     const radius=inspecting?1:group?.68:.84;
     impact(targetLayer,u.x,u.y+r*offset,r*pwr*radius,q.element,t+i*.137,d,q.ult)
    }
   }
  }
  if(!inspecting&&!shield&&p>.15&&p<.965)softenSpell(c,S,q.targets,r);
 }
 statuses(c,S,r,t);
 for(let ev of S.hits){
  // The caster can still be lunging when the party receives its shields.
  const anchor=ev.type==='shield'?ev.r.m.position:ev.r.base;
  const a=S.point(anchor,1.192),u=sat((now-ev.start)/ev.duration);
  c.save();c.globalCompositeOperation='source-over';
  const shift=ev.type==='damage'&&q?.targets.length===1?.1*r:0;
  stamp(c,a.x,a.y+shift,r*(ev.type==='damage'?.78:1),ev.color,u,ev.type);
  c.restore();
  if(!S.reduced)fracture(c,a,r,ev,u)}
 c.restore()
}

// Element-specific marks, return trails and spell focus. A talent preview targets
// the caster, so the return path arcs around the character there.
function signature(c,S,q,t,p,r,a,b){
 let {actor,skill,element,pose}=q,hero=actor.b,key=skill.effect,col=tint[element],heal=skill.type.includes('heal');
 let phase=sat((p-.27)/.692),weight=Math.sin(phase*PI);
 if(weight<.003)return;
 c.save();c.lineCap='round';c.lineJoin='round';
 if(q.ult||pose==='sweep'||pose==='bloom'){
  let bloom=hero.species==='fox'||hero.species==='deer'||hero.species==='unicorn';
  let feathers=['griffin','phoenix','bird','owl','raven'].includes(hero.species);
  let count=bloom?9:feathers?8:6;
  let R=r*(.238+.323*phase);
  c.save();c.translate(a.x,a.y);
  c.globalAlpha=weight*.79;
  for(let i=0;i<count;i++){
   let ang=i*tau/count+phase*4.9,rad=R*(1+.07*sin(5*i+phase*8));
   c.save();c.translate(rad*cos(ang),rad*.719*sin(ang)-r*.218*phase);
   c.rotate(ang+phase*3.13);
   if(bloom||feathers){
    let u=r*(feathers?.124:.051);
    c.beginPath();c.moveTo(0,-u);
    c.quadraticCurveTo(-u*.968,u*.274,0,u);
    c.quadraticCurveTo(u*.58,u*.05,0,-u);
    c.fillStyle=bloom?i%2?'#ff8bab':'#ffe3fd':col;c.fill();
    if(feathers){c.strokeStyle='#fffaec';c.lineWidth=1.35;c.beginPath();c.moveTo(0,-u);c.lineTo(0,u);c.stroke()}
   }else{
    c.fillStyle=col;c.beginPath();c.moveTo(0,-r*.094);c.lineTo(.027*r,0);c.lineTo(0,r*.071);c.lineTo(-r*.027,0);c.closePath();c.fill();
   }
   c.restore()
  }
  c.restore();
 }
 if(key==='steal'||pose==='siphon'){
  let src=S.models.find(m=>m.u&&m.u.side!==actor.u?.side&&m.m.visible);
  let o=heal&&src?S.point(src.m.position,1):b;
  for(let i=0;i<11;i++){
   let u=sat((p-.46-i*.013)/.366);
   if(u===0||u===1)continue;
   let x=o.x+(a.x-o.x)*u,y=o.y+(a.y-o.y)*u;
   if(S.mode==='single')x+=r*.401*sin(u*tau);
   glow(c,x,y-r*.415*sin(u*PI),r*(.14-i*.01),i%2?col:'#95fff6',.72*weight)
  }
 }
 if(heal){
  c.globalAlpha=weight*.58;
  for(let m of q.targets){
   let u=S.point(m.m.position,1.08);
   if(q.ult)arc(c,u.x,u.y+.252*r,.42*r,col,2,.359,0,tau,.142);
   for(let j=0;j<4;j++){
    let th=phase*5+j*1.57,rr=r*.372;
    glow(c,u.x+rr*cos(th),u.y+.134*r*sin(th)-r*(phase-.375),r*.061,col,.91)
   }
  }
 }
 if(key==='charge'||key==='haste'||key==='cleanse'||key==='ward'||pose==='slam'){
  c.globalAlpha=weight;
  let point=key==='cleanse'?b:a;
  for(let j=0;j<3;j++){
   let u=fract(phase+j/3);
   let y=point.y+r*(.389-.742*u),x=point.x;
   c.save();c.globalAlpha*=sin(u*PI);
   if(key==='charge')lightning(c,x-.142*r,y+.123*r,x+.152*r,y-.118*r,col,t+j,r*.64);
   else arc(c,x,y,r*(.293+u*.125),key==='ward'||pose==='slam'?'#86d8ff':col,r*.016,.31,t+j*2,t+j*2+4.52,.194);
   c.restore()
  }
 }
 if(S.mode==='single'&&q.index===1&&skill.type==='stun')stamp(c,b.x,b.y,r,'#ffd679',phase,'stun');
 if(q.pose==='nova'){
  c.globalAlpha=weight*.56;c.strokeStyle='#fff3cd';c.lineWidth=r*.025;
  c.beginPath();c.moveTo(b.x+.76*r,b.y-.85*r);c.lineTo(b.x+.13*r,b.y-.15*r);c.lineTo(b.x+.3*r,b.y-.19*r);c.lineTo(b.x-.57*r,b.y+.49*r);c.stroke()
 }
 c.restore()
}

// Projected decorations share the rig's position even during a jump. In the
// atlas renderer the crescent and stones replace the full geometry.
function star(c,x,y,size,color){
 c.beginPath();c.moveTo(x,y-size);
 c.quadraticCurveTo(x,y,x+size*.74,y);c.quadraticCurveTo(x,y,x,y+size);
 c.quadraticCurveTo(x,y,x-size*.74,y);c.quadraticCurveTo(x,y,x,y-size);
 c.fillStyle=color;c.fill();
}
function mantle(S,m,t){
 const eclipse=m.style==='eclipse', tint=eclipse?'#f480ff':'#54ffe2', edge=eclipse?'#ffd267':'#c3fff4';
 const preview=S.mode==='single',sprite=S.soft&&!S.cpuPreview;
 const c=preview||sprite?S.floor:S.fg;
 const a=S.point(m.m.position,1.58), foot=S.point(m.m.position);
 const radius=Math.abs(foot.y-a.y)*.65*(preview?1.15:m.fit||1);
 if(radius<2)return;
 c.save();c.translate(a.x,a.y);
 if(sprite){
  const k=1+.027*sin(t*3);
  c.save();c.scale(k,k);c.rotate(.12*sin(t*2));
  for(let sign of [-1,1]){
   c.save();c.scale(sign,1);
   const length=eclipse?1:3;
   for(let j=0;j<length;j++){
    const u=-PI*.50+j*.65,v=eclipse?.62:u+.57;
    arc(c,0,0,radius,'#542549',3.3,1,u,v);
    arc(c,0,0,radius,edge,2,1,u,v);
    arc(c,0,0,radius*.92,tint,1,1,u,v);
   }
   const x=radius*(.99+.08*sin(t*3+sign));
   c.beginPath();c.moveTo(radius,0);c.lineTo(x,radius*.39);c.strokeStyle=edge;c.stroke();
   star(c,x,radius*.39,radius*.22,tint);c.restore();
  }
  star(c,0,-radius,radius*.25,tint);c.restore();
 }
 if(!S.reduced){
  c.globalCompositeOperation='lighter';
  const n=preview?11:4;
  for(let i=0;i<n;i++){
   const k=fract(i*.618+t*.45),angle=i*2.39+t*.42;
   const scale=radius*(.93+.55*k),x=cos(angle)*scale,y=sin(angle)*scale;
   c.globalAlpha=sin(PI*k)**2*.83;
   star(c,x,y,Math.max(2,radius*(.032+.043*k)),i%2?tint:edge);
  }
 }
 c.restore();
}
// The wind-up shows who is about to act. The motif depends on the role,
// with support petals, a guard hexagon, control orbs or a trio of blades.
function windup(c,q,a,r,color,p){
 const u=sat(p/.44),amp=sin(u*PI),role=q.actor.b.role;
 if(amp<.02)return;
 c.save();c.translate(a.x,a.y);c.rotate(u*(role==='tank'?.27:1.55));
 c.globalAlpha=.87*amp;
 const d=r*(.48-.12*u)*(q.ult?1.21:1);
 const n=role==='support'?5:role==='tank'?6:role==='control'?4:3;
 for(let i=0;i<n;i++){
  c.rotate(tau/n);c.beginPath();
  if(role==='support'){
   c.ellipse(d,0,d*.22,d*.081,.55,0,tau);
  }else if(role==='tank'){
   c.moveTo(d*.86,-d*.43);c.lineTo(d*.86,d*.43);
  }else if(role==='control'){
   arc(c,d,0,d*.113,'#fff9df',1.3);
   c.beginPath();c.arc(0,0,d,.2,1.37);
  }else{
   c.moveTo(d*.6,-.68*d);c.quadraticCurveTo(d*1.07,-.32*d,d,.36*d);
   c.lineTo(d*1.08,.12*d);
  }
  c.strokeStyle=color;c.lineWidth=Math.max(1.5,d*.046);c.stroke();
  star(c,d,0,d*(.07+.047*amp),'#fff9ce');
 }
 c.restore();
}
function fracture(c,a,r,hit,p){
 const guard=hit.absorbed>0;
 if(p>=.81||!(guard||hit.crit||hit.weak))return;
 const u=sat(p/.81),k=1-(1-u)**3;
 c.save();c.translate(a.x,a.y);
 c.globalAlpha=1-u*u;
 if(guard){
  const d=r*(.3+.16*k);
  for(let i=0;i<6;i++){
   c.rotate(PI/3);c.beginPath();c.moveTo(d,-.52*d);
   c.lineTo(d,.4*d);c.lineTo(.79*d,.17*d);
   c.strokeStyle='#7becff';c.lineWidth=2;c.stroke();
  }
 }
 if(hit.weak||hit.crit){
  const n=hit.crit?11:6;
  for(let i=0;i<n;i++){
   c.rotate(2.4);
   const d=r*(.19+.45*k)*(i%2?.72:1);
   c.beginPath();c.moveTo(d,0);c.lineTo(d-r*.19*(1-u),r*.031);c.lineTo(d*.61,-r*.026);
   c.fillStyle=i%2?'#fff':hit.crit?'#ff7850':'#ffdf55';c.fill();
  }
 }
 c.restore();
}

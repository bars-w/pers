// Attach to the animated skeleton after batching. Each form only exists on
// the two rigs that can earn it, and can be toggled in either replay direction.
import {joint,bake,plume,form,gem,thread,mix} from './sculpt.mjs';

function tails(rig){
 const roots=[];
 for(const sign of [-1,1])for(let i=0;i<3;i++){
  const t=joint(rig.waist,sign*.08,.02,-.16);
  t.scale.set(.74,.67,.81);
  const x=sign*(1.55-i*.32),y=.61+i*.69;
  const path=[
   [0,0,0,.048],[x*.33,-.1,-.28,.145],[x*.72,y*.19,-.45,.237],
   [x*.88,y*.38,-.57,.304],[x*.83,y*.57,-.56,.248],
   [x*.88,y*.76,-.55,.185],[x*1.04,y*.9,-.6,.101],[x,y,-.68,.005]
  ];
  plume(t,u=>u<.6?mix(0xd91c32,0xff9632,u/.6):mix(0xff9632,0xffffc8,(u-.6)/.4),path,.76,12);
  for(const k of [-1,1])plume(t,k<0?0xff5422:0xffe979,path.slice(1,7).map(([a,b,c,d],n)=>
   [a+sign*k*d*.64,b-.04,c+d*.57,Math.sin(n*Math.PI/5)*.064+.002]),.8,7);
  gem(t,0xffeca3,x*.98,y+.13,-.65,.042,.092);
  t.userData.fine=true;bake(t);
  const shade=t.getObjectByName('cel').geometry.attributes.color;
  for(let n=0;n<shade.count;n++){
   shade.setXYZ(n,shade.getX(n)*1.48,shade.getY(n)*1.3,shade.getZ(n)*1.16);
  }
  roots.push(t);
 }
 return time=>{
  roots.forEach((root,i)=>{
   const s=i<3?-1:1,phase=time*2.7-i%3*.56;
   root.rotation.set(.064*Math.cos(phase),s*.13*Math.cos(phase*.7),s*(.039+.091*Math.sin(phase)));
  });
 };
}
function plates(rig){
 for(const [i,arm] of rig.mantle.entries()){
  const sign=i===0?-1:1,stack=joint(arm,sign*.08,.08,0);
  stack.rotation.z=-sign*.24;
  for(let n=0;n<3;n++){
   const x=sign*(.11+n*.059),y=.24-n*.22,r=.355-n*.027;
   form(stack,0x423551,[[y-.21,.19,.26,0,x],[y-.13,r,.39,0,x],[y+.1,r,.34,0,x],[y+.18,.17,.22,0,x]],7);
   form(stack,0xe29d49,[[y-.13,r+.016,.406,0,x],[y-.077,r+.017,.408,0,x]],7);
   form(stack,0x837476,[[y-.064,r+.005,.41,0,x],[y+.104,r+.021,.376,0,x],[y+.186,.15,.25,0,x]],7);
   gem(stack,0xffeb8c,x,y+.015,.409,.068,.093);
  }
  plume(stack,0x8e685e,[[0,.18,0,.26],[sign*.201,.407,-.049,.229],[sign*.343,.616,-.1,.143],[sign*.355,.82,-.21,.002]],.88,6);
  thread(stack,0xffce65,.032,[[sign*.072,.25,.23],[sign*.162,.442,.15],[sign*.328,.618,.024],[sign*.355,.82,-.21]]);
  stack.userData.fine=true;bake(stack);
 }
 return ()=>{};
}
export function attachForm(root){
 const rig=root.userData.rig,id=rig.D.id;
 if(id!==0&&id!==1)return ()=>{};
 const parents=id===0?[rig.waist]:rig.mantle;
 const before=new Set(parents.flatMap(p=>p.children));
 const animate=id===0?tails(rig):plates(rig);
 const parts=parents.flatMap(p=>p.children).filter(x=>!before.has(x));
 for(const part of parts)part.name=id===0?'ember-tail':'stone-plate';
 return (visible,t)=>{
  for(const part of parts)part.visible=visible;
  if(visible)animate(t);
 };
}

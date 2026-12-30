import assert from 'node:assert/strict';
import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';
import {courtyard} from '../dist/scenery.mjs';
import {raster} from '../dist/software.mjs';
import {ROSTER,ARENAS} from '../dist/data.mjs';
const coverage=[],models=[];
for(const [w,h] of [[390,650],[1366,724],[820,430]]) {
 const a=w/h,portrait=a<1.17,span=portrait?Math.max(9.3,9.28/a):Math.max(10.65,14.4/a),cam=new T.PerspectiveCamera(17,a,.1,220),d=span/(2*Math.tan(Math.PI*17/360)),angle=portrait?.467:.552;
 cam.position.set(0,d*Math.sin(angle),d*Math.cos(angle));cam.lookAt(0,0,0);cam.updateMatrixWorld();
 const stage={ground(x,y){let s=cam.position,v=new T.Vector3(x*2-1,1-y*2,.4).unproject(cam).sub(s);return s.clone().addScaledVector(v,-s.y/v.y)}};
 for(const ar of ARENAS){
  const scene=courtyard(stage,ar[3]);let tris=0;
  assert.equal(scene.userData.lanterns.length,6);
  scene.traverse(m=>{if(m.name==='cel'){for(let name of ['position','normal','color'])assert(m.geometry.attributes[name].array.every(Number.isFinite));tris+=m.geometry.index.count/3}});
  let ww=195,hh=Math.round(ww/a),buf=new Uint32Array(ww*hh),z=new Float32Array(buf.length);
  raster([scene],cam,ww,hh,buf,z);
  let fill=buf.filter(x=>x!==0).length/buf.length;assert(fill>.45&&fill<.94,fill);coverage.push([w,h,ar[0],Math.round(fill*100),tris]);
 }
}
for(const id of [0,1,2,3,4,5,6,7,54]){
 const b=ROSTER.find(x=>x.id===id),lo=makeCreature(b),hi=makeCreature(b,{detail:true}),tri=m=>{let n=0;m.traverse(o=>{if(o.name==='cel')n+=o.geometry.index.count/3});return n};
 assert(tri(hi)>tri(lo));models.push([b.name,tri(lo),tri(hi)]);
 for(let pose of ['idle','slash','pounce','radiance','quake','victory','hit'])for(let phase of [0,.2,.47,.8,1]){
  animateCreature(hi,1.3,{pose,phase,travel:.3});hi.updateMatrixWorld(true);hi.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
 }
}
console.log(JSON.stringify({scenes:coverage.length,coverage,showcase:models},null,2));

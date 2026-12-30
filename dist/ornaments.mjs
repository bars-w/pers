import {joint, bake, plume, gem, oval, thread} from './sculpt.mjs';
import {finish} from './brocade.mjs';
import {angleFor,periodFor} from './cast.mjs';

// Centre, radius and clearance behind the spine. Use an independent pivot so
// the arc never follows a limb through the muzzle during a lunge.
const fit = {
  0:[1.65,.83,.49], 1:[1.83,.96,.52], 2:[1.88,.89,.41], 3:[1.44,.76,.35],
  4:[1.59,.78,.28], 5:[1.68,.87,.39], 6:[1.15,.84,.12], 7:[1.19,.86,.27],
  14:[1.42,.84,.48], 17:[1.57,.79,.42], 20:[1.51,.94,.33], 22:[1.50,.77,.34],
  28:[1.73,.95,.27], 33:[1.7,.88,.42], 36:[1.19,.8,.39], 40:[1.64,.85,.39],
  45:[1.49,.89,.46], 51:[1.74,.81,.37], 54:[1.66,.92,.29], 55:[1.44,1,.50]
};
const {sin,cos,PI}=Math;
const accent = {
  eclipse:{silk:[.53,.17,.98], plate:[.36,.22,.71], gem:0xff37c8, edge:0xffd469, core:0xffdafa},
  jade:{silk:[.06,.87,.76], plate:[.06,.49,.59], gem:0x26ffcf, edge:0xffedb5, core:0xe1ffff}
};

function dye(root,palette) {
  // The two lower UV quadrants contain silk and armour. Leave fur, pupils,
  // bare metal trim, blades and hand-painted markings untouched.
  root.traverse(m=>{
    if (m.name!=='cel') return;
    const {color,uv}=m.geometry.attributes;
    if (!uv) return;
    const c=color.array, t=uv.array;
    for(let i=0,k=0;i<color.count;i++,k+=3) {
      if(t[i*2]<0||t[i*2+1]>=.5) continue;
      const dye=t[i*2]<.5?palette.silk:palette.plate;
      const value=.18+Math.max(c[k],c[k+1],c[k+2])*.94;
      for(let j=0;j<3;j++) c[k+j]=Math.min(1,c[k+j]*.18+dye[j]*value);
    }
  });
}
function cutStone(parent,x,y,palette,scale=1) {
  const stone=joint(parent,x,y,0);
  stone.scale.setScalar(scale);
  gem(stone,0xb46024,0,0,0,.087,.165);
  gem(stone,palette.edge,0,.006,.02,.084,.144);
  gem(stone,finish(3,palette.gem),0,0,.05,.058,.115);
  gem(stone,finish(3,palette.core),-.013,.025,.077,.022,.063);
  gem(stone,finish(3,palette.gem),0,0,-.045,.061,.123);
  return stone;
}
export function ornament(root,key,lod=0) {
  const rig=root.userData.rig, id=rig.D.id, config=fit[id];
  const palette=accent[key];
  if (!config||!palette) return;
  dye(root,palette);
  const [height,radius,z]=config, arc=joint(root,0,height,-z);
  arc.name='star-mantle';
  arc.scale.setScalar(radius);
  const pendants=[], lunar=key==='eclipse', steps=lod<0?14:24;
  for (const sign of [-1,1]) {
    const curve=(a,r)=>[sign*r*sin(a),r*cos(a),.04*cos(3*a)];
    // Golden lunula or two open sprays of jade feathers.
    const shells=lunar?1:3;
    for(let n=0;n<shells;n++){
      const span=lunar?2.16:.91, length=lunar?steps:Math.ceil(steps*.49);
      const points=Array.from({length:length+1},(_,i)=>{
        const u=i/length,a=(lunar?.03:.26+n*.56)+span*u;
        const r=lunar?1:.91+.14*sin(PI*u)+.13*(1-u);
        return [...curve(a,r),.002+(lunar?.064:.093)*sin(PI*u)**.73];
      });
      plume(arc,lunar?0xf6b137:0x12665c,points,.55,6);
      plume(arc,finish(3,lunar?palette.edge:palette.gem),points.map(([x,y,d,w])=>[x,y,d+.023,w*.54]),.67,5);
      if(lod>=0)thread(arc,palette.edge,.009,points.map(([x,y,d,w])=>[x*.926,y*.926,d-.012]),4);
    }
    const a=1.35, point=curve(a,lunar?1:1.04);
    oval(arc,0xffdc76,...point,.064,.066,.059,0,7,5);
    const pivot=joint(arc,...point);
    thread(pivot,palette.edge,.011,[[0,0,0],[0,-.15,0],[0,-.262,0]],4);
    cutStone(pivot,0,-.35,palette,.95);
    pendants.push(pivot);
    cutStone(arc,sign*.59,.78,palette,.61);
  }
  const crest=cutStone(arc,0,.998,palette,1.08);
  const sun=joint(crest);
  sun.rotation.z=PI/2;
  gem(sun,palette.edge,0,0,0,.041,.19);
  rig.starArc={key,height,radius,z,arc,pendants,crest,yaw:-angleFor(id)*.77};
  bake(arc);
}
export function animateOrnament(rig,t,pose,p,loop) {
  const {arc,pendants,crest,height,radius,z,yaw}=rig.starArc;
  const phase=2*PI*(loop&&pose!=='idle'?p:t/periodFor(rig.D.id));
  const wave=sin(p*PI)**2,fall=pose==='defeat'?p*p:0;
  const charge=pose==='hit'?-.41:pose==='victory'?1.5:pose==='guard'?.25:1;
  const tilt=sin(phase)*.07+wave*charge*.21;
  // Mount the arc at an angle to the fighting stance, with both ends
  // behind the shoulders. Keep the stones clear of the character's head.
  const behind=z+.13+.102*wave;
  arc.position.set(.03*sin(phase)-behind*sin(yaw),height+.049*cos(phase)+.086*charge*wave-.62*fall,-behind*cos(yaw));
  arc.rotation.set(.13-.18*wave+.57*fall,tilt+yaw,.067*sin(phase+.4)+.11*wave*sin(phase*2),'YXZ');
  arc.scale.setScalar(radius*(1+.125*charge*wave-.82*fall));
  crest.rotation.y=phase;
  for(let i=0;i<2;i++)pendants[i].rotation.set(.23*sin(phase-.61*i),.46*cos(phase),.22*sin(phase*2+i)-tilt+.45*wave*(i?1:-1));
}

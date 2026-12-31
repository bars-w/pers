// Local combat distances measured along +Z from the attacker's pivot.
import {T} from './sculpt.mjs';
import {frameFor} from './cast.mjs';
export const rangeToTarget=[2.43,1.719,3.586,1.976];
// Brum holds his shield ahead of the chest. Stop a frontal slash on the rim.
const extension={4:.94,6:1.5,7:1.28,14:1.76,17:.71,20:1.42,22:.73,28:1.4,33:1.29,36:1.25,45:1.04,55:1.74};
const depth={4:.56,5:.86,6:1.18,7:1.11,14:1.17,17:.49,20:1.07,22:.42,28:.71,33:.34,36:.61,40:.25,45:.49,51:.34,54:.28,55:.66};
// Minimum separation in court units before scaling. Allow room for
// Brum's shield, Solar's mane and Aurel's wings in the rear-view strips.
const spriteClearance={1:3.2,20:2.4,28:2.4};
export function reach(id,pose,target,facing){
 const shield=target===1&&pose==='slash'?smooth((facing-.57)/.35)*.746:0;
 if(extension[id])return extension[id]+.26+((depth[target]??.36)-.26)*smooth(facing)+shield;
 return rangeToTarget[frameFor(id)]+shield;
}
export const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
// Approach from the inside of the board, preserving weapon reach in 3D.
export function approach(actor,target,pose,portrait,sprites=false){
 const direction=target.base.clone().sub(actor.base);
 const distance=direction.length();
 direction.normalize();
 // Flat sprites have no depth test. In the same column, leave room for
 // the defender's silhouette. Brum's shield also needs extra depth, so
 // keep his lateral step narrower to avoid covering the next fighter.
 const column=sprites&&portrait&&actor.u.slot===target.u.slot;
 const brum=column&&actor.b.id===1;
 const lateral=brum?.46:.56;
 if(portrait&&Math.abs(direction.x)<lateral){
  const sign=Math.abs(target.base.x)>2||Math.abs(direction.x)<.13?
   Math.sign(target.base.x)||1:Math.sign(direction.x);
  direction.x=lateral*sign;
  direction.z=Math.sign(direction.z)*Math.sqrt(1-direction.x**2);
 }
 const facing=-direction.x*Math.sin(target.rot)-direction.z*Math.cos(target.rot);
 const stop=reach(actor.b.id,pose,target.b.id,facing)*(.68*actor.fit+.32*target.fit);
 const clearance=column?(spriteClearance[actor.b.id]??2.2)*actor.fit:0;
 const position=target.base.clone().addScaledVector(direction,-Math.min(distance,Math.max(stop,clearance)));
 return {position,direction,facing};
}
export function stride(id,pose,p){
 id=frameFor(id);
 const jump=pose==='pounce'||pose==='slam';
 const start=jump?.148:id===1?.193:.227;
 const approach=smooth((p-start)/(.434-start));
 const returnStep=smooth((p-.593)/.287);
 // Keep the pivot still for the duration of contact.
 const travel=approach*(1-returnStep);
 const height=jump?0:id===1?.052:.132;
 return {travel,lift:height*Math.sin(Math.PI*approach)+.816*height*Math.sin(Math.PI*returnStep)};
}

// Turn the gripping hand and the blade together. The original pose is rebuilt
// before every call, so stepping back on the timeline produces the same result.
export function parry(attacker,defender,p,facing){
 const rig=attacker.userData.rig,other=defender.userData.rig;
 if(rig.D?.frame!==0||other.D?.frame!==1||!rig.weapons?.[1]||!other.grip)return;
 const target=other.grip.localToWorld(other.D.id===1?new T.Vector3(.175,-.748,.268):new T.Vector3(.112,-.459,.31));
 const turn=smooth((p-.343)/.119)*(1-smooth((p-.482)/.123))*smooth((facing-.57)/.35);
 if(!turn||rig.D.id===0&&other.D.id===1)return target;
 const socket=rig.weapons[1],tip=new T.Vector3(-.236,.896,0).applyQuaternion(socket.quaternion).normalize();
 const desired=socket.parent.worldToLocal(target.clone()).sub(socket.position).normalize();
 const correction=new T.Quaternion().setFromUnitVectors(tip,desired);
 const pose=socket.quaternion.clone();
 socket.quaternion.slerp(correction.multiply(pose),turn);
 socket.updateMatrixWorld(true);
 return target;
}

import {T} from './sculpt.mjs';
const {sin,cos,PI}=Math;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const axis=v(-1,0,0),point=v(),tip=v(),dir=v(),n=v(),drop=v(),origin=v(),rotation=new T.Quaternion(),prior=new T.Quaternion();
const obstacles=Array.from({length:7},()=>({center:v(),radius:0}));
function sphere(i,center,radius){
 obstacles[i].center.copy(center);obstacles[i].radius=radius;
}
// Solve in pelvis space. The camera, arena movement and order in which
// a clip is scrubbed cannot affect the solution. A swept chain of spheres
// covers the skull, nape, trunk and both upper arms.
export function laySilk(r,time,p,attack,draw,follow,brace,spinning,beat){
 if(!r.streamers.length)return;
 const {body,head,arms,D:{frame:id}}=r;
 const Q=body.quaternion;
 sphere(0,point.copy(head.position).applyQuaternion(Q),id===3?.24:.217);
 sphere(1,point.set(0,.614,0).applyQuaternion(Q),.168);
 sphere(2,point.set(0,.387,0).applyQuaternion(Q),.171);
 for(const [i,arm] of arms.entries()){
  sphere(3+i,point.copy(arm.position).applyQuaternion(Q),.114);
  sphere(5+i,point.set(0,-.203,0).applyQuaternion(arm.quaternion).add(arm.position).applyQuaternion(Q),.094);
 }
 for(let i=0;i<2;i++){
  const chain=r.streamers[i],count=chain.length-1,sign=i?1:-1;
  const length=-chain[1].position.x;
  origin.copy(chain[0].position).applyQuaternion(Q);
  prior.copy(Q);
  for(let j=0;j<count;j++){
   const u=(j+.5)/count;
   const wave=attack?beat(p,.128+.209*u,.34+.254*u,.66+.318*u):0;
   const lag=spinning?beat(p,.124+.142*u,.323+.256*u,.614+.311*u):0;
   const flutter=time-5.523*u-i*1.443;
   const roll=.212*cos(flutter)+.155*sign+.512*lag;
   const sweep=(id===0?-1.721:-.801)+.088*cos(time)+.228*draw-.23*follow+.122*sign
     +.084*sin(u*5.31+time)+.47*lag-.19*u*wave;
   const arc=(i?.124:-.163)+.478*sin(7.84*u+1.527*i)+.253*sin(flutter)-.215*wave+.254*brace;
   dir.set(-cos(sweep)*cos(arc),-sin(arc),sin(sweep)*cos(arc));
   // Exit the neck along the back of the collar before responding to the wind.
   drop.set(-.226,.233-.22*sign,-1).applyQuaternion(Q).normalize();
   dir.lerp(drop,.764*(1-u)**7).normalize();
   tip.copy(origin).addScaledVector(dir,length);
   for(let iter=0;iter<3;iter++){
    for(const {center,radius} of obstacles){
     const gap=radius+(.072+.012*sin(PI*u))*Math.min(1,j*.46);
     n.subVectors(tip,center);
     if(n.lengthSq()<gap*gap)tip.copy(center).addScaledVector(n.normalize(),gap);
    }
    dir.subVectors(tip,origin).normalize();
    tip.copy(origin).addScaledVector(dir,length);
   }
   // Transport the width direction without a twist discontinuity at a turn.
   if(j===0)rotation.setFromUnitVectors(axis,dir);
   else{
    n.copy(axis).applyQuaternion(prior);
    rotation.setFromUnitVectors(n,dir).multiply(prior);
   }
   const link=chain[j];
   link.quaternion.copy(prior).invert().multiply(rotation);
   link.rotateX(j===0?roll:.065*cos(flutter));
   prior.multiply(link.quaternion);
   origin.copy(tip);
  }
  chain[count].quaternion.identity();
 }
}

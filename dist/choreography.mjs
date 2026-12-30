import {laySilk} from './silk.mjs';
import {deform} from './drape.mjs';
// Timeline is normalized to the hit event at 47% of a turn. Left/right are local X.
// The base is the ankle plane. All measurements are in court units.
const {sin,cos,hypot,atan2,acos,PI}=Math;
const clamp=x=>Math.min(1,Math.max(0,x));
function ramp(a,b,t){const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const beat=(t,a,b,c)=>ramp(a,b,t)*(1-ramp(b,c,t));
const styles=[
 // height above ankles, left and right foot offsets, torso yaw, pitch, roll, shoulder raise, arm splay, elbow
 [.812,[-.54,-.728],[.267,.677],-.642,.317,-.119,[-1.032,1.129],[.628,.412],[.287,.391]],
 [.968,[-.39,.212],[.43,-.23],.241,-.056,.022,[.407,-.201],[.516,.532],[.913,.72]],
 [1.04,[-.081,.181],[.058,-.188],.317,-.025,-.03,[.021,-.11],[.644,.924],[1.515,1.373]],
 [.581,[-.407,.55],[.424,-.708],.704,.789,.058,[.101,-.611],[.737,1.102],[.458,.768]]
];

// Analytic two-link solution. Knee moves in the bend plane, ankle stays level in world space.
function solveLeg(r,i,dx,dy,dz,turn){
 const thigh=r.legs[i],shin=r.boots[i],foot=r.feet[i],a=-shin.position.y,b=-foot.position.y;
 const side=i?1:-1,z=sin(turn)*dx+cos(turn)*dz,x=cos(turn)*dx-sin(turn)*dz;
 const height=hypot(dy,x),d=Math.min(a+b-.00001,hypot(height,z));
 const bend=acos(Math.max(-1,Math.min(1,(d*d-a*a-b*b)/(2*a*b))));
 const angle=atan2(z,height)+atan2(b*sin(bend),a+b*cos(bend));
 thigh.rotation.set(-angle,turn,atan2(x,dy),'YZX');
 shin.rotation.set(bend,0,0);
 foot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert();
 foot.rotateY(turn+side*.09);
}

export function animateLead(r,t,{pose='idle',phase:p=0,active=false,travel=0,stunned=false,loop=false}){
 const {D:{frame:id,look},waist,body,head,arms,hands,eyes,ears,skirts,weapons,grip}=r;
 let [height,left,right,yaw,pitch,roll,raise,splay,bend]=styles[id];
 if(look){
  const adjust=pair=>[pair[0]*look.width,pair[1]*(.67+.33*look.width)];
  left=adjust(left);right=adjust(right);
  height+=look.shift;pitch+=look.lean;
  yaw+=look.lean*.523;
 }
 const period=look?.period??[2.4,2.8,2.4,1.8][id];
 // The cyclic breath must not race through a full period in a single short attack.
 const cycle=loop&&pose!=='idle'?sin(p*PI*2)*.103:t/period;
 const time=cycle*PI*2+id*.8+(look?r.D.id*.457:0);
 const breath=sin(time),sway=cos(time*(loop?1:.5)),flinch=pose==='hit'?beat(p,0,.2,1):0;
 const down=pose==='defeat'?ramp(0,1,p):0;
 const block=pose==='guard'?beat(p,0,.27,.98):0;
 const win=pose==='victory'?beat(p,0,.41,.97):0;
 const show=pose==='signature';
 const greet=show?beat(p,.019,.37,.953):0;
 const flourishHand=show?beat(p,.194,.544,.886):0;
 const nod=show?beat(p,.156,.292,.521)-.61*beat(p,.356,.579,.931):0;
 const attack=!['signature','idle','guard','hit','defeat','victory'].includes(pose);
 const melee=['slash','pounce','punch','slam','claw'].includes(pose);
 const wide=pose==='sweep'||pose==='thunder'||pose==='quake';
 const flying=pose==='pounce'||pose==='slam';
 const burst=pose==='nova'||pose==='inferno'||pose==='tide'||pose==='thunder'||pose==='quake';
 const prep=attack?beat(p,0,.23,.439):0;
 const drive=attack?beat(p,melee?.306:.237,.47,.794):0;
 const follow=attack?beat(p,.457,.622,.978):0;
 const release=attack?beat(p,.31,.507,.925):0;
 const draw=attack?beat(p,.08,.314,.493):0;
 const spinning=pose==='sweep'||pose==='thunder'||pose==='pounce';
 const spin=spinning?2*PI*ramp(.123,.533,p):0;
 const step=melee?ramp(.203,.436,p)*(1-ramp(.612,.856,p)):0;
 const plant=melee?beat(p,.193,.326,.443):0;
 const returnStep=melee?beat(p,.585,.711,.871):0;
 const flourish=attack?sin(p*PI):0;
 const aerial=spinning||flying;
 const liftoff=spinning?.108:.153,landing=spinning?.528:.464;
 const flight=clamp((p-liftoff)/(landing-liftoff));
 const hop=aerial?(spinning?.329:.371)*4*flight*(1-flight):burst&&id!==1?.223*beat(p,.16,.402,.69):0;
 const compression=aerial?beat(p,landing-.042,landing+.064,landing+.231):0;
 const contact=attack?beat(p,.365,.47,.583):0;
 const brace=attack?beat(p,.54,.694,.927):0;
 const thrust=melee?1:.36;
 let dip=.013*breath-(active?.026:0)-.101*prep-.061*brace-.126*compression-.105*block-.242*down;
 let forward=.018*breath+(id===1?.222:.154)*drive*thrust+.047*step-.066*prep-.09*flinch;
 let lean=pitch+.028*breath+.16*prep+.275*thrust*drive+.146*block-.382*flinch+.62*down-.18*win;
 let twist=yaw+.048*sway+.083*block;
 let bank=roll+.031*sway+.157*flinch;
 const shoulder=[...raise],side=[...splay],elbow=[...bend],cross=[0,0];
 switch(id){
  case 0:
   // Draw high across the shoulder, cut through on a diagonal, recover tip last.
   twist+=1.383*draw+.223*drive-.37*follow;
   bank+=.258*prep-.223*drive+.146*follow;
   shoulder[1]+=1.33*draw+.624*drive-.552*follow;
   shoulder[0]-=.481*drive;side[0]+=.632*release;
   elbow[1]+=.691*draw-.323*drive;
   cross[1]+=.073*drive-.669*follow;
   side[1]+=.417*prep+.131*drive-.19*follow;
   if(!melee){shoulder[0]+=2.14*release;shoulder[1]+=.793*prep;lean-=.314*release}
   break;
  case 1:
   twist+=.539*prep-.982*drive+.169*follow;
   bank+=.142*prep-.119*drive;
   shoulder[1]-=.317*prep;shoulder[1]+=1.496*drive;
   elbow[1]+=.35*prep-.756*drive;side[1]-=.282*drive;cross[1]+=.419*drive;
   shoulder[0]+=.225*draw-.421*release;
   side[0]+=.671*step+.41*draw;
   cross[0]+=.322*step;
   elbow[0]-=.402*step;
   if(flying||wide){shoulder[0]+=.485*prep+1.12*drive;shoulder[1]+=1.9*draw;lean+=.281*release;dip-=.103*release}
   break;
  case 2:
   // The caster lifts the staff and opens the opposite palm on the release.
   twist-=.6*prep;twist+=.535*release;
   bank+=.167*draw-.121*follow;lean-=.21*release;
   shoulder[0]+=.691*draw+.321*drive;side[0]+=.393*release+.393*draw;
   cross[0]-=.31*draw;
   shoulder[1]+=1.034*drive;side[1]+=.772*release;elbow[1]-=.51*drive;
   dip+=.056*flourish;
   break;
  case 3:
   twist+=.666*draw-1.228*drive+.631*follow;
   shoulder[1]+=1.398*drive;shoulder[0]+=1.053*follow-.767*drive;
   cross[1]+=.996*drive;cross[0]+=.607*follow;
   side[1]+=.667*draw;side[0]+=.4*drive;
   lean-=.476*release;bank+=.471*drive-.268*follow;
   dip+=.165*drive;
   break;
 }
 // A separate accent for each skill, keeping the shared hit frame.
 if(pose==='nova'){shoulder[0]+=1.31*draw;shoulder[1]+=1.47*draw;lean-=.61*prep;side[0]+=.78*follow;side[1]+=.78*follow}
 if(pose==='bless'){side[0]+=.61*prep;bank+=.26*drive;lean+=.27*follow}
 if(pose==='bloom'){shoulder[0]+=.251*draw;shoulder[1]+=.967*prep;bank-=.21*flourish}
 if(pose==='tide'){side[1]+=.74*release;twist-=1.5*prep;bank+=.36*draw}
 if(pose==='bind'){side[0]+=.78*draw;side[1]+=1.07*draw;shoulder[0]+=1.02*drive}
 if(pose==='thunder'){shoulder[0]+=1.526*drive;lean-=.298*release;side[0]+=.319*drive;dip+=.123*drive}
 if(pose==='siphon'){lean-=.35*draw;elbow[1]+=1.43*follow;cross[0]+=.5*draw}
 if(pose==='quake'){bank+=.21*prep;dip-=.08*drive}
 if(pose==='inferno'){shoulder[0]+=.55*draw;twist+=1.26*prep-.52*drive;side[0]+=.41*follow}
 // Independently shaped follow-through. The spell hand arrives after the staff.
 if(id===2){
  shoulder[1]+=.223*follow;cross[0]-=.329*release;
  if(pose==='bless'){elbow[1]+=.577*draw;side[1]-=.691*draw;lean+=.202*follow}
  if(pose==='bloom'){cross[1]-=.797*drive;shoulder[1]+=.534*release}
 }
 if(id===0&&pose==='inferno'){bank-=.329*release;shoulder[1]+=.627*drive;cross[1]+=.494*drive}
 if(id===1&&pose==='quake'){shoulder[1]-=.728*contact;bank+=.243*contact}
 // Hips initiate the draw, the shoulder follows and then settles through the ribs.
 const inhale=sin(time-.823)*(1-contact),leadIn=attack?beat(p,.002,.146,.414):0;
 const recoil=attack?beat(p,.49,.59,.79)-.41*beat(p,.682,.789,.971):0;
 const shift=leadIn*[.048,-.067,.049,-.051][id]+recoil*[-.04,.082,-.034,.058][id];
 const rhythm=sin(time-.478);
 lean+=.022*inhale+.109*leadIn-.081*recoil;
 twist+=.029*rhythm*(1-contact)+.156*leadIn-.119*recoil;
 bank+=.014*inhale-.079*leadIn+.068*recoil;
 dip+=.009*inhale-.048*leadIn-.047*recoil;
 if(show){
  // Salute, shield oath, greeting and a wink over the goggles.
  twist+=[.256,-.271,-.255,-.318][id]*greet;
  bank+=[-.143,.076,.124,-.18][id]*flourishHand;
  lean+=[-.151,-.123,-.1,-.289][id]*greet+.076*nod;
  dip+=[.066,-.047,.063,.133][id]*greet;
  if(id===0){shoulder[0]+=1.95*greet;side[0]+=.56*flourishHand;elbow[0]+=1.094*greet;cross[0]-=.178*greet}
  if(id===1){shoulder[0]-=.666*greet;side[0]+=.531*greet;shoulder[1]+=.798*greet;cross[1]+=.687*greet;elbow[1]+=.863*greet;side[1]-=.236*greet}
  if(id===2){side[0]+=.37*greet;shoulder[1]+=.972*greet;side[1]+=.191*greet+.291*sin(PI*p*6)*flourishHand;elbow[1]+=.309*greet}
  if(id===3){shoulder[0]+=.334*greet;shoulder[1]+=.157*greet;side[0]+=.204*greet;side[1]+=.313*flourishHand}
 }
 if(look){
  const flare=flourishHand+.42*win;
  const weight=1-contact;
  shoulder[1]+=weight*(.81*look.lean+.075*sway)+flare*look.width*.22;
  side[0]+=weight*(look.width-1)*.39;
  elbow[1]+=weight*(look.width-1)*.481;
  twist+=look.lean*nod;
  lean+=look.lean*flourishHand;
  // Let the hit frame land in the shared contact pose; vary guard and recovery.
  const rest=1-drive;
  switch(r.D.id){
   case 4:shoulder[0]+=.811*rest;side[0]+=.383*rest;break;
   case 5:side[1]-=.354*rest;elbow[1]+=.669*rest;break;
   case 6:shoulder[1]+=.681*rest;elbow[0]+=.421*rest;break;
   case 7:shoulder[0]+=.32*rest;side[1]-=.201*rest;break;
   case 14:elbow[1]+=.873*rest;bank+=.127*rest;break;
   case 17:shoulder[0]+=.536*rest;side[0]+=.487*rest;break;
   case 20:shoulder[1]+=.383*rest;elbow[1]+=.24*rest;break;
   case 22:side[1]+=.544*rest;shoulder[0]-=.471*rest;break;
   case 28:shoulder[1]+=.558*rest;side[1]+=.443*rest;break;
   case 33:elbow[0]+=.677*rest;shoulder[1]+=.261*rest;break;
   case 36:side[0]+=.292*rest;elbow[1]-=.324*rest;break;
   case 40:side[0]+=.397*rest;shoulder[1]+=.546*rest;break;
   case 45:elbow[0]+=.538*rest;shoulder[0]+=.376*rest;break;
   case 51:elbow[1]-=.676*rest;side[0]-=.155*rest;break;
   case 54:side[1]+=.56*rest;shoulder[1]+=.538*rest;break;
   case 55:elbow[1]+=.421*rest;shoulder[0]-=.272*rest;break;
  }
  if(r.D.id===17)twist+=.37*greet;
  if(r.D.id===45||r.D.id===55)lean+=.31*nod;
  if(r.D.id===40||r.D.id===54)bank+=.218*nod;
  if(r.D.id===22)dip+=.192*flare;
 }
 const pivot=shift+(id===3?-.065:.037)*sway+(id===3?-.101:.08)*(drive-prep);
 const lift=hop+(id===2?.143*release:0);
 // A foot remains pinned between lift-off and recovery. The leading knee folds
 // into the jump, the rear heel rolls through the push-off, then lands last.
 const feet=[left,right].map(([x,z],i)=>{
  const lead=i===(id===0||id===1?1:0);
  const reach=lead?(id===1?.451:.199):.085;
  const air=aerial?hop:0;
  const toe=lead?-.299*plant+.175*returnStep:.285*step;
  const up=lead?.165*plant+.129*returnStep:.073*step;
  // Only the heel lifts on the trailing foot. The toe stays over the same spot.
  const recoil=lead?0:returnStep*.116;
  return {x:x*(1-.917*air),z:z+reach*(lead?step:recoil)-.95*z*air,up:up+air*(lead?.673:.271),toe:toe+(lead?1:-1)*air};
 });
 // Both legs can reach the ground even as the pelvis transfers across the stance.
 let floor=height+dip;
 for(let i=0;i<2;i++){
  const {x,z,up}=feet[i];
  const length=-r.boots[i].position.y-r.feet[i].position.y-.001;
  floor=Math.min(floor,up+Math.sqrt(Math.max(.04,length*length-(x-pivot)**2-(z-forward)**2)));
 }
 waist.position.set(pivot,floor+.115+lift,forward);
 waist.rotation.y=spin;
 body.rotation.set(lean,twist,bank,'YXZ');
 r.lumbar.quaternion.copy(body.quaternion).invert();
 head.position.copy(r.restHead);
 head.position.y+=.013*sin(time-1.355)-.044*leadIn+.031*recoil-.019*nod;
 head.position.z+=.011*inhale+.032*leadIn-.029*recoil;
 const glance=beat((cycle+id*.19)%1,.188,.328,.553);
 const settle=attack?beat(p,.435,.514,.67):0;
 const concentration=attack?beat(p,.031,.236,.674):0;
 const call=attack?beat(p,.292,.457,.677):0;
 const blinkAt=[.615,.683,.516,.747][id];
 const blink=pose==='idle'?beat((cycle+1)%1,blinkAt-.032,blinkAt,blinkAt+.051):0;
 const find=attack?beat(p,.019,.115,.386):0;
 const aim=attack?beat(p,.114,.277,.674):0;
 const relief=attack?beat(p,.63,.726,.944):0;
 const dart=beat((cycle+id*.17+1)%1,.155,.184,.333)-beat((cycle+.11+1)%1,.422,.452,.593);
 const address=[-.128,.091,-.118,-.087][id]*(1-aim)+.083*find-.055*relief;
 const turn=.129*glance-.092*prep+.074*win;
 head.rotation.set(-lean*.729+.031*cos(time+.36)+(stunned?.33:0)-.184*win-.073*call+.096*brace,
  -twist*.856-.031*sway+turn+.247*plant-.081*follow+address,-bank*.677+.034*breath+.117*glance-.083*draw+.087*relief,'YXZ');
 head.rotation.x+=.151*nod-.074*greet+.09*leadIn-.086*recoil;
 head.rotation.y+=(id===3?.262:-.124)*greet+.079*nod;
 head.rotation.z+=(id===3?.282:id===2?-.201:.13)*flourishHand+(id===3?.177:0)*(.76+.24*breath);
 const smile=greet*[.036,-.018,.056,.043][id]+win*[.043,.026,.057,.044][id]+(id===3?.025:id===0?.016:.008)*glance-.018*flinch-.016*aim;
 r.jaw.rotation.x=flourishHand*[.105,.036,.386,.084][id]+.009+.006*breath+call*[.21,.34,.294,.197][id]+[.09,.194,.414,.181][id]*win+.242*flinch;
  r.tongue.position.y=-.018+.016*call+.013*win+.002*breath+.015*flourishHand;
 r.tongue.scale.y=.34+.72*clamp(r.jaw.rotation.x*6);
 for(const corner of r.smile)corner.position.y=smile;
 r.nose?.scale.set(1+.061*prep+.043*breath,1-.062*call,1+.03*breath);
 for(let i=0;i<2;i++){
  const k=i?1:-1,{x,z,up,toe}=feet[i];
  solveLeg(r,i,x-pivot,floor-up,z-forward,k*(id===2?.126:.36));
  r.feet[i].rotateX(toe);
  // Scapulae glide across the ribcage. The pauldron rides on the
  // shoulder cap with less roll than the underlying upper arm.
  const slide=i?(.079*contact-.058*draw):(-.045*contact+.041*prep);
  const rest=arms[i].userData.rest;
  arms[i].position.set(rest.x-k*.018*(block+draw),rest.y+.013*breath+.017*draw-.026*compression,slide);
  const push=shoulder[i]+(.051-.02*contact)*cos(time+.8*i)+.431*block-.558*flinch+(i?1.81:.6)*win;
  arms[i].rotation.set(-push,cross[i]-k*.64*block,k*(side[i]+.043*breath-.34*block+.157*flinch),'YZX');
  hands[i].rotation.set(-Math.max(.039,elbow[i]+.575*block-.048*sin(time-.81)),0,-k*.084);
  r.mantle[i].quaternion.identity().slerp(arms[i].quaternion.clone().invert(),id===1?.463:.232);
  if(weapons[i]){
   // Blade and hand share the same pivot. Authored wrist angles are body-relative.
   const h=weapons[i];
   h.quaternion.copy(arms[i].quaternion).multiply(hands[i].quaternion).invert();
   h.rotateY((id===0?.384:.19*k)+.549*prep-(id===0?.554:i?-.491:.897)*release);
   h.rotateZ(id===0?-1.04+1.562*draw-.055*release-1.076*follow:-k*((i?2.36:1.886)-1.131*drive+.65*follow));
   h.rotateX((id===0?.354:.49)+(id===3?1.14:.711)*drive+.103*breath);
   if(id===3&&!i)h.rotateX(-.624*prep);
   if(melee&&id===0){
    const arc=beat(p,.34,.47,.583);
    h.rotateX(-.258*arc);
    h.rotateY(.367*arc);
   }
  }
  skirts[i].rotation.set(.23+.063*cos(time+i)+.51*travel+.25*release,.114*sin(time-.9+i)+.173*draw,k*(.054+.313*flourish));
  const flick=beat((cycle+.49*i+.09*id+1)%1,.674,.722,.814);
  ears[i].rotation.set(-.069*breath-.322*draw+.197*follow-.23*flick,0,ears[i].userData.rest+k*(.052*sin(time*(loop?2:1.5)+i)+.148*flinch+.186*flick+.203*settle));
  // The upper lid leads. A short lower-lid lift gives a smile or a wince.
  const tight=[.211,.263,.081,.224][id]*concentration+.152*brace+.32*block;
  const wink=show?beat(p,.403,.492,.62)*(id===3?(i?1:0):id===2?.93:id===0?(i?.139:.64):.49):0;
  const closure=Math.max(wink,blink,.919*flinch,down,win*(id===2?.989:.201));
  const open=1-closure;
  const upper=closure+open*(tight+.093*relief+.046*(k<0?draw:win));
  const lower=closure+open*(.444*tight+.198*win+.057*call);
  const lid=r.lids[i];
  eyes[i].scale.y=Math.max(.018,1-(upper+lower)*.5);
  eyes[i].position.y=(lower-upper)*.5*lid.ht;
  lid.upper.position.y=-1.015*lid.ht*upper;
  lid.lower.position.y=1.011*lid.ht*lower;
  const dx=.026*dart*(1-aim)+.009*relief-k*(.016+.009*aim);
  const dy=.004*glance+.009*prep-.005*follow+.006*win;
  r.gaze[i].position.set(dx,dy,-1.1*dx*dx);
  r.gaze[i].rotation.y=2.2*dx;
  r.catchlights[i].position.set(.83*dx,.83*dy,-1.1*dx*dx-.033*ramp(.418,.674,upper));
  r.pupils[i].scale.x=1+.101*breath-.317*aim+.244*win+.25*flinch;
  r.brows[i].rotation.z=k*(.127*aim-.061*flinch-.236*win-.137*glance*(i?1:.37));
  r.brows[i].position.y=r.brows[i].userData.rest+.008*cos(time+i)+.022*win+.014*flinch-.039*aim+.019*find+.019*glance*(i?.86:.19);
 }
 if(grip){
  grip.quaternion.copy(arms[0].quaternion).multiply(hands[0].quaternion).invert();
  grip.rotateY(id===1?-.639+.37*block+.394*release:-.155);
  grip.rotateZ(id===2?.147+.311*release+.034*sway:-.063-.124*drive-.229*step);
  grip.rotateX(-lean*.76+.087+.291*draw);
 }
 // Clear the returning wrist and the whole length of the right-hand blade.
 const retreatCurl=id===3&&attack?
  .15*ramp(.027,.185,p)*(1-ramp(.299,.457,p))+
  .48*ramp(.484,.691,p)*(1-ramp(.779,.99,p)):0;
 r.tails.forEach(tail=>tail.rotation.set(.013+.091*sin(time-.64)+.179*travel,
  id===3?.168+.11*cos(time-.73)+.387*draw-.167*follow+retreatCurl:(id===0?-.488:0)+.171*cos(time-.73)-.572*draw+.48*follow,.146*breath+.316*release));
 r.ties.forEach((v,i)=>v.rotation.set(.063*sin(time+i)+.412*travel,.078*breath-.22*draw,.092*sin(time-.51*i)+.411*follow));
 if(r.gesture){
  const {digits,thumb,wrist,k}=r.gesture;
  const open=greet+(id===2?release:drive);
  wrist.rotation.set(-.177-.364*open+.151*draw,k*(.281+.519*open-.422*draw),k*(.139+.241*open));
  thumb.rotation.set(-.15-.32*draw,0,k*(-.091-.362*open));
  digits.forEach(([base,tip],j)=>{
   const curve=.187+j*.066+.053*sin(time-j*.37)-.179*open+.58*draw+.349*block;
   base.rotation.set(-curve,0,k*(j-1.42)*(.096+.148*open));
   tip.rotation.x=-curve*1.232;
  });
 }
 if(look){
  r.wings.forEach((wing,i)=>{
   const k=i?1:-1,light=r.D.id===40||r.D.id===22;
   const beat=sin(time*(light?6:2)+.113);
   wing.rotation.set(-.166-.19*draw,k*(.843+(light?.351:.179)*beat-.516*flourishHand-.414*drive+.28*block),
    k*(-.096+.144*beat+.236*release+.308*flourishHand-.41*down));
  });
  r.tails.forEach((tail,i)=>{
   tail.rotation.y=.176*sin(time-.789*i)+.208*release;
   tail.rotation.x=.114*cos(time-.9*i)+.354*draw;
   tail.rotation.z=(i-2)*.154*flourishHand+.105*sin(time-i*.617);
  });
 }
 laySilk(r,time,p,attack,draw,follow,brace,spinning,beat);
 let index=-1;
 for(const {nodes,kind} of r.flex){
  if(kind==='Spine'||kind==='UpperLid'||kind==='LowerLid'||kind==='Lip')continue;
  index++;
  if(kind==='Silk')continue;
  for(let i=1;i<nodes.length;i++){
   const u=i/(nodes.length-1),offset=time-2.861*u+.549*index;
   const wave=attack?beat(p,.176+.153*u,.387+.231*u,.648+.281*u):0;
   const settle=attack?beat(p,.437+.163*u,.624+.135*u,.815+.171*u):0;
   const j=nodes[i];
   if(kind==='Sleeve'){
    j.rotation.set(-.077*sin(offset)+.231*wave-.099*settle,.044*cos(offset),(index%2?1:-1)*(.089*wave+.053*cos(offset)));
   }else if(kind==='Panel'){
    j.rotation.set(.035*cos(offset)+.099*wave-.078*settle,.089*sin(offset)+.091*wave,(index%2?1:-1)*(.03*sin(offset)+.074*wave));
   }else if(kind==='Hem'){
    j.rotation.set(.064*sin(offset)+.192*wave-.11*settle,.065*cos(offset)+.107*wave,(index?1:-1)*(.034*sin(offset)+.103*wave));
   }else if(kind==='Brush'){
    j.rotation.set(.067*sin(offset)+.116*wave-.076*settle,.088*cos(offset)-.161*wave+.09*settle,.036*sin(offset));
   }else{
    j.rotation.set(.061*sin(offset)-.135*wave,.075*cos(offset)-.08*wave,.074*cos(offset+.51)+.071*wave-.067*settle);
   }
  }
 }
 deform(r);
}

// When a player interrupts an inspection with another skill, interpolate
// from the *displayed* pose. Never blend between the two combatants.
export function capturePose(root){
 const joints=[];
 root.traverse(o=>{
  if(o!==root&&o.isGroup)joints.push([o,o.position.clone(),o.quaternion.clone(),o.scale.clone()]);
 });
 return {root,joints,position:root.position.clone(),rotation:root.quaternion.clone()};
}
export function crossfade(snapshot,root,fraction){
 if(!snapshot||snapshot.root!==root||fraction>=1)return;
 const mix=1-ramp(0,1,fraction);
 root.position.lerp(snapshot.position,mix);
 root.quaternion.slerp(snapshot.rotation,mix);
 for(const [joint,p,q,s] of snapshot.joints){
  joint.position.lerp(p,mix);
  joint.quaternion.slerp(q,mix);
  joint.scale.lerp(s,mix);
 }
 deform(root.userData.rig);
}

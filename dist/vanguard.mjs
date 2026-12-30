import {dress} from './regalia.mjs';
// Hero-specific silhouettes on the existing animation joints. Units are in court space.
import {joint,form,oval,plume,band,gem,thread} from './sculpt.mjs';

const gold=0xffba39, light=0xffeb9a, ink=0x211c38, white=0xfff5e1, plate=0x373567;
const builds=[
 // shoulder width (half), waist, shoulder height, head scale, thigh, shin, limb radius
 [.23,.155,.636,.532,.559,.547,.088],
 [.457,.271,.724,.677,.532,.495,.149],
 [.175,.124,.603,.46,.484,.485,.071],
 [.226,.141,.608,.527,.492,.498,.082]
];

function hilt(parent,side,fire){
 const edge=fire?0xff650b:0x1397ff,core=fire?0xffea65:0x9dffff;
 const h=joint(parent,0,-.344,.025);

 form(h,ink,[[-.16,.031],[.105,.031]],8);
 band(h,gold,0,-.13,0,.033,.033,.015);
 form(h,gold,[[.088,.025],[.108,.109,.063],[.146,.089,.056],[.16,.04]],8);
 const tip=fire?.98:.71;
 plume(h,edge,[[0,.135,0,.042],[0,.244,0,.094],[side*.044,tip*.74,0,.065],[side*.142,tip,0,.001]],.4,6);
 for(const z of [-.025,.025]){
  plume(h,core,[[0,.15,z,.019],[0,.263,z,.05],[side*.04,tip*.73,z,.035],[side*.142,tip,0,0]],.5,6);
 }
 gem(h,core,0,.115,.062,.032);
 return h;
}

function shield(grip){
 // Broad, faceted tower shield with a gold rim and raised paw emblem.
 const face=joint(grip,0,-.12,.154);
 face.scale.set(1.11,1.16,1);
 for(const y of [-.47,.24])band(face,ink,0,y,0,.33,.079,.023);
 for(const [color,d,z] of [[gold,1,0],[plate,.89,.042],[ink,.80,.064]]){
  form(face,color,[[-.745*d,.095*d,.018,z],[-.61*d,.314*d,.067,z],
   [.398*d,.364*d,.081,z],[.555*d,.274*d,.073,z],[.614*d,.04,.031,z]],8);
 }
 oval(face,gold,0,-.102,.15,.148,.121,.038);
 for(let j=0;j<4;j++)oval(face,gold,(j-1.5)*.11,.115-Math.abs(j-1.5)*.052,.15,.046,.069,.023,(1.5-j)*.37);
 for(const k of [-1,1]){
  thread(face,light,.016,[[k*.26,.37,.11],[k*.233,-.44,.115],[0,-.61,.12]]);
  gem(face,gold,k*.23,.352,.12,.046);
 }
 gem(face,light,0,-.45,.137,.064,.115);
}
function moonStaff(grip){
 form(grip,gold,[[-.811,.006],[-.722,.037],[-.25,.022],[.63,.024],[.84,.06],[.932,.021]],10);
 for(let i=0;i<5;i++)band(grip,ink,0,(i-2)*.054,0,.026,.026,.016);
 for(const k of [-1,1]){
  plume(grip,gold,[[0,.799,0,.056],[k*.146,.84,0,.045],[k*.201,1,0,.034],[k*.145,1.18,0,.005]],.93);
  plume(grip,0x0fb08d,[[0,.79,0,.021],[k*.103,.697,0,.044],[k*.07,.527,0,.004]],.3);
 }
 oval(grip,light,0,.992,0,.12);
 oval(grip,0xfffcdb,0,1.012,.03,.096);
}
function mantle(r,k){
 const {a,id}=r.D;
 const flap=joint(r.waist,k*.095,.03,-.078);
 r.skirts.push(flap);
 const end=[-.43,-.29,-.77,-.32][id];
 const reach=id===2?.33:.215;
 const path=[[0,0,0,.099],[k*.103,end*.29,-.034,.137],[k*reach,end*.8,-.143,.107],[k*(reach+.087),end,-.198,.001]];
 plume(flap,id===1?plate:a,path,.46);
 thread(flap,gold,.013,path.map(([x,y,z,w])=>[x+k*w*.72,y,z-.024]));
 if(id===2)plume(flap,white,[[0,.015,.07,.092],[k*.105,-.2,.086,.146],[k*.206,-.45,.042,.154],[k*.31,-.679,-.112,.001]],.52);
 if(id===0||id===3){
  const chain=[];
  const length=id===0?.27:.191;
  let jointParent=r.body;
  for(let i=0;i<5;i++){
   const seg=i?joint(jointParent,-length,0,-.074):joint(jointParent,-.089,.682,-.151);
   chain.push(seg);
   const v=i===4?.001:.099;
   plume(seg,(u,v)=>v>.64?(id===0?0x921632:0x202371):a,[[.031,0,.019,.071],[0,0,0,.089],[-length*.581,.02*k,-.045,.093],[-length,0,-.074,v]],.28,10);
   thread(seg,gold,.006,[[0,.071,.014],[-length*.58,.078+.019*k,-.026],[-length,v*.85,-.056]]);
   jointParent=seg;
  }
  r.streamers.push(chain);
 }
}

export function fitVanguard(r){
 const {body,waist,head,D:{id,a,f}}=r;
 const [chest,mid,high,size,thigh,shin,radius]=builds[id];
 const tank=id===1,healer=id===2;
 const fabric=tank?plate:healer?white:id===0?0xfff5dd:ink;
 r.feet=[];
 r.weapons=[];
 head.position.y=high+size*.466+(healer?.072:.042);
 head.scale.set(size,size*(id===0?.89:1),size);
 form(body,fabric,[[-.09,mid*.72,mid*.73],[.066,mid,mid*.85],[.21,mid*.97,mid*.86],
  [high*.78,chest*.98,chest*.72],[high,chest*1.08,chest*.62],[high+.076,chest*.66,chest*.45],[high+.104,.07,.081]]);
 for(const k of [-1,1]){
  const arm=joint(body,k*chest,high,0),hand=joint(arm,0,-.328,0);
  r.arms.push(arm);r.hands.push(hand);
  const w=radius;
  form(arm,healer?white:f,[[-.39,.034],[-.317,w*.79],[-.147,w*1.2],[0,w*1.21],[w*.84,.047]],12);
  form(hand,tank?plate:ink,[[-.324,w*.78],[-.226,w*.787],[-.08,w*1.12],[.037,w*.85]],12);
  for(const y of [-.248,-.081])band(hand,gold,0,y,0,w,w,.017);
  oval(hand,f,0,-.344,0,w*1.14,w*1.18,w);
  oval(hand,f,-k*w*.69,-.32,w*.7,w*.52,w*.53,w*.48);
  if(tank){
   form(arm,plate,[[-.19,.248,.251],[-.087,.261,.27],[.052,.228,.226],[.174,.115,.138],[.184,0,0]],10);
   band(arm,gold,0,-.154,0,.253,.255,.03);
   band(arm,gold,0,.018,0,.242,.24,.018);
   gem(arm,gold,0,-.065,.263,.058,.068);
  }else if(healer){
   plume(arm,a,[[0,.047,0,.083],[0,-.134,0,.12],[k*.03,-.323,-.086,.145],[k*.047,-.633,-.24,.015]],.71);
   plume(arm,white,[[0,-.04,.02,.079],[0,-.224,.01,.133],[k*.017,-.417,-.073,.161],[k*.047,-.78,-.25,.011]],.62);
   thread(arm,gold,.013,[[k*.079,-.04,.017],[k*.128,-.224,.01],[k*.172,-.417,-.073],[k*.047,-.78,-.25]]);
  }else band(arm,a,0,-.189,0,w*1.12,w*1.12,.024);

  // The foot has its own pivot, independent of the knee angle.
  const leg=joint(waist,k*mid*.66,0),boot=joint(leg,0,-thigh),foot=joint(boot,0,-shin);
  r.legs.push(leg);r.boots.push(boot);r.feet.push(foot);
  form(leg,ink,[[-thigh-.049,w*.71],[-thigh+.045,w],[-.23,w*1.33],[-.084,w*1.51],[.065,w*.93]],12);
  form(boot,tank?plate:ink,[[-shin,w*.82],[-shin*.52,w*1.025],[-.114,w*1.17],[.024,w*.985]],12);
  band(boot,a,0,-.116,0,w*1.19,w*1.19,.026);
  band(boot,gold,0,-shin+.048,0,w*.914,w*.914,.019);
  gem(boot,gold,0,-.022,w,.055,.098);
  form(foot,ink,[[-.115,w*1.17,.155,.069],[-.086,w*1.22,.171,.071],[-.021,w*1.08,.143,.049],[.065,w*.77,.077]],12);
  band(foot,gold,0,-.088,.069,w*1.18,.164,.012);
  mantle(r,k);
  if(id===3||(id===0&&k===1))r.weapons[r.hands.length-1]=hilt(hand,k,id===0);
 }
 band(body,ink,0,.074,0,mid*1.06,mid,.074);
 band(body,a,0,.076,0,mid*1.106,mid*1.05,.045);
 gem(body,gold,0,.081,mid+.064,.089);
 if(tank){
  for(const k of [-1,1]){
   thread(body,gold,.024,[[k*.267,.67,-.208],[k*.186,.411,-.298],[0,.268,-.24]]);
   gem(body,gold,k*.126,.513,-.311,.049);
  }
  gem(body,gold,0,.362,-.285,.092,.134);
 }else if(healer){
  // Split skirt tapers towards the waist and fans away from the knees.
  form(waist,white,[[-.56,.36,.244,-.022,0,.17],[-.31,.27,.189,-.011,0,.097],[-.08,.184,.146],[.015,.145,.116]]);
  band(waist,gold,0,-.522,-.022,.35,.244,.017,.16);
  band(waist,a,0,-.468,-.022,.332,.235,.039,.144);
 }
 const neck=chest*(tank?.7:1.02);
 form(body,a,[[high-.04,neck,neck*.87],[high+.031,neck*1.136,neck],[high+.102,neck*.87,neck*.78],[high+.105,.121,.111]],14);
 gem(body,gold,0,high,neck,.063);
 if(tank||healer){
  r.grip=joint(r.hands[0],0,-.344,.03);
  if(tank)shield(r.grip);
  else{
   moonStaff(r.grip);r.grip.scale.y=1.13;
   for(let j=0;j<5;j++){
    const theta=j*2*Math.PI/5;
    oval(head,white,-.35+.081*Math.sin(theta),.224+.081*Math.cos(theta),.369,.054,.084,.049,-theta);
   }
   oval(head,gold,-.35,.224,.408,.06);
  }
 }
 dress(r,builds[id]);
}

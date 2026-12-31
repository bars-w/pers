// Hero meshes. Dimensions are local to the joint. Local +Z points forward.
// A section of a garment is [x,y,z, halfWidth, halfDepth, twist, camber].
// The same skin, including its painted edge details, drives every renderer.
import {joint as J,form as F,oval as O,plume as P,thread as L,gem as G,band as B,patch} from './sculpt.mjs';
import {finish} from './brocade.mjs';
import {flex} from './drape.mjs';
import {portraitSculpt} from './portrait-sculpt.mjs';
const {sin,cos,PI,abs,pow}=Math;
const gold=0xf5ab39,pale=0xffdc76,bronze=0x9d4a19,coal=0x291832,ink=0x15122b,ivory=0xfff0db,scarlet=0xe41730,jade=0x0ae4ba;
const silk=[0xbd0d29,0x423958,0x04795b,0x303fba],leather=[0x3e2438,0x352139,0x2a4036,0x262147];
function blend(a,b,t){
 t=Math.min(1,Math.max(0,t));const s=1-t;
 return (((a>>16)*s+(b>>16)*t)<<16)|((((a>>8&255)*s+(b>>8&255)*t)|0)<<8)|((a&255)*s+(b&255)*t);
}
const grad=(a,b)=>t=>blend(a,b,t);
const goldLeaf=(t,v)=>blend(0xae511a,0xffd964,.14+.79*sin(t*3.68+.21)+.16*sin(v*18));
goldLeaf.metal=true;
const weave=(a,n=7)=>finish(0,(u,v)=>blend(0x200f2d,a,.745+.139*cos(v*PI*2*n+2*u)+.145*sin(PI*u)));
const satin=(base,edge)=>(u,v)=>blend(base,edge,.57+.27*cos(7*PI*v-u*4)+.19*sin(u*PI));
const levelCount=(lod,base)=>Math.max(4,Math.round(base*([.45,.62,.86,1][lod+1]||1)));
function sample(section,t){
 const x=t*(section.length-1),i=Math.min(section.length-2,Math.floor(x)),s=x-i;
 const a=section[Math.max(0,i-1)],b=section[i],c=section[i+1],d=section[Math.min(section.length-1,i+2)];
 return b.map((val,n)=>{
  let v=c[n]-val;
  return val+v*s*s*(3-2*s)+.5*s*(1-s)*((1-s)*(c[n]-a[n])+s*(val-d[n]));
 });
}
function cloth(node,base,sections,lod,border=true,pattern=false){
 const path=sections.map(([x,y,z,w,depth=.03,a=0,b=0])=>[x,y,z,w,depth,a,b]);
 const n=levelCount(lod,sections.length*3),m=levelCount(lod,16);
 const surface=(t,k,off=0)=>{
  let [x,y,z,w,d,a,b]=sample(path,t);
  const height=d*(1-k*k)+b*sin(k*PI)+off;
  return [x+k*w*cos(a)-height*sin(a),y,z+k*w*sin(a)+height*cos(a)];
 };
 const rows=Array.from({length:n+1},(_,i)=>Array.from({length:m+1},(_,j)=>surface(i/n,j*2/m-1)));
 patch(node,finish(0,satin(blend(base,ink,.5),base)),rows,(...p)=>p);
 if(border){
  for(const k of [-1,1]){
   const edge=Array.from({length:n+1},(_,i)=>surface(i/n,k*.97));
   L(node,gold,.009,edge,5);
   if(lod>=1)L(node,pale,.0027,Array.from({length:n},(_,i)=>surface(i/n,k*.84,-.003)),4);
  }
  if(pattern)for(const k of [-1,1]){
   const motif=[[.57,0],[.71,.56],[.74,.34],[.86,.52],[.74,.11],[.71,.29],[.57,0]];
   const pts=motif.map(([u,f])=>surface(u,k*f));
   L(node,pale,.008,pts,5);
  }
 }
}
function braid(j,r,d,y,thickness,color,cycles=10,offset=0){
 for(let q=0;q<2;q++){
  const pts=Array.from({length:cycles*6+1},(_,i)=>{
   const a=i*PI/(cycles*3),w=a*cycles+q*PI;
   return [sin(a)*(r+thickness*.51*cos(w)),y+thickness*.56*sin(w)+offset*cos(a),cos(a)*(d+thickness*.51*cos(w))];
  });
  L(j,color,thickness*.71,pts,5);
 }
}
function bezel(node,x,y,z,r,stone,side=1){
 const h=J(node,x,y,z);
 h.rotation.y=side<0?PI:0;
 O(h,bronze,0,0,0,r,r,.26*r);
 O(h,goldLeaf,0,.03*r,.13*r,r*.982,r*.981,.28*r);
 O(h,0x50202b,0,0,.296*r,r*.753,r*.804,.22*r);
 O(h,grad(blend(stone,0xffffff,.5),blend(stone,ink,.62)),0,0,.409*r,r*.66,r*.68,.349*r);
 O(h,0xfff6cf,-.22*r,.264*r,.748*r,r*.153,r*.118,r*.044,.4,8,6);
}
function paw(node,x,y,z,s,side){
 const j=J(node,x,y,z);j.rotation.y=side<0?PI:0;
 O(j,goldLeaf,0,-.013*s,0,.113*s,.093*s,.045*s);
 for(let i=0;i<4;i++)O(j,goldLeaf,(i-1.5)*.084*s,(.146-.038*(i-1.5)**2)*s,-.004*s,.034*s,.057*s,.028*s,(1.5-i)*.32);
}
function sabre(h,k,fire){
 const hue=fire?0xff6507:0x276dff,glow=fire?0xffea55:0x68ffff,deep=fire?0xac2121:0x2528bf;
 const l=fire?.766:.557;
 F(h,coal,[[-.209,.011],[-.168,.034],[-.112,.031],[.095,.032],[.114,.013]],10);
 for(const d of [-.178,-.14,.073])B(h,goldLeaf,0,d,0,.036,.038,.011);
 for(let j=0;j<6;j++)B(h,bronze,0,-.112+j*.033,0,.032,.032,.006,.018);
 O(h,goldLeaf,0,-.194,0,.044,.035,.041);
 F(h,goldLeaf,[[.076,.038],[.099,.098,.074],[.121,.083,.061],[.145,.046,.039]],12);
 for(const sign of [-1,1]){
  P(h,goldLeaf,[[0,.106,0,.023],[sign*.078,.099,0,.029],[sign*.117,.152,0,.018],[sign*.117,.228,0,.001]],.76);
 }
 // Faceted, curved edge with different temper colours along the fuller.
 for(const side of [-1,1]){
  bezel(h,0,.113,.067*side,.034,fire?0xff3630:jade,side);
  P(h,grad(fire?0xff2500:0x0472ff,fire?0xffcb24:0x1afafa),[[0,.131,0,.011],
   [-k*.079,.189,0,.02],[-k*.143,.268,0,.027],[-k*.206,.284,0,.002]],.521,8);
  const rows=Array.from({length:23},(_,i)=>{
   const t=i/22,w=.079*pow(1-t,.62)*(1+.43*sin(t*PI));
   const x=-k*.236*t*t*t,y=.13+t*l;
   return [-1,-.82,-.63,-.25,.04,.62,.94,1].map(q=>[x+w*q,y,side*(1-q*q)*.026*(1-t*t)]);
  });
  patch(h,finish(3,(u,v)=>[deep,hue,glow,0xfffee6,0xfffaca,glow,hue,deep][Math.round(v*8)]),rows,(...p)=>p);
 }
 for(let i=0;i<4;i++){
  const d=.12+.148*i,w=(.098-.009*i)*(fire?1:.6);
  P(h,grad(glow,hue),[[-k*d*d*d*.236,.13+l*d,0,.014],[-k*(d*d*d*.236+w*.85),.13+l*(d+.09),0,w*.37],
   [-k*(d*d*d*.236+w*1.52),.13+l*(d+.155),.009,w*.229],[-k*(d*d*d*.236+w*1.41),.13+l*(d+.24),0,.001]],.43);
 }
}
function shield(grip){
 const j=J(grip,0,-.111,.134);
 for(const side of [-1,1]){
  const path=[[0,.71],[.376,.577],[.435,.48],[.407,-.603],[.331,-.728],[0,-.906]];
  const face=path.map(([x,y])=>[[0,y,.169],[side*x*.625,y,.122],[side*x,y,.056],[side*x,y,-.041],[side*x*.62,y,.019],[0,y,.061]]);
  patch(j,finish(1,(t,v)=>v>.4?0x35223c:blend(0x171831,0x474364,.36+.57*t)),face,(...p)=>p);
  L(j,bronze,.058,path.map(([x,y])=>[x*side,y,x===0?.12:.032]),7);
  L(j,goldLeaf,.045,path.map(([x,y])=>[x*side,y,x===0?.16:.085]),7);
  // Borders of the shield echo the inlaid central medallion.
  for(let n=0;n<9;n++){
   const y=.38-n*.097;
   O(j,goldLeaf,side*.359,y,.099,.016,.018,.016,0,8,6);
  }
  for(const sy of [-1,1]){
   const arc=Array.from({length:15},(_,i)=>{
    const a=PI*.5*i/14,x=.273*cos(a);
    return [side*x,-.018+sy*.302*sin(a),.177-.156*x];
   });
   L(j,goldLeaf,.012,arc);
   L(j,0xb77236,.007,arc.map(([x,y,z])=>[x*.913,y*.923,z+.003]));
   L(j,bronze,.008,[[side*.27,.069*sy,.132],[side*.206,.344*sy,.144],[side*.119,.439*sy,.159],[side*.071,.327*sy,.166],[side*.145,.314*sy,.153]]);
  }
  for(const y of [.48,-.544]){
   G(j,gold,side*.348,y,.098,.084,.162);
   O(j,bronze,side*.353,y,.151,.025,.025,.014);
   P(j,goldLeaf,[[side*.395,y+.023,.076,.05],[side*.289,y-.038,.12,.034],[side*.187,y-.161,.155,.001]],.59);
  }
  L(j,pale,.013,[[0,.546,.168],[side*.302,.43,.115],[side*.302,-.491,.115],[0,-.784,.169]]);
 }
 paw(j,0,-.056,.197,1.52,1);
 G(j,gold,0,-.613,.18,.064,.175);
 G(j,jade,0,-.613,.217,.037,.086);
 bezel(j,0,.431,.176,.053,jade);
 G(j,gold,0,.381,.183,.043,.118);
}
function staff(j){
 F(j,grad(0x311a28,0x8e4820),[[-1.001,.001],[-.923,.026],[.674,.023],[.76,.051],[.862,.027]],10);
 for(let y of [-.916,-.823,-.19,.18,.625,.735,.81])B(j,goldLeaf,0,y,0,.033,.034,.014);
 for(let k of [-1,1]){
  P(j,goldLeaf,[[0,.796,0,.033],[k*.127,.85,0,.035],[k*.204,1.025,0,.049],[k*.164,1.155,0,.026],[k*.083,1.228,0,.001]],.93,12);
  for(let n=0;n<2;n++){
   const points=[[k*.042,.776,.01,.014],[k*.146,.823,.029,.026],[k*.232,.935,.029,.021],[k*.289,1.109-n*.094,.035,.001]];
   P(j,grad(0x06977b,0xc3ff5e),points.map(([x,y,z,w])=>[x*(1+.121*n),y-.063*n,z,w]),.648);
   L(j,gold,.006,points.map(([x,y,z])=>[x*(1+.121*n),y-.063*n,z+.013]));
  }
  P(j,grad(0x07503b,0xa0e332),[[0,.723,0,.014],[k*.116,.768,0,.045],[k*.2,.748,.023,.043],[k*.289,.67,.011,0]],.54);
 }
 O(j,grad(0xff9827,0xffe953),0,1.032,0,.139,.139,.137,0,24,16);
 O(j,0xfffee0,0,1.058,.027,.115,.111,.117);
 for(const k of [-1,1]){
  const ring=J(j,0,1.031,0);ring.rotation.z=k*.502;ring.rotation.x=k*.793;
  B(ring,pale,0,0,0,.172,.177,.008);
 }
 bezel(j,0,.808,.059,.055,jade);
 const bell=J(j,-.09,.683,.016);
 L(bell,bronze,.008,[[.04,.131,0],[0,.029,.044],[0,-.11,.037]]);
 O(bell,jade,0,-.022,.031,.042);B(bell,gold,0,-.081,.031,.036,.039,.012);
 for(let i=-2;i<=2;i++)P(bell,grad(0x026d51,0x20c69c),[[0,-.081,.031,.011],[i*.019,-.267,.034,.018],[i*.024,-.324,.031,.004]],.81,6);
}
const builds=[
 // shoulder, midsection, shoulder height, head scale, thigh, shin, leg, arm, upper arm
 [.231,.114,.629,.557,.601,.615,.085,.065,.377],
 [.489,.254,.752,.668,.548,.526,.154,.152,.381],
 [.18,.106,.591,.475,.547,.528,.062,.054,.351],
 [.228,.134,.591,.546,.548,.538,.088,.071,.368]
];
// Gripping fingers are built in the frame of the handle. The upper glove
// stays on the forearm, so rotating a blade also turns its knuckles.
function gripHand(r,i,anchor,lod){
 const healer=r.D.frame===2,cat=r.D.frame===3,k=i?1:-1;
 const glove=healer?0xffeadb:cat?0x362a58:0x432136;
 const edge=healer?0xdb9d96:cat?0x735389:0x995044;
 const palm=J(anchor);r.palms[i]=palm;
 O(palm,grad(glove,edge),k*.039,-.012,-.018,.046,.069,.056,-k*.17,14);
 for(let d=0;d<4;d++){
  const y=.038-d*.031;
  const w=.018-.0011*d;
  P(palm,grad(edge,glove),[[k*.055,y,-.021,w],[k*.051,y,.021,1.176*w],[k*.019,y+.002,.047,w],
   [-k*.021,y,.045,w*.906],[-k*.046,y-.003,.019,w*.86],[-k*.038,y-.004,-.01,w*.417]],.966,9);
  if(!healer&&lod>=0)O(palm,d===0?goldLeaf:edge,k*.05,y,.026,.014,.013,.012);
 }
 P(palm,glove,[[k*.063,.011,-.051,.019],[k*.016,.049,-.054,.024],[-k*.025,.058,-.029,.025],
  [-k*.052,.042,.006,.02],[-k*.044,.014,.046,.017],[-k*.022,.006,.058,.007]],.82,10);
 if(!healer)B(palm,goldLeaf,0,-.076,0,.042,.044,.009);
}
function openHand(r,i,hand){
 const k=i?1:-1,healer=r.D.frame===2;
 const leather=healer?ivory:0x432036,tip=healer?0xefaa98:0xb5734d;
 const wrist=J(hand,0,-.288,0);r.palms[i]=wrist;
 F(wrist,grad(leather,healer?0xfff6e8:0x170f27),[[-.111,.039,.017,.007],[-.086,.066,.029,.006],[-.043,.051,.035,.002],[0,.042,.035],[.033,.036,.03]],12);
 B(wrist,goldLeaf,0,-.011,0,.046,.039,.009);
 if(!healer)G(wrist,pale,0,-.072,-.033,.022,.026);
 const digits=[];
 for(let n=0;n<4;n++){
  const x=k*(n-1.5)*.032,w=.017-n*.00085,len=[.099,.111,.099,.074][n];
  const finger=J(wrist,x,-.087+.007*abs(n-1.27),.006);
  const end=J(finger,0,-len*.547,0);
  P(finger,leather,[[0,.013,0,.011],[0,-.009,0,w],[0,-len*.391,0,w*.883],[0,-len*.576,0,w*.768]],.922,8);
  P(end,grad(leather,tip),[[0,.006,0,w*.755],[0,-len*.25,.004,w*.804],[0,-len*.452,.009,w*.53],[0,-len*.512,.01,.001]],1,8);
  digits.push([finger,end]);
 }
 const thumb=J(wrist,-k*.041,-.044,.01);
 P(thumb,grad(leather,tip),[[k*.013,0,0,.02],[-k*.024,-.017,.01,.021],[-k*.038,-.049,.021,.015],[-k*.041,-.077,.039,.004]],1,9);
 r.gesture={digits,thumb,wrist,k};
}
// A single continuous scarf mesh. Each strip has a satin face, a deeper
// underside, a rolled outer edge and a double embroidered border.
function scarf(r,k,lod,high){
 const fox=r.D.frame===0,length=(fox?1.646:1.291)*(k<0?1.026:.874);
 const j=J(r.body,-.061,high+.076,-.131),n=lod>0?16:11;
 flex(r,j,'Silk',Array.from({length:n},(_,i)=>[-length*(i+1)/n,0,0]),x=>-x*n/length);
 const {nodes}=r.flex.at(-1);r.streamers.push(nodes);
 const edge=fox?0xff4541:0x638dff,dark=fox?0x800420:0x160d59;
 const pt=(t,s,d)=>{
  const width=(fox?.111:.094)*(k<0?1:.742)*(.539+.467*sin(PI*t)+.21*t)*(1-pow(t,6));
  return [-length*t,width*s,width*((.156+.075*sin(t*9))*(1-s*s)*d+.206*sin(PI*s+t*5))];
 };
 const steps=n*(lod>=1?4:2),cols=lod>=1?12:7;
 for(const d of [1,-1]){
  const rows=Array.from({length:steps+1},(_,i)=>Array.from({length:cols+1},(_,c)=>pt(i/steps,d*(1-2*c/cols),d)));
  patch(j,finish(0,(u,v)=>blend(dark,edge,.57+.281*cos(v*PI*4-u*6)+.092*sin(PI*3*u)+.096*d)),rows,(...a)=>a);
  for(const s of [-1,1]){
   const line=(q)=>Array.from({length:steps},(_,i)=>pt(i/steps,s*q,d));
   L(j,fox?0xffbc53:0x8acbff,.0036,line(.93),5);
   if(lod>=1)L(j,fox?0xff8271:0x7365ed,.0025,line(.786),4);
  }
  for(const s of [-1,1]){
   const motif=Array.from({length:25},(_,i)=>{
    const u=i/24;return pt(.706+.215*u,s*(.42*sin(PI*u)+.085*sin(PI*2*u)),d*1.099);
   });
   L(j,fox?0xffc14b:0xafdcff,.005,motif,5);
  }
 }
}
function limb(r,i,lod){
 const {body,waist,D:{frame:id}}=r;
 const [chest,mid,high,size,thigh,shin,w,a,length]=builds[id];
 const fox=!id,tank=id===1,healer=id===2,cat=id===3,k=i?1:-1;
 const base=leather[id],clothTone=silk[id],fur=tank?0x9d5031:cat?0x666479:ivory;
 const arm=J(body,k*chest,high,0),hand=J(arm,0,-length,0);
 arm.userData.rest=arm.position.clone();
 const mantle=J(arm);r.mantle.push(mantle);
 r.arms.push(arm);r.hands.push(hand);
 F(arm,grad(tank?0x743420:0xd9bdc2,fur),[[-length-a*.63,.01],[-length,a*.976],[-length*.815,a*1.041,a*1.072,.002,.003*k],[-length*.697,a*1.22,a*1.211,.002,.006*k],
  [-length*.539,a*1.271,a*(tank?1.477:1.34),.018],
  [-length*.288,a*(tank?1.46:1.29),a*1.223,.009,.009*k],[0,a*1.26,a*1.25],[a*.781,a*.704],[a*1.13,.01]],16);
 // Elbow cap fills the radial fold through the full bend.
 O(hand,grad(base,fur),0,-.004,-.006,a*.98,a*1.106,a*1.021,0,14);
 F(hand,grad(0x140e21,base),[[-.309,a*.71],[-.256,a*.794],[-.153,a*1.126],[-.094,a*1.194],[-.033,a*.981],[.058,a*.49]],14);
 if(tank){
  // Two overlapping flared pauldrons. Gold edge follows the angled cut.
  for(let n=0;n<2;n++){
   const j=J(mantle,k*(n?.031:.06),n?.039:-.129,0);
   j.rotation.z=k*.148;
   F(j,finish(1,grad(0x1d102c,0x51436c)),[[-.106,.342,.335],[-.072,.351,.331],[-.023,.307,.32],[.103,.252,.263],[.169,.138,.169],[.186,.027,.039]],12);
   B(j,goldLeaf,0,-.074,0,.343,.337,.025);
   B(j,pale,0,-.038,0,.326,.318,.007);
   for(const side of [-1,1]){
    for(let d=-1;d<=1;d++){
     const a=d*.603+side*1.531;
     L(j,0xe3932b,.009,[[.349*sin(a),-.061,.341*cos(a)],[.298*sin(a),.003,.315*cos(a)],[.246*sin(a),.105,.247*cos(a)],[.129*sin(a),.167,.167*cos(a)]]);
    }
   }
   G(j,gold,k*.084,.024,.313,.087,.118);
   G(j,0x04c3a2,k*.084,.024,.353,.034,.064);
   L(j,gold,.021,[[k*.311,-.074,-.021],[k*.276,.048,-.011],[k*.131,.173,0],[0,.186,.018]]);
  }
 }else{
  F(arm,weave(healer?0x12876b:base),[[-.097,a*1.383],[-.052,a*1.56],[.033,a*1.57],[.08,a*.83],[.091,.02]],14);
  B(arm,goldLeaf,0,-.092,0,a*1.414,a*1.399,.014);
  B(arm,goldLeaf,0,-length*.704,0,a*1.207,a*1.263,.012,.014);
  if(cat)B(arm,0x263acc,0,-.13,0,a*1.382,a*1.293,.025);
  if(fox||cat){
   const flap=J(mantle,k*.019,.015,.008);flap.rotation.z=k*.314;
   F(flap,grad(ink,cat?0x304bbb:0x711829),[[-.117,.129,.114],[-.073,.121,.113],[.005,.112,.105],[.056,.087,.083],[.096,.028,.022]],14);
   B(flap,goldLeaf,0,-.109,0,.132,.118,.014);
   G(flap,pale,k*.024,-.027,.1,.036,.067);
   G(flap,cat?0x50eaff:scarlet,k*.024,-.027,.123,.021,.043);
  }
 }
 if(healer){
  F(hand,grad(ivory,0xcac0a6),[[-.284,.151,.172,-.127],[-.228,.132,.157,-.1],[-.114,.088,.101,-.032],[0,.063,.077]],16);
  B(hand,goldLeaf,0,-.28,-.127,.152,.174,.017);
  const sleeve=J(hand);(r.sleeves??=[]).push(sleeve);
  flex(r,sleeve,'Sleeve',[[0,-.215,-.194],[0,-.396,-.302],[.094*k,-.642,-.371]],(x,y)=>-y*5.33-1.106);
  cloth(sleeve,0x0b9473,[[0,-.067,-.056,.059,.03],[0,-.254,-.241,.163,.047],[k*.041,-.49,-.349,.109,.09],[k*.157,-.781,-.39,.002]],lod,true,true);
 }else{
  if(tank){
   for(const k of [-1,1])P(arm,grad(0x8a341c,0xcc7744),[[k*.035,-.11,.075,.039],[k*.028,-.166,.149,.102],[k*.029,-.213,.147,.093],[k*.026,-.283,.11,.041]],.771,11);
  }
  const c=tank?0x39315a:fox?0x402138:0x303157;
  F(hand,grad(ink,c),[[-.283,a*.814],[-.224,a*1.069],[-.096,a*1.264],[-.044,a*1.319],[.012,a*1.027]],12);
  for(const y of [-.261,-.064])B(hand,goldLeaf,0,y,0,a*(y<-.18?.954:1.291),a*(y<-.18?.939:1.314),tank?.025:.014,.009);
  for(let sign of [-1,1])L(hand,gold,.008,[[0,-.251,a],[sign*a*.62,-.166,a*1.02],[sign*a*.64,-.086,a*1.123],[0,-.015,a*1.222]]);
  G(hand,goldLeaf,0,-.117,a*1.221,.031,.072);
 }
 if(healer&&i||fox&&!i)openHand(r,i,hand);
 else{
  // A rounded cuff connects the rotating palm to the fixed arm bracer.
  const tone=healer?ivory:0x261122;
  F(hand,grad(tone,healer?ivory:0x4c3048),[[-.399,a*.38,a*.52],[-.349,a*.878,a*.866],[-.321,a*.92,a*.84],[-.291,a*.754,a*.77],[-.248,a*.827,a*.893]],14);
 }
 if(tank&&i){
  F(hand,finish(1,grad(ink,0x564371)),[[-.424,.144,.151],[-.385,.186,.166],[-.316,.177,.169],[-.249,.134,.139]],12);
  for(let d=-1;d<=1;d++){
   O(hand,goldLeaf,d*.104,-.434,.064,.052,.059,.081);
   G(hand,pale,d*.104,-.434,.123,.039,.037);
  }
  B(hand,goldLeaf,0,-.329,0,.183,.171,.021);
  bezel(hand,0,-.297,.166,.051,jade);
 }
 if(cat||fox&&i){
  const h=J(hand,0,-.362,.002);r.weapons[i]=h;sabre(h,k,fox);gripHand(r,i,h,lod);
 }
 if((tank||healer)&&!i){r.grip=J(hand,0,-.36,.018);if(tank){if(!r.D.look)shield(r.grip)}else{staff(r.grip);gripHand(r,i,r.grip,lod)}}
 const leg=J(waist,k*mid*.69,0,0),boot=J(leg,0,-thigh,0),foot=J(boot,0,-shin,0);
 r.legs.push(leg);r.boots.push(boot);r.feet.push(foot);
 const pant=healer?ivory:base,c=healer?0x046844:tank?0x35254c:cat?0x211c38:0x321d2d;
 // The thigh follows a fuller outer contour. Knee and calf overlap through the bend.
 F(leg,weave(pant,5),[[-thigh-w*.807,.017,.024],[-thigh-w*.431,w*.791,w*.841,.016],[-thigh,w*.999,w*1.044,.009],
  [-thigh*.851,w*1.02,w*1.18,.009],[-thigh*.798,w*1.152,w*1.223,.012],[-thigh*.766,w*1.071,w*1.166,.021],
  [-thigh*.61,w*1.247,w*1.39,.018,k*w*.073],[-thigh*.31,w*1.58,w*1.72,.015,k*w*.128],[-.049,w*1.619,w*1.637,-.017,0],
  [.021,w*1.455,w*1.47,-.025],[.085,w*.797,w*.914],[.108,.019]],18);
 F(boot,grad(c,pant),[[-shin-.038,w*.61,w*.74,.011],[-shin+.079,w*.638,w*.77],[-shin*.604,w*.84,w*.951,-.012],[-shin*.389,w*1.09,w*1.153,-.029],[-.095,w*.969,w*1.013,-.012],[0,w*.949,w],[.064,w*.613]],16);
 F(boot,grad(ink,c),[[-shin+.045,w*.651,w*.778],[-shin*.704,w*.811,w*.91,-.007],[-shin*.412,w*1.124,w*1.24,-.029],[-.102,w*1.084,w*1.163,-.017]],14);
 for(let dir of [-1,1]){
  const edge=[[dir*w*.917,-.021,w*.204],[dir*w*.928,-.098,w*.516],[dir*w*.536,-.181,w*.904],[0,-.233,w*.992]];
  P(boot,goldLeaf,edge.map((p,j)=>[...p,[.011,.023,.018,.005][j]]),.55);
 }
 P(boot,goldLeaf,[[0,-.079,w*1.06,w*.111],[0,-.175,w*1.092,w*.352],[0,-.243,w,w*.129],[0,-shin+.064,w*.764,.003]],.39);
 if(tank||cat){
  B(boot,goldLeaf,0,-.094,0,w*1.05,w*1.019,.024,.023);
  G(boot,gold,0,-.073,w*1.088,w*.711,w*.938);
  G(boot,bronze,0,-.073,w*1.389,w*.472,w*.624);
 }
 B(boot,goldLeaf,0,-shin+.057,0,w*.769,w*.842,.022);
 B(boot,bronze,0,-shin+.094,0,w*.72,w*.79,.008);
 const len=tank?.221:healer?.137:.187;
 // Separate tapered instep, toe box, heel and soles.
 F(foot,grad(ink,c),[[-.111,w*.693,len*.523,len*1.08],[-.098,w*.966,len*.661,len*.908],[-.077,w*1.093,len*.782,len*.67],[-.033,w*.864,len*.67,len*.333],[-.006,w*.772,len*.566,len*.241],[.031,w*.685,len*.46,len*.062],[.077,w*.613,len*.397]],16);
 F(foot,grad(ink,0x673528),[[-.115,w*.705,len*.587,len*1.018],[-.11,w*.931,len*.714,len*.892],[-.095,w*1.031,len*.756,len*.831],[-.081,w*1.092,len*.756,len*.793]],16);
 F(foot,ink,[[-.115,w*(tank?.741:.314),.032,-.029],[-.087,w*(tank?.787:.364),.036,-.024],[-.022,w*.736,.065,-.011],[.034,w*.684,.064,.007]],12);
 for(const dir of [-1,1])L(foot,gold,.009,[[dir*w*.713,.026,.004],[dir*w*.844,-.032,len*.42],[dir*w*1.044,-.074,len*.793],[0,-.083,len*1.484]]);
 if(tank||cat)for(let d=-1;d<=1;d++){
  O(foot,c,w*.667*d,-.062,len*1.04,w*.393,.05,.083);
  P(foot,goldLeaf,[[w*.667*d,-.055,len*1.16,.012],[w*.685*d,-.061,len*1.292,.024],[w*.644*d,-.072,len*1.474,.018],[w*.588*d,-.096,len*1.62,.001]],.59,8);
 }
 for(let d of [-1,1]){
  const path=[[d*w*.912,-.113,.016],[d*w*.917,-shin*.417,.017],[d*w*.628,-shin*.697,.025],[d*w*.49,-shin+.092,.045]];
  L(boot,bronze,.013,path,7);
  L(boot,goldLeaf,.007,path.map(([x,y,z])=>[x,y,z+.009]));
 }
 O(boot,grad(ink,c),0,-.018,w*.746,w*.81,w*.814,w*.406);
 G(boot,goldLeaf,0,-.014,w*1.173,w*.522,w*.75);
 G(boot,tank?jade:healer?0x199b66:cat?0x459def:scarlet,0,-.014,w*1.428,w*.284,w*.468);
}
function sash(r,k,lod){
 const {body:t,waist:b,D:{frame:id}}=r;
 const [chest,mid,high]=builds[id],fox=!id,tank=id===1,healer=id===2,cat=id===3;
 const fabric=silk[id],n=J(b,k*mid*.613,.083,-mid*.677);
 r.skirts.push(n);
 flex(r,n,'Hem',[[k*.08,-.198,-.09],[k*.149,-.402,-.188],[k*.22,-.62,-.272]],(x,y)=>-y*4.52-.24);
 if(tank){
  cloth(n,0x51396a,[[0,.003,0,.108],[k*.127,-.154,-.073,.205,.057,k*.519],[k*.285,-.294,-.142,.177,.045,k*.764],[k*.437,-.418,-.227,.001]],lod);
  cloth(n,0x342140,[[0,.021,-.021,.096],[k*.104,-.17,-.132,.19,.075,k*.46],[k*.122,-.416,-.174,.159],[k*.089,-.626,-.191,0]],lod);
 }else{
  const c=healer?0x029271:cat?0x3346c2:0xc30928;
  const length=healer?1.07:cat?.65:.796;
  cloth(n,c,[[0,.018,0,.072,.036],[k*.058,-.134*length,-.063,.127,.016,k*.244],[k*.208,-.468*length,-.167,.137,.022,k*.326,.026],
   [k*.262,-.647*length,-.261,.119,.039,k*.514],[k*.324,-.863*length,-.29,.069,.032,k*.524],[k*.441,-.994*length,-.323,.002,.001]],lod,true,true);
  cloth(n,healer?ivory:cat?0x241e5f:0x830723,[[0,.015,-.024,.052],[k*.038,-.159,-.116,.124,.021,k*.28],[k*.07,-length*.588,-.263,.132,.068,k*.36],[k*.132,-length*.788,-.34,.091],[k*.115,-length,-.393,.002]],lod,true,true);
  if(healer)cloth(n,0x116c5c,[[0,-.013,.105,.064],[k*.081,-.218,.066,.136,.088],[k*.135,-.591,.034,.141,.032,k*.47,.041],[k*.19,-.962,.094,.001]],lod);
 }
 if((fox||cat)&&!r.D.bird&&!r.D.dragon&&r.D.id!==22)scarf(r,k,lod,high);
}
function tails(r,lod){
 const {waist,D:{frame:id}}=r,tail=J(waist,0,.067,-.168);r.tails.push(tail);
 if(id===1){O(tail,0x753722,0,-.041,-.151,.081,.09,.069);return}
 if(id===2){O(tail,ivory,0,-.027,-.062,.116,.131,.089);return}
 if(id===3){
  // Keep the curl behind the right arm. Assign weights by the nearest
  // point along the centreline so vertices never wrap across the bend.
  const path=[[0,0,.069,.079],[.039,-.067,-.237,.069],[.23,-.111,-.491,.063],
   [.521,-.091,-.733,.068],[.79,.084,-.931,.077],[.847,.467,-1.03,.084],
   [.756,.831,-1.046,.089],[.441,1.017,-1.029,.094],[.159,.981,-1.011,.092],
   [.007,.809,-.941,.074],[-.012,.692,-.859,.038],[-.014,.667,-.826,.001]];
  const knots=path.slice(1,11).filter((_,i)=>i%2).map(p=>p.slice(0,3));
  flex(r,tail,'Curl',knots,(x,y,z)=>{
   let best=Infinity,arc=0;
   for(let i=0;i<path.length-1;i++){
    const [a,b,c]=path[i],[u,v,w]=path[i+1];
    const dx=u-a,dy=v-b,dz=w-c;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy+(z-c)*dz)/(dx*dx+dy*dy+dz*dz)));
    const d=(x-a-t*dx)**2+(y-b-t*dy)**2+(z-c-t*dz)**2;
    if(d<best){best=d;arc=(i+t)*.5}
   }
   return arc;
  });
  const sweep=Array.from({length:34},(_,i)=>sample(path,i/33));
  P(tail,finish(2,(u,v)=>blend(0x26193e,0xb6adc2,.531+.379*cos(u*PI*14+.288*sin(v*PI*2)))),sweep,.971,14);
  return;
 }
 // White fox brush with offset outer locks. Use the transported vertical axis
 // for the wave of vermilion fur, so the flame marking wraps around both sides.
 tail.scale.set(1,1,.954);
 flex(r,tail,'Brush',[[.013,-.047,-.306],[.047,-.051,-.622],[.033,.013,-.939],[0,-.061,-1.207],[0,-.184,-1.425]],
  (x,y,z)=>-z*3.47-.38);
 const path=[[0,.001,.02,.081],[.001,-.034,-.226,.112],[.046,-.057,-.439,.162],[.051,-.039,-.711,.243],[.033,.015,-.939,.272],[0,-.041,-1.185,.222],[-.021,-.131,-1.389,.127],[-.036,-.268,-1.491,.046],[-.047,-.432,-1.536,.001]];
 // The chevron is painted on the swept surface itself, never a floating decal.
 const shape=(u,v)=>{
  const [x,y,z,w]=sample(path,u);
  const a=v*PI*2,turn=.67*Math.max(0,(u-.57)/.43);
  const tuft=sin(14*a+u*5)*.064*pow(u,.48);
  return [x+sin(a)*w*(1+tuft),y+cos(a)*w*cos(turn)*(1.04+tuft),z-cos(a)*w*sin(turn)];
 };
 const color=(u,v)=>{
  const a=PI*2*v,y=cos(a),edge=.336+.198*(1-y)+.054*sin(a*5),tip=edge+.131+.06*cos(3*a);
  const pigment=y>-.22&&u>edge&&u<tip;
  return pigment?blend(0xbe0128,0xff5240,(u-edge)/.18):blend(0xdfb2c3,0xfffbf4,.76+.14*sin(14*a+u*5)+.063*y);
 };
 const rows=levelCount(lod,42),cols=levelCount(lod,44);
 patch(tail,finish(2,color),Array.from({length:rows+1},(_,i)=>Array.from({length:cols+1},(_,j)=>shape(i/rows,j/cols))),(...p)=>p);
 for(let i=0;i<15;i++){
  const a=i/15,offset=.13*sin(a*PI*8);
  const points=[.543,.673,.781,.854,.903].map((t,j)=>{
   const u=t+offset*.53;
   const [x,y,z]=shape(u,a),n=sin(a*PI*2),m=cos(a*PI*2),w=[-.1,-.068,-.011,.036,.089][j];
   return [x+w*n,y+w*m+.038*j,z-.032*j,[.048,.078,.073,.035,.002][j]];
  });
  P(tail,grad(0xe4c7cd,whiteFur),points,.785,9);
 }
}
const whiteFur=0xfff9f4;
// Wrap the hip by sampling a flared, twisted panel. Raised piping and the inset
// motif use the identical surface, including its folds. Local angle 0 faces +Z.
function tabard(parent,knots,tone,trim,lod,pattern){
 const cols=levelCount(lod,23),rows=levelCount(lod,24);
 const xyz=(u,v,h=0)=>{
  const [radius,d,y,a,spread,tip,dx,dz]=sample(knots,u);
  const t=a+spread*v,flute=(.009+.011*u)*sin(2.431*v*PI-.762*u)*sin(PI*v);
  return [dx+(radius+h+flute)*sin(t),y+tip*v*v,dz+(d+h+flute)*cos(t)];
 };
 const base=Array.from({length:rows+1},(_,i)=>Array.from({length:cols+1},(_,j)=>xyz(i/rows,j*2/cols-1)));
 patch(parent,finish(0,(u,v)=>{
  const x=v*2-1;
  return blend(blend(ink,tone,.7-.196*cos(x*PI*3.1-u)+.094*sin(u*PI)),trim,.029+.05*cos(7*x+11*u)**2);
 }),base,(...q)=>q);
 const border=(u,v)=>xyz(u,v,.003);
 for(const k of [-1,1]){
  const side=(w)=>Array.from({length:rows+1},(_,i)=>border(i/rows,k*w));
  L(parent,goldLeaf,.011,side(.99),6);
  if(lod>=1)L(parent,trim,.0035,side(.875),5);
 }
 const edge=t=>Array.from({length:cols+1},(_,i)=>border(t,i*2/cols-1));
 L(parent,goldLeaf,.013,edge(1));
 if(lod>=0)L(parent,trim,.0046,edge(.929),6);
 const petal=[[.854,0],[.677,.264],[.472,0],[.677,-.264],[.854,0]];
 const bolt=[[.894,-.233],[.666,.072],[.669,-.297],[.403,.33],[.616,-.003],[.608,.332],[.894,-.233]];
 const crest=[[.805,0],[.599,.426],[.588,.299],[.448,.263],[.535,.578],[.688,.44],[.805,0],[.604,-.431],[.588,-.299],[.448,-.263],[.535,-.578],[.688,-.44],[.805,0]];
 const glyph=pattern==='bolt'?bolt:pattern==='leaf'?petal:crest;
 const line=pts=>pts.slice(1).flatMap(([u,v],i)=>Array.from({length:6},(_,j)=>{
  const [p,q]=pts[i];return xyz(p+(u-p)*j/5,q+(v-q)*j/5,.008);
 }));
 L(parent,trim,.007,line(glyph),5);
 if(pattern==='leaf'){
  for(const k of [-1,1])L(parent,trim,.006,line([[.796,0],[.637,.462*k],[.494,.614*k],[.658,.611*k],[.796,0]]),5);
 }
}
function costumePanels(r,lod){
 const {waist,D:{frame:id}}=r;
 const fox=id===0,tank=id===1,bloom=id===2,cat=id===3;
 const dark=[0x900d25,0x201c38,0x086647,0x182475][id],bright=[0xf71021,0x403665,0x0fb884,0x234ccf][id];
 const trim=[0xffbf57,0xffcb65,0xffebad,0x65ebff][id];
 for(const k of [-1,1]){
  const node=J(waist);
  const len=fox?.354:tank?.387:bloom?.927:.298;
  const radius=tank?.36:.184;
  const back=fox?-.363:tank?-.206:bloom?-.094:-.297;
  const sweep=fox?.302:tank?.148:bloom?.159:.244;
  flex(r,node,'Panel',[[0,-.213*len,back*.23],[k*.127,-.48*len,back*.58],[k*.198,-.769*len,back*.77]],(x,y)=>-y*3.25/len);
  tabard(node,[
   [radius,radius*.928,.071,k*1.63,k*.804,0,0,0],
   [radius*1.114,radius*.962,-.054,k*1.663,k*.898,.019,k*.046,.009],
   [radius*1.128,radius*1.102,-len*.43,k*1.762,k*.961,.048,k*sweep*.59,back*.411],
   [radius*.951,radius*1.132,-len*.731,k*1.989,k*.911,.061,k*sweep*.898,back*.693],
   [radius*.926,radius*1.19,-len,k*2.045,k*.749,.126,k*sweep,back]
  ],dark,trim,lod,cat?'bolt':bloom?'leaf':'crest');
  if(bloom){
   // White silk underdress with oriental green overpanels.
   tabard(node,[[.171,.166,.071,k*.929,k*.621,0,0,0],[.217,.228,-.17,k*.878,k*.689,.049,0,.03],
    [.293,.294,-.366,k*.804,k*.593,.088,.035*k,.037],[.317,.341,-.598,k*.868,k*.497,.127,.066*k,.026],
    [.348,.295,-.847,k*.978,k*.291,.182,.087*k,.048]],bright,trim,lod,'leaf');
  }
  if(tank||cat||fox){
   const leg=r.legs[k<0?0:1];
   const w=tank?.251:fox?.144:.166;
   const side=k*(tank?.773:fox?1.347:1.074);
   tabard(leg,[[w*.944,w*.834,.016,side,k*.533,0,0,0],[w*1.11,w*1.174,-.11,side,k*.74,.017,.024*k,.014],
    [w*1.093,w*1.13,-.249,side,k*.774,.069,.036*k,.013],[w*.981,w*1.087,tank?-.416:-.363,side,k*.694,.107,k*.041,0]],
    bright,trim,lod,cat?'bolt':'crest');
  }
 }
 if(tank){
  tabard(waist,[[.293,.317,.057,0,.602,0,0,0],[.346,.318,-.077,0,.693,.018,0,.012],[.326,.353,-.208,0,.622,.079,0,.065],
   [.312,.382,-.369,0,.479,.106,0,.082]],0x26234b,0xffda73,lod,'crest');
 }
}
export function dressLeads(r,lod){
 const {waist,body:t,head,D:{frame:id}}=r;
 const [chest,mid,high,size]=builds[id];
 const fox=!id,tank=id===1,healer=id===2,cat=id===3;
 r.feet=[];r.weapons=[];r.palms=[];r.mantle=[];
 head.position.set(0,high+.619*size+(tank?.01:.012),fox?.046:.027);
 head.scale.set(size,size*(fox?.929:1),size);
 r.restHead=head.position.clone();
 portraitSculpt(r,lod);
 F(t,grad(ink,tank?0x39314c:ivory),[[-.085,mid*.741,mid*.69],[.008,mid*1.26,mid*1.039],[.137,mid,mid*.942],[high*.46,mid*1.083,mid*.91],[high*.617,chest*.723,chest*.60],
  [high*.781,chest*.967,chest*.749,.025],[high*.912,chest*1.026,chest*.718,.01],[high,chest*.987,chest*.605],[high+.051,chest*.68,chest*.52],[high+.123,chest*.335,chest*.353],[high+.191,.078,.073]],18);
 F(waist,weave(leather[id]),[[-.169,.048,.067],[-.109,mid*1.418,mid*1.24],[.021,mid*1.521,mid*1.216],[.132,mid*.901,mid*.883]],16);
 for(let i=0;i<2;i++){
  const k=i?1:-1;limb(r,i,lod);sash(r,k,lod);
  if(!tank){
   const seam=[[k*.091,high+.046,.086],[k*.151,high-.034,chest*.62],[k*.106,high*.764,chest*.784],[-k*.004,high*.582,chest*.68],[-k*mid*.914,.208,mid*.575]];
   P(t,healer?0x0d8756:fox?0x43172b:0x2d233a,seam.map((q,j)=>[...q,[.027,.058,.053,.041,.013][j]]),.49);
   L(t,goldLeaf,.012,seam.map(([x,y,z])=>[x+k*.017,y,z+.016]));
   const back=[[k*.181,high,-.083],[k*.127,high*.788,-.114],[k*.045,high*.564,-.128],[k*.096,.188,-.084]];
   L(t,healer?0x055c44:leather[id],.031,back);
   L(t,gold,.009,back.map(([x,y,z])=>[x,y,z-.03]));
  }
 }
 if(tank){
  // A layered fur mantle over the top of the breastplate.
  for(let j=0;j<22;j++){
   const angle=j*PI/11,x=sin(angle),z=cos(angle);
   const length=.069+.036*sin(j*4.57);
   P(t,finish(2,grad(0x7d3b20,0xffd69a)),[[.129*x,.791,.137*z,.051],[.213*x,.829,.214*z,.093],
    [.284*x,.811,.269*z,.092],[.366*x,.781-length*.36,.326*z,.057],[.427*x,.71-length,.367*z,.001]],.791,9);
  }
  for(const k of [-1,1]){
   const j=J(t,0,.461,k*.254);if(k<0)j.rotation.y=PI;
   F(j,finish(1,grad(0x261736,0x4c446a)),[[-.191,.063,.101],[-.092,.284,.121],[.037,.395,.13],[.141,.387,.115],[.233,.302,.073],[.288,.237,.061]],12);
   for(const s of [-1,1]){
    L(j,goldLeaf,.027,[[0,-.182,.096],[s*.188,-.13,.116],[s*.321,-.074,.095],[s*.389,.064,.043],[s*.291,.237,.051]]);
    L(j,pale,.013,[[0,-.137,.134],[s*.198,-.088,.142],[s*.294,-.04,.115],[s*.347,.066,.08]]);
    L(j,gold,.022,[[s*.357,.147,.054],[s*.215,.235,.081],[0,.261,.074]]);
   }
   paw(j,0,.016,.149,1.159,1);
   if(lod>=0)for(const d of [-1,1]){
    const scroll=Array.from({length:24},(_,i)=>{
     const u=i/23,angle=-1.333+u*6.57,r=.079*(1-.833*u);
     return [d*(.228+r*cos(angle)),.034+r*sin(angle),.121-r*.244*cos(angle)];
    });
    L(j,goldLeaf,.0068,scroll,5);
    for(let i=0;i<5;i++)O(j,pale,d*(.148+i*.042),-.064+i*.016,.131-.003*i,.009,.009,.007,0,7,5);
   }
   for(let q=0;q<3;q++)O(t,0x241931,k*.097,.177+q*.087,.222,.098,.064,.063,-k*.21);
  }
 }else{
  const c=healer?0x127050:leather[id];
  F(t,weave(c),[[.027,mid*1.372,mid*1.243],[.113,mid*1.155,mid*1.056],[.194,mid*1.124,mid*1.073],[.266,mid*1.182,mid*1.09],[.325,mid*1.229,mid*1.169]],16);
  B(t,gold,0,.279,0,mid*1.204,mid*1.098,.013,.043);
  for(let d of [-1,1])L(t,goldLeaf,.008,[[d*mid,.093,.069],[d*.081,.184,mid],[0,.303,mid*1.159]]);
 }
 if(healer){
  F(waist,weave(ivory,9),[[-.856,.289,.227,.006,0,.101],[-.749,.309,.251,.023,0,.114],[-.591,.301,.256,.023,0,.107],[-.345,.242,.224,.029],[-.104,.198,.181],[.027,.127,.129]],20);
  cloth(waist,0xffe6b5,[[0,.032,.141,.063],[0,-.258,.252,.108],[0,-.529,.314,.112],[0,-.738,.299,.095],[0,-.929,.264,.001]],lod,true,true);
  for(const k of [-1,1]){
   const j=J(t,k*.069,.391,.086);j.rotation.y=k*.32;
   F(j,grad(0x015941,0x039879),[[-.116,.024,.021],[-.068,.081,.049],[.01,.108,.073],[.091,.081,.044],[.137,.041,.018]],14);
   L(j,gold,.012,[[-k*.079,-.051,.042],[0,.015,.072],[k*.067,.085,.044],[k*.097,.14,.012]]);
   L(t,gold,.009,[[k*.092,.641,.03],[k*.085,.502,.123],[0,.408,.172]]);
  }
  F(t,finish(0,grad(0x173e34,0x17a57d)),[[.392,.137,.125,.049],[.471,.164,.112,.057],[.529,.176,.129,.033],[.591,.164,.118,.023],[.643,.119,.099,.009],[.696,.094,.097,.007]],20);
  for(const k of [-1,1]){
   const edge=[[k*.104,.682,.065],[k*.12,.582,.119],[k*.091,.501,.157],[k*.047,.431,.172],[0,.38,.177]];
   P(t,grad(0x059367,0x1ac89f),edge.map((p,i)=>[...p,[.013,.044,.036,.026,.008][i]]),.55);
   L(t,goldLeaf,.011,edge.map(([x,y,z])=>[x,y,z+.026]));
   L(t,pale,.005,edge.map(([x,y,z])=>[x*.712,y,z+.028]));
  }
  B(t,gold,.001,high+.108,.01,.105,.099,.014);
  for(const k of [-1,1]){
   for(let q=0;q<7;q++){
    const u=q/6;
    O(t,0xffedc4,k*(.074-.033*u),.644-.105*u,.114+.074*u,.011,.011,.012,0,8,6);
   }
   for(let i=0;i<3;i++){
    const a=PI*(i/6+.04),x=k*sin(a),y=cos(a);
    P(t,grad(0xf6a947,0xffeba9),[[0,.546,.183,.002],[x*.051,.546+y*.051,.183,.016],
     [x*.069,.546+y*.07,.178,.004]],.389,6);
   }
  }
  bezel(t,0,.546,.196,.044,0x0bcbb4);
  bezel(t,0,.371,.169,.049,0x0ac593);
 }
 if(fox||cat){
  // Short, gathered folds close around the neck. Two long tails move separately.
  for(let j=0;j<3;j++){
   const y=high+.022+j*.051;
   F(t,finish(0,satin(fox?0x830419:0x191245,fox?0xf61a32:0x4d61ed)),[[y-.092,.148,.152],[y-.066,.213,.178,.028,0,-.072],
    [y-.041,.239,.193,.018,0,-.048],[y,.222,.173,.005,0,-.031],[y+.033,.194,.168,0,0,-.014],[y+.053,.107,.116]],22);
  }
  // The trim follows the draped front of the collar. Two cords meet
  // inside the metal clasp, so they remain attached when the torso turns.
  for(const k of [-1,1]){
   const trim=[[0,high-.056,.226],[k*.051,high-.043,.224],[k*.119,high-.024,.203],
    [k*.197,high+.009,.148],[k*.223,high+.041,.055],[k*.198,high+.051,-.079]];
   L(t,goldLeaf,.006,trim,6);
   L(t,fox?0xff6461:0x75baff,.003,trim.map(([x,y,z])=>[x,y+.014,z]),5);
   if(lod>=0)for(let i=0;i<5;i++){
    const u=i*.194+.14;
    const at=v=>[k*.219*sin(v),high-.053+.062*v,.228-.126*(1-cos(v))];
    const [x,y,z]=at(u);
    L(t,fox?0xffbf55:0xd9e8ff,.0029,[[x-.009*k,y+.028,z-.004],[x,y+.034,z-.003],[x+.009*k,y+.026,z-.01]],5);
   }
  }
  bezel(t,-.123,high-.021,.216,.062,fox?0xb51226:0x2045a8);
  if(fox)paw(t,-.123,high-.026,.258,.201,1);
  else P(t,pale,[[-.114,high+.004,.261,.002],[-.133,high-.013,.263,.009],[-.117,high-.021,.263,.007],[-.138,high-.043,.263,.001]],.48,6);
 }
 const w=mid*1.437;
 for(let q=0;q<2;q++)braid(waist,w,mid*1.229,.063+q*.052,tank?.041:.026,tank?0x155f39:fox?0x97132b:healer?0x13694e:0x612718,11,.019);
 braid(waist,w+.024,mid*1.354,.092,.012,gold,15);
 for(let k of [-1,1]){
  bezel(waist,0,.087,k*(mid*1.337+.021),tank?.109:.071,tank?gold:jade,k);
  if((fox||cat)&&k<0)continue;
  const pendant=J(waist,fox?-.155:cat?.109:.011,.077,k*(mid*1.358+.036));r.ties.push(pendant);
  L(pendant,gold,.012,[[0,0,0],[.047,-.093,k*.041],[.043,-.139,k*.077]]);
  O(pendant,fox||healer?jade:gold,.041,-.124,k*.078,.045);
  B(pendant,gold,.043,-.194,k*.079,.044,.039,.013);
  for(let n=-2;n<=2;n++)P(pendant,grad(tank?bronze:0x7d0d2f,tank?pale:scarlet),[[.041,-.169,k*.078,.014],[.04+n*.021,-.307,k*.086,.02],[.036+n*.024,-.359+.019*cos(n*4),k*.092,.009]],.84,6);
 }
 costumePanels(r,lod);
 if(!r.D.look)tails(r,lod);
 // The spine skin transitions from the fixed belt to the upper chest.
 flex(r,t,'Spine',[[0,0,0]],(x,y)=>{
  const a=Math.max(0,Math.min(1,(high*.61-y)/(high*.58)));
  return a*a*(3-2*a);
 });
 r.lumbar=r.flex.at(-1).nodes[1];
}

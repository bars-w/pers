// Vertex-painted costume and fur pieces for the four arena leads.
// All knots, plumes, panels and metal fittings are actual rig-local surfaces.
import {joint as J, form as F, plume as P, oval as O, gem as G, thread as L, band as B, patch, mix} from './sculpt.mjs';

const gold=0xffb636,bright=0xffea87,dark=0x221836,cream=0xfff3d9,scarlet=0xe52237;
const lerp=(a,b,t)=>mix(a,b,Math.min(1,Math.max(0,t)));
const gradient=(base,tip)=>u=>lerp(base,tip,u);
const metal=(u,v)=>lerp(0xa34b16,0xffdb64,.22+.38*u+.45*Math.abs(Math.cos(v*10)));
const silk=(base,n=6)=>(u,v)=>lerp(lerp(base,0x270f38,.62*(1-u)),base,.52+.48*Math.cos(v*n*Math.PI*2));
function paw(parent,x,y,z,s,c){
 O(parent,c,x,y,z,.082*s,.062*s,.022*s);
 for(let i=0;i<4;i++)O(parent,c,x+(i-1.5)*.064*s,y+(.124-.027*Math.abs(i-1.5))*s,z,.026*s,.04*s,.018*s,(1.5-i)*.32,8,6);
}
export function crown(r){
 const {head:h,D:{f,id,a,cheek}}=r;
 const fox=id===0,bear=id===1,bunny=id===2,cat=id===3;
 // Hair grows from temples to nape, in an asymmetric sweep instead of a round cap.
 // The nape overlaps the crown to hide the seam beneath the ear bands.
 const deep=lerp(f,0x331638,.42);
 for(let layer=0;layer<3;layer++){
  for(let i=-3;i<=3;i++){
   const k=i/3,t=layer/2,bias=.058*Math.sin(3.43*i+layer);
   const hair=lerp(f,deep,.15+.4*t+.21*Math.abs(k));
   const fall=(bear?.34:.401)-.226*t;
   const side=k*(.48+.071*t);
   const end=fall-.309-.037*Math.abs(i)+bias-.067*t;
   const z=-.541+.221*k*k-.042*(1-t);
   P(h,gradient(hair,lerp(f,cream,bear?.024:.146)),[
    [k*.143,fall-.027,-.058,.061],[k*.284,fall+.031,-.216,.153],
    [k*.382,fall-.042,z+.069,.139],
    [side+.035,fall-.187,z,.103],[side+.076,end+.07,z+.008,.058],
    [side+.122,end,z+.062,.001]],.86,10);
  }
 }
 for(const k of [-1,1]){
  const ear=r.ears[k>0?1:0];
  if(fox||cat){
   ear.scale.y*=fox?1.13:1.04;
   for(let j=0;j<4;j++){
    const x=(j-1.5)*.065;
    P(ear,gradient(0xe4c6cf,0xfffcf1),[[x,.019,.106,.033],[x*.86,.096,.134,.051],[x*.89,.158,.136,.04],[x*1.17,.218+.097*Math.sin(j+1),.101,.001]],.69);
   }
   P(ear,gradient(f,fox?0xbb1537:dark),[[k*.114,.067,-.076,.046],[k*.095,.236,-.072,.061],[k*.05,.418,-.037,.044],[0,.573,0,.001]],.71);
  }
  if(!bunny){
   for(let i=0;i<4;i++){
    let y=.122-i*.122;
    P(h,gradient(lerp(f,0x3e2142,.17),i===3?cheek:f),[
     [k*.282,y+.047,.028,.092],[k*.416,y,-.066,.148],[k*.5,y-.018,-.203,.107],
     [k*.611,y+.045-i*.044,-.322,.043],[k*.674,y+.148-i*.079,-.4,.001]],.84);
   }
  }
  if(fox){
   const red=0xcc1632;
   P(h,red,[[k*.065,-.015,.468,0],[k*.17,.049,.454,.022],[k*.292,.093,.407,.031],[k*.392,.15,.323,.016],[k*.468,.245,.178,0]],.52);
   P(h,red,[[k*.159,-.146,.422,.003],[k*.325,-.122,.371,.024],[k*.419,-.056,.314,.016],[k*.497,.002,.212,0]],.55);
   P(h,red,[[k*.093,.231,.401,.003],[k*.156,.311,.342,.035],[k*.185,.408,.242,.029],[k*.247,.441,.125,.001]],.51);
  }
  if(bear){
   // A heavy brow, warm muzzle and a small notch in each ear.
   P(h,gradient(0x612a20,f),[[k*.049,.055,.447,.034],[k*.178,.109,.415,.066],[k*.291,.115,.363,.069],[k*.433,.187,.241,.001]],.84);
   G(ear,gold,k*.183,.028,.103,.041);
  }
 }
 if(fox){
  for(const k of [-1,1]){
   P(h,gradient(0xaeb1cf,f),[[k*.05,.357,-.064,.022],[k*.044,.48,.088,.079],[k*.071,.45,.207,.087],[k*.144,.391,.288,.025],[k*.177,.375,.29,0]],.7);
  }
  const knot=J(h,-.468,.25,.112);
  O(knot,scarlet,0,0,0,.071,.061,.061);
  const bell=J(knot,-.052,-.099,.04);r.ties.push(bell);
  O(bell,metal,0,0,0,.097,.097,.097);
  B(bell,bright,0,-.021,0,.096,.096,.009);
  O(bell,dark,0,-.053,.081,.013);
  L(bell,dark,.006,[[0,-.053,.081],[0,-.098,.041]]);
  for(let n=-1;n<=1;n++)P(bell,gradient(0xbd1023,0xfc4321),[[n*.021,-.088,0,.017],[n*.029,-.19,.018,.023],[n*.043,-.313,.032,.029],[n*.046,-.37,.047,.006]],.7);
  B(bell,gold,0,-.151,0,.048,.033,.014);
 }
 if(cat){
  for(let i=0;i<3;i++){
   let x=(i-1)*.142;
   P(h,gradient(0x756797,0x241d42),[[x,.354,-.151,.06],[x+.062,.434,-.213,.093],[x+.115,.505,-.374,.064],[x+.208,.523,-.634,.001]],.84);
  }
 }
}
function bladeDetail(h,fire,k){
 const steel=fire?0xffb529:0x84eaff;
 for(let i=0;i<4;i++)B(h,i%2?gold:0xbd4154,0,-.1+i*.047,0,.033,.033,.008);
 for(let side of [-1,1]){
  P(h,gold,[[0,.087,0,.032],[side*.091,.123,0,.047],[side*.143,.18,0,.018],[side*.164,.222,0,.001]],.71);
  const s=fire?1:.72;
  P(h,gradient(steel,0xffffff),[[0,.143,.029*side,.011],[0,.237,.036*side,.026],[k*.041,.69*s,.025*side,.016],[k*.145,.979*s,0,0]],.48);
 }
 if(fire)for(let i=0;i<3;i++){
  const t=.195+i*.156;
  P(h,gradient(0xff3d07,0xffe34e),[[.004,t,-.008,.034],[-.064,t+.091,-.016,.052],[-.105,t+.19,-.026,.03],[-.087,t+.279,-.03,.001]],.38);
 }
}
export function dress(r,build){
 const {body:t,head:h,waist,arms,hands,legs,boots,feet,D:{id,a,f}}=r;
 const [chest,mid,high,size,thigh,shin,w]=build;
 const fox=id===0,tank=id===1,healer=id===2,cat=id===3;
 const darkCloth=tank?0x29284b:fox?0x401c39:cat?0x192258:0x155455;
 const lining=lerp(a,0x240e29,.49);
 crown(r);
 for(const k of [-1,1]){
  const i=k>0?1:0,arm=arms[i],hand=hands[i],leg=legs[i],boot=boots[i],foot=feet[i];
  if(r.weapons[i])bladeDetail(r.weapons[i],fox,k);
  // Raked brass vambraces, jointed knuckles and paw tips.
  F(hand,silk(tank?0x433867:darkCloth),[[-.267,w*.91,w*.94],[-.192,w*1.04,w*1.12],[-.065,w*1.28,w*1.27],[-.038,w*1.183,w*1.15]],12);
  for(let j=0;j<3;j++){
   const y=-.114-j*.051;
   B(hand,metal,0,y,0,w*(1.17-.09*j),w*(1.22-.08*j),.009,k*.017);
  }
  G(hand,bright,0,-.14,w*1.165,.04,.08);
  const open=healer&&k===1||fox&&k===-1;
  for(let j=0;j<4;j++){
   let x=(j-1.5)*w*.387,z=w*(1-.094*(j-1.5)**2);
   P(hand,gradient(f,lerp(f,0x8c4766,.19)),[[x,-.32,z*.55,w*.21],[x,-.352,z*.87,w*.256],
    [x*1.02,-.39,z*.9,w*.213],[x*(open?1.4:1),open?-.471:-.417,z*(open?1.16:.51),w*.156],[x*(open?1.56:1),open?-.487:-.426,z*(open?1.21:.4),.003]],1,7);
   if(tank||cat)P(hand,cream,[[x,-.382,z,.023],[x,-.414,z,.021],[x,-.455,z*.86,0]],.77,6);
  }
  if(tank){
   for(let j=0;j<2;j++){
    const y=.016-j*.109;
    F(arm,gradient(0x191733,0x645797),[[y-.117,.292,.295,0,.043*k],[y-.081,.296,.302,0,.04*k],[y+.033,.257,.27,0,.03*k],[y+.121,.16,.18]],10);
    B(arm,gold,k*.045,y-.105,0,.296,.292,.024);
    B(arm,bright,k*.038,y-.072,0,.294,.297,.008);
   }
   paw(arm,k*.042,.018,.287,.74,gold);
  }else if(!healer){
   F(arm,silk(darkCloth),[[-.198,w*1.09,w*1.12],[-.149,w*1.34,w*1.33],[-.061,w*1.39,w*1.44],[.055,w*1.18,w*1.22],[.096,w*.31,w*.31]],12);
   B(arm,metal,0,-.15,0,w*1.348,w*1.334,.012);
   P(arm,gradient(a,lining),[[0,.055,w*.7,.054],[k*.051,-.039,w*1.18,.048],[k*.092,-.143,w*.94,.002]],.4);
  }
  // Silk trousers with tucked folds, graduated greaves, sabatons.
  F(leg,silk(healer?cream:tank?0x48355c:fox?0x42283f:0x31304c,8),[
   [-thigh+.032,w*.98,w*.998],[-thigh+.091,w*1.245,w*1.286,.015],[-thigh+.107,w*1.158,w*1.147],
   [-thigh+.146,w*1.36,w*1.4,.02],[-.196,w*1.51,w*1.53,.014],[-.075,w*1.558,w*1.56],[.029,w*1.37,w*1.364]],14);
  B(leg,lining,0,-thigh+.051,0,w*1.07,w*1.05,.021);
  F(boot,gradient(0x201534,darkCloth),[[-shin-.012,w*.76,w*.91],[-shin+.115,w*1.02,w*1.13],[-.163,w*1.28,w*1.33],[-.107,w*1.27,w*1.23],[-.061,w*.97,w*1.05]],14);
  for(let sign of [-1,1]){
   P(boot,metal,[[0,-.076,w*1.151,.021],[sign*w*.69,-.137,w*1.12,.017],[sign*w*.804,-.201,w*.98,.014],[0,-shin+.031,w,.006]],.75);
   L(foot,gold,.013,[[sign*w,-.069,-.064],[sign*w*1.16,-.056,.039],[sign*w*.85,-.051,.174],[0,-.016,.207]]);
  }
  G(boot,bright,0,-.092,w*1.291,.042,.087);
  B(boot,metal,0,-shin+.072,0,w*1.068,w*1.11,.02,.023);
  F(foot,silk(darkCloth),[[-.086,w*1.244,.166,.077],[-.056,w*1.176,.181,.076],[-.003,w*1.074,.146,.043],[.056,w*.89,.085]],12);
  // Draped split overcoat. Mirrored panels put the embroidery on the exterior.
  const skirt=r.skirts[i];
  const width=tank?.244:.159, s=healer?1.29:tank?.62:1;
  const panel=[[.012,0,.082],[.092,-.117,.076],[.185,-.321,-.057],[.289,-.493,-.156],[.444,-.612,-.263]];
  const silkStrip=(offset,depth)=>panel.map(([x,y,z],j)=>{
   const taper=[.58,1,1,.67,.015][j];
   return [k*(x+taper*width*offset),y*s+offset*.027,z+depth-.065*offset*offset];
  });
  const rows=[];
  for(let j=0;j<5;j++)rows.push(Array.from({length:11},(_,n)=>silkStrip(k*(n/5-1),.009*Math.sin(n))[j]));
  patch(skirt,(u,v)=>lerp(lining,healer?0x00c799:fox?0xf22432:a,.28+.59*Math.sin(v*10+u*2)**2),rows,(...p)=>p);
  for(let off of [-.93,.74,.92])L(skirt,gold,off===.92?.012:.006,silkStrip(off,.012));
  // Gold cord loops over the sash, with a layered bow on the back.
  L(t,metal,.014,[[k*mid,.102,.018],[k*mid*.92,.012,mid*.79],[k*mid*.4,-.01,mid+.045],[0,.037,mid+.064]]);
  P(t,lining,[[0,.083,-mid,.041],[k*mid*.7,.131,-mid-.04,.085],[k*mid*1.32,.11,-mid,.084],[k*mid*1.55,.059,-mid,.025]],.58);
  if(healer){
   const vine=[[k*.19,.052,-.08],[k*.21,-.135,-.148],[k*.326,-.403,-.219],[k*.385,-.631,-.286]];
   L(skirt,gold,.013,vine);
   for(let j=1;j<=2;j++){
    const [x,y,z]=vine[j];
    P(skirt,0x8fe17a,[[x,y,z,0],[x-.048*k,y-.03,z-.004,.038],[x-.083*k,y-.079,z-.014,0]],.5);
   }
  }
  if(fox||cat){
   const color=fox?0xffba39:0xffe26e;
   const border=[[.012,.05,-.069],[.106,-.128,-.11],[.211,-.33,-.174],[.329,-.499,-.244],[.443,-.61,-.273]].map(([x,y,z])=>[x*k,y,z]);
   L(skirt,color,.011,border);
   for(let j of [1,2]){const [x,y,z]=border[j];G(skirt,color,x,y,z-.007,.061,.092)}
  }
  if(tank){
   const pauldron=J(t,k*.19,.483,.238);
   pauldron.rotation.y=k*.29;
   F(pauldron,gradient(0x261835,0x514575),[[-.151,.103,.058],[-.115,.17,.1],[-.056,.222,.134],[.093,.204,.132],[.16,.145,.081],[.184,.062,.032]],10);
   P(pauldron,gold,[[-k*.178,-.02,.105,.022],[0,-.102,.122,.025],[k*.159,-.071,.102,.017],[k*.207,.063,.071,.003]],.53);
   for(let j=0;j<2;j++)B(t,gold,0,.169+j*.089,0,.302+j*.037,.246+j*.04,.013,.028);
  }else{
   const lapel=[[k*.174,high+.043,.095,.075],[k*.174,high-.09,chest*.622,.077],[k*.073,high*.589,chest*.725,.063],[-k*.116,.113,mid*.858,.06]];
   P(t,healer?cream:k>0?darkCloth:a,lapel,.4);
   L(t,bright,.012,lapel.map(([x,y,z])=>[x-.021,y,z+.03]));
  }
 }
 // The scarf collar is made of overlapping, offset folds.
 if(fox||cat){
  for(let j=0;j<3;j++){
   const y=high+.022+j*.047;
   F(t,gradient(lerp(a,0x340a37,.46),lerp(a,0xffded8,.1)),[[y-.116,.192,.17,.029],
    [y-.044,.282,.229,.025,.02*j,-.046],[y+.006,.301,.214,.007,.008,-.029],[y+.044,.249,.191,.005],[y+.051,.149,.143]],16);
  }
  O(t,gold,-.111,high-.016,.226,.069,.069,.024);
  paw(t,-.111,high-.031,.253,.367,0x8f2d13);
 }
 O(t,gold,0,.069,mid+.059,.101,.092,.032);
 O(t,lining,0,.069,mid+.081,.071,.068,.025);
 G(t,healer?0x67ffb5:0x38e8ce,0,.069,mid+.116,.041,.059);
 if(tank){
  // Shield-bearer's back plate and heraldry face the home camera.
  F(t,gradient(0x171831,0x464471),[[.229,.115,.041,-.23],[.344,.289,.067,-.23],[.594,.362,.089,-.23],[.699,.297,.069,-.23]],12);
  for(const k of [-1,1]){
   L(t,metal,.024,[[k*.34,.696,-.228],[k*.295,.445,-.287],[k*.224,.32,-.282],[0,.205,-.266]]);
   G(t,gold,k*.227,.549,-.306,.037);
  }
  paw(t,0,.432,-.324,1.32,gold);
  for(let j=0;j<3;j++)B(t,0x138463,0,.034+j*.04,0,.293,.277,.025,j*.019);
  O(t,gold,0,.502,.396,.096,.136,.041);
  G(t,0x94222c,0,.503,.447,.072,.097);
 }
 if(fox){
  for(const side of [-1,1])L(t,gold,.012,[[side*.181,.079,-.037],[side*.115,.318,-.117],[side*.221,.573,-.087]]);
  const pendant=J(t,.141,.064,.125);r.ties.push(pendant);
  L(pendant,gold,.013,[[0,0,0],[.056,-.087,.053],[.073,-.147,.071]]);
  O(pendant,0x3cdfac,.073,-.161,.076,.064,.075,.028);
  O(pendant,0xd4fff5,.048,-.139,.102,.016);
  for(let k=-1;k<=1;k++)P(pendant,scarlet,[[.073,-.21,.084,.013],[.09+.023*k,-.324,.11,.022],[.12+.034*k,-.447,.066,.005]],.61);
 }
}

// Cranial proportions and the secondary forms that wrap the skull.
// Measurements are in head space. Left and right have independent lids.
import {joint as J,form as F,oval as O,plume as P,thread as L,gem as G,band as B,patch,mix} from './sculpt.mjs';
import {finish} from './brocade.mjs';
const ink=0x1b1128,ivory=0xffedd5,white=0xfffaff,gold=0xf5ab39,pale=0xffdc76;
const {sin,cos,PI,abs}=Math,tau=2*PI;
const cl=x=>Math.max(0,Math.min(1,x)),grad=(a,b)=>t=>mix(a,b,t);
const fur=(a,b)=>finish(2,grad(a,b)),metal=(a,b)=>finish(1,grad(a,b));
export const faces={
 4:{w:.186,h:.069,y:.022,tilt:.375,brow:0x493153,thick:.024,pupil:.415},
 5:{w:.147,h:.078,y:.024,tilt:.253,brow:0x63302a,snout:.748,width:.167,nose:.069,noseTint:0x2d1f25},
 6:{w:.168,h:.073,y:.006,tilt:.344,brow:0x181b3f,snout:.815,width:.209,nose:.095,chin:0xe6e5f7},
 7:{w:.147,h:.074,y:.04,tilt:.163,brow:0x114148,thick:.046,snout:.727,width:.385,base:-.195,nose:.003,chin:0xf7e5b3},
 14:{w:.185,h:.069,y:.055,tilt:.395,brow:0x5b1226,thick:.033,snout:.879,width:.264,base:-.264,nose:.005,chin:0xffe6bf,pupil:.226},
 17:{w:.166,h:.119,y:.006,tilt:.219,arc:.569,brow:0x473258,noseTint:ink,pupil:.544},
 20:{w:.163,h:.074,y:.031,tilt:.29,brow:0x69300e,snout:.708,width:.257,nose:.099,pupil:.43,chin:0xfff2d5},
 22:{w:.154,h:.103,tilt:.226,brow:0x321f33,snout:.566,width:.173,nose:.012,noseTint:0x9b5430},
 28:{w:.16,h:.072,y:.019,tilt:.278,brow:0x593733,thick:.023,pupil:.309},
 33:{w:.183,h:.062,y:.021,tilt:.389,brow:0x141128,thick:.016,pupil:.266},
 36:{w:.136,h:.091,y:.057,tilt:.101,brow:0x434a8d,thick:.017,snout:.625,width:.267,nose:.088,chin:0xf6f7ff,pupil:.58},
 40:{w:.18,h:.086,tilt:.358,arc:.69,brow:0x552d72,snout:.557,width:.118,nose:.036,noseTint:0x422156},
 45:{w:.159,h:.072,y:.033,tilt:.356,brow:ink,thick:.03,snout:.68,width:.256,nose:.09,chin:ivory,pupil:.399},
 51:{w:.176,h:.116,y:.029,tilt:.183,arc:.608,brow:0x3866b0,snout:.534,width:.192,nose:.005,noseTint:0x4695c5,chin:0xd9fcff},
 54:{w:.176,h:.064,y:.019,tilt:.41,brow:0xcc0738,thick:.013,snout:.768,width:.179,nose:.053,chin:white,pupil:.229},
 55:{w:.141,h:.056,y:.055,tilt:.333,brow:0xf25b33,thick:.023,snout:.724,width:.303,nose:.034,chin:0x804759}
};
// Centreline and two bevels for each feather. The ridge follows the growth
// direction through the curve, so that the highlights turn with the head.
function lock(h,k,rows,dark,tip,lod,flat=.666,axis=[0,0,1]){
 const p=rows.map(([x,y,z,w])=>[k*x,y,z,w]);
 P(h,finish(2,(v,u)=>mix(dark,tip,cl(.1+v*.897+.151*cos(tau*(3*u+.309*v))+.053*cos(5*tau*u)))),p,flat,lod<1?8:10,axis);
 if(lod>=1){
  const ridge=p.map(([x,y,z,w],i)=>[x+w*.06*k+axis[0]*flat*w,y+axis[1]*flat*w,z+axis[2]*flat*w,w*(i?.042:0)]);
  P(h,grad(mix(dark,tip,.511),tip),ridge,.67,5);
 }
}
export function beak(r,lod){
 const h=r.head,id=r.D.id,owl=id===17,raven=id===33;
 const [reach,tip,width,base]=({4:[.817,-.368,.173,0xe68c18],17:[.604,-.361,.115,0x443347],28:[.745,-.281,.165,0xe7a735],33:[.921,-.267,.154,0x36365a]})[id];
 const peak=raven?0x9aabde:owl?0x9796b8:0xffe770;
 const mandible=J(h,0,-.183,.342);r.jaw=mandible;r.smile=[];r.tongue=J(mandible);
 const bridge=[[0,-.073,.251,width*.48],[0,-.077,.389,width],[0,-.084,.515,width*.888],[0,-.137,reach*.895,width*.592],[0,tip*.707,reach,width*.255],[0,tip,reach-.028,.002]];
 P(h,finish(1,(v,u)=>mix(mix(base,peak,cl(.21+.769*cos(u*tau))),ink,cl((v-.59)*1.961))),bridge,.722,18,[0,1,0]);
 P(mandible,grad(base,ink),[[0,.003,0,.089],[0,-.013,.13,width*.791],[0,-.025,(reach-.342)*.717,width*.578],[0,-.016,reach-.415,.008]],.493,13,[0,1,0]);
 for(const k of [-1,1]){
  const scale=owl?.712:1;
  O(h,ink,k*.092*scale,-.026,.524,.029,.012,.014,-.33*k,10,6);
  L(h,mix(base,ink,.729),.008,[[k*width,-.157,.399],[k*width*.674,-.159,.527],[k*width*.209,-.19,reach-.081]]);
  if(!owl)lock(h,k,[[.094,.002,.404,.051],[.112,-.022,.461,.042],[.083,-.019,.539,.026],[.032,-.064,.633,.002]],base,peak,lod,.522);
 }
}
function birds(r,k,lod){
 const {head:h,D:{id,look:{coat,accent}}}=r,owl=id===17,raven=id===33,eagle=id===4;
 const base=raven?0x181831:owl?0xc0adcc:eagle?0x869cc3:0xb89569;
 const ends=raven?0x6365af:0xfffcf8;
 if(owl){
  // White facial discs, tapering down into the small dark bill.
  for(let n=0;n<11;n++){
   const a=-2.56+n*.527,x=.252+.177*sin(a),y=.146*cos(a);
   lock(h,k,[[x,y,.315,.028],[x+.025*sin(a),y+.026*cos(a),.378-.143*sin(a),.061],
    [x+.095*sin(a),y+.091*cos(a),.382-.16*sin(a),.065],
    [x+.167*sin(a),y+.213*cos(a)-.064,.238-.14*sin(a),.002]],base,ends,lod,.548);
  }
  lock(h,k,[[.121,.223,.126,.041],[.302,.394,.071,.139],[.491,.514,-.117,.106],[.701,.69,-.354,.002]],0x9071a8,white,lod);
 }else{
  const arch=eagle?.68:raven?.547:.41;
  lock(h,k,[[.057,.042,.418,.034],[.233,.156,.396,.074],[.389,.255,.261,.087],[.54,.339,.067,.057],[.702,arch,-.166,.001]],base,ends,lod);
  const mark=eagle?0x2b2750:raven?0x0d1026:0x996028;
  lock(h,k,[[.166,-.077,.44,.002],[.329,-.039,.36,.046],[.438,.02,.262,.064],[.54,.154,.118,.004]],mark,mark,lod,.398);
 }
 const n=owl?7:raven?8:10;
 for(let i=0;i<n;i++){
  const u=i/(n-1),curve=cos(3.127*i),y=.277-.498*u,z=.21-.049*sin(i*3.79);
  const length=(raven?.378:eagle?.504:owl?.229:.426)+.069*curve;
  const drop=(raven?.037:eagle?.158:.24)-u*(owl?.591:.523)+.046*sin(i*3.92);
  const p=[[.284,y,.069,.076],[.402,y,z-.063,.111],[.414+.401*length,y+drop*.281,-.023,.139],
   [.44+.79*length,y+drop*.71,-.287,.059],[.45+length,y+drop,-.49-.094*sin(i*6.66),.002]];
  lock(h,k,p,base,!eagle&&!owl&&!raven&&i<3?0xffcc66:ends,lod,.626);
  if(lod>=0&&i%2===0)lock(h,k,p.map(([x,y,z,w],q)=>[x-.021,y-.058*(q/4),z+.066,.559*w]),base,ends,0,.49);
 }
 if(raven)return;
 for(let i=0;i<4;i++){
  const u=i*.115;
  lock(h,k,[[u*.371,.251,.196,.059],[u*.732,.409,.202,.127],[u+.035,.547,-.036,.127],
    [u*1.531+.106,.659-i*.059,-.301,.084],[u*1.835+.161,(eagle?.92:.747)-i*.054,-.74+.04*i,.001]],base,i===2&&id===28?0xffc448:ends,lod,.764,[0,1,0]);
 }
}
function drake(r,k,lod){
 const h=r.head;
 // One low nasal shield leaves both eyes visible over the bridge.
 if(k===1){
  P(h,finish(1,(t,u)=>mix(0xa01327,0xf5451c,.369+.339*cos(tau*u)+.18*t)),
   [[0,-.062,.288,.149],[0,-.083,.434,.179],[0,-.139,.608,.208],[0,-.16,.762,.165],[0,-.174,.843,.121],[0,-.212,.886,.057]],.615,20,[0,1,0]);
  for(let i=0;i<4;i++)G(h,i?0xf04b31:0xffbf4f,0,.198+.086*i,.438-.077*i,.061+.016*i,.099);
 }
 O(h,0x591223,k*.103,-.097,.795,.039,.021,.036,k*.326);
 P(h,grad(0xb21d22,0xff9637),[[k*.09,-.054,.455,.021],[k*.156,-.087,.648,.034],[k*.132,-.064,.777,.025],[k*.092,-.069,.833,.001]],.663);
 lock(h,k,[[.057,.051,.435,.009],[.197,.168,.433,.076],[.339,.234,.333,.101],[.509,.411,.059,.073],[.672,.787,-.297,.003]],0x681227,0xffb141,lod);
 lock(h,k,[[.138,-.059,.432,.006],[.369,.017,.333,.067],[.527,.139,.129,.054],[.823,.431,-.204,.001]],0x750d24,0xff6c36,lod);
 lock(h,k,[[.171,-.182,.625,.007],[.269,-.173,.465,.092],[.459,-.121,.202,.115],[.649,-.054,-.101,.075],[.929,.117,-.502,.002]],0xb33d26,ivory,lod);
 for(let i=0;i<4;i++){
  P(h,grad(0xdd9672,ivory),[[k*(.204-.035*i),-.204,.521+.078*i,.033],[k*(.215-.034*i),-.319+.018*i,.548+.078*i,.002]],.861);
  const y=.354-.178*i;
  lock(h,k,[[.247,y-.051,.029,.049],[.398,y,.017,.157],[.587,y+.156-.041*i,-.165,.143],[.706,y+.228-.071*i,-.41,.077],[.973-.051*i,y+.46-.121*i,-.773,.003]],0x831029,i===0?0xffd69a:0xfe421b,lod,.557);
 }
 if(k===1)for(let i=0;i<5;i++){
  const z=.167-.155*i;
  lock(h,k,[[0,.132,z,.055],[0,.417,z-.036,.163],[.033,.609,z-.117,.127],[.047,.791,z-.224,.077],[.036,.979-.068*i,z-.433,.001]],0x771039,i%2?0xef4024:0xff8540,lod,.793,[1,0,0]);
 }
}
function cat(r,k,lod){
 const {head:h,D:{id}}=r,tiger=id===45;
 const shade=tiger?0x973717:0x9c4616,tip=tiger?0xffaa34:0xffdc79;
 const mark=tiger?ink:0x773118;
 // White jaw and fur under the eyes, with a second layer over the neck.
 for(let i=0;i<6;i++){
  const u=i/5,drop=(tiger?.142:.104)-.479*u;
  lock(h,k,[[.122,-.158,.455,.067],[.293,-.135-.062*u,.36,.094],[.46,-.106+.347*drop,.266,.117],
   [.605,-.092+.682*drop,.083,.051],[.647+.078*sin(i*4.25),-.142+drop,-.263,.003]],
   i<2?shade:0xda9358,i<1?tip:ivory,lod,.684);
 }
 O(h,fur(0xda9159,ivory),k*.132,-.188,.532,.151,.093,.106,k*.121,19,10);
 for(let i=0;i<4;i++)O(h,0x854531,k*(.118+.064*(i%2)),-.165-.035*(i>>1),.638-.011*(i%2),.009,.008,.007,0,7,5);
 for(let i=0;i<3;i++){
  const u=i/2;
  P(h,ivory,[[k*.169,-.161-.04*u,.62,.005],[k*.322,-.135-.062*u,.579,.005],[k*.579,-.106-.134*u,.451,.003],[k*.776,-.077-.236*u,.348,.001]],.824,6);
  if(tiger)lock(h,k,[[.243,-.095-.044*i,.464,.002],[.337,-.037-.06*i,.399,.028],[.487,.052-.096*i,.271,.054],[.576,.155-.125*i,.116,.017],[.637,.168-.118*i,.013,.001]],mark,ink,lod,.48);
 }
 lock(h,k,[[.034,.083,.447,.006],[.175,.181,.413,.041],[.307,.224,.333,.06],[.469,.294,.157,.005]],0xffb041,ivory,lod);
 if(tiger){
  for(let i=0;i<3;i++){
   const x=.061*i;
   lock(h,k,[[.02+x,.501,.089,.006],[.042+x*1.72,.397,.252-.047*i,.038],[.018+x*1.473,.307,.36-.037*i,.052],[.023+x,.168+.032*i,.451-.023*i,.004]],ink,0x2e1632,lod,.432);
  }
  lock(h,k,[[.224,.429,.173,.005],[.365,.279,.21,.046],[.43,.166,.201,.039],[.583,.059,.068,.001]],ink,ink,lod);
 }
 // Mane flows past the shoulders and flattens against the collar.
 const count=tiger?6:12;
 for(let n=0;n<count;n++){
  const t=n/(count-1),y=(tiger?.227:.383)-.546*t,bend=(tiger?.173:.315)-.859*t;
  const dx=(tiger?.177:.523)+.094*cos(4.545*n),z=-.514+.047*sin(n*.768);
  lock(h,k,[[.201,y*.811,.051,.051],[.39,y,.053,.141],[.418+.342*dx,y+.289*bend,-.061,.171],[.425+.792*dx,y+.654*bend,-.249,.108],[.441+dx,y+bend,z,.003]],shade,n%3||!tiger?tip:0x442335,lod,.819);
 }
 for(let i=0;i<(tiger?3:6);i++){
  const x=.065*i,l=(tiger?.472:.66)-.043*i;
  lock(h,k,[[x*.6,.303,.14,.048],[x,.434,.088,.091],[x*1.17+.075,l,-.117,.127],[x*1.319+.145,l-.013,-.349,.075],[x*1.753+.237,l-.138+.09*sin(i*4),-.576,.002]],shade,tip,lod,.782,[0,1,0]);
 }
}
function spray(h,k,x,y,z,size){
 const bud=J(h,k*x,y,z);bud.rotation.y=.773*k;bud.scale.setScalar(size);
 for(let i=0;i<5;i++){
  const p=J(bud);p.rotation.z=i*tau/5;
  P(p,fur(0xde3152,0xfff6e8),[[0,0,0,.017],[0,.041,.016,.034],[0,.091,.022,.059],[0,.138,.049,.043],[0,.154,.064,.004]],.392,8);
  L(p,ivory,.004,[[0,.007,.023],[0,.063,.042],[0,.092,.057]]);
  O(p,pale,0,.067,.056,.008);
 }
 O(bud,gold,0,0,.072,.036);
}
function wild(h,r,k,lod){
 const {id,look:{coat,accent}}=r.D;
 const fox=id===54,wolf=id===6,boar=id===55;
 const dark=fox?0xc57990:boar?0x241529:0x24233f,light=boar?0xa95958:white;
 for(let i=0;i<7;i++){
  const u=i/6,y=.299-.533*u,d=.267-.444*u+.086*cos(4.767*i);
  lock(h,k,[[.246,y*.867,.067,.052],[.398,y,.062,.141],[.552,y+d*.29,-.056,.157],[.684,y+d*.63,-.221,.067],[.76+.088*cos(i*3.745),y+d,-.518,.001]],
   dark,u<.55?coat:light,lod,.767);
 }
 if(!boar)for(let i=0;i<4;i++){
  const y=-.119-.032*i;
  lock(h,k,[[.124,y+.021,.435,.047],[.272,y,.347,.073],[.438,y+.031,.207,.097],[.615,y+.061,.012,.046],[.81,y+.151-.082*i,-.202,.001]],dark,white,lod,.586);
  if(i<2)lock(h,k,[[.211,y,.433,.003],[.374,y+.026,.332,.016],[.472,y+.063,.254,.024],[.607,y+.203,.019,.001]],fox?0xc60031:ink,fox?0xfe2131:0x1e2b51,lod,.471);
 }
 if(fox){
  for(let i=0;i<2;i++){
   const x=.09*i;
   lock(h,k,[[.071+x,.071+.009*i,.451-.031*i,.001],[.117+x,.183,.431-.031*i,.038],[.102+x,.294,.373-.032*i,.056],[.169+x,.382,.246-.074*i,.031],[.201+x,.436,.091,.001]],0x95122b,0xff1543,lod,.475);
  }
  G(h,0xce1335,0,.268,.395,.043,.097);
  const tie=J(h,.419*k,.11,.239);r.ties.push(tie);
  for(let j=0;j<2;j++){
   const knot=J(tie,0,.026,0);knot.rotation.z=(j?.859:1.961)*-k;
   L(knot,0xaa0e3c,.024,[[0,0,0],[.071,.114,0],[.059,.198,-.026],[0,.257,-.042],[-.057,.211,-.026],[-.061,.144,0],[0,0,0]]);
  }
  O(tie,gold,0,0,.065,.089);B(tie,0x89391a,0,-.013,.065,.087,.089,.009);
  for(let i=0;i<6;i++)P(tie,grad(0x9c0734,0xfa3044),[[0,-.071,.063,.01],[.026*sin(i),-.17,.073+.025*cos(i),.019],[.043*sin(i),-.381-.031*cos(i*3.13),.069+.049*cos(i),.006]],.838,6);
 }
 if(boar){
  for(let i=0;i<6;i++){
   const x=.054*i;
   lock(h,k,[[x*.546,.26,.136,.096],[x,.458,.101,.125],[x+.014,.63-.025*i,-.061,.126],[x+.076,.779-.042*i,-.308,.086],[x+.109,.926-.067*i,-.639,.001]],0x34152e,i<3?0xff3924:0x912336,lod,.728,[0,1,0]);
  }
  P(r.jaw,grad(0xf04e16,ivory),[[.233*k,-.079,.138,.059],[.315*k,-.054,.241,.079],[.377*k,.062,.29,.061],[.407*k,k>0?.186:.153,.314,.034],[.396*k,k>0?.368:.23,.376,.001]],.965,12);
  O(h,ink,.073*k,-.103,.758,.029,.045,.009);
 }
 if(wolf){
  lock(h,k,[[.032,.054,.453,.009],[.092,.131,.42,.041],[.198,.219,.351,.079],[.306,.326,.153,.008]],0x26223d,0x374366,lod);
  for(let i=0;i<4;i++){
   const x=.083*i;
   lock(h,k,[[x*.443,.292,.057,.091],[x,.459,.093,.116],[x*1.217,.537,-.125,.089],[x*1.496+.117,.636,-.482,.007]],0x363855,0xbec5ec,lod,.653);
  }
  B(h,ink,0,.221,-.067,.487,.453,.038,.045);
 }
}
function gentle(r,k,lod){
 const {head:h,D:{id,look:{coat,accent}}}=r;
 if(id===5){
  // Fallow deer. Broad inner ear, pale throat, a dark almond eye line.
  lock(h,k,[[.049,.021,.439,.008],[.087,.169,.413,.041],[.05,.334,.322,.03],[.09,.427,.186,.002]],0xffe6be,white,lod);
  lock(h,k,[[.221,-.067,.437,.006],[.388,-.057,.322,.059],[.476,.023,.163,.068],[.528,.21,.019,.004]],0x4a2230,0x702c1c,lod);
  lock(h,k,[[.061,-.154,.592,.027],[.249,-.166,.379,.089],[.387,-.164,.265,.133],[.521,-.221,.034,.063],[.569,-.369,-.137,.003]],0xb56239,ivory,lod);
  for(let i=0;i<3;i++){
   lock(h,k,[[.073,-.254,.223,.053],[.103,-.336,.224,.098],[.186,-.443,.101,.083],[.242+.067*i,-.694+.056*i,-.027,.001]],0xcd925f,ivory,lod);
   O(h,ivory,k*(.311+.05*i),-.112-.024*i,.376-.047*i,.017,.024,.021);
  }
  P(h,grad(0x96432f,ivory),[[k*.373,.214,.06,.025],[k*.549,.232,.057,.052],[k*.699,.364,-.12,.001]],.556);
  spray(h,k,.446,.223,.136,k>0?1.194:.718);
 }
 if(id===40||id===22){
  const bee=id===22;
  const dark=bee?0x8c4a28:0x744388;
  for(let i=0;i<7;i++){
   const u=i/6,y=.211-.417*u,fall=.242-.428*u;
   lock(h,k,[[.243,y,.091,.069],[.428,y,.109,.102],[.524,y+.213*fall,-.095,.114],
    [bee?.598:.716,y+.626*fall,-.296,.057],[bee?.611:.932-.162*u,y+fall,-.584,.002]],dark,bee?0xffdc59:white,lod,.667);
  }
  lock(h,k,[[.107,-.129,.422,.001],[.277,-.089,.418,.037],[.397,-.018,.325,.061],[.503,.139,.163,.072],[.686,.32,-.031,.003]],bee?ink:0x613766,bee?ink:0xae57c7,lod,.337);
  if(!bee){
   for(let i=0;i<5;i++){
    const y=.246+.079*i;
    lock(h,k,[[.281,y,.045,.051],[.368,y+.081,.019,.062],[.497+.031*i,y+.214,-.054,.059],[.626+.052*i,y+.269,-.064,.001]],0xad5ad2,0xffddff,lod,.338);
   }
   for(let i=0;i<3;i++)G(h,i===0?0xffdca3:0xf9aeff,.059*k*i,.294-.033*i,.398+.018*i,.033,.077-.021*i);
  }else{
   B(h,ink,0,.234,-.025,.482,.455,.041,.031);
   lock(h,k,[[.023,.203,.384,.009],[.035,.371,.291,.039],[.101,.497,.084,.073],[.211,.55,-.118,.001]],0xb96b1f,pale,lod);
  }
 }
 if(id===51){
  const ear=r.ears[k>0?1:0];
  for(let i=0;i<3;i++){
   const y=.142-.216*i;
   lock(ear,k,[[0,-.147,.091,.031],[.189,y-.179,.094,.069],[.437,y-.094,.082,.053],[.562,y+.018,.038,.031],[.683,y+.081-.038*i,-.006,.002]],0x2a88f6,0xff70ba,lod,.521);
  }
  for(let i=0;i<4;i++)O(h,i%2?white:0xff9edb,k*(.223+.061*i),-.142+.013*i,.426-.033*i,.019,.014,.017);
  for(let i=0;i<3;i++)G(h,i?0xbcfcff:0x65bcff,.085*k*i,.298-.029*i,.397-.003*i,.034,.084-.023*i);
  const drop=J(ear,k*.176,-.439,.069);r.ties.push(drop);
  for(let i=0;i<5;i++)O(drop,i%2?gold:white,0,-i*.039,0,.023);
  G(drop,gold,0,-.231,0,.069,.101);G(drop,0x43caff,0,-.226,.022,.056,.084);
 }
 if(id===36){
  O(h,fur(0xa7bada,white),k*.132,-.139,.497,.176,.108,.103,.119*k,18,11);
  for(let i=0;i<6;i++)O(h,0x42517e,k*(.109+.055*(i%3)),-.12-.032*(i>>1),.603-.013*(i%3),.007);
  for(let i=0;i<4;i++)O(h,0x7595c5,k*(.362+.036*(i%3)),.206-.062*i,.255-.046*(i%3),.028,.051,.035,.347*k);
  lock(h,k,[[0,.279,.41,.031],[.182,.271,.394,.071],[.372,.218,.268,.074],[.502,.158,.037,.089],[.532,.083,-.246,.041]],0x121e5b,0x3c60bb,lod);
  L(h,gold,.013,[[0,.232,.441],[k*.189,.218,.415],[k*.342,.195,.332],[k*.451,.145,.203],[k*.526,.085,-.059]]);
  if(k===1)G(h,0xbaffff,0,.287,.445,.069,.097);
 }
 if(id===7){
  // Broad mandibular shield, low nostrils, scutes following the forehead.
  O(h,fur(0xccab6e,0xffebb2),0,-.232,.328,.408,.145,.311,0,22,12);
  O(h,fur(0x28655a,0x89b761),0,-.111,.502,.334,.108,.212,0,22,12);
  O(h,0x13292e,k*.107,-.068,.681,.019,.013,.028,.271*k);
  lock(h,k,[[.056,.119,.45,.019],[.181,.193,.409,.064],[.359,.247,.286,.091],[.514,.226,.069,.038],[.535,.199,-.141,.003]],0x245349,0xbfdf68,lod);
  for(let i=0;i<4;i++){
   const b=J(h,k*(.39+.031*(i%2)),.134-.076*i,.227-.056*(i%2));b.rotation.z=-k*1.133;
   F(b,metal(0x286356,0x95c35e),[[-.071,.046],[.007,.095],[.047,.082],[.074,.039],[.079,.001]],6);
  }
  for(let u=0;u<3;u++){
   const cap=J(h,k*.206*u,.45-.06*u*u,-.066);
   cap.rotation.z=-k*u*.399;
   F(cap,metal(0x104343,0x69a46a),[[-.096,.182],[.036,.205],[.082,.139],[.114,.061],[.119,.001]],6);
  }
 }
}
export function visage(r,lod){
 const id=r.D.id,h=r.head;
 for(const k of [-1,1]){
  if(r.D.bird)birds(r,k,lod);
  else if(id===14)drake(r,k,lod);
  else if(id===45||id===20)cat(r,k,lod);
  else if(id===6||id===55||id===54)wild(h,r,k,lod);
  else gentle(r,k,lod);
 }
}

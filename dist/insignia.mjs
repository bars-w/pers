// Enamel, lacing and relief. The paths in this module are geometry on the
// moving joint, so the ornament remains visible in profile and in the GLB.
import {joint as J,form as F,oval as O,plume as P,thread as L,gem as G,band as B,patch,mix} from './sculpt.mjs';
import {finish} from './brocade.mjs';
const ink=0x171127,gold=0xf5ab39,pale=0xffdc76,bronze=0x9d4a19,cream=0xffefd6;
const {sin,cos,PI,abs}=Math,tau=2*PI;
const cl=x=>Math.min(1,Math.max(0,x)),grad=(a,b)=>t=>mix(a,b,t);
const silk=(a,b)=>finish(0,grad(a,b)),metal=(a,b)=>finish(1,grad(a,b));
const ring=(j,c,x,y,z,w,h,r,n=28)=>L(j,c,r,Array.from({length:n+1},(_,i)=>[x+w*sin(tau*i/n),y+h*cos(tau*i/n),z]));
const palette={
 4:[0x183a68,0x3276bc,0x45f7fa,'gale'],5:[0x921032,0xdb4343,0xffd5dc,'sakura'],
 6:[0x102045,0x244789,0x57b8ff,'fang'],7:[0x15404a,0x218768,0xffc867,'leaf'],
 14:[0x381531,0x972d32,0xff6014,'flame'],17:[0x123b47,0x368167,0x8befc6,'star'],
 20:[0x2d1f58,0x842544,0xffb519,'sun'],22:[0x351b34,0x923c1f,0xffcc34,'honey'],
 28:[0x292353,0x4c46a1,0x6bb2ff,'star'],33:[0x171532,0x392379,0x819afa,'moon'],
 36:[0x1e3468,0x4964aa,0x9bfeff,'ice'],40:[0x401855,0x882b86,0xf5bbff,'moon'],
 45:[0x271736,0x482c6d,0xffcf38,'bolt'],51:[0x14408b,0x316ae2,0x69fcff,'tide'],
 54:[0x921331,0xc41237,0xffb7aa,'sakura'],55:[0x351329,0xab1b24,0xff6929,'flame']
};
function bloom(j,x,y,z,w,pink){
 const petals=J(j,x,y,z);
 for(let i=0;i<5;i++){
  const t=tau*i/5;
  O(petals,pink?grad(0xf89eae,cream):gold,w*.564*sin(t),w*.564*cos(t),0,w*.339,w*.488,w*.149,-t,8,5);
  L(petals,pink?0xc43945:bronze,w*.034,[[0,0,.001],[w*.581*sin(t),w*.581*cos(t),.163*w]],4);
 }
 O(petals,pink?gold:cream,0,0,.216*w,w*.232,w*.223,w*.194,0,8,5);
}
function motif(j,type,color,lod){
 const tone=type==='ice'?0xe6fcff:gold;
 if(type==='sakura')bloom(j,0,0,0,.84,true);
 else if(type==='ice'||type==='sun'||type==='star'){
  const n=type==='ice'?6:type==='star'?8:12;
  for(let i=0;i<n;i++){
   const a=tau*i/n,l=type==='star'&&i%2?.584:.882;
   const ray=(t,v,d)=>[sin(a)*t+cos(a)*v,cos(a)*t-sin(a)*v,.066,d];
   P(j,i%2||type==='ice'?tone:pale,[ray(.112,0,.027),ray(.412,0,n===6?.063:.115),ray(l,0,.003)],.511,5);
   if(n===6)for(let k of [-1,1])L(j,color,.043,[ray(.461,0).slice(0,3),ray(.652,.19*k).slice(0,3)],5);
  }
  O(j,tone,0,0,.088,.337,.337,.142,0,11,7);
  G(j,color,0,0,.181,.277,.317);
 }else if(type==='moon'){
  const row=Array.from({length:14},(_,i)=>{
   const a=-.52+i*.375;return [-.611*cos(a),-.718*sin(a),.045,.017+.197*sin(PI*i/13)];
  });
  P(j,grad(pale,gold),row,.721,7);
  G(j,color,.21,.139,.109,.246,.433);
 }else if(type==='honey'){
  for(const [x,y] of [[-.339,.165],[.339,.165],[0,-.415]])ring(j,gold,x,y,.026,.354,.367,.066,6);
  G(j,color,0,.43,.077,.131);
 }else if(type==='bolt'||type==='fang'){
  for(const k of (type==='bolt'?[0]:[-1,1])){
   const x=k*.337,y=k===-1?.07:0,d=type==='bolt'?1:.58;
   const outline=[[x+.068*d,y+.847],[x+.386*d,y+.657],[x-.057*d,.146],[x+.369*d,.133],[x-.264*d,y-.872],[x-.079*d,-.116],[x-.448*d,-.107],[x+.068*d,y+.847]];
   for(let i=0;i<outline.length-1;i++){
    const [a,b]=outline[i],[c,e]=outline[i+1];
    patch(j,i%2?gold:pale,[[[a,b,.043],[c,e,.043]],[[x,0,.147],[x,0,.147]]],(...p)=>p);
   }
  }
 }else{
  const wave=type==='tide';
  for(let i=0;i<3;i++){
   const k=i===0?0:(i===1?1:-1),x=.37*k;
   const path=[[x,-.537,0,.01],[x-.132,-.302,.018,.177],[x+.041,-.015,.076,.156],[x+.163,.287,.053,.089],[x+.017,.85-.247*abs(k),0,.003]];
   P(j,i?gold:color,wave?path.map(([x,y,z,w])=>[y,-x,z,w]):path,.74,7);
  }
 }
 if(lod>=1)O(j,cream,-.106,.151,.243,.059,.069,.024,0,7,5);
}
function medallion(r,parent,x,y,z,size,lod,turn=0){
 const [base,,color,kind]=palette[r.D.id];
 const j=J(parent,x,y,z);j.scale.setScalar(size);j.rotation.y=turn;
 O(j,metal(ink,base),0,0,-.216,1.08,1.08,.258,0,19,10);
 ring(j,bronze,0,0,-.094,1.043,1.043,.121);
 ring(j,gold,0,0,-.043,.997,.997,.091);
 if(lod>=0)ring(j,pale,0,0,.021,.904,.904,.021);
 motif(j,kind,color,lod);
 if(lod>=1)for(let i=0;i<8;i++)O(j,pale,sin(i*PI/4),cos(i*PI/4),.051,.045,.045,.039,0,6,4);
 return j;
}
function tassel(r,parent,x,y,z,len,c){
 const j=J(parent,x,y,z);r.ties.push(j);
 L(j,bronze,.008,[[0,0,0],[0,-len*.461,0]]);
 O(j,gold,0,-.076*len,0,.111*len,.139*len,.121*len,0,9,6);
 O(j,c,0,-.27*len,0,.151*len,.157*len,.146*len,0,9,6);
 B(j,gold,0,-.432*len,0,.119*len,.117*len,.031*len);
 for(let i=0;i<7;i++){
  const x=sin(i*2.399)*len,z=cos(i*2.399)*len;
  P(j,silk(mix(c,ink,.546),c),[[0,-len*.423,0,len*.042],[x*.08,-len*.581,z*.069,len*.071],[x*.166,-len*.937,z*.136,len*.052],[x*.144,-len*(1+.033*sin(i)),z*.141,len*.017]],.728,5);
 }
}
// Domed, overlapping shoulder lames. The crest is mounted on the convex
// central panel. Both back and front borders follow the surface at the sides.
function pauldron(r,parent,k,x,y,z,s,angle,lod,levels=2,icon=true){
 const [base,trim,c,kind]=palette[r.D.id];
 const root=J(parent,k*x,y,z);
 root.rotation.set(-.138,k*angle,k*.134,'YXZ');root.scale.setScalar(s);
 for(let n=levels-1;n>=0;n--){
  const j=J(root,0,-.099*n,.034*n);
  j.scale.set(1-.087*n,1,1);
  const w=.301,h=.243;
  const section=(u,t,push=0)=>{
   const a=u*1.479,b=cos(a),width=w*(1-.321*t*t+.054*sin(t*PI))+push;
   return [sin(a)*width,h*(t-.632)+.061*t*b-.093*(1-t)*b**4,.217*b*(1-.372*t*t)+push*b-.024*t];
  };
  const arc=(t,d=0)=>Array.from({length:21},(_,i)=>section(i*.1-1,t,d));
  const rows=[0,.084,.257,.508,.745,.928,1].map(t=>arc(t));
  patch(j,finish(1,(v,u)=>mix(n?base:trim,ink,cl(.863-.503*v-.214*cos(tau*(u-.5))))),rows,(...p)=>p);
  L(j,bronze,.027,arc(0));L(j,gold,.018,arc(.038,.018));L(j,pale,.006,arc(.113,.014));
  if(!n){
   L(j,gold,.021,arc(1));L(j,pale,.008,arc(.914,.009));
   // Solid return under the rim.
   O(j,metal(ink,base),0,.028,-.036,.279,.147,.175,0,16,10);
   for(const side of [-1,1]){
    L(j,gold,.014,[section(side,0),section(side,.47),section(side,1)]);
    for(let i=0;i<4;i++){
     const a=.171+.084*i;
     const pos=section(side*(.752-.063*i),.583,.009);
     O(j,i%2?gold:pale,...pos,.014,.014,.014,0,7,4);
     if(lod>=1)L(j,gold,.006,[section(side*(a+.154),.214,.016),section(side*(a+.306),.332,.023)]);
    }
   }
   if(icon)medallion(r,j,0,-.023,.22,.115,lod);
  }else if(lod>=0)for(let i=-3;i<=3;i++){
   const d=i*.218,u=.031;
   L(j,i%2?c:gold,.009,[section(d-u,.217,.015),section(d+u,.533,.013)]);
  }
 }
 return root;
}
// Draped V-shaped collar around a measured ellipsoid, dipping over the sternum.
function mantle(r,parent,y,z,rx,rz,depth,lod,{cloth=false,pendants=false,emblem=.114,drop=0}={}){
 const [base,trim,c,kind]=palette[r.D.id];
 const j=J(parent,0,y,z);
 const coords=(a,v,bias=0)=>{
  const t=cos(a),f=Math.max(0,t),rad=1-.174*v+.049*sin(v*PI);
  return [sin(a)*(rx*rad+bias),depth*(v-.5)-(.082+depth*.387)*f**5*(1-v*.677)+drop*t,cos(a)*(rz*rad+bias)];
 };
 const n=lod>=1?52:32,arc=(v,bias)=>Array.from({length:n+1},(_,i)=>coords(i/n*tau,v,bias));
 patch(j,finish(cloth?0:1,(v,u)=>mix(base,trim,cl(.088+.753*v+.076*cos(8*tau*u+v*4)))),[0,.104,.331,.495,.736,.916,1].map(v=>arc(v)),(...p)=>p);
 L(j,bronze,.022,arc(0));L(j,gold,.014,arc(.022,.011));
 L(j,gold,.016,arc(.963,.006));
 if(lod>=0)L(j,pale,.005,arc(.135,.006));
 for(const k of [-1,1]){
  const count=cloth?5:7;
  for(let i=0;i<count;i++){
   const a=k*(.341+i*.314),v=.424+.061*cos(i*3.46);
   const p=coords(a,v,.013);
   if(cloth&&i%2===0&&kind==='sakura'){
    const flower=J(j,...p);flower.rotation.y=a;bloom(flower,0,0,0,.045,true);
   }else if(lod>=0){
    if(kind==='sun'||kind==='flame')P(j,gold,[[-.118,-.211,.002],[0,.144,.012],[.099,-.168,.005]].map(([u,t,w])=>[...coords(a+u,v+t,.018),w]),.574,6);
    else if(kind==='honey')G(j,gold,...coords(a,v,.013),.018,.04);
    O(j,i%2?c:pale,...p,.012,.014,.014,0,6,5);
   }
  }
  if(pendants)tassel(r,j,...coords(k*.558,.007,.026),.267,c);
 }
 const cp=coords(0,.419,.042);
 if(emblem)medallion(r,j,...cp,emblem,lod);
 return j;
}
function horseCoat(r,lod){
 const {id}=r.D,j=r.body;
 const stag=id===5,wolf=id===6,griffin=id===28,drake=id===14,lion=id===20;
 const [base,trim,c]=palette[id];
 const [width,height,z,start,end,rad,depth]=({
 5:[.302,.314,.144,-.537,.193,.342,.303],
 6:[.362,.347,.12,-.346,.294,.376,.348],
 14:[.447,.421,.139,-.493,.253,.441,.417],
 20:[.504,.475,.169,-.436,.216,.479,.509],
 28:[.433,.444,.157,-.487,.156,.425,.369]
 })[id];
 // A caparison spans the back and curves below the flanks.
 for(const k of [-1,1]){
  const p=(u,v,d=0)=>{
   const a=v*(1.747+.512*sin(PI*u)**3+.077*cos(PI*u*6)),f=1+.088*cos(tau*u);
   return [k*(width*f+d)*sin(a),z+(height+d)*cos(a),start+(end-start)*u-.133*v*v+.032*cos(a)];
  };
  const row=(v,d=0)=>Array.from({length:21},(_,i)=>p(i*.05,v,d));
  patch(j,finish(stag||wolf?0:1,(v,u)=>mix(base,trim,.124+.479*v+.106*sin(tau*u*6))),Array.from({length:17},(_,i)=>row(i/16)),(...a)=>a);
  for(const v of [.906,.98])L(j,v>.96?gold:pale,v>.96?.015:.006,row(v,.009));
  for(let n=0;n<2;n++)L(j,gold,.012,Array.from({length:16},(_,i)=>p(n,i/15,.013)));
  const mount=J(j,...p(.5,.732,.023));mount.rotation.y=k*1.579;
  if(stag){
   bloom(mount,0,.052,.006,.094,true);
   for(let i=0;i<5;i++)bloom(mount,-.157+.084*i,.123+.066*cos(1.639*i),0,.029,true);
   tassel(r,mount,0,-.096,.015,.231,0xd7162a);
  }else medallion(r,mount,0,.031,.024,wolf?.077:.117,lod);
  if(lion||griffin||drake)pauldron(r,j,k,rad*.846,.294,drake?.49:.416,lion?1.008:drake?.942:.873,1.153,lod,3);
  if(wolf)pauldron(r,j,k,.238,.238,.46,.667,.989,lod,2,false);
 }
 if(wolf){
  for(let i=0;i<4;i++){
   const q=J(j,0,.197+.061*i,.539);q.rotation.z=.127*cos(i*2.345);
   F(q,silk(ink,i===0?0x1762b9:0x242847),[[-.094,.324,.336,0,0,-.071],[-.056,.415,.456,0,0,-.11],[.021,.441,.437,0,0,-.076],[.064,.382,.369,0,0,-.061],[.073,.289,.302]],22);
   B(q,i===3?0x71bfff:0x39609a,0,.021,0,.441,.437,.009,-.076);
  }
  medallion(r,j,.28,.189,.888,.081,lod,.843);
  return;
 }
 if(griffin){
  for(const k of [-1,1]){
   const path=[[.33*k,.393,.481,.062],[.346*k,.254,.75,.084],[.234*k,.134,.944,.069],[.051*k,.078,1.023,.053]];
   P(j,metal(ink,0x535aa1),path,.599);
   L(j,gold,.013,path.map(([x,y,z,w])=>[x,y-w*.63,z+.032]));
  }
  medallion(r,j,0,.106,1.045,.123,lod);return;
 }
 const [y,zz]=stag?[.292,.481]:drake?[.206,.639]:[.212,.556];
 mantle(r,j,y,zz,rad*1.146,depth*1.202,stag?.221:wolf?.236:.287,lod,{cloth:stag||wolf,pendants:stag,emblem:stag?.074:.129});
}
function fighters(r,lod){
 const {id}=r.D,[base,trim,c]=palette[id],j=r.body,tiger=id===45;
 const w=tiger?.408:.623;
 // Crossed front bands and the overlapping folds of the sleeveless jacket.
 for(const k of [-1,1]){
  const path=(t,u,bias=0)=>{
   const a=.132+.469*t+u*2.675,x=w*(.82+.231*sin(PI*t*.844)),z=x*.79;
   return [k*(x+bias)*sin(a),.136+.612*t+.076*sin(t*PI)*sin(u*PI),.029+(z+bias)*cos(a)];
  };
  const arc=(t,bias)=>Array.from({length:18},(_,i)=>path(t,i/17,bias));
  patch(j,finish(tiger?0:1,(v,u)=>mix(base,trim,.266+.13*sin(tau*v*4-3*u)+.131*cos(tau*u*6))),Array.from({length:9},(_,i)=>arc(i/8,0)),(...p)=>p);
  const sash=(u,bias)=>Array.from({length:11},(_,i)=>path(i*.1,u,bias));
  L(j,bronze,.031,sash(0,.01));L(j,gold,.021,sash(0,.028));L(j,pale,.007,sash(.061,.026));
  if(lod>=0)for(let i=0;i<8;i++){
   const p=i*.091+.111;L(j,c,.006,[path(p,.084,.026),path(p+.024,.117,.026)]);
  }
  if(tiger||k===1)pauldron(r,r.arms[k>0?1:0],k,.054,.018,.041,tiger?.864:.799,.842,lod,tiger?2:1,k<0);
  const hand=r.hands[k>0?1:0];
  const gauntlet=J(hand,0,-.196,0);
  // Raised leather and fitted gilded plates break up the cylindrical wraps.
  F(gauntlet,metal(ink,base),[[-.131,.149],[-.119,.184],[-.059,.198],[.058,.216],[.114,.206],[.138,.163]],16);
  for(const a of [-.11,-.077,.106])B(gauntlet,a===-.077?c:gold,0,a,0,a>0?.208:.19,a>0?.208:.19,.012);
  const badge=J(gauntlet,k*.173,.021,.111);badge.rotation.y=k*.994;
  medallion(r,badge,0,0,.011,.078,lod);
  if(tiger){
   const f=r.palms[k>0?1:0];
   for(let i=0;i<3;i++){
    const a=i*.081;
    P(f,ink,[[k*.104,-.041,-.122,.003],[k*.173,-.023-a*.62,-.064,.024],[k*.18,-.034-a*.73,.015,.017],[k*.132,-.066-a*.713,.123,.002]],.521,6);
   }
  }
 }
 if(tiger){
  for(let i=0;i<3;i++){
   const ring=J(j,0,.732-i*.07,0);
   ring.rotation.z=.15*cos(i*4.244);
   B(ring,i===1?0x672b86:0x311a49,0,0,0,.407+.01*i,.394,.071,-.116);
   B(ring,i?0xc58535:0xffcb58,0,-.047,0,.448,.438,.013,-.118);
  }
  medallion(r,j,-.156,.473,.411,.087,lod,-.28);
 }else mantle(r,j,.659,.037,w*1.102,w*.919,.197,lod,{cloth:true,pendants:true,emblem:.127});
 if(!tiger){
  // Incised head and a short chain on the exposed pommel.
  const h=r.tool;
  for(let m=-1;m<=1;m++){
   const y=.727+.107*m;
   L(h,m===0?0xff5322:gold,.012,[[-.213,y,-.151],[-.251,y+.034,-.025],[-.25,y,.174]]);
  }
  const boss=J(h,.238,.727,0);boss.rotation.y=1.57;
  medallion(r,boss,0,0,.017,.157,lod);
  tassel(r,h,0,-.392,.018,.241,0xd02214);
 }
}
function ritual(r,lod){
 const id=r.D.id,j=r.body,fox=id===54,raven=id===33;
 const [base,trim,c]=palette[id];
 if(fox){
  for(let k of [-1,1]){
   const p=[[.108*k,.61,0,.013],[.189*k,.483,.149,.061],[.091*k,.322,.216,.062],[-.173*k,.053,.176,.047]];
   P(j,silk(0xb40829,0xff293c),p,.39,11);
   L(j,gold,.008,p.map(([x,y,z])=>[x+.02*k,y,z+.03]));
  }
 }else if(raven){
  for(let k of [-1,1])for(let i=0;i<3;i++){
   P(j,metal(0x140e35,0x5b4496),[[k*.042,.326,.222,.082],[k*.328,.418,.141,.129],[k*.469,.623,.014,.091],[k*.551,.871-i*.062,-.193,.053],[k*.58,.982-i*.076,-.407,.002]],.54,10);
   L(j,gold,.009,[[k*.036,.279,.268],[k*.344,.366,.214],[k*.508,.589,.053],[k*.591,.959-i*.076,-.434]]);
  }
  medallion(r,j,0,.288,.269,.108,lod);
  tassel(r,j,0,.193,.263,.193,0x4eadfa);
 }else{
  for(const k of [-1,1]){
   L(j,gold,.012,[[0,.34,.262],[.181*k,.402,.198],[k*.267,.513,.008]]);
   for(let q=0;q<7;q++)O(j,cream,k*.033*q,.334+.012*q,.259-.011*q,.016);
  }
  medallion(r,j,0,.301,.242,.083,lod);
 }
 if(fox){
  const bow=J(j,0,.042,-.193);
  for(const k of [-1,1]){
   P(bow,silk(base,trim),[[0,0,0,.071],[.163*k,.015,-.03,.124],[.259*k,.039,-.093,.138],[.309*k,.041,-.084,.111]],.417);
   L(bow,gold,.013,[[k*.044,.008,-.064],[.188*k,.133,-.093],[.312*k,.119,-.128],[.338*k,.031,-.117],[.273*k,-.079,-.131],[.177*k,-.107,-.09],[0,0,-.069]]);
   for(let i=0;i<7;i++){
    const a=.183+.391*i,y=-.691+.153*sin(i*1.616);
    const pos=J(j,k*(.416-.316*(y+.693))*sin(a),y,(.372-.246*(y+.692))*cos(a));
    pos.rotation.set(-.271,k*a,0,'YXZ');
    bloom(pos,0,0,.023,.042+.024*sin(i*4.29),true);
   }
   const sleeve=r.hands[k>0?1:0];
   for(let i=0;i<3;i++){
    const a=.476+i*.643;
    const pos=J(sleeve,.157*sin(a)*k,-.189,.157*cos(a));pos.rotation.y=k*a;
    bloom(pos,0,0,.031,.04+.013*i,true);
   }
  }
  bloom(bow,0,0,-.126,.119,true);
 }else for(const k of [-1,1]){
  pauldron(r,j,k,raven?.303:.232,.445,.012,raven?.628:.433,.934,lod,raven?2:1,false);
  const a=J(j,.122*k,.167,.171);
  L(a,gold,.011,[[0,0,0],[.083*k,-.221,-.056],[.169*k,-.356,-.047],[.226*k,-.571,-.172]]);
  tassel(r,a,.169*k,-.359,-.047,.18,c);
 }
 if(raven){
  const blade=r.tool;
  for(let i=0;i<7;i++){
   const a=.343+i*.147;
   const tip=J(blade,-a*.663,.934-.117*a-.099*a*a,.058);
   tip.rotation.z=a*.452;G(tip,i%2?c:pale,0,0,0,.014,.028);
  }
  tassel(r,blade,0,.748,.073,.273,0x672cbe);
 }
}
function shell(r,lod){
 const j=r.body;
 // Ridge between scutes, rear clasp, and prayer cords suspended below the rim.
 for(let i=0;i<14;i++){
  const a=tau*i/14,u=sin(a),v=cos(a);
  const p=J(j,u*.861,.201,v*.947-.124);p.rotation.y=a;
  if(i%2===1){
   medallion(r,p,0,.003,0,.067,lod);
   if(i%3===0)tassel(r,p,0,-.057,0,.199,0xf0af42);
  }else{
   for(let d=-1;d<=1;d++)G(p,gold,.033*d,.004,.021,.013,.028);
  }
 }
 for(const k of [-1,1]){
  pauldron(r,j,k,.489,.119,.531,.696,.89,lod,2,false);
  tassel(r,j,.37*k,.043,.773,.245,0xf5bd36);
 }
}
export function insignia(r,lod){
 const id=r.D.id,j=r.body;
 if([5,6,14,20,28].includes(id))horseCoat(r,lod);
 if(id===7)shell(r,lod);
 if(id===45||id===55)fighters(r,lod);
 if([33,40,54].includes(id))ritual(r,lod);
 if(id===4||id===17||id===22){
  const owl=id===17,bee=id===22;
  const w=bee?.326:owl?.52:.411;
  if(bee)mantle(r,j,.066,.044,w,w,.173,lod,{emblem:.083});
  if(owl){
   for(let k of [-1,1]){
    P(j,silk(0x163049,0x2d8363),[[.064*k,-.011,.527,.092],[.354*k,.039,.398,.157],[k*.488,.111,.111,.138],[.417*k,.123,-.237,.146],[.011*k,.115,-.492,.123]],.744,10);
    L(j,gold,.014,[[.038*k,-.019,.603],[k*.282,.015,.511],[k*.425,.079,.386],[k*.536,.128,.12],[k*.476,.16,-.293]]);

   }
   medallion(r,j,0,-.035,.614,.105,lod);
  }
  if(id===4){
   for(const k of [-1,1]){
    for(let i=0;i<4;i++){
     const x=.37+.039*i,y=.31-.059*i;
     const p=[[.043*k,.077-.049*i,.421,.053],[.193*k,.126-i*.049,.39,.066],[k*x,y,.207,.077],[k*(.536+.07*i),y+.154,.031,.003]];
     P(j,metal(0x203464,0x3775ac),p,.763,9);
     L(j,i===0?pale:gold,.012,p.map(([x,y,z,w])=>[x,y+w*.627,z+.039]));
    }
   }
   medallion(r,j,0,.041,.455,.101,lod);
  }
  for(const k of [-1,1]){
   if(!owl)pauldron(r,j,k,w*.846,.129,.034,bee?.465:.611,.742,lod,2,false);
   if(owl)tassel(r,j,k*.412,-.067,.193,.294,0x6aebbb);
  }
 }
 if(id===36||id===51){
  const seal=id===36;
  if(seal){
   for(const k of [-1,1]){
    for(let i=0;i<4;i++){
     const p=[[.014*k,.297-i*.024,.636,.041],[k*.217,.352-i*.061,.598,.103],[k*.432,.462-i*.099,.436,.118],[k*.55,.361-i*.134,.244,.079],[k*.592,.198-i*.113,-.132,.006]];
     P(j,silk(0x1d2459,i===0?0x6588d4:0x424ba1),p,.673,10);
     L(j,i%2?0x73c1ff:cream,.01,p.map(([x,y,z,w])=>[x,y-.661*w,z+.05]));
    }
    for(let i=0;i<3;i++){
     const ice=J(j,k*(.142+.089*i),.171+.033*i,.646-.037*i);ice.rotation.z=k*(.267+.172*i);
     G(ice,metal(0x1199da,0xdcfeff),0,-.074,0,.061,.16-.016*i);
    }
   }
   medallion(r,j,0,.262,.707,.119,lod);
  }else{
   const vest=J(j);
   F(vest,silk(0x101c62,0x1b6eca),[[-.048,.191,.184,.023,-.067,-.079],[.055,.204,.186,.018,-.054,-.069],[.216,.251,.235,.011,0,-.03],[.349,.277,.239,.019,0,.022],[.428,.236,.198,.021]],20);
   B(vest,gold,-.056,.052,.017,.211,.195,.014,-.069);
   B(vest,gold,0,.377,.017,.26,.239,.016,.018);
   for(let k of [-1,1])for(let i=0;i<3;i++){
    const p=[[k*.091,.066+i*.049,.236,.011],[k*.205,.119+i*.064,.168,.063],[k*.291,.251+i*.046,.036,.058],[k*.335,.391+i*.077,-.137,.002]];
    P(vest,metal(0x0d7099,0x84fafe),p,.484);L(vest,gold,.006,p.map(([x,y,z])=>[x,y+.025,z+.021]));
   }
   medallion(r,j,0,.164,.264,.081,lod);
  }
  for(const k of [-1,1]){
   const f=r.flippers[k>0?1:0];
   if(seal)pauldron(r,f,k,.134,-.017,.041,.86,.814,lod,2,false);
   else{
    // A linked pearl rope follows the pectoral fins.
    for(let i=0;i<9;i++){
     const a=i/8;
     O(f,i%3?cream:gold,k*.539*a,-.125*sin(PI*a)+.043,.061,.02-.008*a,.02-.008*a,.02-.008*a,0,7,5);
    }
   }
  }
 }
}

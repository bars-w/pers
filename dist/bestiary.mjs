import {insignia} from './insignia.mjs';
// Species are built in court units. +Z points toward the opponent, y=0 is the floor.
// Positions belong to the joint they move with, including accessories and hit sockets.
import {joint as J,form as F,oval as O,plume as P,thread as L,band as B,gem as G,patch,mix} from './sculpt.mjs';
import {finish} from './brocade.mjs';
import {flex} from './drape.mjs';
import {portraitSculpt} from './portrait-sculpt.mjs';
import {ornaments} from './heraldry.mjs';
const {sin,cos,PI}=Math, tau=2*PI;
const white=0xffffff,gold=0xf5ab39,pale=0xffdc76,bronze=0x9d4a19,cream=0xfff0cc,ink=0x160f27,steel=0x302a4b;
const grad=(a,b)=>t=>mix(a,b,t),fur=(a,b)=>finish(2,grad(a,b)),cloth=(a,b)=>finish(0,grad(a,b));
const metal=(a,b)=>finish(1,grad(a,b)),light=(a,b)=>finish(3,grad(a,b));
const ring=(j,c,x,y,z,rx,ry,r=.01,n=36)=>L(j,c,r,Array.from({length:n+1},(_,i)=>[x+rx*sin(tau*i/n),y+ry*cos(tau*i/n),z]));
function clasp(j,x,y,z,w,c){
 O(j,bronze,x,y,z,w*1.14,w*1.16,w*.429);
 ring(j,gold,x,y,z+w*.29,w*.883,w*.943,.133*w,20);
 G(j,c,x,y,z+.386*w,.69*w,.862*w);
 O(j,cream,x-w*.192,y+w*.254,z+w*.743,w*.113);
}
function vanes(parent,x,y,z,count,length,width,c1,c2,sweep=1.62,dir=0){
 for(let i=0;i<count;i++){
  const u=i/(count-1)-.5,a=dir+u*sweep,len=length*(1-.65*u*u+.058*cos(4.41*i)),dx=sin(a)*len,dy=cos(a)*len;
  const arr=[[x,y,z,.014],[x+.25*dx,y+.25*dy,z+.032,width*.78],[x+.56*dx,y+.56*dy,z+.036,width],
   [x+.84*dx,y+.84*dy,z-.018,width*.536],[x+dx,y+dy,z-.087,.001]];
  P(parent,fur(c1,i%3?c2:mix(c1,c2,.778)),arr,.387,10);
  L(parent,mix(c2,pale,.28),.005,arr.slice(1).map(([x,y,z])=>[x,y,z+width*.335]),5);
 }
}
function pendant(r,anchor,x,y,z,length,c){
 const j=J(anchor,x,y,z);r.ties.push(j);
 for(let i=0;i<5;i++)O(j,i%2?bronze:gold,0,-length*i/6,0,.019);
 G(j,gold,0,-length,0,.045,.089);G(j,c,0,-length,.024,.029,.056);
 return j;
}
function trail(r,parent,knots,paint,flat,kind='Tail'){
 const j=J(parent,...knots[0].slice(0,3));
 const rows=knots.map(([x,y,z,w],i)=>[x-knots[0][0],y-knots[0][1],z-knots[0][2],w??(i===knots.length-1?.002:.116)]);
 P(j,paint,rows,flat,14,[0,1,0]);
 const delta=[0,1,2].map(n=>Math.abs(rows.at(-1)[n]));
 const d=delta.indexOf(Math.max(...delta)),extent=rows.at(-1)[d];
 flex(r,j,kind,rows.slice(1,-1).map(q=>q.slice(0,3)),(...q)=>q[d]/extent*(rows.length-2));
 r.tails.push(j);return j;
}
function scallops(j,paint,y,xr,zr,n,len,w,coat=gold){
 for(let i=0;i<n;i++){
  const a=i*tau/n,x=sin(a),z=cos(a);
  const pts=[[x*xr*.66,y+.066,z*zr*.66,.018],[x*xr*.96,y,z*zr*.96,w],[x*xr*1.07,y-len*.39,z*zr*1.08,w*.919],
    [x*xr*1.17,y-len*.76,z*zr*1.206,w*.387],[x*xr*1.22,y-len,z*zr*1.29,.001]];
  P(j,paint,pts,.394,9,[x,0,z]);
  if(i%2===0)L(j,coat,.006,pts.slice(1).map(([a,b,c,u])=>[a+x*u*.39,b,c+z*u*.39]),5);
 }
}
// height of hip, local head centre, face scale, head width
const shape={
 4:[1.202,.531,.226,.648,.96],5:[1.12,.703,.614,.576,.986],6:[.725,.328,.913,.637,1.017],
 7:[.592,.264,.836,.676,1.169],14:[.774,.562,.883,.759,1.112],17:[1.241,.427,.158,.729,1.129],
 20:[1.057,.608,.737,.791,1.12],22:[1.302,.312,.079,.589,1.039],28:[.934,.583,.717,.638,1.01],
 33:[1.014,.899,.053,.646,.934],36:[.471,.934,.309,.638,1.164],40:[1.117,.664,.018,.552,.951],
 45:[.753,.994,.176,.641,1.142],51:[1.422,.644,.089,.51,1.031],54:[.97,.837,.016,.563,.982],
 55:[.672,.967,.314,.738,1.146]
};
function leg(r,k,front,x,z,h,spread,step,radius,paint,kind){
 const wide=kind==='stone',hoof=kind==='hoof',trousers=kind==='silk';
 const a=(h-.115)*.548+.024,b=(h-.115)*.532+.02;
 const hip=J(r.waist,k*x,0,z),knee=J(hip,0,-a,0),ankle=J(knee,0,-b,0);
 r.legs.push(hip);r.boots.push(knee);
 if(r.D.id===28&&front)r.talons.push(ankle);else r.feet.push(ankle);
 const bend=front?-1:1;
 r.limbs.push({hip,knee,ankle,k,front,x:k*spread,z:step,a,b,bend});
 const w=radius;
 const muscle=trousers?cloth(0x1d1029,0x762043):paint;
 F(hip,muscle,[[-a-.063,w*.55],[-a,w*.879],[-a*.66,w*1.093,w*1.14,.017*bend],[-a*.313,w*1.327,w*1.47,.029*bend],
  [.02,w*1.28,w*1.315],[w*.73,w*.9],[w*1.27,w*.039]],16);
 F(knee,paint,[[-b-.024,.036],[-b,w*.742],[-b*.75,w*.718,w*.876,-.025*bend],[-b*.514,w*.769,w*.78,-.03*bend],[-b*.125,w*.969],[.027,w*.966],[w,.018]],14);
 const cuff=J(knee,0,-b*.542,0),r0=w*.883;
 F(cuff,metal(ink,wide?0x597459:steel),[[-b*.367,r0*.94],[-b*.24,r0],[-b*.11,r0*.93],[b*.166,r0*1.082],[b*.279,r0*1.201]],12);
 for(const d of [-.358,-.224,.273])B(cuff,d===-.224?bronze:gold,0,b*d,0,r0*(d>0?1.18:.974),r0*(d>0?1.22:.969),.013);
 if(!hoof)G(cuff,gold,0,0,r0*1.05,w*.373,w*.678);
 if(!hoof&&r.detail>0){
  for(let n=-2;n<=2;n++){
   const angle=n*.76,panel=J(cuff,sin(angle)*r0,0,cos(angle)*r0);panel.rotation.y=angle;
   P(panel,metal(0x281638,r.D.look.dye),[[0,-b*.385,.013,.001],[0,-b*.219,.013,w*.321],[0,b*.116,.024,w*.39],[0,b*.23,.013,w*.33]],.294,7);
   L(panel,gold,.006,[[-.323*w,b*.191,.042],[-w*.243,-b*.161,.031],[0,-b*.357,.021],[w*.243,-b*.161,.031],[w*.323,b*.191,.042]],5);
   if(n===0)G(panel,r.D.look.iris,0,.018,.05,w*.214,w*.343);
  }
 }
 if(trousers)for(let q=-1;q<=1;q++)P(hip,grad(0xb33435,0x45102f),[[q*w*.65,-.07,w,.033],[q*w*.839,-.185,w*1.28,.076],[q*w*.775,-a*.861,w*.84,.03],[q*w*.467,-a,w*.699,.003]],.452);
 if(hoof){
  F(ankle,metal(0x25172c,0x513228),[[-.115,.072,.097,.036],[-.098,.091,.114,.039],[-.034,.084,.093,.027],[.023,.054,.072,.012],[.051,.039]],14);
  L(ankle,pale,.007,[[0,-.106,.151],[0,-.053,.132],[0,-.016,.103]]);
 }else{
  const span=w*(wide?1.21:1.06);
  O(ankle,paint,0,.004,.046,span,.119,span*1.24);
  for(let i=-1;i<=1;i++){
   const x=i*span*.607,z=span*(1.16-.155*i*i);
   O(ankle,paint,x,-.042,z,span*.41,.073,span*.674);
   P(ankle,grad(0xc1894f,cream),[[x,-.01,z+.043,.021],[x,-.026,z+span*.61,.037],[x,-.067,z+span*.91,.021],[x,-.105,z+span*1.069,.001]],.821,9,[0,1,0]);
  }
 }
}
function beast(r,lod){
 const {id,look:{coat,accent,dye,iris}}=r.D,j=r.body;
 const stag=id===5,wolf=id===6,tree=id===7,dragon=id===14,lion=id===20,griffin=id===28;
 const [h]=shape[id];
 const [x,w,z,legWidth]=({5:[.262,.306,.649,.073],6:[.31,.327,.824,.103],7:[.631,.435,.774,.194],14:[.402,.38,.821,.149],20:[.452,.462,.752,.161],28:[.389,.409,.737,.119]})[id];
 const colour=griffin?0xb76931:coat,shade=dragon?0x78132a:mix(colour,ink,.528);
 const chest=fur(shade,colour);
 P(j,chest,[[0,-.046,-z*1.31,.028],[0,.007,-z*.998,x*.94],[0,.064,-z*.599,x*1.04],[0,.113,-z*.087,x*.845],[0,.14,z*.548,x*1.14],[0,.131,z*.861,x*.965],[0,.142,z*1.13,.052]],w/x,21,[0,1,0]);
 P(j,fur(mix(colour,ink,.35),coat),[[0,.079,z*.357,w*.921],[0,.191,z*.616,w*1.01],[0,.292,z*.758,w*.891],[0,shape[id][1]*.846,shape[id][2]*.94,w*.643],[0,shape[id][1],shape[id][2],.062]],.978,17);
 const chestpiece=J(j,0,.204,z*.724);
 if(lion||griffin){
  const plumes=fur(lion?0x762918:0xddc69f,lion?0xffa732:cream);
  for(let layer=0;layer<2;layer++)scallops(chestpiece,plumes,.102+layer*.097,x*(1.044+.061*layer),w*.805,16,.168+layer*.046,w*.319,layer?pale:bronze);
 }
 for(const k of [-1,1]){
  for(const front of [true,false]){
   const spread=tree?.104:lion?.086:dragon?.111:.035;
   const step=front?(wolf?.307*k:lion?.112*k:.074*k):wolf?-.251*k:-.041*k;
   const paint=griffin&&front?metal(0xb86624,0xfacc62):chest;
   leg(r,k,front,x*(tree?.859:.712),z*(front?.631:-.701),h,spread,step,legWidth*(front?1.031:.937),paint,stag?'hoof':tree?'stone':'paw');
  }
  if(dragon){
   for(let layer=0;layer<3;layer++)for(let i=0;i<8;i++){
    const z=.475-.152*i-.063*(layer%2),a=J(j,k*(.283+.049*layer-.058*cos(z*6)),.335-.098*layer,z);
    a.rotation.y=k*1.319;
    P(a,metal(0x781327,layer===0?0xffab29:0xe63418),[[.101,.039,.037,.023],[.051,.045,.086,.093],[0,-.011,.092,.068],[-.074,-.105,.056,.003]],.398);
   }
   for(let i=0;i<5;i++){
    const y=.361-.123*i;
    O(j,metal(0xc43913,0xffcb5a),k*.143,y,.866-.068*i,.217,.087,.08,k*.351);
   }
  }
  if(stag){
   for(let i=0;i<11;i++)O(j,cream,k*x*.997,.108+.063*cos(i*2.7),-.612+.045*i,.014,.026,.037,-.3,9,6);
   const mantle=J(j,k*.198,.264,-.06);
   vanes(mantle,k*.038,.016,.073,6,.366,.069,0x0b5749,0x9beb88,.97,k*2.28);
   pendant(r,mantle,k*.117,-.049,0,.394,0x68ffcf);
  }
  if(wolf){
   for(let i=0;i<4;i++){
    const len=.936+.072*i;
    P(j,fur(0x4b587c,0xc0cffa),[[k*.07,.251,.771-i*.079,.061],[k*.186,.398,.526-i*.118,.124],[k*.203,.487,.315-i*.126,.061],[k*.24,.578,.866-len*.769-i*.123,.002]],.813,10);
   }
   const sash=trail(r,j,[[k*.27,.268,.557],[k*.377,.384,.288],[k*.423,.257,-.066],[k*.539,.324,-.484],[k*.536,.461,-.843],[k*.611,.392,-1.194]],cloth(0x163154,0x3e9dea),.189,'Flag');
   sash.scale.x=1.04;
  }

 }
 if(tree){
  const dome=J(j,0,.251,-.119);
  O(dome,metal(0x12322a,0x47856c),0,0,0,.86,.599,.956,0,32,18);
  for(let l=0;l<2;l++){
   const n=l?7:11;
   for(let i=0;i<n;i++){
    const a=tau*(i+.5*l)/n,plate=J(dome,sin(a)*(l?.392:.661),l?.46:.229,cos(a)*(l?.441:.718));
    plate.rotation.set(l?.55:1.07,a,0,'YXZ');
    F(plate,metal(0x15312e,0x537543),[[-.144,.101],[-.017,.327],[.068,.283],[.129,.183],[.172,.081],[.177,.001]],6);
    const rim=Array.from({length:7},(_,q)=>[.281*sin(q*PI/3),.067,.281*cos(q*PI/3)]);
    L(plate,0xa9bf58,.014,rim);
    L(plate,0x947330,.008,rim.map(([x,y,z])=>[.698*x,y+.063,.698*z]));
    for(let d=0;d<3;d++){
     const a=2.094*d;
     P(plate,grad(0xb7b458,0x829e42),[[0,.172,0,.005],[.069*sin(a),.166,.069*cos(a),.038],[.149*sin(a),.132,.149*cos(a),.002]],.361,6,[0,1,0]);
    }
   }
  }
  for(const y of [-.118,-.034])B(dome,y<-.1?0x82612d:0xf3cb69,0,y,0,.87,.954,.042);
  // A windswept miniature pine rooted in the carapace.
  const pine=r.pine=J(dome,0,.457,-.213);
  P(pine,fur(0x462832,0xa05d31),[[0,0,0,.142],[.095,.197,0,.113],[-.152,.379,.014,.112],[-.09,.612,0,.074],[.153,.82,0,.04],[.198,.927,0,.005]],.85,13);
  for(let i=0;i<5;i++){
   const x=[-.384,.338,-.222,.143,.003][i],y=.455+.131*i,z=.163*cos(i*3.4);
   P(pine,grad(0x573021,0xb3764b),[[i<3?-.116:.037,y-.198,0,.05],[x*.741,y-.074,z,.036],[x,y,z,.018]],.919);
   for(let q=0;q<7;q++){
    const a=q*2.399;
    O(pine,fur(0x104745,i>2?0xa9e846:0x59ac52),x+.151*cos(a),y+.089*sin(q*.606),z+.146*sin(a),.177,.098,.161,0,10,7);
   }
   for(let b=0;b<(lod>=1?18:7);b++){
    const a=2.399*b,h=.196+.084*sin(b*5.123),f=x+h*cos(a),g=z+h*sin(a);
    P(pine,grad(0x235444,i>2?0xa9d636:0x81b742),[[f,y+.005,g,.017],[f+.021*cos(a),y+.081,g+.021*sin(a),.047],[f+.089*cos(a),y+.13+.03*sin(b),g+.089*sin(a),.002]],.663,5);
   }
   if(i<2)pendant(r,pine,x,y-.03,z,.225,0x8bef8f);
  }
  for(let n=0;n<11;n++){const a=(n-5)*.243;O(j,n===5?gold:0x542730,.567*sin(a),.129-.115*cos(a),.441+.441*cos(a),.089)}
 }else if(dragon){
  for(let i=0;i<9;i++){
   const y=.475+.134*cos(i*.391),z=.411-.169*i;
   P(j,grad(0x640e2b,0xff9833),[[0,y-.247,z,.102],[0,y-.026,z-.056,.114],[0,y+.142,z-.149,.042],[0,y+.202,z-.303,.001]],.517,10,[1,0,0]);
  }
  const tail=trail(r,j,[[0,.042,-.612,.217],[.013,.018,-.919,.183],[.159,.062,-1.22,.147],[.416,.277,-1.52,.109],[.488,.579,-1.638,.069],[.344,.826,-1.701,.041],[.177,.934,-1.752,.003]],fur(0x931833,0xfc4329),.876);
  const tip=r.flex.at(-1).nodes.at(-1);
  vanes(tip,0,0,0,5,.379,.067,0xee2a11,0xffc749,1.27,-1.197);
 }else if(!stag){
  const bush=wolf?.216:.085;
  trail(r,j,[[0,.053,-z*.733],[0,.016,-z*1.134,bush*.831],[.13,.18,-1.18,bush],[.091,.563,-1.376,bush*.93],[-.061,.913,-1.319,bush*.695],[-.158,1.037,-1.151,bush*.264],[-.219,1.076,-1.093,.001]].map(q=>q.length===3?[...q,bush*.686]:q),fur(shade,wolf?cream:colour),.947);
  if(!wolf)vanes(r.flex.at(-1).nodes.at(-1),0,0,0,7,.314,.098,0x78292a,0xfbc45d,1.777,-.93);
 }else O(j,fur(colour,cream),0,.185,-.783,.106,.167,.131);
 if(lion){
  const sun=J(r.head,0,.128,-.329);
  for(let i=0;i<25;i++){
   const a=tau*i/25,len=(i%2?.965:1.138)+.083*sin(i*4.317),lock=J(sun);lock.rotation.z=a;
   P(lock,fur(0x7d2010,i%2?0xf1791c:0xffae38),[[0,.261,0,.11],[.068,.532,.11,.177],[.139,.768,.071,.104],[.131,len,-.105,.001]],.938,11);
   if(i%2===0)L(lock,gold,.013,[[.014,.557,.297],[.079,.749,.197],[.13,len,-.105]]);
  }
 }
}
function bird(r){
 const {id,look:{coat,accent,dye,iris}}=r.D,j=r.body,owl=id===17;
 const w=owl?.453:.328;
 O(j,fur(dye,coat),0,-.013,0,w,.463,w*1.014,0,22,14);
 for(let i=0;i<3;i++)scallops(j,fur(i?accent:dye,cream),.173-i*.109,w*(1-.086*i),w*(1-.068*i),14,.186,w*.312,i===0?pale:accent);
 for(const k of [-1,1]){
  const h=J(j,k*.128,-.209,.033);r.talons.push(h);
  F(h,metal(0x9c5e1b,pale),[[-.32,.042,.043,.125],[-.273,.061,.055,.119],[-.158,.048,.045,.086],[-.032,.073],[.032,.072]],10);
  B(h,gold,0,-.179,.092,.057,.061,.017);
  for(let i=-1;i<=1;i++){
   const x=i*.076;
   const claw=J(h,0,-.27,.12);r.claws.push(claw);
   P(claw,grad(gold,ink),[[0,0,0,.064],[x*.719,-.017,.073,.049],[x,-.049,.167,.038],[x*1.195,-.098,.182,.027],[x*1.161,-.16,.114,.001]],.86,10);
  }
  vanes(j,k*.061,.161,-.11,6,owl?.591:.782,.086,dye,coat,1.094,k*2.554);
 }
 if(owl){
  // Concentric astronomical dial with moving hands, enamel moon and separate orbit.
  const orbit=J(j,0,.312,-.509);r.orbit=orbit;
  for(let i=0;i<3;i++)ring(orbit,i===1?bronze:gold,0,0,0,.907+i*.063,.907+i*.063,i===1?.018:.012,64);
  for(let i=0;i<32;i++){
   const a=tau*i/32,q=J(orbit,.974*sin(a),.974*cos(a),0);q.rotation.z=-a;
   if(i%4===0){
    G(q,gold,0,0,0,.084,.173);G(q,iris,0,0,.042,.043,.117);
   }else L(q,pale,.011,[[0,-.053,0],[0,.053,0]]);
  }
  const clock=J(j,0,-.747,.118);r.clock=clock;
  for(const n of [0,1,2])ring(clock,n===1?light(0x3e9d8b,iris):gold,0,0,0,.48+n*.123,.48+n*.123,.021);
  clock.rotation.x=PI*.5;
  for(let n=0;n<12;n++)G(clock,cream,.601*sin(n*PI/6),.601*cos(n*PI/6),0,.031,.067);
 }else{
  const quill=J(j,0,-.226,-.229);r.tails.push(quill);
  quill.rotation.x=1.054;
  for(let n=0;n<2;n++)vanes(quill,0,0,n*.04,11,1.124-.219*n,.11,n?dye:0x186587,n?0x76f9fa:cream,1.232,PI);
  for(const k of [-1,1]){
   const wing=r.wings[k>0?1:0];
   for(let i=0;i<5;i++){
    const y=.516-.149*i,x=k*(1.243-.094*i);
    const root=J(wing);r.quills.push(root);
    P(root,metal(0x146ba7,0xabfeff),[[k*.182,.016,0,.03],[k*.612,y*.386,-.113,.092],[x*.874,y*.809,-.15,.048],[x*1.176,y,-.183,.002]],.352);
   }
  }
 }
}
function bee(r){
 const j=r.body;
 const abdomen=J(j,0,-.113,-.035);r.abdomen=abdomen;
 F(abdomen,finish(2,(u,v)=>cos(u*20)>.091?mix(ink,0x743414,.286+.186*sin(v*PI*4)):mix(0xd8720b,pale,u)),[[-.524,.036],[-.413,.178],[-.327,.246],[-.162,.317],[.021,.312],[.21,.203],[.334,.064]],28);
 P(abdomen,metal(ink,gold),[[0,-.492,0,.081],[0,-.597,0,.048],[0,-.795,0,.001]],1);
 B(j,0xf5ab39,0,.149,0,.292,.283,.029);
 for(let k of [-1,1]){
  const g=J(r.head,k*.212,.243,.376);g.rotation.set(-.37,k*.45,0,'YXZ');
  O(g,ink,0,0,0,.191,.157,.109);
  O(g,gold,0,0,.021,.181,.144,.123);
  O(g,metal(0x364291,0x87ffff),0,0,.072,.149,.112,.114);
  O(g,cream,-.049,.011,.179,.048,.011,.009,.491);
  for(let i=0;i<3;i++){
   const leg=J(j,.191*k,.051-i*.112,0);r.insectLimbs.push(leg);
   P(leg,fur(ink,0x976131),[[0,0,0,.057],[k*.195,-.046,-i*.094,.049],[k*.265,-.162,-i*.121,.036],[k*.306,-.182,.126-i*.186,.02]],.901,10);
   O(leg,i===0?gold:ink,k*.297,-.165,.124-i*.173,.087,.075,.097);
  }
  const bracer=r.insectLimbs.at(-3);
  const lance=J(bracer,k*.316,-.159,.163);
  for(let i=0;i<3;i++){
   O(lance,i%2?steel:gold,0,0,.051*i,.109-i*.017,.099-i*.013,.054);
  }
  P(lance,light(0xff9200,0xfffcab),[[0,0,.126,.069],[0,0,.22,.038],[0,0,.472,.001]],.948,7,[0,1,0]);
  if(k===1)r.strike=J(lance,0,0,.458);
 }
}
function fins(j,k,base,shade,radius){
 const q=J(j,...base);q.scale.setScalar(radius);
 const rays=[];
 for(let n=0;n<7;n++){
  const a=.375+n*.211,len=.614+.165*cos(n*.956);
  const x=k*sin(a)*len,y=cos(a)*len;
  const path=[[0,0,0],[x*.357,y*.423,.048],[x*.731,y*.611,.037],[x,y,-.057]];
  L(q,n===0?gold:cream,.01,path);
  rays.push(path);
 }
 patch(q,finish(0,(v,u)=>mix(shade,0xacf6ff,.28+.449*sin(v*7)+.206*u)),rays,(...q)=>q);
 return q;
}
function aquatic(r){
 const {id,look:{coat,accent,iris}}=r.D,j=r.body;
 const seal=id===36,paint=fur(seal?0x345385:0x096198,coat);
 if(seal){
  F(j,paint,[[-.468,.218,.44,-.149],[-.434,.479,.827,-.194],[-.339,.61,.787,-.16],[-.148,.613,.737,-.137],
   [.072,.538,.587,.019],[.287,.469,.476,.106],[.524,.399,.381,.202],[.77,.321,.299,.294],[.977,.14,.169,.278]],28);
  O(j,fur(0xb7d4ee,cream),0,.068,.406,.379,.472,.163,0,22,13);
  for(let l=0;l<2;l++)scallops(j,fur(0x759ac3,0xf3ffff),.61-l*.118,.435+.061*l,.537,19,.287,.113,0x9be2fc);
  const keel=J(j,0,-.246,-.591);
  r.tails.push(keel);
  P(keel,paint,[[0,0,0,.376],[.091,-.021,-.389,.217],[.287,.056,-.614,.147],[.381,.207,-.759,.091]],.63,16,[0,1,0]);
  for(let k of [-1,1]){
   const fin=J(keel,.38,.187,-.749);r.quills.push(fin);
   vanes(fin,0,0,0,6,.623,.091,0x286394,0xd7faff,.73,.279+k*.641);
   const shoulder=J(j,.331*k,.367,.153);r.flippers.push(shoulder);
   P(shoulder,paint,[[0,0,0,.213],[k*.174,-.119,.089,.224],[k*.33,-.286,.124,.181],[k*.48,-.369,.167,.09],[k*.571,-.469,.212,.013]],.628,14);
   for(let i=0;i<4;i++){
    const ice=J(shoulder,k*(.074+.092*i),.12-.071*i,-.107);
    ice.rotation.z=-k*(.444+.192*i);
    G(ice,metal(0x0753ad,0x95fbff),0,.126,0,.139,.435-i*.044);
    G(ice,light(0x62deff,white),0,.15,.062,.047,.236-i*.02);
   }
   for(let i=0;i<3;i++){
    const digit=J(shoulder,k*.369,-.311,.121+.044*i);r.claws.push(digit);
    P(digit,fur(0x3760af,0xadf6ff),[[0,0,0,.068],[k*.114,-.099,.028,.052],[k*(.193+.036*i),-.236+.05*i,.039,.005]],.692);
   }
   for(let i=0;i<7;i++)O(j,0x577bbc,k*(.426+.069*cos(i)),.08-.046*i,-.317+.053*i,.027,.054,.048,.439);
  }
  for(let i=0;i<6;i++)G(j,metal(0x165ca2,0xbcf3ff),0,.671-.122*i,-.249-.157*i,.196,.411);
 }else{
  // Continuous S-shaped river spirit, including a weighted fork at the tail.
  const body=J(j);
  const rows=[[-.919,.016,.02,-.26,.961],[-.815,.088,.096,-.227,.866],[-.685,.129,.124,-.151,.673],
   [-.579,.164,.158,-.161,.337],[-.498,.231,.201,-.112,.016],[-.257,.246,.197,-.037,-.183],
   [.016,.17,.176,.022,-.078],[.247,.221,.209,.029],[.412,.231,.181,.024],[.644,.117,.114,.048]];
  F(body,finish(1,(v,u)=>mix(0x135cb8,coat,.103+.865*v+.139*sin(u*PI*15+v*45))),rows,28);
  flex(r,body,'River',[[0,-.2,0],[.088,-.477,-.12],[.513,-.622,-.178],[.927,-.87,-.236]],(x,y)=>Math.max(0,-y*4.6));
  const tail=r.flex.at(-1).nodes.at(-1);
  for(const k of [-1,1]){const fin=fins(tail,k,[0,0,0],accent,.741);fin.rotation.z=k>0?.123:-.914}
  for(let i=0;i<5;i++){
   const a=.744+i*.101;
   const scale=J(j,.141*sin(i*1.754),.308-.084*i,.164);scale.rotation.z=.333*cos(a);
   G(scale,0x6ab4d6,0,0,0,.074,.119);
  }
  for(let k of [-1,1]){
   const arm=J(j,k*.127,.326,.032);r.flippers.push(arm);
   fins(arm,k,[0,0,0],0x2070cc,.74);
   const star=J(j,k*.517,.201,.361);r.orbs.push(star);
   O(star,light(0x049fe3,0xeaffff),0,0,0,.104);
   ring(star,gold,0,0,0,.149,.149,.01,24);
   for(let i=0;i<5;i++)O(star,cream,.171*sin(i*1.257),.171*cos(i*1.257),0,.014);
  }
  r.strike=r.orbs[1];
 }
}
// The articulated fingers of the fans each carry their own section of the print.
function fan(r,hand,k){
 const hub=J(hand,0,-.085,.079);
 r.fans.push(hub);
 const ray=(a,d,z)=>[d*sin(a),d*cos(a),z];
 for(let i=0;i<=12;i++){
  const q=J(hub);r.ribs.push(q);
  const a=.192*k;
  if(i<12){
   const paper=[.171,.184,.226,.337,.451,.474,.496].map((d,l)=>[ray(0,d,0),ray(.5*a,d,.029),ray(a,d,0)]);
   patch(q,finish(0,(u,v)=>u<.21||u>.875?gold:u>.66?0xdb183e:mix(0xffede5,0xf6a7a5,v)),paper,(...p)=>p);
   if(i%3===0)for(let f=0;f<5;f++)O(q,0xdc1a36,.028*k+.017*sin(f*1.257),.292+.017*cos(f*1.257),.034,.012,.014,.006);
  }
  L(q,i===12||i===0?gold:bronze,.008,[[0,0,0],[0,.49,0]]);
 }
 clasp(hub,0,0,.022,.044,0xf21e46);
 pendant(r,hub,0,0,0,.213,0xf93952);
}
function scythe(r,hand){
 const q=r.tool=J(hand,0,-.094,.115);
 F(q,metal(ink,0x684d8b),[[-.966,.008],[-.743,.044],[-.687,.032],[.739,.027],[.919,.078],[1.04,.002]],12);
 for(let i=0;i<11;i++)B(q,i%2?gold:0x9d40eb,0,i<5?-.719+.044*i:.498+.061*(i-5),0,.042,.042,.011);
 const edge=[[.26,.634,-.02,.002],[.171,.816,0,.063],[0,.891,0,.104],[-.273,.902,.012,.128],[-.55,.823,.019,.113],[-.812,.663,.024,.094],[-.974,.452,.036,.059],[-1.056,.194,.044,.001]];
 P(q,metal(0x26143f,0x9e68db),edge,.382,11);
 L(q,0xedc4ff,.017,edge.map(([x,y,z,w],i)=>[x+w*(i/6),y-w*.819,z+.021]));
 for(const k of [-1,1])clasp(q,0,.852,k*.029,.135,0xb354ec);
 r.strike=J(q,-1.056,.194,.044);
}
function hammer(r,hand){
 const q=r.tool=J(hand,0,-.084,.034);
 F(q,grad(0x47202d,0xaf5d2c),[[-.471,.012],[-.39,.082],[-.303,.046],[.576,.048],[.745,.106],[.965,.05]],12);
 for(let i=0;i<16;i++)B(q,i%4?ink:gold,0,-.318+i*.047,0,.056,.056,.014);
 const block=J(q,0,.727,0);block.rotation.x=PI*.5;
 F(block,metal(ink,0x5d4152),[[-.502,.152],[-.45,.307],[-.369,.32],[-.302,.253],[0,.242],[.228,.249],[.283,.329],[.389,.334],[.434,.283]],8);
 for(const k of [-1,1]){
  const face=J(block,0,k*.423,0);face.rotation.x=-k*PI/2;
  for(let i=0;i<3;i++)ring(face,[gold,0xff4617,bronze][i],0,0,.014+i*.014,.28-i*.049,.28-i*.049,.021,8);
  G(face,0xff4b1f,0,0,.063,.133,.188);
  for(let i=0;i<3;i++)B(block,i===1?0xff4711:gold,0,k*(.224+i*.043),0,.303,.303,.018);
  clasp(q,k*.156,.738,.275,.093,0xff6922);
 }
 r.strike=J(q,0,.727,.445);
}
function brawler(r){
 const {id,look:{coat,accent,dye,iris}}=r.D,j=r.body,boar=id===55;
 const w=boar?.576:.377,f=fur(boar?0x241733:0xc9511c,coat);
 F(j,boar?metal(ink,0x574255):f,[[-.156,.128],[-.034,w*.768,w*.733],[.113,w*.86,w*.69],[.364,w*1.003,w*.764,.026],[.564,w*1.126,w*.862,.031],[.738,w*.89,w*.714],[.876,w*.227]],24);
 const belt=J(j,0,.087,.024);
 for(let i=0;i<3;i++)B(belt,i===1?dye:gold,0,-.091+.081*i,0,w*.886,w*.731,i===1?.086:.028);
 clasp(belt,0,.002,w*.758,.113,iris);
 for(const k of [-1,1]){
  leg(r,k,true,boar?.278:.183,0,r.height,boar?.09:.169,boar?.041*k:.232*k,boar?.201:.15,boar?metal(ink,steel):fur(0xb15b28,0xffc763),boar?'stone':'silk');
  if(boar){
   for(let i=0;i<3;i++){
    const plate=J(j,k*(.194+i*.061),.31+.122*i,.269);plate.rotation.z=k*.417;
    O(plate,metal(0x241427,0x826267),0,0,0,.272,.167,.164);
    L(plate,i===2?gold:0xf24014,.017,[[-.221,-.066,.07],[0,-.099,.14],[.234,-.048,.074]]);
   }
  }else{
   O(j,fur(0xcd5b18,0xffebad),k*.156,.517,.229,.211,.152,.125,k*.076,20,12);
   for(let i=0;i<3;i++)O(j,fur(0xc15a17,0xffeba3),k*.089,.203+.093*i,.257,.122,.083,.073);
   for(let i=0;i<3;i++)P(j,accent,[[k*.383,.535+i*.055,.102,.018],[k*.309,.53+i*.05,.277,.04],[k*(.139+.04*i),.469+i*.043,.362,.002]],.353);
   trail(r,belt,[[k*.233,.02,-.159,.061],[k*.371,-.123,-.309,.119],[k*.508,-.152,-.463,.123],[k*.614,.018,-.671,.095],[k*.783,.075,-.924,.027]],cloth(0x6d0524,0xe73928),.162,'Flag');
  }
  const upper=J(j,k*w,.604,.044),elbow=J(upper,0,-.391,0),fist=J(elbow,0,-.371,0);
  r.arms.push(upper);r.hands.push(elbow);r.palms.push(fist);
  O(upper,f,0,-.159,0,.199,.342,.193,0,20,14);
  if(boar&&k===-1){
   const pad=J(upper,0,.093,0);
   F(pad,metal(0x291e34,0x8c4f45),[[-.258,.312],[-.195,.352],[.019,.328],[.169,.272],[.219,.133],[.226,.012]],10);
   B(pad,gold,0,-.204,0,.356,.356,.036);
   for(let i=0;i<7;i++){
    const a=PI*2*i/7;
    P(pad,metal(0xb34322,cream),[[.201*sin(a),.018,.201*cos(a),.081],[.281*sin(a),.157,.281*cos(a),.074],[.448*sin(a),.416,.448*cos(a),.002]],.968);
   }
   clasp(pad,0,-.052,.343,.142,0xff3312);
  }else for(let i=0;i<3;i++)B(upper,boar?gold:accent,0,-.05-.088*i,0,.191,.188,.021,k*.171);
  F(elbow,boar?metal(ink,0x743c41):cloth(0x905837,cream),[[-.38,.118],[-.311,.164],[-.123,.192],[-.016,.139],[.084,.06]],15);
  for(let i=0;i<6;i++)B(elbow,i<2?dye:i===2?gold:boar?bronze:0xfbdeaa,0,-.338+i*.049,0,.166+.006*i,.166+.006*i,.019,k*.079);
  O(fist,f,0,-.057,0,.184,.186,.166);
  for(let i=0;i<4;i++){
   const x=(i-1.5)*.084;
   O(fist,boar?steel:f,x,-.152,.061,.071,.104,.118);
   if(!boar)P(fist,grad(0x6a3930,cream),[[x,-.197,.084,.037],[x,-.233,.131,.025],[x,-.244,.189,.001]],.86);
  }
  O(fist,boar?steel:f,-k*.126,-.038,.108,.089,.111,.094);
  if(k===1){if(boar)hammer(r,fist);else r.strike=J(fist,0,-.248,.122)}
 }
 if(!boar){
  for(let i=0;i<21;i++){
   const a=tau*i/21,x=sin(a),z=cos(a);
   O(j,i===0?gold:0x41172d,x*.421,.734-.251*z,z*.38,.055);
  }
  const tail=trail(r,j,[[0,-.063,-.194,.062],[.252,-.232,-.534,.076],[.624,-.398,-.558,.082],[.957,-.221,-.52,.083],[1.087,.151,-.449,.081],[.959,.442,-.361,.07],[.811,.378,-.338,.017]],finish(2,t=>sin(t*57)>.56?accent:coat),1);
  tail.rotation.y=.126;
 }
}
function ritual(r){
 const {id,look:{coat,accent,dye,iris}}=r.D,j=r.body;
 const fox=id===54,moth=id===40;
 const fabric=cloth(fox?0xa81032:moth?0x4c2474:0x100c27,fox?0xffead3:moth?0xf9a8ff:0x563682);
 F(j,fabric,[[-.356,.317,.243],[-.213,.302,.216],[-.119,.244,.191],[.032,.164,.149],[.177,.199,.166],[.376,.267,.201],[.504,.239,.181],[.689,.12]],23);
 if(fox){
  for(let i=-2;i<=2;i++){
   const k=i===0?0:Math.sign(i),h=1.86-Math.abs(i)*.391,d=k*(.513+.253*Math.abs(i));
   const tail=trail(r,j,[[k*.078,-.228,-.177,.13],[d*.366,-.361,-.463,.193],[d*.793,-.314+.129*h,-.547,.252],[d*1.058,-.196+.339*h,-.628,.312],[d*1.083,-.18+.61*h,-.683,.235],[d*.831,-.085+.774*h,-.707,.119],[d*.887,h-.174,-.664,.001]],finish(2,t=>t>.803?mix(0xd91e3b,0xffa059,(t-.803)*5):mix(0xfb9786,0xfff8ea,t*1.4)),.883);
   tail.rotation.y=-k*.139;
  }
  F(j,finish(0,(t,v)=>mix(0x9c0629,0xf62647,t*.66+.286*cos(v*PI*24))),[[-.961,.514,.427],[-.924,.53,.42],[-.744,.438,.379],[-.333,.298,.264],[-.141,.267,.23]],36);
  for(let i=0;i<3;i++)B(j,i?gold:cream,0,-.941+i*.039,0,.526-i*.021,.419-i*.012,.014);
  for(let k of [-1,1]){
   P(j,cloth(0xe4b486,white),[[k*.109,.673,0,.085],[k*.127,.471,.173,.085],[-k*.133,.104,.177,.084],[-k*.206,-.228,.187,.041]],.348);
   for(let i=0;i<4;i++)G(j,cream,k*(.042+i*.094),-.817+i*.069,.391-.032*i,.027,.039);
  }
  r.strike=J(j,0,.257,.551);
 }else{
  for(let i=0;i<13;i++){
   const a=tau*i/13,x=sin(a),z=cos(a),len=.735-.196*z+.148*sin(i*7.7);
   trail(r,j,[[x*.149,.176,z*.141,.041],[x*.246,-.098,z*.2,.118],[x*.307,-.268,z*.259,.113],[x*.384,-len*.719,z*.309-.143,.076],[x*.521,-len,z*.367-.411,.003]],i%3===0?cloth(dye,iris):fabric,.391,'Flag');
  }
  if(moth){
   for(let k of [-1,1])pendant(r,j,k*.174,-.072,.152,.482,iris);
   scallops(j,fur(0xc87cdf,cream),.48,.243,.208,19,.17,.065);
  }else{
   const hood=J(r.head,0,.064,-.075);
   O(hood,fabric,0,0,-.109,.649,.629,.527);
   ring(hood,gold,0,0,.153,.573,.544,.017);
   P(hood,fabric,[[0,.331,-.131,.427],[0,.548,-.222,.242],[-.059,.764,-.391,.163],[-.261,.822,-.511,.089],[-.414,.694,-.654,.001]],.931);
   scallops(j,metal(ink,0x775292),.571,.368,.242,16,.39,.122);
  }
 }
 for(let i=0;i<5;i++)B(j,i===2?ink:i%2?dye:gold,0,-.007+.041*i,0,.214,.178,.028);
 clasp(j,0,.086,.2,.079,iris);
 for(let k of [-1,1]){
  const arm=J(j,k*.202,.444,0),elbow=J(arm,0,-.294,0),hand=J(elbow,0,-.327,0);
  r.arms.push(arm);r.hands.push(elbow);r.palms.push(hand);
  F(arm,fabric,[[-.328,.064],[-.234,.107],[-.04,.121],[.089,.084],[.132,.001]],13);
  F(elbow,fabric,[[-.324,fox?.21:moth?.083:.159],[-.214,fox?.179:.11],[-.026,.108],[.086,.041]],16);
  for(let s=0;s<2;s++)B(elbow,s?dye:gold,0,-.317+.043*s,0,fox?.201:moth?.093:.151,fox?.201:moth?.093:.151,.017);
  O(hand,fur(dye,coat),0,-.047,.018,.087,.113,.087);
  for(let i=0;i<3;i++)O(hand,coat,k*(i-1)*.041,-.137,.034,.027,.059,.028);
  if(fox)fan(r,hand,k);
  else if(!moth&&k===1)scythe(r,hand);
  else{
   const flame=J(hand,0,-.261,.121);r.orbs.push(flame);
   for(let i=0;i<5;i++){
    const a=1.257*i;
    P(flame,light(dye,iris),[[0,-.079,0,.061],[.083*cos(a),.038,.083*sin(a),.062],[.063*cos(a+.36),.138,.061*sin(a+.36),.036],[.022,.239+.056*sin(i*3),0,.001]],.64);
   }
   O(flame,0xffe6ff,0,0,.013,.087);
   if(moth)r.strike=flame;
  }
 }
}
export function sculptSpecies(r,lod){
 const {D:{id},waist,body:j,head:h}=r;
 const [height,y,z,size,w]=shape[id];
 Object.assign(r,{wild:true,detail:lod,claws:[],quills:[],feet:[],weapons:[],palms:[],mantle:[],limbs:[],talons:[],insectLimbs:[],flippers:[],orbs:[],fans:[],ribs:[],height});
 waist.position.set(0,height,0);h.position.set(0,y,z);h.scale.set(size*w,size,size);
 r.restHead=h.position.clone();
 portraitSculpt(r,lod);ornaments(r,lod);
 for(const wing of r.wings){
  const [up,back,scale]=({4:[.208,-.079,1.067],17:[.146,-.119,.858],28:[.371,-.12,1.14],33:[.556,-.137,.955],14:[.376,-.193,1.29],22:[.118,-.183,1.08],40:[.377,-.119,1.369]})[id];
  wing.position.y=up;wing.position.z=back;wing.scale.setScalar(scale);
 }
 if([5,6,7,14,20,28].includes(id))beast(r,lod);
 else if(id===4||id===17)bird(r);
 else if(id===22)bee(r);
 else if(id===36||id===51)aquatic(r);
 else if(id===45||id===55)brawler(r);
 else ritual(r);
 insignia(r,lod);
 if(id===4)r.strike=J(r.claws[4],0,-.126,.165);
 if(id===14)r.strike=J(h,0,-.166,.937);
 if(id===28)r.strike=J(r.talons[1],0,-.053,.31);
 if(id===36)r.strike=J(r.claws[4],.232,-.146,.039);

 r.strike??=J(h,0,-.118,.645);
 r.target=J(h,0,-.143,.494);
 // A low strike meets the breastplate rather than the face.
 const chestZ=({5:.782,6:.939,14:.831,20:1.034,33:.209,36:.619,40:.211,54:.247,55:.398})[id]??.357;
 r.chest=J(j,0,id===20?.201:id===36?.442:id===55?.626:.312,chestZ);
 if(id===5||id===6)r.lower=J(r.limbs[2].hip,0,-.331,.119);
 if(id===33||id===54)r.lower=J(j,0,-.662,.292);
 if(id===22)r.target.position.y=.35;
 for(const o of [...r.tails,...r.orbs])o.userData.home={pos:o.position.clone(),rot:o.rotation.clone()};
}

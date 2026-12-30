import {ornament} from './ornaments.mjs';
import {frameFor,profiles} from './cast.mjs';
import {sculptSpecies} from './bestiary.mjs';
import shadows from './art/costume-shading.mjs';
function costumeShadows(root,id,lod){
 if(!shadows[id]?.[lod+1])return;
 const samples=atob(shadows[id][lod+1]);
 let n=0;
 root.traverse(o=>{if(o.name==='cel')n+=o.geometry.attributes.color.count});
 if(n!==samples.length)return;
 let index=0;
 root.traverse(o=>{
  if(o.name!=='cel')return;
  const c=o.geometry.attributes.color.array;
  for(let i=0;i<c.length;i+=3){
   // A warmer skylight fill keeps white fur and the pale side of
   // cloth folds readable against the sunlit court.
   const albedo=Math.max(c[i],c[i+1],c[i+2]);
   const shade=samples.charCodeAt(index++)/255*(1-.29*albedo);
   if(o.geometry.attributes.uv?.getX(i/3)===-3)continue;
   c[i]*=1-.59*shade;
   c[i+1]*=1-.65*shade;
   c[i+2]*=1-.46*shade;
  }
 });
}
import {attachWeights} from './drape.mjs';
import {dressLeads} from './atelier.mjs';
import {T,joint as J,bake,form as F,oval as O,plume as P,thread as L,band as B,gem as G,patch,mix,meshDetail} from './sculpt.mjs';
export {T};
const snow=0xfff7fa,obsidian=0x17142a,steel=0x353351,gold=0xffbe53,shine=0xffeda2,red=0xe92649,ink=0x160f25,ivory=0xffecd4;
const coats='fffbff 995134 fff7f2 585373 f7f1ff bc7350 758ec8 289d8d f3d8ba 298f90 858096 fff3f1 c66439 574579 d32f37 ff95d0 854453 fdfaff faac38 473465 e79a42 272c4e ffd951 c84720 a33941 76678c a2a1c9 f7b262 f6edff bd79ce e0f0ff a26b4c fff3da 22244f ff802c fff4fa b7dfff 3c3650 f5bf72 ff572a ddacef 85e3dd ff442b 218baa fff1cc f6b935 64688e 242035 f7fff9 e9f4ff 281738 aae5ff 835339 7b78a0 ffffff 412939'.split(' ').map(x=>parseInt(x,16));
const trims='e82d3e 252046 129879 2258d3 34578d d93c37 3364c6 196853 f59119 167697 f5b41a cf76b8 17855e 9450ee d02431 368dde a02e35 1a936d edac40 7845bd e07926 294daa e18f07 179b7b c32b36 905bcb 5557a4 e09a25 3546ad 6554b7 459aa2 a14224 e99813 3747ac c33126 f46d9b 336ac2 ff9732 986032 fa4926 8444bd 107e7c b42128 077ba3 b22444 e98f0c 383480 711697 257f65 6371ed 821bd0 5ba9fd 773c33 4247bc cf1642 c0251d'.split(' ').map(x=>parseInt(x,16));
function spec(b){
 let {id,species:s}=b,f=coats[id],a=trims[id],is=(...names)=>names.includes(s);
 let fox=is('fox','fennec'),wolf=is('dog','wolf'),panda=is('bear')&&id!==1,rbt=is('rabbit'),bird=is('bird','griffin','penguin','owl','phoenix','raven'),dragon=is('dragon'),kitty=is('tiger','panther','lion','lynx','cat'),big=is('bear','gorilla','lion','rhino','boar','turtle'),small=is('hamster','mouse','squirrel','bee','frog','axolotl'),mystic=fox||is('unicorn','deer','moth','axolotl','redpanda'),round=is('mouse','bear','hamster','seal','redpanda','gorilla','lion');
 let hair=panda?obsidian:is('lion','hedgehog','tiger','griffin','wolf','lynx','bird','redpanda','owl','fox','deer','unicorn','phoenix')?mix(f,0xfff2ea,.35):mix(f,0xffffff,.07);
 let cheek=is('panther','cat','gorilla','bat','raven')?mix(f,0x9592aa,.25):dragon?0xffdbac:mix(f,0xfff6f0,.81);
 let iris=id===1||id===0||panda||kitty||bird?0xffa724:fox?0xff3049:wolf?0x4abaff:rbt?0xe51079:b.e.color;
 return {b,id,frame:frameFor(id),face:profiles[id]?.face??id,look:profiles[id],s,f,a,hair,cheek,fox,wolf,panda,rbt,bird,dragon,kitty,big,small,mystic,round,iris,is};
}
function features(r,D){
 const {head:h}=r,{f,a,cheek,hair,fox,wolf,panda,rbt,bird,dragon,kitty,big,small,s,is,iris,id}=D;
 // Non-spherical cranium: broad temples, short bridge, cheekbones and a tapered jaw.
 F(h,f,[[-.405,.01,.01,.135],[-.385,.186,.21,.115],[-.282,.367,.346,.065],[-.16,.486,.424,.012],[.035,.518,.45,-.005],[.205,.495,.414,-.027],[.353,.398,.36,-.036],[.458,.249,.227,-.055],[.494,.01,.01,-.076]],28);
 const long=fox||wolf||dragon||is('deer','unicorn','goat','rhino','fennec'),muzzle=long?.68:big?.60:.514;
 if(bird){
  let c=is('raven')?0x565473:0xffae24;
  P(h,c,[[0,-.116,.33,.138],[0,-.132,.455,.14],[0,-.17,.584,.095],[0,-.205,.651,.046],[0,-.31,.658,.003]],.88,11,[0,1,0]);
  P(h,mix(c,0x46080d,.42),[[0,-.21,.362,.105],[0,-.24,.5,.067],[0,-.239,.614,.006]],.5,10,[0,1,0]);
 }else if(!is('octopus','bee')){
  let c=is('boar')?0xff997a:cheek;
  P(h,c,[[0,-.242,.192,.241],[0,-.234,.341,.234],[0,-.237,muzzle-.055,long?.114:.152],[0,-.21,muzzle,.049]],.64,16,[0,1,0]);
  if(long)P(h,f,[[0,-.062,.375,.148],[0,-.108,.462,.119],[0,-.151,muzzle-.014,.04]],.59,12,[0,1,0]);
  if(!is('frog','turtle','axolotl','dragon','rhino'))O(h,is('rabbit','mouse','hamster')?0xa03253:ink,0,-.181,muzzle-.003,big?.088:.057,big?.061:.034,.04);
  for(let k of [-1,1]){
   P(h,ink,[[0,-.28,muzzle-.012,.009],[k*.049,-.292,muzzle-.027,.011],[k*.108,-.263,muzzle-.064,.002]],.76,5);
   if(is('boar'))P(h,ivory,[[k*.195,-.32,.42,.071],[k*.226,-.202,.511,.047],[k*.253,-.076,.55,.002]]);
   if(dragon)O(h,ink,k*.054,-.168,muzzle-.039,.015,.022,.018);
  }
  if(is('rhino'))P(h,ivory,[[0,-.13,.54,.129],[0,.006,.598,.096],[0,.131,.653,.054],[0,.26,.634,0]]);
 }
 for(let k of [-1,1]){
  // Eyes follow the curve of the face. Both lids and iris blink at a common hinge.
  const e=J(h,k*.208,-.024,panda?.393:.369);e.rotation.y=k*.486;e.rotation.z=k*(big?.12:small||rbt?.08:fox?.346:.221);e.userData.fine=true;
  const eye=J(e);eye.userData.fine=true;r.eyes.push(eye);
  if(panda||is('raccoon','redpanda','owl','penguin','frog'))O(e,panda||s==='raccoon'?ink:cheek,k*.025,-.002,-.018,.217,.166,.054,-k*.56);
  let w=[.152,.129,.149,.154][id]??(big?.133:small?.179:.16);
  let ht=[.053,.052,.095,.068][id]??(fox?.056:small||rbt?.112:big?.068:.081);
  // Almond-shaped eye paint, upper ink line and jewel iris.
  function almond(c,w,t,z,skew=0){const pts=Array.from({length:11},(_,i)=>{let x=i/5-1;return [x*w,Math.pow(Math.max(0,1-x*x),.78)*t,skew*x*k]});
   patch(eye,c,[-1,0,1].map(q=>pts.map(([x,v,sl])=>[x,q*v+sl,z+(1-q*q)*.012-.08*x*x])),(...p)=>p)}
  almond(ink,w+.022,ht+.023,.066,.007);almond(0xfff4e3,w,ht,.073);
  const x=-k*.008,iw=id<4?Math.min(ht*1.1,.084):Math.min(ht*.78,.072);
  O(eye,ink,x,0,.086,iw+.015,ht*1.03,.016);
  O(eye,id<4?u=>mix(iris,ink,.87*u*u):iris,x,-.006,.095,iw,ht*.92,.012);
  O(eye,ink,x,.004,.106,iw*.56,ht*.76,.009);
  O(eye,snow,x-.021,ht*.38,.116,.018,.02,.008);
  O(eye,shine,x+.019,-ht*.56,.115,.011,.01,.004);
  P(eye,ink,[[k*.036,ht+.006,.065,.016],[k*.129,ht*.74,.053,.025],[k*.211,ht*.98,.001,0]],.5);
  P(h,fox?red:(bird?hair:mix(f,ink,.65)),[[k*.073,small||rbt?.136:.069,.444,.005],[k*.15,small||rbt?.178:.125,.426,.022],[k*.306,.18,.333,.027],[k*.458,.23,.162,0]],.61);
  if(fox||kitty||wolf||is('redpanda','raccoon','deer','dragon','bird','griffin','phoenix','hedgehog','owl','goat','raven')){
   for(let q=0;q<3;q++){let y=-.208+q*.101;
    P(h,q===0?cheek:q===1?f:hair,[[k*.265,y,.096,.073],[k*.399,y,.105,.14],[k*.511,y+.009,.064,.092],[k*(.61+q*.029),y+.061+q*.032,-.023,.024],[k*(.64+q*.031),y+.106+q*.037,-.056,0]],1.2)}
  }
  if((fox&&id!==0)||kitty||is('redpanda','wolf')){
   for(let q=0;q<2;q++)P(h,fox?a:kitty?obsidian:cheek,[[k*.263,-.17-q*.048,.368,.001],[k*.347,-.135-q*.048,.341,.018],[k*.432,-.082-q*.045,.266,.003]],.55,6)
  }
  if(is('lynx','tiger','lion'))for(let q=0;q<3;q++)P(h,ink,[[k*(.04+q*.074),.206-q*.026,.392-q*.016,.001],[k*(.108+q*.084),.323,.319-q*.018,.033],[k*(.13+q*.089),.365,.254-q*.034,.005]]);
 }
 if(fox||is('cat','deer','unicorn','panther')){
  G(h,fox||is('cat')?red:gold,0,.233,.387,.058,.107);G(h,shine,0,.24,.424,.019,.042);
  for(let k of [-1,1])P(h,fox?red:gold,[[0,.106,.445,.002],[k*.09,.235,.391,.023],[k*.216,.328,.271,.006]],.53);
 }
}
function silhouette(r,D){
 const h=r.head,{is,s,f,a,hair,cheek,fox,wolf,rbt,panda,bird,dragon,round,id,b}=D;
 for(let k of [-1,1]){
  let e=J(h,k*.31,panda?.138:.237,-.059);r.ears.push(e);
  if(rbt){
   F(e,f,[[-.1,.07,.07],[.28,.124,.082],[.62,.133,.071],[.807,.092,.057],[.914,.003,.004]],12);
   F(e,0xce4278,[[.048,.008,.01,.072],[.38,.074,.021,.076],[.643,.083,.013,.067],[.851,.003,.008,.032]],12);
   e.rotation.z=-k*.18;
  }else if(round&&!is('seal')){O(e,panda?ink:f,k*.09,.122,0,.185,.183,.107);O(e,panda?steel:0xe68385,k*.09,.122,.069,.131,.128,.05)}
  else if(!bird&&!is('octopus','axolotl','bee','moth','frog','turtle','hedgehog')){
   let height=is('fennec')?.77:fox||is('lynx','bat')?.628:is('deer','goat','rhino','boar','unicorn')?.345:.49;
   e.scale.y=height/.55;e.rotation.z=-k*(is('deer','goat','rhino','boar')?1.06:.297);
   F(e,f,[[-.10,.195,.11],[.06,.185,.152],[.267,.128,.099,-.025],[.43,.063,.05,-.027],[.573,0,0,.022]],14);
   F(e,fox||rbt?0xbd2548:mix(f,ink,.76),[[-.016,.12,.02,.14],[.099,.147,.029,.127],[.277,.102,.018,.063],[.481,.027,.009,.017],[.557,0,0,.022]],12);
   P(e,fox?0xff8a91:0xe694a0,[[-k*.073,.054,.148,.019],[k*.004,.097,.161,.082],[k*.016,.256,.092,.058],[0,.476,.028,0]],.25);
   for(let q=0;q<3;q++)P(e,cheek,[[k*(q-1)*.063,-.02,.16,.044],[k*(q-1)*.054,.058,.19,.038],[k*(q-1)*.042,.174-q*.026,.154,0]],.8,7);
   if(is('lynx'))P(e,ink,[[0,.41,0,.053],[.035*k,.58,0,.029],[.035*k,.78,0,0]]);
  }
  if(is('bee','moth')){P(e,ink,[[0,0,0,.034],[0,.26,.031,.023],[k*.23,.49,.044,.015]]);O(e,a,k*.23,.49,.044,.061,.096,.069,-k*.56)}
  if(is('axolotl'))for(let q=0;q<3;q++)P(e,f,[[0,-.32,0,.054],[.196*k,-.284,0,.066],[k*.33,-.29+q*.15,0,.079],[k*.48,-.4+q*.25,-.032,0]]);
  if(is('goat','deer','dragon')||id===50){
   const c=dragon||is('deer')?gold:mix(a,ivory,.27);
   if(is('goat'))P(h,c,[[.28*k,.27,0,.122],[.443*k,.478,.02,.132],[.641*k,.402,.066,.114],[.717*k,.186,.104,.082],[.602*k,.081,.167,.051],[.525*k,.164,.198,.002]]);
   else{P(h,c,[[.23*k,.282,.028,.093],[.311*k,.491,.024,.062],[.489*k,.641,-.038,.052],[.574*k,.811,-.084,0]]);
    if(!dragon)P(h,c,[[.387*k,.558,-.018,.054],[.348*k,.74,-.028,.03],[.393*k,.885,-.026,0]])}
  }
 }
 if(is('unicorn')){P(h,gold,[[0,.281,.306,.092],[0,.515,.401,.068],[0,.884,.575,.002]],1,7);G(h,a,0,.341,.411,.059)}
 if(panda||is('frog','octopus')){
  let cap=J(h,0,.377,0);cap.rotation.z=.116;cap.rotation.x=-.063;
  let c=panda?0xd9914d:0x242039;
  F(cap,c,[[-.138,.009,.009],[-.119,.776,.71],[-.07,.786,.72],[.126,.429,.424],[.223,.116,.11],[.244,0,0]],32);
  B(cap,gold,0,-.089,0,.774,.712,.018);
  for(let i=0;i<16;i++){let t=i*.393;L(cap,panda?0x975333:gold,.009,[[.07*Math.sin(t),.242,.067*Math.cos(t)],[.415*Math.sin(t),.14,.42*Math.cos(t)],[.781*Math.sin(t),-.067,.719*Math.cos(t)]],4)}B(cap,red,0,.212,0,.133,.131,.027);
 }else if(id>=4){
  let mane=is('lion','hedgehog','phoenix','griffin','raven','unicorn','dragon','owl','bird','tiger','wolf','squirrel');
  for(let i=-2;i<=2;i++){let x=i*.132;
   P(h,i%2?hair:f,[[x*.69,.284,.114,.125],[x,.38,.082,.141],[x*1.18+.029,.49,-.101,.103],[x*1.46+.085,.532+(mane?.079:0)-Math.abs(i)*.033,-.273,.055],[x*1.72+.097,(mane?.69:.52)-Math.abs(i)*.035,mane?-.527:-.356,0]],1.14);
   if(mane)for(let k of [-1,1])P(h,i%2?f:hair,[[k*.239,x,-.116,.156],[k*.385,x,-.205,.164],[k*.478,x+.037,-.376,.116],[k*.574,x+.111,-.625,0]]);
  }
  if(!fox&&!is('cat','rabbit','unicorn')){
   P(h,hair,[[.21,.378,.087,.121],[.091,.408,.238,.129],[-.122,.336,.32,.113],[-.242,.263,.37,.075],[-.326,.148,.414,0]],.78);
  }
  if(is('lion','hedgehog','tiger','dragon'))for(let i=0;i<13;i++){let t=i*.485;let x=Math.sin(t),y=Math.cos(t);P(h,i%2===0?hair:f,[[x*.31,y*.32,-.152,.125],[x*.481,y*.476,-.218,.17],[x*.609,y*.556,-.328,.135],[x*.764,y*.68,-.422,0]],1.48)}
 }
 if((rbt&&id!==2)||is('raccoon','bee')){
  let pts=Array.from({length:19},(_,i)=>[Math.cos(i*Math.PI/18)*.516,Math.sin(i*Math.PI/18)*.52,.001]);
  L(h,ink,.05,pts);for(let k of [-1,1]){
  O(h,ink,k*.529,.046,.006,.109,.232,.207);O(h,a,k*.609,.05,.01,.042,.163,.161);O(h,steel,k*.645,.05,.008,.028,.129,.125);G(h,a,k*.673,.05,.006,.025,.085);}
 }
 if(id===3||id===6||id===8||id===38){B(h,ink,0,.262,-.026,.483,.414,.048);for(let k of [-1,1]){let g=J(h,.173*k,.287,.401);g.rotation.y=k*.326;g.rotation.x=-.426;O(g,ink,0,0,0,.181,.142,.08);O(g,id===6?steel:gold,0,0,.02,.165,.132,.086);O(g,0x17518c,0,0,.073,.131,.096,.046);O(g,0x68d4ff,-.035,.02,.11,.053,.026,.008,.62)}}
 if(is('octopus'))for(let i=-3;i<=3;i++)P(h,f,[[i*.084,-.217,.271,.078],[i*.117,-.362,.397,.077],[i*.152,-.432,.485,.052],[i*.18,-.34,.529,.002]]);
}

function suit(r,D){
 const {body:t,waist:w}=r,{s,a,b,f,cheek,fox,kitty,wolf,big,panda,mystic,rbt,id,is}=D;
 const cloth=mystic?snow:panda||rbt||kitty?0x2a233e:mix(0x19162d,a,.092),lining=mix(a,ink,.5);
 const bw=big?.405:rbt||mystic?.249:.286;
 F(t,cloth,[[-.079,.19,.156],[.072,bw*.86,bw*.84],[.233,bw,bw*.87],[.439,bw*1.14,bw*.95],[.537,bw,.872*bw],[.634,.184,.146],[.65,0,0]],18);
 if(panda)O(t,ivory,0,.191,.186,.333,.301,.224);
 // Cross lapels, rolled collar, obi, bow and brocade border
 for(let k of [-1,1]){
  const lapel=[[k*.183,.56,bw*.643,.079],[k*.114,.433,bw*.96,.059],[-k*.043,.299,bw*.95,.056],[-k*.201,.112,bw*.678,.039]];
  if(!panda){P(t,a,lapel,.486);L(t,gold,.013,lapel.map(([x,y,z])=>[x-.04,y,z+.016]));}
 }
 B(t,ink,0,.053,0,bw*1.025,bw,.09);
 B(t,a,0,.061,0,bw*1.083,bw*1.09,.053);
 for(let y of [-.018,.132])B(t,gold,0,y,0,bw*1.103,bw*1.088,.014);
 O(t,gold,0,.074,bw+.093,.098,.091,.044);G(t,a,0,.075,bw+.142,.061);
 F(t,a,[[.419,.3,.279],[.484,.364,.326,0,0,-.055],[.571,.351,.303,0,0,-.056],[.683,.287,.264],[.704,.115,.118]]);
 B(t,lining,0,.531,0,.355,.318,.02,-.054);
 if(panda||is('gorilla','turtle'))for(let i=0;i<15;i++){let p=i*Math.PI*2/15;O(t,i%3?0x8e291f:gold,.454*Math.sin(p),.52-.149*Math.cos(p),.437*Math.cos(p),.102,.1,.104,0,9,6)}
 else{G(t,gold,0,.427,.333,.088);G(t,b.e.color,0,.428,.369,.052)}
 for(let k of [-1,1]){
  let skirt=J(w,k*.212,.049,-.003);r.skirts.push(skirt);
  let dy=mystic?-.512:big?-.189:-.321;
  F(skirt,cloth,[[dy,.174,.304,-.128,.104*k,.073],[dy+.142,.162,.277,-.074,.089*k,.053],[-.065,.125,.211,-.014,.028*k],[.033,.062,.141]],12);
  F(skirt,a,[[dy-.007,.18,.308,-.13,.104*k,.073],[dy+.072,.18,.305,-.105,.098*k,.071]],12);
  B(skirt,gold,.102*k,dy+.08,-.107,.171,.293,.012,.07);
  G(skirt,gold,k*.09,dy+.159,.196,.035);
  const x=k*bw*1.015;
  let arm=J(t,x,.46,0),hand=J(arm,0,-.307,0);r.arms.push(arm);r.hands.push(hand);
  F(arm,cloth,[[-.35,.116,.12],[-.179,.136,.14],[-.004,.15,.167],[.088,.121,.121],[.134,0,0]],12);
  if(!mystic&&!rbt){
   F(arm,lining,[[-.133,.203,.22,0,.041*k],[-.046,.217,.227,0,.023*k],[.074,.169,.171],[.149,.033,.031]],12);
   B(arm,gold,.039*k,-.108,0,.209,.222,.019);
   G(arm,a,.047*k,.015,.218,.048);
  }else B(arm,a,0,-.13,0,.154,.166,.024);
  F(hand,mystic?snow:steel,[[-.298,mystic?.213:.142,.159],[-.229,mystic?.212:.149,.157],[-.063,.139,.148],[.072,.128,.129]],12);
  B(hand,a,0,-.239,0,mystic?.217:.145,.158,.035);
  B(hand,gold,0,-.194,0,mystic?.20:.144,.158,.014);
  O(hand,panda?ink:cheek,0,-.354,0,big?.171:.118,big?.162:.123,big?.178:.121);
  O(hand,panda?steel:f,-k*.084,-.323,.072,.062,.072,.066);
  if(kitty||wolf||big||D.dragon)for(let q=-1;q<=1;q++)P(hand,ivory,[[q*.065,-.377,.094,.035],[q*.065,-.428,.122,.025],[q*.063,-.477,.121,.002]],.88,6);
  let leg=J(w,k*(big?.211:.163),-.046,0),boot=J(leg,0,-.271,.025);r.legs.push(leg);r.boots.push(boot);
  F(leg,ink,[[-.335,.107,.116,.05],[-.208,.14,.151,.031],[-.031,.163,.161],[.061,.147,.147]],12);
  F(boot,steel,[[-.303,.139,.175,.038],[-.169,.131,.127],[-.014,.142,.135],[.064,.126,.118]],12);
  B(boot,a,0,-.012,0,.147,.136,.024);B(boot,gold,0,.018,0,.145,.138,.016);
  F(boot,ink,[[-.386,.136,.206,.073],[-.335,.153,.219,.068],[-.244,.143,.208,.063],[-.184,.102,.127,.013]],12);
  B(boot,gold,0,-.344,.068,.15,.211,.014);
  G(boot,gold,0,-.091,.134,.043,.076);
  if(mystic||rbt||kitty||wolf||D.dragon||D.bird){
   let scarf=J(t,k*.163,.512,-.226);r.streamers.push(scarf);
   P(scarf,a,[[0,0,0,.069],[.169*k,-.121,-.106,.094],[.268*k,-.239,-.27,.094],[.306*k,-.402,-.386,.065],[k*.546,-.523,-.473,.001]],.32);
   P(scarf,shine,[[k*.195,-.139,-.132,.008],[k*.288,-.248,-.273,.014],[k*.322,-.412,-.387,.009],[k*.528,-.514,-.473,0]],.5);
   O(scarf,gold,k*.086,-.066,-.086,.072);
  }
  if(mystic){O(t,a,k*.118,.073,-.303,.182,.123,.061,k*.52);B(t,gold,0,.081,-.301,.069,.089,.028)}
 }
 if(b.role==='assault'&&!D.bird&&!D.dragon){
  // Short wakizashi with a braided hilt, shaped guard and bevel.
  let blade=J(r.hands[1],0,-.366,.051);blade.rotation.z=-1.24;blade.rotation.x=-.49;
  F(blade,ink,[[-.191,.043], [.192,.042]],9);for(let n=0;n<6;n++)B(blade,gold,0,n*.053-.133,0,.042,.042,.008);
  F(blade,gold,[[.144,.121,.109],[.181,.119,.107]],8);
  P(blade,0xacc4f1,[[0,.184,0,.071],[.008,.525,0,.066],[.051,.862,0,.052],[.133,1,0,0]],.32,4);
  L(blade,snow,.012,[[.071,.184,0],[.074,.525,0],[.101,.862,0],[.132,1,0]]);
 }
 if(b.role==='support'&&!D.bird&&!fox){let stave=J(r.hands[0],0,-.346,.03);stave.rotation.z=.53;L(stave,gold,.027,[[0,-.43,0],[0,.488,0]]);
 let hoop=Array.from({length:17},(_,i)=>[Math.cos(i*.393)*.119,.61+Math.sin(i*.393)*.119,0]);L(stave,gold,.018,hoop);G(stave,b.e.color,0,.61,0,.075)}
}
function appendages(r,D){
 const {f,s,a,is,fox,bird,b,cheek,kitty,id}=D,base=r.waist;
 if(is('turtle')){O(r.body,0x254655,0,.176,-.29,.49,.59,.22);for(let i=0;i<7;i++){let t=i*1.047;G(r.body,gold,i===6?0:Math.sin(t)*.28,.176+(i===6?0:Math.cos(t)*.33),i===6?-.508:-.46,.136,.181)}return}
 if(bird||is('dragon','bat','bee','moth'))for(let k of [-1,1]){
  let wing=J(r.body,.201*k,.461,-.146);r.wings.push(wing);
  let high=is('dragon','moth','bat','bee'),c=is('moth','bee')?0xf9dbff:f;
  for(let i=0;i<5;i++){
   let l=high?.821-i*.084:.69-i*.084,y=(high?.576:.083)-i*.191;
   P(wing,i%2?mix(c,a,.37):c,[[0,0,0,.092],[k*.262,y*.17,-.141,.135],[k*l*.82,y*.66,-.316,.088],[k*l,y,-.461,.002]],.5,7);
   if(high)P(wing,0xffd568,[[0,0,-.08,.021],[k*.273,y*.17,-.192,.023],[k*l*.89,y*.82,-.401,.002]],.56,6)
  }
 }
 if(is('gorilla','frog','octopus','penguin'))return;
 const count=id===54?5:fox&&id!==0?2:1;
 for(let n=0;n<count;n++){
  let tail=J(base,0,.053,-.189);r.tails.push(tail);if(id===0)tail.scale.set(1,1.04,1.15);else if(fox)tail.scale.set(1.11,id===54?1.38:1.04,id===54?1.23:1.06);
  let thick=fox||is('squirrel','wolf','redpanda','raccoon','fennec'),c=is('bear')?ink:f;
  if(id===0){
   // A broad white plume with a swept red underside and swept-back guard hairs.
   P(tail,u=>mix(0xfffaf4,0xd53b43,Math.max(0,(u-.72)/.28)),
    [[0,0,0,.098],[.018,-.19,-.283,.122],[.062,-.191,-.539,.178],
     [.109,-.067,-.732,.212],[.091,.161,-.884,.167],[.027,.294,-1.035,.106],[-.111,.348,-1.245,.001]],.94,14);
   for(let j=0;j<7;j++){
    const a=2*Math.PI*j/7,x=.16*Math.sin(a),z=.111*Math.cos(a);
    P(tail,j%2?0xfff5ec:0xfffaeb,[[.07,-.19,-.484,.052],[.09+x*.75,-.076,-.725+z,.096],
     [.097+x,.096,-.855+z,.077],[.066+x,.19,-.968+z,.064],[x*1.04,.253+z,-1.166+z,.001]],.8);
   }
  }else if(thick){
   let E=.97-(n%2)*.24;
   P(tail,(u)=>mix(c,fox?red:cheek,Math.min(1,Math.max(0,(u-.72)*11))),[[0,0,0,.074],[.032,-.18,-.266,.128],[.153,-.18,-.43,.172],[.298,-.026,-.661,.207],[.495,.177,-.78,.205],[.555,.36,-.822,.151],[.532,.519,-.856,.107],[.376,E*.707,-.935,.002]],.92,12);

  }else if(id===3){
   P(tail,u=>mix(f,0x211c38,.64*Math.sin(u*Math.PI*5)**2),[[0,0,0,.098],[.042,-.148,-.212,.084],[.224,-.206,-.393,.075],[.583,-.104,-.558,.064],[.768,.188,-.532,.067],[.693,.465,-.519,.071],[.463,.525,-.494,.069],[.282,.452,-.482,.059],[.249,.407,-.473,.021]]);
  }else if(kitty||is('mouse','dragon','seal','unicorn','axolotl')){P(tail,c,[[0,0,0,.101],[.052,-.15,-.267,.083],[.222,-.21,-.385,.066],[.531,-.104,-.481,.059],[.698,.165,-.465,.049],[.689,.317,-.459,.038],[.638,.389,-.465,.01]]);G(tail,a,.65,.345,-.458,.066,.132)}
  else if(id===1)O(tail,f,0,.013,-.106,.084,.085,.081);
  else O(tail,cheek,0,.013,-.156,.137,.148,.156);
 }
}
export function makeCreature(b,{detail=false,lod=detail?2:1,style="classic"}={}){
 meshDetail(lod);
 const root=new T.Group(),waist=J(root,0,.755,0),body=J(waist),head=J(body,0,.988,0);
 const D=spec(b),r={waist,body,head,arms:[],hands:[],legs:[],boots:[],wings:[],ears:[],tails:[],eyes:[],skirts:[],streamers:[],ties:[],D};
 root.userData.rig=r;
 if(D.frame!=null){
  if(D.look)sculptSpecies(r,lod);
  else dressLeads(r,lod);
 }else{
  features(r,D);silhouette(r,D);suit(r,D);appendages(r,D);finery(r,D);wardrobe(r,D);signatureCostume(r,D);
  if(D.big)waist.scale.set(1.09,.974,1.08);
  if(D.small)head.scale.setScalar(1.089);
  if(D.fox)head.scale.set(.958,1,1.08);
  if(D.rbt)root.scale.setScalar(.91);
  if(D.small)root.scale.setScalar(.904);
  if(D.id===54)root.scale.setScalar(1.024);
 }
 r.ears.forEach(e=>e.userData.rest=e.rotation.z);
 meshDetail(0);bake(root);
 if(D.frame!=null){attachWeights(r);costumeShadows(root,D.id,lod)}
 if(style==="eclipse"||style==="jade")ornament(root,style,lod);
 return root
}
export {animateCreature} from './motion.mjs';

function finery(r,D){
 const {id,f,a,b,s,fox,mystic,panda,is,rbt,big,kitty}=D,h=r.head;
 const kin=mix(f,a,.24);
 if(fox||rbt||mystic||kitty||is('dragon','wolf','bird','owl','raven','bat','raccoon','goat')){
  for(let i=-3;i<=3;i++){
   let x=i*.101,v=Math.abs(i)*.055;
   P(h,i%2?f:mix(f,0xb8a5ee,.16),[[x*.52,.391,-.111,.051],[x,.283,-.252,.146],[x*1.14,.097,-.331,.131],[x*1.27,-.093,-.429,.088],[x*1.51,-.359+v,-.51,0]],1.24,9);
  }
  for(let k of [-1,1])for(let n=0;n<3;n++)P(h,n===1?D.hair:f,[[k*.194,.17-n*.094,-.028,.051],[k*.368,.201-n*.114,-.013,.128],[k*.445,.219-n*.114,-.176,.126],[k*.55,.18-n*.093,-.323,.073],[k*.621,.23-n*.105,-.431,.002]],.88);
 }
 if(fox||is('deer','unicorn','moth','mouse')||rbt){
  const k=-1,side=J(h,k*.485,.064,-.096);side.rotation.y=-1.24;
  for(let j=0;j<5;j++){
   let u=j*1.257,rx=Math.sin(u),ry=Math.cos(u);
   O(side,rbt?ink:a,.091*rx,.091*ry,.082,.048,.095,.047,-u,8,5);
   G(side,shine,.068*rx,.07*ry,.122,.018);
  }
  O(side,gold,0,0,.126,.056);
  for(let j=0;j<3;j++){
   L(side,gold,.009,[[.063*j,-.021,.096],[.046*j,-.178-j*.042,.117]]);
   O(side,shine,.046*j,-.196-j*.042,.119,.021,.029,.021,0,7,5)
  }
  for(let k of [-1,1]){
   let sleeve=r.hands[k===1?1:0];
   for(let j=0;j<3;j++){
    O(sleeve,gold,.043*(j-1),-.143+Math.cos(j*2.7)*.016,.156,.016,.034,.01,.58,6,4)
   }
  }
 }
 if(is('gorilla','rhino','boar')){
  for(let i=0;i<2;i++){
   let gauntlet=r.hands[i];gauntlet.scale.x=1.23;gauntlet.scale.z=1.24;
   B(gauntlet,ink,0,-.335,0,.182,.172,.037);
   for(let j=-1;j<2;j++)G(gauntlet,gold,j*.088,-.346,.182,.034,.038)
  }
 }
 if(rbt||is('raccoon','bat','mouse','bee')){
  for(let i=0;i<2;i++){
   let k=i===0?-1:1;
   let cup=J(h,k*.674,.05,.01);cup.rotation.y=k*1.571;
   O(cup,ink,0,0,.001,.12,.12,.019);
   for(let j=-1;j<=1;j++)O(cup,a,j*.045,0,.019,.012,.079-.032*Math.abs(j),.012,0,6,4);
  }
 }
 if(is('panther','lynx')){
  for(let k of [-1,1]){
   P(r.body,a,[[0,.589,-.198,.095],[k*.103,.404,-.331,.171],[k*.119,.237,-.411,.166],[k*.224,.134,-.44,.029],[k*.251,.116,-.472,.002]],.31);
   L(r.body,gold,.009,[[0,.552,-.289],[k*.069,.361,-.392],[k*.222,.145,-.452]]);
  }
 }
 if(b.rarity===3){
  for(let k of [-1,1])for(let j=0;j<3;j++){let off=k*(.331+j*.057);
   P(r.body,j%2?a:gold,[[k*.25,.321,-.084,.051],[off,.471,-.126,.074],[off+k*.121,.589-j*.012,-.164,.051],[off+k*.24,.718-j*.044,-.234,.002]],.749)}
  for(let j=0;j<5;j++)G(r.body,gold,(j-2)*.074,.527+.01*j,.34-.012*(j-2)**2,.026,.057);
 }
}


// Silhouette-specific costumes. The ties are attached to a separate pivot so that a
// turn or a dash continues into the fabric after the torso has changed direction.
function wardrobe(r,D){
 const {a,b,cheek,fox,kitty,rbt,mystic,panda,dragon,bird,big,is,f}=D,h=r.head,t=r.body;
 const knight=bird||dragon||is('wolf','tiger','lion','rhino','boar','turtle');
 const scout=rbt||is('dog','bat','raccoon','bee','mouse','hamster','axolotl');
 const textile=mix(0x17142a,a,.21),pale=mix(0xffefd8,a,.29);
 const silk=fox?0xa51538:a;
 if(panda){
  // Cord and seal on the travelling hat.
  for(let k of [-1,1]){
   P(h,0xa63826,[[k*.562,.312,.238,.024],[k*.549,.282,.242,.03],[k*.531,.142,.235,.011]]);
   O(h,gold,k*.537,.137,.242,.038);
   let ribbon=J(h,k*.538,.106,.241);r.ties.push(ribbon);
   F(ribbon,0xbb2631,[[-.183,.04],[-.12,.036],[-.017,.02],[.01,.003]],9);
   B(ribbon,gold,0,-.051,0,.03,.03,.009);
  }
  for(let i=0;i<15;i++){
   let p=i*Math.PI*2/15;
   O(t,0xffd590,.459*Math.sin(p)-.034,.557-.149*Math.cos(p),.429*Math.cos(p)+.081,.021,.017,.013,0,6,4)
  }
 }
 if(fox||mystic||scout){
  for(let k of [-1,1]){
   // Hanging locks along the cheeks and a pair of silk cords on the kimono.
   if(fox||is('deer','unicorn','rabbit')){
    const lock=J(h,k*.421,.143,.183);r.ties.push(lock);
    if(fox||is('deer','unicorn')){
     O(lock,gold,k*.065,.036,.103,.059,.074,.047);
     G(lock,a,k*.065,.037,.151,.032);
     L(lock,silk,.013,[[k*.068,.006,.105],[k*.103,-.136,.174],[k*.157,-.329,.153]]);
     O(lock,gold,k*.154,-.305,.164,.032);
     P(lock,silk,[[k*.155,-.31,.153,.022],[k*.16,-.389,.138,.038],[k*.213,-.517,.111,.029],[k*.246,-.528,.093,0]],.43);
    }else{
     P(lock,0xff86bf,[[0,.184,-.055,.052],[k*.074,-.039,.02,.067],[k*.081,-.196,.036,.048],[k*.116,-.288,-.029,.026],[k*.206,-.284,-.055,0]]);
     P(h,a,[[k*.273,-.137,.367,.003],[k*.316,-.119,.354,.022],[k*.329,-.088,.336,.002]],.61);
    }
   }
   if(mystic){
    // Wide hanging sleeves and layered trim.
    let sleeve=J(r.hands[k===1?1:0],k*.098,-.091,-.039);r.ties.push(sleeve);
    F(sleeve,0xfff0f9,[[-.327,.095,.102,-.151,k*.04],[-.261,.111,.132,-.104,k*.033],[-.108,.109,.123,-.058,k*.014],[.017,.059,.082]],10);
    F(sleeve,silk,[[-.351,.09,.107,-.154,k*.04],[-.295,.105,.127,-.125,k*.044]],10);
    L(sleeve,gold,.009,[[k*.13,-.242,-.043],[k*.087,-.137,.032],[k*.071,-.081,.056]]);
    // Petal-shaped bow on the front of the obi.
    O(t,silk,k*.115,.078,.305,.123,.064,.043,k*.38);
    O(t,textile,k*.122,.081,.341,.074,.027,.014,k*.38);
    P(t,a,[[k*.041,.089,.331,.033],[k*.107,-.048,.347,.045],[k*.131,-.167,.322,.036],[k*.217,-.209,.271,.003]],.237);
    const st=r.skirts[k>0?1:0];
    for(let i=0;i<4;i++){let p=i*Math.PI/2;
     O(st,a,k*.084+Math.sin(p)*.035,-.318+Math.cos(p)*.035,.199,.017,.031,.009,-p,6,4)}
   }else if(scout){
    // Short open jacket with a double seam and side buckles.
    P(t,a,[[k*.186,.518,.224,.103],[k*.176,.398,.253,.083],[k*.189,.243,.216,.072],[k*.211,.116,.184,.078],[k*.293,.039,.159,.059],[k*.364,.062,.059,.012]],.551,8);
    L(t,pale,.011,[[k*.172,.43,.324],[k*.126,.364,.291],[k*.152,.187,.241],[k*.238,.092,.225],[k*.338,.06,.116]]);
    let boot=r.boots[k>0?1:0];
    B(boot,a,0,-.158,0,.134,.138,.025);
    B(boot,pale,0,-.191,0,.131,.138,.011);
    for(let j=0;j<2;j++)L(boot,ivory,.011,[[-.069,-.213-j*.041,.153+j*.061],[0,-.228-j*.041,.197+j*.05],[.069,-.213-j*.041,.153+j*.061]]);
   }
  }
 }
 if(knight){
  // Fluted spaulders, inlay on the cuirass, greaves.
  for(let k of [-1,1]){
   let i=k<0?0:1,arm=r.arms[i],boot=r.boots[i],shine=bird?0xffdb9c:dragon?0x8beef5:gold;
   for(let j=0;j<2;j++){
    const dx=k*(.071+.073*j),dy=.026+j*.088;
    P(arm,j?textile:steel,[[0,dy-.077,.038,.127],[dx,dy-.035,.008,.176],[dx+k*.099,dy+.043,-.063,.093],[dx+k*.181,dy+.149,-.139,.001]],1.174,8);
    L(arm,shine,.013,[[-k*.043,dy-.048,.184],[dx,dy-.031,.207],[dx+k*.131,dy+.046,.098],[dx+k*.181,dy+.149,-.135]]);
   }
   P(t,steel,[[k*.197,.436,.154,.118],[k*.151,.347,.209,.121],[k*.119,.237,.229,.083],[k*.097,.118,.217,.022]],.526);
   L(t,shine,.014,[[k*.244,.429,.229],[k*.147,.307,.297],[k*.012,.211,.321]]);
   L(t,shine,.009,[[k*.251,.367,.225],[k*.158,.247,.267],[k*.023,.16,.307]]);
   G(boot,textile,0,-.122,.132,.098,.153);G(boot,shine,0,-.119,.189,.041,.09);
   if(bird||dragon)for(let j=0;j<2;j++)P(arm,j?shine:ivory,[[k*.101,-.112,.03,.088],[k*.225,-.067-j*.095,-.048,.068],[k*.348,.005-j*.102,-.212,.031],[k*.401,.122-j*.116,-.329,.001]],.389,7);
  }
 }
 if(kitty&&!knight){
  // Windblown muffler, belt hardware and asymmetric arm wraps.
  for(let k of [-1,1]){
   let scarf=J(t,k*.244,.481,-.257);r.ties.push(scarf);
   P(scarf,a,[[0,0,0,.067],[k*.187,.034,-.172,.108],[k*.382,.011,-.359,.098],[k*.521,.036,-.461,.074],[k*.609,.123,-.591,.005]],.442,9,[1,0,0]);
   for(let j=0;j<3;j++)B(r.hands[k===1?1:0],j===1?textile:a,0,-.152+j*.045,0,.149,.143,.014,k*.025);
   L(t,gold,.012,[[0,.051,.365],[k*.098,.004,.321],[k*.225,.019,.265],[k*.302,.083,.176]]);
  }
 }
 if(fox||rbt||D.wolf||kitty||bird||dragon){
  const c=fox||bird?mix(f,0xab9ae1,.21):mix(f,0xf5ebfb,.22);
  for(let k of [-1,1]){
   if(!rbt)for(let i=0;i<2;i++){
    let u=.065+i*.083;
    P(h,i%2?c:f,[[k*.299,u,.244,.065],[k*.397,u+.035,.195,.093],[k*.489,u+.059,.165,.062],[k*.565,u+.083,.121,.023],[k*.618,u+.152,.062,.001]],.68,8);
   }
   if(fox||rbt||kitty)P(h,c,[[k*.073,.441,.112,.054],[k*.188,.419,.205,.065],[k*.263,.341,.247,.068],[k*.35,.27,.249,.043],[k*.41,.192,.242,.001]],.78);
  }
 }
}

// Hand-designed silhouettes for the eight opening fighters plus the featured legendary.
function signatureCostume(r,D){
 const {id,f,a,b}=D,{head:h,body:t}=r;
 if(id===54){
  // Flowing doubled haori, lacquered embroidery and individual hair locks.
  for(let k of [-1,1]){
   let cape=J(t,k*.19,.40,-.22);r.ties.push(cape);
   P(cape,0xbc2449,[[0,0,0,.117],[k*.16,-.16,-.021,.18],[k*.2,-.44,-.093,.218],[k*.34,-.67,-.18,.18],[k*.46,-.79,-.29,.013]],.43,12);
   P(cape,snow,[[k*.045,-.06,.02,.094],[k*.14,-.24,-.02,.16],[k*.22,-.48,-.076,.164],[k*.35,-.67,-.13,.098],[k*.45,-.75,-.24,.004]],.39,12);
   L(cape,gold,.013,[[k*.12,-.14,.081],[k*.235,-.4,.05],[k*.34,-.65,-.04],[k*.44,-.76,-.22]]);
   for(let j=0;j<3;j++){
    const q=r.skirts[k>0?1:0];let x=k*(.095+j*.024),y=-.22-j*.048;
    G(q,0xc9324e,x,y,.223,.022,.042);
   }
   for(let j=0;j<3;j++)P(h,j===1?0xf9e3ed:snow,[[k*(.12+j*.077),.37,.35-j*.06,.081],[k*(.19+j*.073),.28,.36-j*.062,.078],[k*(.31+j*.038),.08,.32-j*.063,.043],[k*(.38+j*.046),-.10,.22-j*.05,.004]],.67,11)
  }
  O(t,gold,0,.115,.39,.093,.069,.025);G(t,0xe54284,0,.118,.421,.052,.066);
 }else if(id===6||id===19||id===50){
  // Masked scout's utility coat, high collar, split belt and paired claw blades.
  const color=id===6?0x243b62:0x332640;
  for(let k of [-1,1]){
   let coat=J(t,k*.192,.06,-.188);r.ties.push(coat);
   P(coat,color,[[0,0,0,.12],[k*.04,-.23,-.047,.17],[k*.14,-.46,-.13,.143],[k*.28,-.61,-.3,.005]],.51,12);
   L(coat,a,.014,[[k*.074,-.1,.068],[k*.12,-.28,.047],[k*.2,-.49,-.09],[k*.28,-.61,-.29]]);
   let hand=r.hands[k>0?1:0];for(let j=-1;j<2;j++)P(hand,id===6?0x8dd3f2:0xe9aab0,[[j*.083,-.301,.132,.034],[j*.087,-.419,.198,.025],[j*.092,-.54,.21,.012],[j*.10,-.62,.17,.002]],.37,8);
  }
  if(id===6){
   for(let k of [-1,1]){let g=J(h,k*.202,.295,.382);g.rotation.y=k*.31;O(g,0x151d31,0,0,.02,.177,.105,.054);O(g,0x87a9cb,0,0,.061,.14,.08,.033);O(g,0xa9d9fb,-.034,.021,.088,.062,.015,.006,-.4)}
  }else F(t,0xb8213e,[[.5,.329,.32],[.55,.34,.335],[.647,.306,.3],[.70,.257,.26]],24);
 }else if(id===4){
  // Feathered cuirass and wing tips; broad golden crest.
  for(let k of [-1,1]){
   for(let j=0;j<5;j++){let x=k*(.09+j*.056);P(t,j%2?0xd4ac70:ivory,[[x,.47,.309,.052],[x*1.14,.381,.36,.069],[x*1.24,.25,.329,.038],[x*1.13,.153,.277,.002]],.31,9)}
   let wing=r.wings[k>0?1:0];for(let j=0;j<3;j++)P(wing,0xe7ce95,[[0,.03,0,.045],[k*.32,.13-j*.1,-.15,.082],[k*(.79-j*.08),.24-j*.19,-.37,.043],[k*(1.06-j*.11),.26-j*.21,-.57,.002]],.53,10);
  }
 }else if(id===5){
  // Forest priest: carved antler pendants and leaf mantle.
  for(let k of [-1,1]){
   L(h,gold,.012,[[k*.37,.56,.008],[k*.44,.44,.03],[k*.44,.27,.15]]);
   G(h,0x85e9bf,k*.44,.23,.15,.043,.082);
   for(let j=0;j<4;j++)P(t,j%2?0x71b994:0x458777,[[k*.19,.56,-.1,.042],[k*(.31+j*.039),.48,-.06,.072],[k*(.36+j*.043),.28-j*.04,.02,.031],[k*(.4+j*.048),.19-j*.04,.01,.002]],.4,9);
  }
 }else if(id===7){
  // Layered shell with mineral facets and moss crest.
  for(let j=0;j<8;j++){let p=j*Math.PI/4,x=Math.sin(p)*.37,y=.18+Math.cos(p)*.43;
   G(t,0x48775d,x,y,-.395,.108,.13);G(t,0x98bd79,x,y,-.459,.056,.073)}
  for(let j=0;j<4;j++)P(h,j%2?0x91ce87:0x416b56,[[0,.36,-.16,.057],[(j-1.5)*.11,.48,-.13,.093],[(j-1.5)*.16,.57,-.06,.047],[(j-1.5)*.2,.63,.03,.003]],.63,9);
 }
}

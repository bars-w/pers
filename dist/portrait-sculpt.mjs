import {faces,beak} from './visage.mjs';
import {joint as J,form as F,oval as O,plume as P,thread as L,band as B,gem as G,patch,mix} from './sculpt.mjs';
import {finish} from './brocade.mjs';
const ink=0x1b1024,gold=0xf6b137,red=0xda092f,white=0xfffaf0,rose=0xff8e93;
const grad=(a,b)=>t=>mix(a,b,t);
const {abs,PI,cos,sin}=Math;
import {flex} from './drape.mjs';
// The sclera follows the aperture, while the iris stays round behind two
// weighted lid margins. The anchors stay fixed at the corners of the eye.
const pigment=paint=>Object.assign(typeof paint==='function'?paint:()=>paint,{iris:true});
const clamp=x=>Math.max(0,Math.min(x,1));
function eye(r,k,lod){
 const {head:h,D:{face:id}}=r;
 const fox=!id,bear=id===1,rabbit=id===2,cat=id===3;
 const style=faces[r.D.id],x0=style?.x??[.223,.232,.228,.226][id];
 const w=style?.w??[.167,.133,.154,.172][id],ht=style?.h??[.08,.062,.109,.086][id];
 const frame=J(h,k*x0,style?.y??[.002,.032,-.004,-.015][id],style?.z??(rabbit?.402:.407));
 frame.rotation.set(.013,k*.469,k*(style?.tilt??[.301,.245,.114,.254][id]),'YXZ');
 const lidCurve=x=>Math.max(0,1-(x/w)**2)**(style?.arc??(rabbit?.548:.797));
 const n=lod>=1?34:20;
 const z=x=>.014-1.12*x*x;
 const rows=(depth,lo,hi)=>Array.from({length:6},(_,j)=>Array.from({length:n+1},(_,i)=>{
  const x=w*(2*i/n-1);
  return [x,(lo+(hi-lo)*j/5)*lidCurve(x),z(x)+depth];
 }));
 const bed=J(frame);bed.userData.fine=true;r.eyes.push(bed);
 patch(bed,pigment(grad(0xffefd7,rabbit?0xd39bc0:0xc48665)),rows(.001,-ht,ht),(...v)=>v);
 const gaze=J(frame);r.gaze.push(gaze);gaze.userData.fine=true;
 const radius=ht*(style?.arc?.886:[1.02,1.063,.833,1.011][id]);
 const color=r.D.look?.iris??[0xff870e,0xff9834,0xe33864,0xffb400][id];
 const shadow=r.D.look?mix(color,ink,.91):[0x621524,0x621111,0x4c0c43,0x902109][id];
 const glow=r.D.look?mix(color,white,.615):rabbit?0xffad98:0xfff078;
 const count=lod>=1?52:24;
 // Concentric rings define the dark limbus, radial fibres and reflected light.
 const ring=(j,rx,ry,levels,d,fn)=>{
  const pts=levels.map(rad=>Array.from({length:count+1},(_,c)=>{
   const a=2*PI*c/count,x=rx*rad*sin(a),y=ry*rad*cos(a);
   return [x,y,z(x)+d+.004*(1-rad*rad)];
  }));
  patch(j,pigment((v,u)=>fn(v,u*(count+1)/count)),pts,(...a)=>a);
 };
 ring(gaze,radius,ht*1.048,[.001,.31,.52,.71,.805,.881,.913,1],.005,(v,u)=>{
  const a=u*2*PI,light=clamp(.441-.679*cos(a)+.11*sin(23*a+3*v)+.08*cos(31*a-5*v));
  const iris=mix(shadow,color,clamp(light*1.117-.04));
  const gold=mix(iris,glow,clamp(-cos(a)*(.66+.229*sin(a*7))*Math.max(0,1-abs(v-.636)*6)));
  return v>.83?0x321021:gold;
 });
 const pupil=J(gaze);r.pupils.push(pupil);pupil.userData.fine=true;
 ring(pupil,radius*(style?.pupil??[.33,.53,.582,.226][id]),ht*(rabbit?.707:.844),[.001,.82,1],.011,
  (v,u)=>mix(0x160e20,rabbit?0x68183f:0x743012,clamp(.61*v-.48*cos(u*PI*2)-.45)));
 // Small specular reflections move less than the pupil as the gaze changes.
 const spark=J(frame);spark.userData.fine=true;r.catchlights.push(spark);
 O(spark,pigment(0xfffdfa),-radius*.411,ht*.295,.035,radius*(rabbit?.245:.207),radius*.208,.002,0,10,6);
 O(spark,pigment(0xfff7ca),radius*.359,-ht*.538,.031,radius*.108,radius*.091,.002,0,8,5);
 if(lod>=1){
  // Broken glints on the lower rim and the reflected sky in the pupil.
  for(let n=0;n<9;n++){
   const a=PI+(n-4)*.206;
   const ray=l=>[radius*l*sin(a),ht*l*cos(a),.024];
   P(gaze,pigment(mix(color,glow,n%2?.661:.236)),[[...ray(.61+.068*sin(n*3.1)),.0004],[...ray(.744),.00188],[...ray(.843),.0002]],.64,5);
  }
  O(spark,pigment(0xe4fdff),-radius*.112,ht*.504,.036,radius*.068,radius*.059,.003,0,7,4);
 }
 const lids=[];
 for(const upper of [true,false]){
  const face=J(frame),sign=upper?1:-1;
  face.userData.fine=true;
  const arch=t=>ht*lidCurve(t);
  // Weight tends to zero at the outer edges of the sculpted eye socket.
  flex(r,face,upper?'UpperLid':'LowerLid',[[0,0,0]],(x,y)=>{
   const depth=sign*y-arch(x);
   return lidCurve(x)*clamp(1-Math.max(0,depth-.015)/.026);
  });
  const control=r.flex.at(-1).nodes[1];
  lids.push(control);
  const fur=r.D.look?.coat??[0xfff5ec,0x9c5030,0xe8cdd7,0x574e6d][id];
  const contour=upper?[[-.005,.023],[.004,.025],[.015,.026],[.029,.024],[.043,.021],[.056,-.005],[.104,-.098]]:
    [[-.004,.022],[.001,.023],[.006,.022],[.03,.024],[.043,.021],[.062,-.01],[.102,-.103]];
  const strip=contour.map(([y,d])=>Array.from({length:n+1},(_,i)=>{
   const x=w*(2*(upper?i:n-i)/n-1),curvature=lidCurve(x);
   return [x,sign*(arch(x)+y),z(x)+d-.041*(1-curvature)**4*clamp(y*26)-.066*clamp((y-.043)/.035)];
  }));
  const lining=upper?(bear?0x33101a:rabbit?0x41102b:0x1b0c1e):bear?0x5a201d:rabbit?0xa94a66:0x4a172b;
  patch(face,(v,u)=>v<(upper?.283:.151)?lining:mix(fur,upper?(fox?0xe61420:bear?0x58231a:rabbit?0xad2450:0x281338):fur,v<.6?(upper?.261:.079):.029),strip,(...a)=>a);
  if(upper){
   const endX=w*(bear?1.13:rabbit?1.31:1.291);
   P(face,lining,[[k*w*.52,arch(w*.52)+.01,z(w*.52)+.026,.007],
    [k*w*.786,arch(w*.786)+.009,z(w*.786)+.024,rabbit?.019:.015],
    [k*w*.966,.018,z(w*.966)+.017,.012],[k*endX,rabbit?.062:.029,z(endX)+.003,.001]],.53,7);
   if(rabbit)for(let i=0;i<2;i++){
    const x=w*(.765+i*.089);
    P(face,ink,[[k*x,arch(x),z(x)+.023,.009],[k*(x+.035),arch(x)+.023,z(x+.035)+.021,.008],
     [k*(x+.054),arch(x)+.051,z(x+.054)+.01,.001]],.66,6);
   }
  }
 }
 r.lids.push({upper:lids[0],lower:lids[1],ht});
 const brow=J(frame,0,ht+.056,.019);r.brows.push(brow);
 brow.userData.rest=brow.position.y;
 const paint=style?.brow??(fox?0xc80527:bear?0x491c18:rabbit?0x73223e:0x19142f);
 const thickness=style?.thick??[.021,.04,.011,.021][id];
 const path=[[-.934,-.023,.15],[-.637,.002,.671],[-.24,.021,1],[.239,.028,.97],[.623,.017,.56],[1.05,-.014,.04]];
 P(brow,grad(paint,mix(paint,ink,.537)),path.map(([u,y,d])=>[k*u*w,y*(bear?1.18:1),-.012-1.22*(u*w)**2,thickness*d]),.599,10);
}
// The paired lip surfaces share their seam. The upper one follows the
// skull, the lower one is carried by the jaw. Two controls lift the corners.
function muzzle(r,chin,snout,f){
 const {D:{face:id},head:h}=r;
 const bear=id===1,fox=!id,rabbit=id===2,cat=id===3;
 const style=faces[r.D.id],width=style?.width??[.214,.299,.142,.214][id],w=width;
 const base=style?.base??[-.228,-.21,-.202,-.221][id],end=snout-.009;
 const jaw=J(h,0,base,.324);r.jaw=jaw;
 const lip=q=>[w*q,base+[.041,-.021,.009,.031][id]*q*q-.009*sin(abs(q)*PI*1.35),
  end-.01-(end-.342)*(.729*q*q+.109*abs(q))];
 const n=32,points=Array.from({length:n+1},(_,i)=>lip(i*2/n-1));
 const band=(s,y,z,fall=0)=>points.map(([x,a,b])=>[x*s,a+y-fall*(x/w)**2,b+z]);
 const local=([x,y,z])=>[x,y-base,z-.324];
 const warm=mix(chin,0x964950,.235);
 const lipAnchor=J(h),lower=J(jaw);r.smile=[];
 for(const a of [lipAnchor,lower]){
  a.userData.fine=true;
  flex(r,a,'Lip',[[0,0,0]],(x,y,z)=>clamp((abs(x)/width-.244)*1.125)*clamp(((a===lower?z+.324:z)-.24)*7));
  r.smile.push(r.flex.at(-1).nodes[1]);
 }
 const tint=grad(warm,chin);
 const cheek=bear?.061:.013;
 patch(lipAnchor,tint,[band(.71,.004,-.146),band(.994,.002,-.008),band(1,.01,.004),
  band(1.114,.033,.01,.021),band(1.279,.073+cheek*.42,.004,.046),
  band(1.216,.094+cheek,-.029,.052),band(.838,.11+cheek,-.079,.089),
  points.map(([x])=>[x*.72,-.062,.279])],(...v)=>v);
 const seam=points.map(([x,y,z])=>[x,y,z+.004,(.009+(bear?.003:0))*(1-.754*(x/w)**4)]);
 P(lipAnchor,0x321021,seam,.945,7);
 const cavity=band(.739,.005,-.169).map(local);
 patch(lower,0x4c1023,[cavity,band(.89,.002,-.03).map(local),points.map(local)],(...p)=>p);
 const depth=[.079,.141,.07,.092][id];
 const chinRows=[[1,0,0],[1.04,-.211,-.003],[1.036,-.474,-.021],[.896,-.803,-.054],[.726,-1,-.1],[.553,-1.03,-.171]];
 const contour=chinRows.map(([s,y,z])=>band(s,y*depth,z,depth*y*.623).map(local));
 contour.push(points.map(([x])=>[x*.62,-.043,-.102]));
 patch(lower,grad(chin,warm),contour.reverse(),(...v)=>v);
 const size=style?.nose??(bear?.121:rabbit?.046:fox?.057:.061);
 const y=base+(bear?.124:rabbit?.071:.084);
 const nose=J(h,0,y,end+.013);r.nose=nose;
 const height=bear?.073:rabbit?.03:.038;
 const shade=style?.noseTint??(rabbit?0xd61447:0x170e20),light=style?mix(shade,0xeca5ad,.209):rabbit?0xff8f94:0x482435;
 const profile=[[-1,.11,.13,.021],[-.642,.543,.541,.026],[-.147,.912,.697,.011],[.271,1,.66,0],[.648,.784,.496,-.006],[.86,.237,.267,-.013]];
 F(nose,grad(shade,light),profile.map(([t,a,d,z])=>[t*height,size*a,size*d,z]),20);
 for(const k of [-1,1]){
  O(nose,shade,k*size*.539,-.007,size*.602+.009,size*.214,height*.264,.008,-k*.428,10,6);
  if(cat||fox)for(let i=0;i<3;i++){
   const x=.4+i*.123,q=lip(x);
   O(lipAnchor,cat?0x74617c:0xc08586,k*q[0],q[1]+.044+(i%2)*.012,q[2]+.025,.0046,.005,.006,0,7,5);
  }
  if(r.D.id===2)F(h,0xfff6df,[[base-.031,.015,.006,end-.028,k*.021],[base-.024,.019,.012,end-.026,k*.021],[base+.009,.02,.014,end-.029,k*.021]],10);
  if(cat)for(let i=0;i<2;i++){
   const x=.128+.011*i;
   P(h,0xe9dfed,[[k*x,-.183+i*.014,.557,.0037],[k*.276,-.174+i*.02,.498,.0032],
    [k*.524,-.172+i*.034,.398,.0022],[k*(.715-.055*i),-.194+i*.061,.323,.0003]],.69,6);
  }
 }
 O(nose,0xffddd8,-size*.213,height*.546,size*.553,size*.247,height*.091,.004,-.098,10,5);
 if(![7,14,51,55].includes(r.D.id))L(lipAnchor,rabbit?0x871327:0x492233,.0045,[[0,base,end-.005],[0,base+.019,end+.003],[0,y-.022,end+.018]],6);
 const tongue=J(jaw,0,-.021,(end-.324)*.565);r.tongue=tongue;
 O(tongue,grad(0xb7224a,0xff7981),0,0,.009,w*.659,.014,(end-.324)*.231,0,16,8);
 if((fox||bear||cat||r.D.id===5)&&r.D.id!==14){
  const tone=bear?0xda8b52:chin;
  P(h,grad(f,tone),[[0,.039,.368,bear?.146:.094],[0,-.023,.445,bear?.145:.084],[0,y+.016,snout-.031,size*.88],[0,y-.021,snout+.021,size*.462]],.73,12,[0,1,0]);
 }
}
function ear(r,k,f){
 const {D:{face:id},head:h}=r;
 const e=J(h,k*(id===2?.212:.28),.254,-.065);r.ears.push(e);
 if(id===1||r.D.id===45||r.D.id===20){
  if(r.D.look){e.position.y=.35;e.position.z=.044;e.rotation.y=k*.248}
  O(e,f,k*.129,.102,.008,.176,.195,.112);
  O(e,0x542020,k*.138,.113,.063,.133,.137,.063);
  O(e,0xc45c52,k*.138,.096,.092,.094,.084,.049);
  return;
 }
 const rabbit=id===2,fox=id===0;
 e.rotation.z=-k*(rabbit?.249:fox?.324:.427);
 if(rabbit){
  F(e,grad(0xbba5b3,white),[[-.06,.079,.053],[.267,.128,.077],[.73,.158,.099,-.064],[.997,.113,.071,-.145],[1.121,.04,.034,-.188],[1.139,.001,.001,-.204]],16);
  F(e,grad(0xca2158,rose),[[.079,.004,.008,.067],[.39,.097,.022,.071],[.721,.112,.033,.02],[.968,.061,.031,-.084],[1.072,.001,.001,-.121]],14);
  return;
 }
 const tip=fox?.753:.532;
 const levels=[[-.06,.201,.106,0],[.15,.202,.139,0],[.44,.15,.096,-.029],[.76,.085,.054,-.031],[.92,.037,.036,-.018],[1,.001,.001,.001]];
 F(e,t=>mix(f,ink,Math.max(0,(t-.464)*1.84)),levels.map(([y,w,d,z])=>[y*tip,w,d,z]),16);
 F(e,grad(0x9d1533,0xff9694),[[.047,.139,.028,.137],[tip*.306,.148,.029,.093],[tip*.62,.082,.022,.049],[tip*.844,.036,.014,.026],[tip*.934,0,0,.021]],12);
 for(const side of [-1,1])P(e,f,[[.156*side,.02,.128,.041],[.151*side,tip*.32,.098,.031],[.074*side,tip*.71,.043,.017],[0,tip*.95,.014,.001]],.49);
 for(let i=0;i<5;i++){
  const x=(i-2)*.049;
  P(e,grad(0xc396a6,white),[[x,.014,.126,.043],[x*1.13,.14,.158,.053],[x*.799,.214,.15,.021],[x*.712+.067*k,.21+.073*cos(i*3),.136,.001]],.45,8);
 }
}
export function portraitSculpt(r,lod){
 const {head:h,D:{face:id}}=r;
 const fox=id===0,bear=id===1,rabbit=id===2,cat=id===3;
 const f=r.D.look?.coat??[0xfff9f8,0x985134,0xfff6ea,0x54516d][id];
 const chin=faces[r.D.id]?.chin??(r.D.look?(r.D.bird?mix(f,white,.21):mix(f,white,.78)):cat?0xb7afbe:bear?0xe09b64:white);
 F(h,finish(2,grad(r.D.look?mix(f,ink,.67):bear?0x753118:cat?0x302a4a:0xdfccd1,f)),[[-.354,.073,.121,.11],[-.278,rabbit?.348:.313,rabbit?.316:.294,.046],[-.116,rabbit?.503:.494,rabbit?.449:.429,.003],[.069,.521,.465,-.003],[.212,.481,.442,-.024],[.364,.363,.343,-.053],[.46,.229,.193,-.065],[.502,.01,.01,-.072]],32);
 const snout=faces[r.D.id]?.snout??(fox?.718:bear?.701:cat?.621:.56);
 r.gaze=[];r.brows=[];r.pupils=[];r.lids=[];r.catchlights=[];
 if(r.D.bird){
  beak(r,lod);
 }else muzzle(r,chin,snout,f);
 for(const k of [-1,1]){
  if(!r.D.look||[6,20,45,54,55].includes(r.D.id))ear(r,k,f);
  else r.ears.push(J(h,k*.311,.302,-.063));
  eye(r,k,lod);
  if(!rabbit&&!r.D.look){
   // Locks overlap diagonally around the jaw, flowing past the nape.
   for(let i=0;i<5;i++){
    const y=.181-i*.094,tip=(fox?.793:bear?.659:.708)-i*.011+.042*cos(i*2.7);
    const drop=(bear?[-.109,-.284,-.159,-.311,-.338]:fox?[.16,.101,.017,-.022,-.072]:[.176,.059,.096,-.068,-.15])[i];
    const sweep=-.341+.088*sin(i*3.65);
    const bend=bear?.103:.015;
    const lock=(u,v)=>mix(mix(f,ink,.327),i>2?chin:f,.69+.13*sin(6.283*v*3+u*4)+.158*u);
    P(h,finish(2,lock),[
     [k*.259,y+.021,.135,.093],[k*.413,y,.06,.134],[k*.551,y-.014-bend,-.124,.106],
     [k*(tip-.061),y+drop*.629-.41*bend,sweep+.068,.052],[k*tip,y+drop,sweep,.001]],.89,10);
    if(lod>=1)P(h,grad(f,chin),[[k*.414,y+.042,.011,.036],[k*.512,y+.023,-.123,.059],[k*(tip-.094),y+drop*.644-.41*bend,sweep-.08,.043],[k*(tip+.024),y+drop+.054,sweep-.183,.001]],.74);
   }
  }
  // Swept cheek guard hairs. The shorter front layer breaks the comb-like profile.
  if(!r.D.look&&(bear||fox||cat)){
   const top=bear?.124:.042;
   const shade=bear?0x9a4c26:fox?0xe4c6ce:0x676281;
   const high=bear?0xde8941:fox?0xfffcfa:0xbdb7cd;
   const count=lod<0?5:lod<1?8:15;
   for(let i=0;i<count;i++){
    const u=i/(count-1),q=sin(i*4.571),y=top-.336*u;
    const spread=(bear?.183:.255)+.044*q;
    const x=.391-.071*u*u,z=.241-.059*u-.045*cos(i*2.1);
    const d=bear?-.25+.073*q:.041+.137*(1-u)+.06*q;
    const thick=.049+.02*cos(i*4.488);
    const hair=(t,v)=>mix(shade,high,clamp(.19+.55*u+.194*t+.129*cos(13.45*v+i)));
    P(h,finish(2,hair),[[k*(x-.077),y+.022,z-.075,.019],
     [k*x,y,z-.029,thick*.823],[k*(x+.094),y+.231*d,z-.112,thick],
     [k*(x+.123+spread*.378),y+.494*d,z-.229,thick*.613],
     [k*(x+spread),y+d,z-.349+.041*q,.001]],.853,7);
   }
  }
  if(!r.D.look&&(fox||cat)){
   P(h,chin,[[k*.081,-.22,.38,.057],[k*.256,-.214,.324,.122],[k*.431,-.211,.159,.124],[k*.627,-.148,-.066,.046],[k*.793,-.033,-.126,.001]],.75);
   for(let i=0;i<2;i++)P(h,fox?red:0x322344,[[k*.196,-.136-i*.071,.419,.002],[k*.333,-.133-i*.052,.365,.015],[k*.427,-.092-i*.055,.303,.019],[k*.48,-.043-i*.055,.223,.009],[k*.521,.044-i*.046,.099,.001]],.64);
  }
  if(fox&&!r.D.look)P(h,red,[[k*.071,.058,.452,0],[k*.13,.184,.426,.029],[k*.234,.253,.367,.053],[k*.272,.374,.221,.028],[k*.294,.436,.034,0]],.5);
 }
 if(r.D.look)return;
 // Fine hairs around the muzzle, above the eyes and on the inside of the ear.
 for(let k of [-1,1]){
  const tone=fox?0xffeee3:bear?0xf9b36b:cat?0xd4cddc:0xffecdf;
  const shade=fox?0xad4657:bear?0x793320:cat?0x4a365a:0xe389a6;
  if(lod>=0)for(let i=0;i<6;i++){
   const x=.29+i*.022;
   const y=(rabbit?.163:.133)+.039*i;
   P(h,finish(2,grad(shade,tone)),[[k*x,y,.193,.006],[k*(.363+i*.011),y+.041,.239-.022*i,.012],[k*(.451+.056*sin(i*2.9)),y+.076,.131-.009*i,.001]],.499,6);
  }
  if(bear)for(let i=0;i<5;i++){
   const x=.076+.033*i;
   P(h,finish(2,grad(0x773016,0xe9a65a)),[[k*x,-.237,.461,.028],[k*x,-.334,.405,.027],[k*x*1.16,-.469+.027*cos(i*4.15),.352,.002]],.635,7);
  }
  if(fox||cat){
   for(let i=0;i<3;i++){
    const y=-.188+.024*i;
    P(h,tone,[[k*.191,y,.538,.0032],[k*.368,y+.008,.459,.0031],[k*.502,y+.014*i,.346,.002],[k*.699,y+.027*i,.227,.0002]],.661,6);
   }
  }
 }
 if(cat)for(let k of [-1,1]){
  P(h,finish(2,grad(0x191537,0x312859)),[[k*.081,.086,.454,.004],[k*.216,.164,.398,.028],[k*.329,.201,.329,.039],[k*.466,.269,.128,.002]],.399,8);
 }
 if(rabbit)for(let i=0;i<6;i++){
  const a=i*PI/3;
  const leaf=J(h,-.42+.034*sin(a),.32+.034*cos(a),.169);leaf.rotation.z=-a;
  P(leaf,grad(0xf99db0,0xfff9f2),[[0,0,0,.018],[0,.056,.031,.038],[0,.101,.063,.029],[0,.119,.078,.001]],.473,8);
  O(h,0xffcc53,-.42,.321,.25,.043,.045,.02);
 }

 // Individual locks follow the crown instead of forming a straight shelf.
 for(let layer=0;layer<3;layer++)for(let i=-3;i<=3;i++){
  const q=i/3,x=q*(rabbit?.373:.536),z=-.551+.221*q*q;
  const y=.386-layer*.127-.11*q*q,fall=.269+.127*cos(i*2.827+layer*4.095);
  const c=mix(f,ink,.105+.096*layer),d=.113*sin(i*5.421+layer*1.168);
  P(h,finish(2,grad(c,f)),[[q*.113,y-.11,.042,.071],[q*.228,y+.046,-.103,.142],[q*.315,y+.004,z+.124,.15],[x*.798,y-fall*.47,z,.123],
   [x+.054,y-fall*.791,z-.042,.062],[x+d+.049,y-fall,z-.179+.041*i,.002]],.898,11);
 }
 if(rabbit){
  // Swept side fringe, gold circlet and faceted jade diadem.
  for(let i=0;i<5;i++){
   const off=i*.059;
   P(h,grad(0xf5cdd1,0xfff9ee),[[-.206+off,.356,-.103,.068],[-.182+off,.466-off*.343,.111,.094],
    [.071+off,.417-off*.481,.242,.097],[.26+off*.671,.341-off*.417,.258,.063],
    [.414+off*.371,.214-off*.672,.207,.002]],.754,12,[0,1,0]);
  }
  for(const k of [-1,1]){
   L(h,gold,.013,[[0,.221,.442],[k*.186,.294,.376],[k*.307,.317,.257],[k*.441,.251,.15],[k*.461,.236,-.102]]);
   P(h,grad(0x0b6251,0x33e2ab),[[k*.028,.287,.413,.004],[k*.078,.337,.37,.036],[k*.126,.414,.304,.001]],.366);
  }
  G(h,gold,0,.273,.423,.064,.125);G(h,0x02c398,0,.268,.46,.039,.079);
  O(h,white,-.007,.285,.484,.009);
  for(let k of [-1,1])for(let n=0;n<3;n++){
   const x=.164+n*.083;
   P(h,finish(2,grad(0xe4c0bf,white)),[[k*x,.217,-.323,.093],[k*(x+.043),.047,-.415,.148],
    [k*(x+.122),-.261,-.339,.106],[k*(x+.327),-.348,-.452,.061],[k*(x+.455),-.263+n*.069,-.574,.002]],.65);
  }
 }
 if(bear){
  for(let k of [-1,1]){
   for(let j=0;j<3;j++){
    const x=.283+j*.077,z=.284-j*.07;
    P(h,finish(2,grad(0xc9743a,0x5d2118)),[[k*x,-.106,z,.044],[k*(x+.045),-.194,z+.052,.093],
     [k*(x+.08),-.297,z+.034,.106],[k*(x+.086),-.394,z-.033,.062],[k*(x+.141),-.486-j*.018,z-.127,.001]],.764,10);
   }
   for(let n=0;n<2;n++)P(h,grad(0x663121,0xa65a34),[[k*.039,.106+n*.04,.459,.007],
    [k*.147,.165+n*.06,.416,.023],[k*.263,.205+n*.059,.355,.013],[k*.312,.274+n*.04,.242,.001]],.52,9);
  }
  for(let i=-4;i<=4;i++){
   const x=i*.061,y=.038*cos(2.553*i)+.029*abs(i);
   P(h,finish(2,grad(0x9e4e25,0x3e1819)),[[x*.916,-.229,.381,.038],[x,-.306,.367,.066],[x*1.132,-.419+.31*y,.301,.056],
    [x*1.364+.016,-.59+y,.22,.002]],.935,10);
  }
  // Ring and braided side lock on the right ear.
  const j=J(h,.477,-.128,.237);r.ties.push(j);
  for(let k of [-1,1]){
   P(j,grad(0xa65126,0x3f1b1b),Array.from({length:11},(_,n)=>[.033*k*cos(n*1.42),-.043*n,.032*k*sin(n*1.42),.042-.001*n]),1,10);
  }
  for(let y of [-.028,-.356])B(j,gold,0,y,0,.072,.076,.022);
  G(j,0x19bda0,0,-.423,.059,.043,.073);
 }
 if(fox){
  for(const k of [-1,1])for(let i=0;i<3;i++){
   const x=.079*i;
   P(h,finish(2,grad(0xfffbf3,0xe3c7d4)),[[k*(x+.023),.347,.243,.047],[k*(x+.048),.448,.109,.087],
    [k*(x+.043),.511-i*.023,-.113,.081],[k*(x+.059),.562-i*.036,-.32,.031],
    [k*(x+.114),.647-i*.044,-.457,.001]],.635,9,[0,1,0]);
  }
 }
 if(rabbit)for(let k of [-1,1]){
  for(let i=0;i<3;i++)P(h,grad(0xe5b7bc,white),[[k*.343,-.12,.093,.079],[k*.449,-.103-i*.048,.077,.079],
   [k*.518,-.068-i*.064,-.048,.052],[k*(.622-.026*i),-.058-i*.082,-.103,.001]],.75);
  for(let i=0;i<3;i++)O(h,0xf59288,k*(.281+i*.034),-.164+i*.018,.366-i*.023,.01,.017,.007,-k*.31);
 }
 if(fox){
  // A single curved vermilion flame between the two swept markings.
  P(h,grad(0xb80221,0xff2e33),[[0,.106,.461,.003],[.015,.169,.448,.038],
   [.012,.222,.429,.058],[-.027,.287,.391,.046],[-.037,.344,.328,.019],[.01,.429,.228,.002]],.379,12);
  P(h,white,[[0,.124,.472,.002],[.021,.18,.468,.017],[.027,.225,.45,.011],[.011,.265,.423,.001]],.354,9);
  const j=J(h,-.508,.179,.303);j.scale.setScalar(1.16);r.ties.push(j);
  for(const hand of [-1,1]){
   P(j,grad(0x860513,red),[[0,.035,.01,.011],[hand*.06,.102,.017,.024],[hand*.084,.134,.01,.023],
    [hand*.114,.088,.013,.024],[hand*.056,.054,.043,.021],[0,.043,.02,.018]],.74,9);
  }
  O(j,red,0,.043,0,.047);O(j,gold,0,-.062,0,.102,.098,.103,0,20,11);
  L(j,0x411124,.007,[[0,-.111,.087],[0,-.129,.076],[0,-.143,.053],[0,-.16,.006]]);
  for(let i=0;i<6;i++)O(j,0xb96813,.091*sin(i*PI/3),-.028,.091*cos(i*PI/3),.007);
  B(j,0xffeb8a,0,-.064,0,.108,.108,.009);O(j,ink,0,-.111,.087,.014);
  for(let n=-2;n<=2;n++)P(j,grad(0x910321,scarletTone(n)),[[0,-.145,.037,.018],[n*.018,-.22,.066,.023],[n*.026,-.368,.07,.021],[n*.032,-.449+.015*n,.061,.002]],.84,7);
  B(j,gold,0,-.213,.063,.052,.041,.016);
 }
 if(rabbit){
  const flower=J(h,-.317,.276,.281);
  for(let layer=0;layer<2;layer++)for(let i=0;i<6;i++){
   const a=i*PI/3+layer*.497,petal=J(flower,0,0,.032*layer);
   petal.rotation.z=a;petal.scale.setScalar(layer?.717:1);
   P(petal,grad(0xf89188,0xfffffb),[[0,0,0,.018],[0,.061,.013,.05],[0,.143,.024,.073],
    [0,.193,.019,.048],[0,.236,.004,.002]],.366,9);
   if(lod>=1)P(petal,grad(0xeb665c,0xffebce),[[0,.043,.018,.006],[0,.12,.05,.004],[0,.192,.041,.001]],.62,6);
  }
  for(let i=0;i<10;i++){
   const x=.081*cos(i*.628),y=.081*sin(i*.628);
   L(flower,gold,.004,[[0,0,.049],[x,y,.11]],5);O(flower,0xffc957,x,y,.11,.013,.014,.009,0,7,5);
  }
  O(flower,gold,0,0,.055,.069,.069,.029);
  O(flower,0x1de0ac,0,0,.09,.049);
  const pin=J(flower,-.131,-.029,0);r.ties.push(pin);
  for(let n=0;n<2;n++){
   const x=-.044-.055*n,y=-.47+.112*n;
   L(pin,gold,.009,[[0,0,0],[x,-.184,.011],[x,y,.042]]);
   for(let q=1;q<=4;q++)O(pin,q===4?0x00b59a:gold,x,q*y/4,.043,q===4?.029:.016);
   G(pin,0x0bdbb7,x,y-.062,.043,.031,.061);
  }
  P(flower,0x14ac51,[[0,0,0,.018],[-.169,.04,-.031,.076],[-.356,.142,-.122,.001]],.62);
 }
 if(cat){
  for(let k of [-1,1]){
   const pin=J(h,k*.469,.204,.123);pin.rotation.y=k*1.111;
   O(pin,0x331627,0,0,0,.087,.109,.066);
   G(pin,gold,0,0,.055,.073,.102);G(pin,0x00d3db,0,0,.094,.035,.063);
  }
  B(h,ink,0,.227,0,.506,.414,.062);B(h,gold,0,.264,0,.508,.415,.013);
  for(let k of [-1,1]){
   const g=J(h,k*.202,.242,.389);g.rotation.set(-.413,k*.399,0,'YXZ');
   O(g,ink,0,0,0,.188,.161,.12);
   O(g,gold,0,0,.034,.186,.157,.111);
   O(g,ink,0,0,.099,.149,.124,.072);
   O(g,grad(0x00edff,0x052a73),0,0,.101,.14,.114,.089,0,22,12);
   for(const [x,y,z,paint] of [[.147,.122,.134,gold],[.137,.113,.146,0x96edfb],[.174,.143,.095,0xffc649]]){
    const edge=Array.from({length:31},(_,i)=>[x*cos(i*PI/15),y*sin(i*PI/15),z]);
    L(g,paint,.006,edge,5);
   }
   for(let i=0;i<5;i++){
    const a=PI*.97+i*.175;
    L(g,0xb9ffff,.0024,[[.089*cos(a),.072*sin(a),.171],[.11*cos(a),.089*sin(a),.157]],4);
   }
   O(g,white,-.04,.04,.18,.054,.018,.007,.6);
   O(g,0x78fbff,.076,-.049,.157,.033,.011,.009,.659);
   for(let n=0;n<8;n++){
    const a=PI*n*.25;
    O(g,0xffebaa,.163*sin(a),.136*cos(a),.086,.014);
   }
  }
 }
}
function scarletTone(i){return i%2?0xf72426:0xb90025}

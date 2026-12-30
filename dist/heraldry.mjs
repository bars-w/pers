// Species-specific surfaces and moving accessories. +Z is the direction of gaze.
import {joint as J,oval as O,plume as P,thread as L,gem as G,band as B,patch,mix} from './sculpt.mjs';
import {finish} from './brocade.mjs';
const gold=0xf5ab39,light=0xffdc76,ink=0x20182f,white=0xfff6e2;
const {sin,cos,PI}=Math;
const grad=(a,b)=>t=>mix(a,b,t);
const fur=(a,b)=>finish(2,grad(a,b));
const enamel=c=>finish(1,grad(mix(c,ink,.69),c));
function feathers(r,k,lod){
 const {id,look:{coat,accent,dye}}=r.D;
 const wing=J(r.body,.113*k,.53,-.115);r.wings.push(wing);
 const span=id===28?1.49:id===17?.86:id===33?1.13:1.23;
 for(let layer=0;layer<2;layer++){
  const n=layer?6:9;
  for(let i=0;i<n;i++){
   const u=i/(n-1),len=span*(1-.651*u)*(1-.32*layer),y=(id===17?.25:.63)-u*.963;
   const shade=layer?mix(coat,dye,.47):mix(coat,accent,.91);
   const p=[[0,0,0,.032],[k*len*.313,.079,-.04,.082],[k*len*.58,.114+y*.37,-.087,.107],
    [k*len*.88,.079+y*.73,-.148,.057],[k*len,y,-.211,.002]];
   p.forEach(v=>v[2]+=.055*layer-.011*i);
   P(wing,fur(shade,layer?coat:mix(accent,white,.43)),p,.291,9);
   if(lod>=0)L(wing,i%3?mix(shade,white,.46):gold,.006,p.slice(1).map(([x,y,z])=>[x,y,z+.022]),5);
  }
 }
}
function insectWings(r,k){
 const {id,look:{dye,iris}}=r.D;
 const j=J(r.body,k*.104,.482,-.163);r.wings.push(j);
 for(const l of [0,1]){
  const m=J(j,0,0,-.035*l);
  m.rotation.z=k*(l?-.411:.689);
  const a=(id===22?.745:1.03)*(l?.823:1),b=id===22?.142:l?.271:.284;
  const path=Array.from({length:25},(_,i)=>{
   const u=i/24,x=k*a*u,w=b*Math.pow(Math.sin(PI*u),.62)*(.673+.62*u);
   return [[x,-w,-.076*u],[x,0,.05*sin(PI*u)],[x,w,-.076*u]];
  });
  patch(m,finish(0,(u,v)=>mix(id===22?0xb7f0ff:dye,iris,.195+.536*u+.151*cos(v*PI*9))),path,(...p)=>p);
  for(const d of [0,2])L(m,id===22?light:ink,.016,path.map(q=>q[d]));
  L(m,light,.008,path.map(q=>q[1]));
  for(let n=0;n<4;n++){
   const pos=path[7+n*4];
   for(const d of [0,2])L(m,white,.004,[pos[1],path[11+n*4][d]]);
  }
  if(id===40){
   O(m,ink,k*.694*a,.01,.05,.097,.123,.025);
   O(m,light,k*.694*a,.01,.069,.074,.098,.016);
   G(m,iris,k*.694*a,.013,.087,.052,.084);
  }
 }
}
function headdress(r,k,ear){
 const {id,bird,look:{accent,coat,iris,dye}}=r.D,h=r.head;
 if(bird){
  for(let n=0;n<5;n++){
   const a=.048*n;
   P(h,fur(coat,accent),[[k*.163,.37-a,.107,.081],[k*.377,.394-a*1.44,.023,.118],
    [k*.525,.396-a*2.7,-.181,.119],[k*.611,.441-a*3.97,-.294,.047],[k*(.777-.48*a),.574-a*4.74,-.466,.002]],.673,9);
  }
  for(let i=0;i<3;i++)P(ear,grad(i===1?gold:coat,accent),[[0,0,0,.04],[k*.09,.109,.033,.068],[k*(.13+i*.074),.206-i*.052,-.08,.054],[k*(.187+i*.124),(id===17?.558:.327)-.097*i,-.308,.001]],.548);
  if(id===17){
   const rim=Array.from({length:33},(_,i)=>{
    const a=PI*i/16,x=.194*sin(a);
    return [k*(.234+x),.003+.168*cos(a),.451-.413*x-x*x*.94];
   });
   L(h,gold,.011,rim);
  }
 }
 if(id===5){
  ear.scale.set(1.47,1.128,1.19);
  const antler=[[0,.001,0,.074],[k*.103,.309,-.058,.061],[k*.268,.477,-.109,.047],[k*.367,.727,-.167,.031],[k*.333,.97,-.135,.002]];
  P(ear,grad(0x743228,light),antler,.97,12);
  for(let n=0;n<3;n++){
   const [x,y,z]=antler[n+1];
   P(ear,grad(0xa3672b,light),[[x,y,z,.041],[x-k*.093,y+.117,z+.076,.027],[x-k*.109,y+.236,z+.072,.001]],.971);
  }
  P(h,fur(coat,accent),[[k*.327,.174,0,.093],[k*.511,.202,.003,.121],[k*.727,.388,-.174,.001]],.511);
  L(ear,gold,.012,[[0,.106,.022],[k*.186,.051,.157],[k*.247,-.19,.188]]);
  G(ear,iris,k*.247,-.219,.188,.043,.087);
 }
 if(id===22||id===40){
  P(ear,ink,[[0,0,0,.04],[k*.021,.147,.02,.031],[k*.169,.408,-.01,.018],[k*.366,.477,-.047,.015]],.95);
  if(id===40)for(let n=0;n<5;n++)P(ear,grad(accent,0xffc7fa),[[k*.029,.19,0,.043],[k*(.104+.051*n),.40,-.04,.055],[k*(.069+.078*n),.743-n*.036,-.104,.001]],.57);
  else O(ear,gold,k*.366,.477,-.047,.074,.093,.069);
 }
 if(id===14||id===55){
  const boar=id===55;
  P(ear,grad(boar?ink:0x862b2e,boar?0xff7350:light),[[0,0,0,.103],[k*.106,.113,0,.129],[k*.21,.245,-.124,.087],[k*.27,.397,-.27,.048],[k*.214,boar?.412:.691,-.336,.002]],.886,11);
  P(r.jaw,grad(0xbe7953,white),[[k*.194,-.087,.117,.038],[k*.267,-.05,.212,.074],[k*.307,.029,.276,.051],[k*.318,boar?(k<0?.125:.229):.128,.288,.001]],.928,10);
  if(!boar){
   P(h,grad(0xb72d20,0xff8a30),[[k*.083,-.044,.304,.167],[k*.121,-.047,.54,.144],[k*.132,-.068,.829,.111],[k*.078,-.113,.926,.048]],.748,12,[0,1,0]);
   O(h,ink,k*.128,.016,.818,.046,.023,.064);
   for(let i=0;i<3;i++)P(h,grad(0xffaa45,white),[[k*(.241-.04*i),-.128,.524+.128*i,.044],[k*(.264-.042*i),-.264,.593+.117*i,.003]],.788);
   ear.scale.set(1.168,1.07,1.628);
  }
  if(boar){
   O(h,0xc96a6a,0,-.112,.703,.174,.098,.059);
   O(h,ink,k*.069,-.101,.753,.032,.053,.013);
  }
 }
 if(id===51){
  for(let i=0;i<3;i++){
   const y=.149-.213*i;
   P(ear,grad(0x924392,0xffb5cc),[[0,-.179,0,.081],[k*.191,y-.195,.013,.093],[k*.389,y-.123,.046,.054],[k*.58,y+.054-.048*i,-.043,.002]],.67,11);
   for(let j=0;j<4;j++)P(ear,grad(0xed688b,white),[[k*(.18+.061*j),y-.179+.021*j,.055,.043],[k*(.18+.061*j),y+.013+.04*j,.041,.002]],.655);
  }
 }
 if(id===36){
  for(let n=0;n<5;n++)P(h,white,[[k*.16,-.144+n*.013,.592,.006],[k*.36,-.194+n*.033,.557,.006],[k*.73,-.276+n*.068,.433,.001]],.88,6);
  for(let n=0;n<3;n++)G(ear,n===1?iris:0xaadfff,k*.119*n,.163-.079*n,.017,.106,.315-.056*n);
 }
 if(id===7){
  for(let i=0;i<5;i++){
   const x=k*(.028+i*.079);
   P(h,fur(0x124d4c,0xc9f76c),[[x,.33,-.011,.052],[x*1.3,.51-.032*i,-.084,.111],[x*1.73,.744-.046*i,-.213,.001]],.488);
  }
  for(let n=0;n<3;n++)G(h,accent,k*(.307+.05*n),-.087-.039*n,.358-.067*n,.033);
 }
 if(id===20||id===28||id===54){
  L(h,gold,.021,[[0,.216,.451],[k*.186,.277,.386],[k*.362,.292,.219],[k*.474,.236,.097]]);
  for(let i=0;i<3;i++){
   const x=.117*i,z=.427-.032*i;
   P(h,grad(gold,light),[[k*x,.239,z,.038],[k*(x+.021),.319,z-.067,.062],[k*x*1.37,.636-i*.083,z-.237,.003]],.398);
  }
  G(h,iris,0,.292,.449,.057,.091);
 }
 if(id===45){
  for(let n=0;n<3;n++)P(h,ink,[[k*.191,-.141-n*.038,.431,.003],[k*.376,-.133-n*.026,.311,.024],[k*.499,-.033-n*.041,.193,.006]],.584);
  for(let i=0;i<3;i++)P(h,ink,[[k*(.01+.083*i),.414,.239,.026],[k*(.016+.09*i),.283,.376-.039*i,.043],[k*(.011+.057*i),.123+.049*i,.46-.027*i,.002]],.54);
 }
 if(id===6){
  const lens=J(h,k*.202,.237,.386);lens.rotation.set(-.389,k*.368,0,'YXZ');
  O(lens,ink,0,0,0,.202,.139,.108);O(lens,gold,0,0,.046,.191,.127,.091);
  O(lens,enamel(0x47bff9),0,0,.078,.164,.107,.076);
  O(lens,white,-.027,.023,.149,.061,.012,.008,.47);
 }
}
export function ornaments(r,lod){
 const {id,look:{coat,accent,iris,dye}}=r.D,h=r.head;

 const mane=id===20,wild=[6,20,45,54,14,55].includes(id);
 for(const k of [-1,1]){
  const ear=r.ears[k>0?1:0];
  if(wild||r.D.bird){
   for(let i=0;i<(mane?12:6);i++){
    const u=i/(mane?11:5),y=.307-.537*u,x=.334+.095*sin(u*PI);
    const len=(mane?.497:.321)+.082*cos(i*4.283);
    const drop=mane?.264-.87*u:.213-.396*u;
    const c=mane?mix(0xd96a1c,0x793624,u):mix(coat,accent,.13+.194*sin(PI*u));
    P(h,fur(c,mane?0xffbe5b:mix(coat,white,.24)),[[k*x,y,.086,.084],[k*(x+.094),y+.029,.06,.133],
     [k*(x+.171),y+.46*drop,-.094,.137],[k*(x+.637*len),y+.73*drop,-.277,.093],
     [k*(x+len),y+drop,-.419,.001]],.824,10);
   }
  }
  headdress(r,k,ear);
  if(r.D.bird)feathers(r,k,lod);
  if(id===14)drakeWing(r,k);
  if(id===22||id===40)insectWings(r,k);
 }

 for(let i=-3;i<=3;i++){
  const t=i/3,x=.334*t,y=.471-.092*t*t;
  const crown=id===14||id===4||id===33||id===55;
  P(h,fur(coat,crown||mane?accent:mix(coat,white,.151)),[[x*.53,y-.101,.032,.069],[x*.814,y,.032,.134],
   [x,y+.079,-.181,.119],[x+.043,y+(crown?.233:.045),-.357,.056],
   [x+.066,y+(crown?.44-.13*Math.abs(t):.076),-.654,.001]],.844,10,[0,1,0]);
 }

 if(id===7){
  O(h,fur(0x2d683a,0xb7d880),0,-.091,.611,.223,.126,.184);
  for(let k of [-1,1])O(h,ink,.073*k,-.078,.785,.016,.027,.009);
 }
}
function drakeWing(r,k){
 const wing=J(r.body,.12*k,.49,-.127);r.wings.push(wing);
 const wrist=[k*.479,.568,-.129];
 const tips=[[1.27,.655],[1.121,.202],[.89,-.198],[.605,-.411],[.231,-.266]];
 const point=(i,t)=>[k*(.479+(tips[i][0]-.479)*t),.568+(tips[i][1]-.568)*t,-.129-.224*t];
 for(let i=0;i<tips.length;i++){
  if(i)patch(wing,finish(0,(u,v)=>mix(0x750d32,0xfa6334,.139+.476*u+.169*cos(v*PI*7))),
   Array.from({length:9},(_,n)=>{
    const t=n/8,a=point(i-1,t),b=point(i,t);
    return Array.from({length:9},(_,j)=>{
     const v=j/8,c=sin(v*PI);
     return a.map((x,q)=>x*(1-v)+b[q]*v+[0,.146*t**3*c,.061*t*c][q]);
    });
   }),(...v)=>v);
  P(wing,grad(0x3f112b,0xffac54),[[...wrist,.054],[...point(i,.36),.033],[...point(i,.93),.017],[...point(i,1.08),.001]],.876);
 }
 P(wing,grad(0x4c1026,gold),[[0,0,0,.071],[k*.276,.404,-.064,.074],[...wrist,.079],[k*.532,.758,-.093,.001]],.86);
}

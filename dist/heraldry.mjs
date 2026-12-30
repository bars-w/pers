// Species-specific surfaces and moving accessories. +Z is the direction of gaze.
import {joint as J,oval as O,plume as P,thread as L,gem as G,band as B,patch,mix} from './sculpt.mjs';
import {visage} from './visage.mjs';
import {finish} from './brocade.mjs';
const gold=0xf5ab39,light=0xffdc76,ink=0x20182f,white=0xfff6e2;
const {sin,cos,PI,abs}=Math;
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
  const at=(u,v,r=0)=>{
   const w=b*Math.pow(Math.max(0,sin(PI*u)),.62)*(.673+.62*u);
   return [k*a*u,v*w,.061*sin(PI*u)*(1-v*v)-.076*u+r];
  };
  const path=Array.from({length:33},(_,i)=>Array.from({length:15},(_,j)=>at(i/32,j/7-1)));
  patch(m,finish(0,(u,v)=>{
   const y=abs(2*v*15/14-1);
   if(id===22)return mix(0x5ca7dc,0xc0fbff,.742-.354*y+.17*cos(u*21+v*16));
   const edge=u>.9||y>.839||u<.1;
   return edge?mix(0x25163e,0x793689,u):mix(dye,iris,.262+.371*u+.217*cos(v*27+u*5));
  }),path,(...p)=>p);
  const strip=v=>Array.from({length:29},(_,i)=>at(i/28,v,.009));
  for(const d of [-1,1]){
   L(m,id===22?light:ink,.014,strip(d));
   L(m,id===22?white:0xf9a8f4,.005,strip(d*.798));
   for(let i=0;i<5;i++){
    const t=.279+.125*i;
    L(m,id===22?white:0x471553,.006,[at(t-.189,0,.009),at(t-.048,d*.46,.013),at(t,d*.821,.012)]);
    if(id===40)O(m,i%2?light:0xff9fdf,...at(t+.029,d*.906,.018),.015+.009*sin(PI*t),.013,.009,0,7,5);
   }
  }
  L(m,light,.008,strip(0));
  if(id===40){
   // A pair of concentric eyespots with an off-axis catchlight.
   const jewel=J(m,...at(.694,0,.006));jewel.rotation.z=-k*.284;
   for(const [w,h,z,col] of [[.147,.169,0,ink],[.136,.154,.012,light],[.111,.139,.023,0xd261a9],[.088,.106,.039,0x302254],[.061,.079,.049,iris]]){
    O(jewel,col,0,0,z,w,h,.025,0,16,8);
   }
   O(jewel,white,-.016,.031,.081,.017,.024,.004);
   for(let s=0;s<3;s++)G(m,s%2?gold:light,...at(.329+s*.087,0,.018),.011+.006*s,.018+.022*s);
  }
 }
}
function headdress(r,k,ear){
 const {id,bird,look:{accent,coat,iris,dye}}=r.D,h=r.head;
 if(bird){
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
  if(boar)P(r.jaw,grad(0xbe7953,white),[[k*.194,-.087,.117,.038],[k*.267,-.05,.212,.074],[k*.307,.029,.276,.051],[k*.318,boar?(k<0?.125:.229):.128,.288,.001]],.928,10);
  if(!boar)ear.scale.set(1.134,1.08,1.645);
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
 if(id===28){
  L(h,gold,.021,[[0,.216,.451],[k*.186,.277,.386],[k*.362,.292,.219],[k*.474,.236,.097]]);
  for(let i=0;i<3;i++){
   const x=.117*i,z=.427-.032*i;
   P(h,grad(gold,light),[[k*x,.239,z,.038],[k*(x+.021),.319,z-.067,.062],[k*x*1.37,.636-i*.083,z-.237,.003]],.398);
  }
  G(h,iris,0,.292,.449,.057,.091);
 }
 if(id===6){
  const lens=J(h,k*.202,.237,.386);lens.rotation.set(-.389,k*.368,0,'YXZ');
  O(lens,ink,0,0,0,.202,.139,.108);O(lens,gold,0,0,.046,.191,.127,.091);
  O(lens,enamel(0x47bff9),0,0,.078,.164,.107,.076);
  O(lens,white,-.027,.023,.149,.061,.012,.008,.47);
 }
}
export function ornaments(r,lod){
 const {id}=r.D;

 for(const k of [-1,1]){
  const ear=r.ears[k>0?1:0];
  headdress(r,k,ear);
  if(r.D.bird)feathers(r,k,lod);
  if(id===14)drakeWing(r,k);
  if(id===22||id===40)insectWings(r,k);
 }

 visage(r,lod);
}
function drakeWing(r,k){
 const wing=J(r.body,.12*k,.49,-.127);r.wings.push(wing);
 const wrist=[k*.479,.568,-.129];
 const tips=[[1.27,.655],[1.121,.202],[.89,-.198],[.605,-.411],[.231,-.266]];
 const point=(i,t)=>[k*(.479+(tips[i][0]-.479)*t),.568+(tips[i][1]-.568)*t,-.129-.224*t];
 for(let i=0;i<tips.length;i++){
  if(i)patch(wing,finish(0,(u,v)=>mix(0x4b0d2b,0xff6532,.026+.513*u*u+.183*sin(v*PI)+.061*cos(v*PI*9))),
   Array.from({length:9},(_,n)=>{
    const t=n/8,a=point(i-1,t),b=point(i,t);
    return Array.from({length:9},(_,j)=>{
     const v=j/8,c=sin(v*PI);
     return a.map((x,q)=>x*(1-v)+b[q]*v+[0,.146*t**3*c,.061*t*c][q]);
    });
   }),(...v)=>v);
  if(i)for(const d of [.278,.648]){
   const veins=Array.from({length:11},(_,n)=>{
    const t=d+(1-d)*n/10,v=.37*n/10,a=point(i-1,t),b=point(i,t),f=sin(PI*v);
    return [...a.map((x,q)=>x*(1-v)+b[q]*v+[0,.146*t**3*f,.061*t*f+.004][q]),.011-.009*n/10];
   });
   P(wing,grad(0xf5793a,0xac2523),veins,.48,6);
  }
  P(wing,grad(0x3f112b,0xffac54),[[...wrist,.054],[...point(i,.36),.033],[...point(i,.93),.017],[...point(i,1.08),.001]],.876);
 }
 P(wing,grad(0x4c1026,gold),[[0,0,0,.071],[k*.276,.404,-.064,.074],[...wrist,.079],[k*.532,.758,-.093,.001]],.86);
}

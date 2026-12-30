import {deform} from './drape.mjs';
const {sin,cos,PI}=Math,tau=2*PI;
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x);
const beat=(p,a,b,c)=>smooth((p-a)/(b-a))*smooth((c-p)/(c-b));
// Forward knee for the hind legs, backward knee for the forelegs. Foot sockets
// stay fixed throughout the idle cycle while the pelvis follows breathing.
function plant({hip,knee,ankle,k,x,z,a,b,bend},height,step,raise){
 const dy=height-.115-raise,dz=z+step;
 const flex=bend*Math.acos(Math.min(1,Math.max(-1,(dy*dy+x*x+dz*dz-a*a-b*b)/(2*a*b))));
 const pitch=Math.atan2(dz,Math.hypot(x,dy))+Math.atan2(b*sin(flex),a+b*cos(flex));
 hip.rotation.set(-pitch,0,Math.atan2(x,dy),'YZX');knee.rotation.x=flex;
 ankle.quaternion.copy(hip.quaternion).multiply(knee.quaternion).invert();
 ankle.rotateY(.097*k);
}
function face(r,a,aim,hit,lose,joy,call,show,p){
 const id=r.D.id,playful=[5,22,36,40,51,54].includes(id),fierce=[6,14,20,45,55].includes(id);
 const inhale=sin(a-.341),look=beat((a/tau%1+1)%1,.041,.19,.427);
 const greet=show?beat(p,.125,.451,.897):0,delight=(playful?.046:.022)*joy+(playful?.042:.014)*greet;
 for(const corner of r.smile)corner.position.y=delight-.016*hit-.013*aim+.004*inhale;
 if(r.nose)r.nose.scale.set(1+.036*inhale+.11*aim,1-.051*call,1+.019*inhale);
 r.tongue.position.y=-.018+.016*call+.011*joy+.007*greet;
 r.tongue.scale.y=.536+.593*call+.412*joy;
 const blink=beat((a/tau%1+1)%1,.698,.743,.79);
 const tight=Math.max(blink,.867*hit,lose);
 // A bow closes gently, a dance follows the hand, the sea spirit
 // narrows her eyes on the return. The fox and bee wink with one eye.
 const wink=!show?0:id===5?beat(p,.316,.495,.71)*.971:
  id===40?beat(p,.125,.212,.309)*.862:id===51?beat(p,.507,.649,.82)*.659:
  beat(p,.29,.404,.601);
 r.jaw.rotation.x=.019+.011*sin(a)+(fierce?.411:.241)*call+.104*hit+.151*joy;
 for(let i=0;i<2;i++){
  const k=i?1:-1,dx=(.021*sin(a-.49)+.016*look)*(1-aim)-.017*k,dy=.006*cos(a)+.009*joy+.004*greet;
  const shut=Math.max(tight,playful?wink*((id===54||id===22)&&!i?.031:.844):0);
  const up=shut+(1-shut)*((fierce?.286:.163)*aim+.069*joy+.027*look);
  const down=shut+(1-shut)*(.168*joy+.078*aim+.062*greet);
  const lid=r.lids[i];
  r.eyes[i].scale.y=Math.max(.018,1-(up+down)*.5);
  r.eyes[i].position.y=(down-up)*.5*lid.ht;
  lid.upper.position.y=-1.015*lid.ht*up;lid.lower.position.y=1.011*lid.ht*down;
  r.gaze[i].position.set(dx,dy,-1.1*dx*dx);r.gaze[i].rotation.y=2.2*dx;
  r.pupils[i].scale.x=1+.069*sin(a)-.213*aim+.138*joy;
  r.catchlights[i].position.set(.83*dx,.83*dy,-1.1*dx*dx-.033*up);
  r.brows[i].position.y=r.brows[i].userData.rest+.008*cos(a+i)+.022*joy+.014*hit-.039*aim;
  r.brows[i].rotation.z=k*(.114*aim-.21*joy);
  const ear=r.ears[i];ear.rotation.z=ear.userData.rest+k*(.062*sin(2*a+i)-.172*aim-.351*lose+.142*beat(((a/tau+.467*i)%1+1)%1,.303,.373,.465));
 }
}
export function animateSpecies(r,t,{pose,p,active,travel,stunned,loop}){
 const {id,look}=r.D,still=pose==='idle',show=pose==='signature';
 const a=tau*(loop&&!still?p:t/look.period)+id*.931,s=sin(a),c=cos(a);
 const hit=pose==='hit'?beat(p,0,.207,1):0,guard=pose==='guard'?beat(p,0,.382,1):0;
 const lose=pose==='defeat'?smooth(p*1.61):0,joy=pose==='victory'?sin(PI*p):0;
 const attack=!['idle','guard','hit','defeat','victory'].includes(pose);
 const wind=attack?beat(p,0,.222,.458):0,drive=attack?beat(p,.237,.47,.746):0;
 const ease=attack?beat(p,.46,.686,1):0,cast=attack?beat(p,.066,.427,.923):0;
 const leap=attack?beat(p,.159,.348,.551):0,spin=attack?sin(p*PI)*sin(tau*p):0;
 const channel=['bloom','bless','bind','siphon'].includes(pose),burst=pose==='nova';
 const big=['nova','inferno','eclipse','thunder','tide','cyclone','radiance','quake'].includes(pose);
 const soar=pose==='pounce'||pose==='slam',wide=pose==='sweep'||pose==='claw';
 const fly=[4,17,22,33,40,51].includes(id),quad=r.limbs.length===4;
 const aim=Math.min(1,cast+.45*guard+(active?.253:0));
 let bend=.027*s-.253*wind+.282*drive+.136*guard-.39*hit+.568*lose-.125*joy;
 let yaw=.053*c+.373*wind-.398*drive-.109*ease+.184*hit+spin*(wide?.781:.118);
 let roll=.029*sin(a+.7)+.116*hit+.26*lose+.143*spin;
 let up=(fly?.068:id===7?.009:.017)*s,forward=0,shift=0,nod=.043*c+.186*guard-.256*joy+.306*lose;
 const dash=(soar?.447:big?.271:.073)*leap;
 if(show){
  yaw+=spin*.557;nod+=.203*wind-.156*drive;
  if(id===17)nod+=.284*spin;
 }
 if(channel){bend-=.427*drive;nod-=.254*cast;roll+=.213*spin}
 if(big){bend-=.254*wind;nod-=.193*drive;roll+=.178*spin;yaw+=.439*spin}
 // Rotate the full rig around its vertical axis. A full turn must not
 // enter the neck counter-rotation or be attenuated with the torso lean.
 // Fighters with grounded feet brace and release their shoulders instead.
 if(burst&&r.limbs.length)yaw+=.422*spin;
 const turn=burst&&!r.limbs.length?tau*smooth((p-.147)/.729):
  show&&(id===54||id===40)?tau*smooth((p-.127)/.754):0;

 if(quad){
  const mass=id===7?.337:id===6?1.241:.858;
  const rear=(id===5?.446:id===20?.32:id===28?.351:.179)*wind;
  up+=-(.126*wind+.091*guard+.188*lose+.087*ease)*mass+dash;
  bend=bend*.391-rear-.265*joy*mass;
  yaw*=mass*.511;roll*=mass*.47;
  forward=(.14*drive-.069*wind-.085*hit)*mass;
  nod+=id===5?.491*drive:id===14?-.204*cast:id===20?-.384*drive:.11*drive;
  if(id===7){r.pine.rotation.z=.049*s+.158*wind-.134*ease;nod+=.181*drive}
  if(id===28){bend-=.579-.456*drive;up+=.32*leap;roll+=.143*spin}
 }else if(fly){
  up+=.219*joy-.414*lose-.088*hit+.109*cast;
  if(id===4){up+=.376*wind-.283*drive;bend+=.416*wind-.484*drive;forward=.352*drive;roll+=.294*spin}
  if(id===17){r.orbit.rotation.z=a+tau*(attack?smooth(p):0);r.clock.rotation.set(PI*.435,.143*spin,-a);yaw*=.47;nod+=.17*wind}
  if(id===22){shift=.123*c+.154*spin;up+=.066*sin(a*2)+.174*wind-.197*drive;bend+=.186+.371*drive;r.abdomen.rotation.x=.21+.169*c-.849*drive}
  if(id===33){yaw+=.844*spin;up+=.221*wind-.147*ease+.362*drive}
  if(id===40){roll+=.303*spin;shift=.09*c+.389*spin;up+=.252*leap}
  if(id===51){shift=.109*sin(a+.336);roll=.082*c+.127*spin;forward=.261*cast}
 }else if(id===36){
  up=0;bend*=.681;yaw*=.683;roll*=.517;forward=.276*drive;
 }else if(id===54){
  up=0;yaw+=.629*spin;roll*=.45;bend*=.413;
 }else{
  up+=dash-.123*wind-.092*ease-.128*guard-.212*lose;
  if(id===45){yaw+=.193+.349*wind-.314*drive+.493*ease;forward=.069*drive;bend+=.087}
  if(id===55){yaw+=.091+.219*wind-.227*drive;bend+=.139*drive+.054}
 }
 r.waist.position.set(shift,r.height+up,forward);
 r.waist.rotation.y=turn;
 r.body.rotation.set(bend,yaw,roll,'YXZ');
 if(id===28){
  // Rear around the back haunches. Both forelimbs follow the rotating chest.
  r.body.position.set(0,0,.51).applyQuaternion(r.body.quaternion);r.body.position.z-=.51;
 }
 r.head.rotation.set(nod-.597*bend+(stunned?.33:0),-.641*yaw+.096*sin(a-.671),-.57*roll+.037*s+(stunned?.122*sin(a*5):0));
 r.head.position.copy(r.restHead);r.head.position.y+=.014*s;
 for(const leg of r.limbs){
  const front=quad?leg.front:leg.k===1;
  const lift=front?(id===5?.311:id===7?.054:id===20?.233:.138)*wind+.079*leap:.047*ease;
  if(id===28&&front){
   const {hip,knee,ankle,k}=leg;
   hip.position.set(.277*k,0,.465).applyQuaternion(r.body.quaternion).add(r.body.position);
   hip.rotation.set(-1.396-.237*k+.14*s+.124*drive,0,.219*k);
   knee.rotation.x=1.531+.119*k-1.071*drive;ankle.rotation.x=.301-.26*drive;continue;
  }
  plant(leg,r.height+up,(front?.123*drive-.088*wind:0)-forward,lift);
 }
 r.wings.forEach((v,i)=>{
  const k=i?1:-1,f=sin(a*(id===22?11:id===40?3:2));
  const [base,y,amp,z]=({4:[.254,.147,.372,-.132],14:[.861,.104,.133,.017],17:[.355,-.726,.156,-.023],22:[.539,.114,.166,.014],28:[.398,.262,.184,-.138],33:[.755,-.881,.102,-.072],40:[.38,.031,.087,.013]})[id];
  const sweep=id===22?.56*f:id===40?.347*f:.118*c;
  v.rotation.set(z-.126*wind,k*(base+sweep-.513*cast+.31*guard),k*(y+amp*f+.54*wind-.427*drive+.371*joy-.597*lose),'YXZ');
 });
 r.claws.forEach((v,i)=>v.rotation.set(.091*sin(a+i*.616)+.499*drive-.314*wind,0,(i%3-1)*(.04+.144*wind)));
 r.quills.forEach((v,i)=>{
  const k=i>=r.quills.length/2?1:-1;
  v.rotation.set(.126*sin(a*2-.253*i)+.175*drive,k*.087*c,k*(.074*cos(a*2+.178*i)+.192*wind-.127*ease));
 });
 if(id!==28)r.talons.forEach((v,i)=>v.rotation.set((id===4?.266:.007)+.137*c+(i?.987:.773)*-drive+.203*wind,0,(i?1:-1)*.177));
 r.insectLimbs.forEach((v,i)=>v.rotation.set(.195*sin(a*3+i)-.498*drive,-(i<3?-1:1)*(.261*aim+.196*drive),.141*cos(a*3+i)));
 r.flippers.forEach((v,i)=>v.rotation.set(-.164+.156*wind-.293*drive,(i?1:-1)*(-.72*drive+.327*wind),(i?1:-1)*(.19*sin(a+i*.739)+.911*wind-.264*drive+.473*cast+.844*joy)));
 for(let i=0;i<r.arms.length;i++){
  const arm=r.arms[i],elbow=r.hands[i],hand=r.palms[i],k=i?1:-1;
  let raise=.617+.143*c-.274*wind+.714*drive,spread=.571+.131*s+.617*cast,curl=.636+.182*wind+guard;
  if(id===45){
   const punch=i?drive:beat(p,.471,.645,.836)*(attack?1:0);
   raise=(i?.467:.254)+.071*s+1.031*punch-.272*wind+.731*joy;
   curl=(i?1.641:1.829)*(1-.968*punch)+.418*guard;spread=(i?.511:.311)-.381*punch+.35*wind;
  }
  if(id===55){raise=i?.286+1.797*wind+1.122*drive:.378+.786*wind-.53*drive;spread=i?.677+.331*wind-.433*drive:.414+.489*cast;curl=.476+.131*s+.748*guard}
  if(id===54){spread=1.041+.138*cos(a+i*1.7)+.72*k*spin-.266*guard;raise=.296+.764*drive;curl=.754+.224*c+.47*guard}
  if(id===33){spread=i?.966+.396*wind-.647*drive:.791+.437*drive;raise=i?.137+1.262*drive:.748+.756*wind;curl=i?.472:1.143}
  if(id===40){spread+=.306+.629*k*spin;raise+=.313*sin(a+i*2.7)}
  arm.rotation.set(-raise,k*(id===45?-.379:-.061)*drive,k*spread,'YZX');elbow.rotation.x=-curl;
  hand.quaternion.copy(arm.quaternion).multiply(elbow.quaternion).invert();
  if(id===45)hand.rotation.x=-1.182-.387*drive;
  if(id===55&&i)r.tool.rotation.set(-.026-1.144*wind+1.118*drive+.697*ease,1.176-.868*drive,-.258+.097*c-.313*wind);
  if(id===33&&i)r.tool.rotation.set(-.144-.669*wind+.828*drive,2.994-2.013*drive,-.091+.091*c-.584*wind+.286*drive);
  if(id===54){
   r.fans[i].rotation.set(.106+.446*spin,k*(.117+.54*drive),-k*(1.569+.164*s)+spin);
   for(let j=0;j<13;j++)r.ribs[i*13+j].rotation.z=-k*j*.192*(.87+.103*sin(a+i)-.696*wind+.103*drive);
  }
 }
 r.orbs.forEach((o,i)=>{
  o.position.copy(o.userData.home.pos);o.position.y+=.091*sin(a*2+i*PI)+.147*wind;o.position.z+=.37*drive;
  o.rotation.y=a+(i?1:-1)*2.726*drive;
 });
 r.tails.forEach((o,i)=>{
  const v=a-.877*i,b=o.userData.home.rot;
  o.rotation.set(b.x+.069*cos(v)+.174*wind,b.y+.123*sin(v)+.234*spin,b.z+.058*cos(v)+.082*drive*(id===54?2-i:1));
 });
 r.ties.forEach((o,i)=>o.rotation.set(.125*sin(a+i)+.28*drive,.081*c,.129*cos(a+i)+.316*spin));
 for(const [j,{kind,nodes}] of r.flex.entries()){
  if(!['Tail','River','Flag'].includes(kind))continue;
  for(let i=1;i<nodes.length;i++){
   const v=a-i*.619+j*.848,u=i/(nodes.length-1);
   const billow=attack?beat(p,.211+.164*u,.421+.222*u,.704+.233*u):0;
   nodes[i].rotation.set(.049*cos(v)+.127*billow,.099*sin(v)+.084*billow,(kind==='River'?.132:.052)*cos(v)+.091*spin);
  }
 }
 face(r,a,aim,hit,lose,joy,drive+(show?.41*wind:0),show,p);deform(r);
}

import {animateOrnament} from './ornaments.mjs';
import {animateSpecies} from './wild-motion.mjs';
import {animateLead} from './choreography.mjs';
const {sin,cos,PI}=Math, clamp=x=>Math.max(0,Math.min(x,1));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const hit=(p,a,b,c)=>ease((p-a)/(b-a))*(1-ease((p-b)/(c-b)));
export function moveFor(b,index){
 if(index==='guard')return 'guard';
 if(index==='burst')return 'nova';
 let sk=b.skills[index];
 if(index===3)return {ember:'inferno',wind:'cyclone',volt:'thunder',tide:'tide',lumen:'radiance',shade:'eclipse',terra:'quake'}[b.element];
 if(index===2)return {aoe:'sweep',drain:'siphon',teamheal:'bloom'}[sk.type];
 if(index===1)return {damage:'pounce',stun:'bind',shield:'slam',heal:'bless'}[sk.type];
 return {assault:'slash',tank:'punch',control:'claw',support:'spark'}[b.role]
}
export const melee=new Set(['punch','slash','pounce','slam','claw']);
export function animateCreature(root,t,{pose='idle',phase:p=0,active=false,travel=0,stunned=false,loop=false}={}){
 const {head,waist,body,arms,hands,legs,boots,ears,eyes,skirts,tails,streamers,wings,D}=root.userData.rig;
 if(root.userData.rig.starArc)animateOrnament(root.userData.rig,t,pose,p,loop);
 if(D.look)return animateSpecies(root.userData.rig,t,{pose,p,active,travel,stunned,loop});
 if(D.frame!=null)return animateLead(root.userData.rig,t,{pose,phase:p,active,travel,stunned,loop});
 const seed=D.id*1.41,beat=t*(D.big?2.54:D.small?3.77:3.03)+seed,breathe=sin(beat),idle=sin(beat*.41),live=active?1.38:1;
 const wind=hit(p,0,.225,.45),strike=hit(p,.23,.49,.79),recover=hit(p,.46,.74,1),release=hit(p,.09,.43,.89),lift=sin(PI*p),pulse=sin(p*PI*2);
 let y=breathe*.017*live,lean=.03,twist=.12+idle*.056,roll=0,chin=.02+.035*cos(beat+.6),gaze=-.156+sin(beat*.42)*.104,tilt=.032*idle,step=0,float=0;
 let shoulders=D.panda?[.29,.10]:D.mystic?[.25,-.11]:[.06,.21],spread=D.mystic?[.43,.58]:D.big?[.485,.471]:[.379,.346],elbows=D.panda?[1.02,.669]:D.mystic?[.47,.719]:[.39,.55],cross=[0,0],kick=[0,0],knee=[0,0],blade=0;
 if(stunned){chin+=.385;lean+=.161;roll+=sin(t*12)*.026;gaze+=sin(t*10)*.22}
 if(active){lean+=.075;spread[0]+=.09;elbows[0]+=.37;twist+=.086;gaze-=.07;}
 if(melee.has(pose)){
  const heavy=pose==='punch'||pose==='slam',wide=pose==='slash'||pose==='claw';
  y+=-.156*wind+.093*strike-.087*recover;step=.155*wind+.30*strike;
  lean+=-.173*wind+.33*strike+.19*travel;twist+=.913*wind-1.11*strike-.21*recover;
  chin-=lean*.41;gaze-=twist*.53;
  shoulders[1]+=(heavy?-.75:-.26)*wind+1.43*strike;
  shoulders[0]+=1.05*wind-.82*strike;
  spread[1]+=wide?.96*wind+.44*strike:.27*wind;
  cross[1]+=wide?-1.03*strike:-.65*strike;
  elbows[1]+=.68*wind-.422*strike;elbows[0]+=.49*wind;
  kick[0]+=.47*strike+.32*wind;knee[0]+=.432*wind;
  kick[1]-=.67*strike;
  if(pose==='slam'||pose==='pounce'){y+=hit(p,.119,.342,.506)*(pose==='slam'?.469:.309);lean+=.343*strike;shoulders[1]+=2.84*wind;shoulders[0]+=2.62*wind+1.37*strike;twist*=.22;gaze*=.2}
  if(pose==='claw'){roll+=-.26*strike;shoulders[0]+=1.68*recover;twist+=.92*recover;}
  if(pose==='slash')blade=.53*wind-.98*strike;
 }else if(pose==='hit'){
  const flinch=hit(p,0,.21,1);y+=.061*flinch;lean-=.52*flinch;chin-=.21*flinch;roll+=.209*flinch;shoulders[0]-=.75*flinch;shoulders[1]-=.75*flinch;
 }else if(pose==='guard'){
  y-=.177*lift;lean+=.236*lift;chin+=.097*lift;elbows=[.38+1.61*lift,.47+1.64*lift];cross=[.89*lift,-.94*lift];spread=[.24-.45*lift,.29-.54*lift];shoulders=[.09+.55*lift,.22+.38*lift];step=.22*lift;
 }else if(pose==='victory'){
  let up=Math.max(0,sin(p*PI*4));y+=up*.34;chin-=.28*lift;shoulders[1]+=2.67*lift;spread[0]+=.58*lift;twist+=.38*pulse;kick[0]+=.38*up;
 }else if(pose==='defeat'){lean+=.851*p;chin+=.34*p;y-=.44*p;roll-=.38*p;step=.31*p}
 else if(pose!=='idle'){
  let open=hit(p,.24,.49,.91),charge=hit(p,0,.224,.52);
  y+=-.105*charge+.061*open;chin+=.23*charge-.24*open;twist+=.25*charge-.21*open;
  shoulders[0]+=.91*charge+1.116*open;shoulders[1]+=1.31*charge+1.24*open;
  spread[0]+=.12*open-.38*charge;spread[1]+=.18*open-.39*charge;
  elbows[0]+=.53*charge-.352*open;elbows[1]+=.562*charge-.433*open;
  switch(pose){
   case 'spark':case 'bind':case 'siphon':shoulders[0]-=.92*release;twist-=.68*open;roll-=pulse*.19;lean+=.28*open;
    if(pose==='siphon'){elbows[1]+=1.43*recover;shoulders[1]+=.37*recover}
    if(pose==='bind'){spread[0]+=1.02*release;shoulders[1]+=1.581*wind}break;
   case 'bless':case 'bloom':case 'radiance':case 'tide':
    float=pose==='radiance'?.39:pose==='tide'?.331:pose==='bless'?.082:.211;
    spread[0]+=1.28*open;spread[1]+=1.228*open;lean-=.213*open;
    if(pose==='bless')shoulders[0]+=1.22*open;
    if(pose==='tide')roll+=.43*pulse;
    if(pose==='radiance')shoulders[1]+=1.374*open;
    if(pose==='bloom')twist+=pulse*1.047;
    break;
   case 'sweep':case 'cyclone':case 'eclipse':
    twist+=PI*2*ease((p-.115)/.573);spread[0]+=1.29*release;spread[1]+=1.29*release;float=pose==='cyclone'?.487:pose==='sweep'?.169:.342;roll+=(pose==='eclipse'?.57:.19)*pulse;kick[0]+=.918*release;break;
   case 'inferno':
    float=.215;lean+=.381*strike;twist-=1.284*strike;shoulders[1]+=1.261*wind;shoulders[0]-=.848*strike;roll+=.251*pulse;break;
   case 'thunder':
    float=.42;shoulders[1]+=1.604*release;shoulders[0]-=.836*open;spread[0]+=.997*open;lean-=.273*open;twist+=.784*pulse;chin+=.105*strike;break;
   case 'quake':lean+=.71*strike;shoulders[0]+=1.592*wind-1.44*strike;shoulders[1]+=1.66*wind-1.4*strike;y+=.42*wind-.215*strike;step=.27*release;break;
   default:float=.285;shoulders[1]+=1.33*release;spread[0]+=1.12*open;lean-=.28*open;twist+=.66*pulse;if(pose==='nova'){shoulders[0]+=1.31*open;float=.556}break;
  }
  y+=float*release;kick[0]+=float*1.44*release;knee[0]+=float*1.85*release;
 }
 // Variation by anatomy and fighting style. Keep charge and impact beats aligned.
 const standing=pose==='idle'?1:pose==='defeat'?1-ease(p*4):1-ease(p/.2)+ease((p-.74)/.26),shift=sin(beat*.41+.63);
 if(standing>0&&!stunned){
  let base=[twist,step,roll,elbows[0],elbows[1],shoulders[0],shoulders[1],lean,gaze,cross[0],spread[0],tilt,y,chin];
  twist+=.065*shift;step=.042*shift;roll+=.035*shift;
  if(D.panda){elbows[0]+=.316;elbows[1]+=.224;shoulders[0]+=.096;twist-=.349;lean+=.112;step+=.149}
  else if(D.fox&&D.mystic){twist+=.165;gaze-=.149;elbows[0]+=.552;shoulders[0]+=.107;cross[0]=.46;spread[0]-=.186;tilt+=.043}
  else if(D.rbt||D.is('mouse','bee','squirrel')){y+=.033*(1+sin(beat*2));shoulders[0]+=.206;tilt+=.115*shift;elbows[1]+=.44;roll+=.067*sin(beat)}
  else if(D.bird||D.dragon){chin-=.077;twist+=.21;gaze-=.18;spread[0]+=.164;step+=.08}
  else if(D.kitty||D.wolf){twist-=.37;lean+=.16;gaze+=.219;shoulders[1]-=.172;step+=.142;elbows[0]+=.619;chin-=.142}
  if(standing<1){
   [twist,step,roll,elbows[0],elbows[1],shoulders[0],shoulders[1],lean,gaze,cross[0],spread[0],tilt,y,chin]=
   [twist,step,roll,elbows[0],elbows[1],shoulders[0],shoulders[1],lean,gaze,cross[0],spread[0],tilt,y,chin].map((x,i)=>base[i]+(x-base[i])*standing)
  }
 }
 if(melee.has(pose)||['spark','bind','siphon','bless','bloom','sweep','inferno','thunder','tide','eclipse','radiance','quake','cyclone','nova'].includes(pose)){
  // Light fighters vault, heavy fighters plant their feet. Mages frame the spell with the hands.
  if(D.big){
   y-=.131*wind;chin-=.139*strike;step+=.116*release;lean+=.18*strike;
   shoulders[0]+=.46*wind;twist-=.199*recover;
  }else if(D.bird||D.dragon||D.is('bat','moth','bee')){
   y+=.187*release;lean-=.263*wind;twist+=.22*release;kick[1]-=.385*lift;spread[0]+=.269*lift;spread[1]+=.269*lift
  }else if(D.fox||D.mystic){
   tilt+=.174*pulse;cross[0]+=.55*wind-.211*strike;roll+=.157*pulse;step+=.101*wind;knee[1]+=.285*lift;
   if(pose==='cyclone'||pose==='radiance'){y+=.056*lift;chin-=.212*release;cross[1]-=.65*strike}
  }else if(D.kitty||D.wolf){
   twist+=1.03*wind-.661*strike;lean+=.235*wind;shoulders[0]+=.745*recover;elbows[1]+=.578*wind;
   roll-=.306*pulse;step+=.231*strike;
  }else if(D.rbt||D.small){
   tilt+=.168*pulse;roll-=.226*pulse;spread[0]+=.433*recover;
   y+=.135*release;knee[1]+=.859*release;shoulders[0]+=.37*wind;chin-=.139*lift;
  }
  let flair=sin(seed)*lift;
  twist+=.142*flair;shoulders[1]+=.146*flair;elbows[0]+=.181*flair;
 }
 // Signature timing and body mechanics for opening characters.
 if(pose!=='idle'&&pose!=='hit'&&pose!=='defeat'&&pose!=='guard'&&pose!=='victory'){
  const prep=hit(p,.025,.19,.41),snap=hit(p,.30,.48,.67),follow=hit(p,.46,.66,.97);
  const family=D.id===54?0:D.id<8?D.id:D.fox?0:D.panda?1:D.rbt?2:D.kitty?3:D.bird?4:D.is('deer','unicorn')?5:D.wolf?6:D.big?7:8;
  switch(family){
   case 0: // flowing sword draw and spiral follow-through
    twist+=.57*prep-.66*snap+.43*follow;roll-=.22*snap;cross[1]-=.43*snap;shoulders[1]+=1.03*snap;blade+=.88*prep-.65*snap;
    if(!melee.has(pose)){y+=.19*release;spread[0]+=.38*follow;cross[0]+=.6*prep;tilt+=.16*snap}break;
   case 1: // planted stance, two-handed hammer and body weight
    y-=.13*prep+.1*follow;step+=.16*prep;lean+=.2*snap;shoulders[0]+=1.11*prep+.85*snap;elbows[0]+=.48*prep;roll+=.1*snap;break;
   case 2: // rhythmic hop, playful casting and ear recoil
    y+=.24*hit(p,.08,.28,.53)+.1*follow;roll+=.32*prep-.27*snap;kick[1]+=.8*prep;knee[1]+=.62*prep;shoulders[0]+=1.17*snap;tilt-=.23*prep;break;
   case 3: // low twin-claw cross and second hand follow-up
    y-=.16*prep;lean+=.32*prep;twist-=.68*prep;cross[0]+=.97*snap;shoulders[0]+=1.22*follow;spread[1]+=.42*snap;roll-=.23*follow;break;
   case 4: // aerial dive and wide wing recovery
    y+=.43*prep+.26*follow;lean-=.23*prep;lean+=.48*snap;spread[0]+=.65*prep;spread[1]+=.65*prep;kick[1]+=.88*prep;knee[1]+=.35*snap;break;
   case 5: // staff invocation, one raised hoof and solar arc
    shoulders[0]+=1.58*prep;spread[1]+=.99*snap;tilt+=.18*prep;chin-=.25*snap;y+=.18*snap;knee[0]+=.64*prep;break;
   case 6: // draw back, high-speed diagonal cut
    step+=.19*prep;y-=.16*prep;twist+=.94*prep-.91*snap;shoulders[1]+=1.18*snap;cross[1]-=.61*snap;roll+=.34*snap;break;
   case 7: // shield brace and ground pound
    y-=.18*prep;step+=.18*prep;lean+=.32*snap;cross[0]+=.76*prep;cross[1]-=.76*prep;shoulders[0]+=.82*snap;shoulders[1]+=.45*snap;break;
   default:twist+=.16*sin(seed)*snap;spread[0]+=.26*follow;break;
  }
 }
 root.userData.rig.ties.forEach((fabric,i)=>{
  let side=i%2?1:-1;
  fabric.rotation.set(.078*sin(beat+i)+.498*travel+.25*wind-.121*recover,.12*shift-.257*pulse,
     side*(.047*breathe+.163*lift+.34*travel)-.116*pulse);
 });
 const flap=D.is('bee','moth','bat','phoenix');
 waist.position.y=.755+y+(flap?.17+.082*sin(beat*1.41):0);
 body.rotation.set(lean,twist,roll,'YXZ');head.rotation.set(chin,gaze,tilt,'YXZ');
 for(let i=0;i<2;i++){
  const k=i===0?-1:1,walk=sin(p*PI*6)*travel*k;
  arms[i].rotation.set(-shoulders[i]+walk*.307-.046*cos(beat+i),cross[i],k*(spread[i]+.044*breathe),'YZX');
  hands[i].rotation.set(-elbows[i]+.059*sin(beat-.91),i?blade:0,-k*.087);
  legs[i].rotation.set(-kick[i]+k*.098-.098+walk*.64-step,0,k*(.218+step*.39));
  boots[i].rotation.x=knee[i]+.108+Math.max(0,walk*.34)+step*.92;
  skirts[i].rotation.set(.106+.057*cos(beat-.65)+.527*travel+.17*lift,0,k*(.07+.238*lift));
  if(streamers[i])streamers[i].rotation.set(.16+.174*sin(beat-.52+i)+travel*.62,.12*sin(beat+i),k*(.237*sin(beat+.7*i)+.431*lift));
  if(ears[i])ears[i].rotation.x=-(D.rbt?.28:.12)*wind+.22*travel+.026*cos(beat*.745+i);
  if(ears[i])ears[i].rotation.z=ears[i].userData.rest+k*(.037*cos(beat*1.1)+.181*Math.pow(Math.max(0,sin(beat*.92+i*.22)),16)+.192*wind);
  if(wings[i])wings[i].rotation.y=k*(.213+sin(t*(flap?11.2:3.35)+seed)*.329+.32*lift+.331*wind-.637*strike);
  eyes[i].scale.y=Math.max(.038,1-hit((t*.297+D.id*.277)%1,.109,.131,.161)-(pose==='hit'?strike:0));
 }
 tails.forEach((v,i)=>{let n=tails.length;
 v.rotation.set(-.09+.15*sin(beat*.69+i*.73)+travel*.441,(i-(n-1)*.5)*(n===5?.59+release*.185:1.55)+.45+.254*sin(beat*.58+i*.44),.152*cos(beat*.702+i*.831)+lift*.151+(i-2)*.041*release);});
}

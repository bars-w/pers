import * as X from './systems.mjs';
import {ROSTER,getBeast} from './data.mjs';
import {effectiveStats,eventInfo} from './meta.mjs';
function makeUnit(b,side,slot,level,ranks=[1,1,1,1],stars=0,stats=null){
 let scale=1+(level-1)*.14+stars*.12;let max=stats?.hp??Math.round(b.hp*scale);return {id:(side?'e':'p')+slot,b,side,slot,level,ranks:[...ranks],hp:max,max,atk:stats?.atk??Math.round(b.atk*scale),speed:stats?.speed??b.speed+(level-1)*.45,energy:stats?.energy??40,crit:stats?.crit??.10,guard:stats?.guard??0,regen:stats?.regen??8,shield:0,stun:0,break:0,burn:0,burnDamage:0,haste:0};
}
export function createBattle(s,mode='campaign',rng=Math.random){
 let p=s.team.map((id,i)=>makeUnit(getBeast(id),0,i,s.owned[id].level,s.owned[id].ranks,s.owned[id].stars||0,effectiveStats(s,id)));
 for(const u of p)u.style=s.sky?.heroes[u.b.id]?.style??'classic';
 let level=mode!=='campaign'?Math.max(1,Math.round(p.reduce((a,b)=>a+b.level,0)/4)):Math.min(15,1+Math.floor((s.stage-1)/2));
 let maxRarity=mode==='campaign'?Math.min(3,Math.floor((s.stage-1)/5)):Math.min(3,Math.floor(s.trophies/160)+1);
 let pool=ROSTER.filter(b=>b.rarity<=maxRarity),enemy=[];
 for(let i=0;i<4;i++){const [b]=pool.splice(Math.floor(rng()*pool.length),1);enemy.push(makeUnit(b,1,i,level,[1,1,1,1]));}
 let units=[...p,...enemy],round=1,queue=[];
 
 let event=mode==='event'?eventInfo():null;
 if(event)for(let u of units){if(event.kind===1&&u.b.role==='tank'){u.max=Math.round(u.max*1.22);u.hp=u.max;}if(event.kind===2)u.energy=Math.min(100,u.energy+25);}
 const trial=mode==='trial'?X.TRIALS[Math.min(4,s.extra.trial.stage)]:null;if(trial){for(let u of enemy){if(trial.type==='speed'||trial.type==='boss')u.speed*=1.1;if(trial.type==='hp'||trial.type==='boss'){u.max=Math.round(u.max*1.2);u.hp=u.max;}if(trial.type==='energy')u.energy=70;if(trial.type==='attack'||trial.type==='boss')u.atk=Math.round(u.atk*1.15);}}
 const firstSide=rng()<.5?0:1;
 const battle={mode,event,trial,firstSide,keeper:s.extra.activeKeeper,keeperLevel:s.extra.keepers[s.extra.activeKeeper].level,units,round,queue,turn:null,result:null,gauge:[0,0],messages:[],sequence:0};
 nextRound(battle);advance(battle);return battle;
}
const living=(battle,side)=>battle.units.filter(u=>u.hp>0&&(side==null||u.side===side));
function shield(events,v,amount){
 const n=Math.min(v.max-v.shield,amount);
 v.shield+=n;
 events.push({id:v.id,kind:'shield',n});
}
function restore(events,v,amount){
 const n=Math.min(v.max-v.hp,amount);
 v.hp+=n;
 events.push({id:v.id,kind:'heal',n});
}
function energy(events,v,amount,kind='charge'){
 const n=Math.max(-v.energy,Math.min(100-v.energy,amount));
 v.energy+=n;
 events.push({id:v.id,kind,n});
}
function hasten(events,v,turns){
 v.haste=Math.max(turns,v.haste);
 events.push({id:v.id,kind:'haste',n:v.haste});
}
function cleanse(events,v){
 const n=Number(!!v.stun)+Number(!!v.burn)+Number(!!v.break);
 v.stun=v.burn=v.break=v.burnDamage=0;
 events.push({id:v.id,kind:'cleanse',n});
}
// One draw per match. Alternate the leading side each round and interleave
// tied units without changing slot order within a squad.
function initiative(b){
 const lead=(b.firstSide+b.round-1)%2;
 const groups=new Map();
 for(const u of living(b)){
  // Ignore binary rounding noise from fractional speed bonuses.
  const speed=Math.round((u.speed+u.haste*1.6)*1e6);
  if(!groups.has(speed))groups.set(speed,[[],[]]);
  groups.get(speed)[u.side].push(u);
  if(u.haste>0)u.haste--;
 }
 const queue=[];
 for(const speed of [...groups.keys()].sort((a,c)=>c-a)){
  const sides=groups.get(speed);
  for(const units of sides)units.sort((a,c)=>a.slot-c.slot);
  const first=sides[lead],second=sides[1-lead];
  for(let i=0;i<Math.max(first.length,second.length);i++){
   if(first[i])queue.push(first[i].id);
   if(second[i])queue.push(second[i].id);
  }
 }
 return queue;
}
function nextRound(b){
 if(b.round===3&&!b.keeperUsed){
  b.keeperUsed=true;b.keeperTrigger=true;
  const boost=Math.min(.25,.07+b.keeperLevel*.002);
  for(const u of living(b,0)){
   const n=Math.round(u.max*boost);
   if(b.keeper==='ember')energy(b.turnEvents,u,15+Math.floor(b.keeperLevel/4));
   if(b.keeper==='tide'||b.keeper==='moon')restore(b.turnEvents,u,n);
   if(b.keeper==='grove')shield(b.turnEvents,u,n);
   if(b.keeper==='storm')hasten(b.turnEvents,u,3);
   if(b.keeper==='moon')cleanse(b.turnEvents,u);
  }
  b.messages.push('Хранитель · '+X.KEEPERS.find(k=>k.id===b.keeper).skill);
 }
 b.queue=initiative(b);
}
function finishOnLimit(b){
 const health=side=>living(b,side).reduce((sum,u)=>sum+u.hp,0);
 const difference=health(0)-health(1);
 // On identical HP the side without opening priority wins the tiebreak.
 b.result=difference===0?b.firstSide===1:difference>0;
 b.turn=null;
}
export function getUnit(b,id){return b.units.find(u=>u.id===id);}
export function current(b){return getUnit(b,b.turn);}
export function validSkills(u){return u.b.skills.map((skill,i)=>({...skill,index:i,usable:u.level>=skill.unlock&&u.energy>=skill.cost})).filter(s=>s.usable)}
export function eligible(b,u,skill){if(['heal','teamheal','guard'].includes(skill.type))return living(b,u.side);return living(b,1-u.side);}
export function decide(b,rng=Math.random){const u=current(b);if(!u)return null;let available=validSkills(u);let low=living(b,u.side).sort((a,c)=>a.hp/a.max-c.hp/c.max)[0];let heal=available.find(s=>s.type==='heal'||s.type==='teamheal');let skill=heal&&low.hp/low.max<.65?heal:available.filter(s=>!['heal','teamheal'].includes(s.type)).sort((a,c)=>c.cost-a.cost)[0];skill??=available[0];let targets=eligible(b,u,skill);let target=skill.type==='heal'?low:targets.sort((a,c)=>(a.hp/a.max)-(c.hp/c.max)+(a.b.e.weak===u.b.element?-.35:0)+(c.b.e.weak===u.b.element?.35:0))[0];return {skill,target};}
export function advance(b){
 b.turnEvents=[];
 if(!living(b,0).length||!living(b,1).length){b.result=!!living(b,0).length;b.turn=null;return;}
 if(b.round>25)return finishOnLimit(b);
 while(true){if(!b.queue.length){b.round++;if(b.round>25)return finishOnLimit(b);nextRound(b);}
 let id=b.queue.shift(),u=getUnit(b,id);if(!u||u.hp<=0)continue;
 if(u.burn>0){u.burn--;const n=Math.min(u.hp,u.burnDamage);u.hp-=n;b.turnEvents.push({id:u.id,kind:"burnTick",n});b.messages.push(u.b.name+' получает урон от огня');if(u.hp===0){if(!living(b,0).length||!living(b,1).length){b.result=!!living(b,0).length;b.turn=null;return;}continue;}}
 if(u.stun>0){u.stun--;b.turnEvents.push({id:u.id,kind:"skip",n:1});b.messages.push(u.b.name+' пропускает ход');continue;}
 b.turn=id;u.energy=Math.min(100,u.energy+(u.regen||8));return;}
}
export function action(b,index,targetId,rng=Math.random){
 let u=current(b);if(!u||b.result!==null)return null;
 let skill=index==='guard'?{name:'Защита',cost:0,type:'guard',power:1,unlock:1}:index==='burst'?{name:'Дикий разлом',cost:0,type:'burst',power:1.75,unlock:1}:u.b.skills[index];if(!skill||u.level<skill.unlock||u.energy<skill.cost||index==='burst'&&b.gauge[u.side]<100)return null;
 const eligibleTargets=index==='burst'?living(b,1-u.side):eligible(b,u,skill);
 let target=getUnit(b,targetId);if(skill.type==='guard')target=u;
 if(!target||!eligibleTargets.includes(target)&&skill.type!=='guard')return null;
 let targets=['aoe','burst','teamheal'].includes(skill.type)?eligibleTargets:[target];
 let result={actor:u,skill,target,events:[],rank:typeof index==='number'?u.ranks[index]:1};
 u.energy=Math.max(0,u.energy-skill.cost);if(index===0)energy(result.events,u,18);if(index==='burst')b.gauge[u.side]=0;
 let rate=skill.power*(1+(result.rank-1)*.16);
 function heal(v,mult=rate){restore(result.events,v,Math.round(u.atk*mult));}
 function hit(v,p=rate){let weak=v.b.e.weak===u.b.element,crit=rng()<(u.crit??.10);let d=Math.max(1,Math.round(u.atk*p*(weak?1.52:1)*(crit?1.35:1)*(.92+rng()*.16)));let absorbed=Math.min(v.shield,d);v.shield-=absorbed;d=Math.min(v.hp,d-absorbed);v.hp-=d;result.events.push({id:v.id,kind:'damage',n:d,weak,crit,absorbed});if(weak){b.gauge[u.side]=Math.min(100,b.gauge[u.side]+(b.event?.kind===0?36:28));v.break++;if(v.break>=2&&v.hp>0){v.stun=Math.max(v.stun,1);v.break=0;result.events.push({id:v.id,kind:'break',n:0});}}else b.gauge[u.side]=Math.min(100,b.gauge[u.side]+9);return d;}
 switch(skill.type){
 case 'heal':case 'teamheal':targets.forEach(v=>heal(v));break;
 case 'guard':
  shield(result.events,u,Math.round(u.max*.36*(1+(u.guard||0))));
  energy(result.events,u,24);
  break;
 case 'shield':
  hit(target,rate*.72);
  for(const v of living(b,u.side))shield(result.events,v,Math.round(u.atk*rate*.55*(1+(u.guard||0))));
  break;
 case 'stun':hit(target);if(target.hp>0){target.stun=Math.max(1,target.stun);result.events.push({id:target.id,kind:'stun',n:0});}break;
 case 'drain':{let dmg=hit(target);heal(u,dmg/u.atk*.62);break}
 default:targets.forEach(v=>hit(v));break;}
 // Elemental signature effects add a tactical identity beyond the shared role.
 if(skill.effect){
  const rival=target.side!==u.side?target:living(b,1-u.side)[0],ally=target.side===u.side?target:living(b,u.side).sort((a,c)=>a.hp/a.max-c.hp/c.max)[0];
  switch(skill.effect){
   case 'burn':if(rival&&rival.hp>0){rival.burn=2;rival.burnDamage=Math.ceil(u.atk*.25);result.events.push({id:rival.id,kind:'burn',n:rival.burnDamage});}break;
   case 'cleanse':if(ally)cleanse(result.events,ally);break;
   case 'charge':energy(result.events,u,14);break;
   case 'ward':shield(result.events,u,Math.round(u.max*.13));break;
   case 'haste':hasten(result.events,u,2);break;
   case 'lumen':if(ally)heal(ally,.7);break;
   case 'steal':if(rival){
    const n=Math.min(rival.energy,12);
    energy(result.events,rival,-n,'steal');
    energy(result.events,u,n);
   }break;
  }
 }
 b.messages.push(u.b.name+' · '+skill.name);b.sequence++;return result;
}

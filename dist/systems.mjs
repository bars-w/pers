/* Independent long-term progression systems; all state is serialized with the local profile. */
import * as M from './meta.mjs';
import {ROSTER,getBeast,knownBeastId} from './data.mjs';
export const KEEPERS=[
 {id:'ember',name:'Аурикс',title:'Хранитель пламени',icon:'☀',color:'#f59c4c',beast:0,unlock:0,stats:['atk','crit','energy'],skill:'Вспышка',desc:'В начале 3-го раунда отряд получает энергию.'},
 {id:'tide',name:'Мира',title:'Хранительница прилива',icon:'◈',color:'#55cde8',beast:2,unlock:30,stats:['hp','regen','energy'],skill:'Прилив жизни',desc:'В начале 3-го раунда восстанавливает здоровье отряда.'},
 {id:'grove',name:'Торн',title:'Хранитель леса',icon:'♣',color:'#8cda62',beast:1,unlock:40,stats:['hp','guard','atk'],skill:'Крепкий корень',desc:'В начале 3-го раунда даёт всему отряду щит.'},
 {id:'storm',name:'Вирра',title:'Хранительница бури',icon:'ϟ',color:'#b593ed',beast:3,unlock:50,stats:['speed','energy','crit'],skill:'Грозовой импульс',desc:'В начале 3-го раунда ускоряет отряд.'},
 {id:'moon',name:'Люмен',title:'Хранитель луны',icon:'☾',color:'#f3d16b',beast:5,unlock:60,stats:['crit','atk','hp'],skill:'Лунное сияние',desc:'В начале 3-го раунда лечит и снимает отрицательные эффекты.'}
];
export const SKILL_NAMES={atk:'Мощь',hp:'Стойкость',crit:'Точность',energy:'Начальная энергия',regen:'Восстановление энергии',guard:'Защитные барьеры',speed:'Скорость'};
export const BUILDINGS=[
 {id:'academy',name:'Академия',icon:'▤',desc:'Атака отряда',stat:'atk',step:.012},
 {id:'garden',name:'Сад духов',icon:'♣',desc:'Здоровье отряда',stat:'hp',step:.012},
 {id:'vault',name:'Сокровищница',icon:'▣',desc:'Золото за бои',stat:'gold',step:.04},
 {id:'forge',name:'Мастерская',icon:'⬡',desc:'Пыль сигилов за победы',stat:'dust',step:4}
];
export const EXPEDITIONS=[
 {id:'grove',name:'Изумрудные рощи',icon:'♣',mins:15,level:1,minPower:180,reward:{gold:300,essence:8,marks:12,insight:6}},
 {id:'ruins',name:'Храм ветров',icon:'ϟ',mins:45,level:3,minPower:450,reward:{gold:650,dust:60,marks:30,insight:15,wildcards:[8,3,0,0]}},
 {id:'rift',name:'Кристальный разлом',icon:'◆',mins:120,level:6,minPower:800,reward:{gold:1100,gems:20,marks:60,insight:25,chests:{veteran:1},wildcards:[10,5,3,0]}}
];
const integer=(n,max=1e9)=>Math.max(0,Math.min(max,Math.floor(Number(n)||0)));
const keepDefault=()=>({level:1,fragments:0,skills:[0,0,0],resets:0,unlocked:false});
export function createExtended(now=Date.now()){
 let keepers=Object.fromEntries(KEEPERS.map(k=>[k.id,keepDefault()]));keepers.ember.unlocked=true;
 return {keepers,activeKeeper:'ember',sanctuary:{level:1,xp:0,buildings:Object.fromEntries(BUILDINGS.map(x=>[x.id,0])),contributions:0,day:M.dateKey(now)},expeditions:[],trial:{date:M.dateKey(now),attempts:5,stage:0,claimed:[]},eventPass:{id:M.eventInfo(now).id,xp:0,premium:false,free:[],paid:[]},fund:{premium:false,free:[],paid:[]},choice:[],offers:{day:M.dateKey(now),claimed:[]},seasonLeague:{id:M.seasonInfo(now).id,peak:0},welcome:true};
}
export function normalizeExtended(s,now=Date.now()){
 const base=createExtended(now),raw=s.extra||{},k=raw.keepers||{};let x={...base,...raw,keepers:{},sanctuary:{...base.sanctuary,...raw.sanctuary,buildings:{...base.sanctuary.buildings,...raw.sanctuary?.buildings}},trial:{...base.trial,...raw.trial},eventPass:{...base.eventPass,...raw.eventPass},fund:{...base.fund,...raw.fund},offers:{...base.offers,...raw.offers},seasonLeague:{...base.seasonLeague,...raw.seasonLeague}};
 for(let g of KEEPERS){let q={...keepDefault(),...k[g.id]};q.level=Math.max(1,integer(q.level,61));q.fragments=integer(q.fragments);q.skills=Array.from({length:3},(_,i)=>integer(q.skills?.[i],20));if(q.skills.reduce((a,b)=>a+b,0)>q.level-1)q.skills=[0,0,0];q.resets=integer(q.resets);q.unlocked=!!q.unlocked||g.id==='ember';x.keepers[g.id]=q;}
 if(!x.keepers[x.activeKeeper]?.unlocked)x.activeKeeper='ember';
 x.sanctuary.level=Math.max(1,integer(x.sanctuary.level,20));x.sanctuary.xp=integer(x.sanctuary.xp);for(let b of BUILDINGS)x.sanctuary.buildings[b.id]=integer(x.sanctuary.buildings[b.id],8);
 x.expeditions=(Array.isArray(x.expeditions)?x.expeditions:[]).filter(e=>e&&EXPEDITIONS.some(q=>q.id===e.route)&&(s.owned[e.beast]||knownBeastId(e.beast)&&!getBeast(e.beast))&&Number.isFinite(e.end)).slice(0,3);
 x.choice=Array.isArray(x.choice)?x.choice.filter(n=>[1,2,3].includes(n)):[];for(let key of ['free','paid']){if(!Array.isArray(x.eventPass[key]))x.eventPass[key]=[];if(!Array.isArray(x.fund[key]))x.fund[key]=[];}if(!Array.isArray(x.trial.claimed))x.trial.claimed=[];if(!Array.isArray(x.offers.claimed))x.offers.claimed=[];
 s.extra=x;for(let k of ['insight','marks'])s[k]=integer(s[k]);return x;
}
export function syncExtended(s,now=Date.now()){
 if(!s.extra)normalizeExtended(s,now);let x=s.extra,day=M.dateKey(now),event=M.eventInfo(now),season=M.seasonInfo(now);
 if(x.sanctuary.day!==day){x.sanctuary.day=day;x.sanctuary.contributions=0;}
 if(x.trial.date!==day){
  const earned={};
  for(let i=1;i<=TRIALS.length&&i<=x.trial.stage;i++){
   if(!x.trial.claimed.includes(i))append(earned,trialReward(i));
  }
  M.mailEarned(s,'trial-'+x.trial.date,'Итоги испытаний',earned,now);
  x.trial={date:day,attempts:5,stage:0,claimed:[]};
 }
 if(x.offers.day!==day)x.offers={day,claimed:[]};
 if(x.eventPass.id!==event.id){
  let earned={};for(let level=1;level<=15;level++)if(x.eventPass.xp>=level*50)for(let paid of [false,true])if((!paid||x.eventPass.premium)&&!x.eventPass[paid?'paid':'free'].includes(level))append(earned,eventReward(level,paid));
  if(Object.keys(earned).length)s.mail.unshift({id:'circuit-'+x.eventPass.id,title:'Итоги Кубка',text:'Незабранные награды событийного пропуска.',bundle:earned,claimed:false,date:now});
  x.eventPass={id:event.id,xp:0,premium:false,free:[],paid:[]};
 }
 if(x.seasonLeague.id!==season.id){let peak=x.seasonLeague.peak;if(peak>=75)s.mail.unshift({id:'league-'+x.seasonLeague.id,title:'Награда рейтингового сезона',text:'За лучший результат сезона.',bundle:{gold:400+Math.floor(peak/2),gems:Math.min(150,Math.floor(peak/20)),chests:{[peak>=1500?'legend':peak>=500?'royal':'veteran']:1}},claimed:false,date:now});x.seasonLeague={id:season.id,peak:s.trophies};}
 x.seasonLeague.peak=Math.max(x.seasonLeague.peak||0,s.trophies);return x;
}
function append(a,b){for(let [k,v] of Object.entries(b)){if(typeof v==='number')a[k]=(a[k]||0)+v;else if(Array.isArray(v)){if(k==='wildcards')a[k]=Array.from({length:4},(_,i)=>(a[k]?.[i]||0)+(v[i]||0));else a[k]=[...(a[k]||[]),...v];}else{a[k]??={};Object.entries(v).forEach(([id,n])=>a[k][id]=(a[k][id]||0)+n);}}return a;}
export function grantExtra(s,k,v){let x=s.extra||normalizeExtended(s);if(k==='keeperFragments'){for(let [id,n] of Object.entries(v)){if(x.keepers[id])x.keepers[id].fragments+=integer(n);}return true;}if(k==='choice'){x.choice.push(...v.filter(n=>[1,2,3].includes(n)));return true;}if(k==='sanctuaryXP'){sanctuaryXP(s,v);return true;}return false;}
export const keeperPoints=q=>q.level-1-q.skills.reduce((a,b)=>a+b,0);
export const keeperCost=q=>({gold:140+q.level*50,insight:5+Math.floor(q.level/3)*3});
export function unlockKeeper(s,id){let q=s.extra.keepers[id],d=KEEPERS.find(g=>g.id===id);if(!d||!q||q.unlocked||q.fragments<d.unlock)return false;q.fragments-=d.unlock;q.unlocked=true;return true;}
export function upgradeKeeper(s,id){let q=s.extra.keepers[id];if(!q?.unlocked||q.level>=61||q.level%10===0&&q.fragments<5||!M.pay(s,keeperCost(q),'Развитие хранителя'))return false;if(q.level%10===0)q.fragments-=5;q.level++;M.track(s,'keeper');return true;}
export function assignKeeper(s,id){if(!s.extra.keepers[id]?.unlocked)return false;s.extra.activeKeeper=id;return true;}
export function skillKeeper(s,id,i){let q=s.extra.keepers[id];if(!q?.unlocked||!Number.isInteger(i)||i<0||i>2||keeperPoints(q)<=0||q.skills[i]>=20)return false;q.skills[i]++;return true;}
export function resetKeeper(s,id){let q=s.extra.keepers[id];if(!q?.unlocked||!q.skills.some(Boolean)||q.resets>=3&&!M.pay(s,{gems:15},'Перераспределение навыков'))return false;q.skills=[0,0,0];q.resets++;return true;}
const modRate={atk:.006,hp:.006,crit:.004,energy:1.2,regen:.15,guard:.009,speed:.15};
export function combatPerks(s){let x=s.extra;if(!x)return {atk:0,hp:0};let g=KEEPERS.find(k=>k.id===x.activeKeeper),q=x.keepers[g.id],res={atk:.01+q.level*.0007,hp:.01+q.level*.0007,speed:0,crit:0,energy:0,regen:0,guard:0};g.stats.forEach((stat,i)=>res[stat]+=q.skills[i]*modRate[stat]);for(let b of BUILDINGS)if(b.stat==='hp'||b.stat==='atk')res[b.stat]+=x.sanctuary.buildings[b.id]*b.step;return res;}
export const keeperSkillValue=(stat,rank)=>Math.round(rank*modRate[stat]*(stat==='atk'||stat==='hp'||stat==='crit'||stat==='guard'?100:1)*10)/10;
export const keeperSkillSuffix=stat=>['atk','hp','crit','guard'].includes(stat)?'%':'';
export const sanctuaryNeed=lv=>100+lv*90;
export function sanctuaryXP(s,n){let q=s.extra.sanctuary;q.xp+=n;while(q.level<20&&q.xp>=sanctuaryNeed(q.level)){q.xp-=sanctuaryNeed(q.level);q.level++;M.reward(s,{marks:30+q.level*5,insight:15,chests:{scout:1}},'Новый уровень святилища');}}
export function donate(s,kind){let q=s.extra.sanctuary;if(q.contributions>=3)return false;let cost=kind==='gold'?{gold:350}:{dust:45};if(!M.pay(s,cost,'Вклад в святилище'))return false;q.contributions++;M.reward(s,{marks:20,insight:8,sanctuaryXP:65},'Вклад в святилище');M.track(s,'donate');return true;}
export const buildingCost=l=>({marks:45+l*26,gold:400+l*200});
export function improveBuilding(s,id){let q=s.extra.sanctuary,b=BUILDINGS.find(x=>x.id===id),lv=q.buildings[id];if(!b||lv>=8||q.level<lv+1||!M.pay(s,buildingCost(lv),'Здание: '+b.name))return false;q.buildings[id]++;sanctuaryXP(s,40);return true;}
export const expeditionSlots=s=>s.extra.sanctuary.level>=8?3:s.extra.sanctuary.level>=3?2:1;
export function eligibleExpedition(s,route){return Object.keys(s.owned).map(Number).filter(id=>!s.team.includes(id)&&!s.extra.expeditions.some(e=>e.beast===id)&&M.power(s,id)>=route.minPower);}
export function depart(s,routeId,id,now=Date.now()){let x=s.extra,r=EXPEDITIONS.find(q=>q.id===routeId);if(!r||x.sanctuary.level<r.level||x.expeditions.length>=expeditionSlots(s)||!eligibleExpedition(s,r).includes(id))return false;x.expeditions.push({id:'exp-'+now+'-'+id,route:r.id,beast:id,end:now+r.mins*60000});return true;}
export function claimExpedition(s,id,now=Date.now()){let x=s.extra,e=x.expeditions.find(q=>q.id===id);if(!e||e.end>now)return false;let r=EXPEDITIONS.find(q=>q.id===e.route);x.expeditions=x.expeditions.filter(q=>q.id!==id);M.reward(s,{...r.reward,sanctuaryXP:40},'Экспедиция: '+r.name);return true;}
export function rushExpedition(s,id,now=Date.now()){let e=s.extra.expeditions.find(q=>q.id===id);if(!e||e.end<=now||!M.pay(s,{gems:Math.max(1,Math.ceil((e.end-now)/300000))},'Ускорение экспедиции'))return false;e.end=now;return true;}
export const TRIALS=[{name:'Испытание скорости',desc:'Противники быстрее на 10%',type:'speed'},{name:'Испытание стойкости',desc:'У врагов на 20% больше здоровья',type:'hp'},{name:'Испытание энергии',desc:'Враги начинают с 70 энергии',type:'energy'},{name:'Испытание силы',desc:'Враги наносят на 15% больше урона',type:'attack'},{name:'Страж у врат',desc:'Усиленные враги, высшая награда',type:'boss'}];
export function trialEntry(s){M.syncCalendar(s);let q=s.extra.trial;if(q.attempts<=0||q.stage>=TRIALS.length)return false;q.attempts--;return true;}
export function trialResult(s,won){let q=s.extra.trial;if(won&&q.stage<TRIALS.length)q.stage++;return {marks:won?25+q.stage*5:6,insight:won?12:3,sanctuaryXP:won?45:10};}
export function trialReward(i){return i===5?{choice:[2],gems:60,keeperFragments:{moon:15},insight:50}:i===3?{chests:{royal:1},keeperFragments:{storm:12},gems:20}:{marks:30+10*i,insight:10*i,keeperFragments:{[KEEPERS[i%4].id]:8},gold:250*i};}
export function claimTrial(s,i){M.syncCalendar(s);let q=s.extra.trial;if(!Number.isInteger(i)||i<1||i>q.stage||q.claimed.includes(i))return false;q.claimed.push(i);M.reward(s,trialReward(i),'Испытание '+i);return true;}
export function moreTrials(s){M.syncCalendar(s);let q=s.extra.trial;if(q.attempts>=5||q.stage>=5||!M.pay(s,{gems:30},'Попытки испытаний'))return false;q.attempts+=2;return true;}
export const eventReward=(i,paid)=>paid?(i%5===0?{choice:[i===15?3:2],keeperFragments:{moon:10},insight:40}:{eventCoins:35+i*2,insight:12+i,chests:i%3===0?{veteran:1}:{}}):(i%5===0?{chests:{royal:1},gems:15,keeperFragments:{[KEEPERS[(i/5)%5].id]:10}}:{gold:150+i*20,marks:8+i,insight:5+i});
export function claimEventPass(s,i,paid=false){M.syncCalendar(s);let q=s.extra.eventPass,key=paid?'paid':'free';if(!Number.isInteger(i)||i<1||i>15||q.xp<i*50||paid&&!q.premium||q[key].includes(i))return false;q[key].push(i);M.reward(s,eventReward(i,paid),'Награда событийного пропуска');return true;}
export function activateEventPass(s,verified=false){M.syncCalendar(s);let q=s.extra.eventPass;if(q.premium||!verified&&!M.pay(s,{gems:220},'Пропуск события'))return false;q.premium=true;return true;}
export const FUND_LEVELS=Array.from({length:20},(_,i)=>2+i*2);
export function fundReward(l,p){return p?{gems:35+l*4,insight:15+l,choice:l%10===0?[3]:[],wildcards:[l*2,l,l/2|0,Math.floor(l/5)]}:{gold:l*120,insight:8+l,marks:20,chests:l%10===0?{royal:1}:{}};}
export function claimFund(s,l,paid=false){let q=s.extra.fund,key=paid?'paid':'free';if(!FUND_LEVELS.includes(l)||M.playerLevel(s)<l||paid&&!q.premium||q[key].includes(l))return false;q[key].push(l);M.reward(s,fundReward(l,paid),'Фонд развития · уровень '+l);return true;}
export function activateFund(s,verified=false){if(s.extra.fund.premium||!verified&&!M.pay(s,{gems:800},'Фонд развития'))return false;s.extra.fund.premium=true;return true;}
export function chooseBeast(s,index,id){let tier=s.extra.choice[index],b=getBeast(id);if(!tier||!b||b.rarity!==tier||M.EVENT_EXCLUSIVE.includes(id))return false;s.extra.choice.splice(index,1);M.grantBeast(s,id);return true;}
export const EXTRA_OFFERS=[
 {id:'academy_offer',name:'Набор наставника',icon:'☀',level:1,price:{gems:65},bundle:{insight:55,keeperFragments:{tide:12},gold:600}},
 {id:'guild_offer',name:'Сундук святилища',icon:'♣',level:3,price:{marks:100},bundle:{gold:1000,insight:35,chests:{veteran:1}}},
 {id:'hero_offer',name:'Контракт Вирры',icon:'ϟ',level:2,price:{honor:100},bundle:{keeperFragments:{storm:20},insight:20}},
 {id:'rare_choice',name:'Выбор редкого зверька',icon:'◆',level:2,price:{gems:180},bundle:{choice:[1],wildcards:[0,15,0,0]}},
 {id:'epic_choice',name:'Выбор эпического зверька',icon:'⬡',level:5,price:{gems:320},bundle:{choice:[2],keeperFragments:{moon:10}}},
 {id:'legacy',name:'Дневной архив знаний',icon:'▤',level:1,price:{gold:550},bundle:{insight:18,marks:15}},
 {id:'event_training',name:'Архив событий',icon:'✦',level:2,price:{eventCoins:85},bundle:{keeperFragments:{tide:10,grove:10},insight:30}},
 {id:'legend_choice',name:'Знак легендарного выбора',icon:'♛',level:8,price:{marks:460},bundle:{choice:[3]}}
];
export function buyExtra(s,id){let q=EXTRA_OFFERS.find(q=>q.id===id);if(!q||M.playerLevel(s)<q.level||s.extra.offers.claimed.includes(id)||!M.pay(s,q.price,q.name))return false;s.extra.offers.claimed.push(id);M.reward(s,q.bundle,q.name);return true;}
export function battleExtra(s,won,mode,gold=won?280:80){let x=s.extra,b=x.sanctuary.buildings,extra={gold:Math.floor(gold*b.vault*.04),insight:won?4:1,sanctuaryXP:won?20:5};if(won){extra.dust=b.forge*4;extra.marks=mode==='arena'?8:4;let g=KEEPERS[(s.wins+1)%KEEPERS.length];if(s.wins%4===0)extra.keeperFragments={[g.id]:5};}if(mode==='event')x.eventPass.xp+=won?35:10;if(mode==='trial'){append(extra,trialResult(s,won));x.eventPass.xp+=won?25:5;}x.seasonLeague.peak=Math.max(x.seasonLeague.peak,s.trophies);return extra;}
export function mergeRewards(a,b){return append(a,b);}

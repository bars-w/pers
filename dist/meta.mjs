import * as Star from './starlight.mjs';
import * as X from './systems.mjs';
import {ROSTER,getBeast,knownBeastId,savedRole,QUESTS,ELEMENTS} from './data.mjs';
export const SAVE_KEY='beastbreak:v1';
export const DAY=86400000;
export const dateKey=(now=Date.now())=>new Date(now).toISOString().slice(0,10);
export const weekKey=(now=Date.now())=>{const d=new Date(now);const weekday=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-weekday);return dateKey(d.getTime());};
const SEASON_ANCHOR=Date.UTC(2026,11,28),SEASON_DAYS=28;
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2,10);
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const CURRENCY={
 gold:{name:'Золото',icon:'●',color:'#ffcf74'},gems:{name:'Кристаллы',icon:'◆',color:'#a3ecff'},essence:{name:'Эссенция',icon:'✦',color:'#d7b0ff'},
 dust:{name:'Пыль сигилов',icon:'✶',color:'#e4bafa'},keys:{name:'Ключи',icon:'⚿',color:'#f8d3a0'},honor:{name:'Медали арены',icon:'♜',color:'#e9ae6b'},
 eventCoins:{name:'Жетоны события',icon:'⬢',color:'#7eeac9'},tickets:{name:'Билеты события',icon:'◫',color:'#79d4f7'},insight:{name:'Знания хранителей',icon:'☀',color:'#fde28f'},marks:{name:'Знаки святилища',icon:'♣',color:'#adf390'},xp:{name:'Опыт аккаунта',icon:'⬟',color:'#85edcb'}
};
const moneyKeys=Object.keys(CURRENCY).filter(k=>k!=='xp');
export const EVENT_EXCLUSIVE=[54,55];
export const CARD_UNLOCK=[10,16,24,32];
export const RUNE_STATS={
 hp:{name:'Здоровье',icon:'♥',base:.045,desc:'Максимальное здоровье'},atk:{name:'Атака',icon:'⚔',base:.04,desc:'Сила урона и лечения'},
 speed:{name:'Скорость',icon:'ϟ',base:1.15,desc:'Место в порядке хода'},energy:{name:'Энергия',icon:'✦',base:3,desc:'Стартовая энергия и восстановление'},
 crit:{name:'Критический удар',icon:'✹',base:.026,desc:'Вероятность усиленного удара'},guard:{name:'Барьер',icon:'▣',base:.045,desc:'Усиление щитов и защиты'}
};
export const RUNE_SLOTS=[{level:2,gold:400,name:'Ядро'},{level:5,gold:1100,name:'Резонатор'},{level:9,gold:2600,name:'Печать'}];
export const TALENT_LEVELS=[4,8,12];
export const TALENTS=[
 [{name:'Стальной дух',desc:'Здоровье +8%',stat:'hp',value:.08},{name:'Острые когти',desc:'Атака +8%',stat:'atk',value:.08}],
 [{name:'Молниеносность',desc:'Скорость +2',stat:'speed',value:2},{name:'Исток',desc:'Стартовая энергия +12',stat:'energy',value:12}],
 [{name:'Точный удар',desc:'Шанс критического удара +8%',stat:'crit',value:.08},{name:'Страж',desc:'Эффективность щита +18%',stat:'guard',value:.18}]
];
export const CHESTS={
 scout:{name:'Полевой сундук',color:'#a8bdcf',duration:60,keys:1,icon:'▣',minRarity:0},
 veteran:{name:'Сундук чемпиона',color:'#78d6ed',duration:300,keys:2,icon:'▣',minRarity:1},
 royal:{name:'Королевский сундук',color:'#c6a9ff',duration:900,keys:4,icon:'▣',minRarity:2},
 legend:{name:'Древний реликварий',color:'#ffd088',duration:1800,keys:6,icon:'◆',minRarity:3}
};
const unitDefault=(cards=0)=>({level:1,shards:0,ranks:[1,1,1,1],stars:0,sockets:[false,false,false],runes:[null,null,null],talents:[null,null,null]});
export function seasonInfo(now=Date.now()){
 let n=Math.max(0,Math.floor((now-SEASON_ANCHOR)/(SEASON_DAYS*DAY))),start=SEASON_ANCHOR+n*SEASON_DAYS*DAY;
 return {id:'season-'+(n+1),number:n+1,name:['Цветение луны','Лунный разлом','Вихрь стихий','Золотая тропа'][n%4],start,end:start+SEASON_DAYS*DAY};
}
export function eventInfo(now=Date.now()){
 let start=Date.parse(weekKey(now)),n=Math.max(0,Math.floor((start-SEASON_ANCHOR)/(7*DAY))),kind=n%3;
 return {id:'event-'+start,number:n+1,start,end:start+7*DAY,kind,name:['Кубок резонанса','Охота на хранителей','Шторм стихий'][kind],desc:['Уязвимости дают больше заряда Разлома.','Защитники получают дополнительное здоровье.','Все бойцы начинают с повышенной энергией.'][kind],element:ELEMENTS[n%ELEMENTS.length],featured:getBeast(EVENT_EXCLUSIVE[n%EVENT_EXCLUSIVE.length])};
}
function seasonState(now=Date.now()){let i=seasonInfo(now);return {id:i.id,table:i.number>=2?2:1,pace:i.number>=2?2:1,xp:0,tier:0,premium:false,free:[],paid:[],diamond:[],bonusClaimed:0};}
function eventState(now=Date.now()){return {id:eventInfo(now).id,points:0,battles:0,wins:0,claimed:[],ticketsDate:dateKey(now),tickets:5,exchange:{}};}
export function defaults(now=Date.now()){
 let owned=Object.fromEntries([0,1,2,3,4,5,6,7].map(i=>[i,unitDefault()])),cardBook=Object.fromEntries([0,1,2,3,4,5,6,7].map(i=>[i,24]));
 return {version:3,sky:Star.newSky(weekKey(now),dateKey(now)),insight:40,marks:60,extra:X.createExtended(now),gold:4200,gems:220,essence:85,dust:150,keys:2,honor:0,eventCoins:0,tickets:5,xp:0,trophies:0,peakTrophies:0,wins:0,battles:0,stage:1,team:[0,1,2,3],owned,cardBook,wildcards:[20,8,0,0],runes:[],chests:[],reserve:{},reserveRun:null,accountClaims:[],roadClaims:[],collectionClaims:[],
 finishedBattle:false,openedChest:false,academy:0,skippedIntro:false,
 daily:{date:dateKey(now),claimed:false,passBase:0,counters:{},rewards:[],freeChest:false,adCount:0,exchange:{}},login:{last:null,day:0,cycle:0},
 weekly:{week:weekKey(now),counters:{},claimed:[],exchange:{}},season:seasonState(now),event:eventState(now),vip:{until:0,last:null},offers:{date:dateKey(now),claimed:[]},
 history:[],achievements:[],pity:{standard:0,premium:0,rune:0},mail:[{id:'welcome-v2',title:'Добро пожаловать на арену',text:'Стартовый набор Академии и сигил мастерства.',bundle:{gold:700,essence:12,chests:{scout:1},runes:[{stat:'atk',rarity:0}],wildcards:[8,4,0,0]},claimed:false,date:now}],transactions:[],purchases:{},receipts:[],settings:{sound:true,volume:65,quality:'auto'}};
}
// Keep retired unlocks and their original equipment in the export. Rune ownership
// is calculated only from active heroes, so their runes can still be equipped.
function migrateRoster(s,raw){
 const retired=([id])=>knownBeastId(id)&&!getBeast(id);
 const owned=Object.entries(raw.owned).filter(retired);
 const cards=Object.entries(raw.cardBook||{}).filter(retired);
 if(!owned.length&&!cards.length)return;
 const archive=s.rosterArchive={
  ...raw.rosterArchive,
  owned:{...raw.rosterArchive?.owned,...Object.fromEntries(owned)},
  cardBook:{...raw.rosterArchive?.cardBook,...Object.fromEntries(cards)}
 };
 if(s.team.every(getBeast))return;
 archive.team=[...s.team];
 const busy=new Set(s.team);
 if(Array.isArray(s.extra?.expeditions))for(const e of s.extra.expeditions)if(e)busy.add(Number(e.beast));
 s.team=s.team.map(id=>{
  if(getBeast(id))return id;
  const available=ROSTER.filter(b=>s.owned[b.id]&&!busy.has(b.id));
  const next=available.find(b=>b.role===savedRole(id))??available[0]??ROSTER.find(b=>!busy.has(b.id));
  s.owned[next.id]??=unitDefault();
  busy.add(next.id);
  return next.id;
 });
}
export function normalizeState(raw,now=Date.now()){
 let base=defaults(now),old=raw?.version===1;
 if(!raw||![1,2,3].includes(raw.version)||!raw.owned||!Array.isArray(raw.team)||raw.team.length!==4||new Set(raw.team.map(Number)).size!==4||!raw.team.every(id=>knownBeastId(id)&&raw.owned[id]))return base;
 let s={...base,...raw,version:3,owned:{},cardBook:{...(raw.cardBook||{})},wildcards:Array.isArray(raw.wildcards)?raw.wildcards.slice(0,4):[20,8,0,0],pity:{...base.pity,...raw.pity},vip:{...base.vip,...raw.vip},login:{...base.login,...raw.login},settings:{...base.settings,...raw.settings},purchases:{...raw.purchases}};
 s.settings.sound=s.settings.sound!==false;
 s.skippedIntro=s.skippedIntro===true;
 s.academy=Number.isSafeInteger(s.academy)&&s.academy>=0?s.academy&2047:0;
 s.settings.volume=Number.isFinite(s.settings.volume)?clamp(Math.round(s.settings.volume),0,100):65;
 s.settings.musicVolume=Number.isFinite(s.settings.musicVolume)?clamp(Math.round(s.settings.musicVolume),0,100):32;
 if(typeof s.settings.music!=='boolean')delete s.settings.music;
 for(let [id,o] of Object.entries(raw.owned)){if(!getBeast(id)||!o)continue;let clean={...unitDefault(),...o};clean.level=clamp(Math.floor(Number(o.level)||1),1,15);clean.stars=clamp(Math.floor(Number(o.stars)||0),0,5);clean.ranks=Array.from({length:4},(_,i)=>clamp(Math.floor(Number(o.ranks?.[i])||1),1,5));clean.sockets=Array.from({length:3},(_,i)=>!!o.sockets?.[i]);clean.runes=Array.from({length:3},(_,i)=>typeof o.runes?.[i]==='string'?o.runes[i]:null);clean.talents=Array.from({length:3},(_,i)=>[0,1].includes(o.talents?.[i])?o.talents[i]:null);s.owned[id]=clean;if(old)s.cardBook[id]=Math.max(24,Number(o.shards)||0);}
 for(let k of [...moneyKeys,'xp','stage','wins','battles','trophies','peakTrophies'])s[k]=Math.max(k==='stage'?1:0,Math.floor(Number(s[k])||0));
 s.peakTrophies=Math.max(s.peakTrophies,s.trophies);s.team=s.team.map(Number);s.wildcards=Array.from({length:4},(_,i)=>Math.max(0,Math.floor(Number(s.wildcards[i])||0)));
 for(let k of ['runes','chests','accountClaims','roadClaims','collectionClaims','history','achievements','mail','transactions','receipts'])if(!Array.isArray(s[k]))s[k]=base[k];
 s.cardBook=Object.fromEntries(Object.entries(s.cardBook).filter(([id])=>getBeast(id)).map(([id,n])=>[id,Math.max(0,Math.floor(Number(n)||0))]));
 s.runes=s.runes.filter(r=>r&&typeof r.id==='string'&&RUNE_STATS[r.stat]&&Number.isInteger(r.rarity)&&r.rarity>=0&&r.rarity<=3).map(r=>({...r,level:clamp(Number(r.level)||1,1,10)}));
 s.chests=s.chests.filter(c=>c&&Object.hasOwn(CHESTS,c.type)&&typeof c.id==='string').slice(0,5);
 const runeIds=new Set(s.runes.map(r=>r.id)),equipped=new Set();for(let o of Object.values(s.owned))o.runes=o.runes.map((id,i)=>{if(!o.sockets[i]||!runeIds.has(id)||equipped.has(id))return null;equipped.add(id);return id;});
 if(old){s.gold+=900;s.dust+=100;s.keys+=1;s.wildcards=[Math.max(20,s.wildcards[0]),Math.max(8,s.wildcards[1]),s.wildcards[2],s.wildcards[3]];s.mail=base.mail;}
 s.daily={...base.daily,...s.daily};s.weekly={...base.weekly,...s.weekly};s.season={...base.season,...s.season};
 s.history=s.history.filter(h=>h&&typeof h.won==='boolean').slice(0,30);
 for(const period of [s.daily,s.weekly])period.counters={...period.counters};
 s.finishedBattle=s.finishedBattle===true||s.history.some(h=>!h.forfeit)||s.wins>0;
 s.openedChest=s.openedChest===true||s.weekly.counters.battleChest>0||s.daily.counters.battleChest>0;
 // Keep the advertised table of an existing pass through rollover and mail.
 if(raw.season?.id){
  s.season.table=raw.season.table===2?2:1;
  s.season.pace=raw.season.pace===2?2:1;
 }
 if(!Number.isSafeInteger(s.daily.passBase)||s.daily.passBase<0)s.daily.passBase=0;
 s.season.xp=Math.max(0,Number.isSafeInteger(s.season.xp)?s.season.xp:0);
 s.season.bonusClaimed=clamp(Math.trunc(Number(s.season.bonusClaimed)||0),0,Math.floor(Math.max(0,s.season.xp-4800)/240));
 s.season.tier=clamp(Math.trunc(Number(s.season.tier)||0),s.season.premium?1:0,2);
 for(const key of ['free','paid','diamond'])s.season[key]=[...new Set(Array.isArray(s.season[key])?s.season[key].filter(n=>Number.isInteger(n)&&n>=1&&n<=PASS_LEVELS):[])];
 s.event={...base.event,...s.event};s.offers={...base.offers,...s.offers};if(!Array.isArray(s.offers.claimed))s.offers.claimed=[];s.reserve=Object.fromEntries(Object.entries(s.reserve||{}).filter(([type,n])=>Object.hasOwn(CHESTS,type)&&Number.isSafeInteger(n)&&n>=0));
 const run=s.reserveRun;
 if(!run||typeof run.id!=='string'||!Number.isSafeInteger(run.readyAt)||run.readyAt<=0||
    !Array.isArray(run.types)||!run.types.length||run.types.length>RESERVE_LIMIT||
    !run.types.every(type=>typeof type==='string'&&Object.hasOwn(CHESTS,type)))s.reserveRun=null;
 else if(!Number.isSafeInteger(run.startedAt)||run.startedAt>=run.readyAt)run.startedAt=run.readyAt-1000;
 migrateRoster(s,raw);
 Star.normalizeSky(s,weekKey(now),dateKey(now));X.normalizeExtended(s,now);syncCalendar(s,now);return s;
}
export function load(){try{return normalizeState(JSON.parse(localStorage.getItem(SAVE_KEY)||'null'));}catch{return defaults();}}
export const save=s=>{localStorage.setItem(SAVE_KEY,JSON.stringify(s));};
export const vipActive=(s,now=Date.now())=>s.vip.until>now;
function log(s,source,bundle){if(!source)return;s.transactions??=[];s.transactions.unshift({source,date:Date.now(),bundle:JSON.parse(JSON.stringify(bundle||{}))});s.transactions=s.transactions.slice(0,80);}
// Snapshot earned prizes before clearing their progress. Opening the letter
// later must not depend on the current rotation or on which slots are free.
export function mailEarned(s,id,title,bundle,now){
 if(!Object.keys(bundle).length||s.mail.some(m=>m.id===id))return;
 s.mail.unshift({id,title,text:'Заработанные награды за прошлый период.',bundle,claimed:false,date:now});
}
function mailQuests(s,period,quests,claimed,id,title,now){
 const bundle={};
 for(const q of quests){
  if(period.counters?.[q.id]>=q.target&&!claimed?.includes(q.id))mergeBundle(bundle,q.reward);
 }
 mailEarned(s,id,title,bundle,now);
}
function mailEventRoad(s,now){
 const {id,points,claimed}=s.event,bundle={};
 for(const q of EVENT_ROAD){
  if(!(points>=q.points)||claimed?.includes(q.points))continue;
  mergeBundle(bundle,q.bundle);
  if(q.points===700){
   const start=Number(/^event-([0-9]{1,14})$/.exec(id)?.[1]);
   if(Number.isFinite(start))bundle.beasts=[eventInfo(start).featured.id];
  }
 }
 mailEarned(s,'road-'+id,'Итоги дороги события',bundle,now);
}
export function syncCalendar(s,now=Date.now()){
 const day=dateKey(now),week=weekKey(now),si=seasonInfo(now),ei=eventInfo(now);
 Star.syncSky(s,week,day,now,mergeBundle);
 if(s.daily.date!==day){
  mailQuests(s,s.daily,DAILY_QUESTS,s.daily.rewards,'daily-'+s.daily.date,'Задания дня',now);
  s.daily={date:day,claimed:false,passBase:0,counters:{},rewards:[],freeChest:false,adCount:0,exchange:{}};
 }
 if(s.weekly.week!==week){
  mailQuests(s,s.weekly,WEEKLY,s.weekly.claimed,'weekly-'+s.weekly.week,'Задания недели',now);
  s.weekly={week,counters:{},claimed:[],exchange:{}};
 }
 if(s.offers.date!==day)s.offers={date:day,claimed:[]};
 if(s.event.id!==ei.id){mailEventRoad(s,now);s.event=eventState(now);s.tickets=5;}
 if(s.event.ticketsDate!==day){s.event.ticketsDate=day;s.event.tickets=5;s.tickets=5;}
 else{s.event.tickets=Number.isFinite(s.event.tickets)?s.event.tickets:5;s.tickets=s.event.tickets;}
 if(s.season.id!==si.id){
  // Unclaimed, earned rewards are preserved through a mailbox bundle when the season changes.
  if(s.season.id){let bundle={};for(let level=1;level<=PASS_LEVELS;level++)if(s.season.xp>=passThreshold(level))for(let tier=0;tier<=s.season.tier;tier++){let track=passKey(tier);if(!s.season[track]?.includes(level))mergeBundle(bundle,seasonReward(level,tier,s.season.table));}
   const bonus=bonusRewards(s);
   if(bonus)mergeBundle(bundle,bonus);
   if(Object.keys(bundle).length)s.mail.unshift({id:'season-end-'+s.season.id,title:'Итоги прошлого сезона',text:'Все заработанные и не забранные награды.',bundle,claimed:false,date:now});
  }s.season=seasonState(now);
 }
 s.peakTrophies=Math.max(s.peakTrophies||0,s.trophies);X.syncExtended(s,now);return s;
}
function mergeBundle(target,source){for(const [k,v] of Object.entries(source||{})){if(typeof v==='number')target[k]=(target[k]||0)+v;else if(Array.isArray(v)){if(k==='wildcards')target[k]=Array.from({length:4},(_,i)=>(target[k]?.[i]||0)+(v[i]||0));else target[k]=[...(target[k]||[]),...v];}else if(v&&typeof v==='object'){target[k]??={};Object.entries(v).forEach(([id,n])=>target[k][id]=(target[k][id]||0)+n);}}return target;}
export function canPay(s,c){return Object.entries(c).every(([k,v])=>moneyKeys.includes(k)&&Number.isFinite(v)&&v>=0&&(s[k]||0)>=v);}
export function pay(s,c,source=''){if(!canPay(s,c))return false;for(const [k,v] of Object.entries(c))s[k]-=v;if('tickets' in c)s.event.tickets=s.tickets;log(s,source,Object.fromEntries(Object.entries(c).map(([k,v])=>[k,-v])));return true;}
export function grantCards(s,id,qty){const b=getBeast(id);if(!b||qty<=0)return false;s.cardBook[id]=(s.cardBook[id]||0)+Math.floor(qty);if(!s.owned[id]&&s.cardBook[id]>=CARD_UNLOCK[b.rarity]){s.cardBook[id]-=CARD_UNLOCK[b.rarity];s.owned[id]=unitDefault();return true;}return false;}
export function grantBeast(s,id){let b=getBeast(id);if(!b)return false;if(s.owned[id]){s.owned[id].shards+=10;grantCards(s,id,CARD_UNLOCK[b.rarity]);s.essence+=3;return false;}s.owned[id]=unitDefault();grantCards(s,id,Math.ceil(CARD_UNLOCK[b.rarity]/2));return true;}
export function chestCapacity(s){return vipActive(s)?5:4;}
export function addChest(s,type,count=1){if(!CHESTS[type])return;for(let i=0;i<count;i++){if(s.chests.length<chestCapacity(s))s.chests.push({id:uid(),type,readyAt:null,acquired:Date.now()});else s.reserve[type]=(s.reserve[type]||0)+1;}}
export function createRune(s,{stat,rarity=0,level=1}={}){if(!RUNE_STATS[stat])stat='atk';const r={id:uid(),stat,rarity:clamp(rarity,0,3),level:clamp(level,1,10)};s.runes.push(r);return r;}
export const DAILY_PASS_BASE=200;
const seasonPoints=n=>Math.min(n,DAILY_PASS_BASE)+Math.floor(Math.max(0,n-DAILY_PASS_BASE)/10);
function earnXP(s,n){
 // Use the UTC day total to carry fractions through multiple rewards and reloads.
 if(s.daily.date!==dateKey())syncCalendar(s);
 s.xp+=n;
 if(s.season.pace!==2){s.season.xp+=n;return;}
 const old=s.daily.passBase||0;
 s.daily.passBase=old+n;
 s.season.xp+=seasonPoints(old+n)-seasonPoints(old);
}
export function reward(s,r,source=''){if(!r)return r;for(const [k,v] of Object.entries(r)){if(k==='xp'){earnXP(s,v);}else if(moneyKeys.includes(k)){s[k]+=v;if(k==='tickets')s.event.tickets=s.tickets;}else if(k==='cards')Object.entries(v).forEach(([id,n])=>grantCards(s,Number(id),n));else if(k==='wildcards')v.forEach((n,i)=>s.wildcards[i]=(s.wildcards[i]||0)+n);else if(k==='chests')Object.entries(v).forEach(([type,n])=>addChest(s,type,n));else if(k==='runes')v.forEach(rune=>createRune(s,rune));else if(k==='beasts')v.forEach(id=>grantBeast(s,id));else if(k==='shards')Object.entries(v).forEach(([id,n])=>{if(s.owned[id])s.owned[id].shards+=n;});else X.grantExtra(s,k,v);}
 log(s,source,r);return r;}
export const playerLevel=s=>1+Math.floor(s.xp/240);
export const cardNeed=(level,rarity=0)=>Math.ceil((4+level*2.7)*(1+rarity*.26));
export const levelCost=(l,rarity=0)=>({gold:Math.round(220*Math.pow(1.30,l-1)*(1+rarity*.17)),essence:Math.ceil(l*3*(1+rarity*.12))});
export const skillCost=(r,i)=>({gold:150*r*(i+1),essence:r*2});
export function canUpgrade(s,id){let b=getBeast(id),o=s.owned[id];return !!o&&o.level<15&&canPay(s,levelCost(o.level,b.rarity))&&(s.cardBook[id]||0)+(s.wildcards[b.rarity]||0)>=cardNeed(o.level,b.rarity);}
export function upgrade(s,id){let b=getBeast(id),o=s.owned[id];if(!canUpgrade(s,id))return false;let n=cardNeed(o.level,b.rarity),own=Math.min(s.cardBook[id]||0,n);pay(s,levelCost(o.level,b.rarity),'Повышение уровня '+b.name);s.cardBook[id]=(s.cardBook[id]||0)-own;s.wildcards[b.rarity]-=n-own;o.level++;track(s,'upgrade');return true;}
export function ascend(s,id){let o=s.owned[id],b=getBeast(id);let cost=20+10*(o?.stars||0);if(!o||o.level<3||(o.stars||0)>=5||o.shards<cost||!pay(s,{gold:350*(1+(o.stars||0))},'Возвышение '+b.name))return false;o.shards-=cost;o.stars=(o.stars||0)+1;track(s,'upgrade');return true;}
export function upgradeSkill(s,id,i){let b=getBeast(id),o=s.owned[id];if(!o||!b.skills[i]||o.level<b.skills[i].unlock||o.ranks[i]>=5||!pay(s,skillCost(o.ranks[i],i),'Навык '+b.name))return false;o.ranks[i]++;track(s,'upgrade');return true;}
export const talentCost=i=>({essence:[18,35,60][i],gold:[350,850,1800][i]});
export function selectTalent(s,id,tier,choice){const o=s.owned[id];if(!o||!TALENTS[tier]?.[choice]||o.level<TALENT_LEVELS[tier]||o.talents[tier]!==null||!pay(s,talentCost(tier),'Талант '+getBeast(id).name))return false;o.talents[tier]=choice;track(s,'upgrade');return true;}
export function resetTalent(s,id,tier){let o=s.owned[id];if(!o||o.talents[tier]===null||!pay(s,{gold:250*(tier+1)},'Сброс таланта'))return false;o.talents[tier]=null;return true;}
export function unlockSocket(s,id,i){let o=s.owned[id],rule=RUNE_SLOTS[i];if(!o||!rule||o.level<rule.level||o.sockets[i]||!pay(s,{gold:rule.gold},'Гнездо сигила'))return false;o.sockets[i]=true;track(s,'upgrade');return true;}
export const runeOwner=(s,runeId)=>Object.entries(s.owned).find(([_,o])=>o.runes?.includes(runeId));
export function equipRune(s,id,i,runeId){let o=s.owned[id];if(!o||!o.sockets[i]||!s.runes.find(r=>r.id===runeId))return false;for(let x of Object.values(s.owned))x.runes=x.runes.map(r=>r===runeId?null:r);o.runes[i]=runeId;return true;}
export function unequipRune(s,id,i){let o=s.owned[id];if(!o||!o.runes[i])return false;o.runes[i]=null;return true;}
export const runeValue=r=>RUNE_STATS[r.stat].base*(1+r.rarity*.45)*(1+(r.level-1)*.15);
export const runeCost=r=>({dust:Math.ceil(25*r.level*(1+r.rarity*.55)),gold:120*r.level*(1+r.rarity)});
export function upgradeRune(s,id){let r=s.runes.find(r=>r.id===id);if(!r||r.level>=10||!pay(s,runeCost(r),'Усиление сигила'))return false;r.level++;track(s,'upgrade');return true;}
export function salvageRune(s,id){let r=s.runes.find(r=>r.id===id);if(!r||runeOwner(s,id))return false;s.runes=s.runes.filter(x=>x.id!==id);reward(s,{dust:18*(r.rarity+1)*r.level},'Разбор сигила');return true;}
export function craftRune(s,kind='standard',stat=null,rng=Math.random){let cost=kind==='focused'?{dust:180,gold:700}:{dust:80,gold:300};if(!pay(s,cost,'Ковка сигила'))return null;s.pity.rune++;let roll=rng(),rarity=kind==='focused'?(roll<.12?3:roll<.43?2:1):(roll<.04?3:roll<.18?2:roll<.45?1:0);if(s.pity.rune>=7)rarity=Math.max(2,rarity);if(rarity>=2)s.pity.rune=0;let keys=Object.keys(RUNE_STATS);let r=createRune(s,{stat:RUNE_STATS[stat]?stat:keys[Math.floor(rng()*keys.length)],rarity});track(s,'craft');return r;}
export function collectionPower(s){return Object.entries(s.owned).reduce((a,[id,o])=>a+Math.max(1,o.level)*(getBeast(id).rarity+1)+o.stars*3+o.ranks.reduce((t,v)=>t+v-1,0),0);}
export function masteryBonus(s){return Math.min(.25,collectionPower(s)*.0015);}
export function effectiveStats(s,id){
 const b=getBeast(id),o=s.owned[id];if(!o)return {hp:b.hp,atk:b.atk,speed:b.speed,energy:40,crit:.10,guard:0,regen:8};
 const mod={hp:masteryBonus(s),atk:masteryBonus(s),speed:0,energy:0,crit:0,guard:0};
 for(let i=0;i<3;i++){let t=TALENTS[i][o.talents[i]];if(t)mod[t.stat]+=t.value;let r=s.runes.find(r=>r.id===o.runes[i]);if(r)mod[r.stat]+=runeValue(r);}
 let scale=1+(o.level-1)*.14+(o.stars||0)*.12,perks=X.combatPerks(s);
 return {hp:Math.round(b.hp*scale*(1+mod.hp)*(1+(perks.hp||0))),atk:Math.round(b.atk*scale*(1+mod.atk)*(1+(perks.atk||0))),speed:b.speed+(o.level-1)*.45+mod.speed+(perks.speed||0),energy:Math.min(95,Math.round(40+mod.energy+(perks.energy||0))),crit:Math.min(.5,.1+mod.crit+(perks.crit||0)),guard:mod.guard+(perks.guard||0),regen:8+Math.floor(mod.energy/8+(perks.regen||0))};
}
export function power(s,id){if(!s.owned[id])return 0;let t=effectiveStats(s,id),o=s.owned[id];return Math.round(t.hp+t.atk*4+t.speed*2+(o.ranks.reduce((a,b)=>a+b,0)-4)*13+t.crit*100+t.guard*80+t.energy*.5);}
export const LEAGUES=[{name:'Бронзовая',min:0},{name:'Серебряная',min:200},{name:'Золотая',min:500},{name:'Платиновая',min:1000},{name:'Алмазная',min:1800},{name:'Легендарная',min:3000},{name:'Мифическая',min:4500},{name:'Чемпионская',min:6500}];
export function league(s){let i=0;LEAGUES.forEach((v,n)=>{if(s.trophies>=v.min)i=n;});return {...LEAGUES[i],next:LEAGUES[i+1]?.min||null,index:i};}
export const ROAD=[30,75,120,200,300,400,500,650,800,1000,1200,1450,1800,2100,2500,3000,3500,4000,4500,5000,5750,6500,7500,8500,10000].map((at,i)=>({at,bundle:i%5===4?{chests:{[i>12?'royal':'veteran']:1},gems:55,honor:45}:i%3===2?{wildcards:[15+i,8,Math.floor(i/2),Math.floor(i/8)],gold:400+i*70}:i%3===1?{keys:1+(i>10?1:0),dust:40+i*6,gems:15}:{gold:350+i*80,essence:8+i*2,honor:20+i*3}}));
export function claimRoad(s,at){let q=ROAD.find(x=>x.at===at);if(!q||s.peakTrophies<at||s.roadClaims.includes(at))return false;s.roadClaims.push(at);reward(s,q.bundle,'Трофейная дорога '+at);return true;}
export const ACCOUNT_ROAD=Array.from({length:40},(_,i)=>({level:i+1,bundle:(i+1)%5===0?{gems:45+i,dust:100,chests:{[i>=19?'royal':'veteran']:1},wildcards:[12,8,4,0]}:i%3===1?{gold:400+i*60,keys:1,essence:10+i}:{gold:300+i*65,wildcards:[8+i,3+Math.floor(i/3),0,0],essence:6+Math.floor(i/2)}}));
export function claimAccount(s,lv){let q=ACCOUNT_ROAD.find(x=>x.level===lv);if(!q||playerLevel(s)<lv||s.accountClaims.includes(lv))return false;s.accountClaims.push(lv);reward(s,q.bundle,'Уровень аккаунта '+lv);return true;}
export function collectionSteps(element){
 const size=ROSTER.filter(b=>b.element===element).length;
 return [2,3].filter(n=>n<=size);
}
export function collectionCount(s,element){return ROSTER.filter(b=>b.element===element&&s.owned[b.id]).length;}
export function collectionReward(n){return n===3?{chests:{veteran:1},essence:30,dust:70}:{gold:500,wildcards:[8,3,0,0]};}
export function claimCollection(s,element,n){if(!ELEMENTS.find(e=>e.id===element)||!collectionSteps(element).includes(n)||collectionCount(s,element)<n||s.collectionClaims.includes(element+':'+n))return false;s.collectionClaims.push(element+':'+n);reward(s,collectionReward(n),'Коллекция '+element+':'+n);return true;}
export const ACHIEVEMENTS=[{id:'collector',name:'Коллекционер',desc:'Открыть 12 зверьков',target:12,value:s=>Object.keys(s.owned).length,reward:{gems:45,gold:700,xp:150}},{id:'veteran',name:'Ветеран',desc:'Одержать 10 побед',target:10,value:s=>s.wins,reward:{gems:50,essence:20,xp:180}},{id:'explorer',name:'Исследователь',desc:'Дойти до 6-й главы',target:6,value:s=>s.stage,reward:{gold:1200,gems:30,xp:160}},{id:'ranked',name:'Покоритель лиги',desc:'Собрать 200 трофеев',target:200,value:s=>s.peakTrophies,reward:{gold:1000,gems:50,xp:200}},{id:'forge',name:'Мастер ковки',desc:'Собрать 5 сигилов',target:5,value:s=>s.runes.length,reward:{dust:250,chests:{veteran:1},xp:180}},{id:'elite',name:'Элитный отряд',desc:'Достичь 1800 силы отряда',target:1800,value:s=>s.team.reduce((a,id)=>a+power(s,id),0),reward:{chests:{royal:1},xp:250,gems:60}},{id:'codex',name:'Дикий пантеон',desc:'Открыть 28 зверьков',target:28,value:s=>Object.keys(s.owned).length,reward:{chests:{legend:1},gems:120,xp:400}}];
export function claimAchievement(s,id){let q=ACHIEVEMENTS.find(q=>q.id===id);if(!q||s.achievements.includes(id)||q.value(s)<q.target)return false;s.achievements.push(id);reward(s,q.reward,'Достижение '+q.name);return true;}
export const DAILY_QUESTS=[...QUESTS,{id:'arena',name:'Вызов арены',desc:'Сыграй 2 боя в лиге',target:2,reward:{honor:25,gold:250,xp:70}},{id:'event',name:'Событие дня',desc:'Сыграй 1 бой события',target:1,reward:{eventCoins:20,dust:30,xp:60}},{id:'craft',name:'Работа кузницы',desc:'Создай 1 сигил',target:1,reward:{dust:45,essence:10,xp:50}},{id:'battleChest',name:'Охотник за трофеями',desc:'Открой боевой сундук',target:1,reward:{gold:200,keys:1,xp:60}}];
export const WEEKLY=[{id:'wins',target:8,name:'Властелин арены',desc:'Выиграй 8 боёв за неделю',reward:{gold:1200,gems:50,xp:180}},{id:'play',target:15,name:'Несгибаемый',desc:'Сыграй 15 боёв за неделю',reward:{gold:950,essence:20,xp:150}},{id:'upgrade',target:10,name:'Наставник',desc:'Сделай 10 улучшений',reward:{gold:900,essence:15,xp:140}},{id:'event',target:10,name:'В центре событий',desc:'Сыграй 10 боёв события',reward:{eventCoins:100,chests:{veteran:1},xp:180}},{id:'battleChest',target:8,name:'Кладоискатель',desc:'Открой 8 боевых сундуков',reward:{chests:{royal:1},gems:40,xp:200}},{id:'craft',target:4,name:'Сигилы и кузница',desc:'Создай 4 сигила',reward:{dust:200,keys:1,xp:150}}];
export function weeklyState(s){syncCalendar(s);return s.weekly;}
export function track(s,id,n=1){syncCalendar(s);s.weekly.counters[id]=(s.weekly.counters[id]||0)+n;s.daily.counters[id]=(s.daily.counters[id]||0)+n;}
export function claimWeekly(s,id){syncCalendar(s);let q=WEEKLY.find(x=>x.id===id);if(!q||s.weekly.claimed.includes(id)||(s.weekly.counters[id]||0)<q.target)return false;s.weekly.claimed.push(id);reward(s,q.reward,'Недельное задание '+q.name);return true;}
export function quest(s,id){syncCalendar(s);let q=DAILY_QUESTS.find(x=>x.id===id);if(!q||s.daily.rewards.includes(id)||(s.daily.counters[id]||0)<q.target)return false;s.daily.rewards.push(id);reward(s,q.reward,'Задание '+q.name);return true;}
export function claimAllQuests(s){let n=0;for(let q of DAILY_QUESTS)if(quest(s,q.id))n++;for(let q of WEEKLY)if(claimWeekly(s,q.id))n++;return n;}
export const LOGIN_REWARDS=[{gold:400,essence:8},{wildcards:[16,5,0,0],gold:300},{gems:30,keys:1},{dust:100,essence:15},{chests:{veteran:1},gold:400},{wildcards:[20,12,4,0],gems:25},{chests:{royal:1},gems:50,keys:2}];
export function loginIndex(s,now=Date.now()){let day=dateKey(now);return s.login.last===day?s.login.day:((s.login.day||0)%7)+1;}
export function daily(s,now=Date.now()){syncCalendar(s,now);let day=dateKey(now);if(s.login.last===day||s.daily.claimed)return false;let next=((s.login.day||0)%7)+1;s.login.last=day;s.login.day=next;if(next===1)s.login.cycle=(s.login.cycle||0)+1;s.daily.claimed=true;reward(s,LOGIN_REWARDS[next-1],'Ежедневный вход '+next);return true;}
export function freeChest(s){syncCalendar(s);if(s.daily.freeChest)return false;s.daily.freeChest=true;addChest(s,'scout');return true;}
export function vipDaily(s){syncCalendar(s);if(!vipActive(s)||s.vip.last===dateKey())return false;s.vip.last=dateKey();reward(s,{gold:450,essence:12,keys:1,dust:40},'Ежедневная награда клуба');return true;}
export function activateVip(s,paid=false){if(!paid&&!pay(s,{gems:450},'Клуб на 30 дней'))return false;s.vip.until=Math.max(Date.now(),s.vip.until)+30*DAY;return true;}
export function mailbox(s,id){let m=s.mail.find(x=>x.id===id);if(!m||m.claimed)return false;m.claimed=true;reward(s,m.bundle,'Почта: '+m.title);return true;}
export const PASS_LEVELS=40;
export const passThreshold=level=>level*120;
export const passKey=tier=>['free','paid','diamond'][tier];
export function seasonReward(i,p=0,table=seasonInfo().number>=2?2:1){let tier=p===true?1:Number(p),n=i;
 if(tier===0)return n%10===0?{chests:{[n>=30?'royal':'veteran']:1},gems:25}:n%5===0?{wildcards:[12,6,2,0],keys:1}:n%3===0?{dust:35+n,essence:10}:n%2===0?{gold:180+n*20}:{essence:6,gold:120+n*10};
 if(tier===1)return n%10===0?{chests:{royal:1},gems:table===2?30:45}:n%5===0?{wildcards:[15,10,5,1],keys:1}:n%3===0?{dust:75+n,essence:18}:{gold:370+n*25,gems:n%2===0?(table===2?4:8):0};
 return n%10===0?{chests:{legend:1},gems:table===2?15:65}:n%5===0?{wildcards:[10,8,8,3],keys:2}:n%3===0?{runes:[{stat:Object.keys(RUNE_STATS)[n%6],rarity:2}],dust:70}:{gold:600+n*30,essence:14,gems:table===2?3:10};
}
export function claimPass(s,i,p=0){syncCalendar(s);let tier=p===true?1:Number(p),key=passKey(tier);if(!Number.isInteger(tier)||!key||!Number.isInteger(i)||i<1||i>PASS_LEVELS||s.season.xp<passThreshold(i)||tier>s.season.tier||s.season[key].includes(i))return false;s.season[key].push(i);reward(s,seasonReward(i,tier,s.season.table),'Пропуск '+i+' / '+tier);return true;}
export function claimAllPass(s){let n=0;for(let i=1;i<=PASS_LEVELS;i++)for(let tier=0;tier<=s.season.tier;tier++)if(claimPass(s,i,tier))n++;return n;}
export function passPrice(s,tier){return tier===1?260:s.season.tier===1?340:600;}
export function activatePass(s,tier,paid=false){syncCalendar(s);if(![1,2].includes(tier)||s.season.tier>=tier||!paid&&!pay(s,{gems:passPrice(s,tier)},'Активация пропуска'))return false;s.season.tier=tier;s.season.premium=tier>=1;return true;}
export const purchasePremium=s=>activatePass(s,1);
function bonusRewards(s){
 const n=Math.floor(Math.max(0,s.season.xp-passThreshold(PASS_LEVELS))/240)-s.season.bonusClaimed;
 return n>0?{gold:300*n,essence:8*n,wildcards:[3*n,2*n,0,0]}:null;
}
export function claimPassBonus(s){
 syncCalendar(s);
 const loot=bonusRewards(s);
 if(!loot)return false;
 s.season.bonusClaimed=Math.floor((s.season.xp-passThreshold(PASS_LEVELS))/240);
 return reward(s,loot,'Сверхуровни сезона');
}
const choose=(arr,rng)=>arr[Math.min(arr.length-1,Math.floor(rng()*arr.length))];
function randomCardBundle(rarity,qty,rng){let b=choose(ROSTER.filter(b=>b.rarity===rarity&&!EVENT_EXCLUSIVE.includes(b.id)),rng);return {cards:{[b.id]:qty}};}
export function rollLoot(type,rng=Math.random){
 let r={gold:120,essence:4},counts={scout:2,veteran:3,royal:4,legend:5},rar=CHESTS[type]?.minRarity||0;
 r.gold=[180,380,850,1500][rar];r.essence=[6,12,20,35][rar];r.dust=[15,40,90,180][rar];r.xp=[25,45,75,120][rar];
 for(let i=0;i<counts[type];i++){let tier=i===0?rar:Math.floor(rng()*(rar+1));if(rng()<.08&&tier<3)tier++;mergeBundle(r,randomCardBundle(tier,[10,13,16,20][tier]+rar*3,rng));}
 if(rar>=1)r.wildcards=[8+rar*4,4+rar*2,rar>=2?4:0,rar===3?2:0];
 if(rar>=2)r.runes=[{stat:choose(Object.keys(RUNE_STATS),rng),rarity:rar-1}];
 if(rar>=3)r.gems=35;return r;
}
export function chest(s,kind='standard',rng=Math.random){let cost=kind==='premium'?{gems:90}:{gold:550};if(!pay(s,cost,'Открытие капсулы'))return null;s.pity[kind]++;let x=rng(),rarity=kind==='premium'?(x<.16?3:x<.61?2:1):(x<.025?3:x<.12?2:x<.42?1:0);if(kind==='standard'&&s.pity.standard>=12)rarity=Math.max(2,rarity);if(kind==='premium'&&s.pity.premium>=8)rarity=3;if((kind==='standard'&&rarity>=2)||(kind==='premium'&&rarity===3))s.pity[kind]=0;let b=choose(ROSTER.filter(b=>b.rarity===rarity&&!EVENT_EXCLUSIVE.includes(b.id)),rng),fresh=grantBeast(s,b.id);let r={gold:kind==='premium'?180:100,essence:kind==='premium'?12:6,dust:kind==='premium'?40:15,xp:25};mergeBundle(r,randomCardBundle(Math.max(0,rarity-1),kind==='premium'?12:7,rng));reward(s,r,'Капсула');track(s,'chest');return {b,fresh,r};}
export function activeChest(s,now=Date.now()){return s.chests.find(c=>c.readyAt&&c.readyAt>now);}
export function startChest(s,id,now=Date.now()){let c=s.chests.find(c=>c.id===id);if(!c||c.readyAt||activeChest(s,now))return false;c.readyAt=now+Math.floor(CHESTS[c.type].duration*(vipActive(s,now)?.75:1))*1000;return true;}
export function speedCost(c,now=Date.now()){let remaining=c.readyAt?Math.max(0,Math.ceil((c.readyAt-now)/1000)):CHESTS[c.type].duration;return Math.max(1,Math.ceil(remaining/30));}
export function speedChest(s,id,method='keys',now=Date.now()){let c=s.chests.find(x=>x.id===id);if(!c||c.readyAt&&c.readyAt<=now)return false;let cost=method==='keys'?{keys:CHESTS[c.type].keys}:{gems:speedCost(c,now)};if(!pay(s,cost,'Ускорение сундука'))return false;c.readyAt=now;return true;}
export function openChest(s,id,now=Date.now(),rng=Math.random){let c=s.chests.find(c=>c.id===id);if(!c||!c.readyAt||c.readyAt>now)return null;let bundle=rollLoot(c.type,rng);s.chests=s.chests.filter(x=>x.id!==id);reward(s,bundle,'Боевой сундук '+CHESTS[c.type].name);s.openedChest=true;track(s,'battleChest');return {type:c.type,bundle};}
export function moveReserve(s,type){if(!s.reserve[type]||s.chests.length>=chestCapacity(s))return false;s.reserve[type]--;addChest(s,type);return true;}
// Reserve workshop runs independently from the player's individual chest slots.
// The save contains the exact boxes in transit, never the pre-rolled prize.
export const RESERVE_LIMIT=8;
export function reservePlan(s,now=Date.now()){
 const types=[];
 for(const type of ['legend','royal','veteran','scout']){
  const n=Math.min(RESERVE_LIMIT-types.length,s.reserve[type]||0);
  for(let i=0;i<n;i++)types.push(type);
 }
 const seconds=types.reduce((sum,type)=>sum+CHESTS[type].duration,0);
 return {types,seconds:Math.floor(seconds*(vipActive(s,now)?.75:1))};
}
export function startReserve(s,now=Date.now()){
 if(s.reserveRun)return false;
 const {types,seconds}=reservePlan(s,now);
 if(!types.length)return false;
 for(const type of types)s.reserve[type]--;
 s.reserveRun={id:uid(),types,startedAt:now,readyAt:now+seconds*1000};
 return true;
}
export function claimReserve(s,id,now=Date.now(),rng=Math.random){
 const run=s.reserveRun;
 if(!run||run.id!==id||now<run.readyAt)return null;
 const bundle={};
 for(const type of run.types)mergeBundle(bundle,rollLoot(type,rng));
 s.reserveRun=null;
 syncCalendar(s,now);
 reward(s,bundle,'Мастерская · сундуков '+run.types.length);
 s.openedChest=true;track(s,'battleChest',run.types.length);
 return {type:run.types[0],count:run.types.length,bundle};
}
export function eventEntry(s){syncCalendar(s);if(!pay(s,{tickets:1},'Билет события'))return false;return true;}
export const EVENT_ROAD=[30,60,100,150,210,280,360,450,560,700].map((points,i)=>({points,bundle:i%3===2?{chests:{[i>=8?'royal':'veteran']:1},eventCoins:25+i*5}:i%3===1?{dust:60+i*15,eventCoins:25,essence:10}:{eventCoins:40+i*5,gold:350+i*95}}));
export function claimEvent(s,points){syncCalendar(s);let q=EVENT_ROAD.find(x=>x.points===points);if(!q||s.event.points<points||s.event.claimed.includes(points))return false;s.event.claimed.push(points);reward(s,q.bundle,'Этап события '+points);if(points===700)reward(s,{beasts:[eventInfo().featured.id]},'Главный приз события');return true;}
export function buyFeatured(s){syncCalendar(s);const b=eventInfo().featured;if(s.event.exchange.featured||!pay(s,{eventCoins:320},'Главный зверёк события'))return false;s.event.exchange.featured=1;grantBeast(s,b.id);return true;}
export function buyTickets(s){syncCalendar(s);if(s.tickets>=12||!pay(s,{gems:35},'Билеты события'))return false;reward(s,{tickets:3},'3 билета');return true;}
export function claimBond(s,id,n){
 const row=s.sky.heroes[id];
 if(!s.owned[id]||!row||!Star.readyBonds(s,id).includes(n))return false;
 row.taken.push(n);
 return reward(s,Star.bondLoot(id,n),'Путь героя · '+getBeast(id).name+' · '+n);
}
export function claimAllBonds(s){
 const pending=Star.pendingBonds(s);
 if(!pending.length)return false;
 const bundle={},jade=[];
 for(const {id,n} of pending){
  s.sky.heroes[id].taken.push(n);
  if(n===75)jade.push(id);
  mergeBundle(bundle,Star.bondLoot(id,n));
 }
 reward(s,bundle,'Путь героя · все награды');
 return {bundle,jade};
}
export function claimStars(s,now=Date.now()){
 syncCalendar(s,now);
 const rows=Star.unclaimed(s);
 if(!rows.length)return false;
 const bundle={};
 for(const {track,n,loot} of rows){
   s.sky.tour[track].push(n);
   mergeBundle(bundle,loot);
 }
 return reward(s,bundle,'Звёздная неделя');
}
export function unlockEclipse(s){
 if(s.sky.eclipse||!pay(s,{gems:Star.COST},'Коллекция «Затмение»'))return false;
 s.sky.eclipse=true;
 return true;
}
export function forfeit(s,mode,round){
 syncCalendar(s);
 s.battles++;
 if(mode==='arena')s.trophies=Math.max(0,s.trophies-12);
 s.history.unshift({won:false,forfeit:true,mode,round,date:Date.now(),reward:{},bonusClaimed:true});
 s.history.length=Math.min(30,s.history.length);
}
export function settle(s,won,mode,round){
 syncCalendar(s);s.finishedBattle=true;s.battles++;track(s,'play');if(mode==='arena')track(s,'arena');if(mode==='event')track(s,'event');
 if(won){s.wins++;track(s,'wins');if(mode==='campaign')s.stage++;else if(mode==='arena')s.trophies+=38;else if(mode==='event')s.trophies+=0;}else if(mode==='arena')s.trophies=Math.max(0,s.trophies-12);
 s.peakTrophies=Math.max(s.peakTrophies,s.trophies);let gold=won?260+Math.min(s.stage,30)*20:80;
 if(vipActive(s))gold=Math.round(gold*1.25);
 let r=won?{gold,essence:8,gems:mode==='arena'?5:3,xp:vipActive(s)?105:95}:{gold,essence:2,xp:25};
 if(mode==='arena')r.honor=won?16+league(s).index*3:4;
 if(mode==='event'){s.event.battles++;if(won)s.event.wins++;s.event.points+=won?35:10;r.eventCoins=won?24:7;}
 if(won&&mode!=='event'){let roll=Math.random(),type=roll<.035?'royal':roll<.24?'veteran':'scout';r.chests={[type]:1};}
 if(won&&s.battles%5===0)r.wildcards=[10,4,1,0];
 X.mergeRewards(r,X.battleExtra(s,won,mode,r.gold));reward(s,r,'Награда за '+(won?'победу':'бой'));s.history.unshift({won,mode,round,date:Date.now(),reward:r,sky:Star.earnBonds(s,won,mode),bonusClaimed:false});s.history=s.history.slice(0,30);return r;
}
function rotation(s,now){
 // UTC day numbers don't skip steps on month boundaries. A step of one visits
 // the full pool, even when its size is a multiple of the rarity index.
 const day=Math.floor(now/DAY);
 return [1,2,3].map((r,i)=>{
  const pool=ROSTER.filter(b=>b.rarity===r&&!EVENT_EXCLUSIVE.includes(b.id));
  const b=pool[((day+7*i)%pool.length+pool.length)%pool.length];
  // Honour an offer already taken in this slot before updating from v17.
  const claimed=s.offers.date===dateKey(now)&&s.offers.claimed.some(id=>getBeast(id)?.rarity===r);
  return {b,cost:[65,105,175][i],claimed};
 });
}
export function offers(s,now=Date.now()){
 syncCalendar(s,now);
 return rotation(s,now);
}
export function heroRoute(s,id,now=Date.now()){
 if(EVENT_EXCLUSIVE.includes(id)){
  const current=eventInfo(now);
  const next=eventInfo(Math.max(SEASON_ANCHOR,current.end));
  const when=current.featured.id===id?'Сейчас':'С '+dateKey(next.featured.id===id?next.start:next.end)+' UTC';
  return when+' в событии за 700 очков или 320 жетонов. У вас '+s.eventCoins+' жетонов.';
 }
 for(let d=0;d<=ROSTER.length;d++){
  const t=now+d*DAY;
  const slot=rotation(s,t).find(o=>o.b.id===id&&!o.claimed);
  if(slot)return (d?dateKey(t)+' UTC':'Сегодня до 00:00 UTC')+' в магазине за '+slot.cost+' кристаллов. У вас '+s.gems+'.';
 }
 return 'Карточки выдаются из боевых сундуков и наград.';
}
export function buyOffer(s,id){let o=offers(s).find(x=>x.b.id===id);if(!o||o.claimed||!pay(s,{gems:o.cost},'Зверёк дня'))return false;s.offers.claimed.push(id);grantBeast(s,id);return true;}
export const MARKETS=[
 {id:'daily_sakura',tab:'daily',name:'Сундук сакуры',cost:{gems:95},bundle:{chests:{royal:1},keys:4},limit:1},
 {id:'daily_gold',tab:'daily',name:'Кошель золота',cost:{gems:55},bundle:{gold:1400},limit:3},
 {id:'daily_essence',tab:'daily',name:'Эссенция навыков',cost:{gems:40},bundle:{essence:35},limit:2},
 {id:'daily_cards',tab:'daily',name:'Карты коллекции',cost:{gold:650},bundle:{wildcards:[12,4,0,0]},limit:1},
 {id:'daily_dust',tab:'daily',name:'Резонансный порошок',cost:{gold:500},bundle:{dust:80},limit:2},
 {id:'weekly_roster',tab:'weekly',name:'Набор Академии',cost:{gems:160},bundle:{gold:1800,essence:45,wildcards:[30,16,7,2],chests:{veteran:1}},limit:1},
 {id:'weekly_runes',tab:'weekly',name:'Тайник кузнеца',cost:{gems:135},bundle:{dust:300,keys:2,runes:[{stat:'hp',rarity:2}]},limit:1},
 {id:'arena_1',tab:'arena',name:'Карты ветерана',cost:{honor:60},bundle:{wildcards:[15,8,3,0]},limit:2},
 {id:'arena_2',tab:'arena',name:'Сундук лиги',cost:{honor:100},bundle:{chests:{veteran:1}},limit:2},
 {id:'arena_3',tab:'arena',name:'Сигил тактика',cost:{honor:160},bundle:{runes:[{stat:'energy',rarity:2}],dust:60},limit:1},
 {id:'arena_4',tab:'arena',name:'Легендарные карты',cost:{honor:280},bundle:{wildcards:[0,0,0,10]},limit:1},
 {id:'event_1',tab:'event',name:'Карты охоты',cost:{eventCoins:60},bundle:{wildcards:[12,8,4,0],gold:300},limit:3},
 {id:'event_2',tab:'event',name:'Призматический сундук',cost:{eventCoins:100},bundle:{chests:{royal:1}},limit:2},
 {id:'event_3',tab:'event',name:'Золотой архив',cost:{eventCoins:200},bundle:{wildcards:[0,0,3,14],dust:180},limit:1}
];
export function marketStock(s,item){syncCalendar(s);let counter=item.tab==='daily'?s.daily.exchange:item.tab==='event'?s.event.exchange:s.weekly.exchange;return Math.max(0,item.limit-(counter[item.id]||0));}
export function buyMarket(s,id){let item=MARKETS.find(x=>x.id===id);if(!item||marketStock(s,item)<=0||!pay(s,item.cost,item.name))return false;let counter=item.tab==='daily'?s.daily.exchange:item.tab==='event'?s.event.exchange:s.weekly.exchange;counter[id]=(counter[id]||0)+1;reward(s,item.bundle,item.name);return true;}
export const PRODUCTS=[
 {sku:Star.STYLE_SKU,name:'Образы «Затмение»',kind:'cosmetic',single:true},
 {sku:'starter_bundle',name:'Призыв новичка',tag:'1 раз',kind:'bundle',single:true,bundle:{gems:160,gold:3500,essence:60,chests:{royal:1},wildcards:[30,12,5,0]}},
 {sku:'growth_bundle',name:'Большой набор развития',tag:'Набор',kind:'bundle',bundle:{gems:320,gold:6500,essence:100,dust:400,chests:{royal:1,legend:1}}},
 {sku:'gems_300',name:'300 кристаллов',kind:'currency',bundle:{gems:300}},{sku:'gems_1000',name:'1 000 кристаллов',kind:'currency',bundle:{gems:1000}},{sku:'gems_2500',name:'2 500 кристаллов',kind:'currency',bundle:{gems:2500}},{sku:'gems_6000',name:'6 000 кристаллов',kind:'currency',bundle:{gems:6000}},
 {sku:'keeper_bundle',name:'Контракты хранителей',kind:'bundle',bundle:{insight:170,keeperFragments:{tide:30,grove:40},gold:1500}},{sku:'sanctuary_pack',name:'Основание святилища',kind:'bundle',bundle:{marks:250,gold:2500,insight:60,chests:{royal:1}}},{sku:'choice_legend',name:'Легендарный контракт выбора',kind:'bundle',bundle:{choice:[3],gems:100,wildcards:[0,0,10,10]}},{sku:'event_pass',name:'Пропуск Кубка',kind:'eventpass'},{sku:'growth_fund',name:'Фонд развития',kind:'fund',single:true},{sku:'pass_gold',name:'Золотой пропуск',kind:'pass',tier:1},{sku:'pass_diamond',name:'Алмазный пропуск',kind:'pass',tier:2},{sku:'pass_upgrade',name:'Улучшение до Алмазного',kind:'pass',tier:2},{sku:'vip_30',name:'Клуб укротителей · 30 дней',kind:'vip'}
];
function receiptId(raw){
 if(Number.isSafeInteger(raw)&&raw>0)return String(raw);
 return typeof raw==='string'?raw.trim():'';
}
function available(s,p){
 if(!p||p.single&&s.purchases[p.sku])return false;
 switch(p.kind){
  case 'cosmetic':return !s.sky.eclipse;
  case 'pass':return p.sku==='pass_upgrade'?s.season.tier===1:s.season.tier===0;
  case 'eventpass':return !s.extra.eventPass.premium;
  case 'fund':return !s.extra.fund.premium;
  default:return true;
 }
}
export function applyEntitlement(s,verified){
 const p=PRODUCTS.find(x=>x.sku===verified?.sku), id=receiptId(verified?.id);
 if(!id||s.receipts.some(old=>receiptId(old)===id)||!available(s,p))return false;
 switch(p.kind){
  case 'cosmetic':s.sky.eclipse=true;log(s,p.name,{});break;
  case 'pass':if(!activatePass(s,p.tier,true))return false;break;
  case 'vip':activateVip(s,true);break;
  case 'eventpass':if(!X.activateEventPass(s,true))return false;break;
  case 'fund':if(!X.activateFund(s,true))return false;break;
  default:reward(s,p.bundle,'Покупка '+p.name);
 }
 s.receipts.push(id);s.purchases[p.sku]=(s.purchases[p.sku]||0)+1;
 return true;
}
export const AD_REWARDS={gold:{gold:180},dust:{dust:45},ticket:{tickets:1},chest:{chests:{scout:1}}};
export class PlatformAdapter{
 constructor(bridge=null,persist=null){this.bridge=bridge;this.persist=persist;this.pending=new Set();}
 get supportsPayments(){return typeof this.bridge?.purchase==='function'&&typeof this.bridge?.verifyReceipt==='function';}
 get supportsRestore(){return typeof this.bridge?.getPendingPurchases==='function'&&typeof this.bridge?.verifyReceipt==='function'&&!!this.persist;}
 get supportsAds(){return typeof this.bridge?.rewardedAd==='function';}
 // Display-only quotes. Neither local prices nor text labels grant entitlements.
 async catalog(now=Date.now()){
  if(!this.supportsPayments||typeof this.bridge.getCatalog!=='function')return new Map();
  if(this.quotes&&this.validUntil>now)return this.quotes;
  if(this.priceRequest)return this.priceRequest;
  const ids=new Set(PRODUCTS.map(p=>p.sku));
  this.priceRequest=Promise.resolve().then(()=>this.bridge.getCatalog([...ids])).then(items=>{
   const prices=new Map();
   if(Array.isArray(items))for(const item of items){
    const value=typeof item?.formattedPrice==='string'?item.formattedPrice.trim():'';
    if(ids.has(item?.sku)&&value.length>0&&value.length<=40)prices.set(item.sku,value);
   }
   this.validUntil=now+300000;
   return this.quotes=prices;
  }).catch(()=>new Map()).finally(()=>this.priceRequest=null);
  return this.priceRequest;
 }
 async deliver(s,receipt,sku){
  const verified=await this.bridge.verifyReceipt(receipt);
  const id=receiptId(verified?.id);
  if(!id||sku&&verified.sku!==sku||!PRODUCTS.some(p=>p.sku===verified.sku))return false;
  const duplicate=s.receipts.some(x=>receiptId(x)===id);
  if(!duplicate){
   // Persist the grant and receipt together. A failed write must be retryable.
   const next=this.persist?structuredClone(s):s;
   syncCalendar(next);
   if(!applyEntitlement(next,verified))return false;
   if(this.persist){this.persist(next);Object.assign(s,next);}
  }
  if(this.persist&&this.bridge.acknowledgePurchase){
   try{await this.bridge.acknowledgePurchase(receipt);}
   catch{/* A pending receipt can be acknowledged on the next restore. */}
  }
  return !duplicate;
 }
 async purchase(s,sku){
  syncCalendar(s);
  if(this.pending.size||!available(s,PRODUCTS.find(x=>x.sku===sku)))return false;
  if(!this.supportsPayments)throw Error('Платёжная площадка не подключена');
  this.pending.add(sku);
  try{
   const receipt=await this.bridge.purchase(sku);
   return receipt!=null&&await this.deliver(s,receipt,sku);
  }finally{this.pending.delete(sku);}
 }
 async restore(s){
  if(!this.supportsRestore||this.pending.size)return 0;
  this.pending.add('restore');
  try{
   let count=0;
   for(const receipt of await this.bridge.getPendingPurchases()){
    if(await this.deliver(s,receipt))count++;
   }
   return count;
  }finally{this.pending.delete('restore');}
 }
 async rewarded(s,kind='gold'){
  syncCalendar(s);
  if(!this.supportsAds)throw Error('Реклама не подключена');
  if(s.daily.adCount>=5||!Object.hasOwn(AD_REWARDS,kind)||this.pending.size)return false;
  this.pending.add('ad');
  try{
   if(await this.bridge.rewardedAd(kind)!==true)return false;
   // The video can end on a different UTC day. Reset tickets before the grant.
   const next=this.persist?structuredClone(s):s;
   syncCalendar(next);
   if(next.daily.adCount>=5)return false;
   next.daily.adCount++;
   reward(next,AD_REWARDS[kind],'Рекламная награда');
   if(this.persist){this.persist(next);Object.assign(s,next);}
   return true;
  }finally{this.pending.delete('ad');}
 }
}

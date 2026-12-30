import assert from 'node:assert/strict';
import * as M from '../dist/meta.mjs';
import * as X from '../dist/systems.mjs';
import {getBeast} from '../dist/data.mjs';
import {withClock,playDay,sum,median,range} from './simulation.mjs';

const N=Number(process.argv[2]||64);
assert(Number.isInteger(N)&&N>0&&N<=10000);
const days=[7,14,28,56,84],teams=[[0,1,2,3],[4,5,6,7]];
const profiles=[
 {name:'Один',one:true},
 {name:'Два'},
 {name:'Развитие',build:true},
 {name:'Фонд',build:true,fund:true},
 {name:'Будни',build:true,fund:true,skip:d=>(d-1)%7>=5},
 {name:'Пауза',build:true,fund:true,skip:d=>d>=25&&d<=38}
];
const avgLevel=(s,ids)=>sum(ids.map(id=>s.owned[id].level))/4;
const equipped=(s,ids)=>ids.flatMap(id=>s.owned[id].runes.filter(Boolean));
function available(s,ids){
 // Each option is evaluated against the same wallet, without consuming it.
 let count=0;
 for(const id of ids){
  const u=s.owned[id];
  if(M.canUpgrade(s,id))count++;
  getBeast(id).skills.forEach(({unlock},i)=>{
   if(u.level>=unlock&&u.ranks[i]<5&&M.canPay(s,M.skillCost(u.ranks[i],i)))count++;
  });
  M.TALENT_LEVELS.forEach((level,i)=>{
   if(u.level>=level&&u.talents[i]===null&&M.canPay(s,M.talentCost(i)))count++;
  });
  M.RUNE_SLOTS.forEach(({level,gold},i)=>{
   if(u.level>=level&&!u.sockets[i]&&M.canPay(s,{gold}))count++;
  });
 }
 for(const id of equipped(s,ids)){
  const r=s.runes.find(r=>r.id===id);
  if(r.level<10&&M.canPay(s,M.runeCost(r)))count++;
 }
 return count;
}
function develop(s,ids,spent){
 const prior=s.gold;
 ids.some(id=>M.TALENT_LEVELS.some((_,i)=>M.selectTalent(s,id,i,0)));
 X.BUILDINGS.some(b=>X.improveBuilding(s,b.id));
 if(X.upgradeKeeper(s,'ember'))[0,1,2].some(i=>X.skillKeeper(s,'ember',i));
 spent.other+=prior-s.gold;

 const gold=s.gold;
 ids.some(id=>M.RUNE_SLOTS.some((_,i)=>M.unlockSocket(s,id,i)));
 const empty=ids.flatMap(id=>s.owned[id].sockets.flatMap((open,i)=>open&&!s.owned[id].runes[i]?[{id,i}]:[]));
 if(empty.length){
  const used=new Set(equipped(s,ids));
  const free=s.runes.filter(r=>!used.has(r.id)).sort((a,b)=>b.rarity-a.rarity);
  if(free.length<empty.length){
   const made=M.craftRune(s);
   if(made)free.push(made);
  }
  for(const {id,i} of empty){
   if(!free.length)break;
   assert(M.equipRune(s,id,i,free.shift().id));
  }
 }
 const set=new Set(equipped(s,ids));
 s.runes.filter(r=>set.has(r.id)).sort((a,b)=>a.level-b.level).some(r=>M.upgradeRune(s,r.id));
 spent.runes+=gold-s.gold;
}
function simulate(profile,seed){
 return withClock(seed,clock=>{
  const s=M.defaults(),train=profile.one?teams[0]:teams.flat(),out={};
  const spent={runes:0,other:0},cap=[0,0],passes=[0,0,0];
  let visits=0,bought=0,returned=0,even=0,full=0;
  function extra(s,day){
   if(!profile.build)return;
   for(const l of X.FUND_LEVELS)X.claimFund(s,l);
   if(profile.fund&&!bought&&s.gems>=800){
    const gems=s.gems;
    assert(X.activateFund(s));assert.equal(s.gems,gems-800);
    assert(!X.activateFund(s,true));
    bought=day;
   }
   if(bought){
    for(const l of X.FUND_LEVELS){
     const gems=s.gems;
     if(X.claimFund(s,l,true)){
      assert(!X.claimFund(s,l,true));
      returned+=s.gems-gems;
     }
    }
    if(returned>=800)even||=day;
    if(s.extra.fund.paid.length===X.FUND_LEVELS.length){
     assert.equal(returned,2380);full||=day;
    }
   }
   develop(s,train,spent);
  }
  for(let day=1;day<=84;day++){
   if(!profile.skip?.(day)){
    s.team=[...teams[profile.one?0:visits%2]];
    visits++;
    playDay(s,clock,day,{games:6,train,extra});
    for(const [i,t] of teams.entries())if(avgLevel(s,t)===15)cap[i]||=day;
    if(s.season.xp>=M.passThreshold(M.PASS_LEVELS))passes[Math.floor((day-1)/28)]||=day;
    assert.equal(s.battles,visits*6);
    assert(Object.keys(M.CURRENCY).every(k=>Number.isSafeInteger(s[k])&&s[k]>=0));
    assert(s.chests.length<=M.chestCapacity(s));
   }
   if(days.includes(day)){
    const runes=equipped(s,train);
    assert.equal(new Set(runes).size,runes.length);
    out[day]={first:avgLevel(s,teams[0]),second:avgLevel(s,teams[1]),
     options:available(s,train),runes:runes.length,gold:s.gold,gems:s.gems,visits,
     ...structuredClone({spent,cap,passes}),bought,returned,even,full};
   }
  }
  assert.equal(!!bought,!!profile.fund);
  if(profile.build)assert(spent.runes>0&&spent.other>0);
  return out;
 });
}
const runs=profiles.map(p=>Array.from({length:N},(_,i)=>simulate(p,17001+i)));
assert.deepEqual(runs[3][0],simulate(profiles[3],17001));
const lines=[],print=(...s)=>lines.push(s.join(' '));
print('# Экономика за три сезона\n');
print('Запуск командой `node scripts/economy-long.mjs '+N+'`. Аккаунтов в каждом из шести профилей — '+N+'. Начальные числа 17001–'+(17000+N)+'. Всего '+sum(runs.flat().map(r=>r[84].visits*6))+' боёв с ИИ за 84 календарных дня с 25 января 2027 года UTC. Сезоны 2–4. В таблицах показаны медианы и в скобках 10-й и 90-й процентили по ближайшему рангу.\n');
print('За один вход играем шесть боёв по [правилам v18](../build-v18/economy.md), без клуба и покупки сезонной дорожки. Каждый аккаунт начинает с нуля по стандартным правилам игры. Каждый день с посещением берём карты за золото, пока есть герои ниже 15-го уровня. Повышаем уровни от слабейшего и один навык. В сценариях с двумя составами команды чередуются при каждом входе. Улучшаем сразу восьмерых. Первый состав имеет ID 0–3, второй 4–7.\n');
print('- **Один** повторяет активную бесплатную стратегию v18. **Два** добавляет второй состав.');
print('- **Развитие** дополнительно забирает бесплатные награды фонда. За вход при наличии ресурсов выбирает один талант, открывает одно гнездо, улучшает по одному зданию, хранителю и руне. В свободные гнёзда ставит самые редкие свободные руны, при нехватке куёт одну обычным способом. Улучшает сначала слабейшие.');
print('- **Фонд** также покупает платную дорожку фонда за накопленные кристаллы при первой возможности. **Будни** повторяет эту стратегию без суббот и воскресений. **Пауза** пропускает дни 25–38 включительно. В пропущенные дни в игру не заходим. Таблица отражает последний баланс.\n');
print('## Состояние после трат\n');
print('Уровни усреднены внутри каждой четвёрки. Варианты улучшения считаются по развиваемым героям. Это доступные по отдельности следующие уровни героев и навыков, выборы талантов по ступеням, открытия гнёзд и усиления надетых рун. Несколько вариантов могут требовать одно и то же золото.\n');
print('| Профиль | День | Состав 1 | Состав 2 | Варианты | Рун надето | Золото | Кристаллы |');
print('|---|---:|---:|---:|---:|---:|---:|---:|');
for(const [i,p] of profiles.entries())for(const day of days){
 const at=k=>runs[i].map(r=>r[day][k]);
 print('|',p.name,'|',day,'|',median(at('first')),'|',p.one?'—':median(at('second')),'|',range(at('options')),'|',median(at('runes')),'|',range(at('gold')),'|',median(at('gems')),'|');
}
print('\n## Время до предела и траты\n');
print('Для каждого состава показаны число аккаунтов, у которых все четыре героя достигли уровня 15, и календарный день среди достигших. По пропускам указано число аккаунтов, дошедших до уровня 40 в каждом сезоне. В расход на руны входят гнёзда, ковка и усиление. Прочие траты здесь включают только таланты, здания и хранителя.\n');
print('| Профиль | Входов | Первый состав | Второй состав | Пропуски 2 / 3 / 4 | Золото на руны | Прочие траты золота |');
print('|---|---:|---:|---:|---:|---:|---:|');
const milestone=xs=>{const done=xs.filter(Boolean);return done.length?done.length+' из '+N+' · '+range(done):'0 из '+N};
for(const [i,p] of profiles.entries()){
 const end=runs[i].map(r=>r[84]);
 print('|',p.name,'|',end[0].visits,'|',milestone(end.map(r=>r.cap[0])),'|',p.one?'—':milestone(end.map(r=>r.cap[1])),'|',[0,1,2].map(j=>end.filter(r=>r.passes[j]).length).join(' / '),'|',median(end.map(r=>r.spent.runes)),'|',median(end.map(r=>r.spent.other)),'|');
}
print('\n## Фонд развития\n');
print('Учитываем только кристаллы, фактически выданные через платные этапы, и разовую цену 800. Для каждой вехи даны число аккаунтов и календарный день среди достигших. Дополнительные карты и знания тоже влияют на последующие бои, поэтому разница кошельков не равна прямому возврату.\n');
print('| Профиль | Купили | Вернули ≥ 800 | Забрали все 20 | Выдано | Чистое изменение |');
print('|---|---:|---:|---:|---:|---:|');
for(const [i,p] of profiles.entries())if(p.fund){
 const at=k=>runs[i].map(r=>r[84][k]);
 print('|',p.name,'|',milestone(at('bought')),'|',milestone(at('even')),'|',milestone(at('full')),'|',range(at('returned')),'|',range(at('returned').map(x=>x-800)),'|');
}
print('\nРезультаты зависят от заданной очередности покупок и общего потока случайных чисел. Стратегии не моделируют самостоятельный выбор игроков, реальные оплаты, экспедиции, расход всех накоплений или удержание.');
console.log(lines.join('\n'));

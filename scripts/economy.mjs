// Run in a separate Node process. No changes to the game clock or live saves.
import assert from 'node:assert/strict';
import * as M from '../dist/meta.mjs';
import * as X from '../dist/systems.mjs';
import {withClock,playDay,start,sum,format,range,median} from './simulation.mjs';


const N=Number(process.argv[2]||64), days=[1,7,14,28];
assert(Number.isInteger(N)&&N>0&&N<=10000);
assert.equal(M.seasonInfo(start).start,start);
const profiles=[
 {name:'Спокойный',games:2},
 {name:'Активный',games:6},
 {name:'Клуб + золото',games:6,tier:1},
 {name:'Клуб + алмаз',games:6,tier:2}
];
const wallets=['gold','gems','essence','dust','keys','marks','honor','eventCoins','insight','tickets'];
const snap=s=>Object.fromEntries(wallets.map(k=>[k,s[k]]));
const empty=()=>Object.fromEntries(wallets.map(k=>[k,0]));
function simulate({games,tier=0},seed,table,baseline=false){
 return withClock(seed,clock=>{
  const s=M.defaults(),initial=snap(s),income=empty(),costs=empty(),out={};
  if(table)s.season.table=table;
  if(baseline)s.season.pace=1;
  if(tier){assert(M.activateVip(s,true));assert(M.activatePass(s,tier,true));}
  let opened=0,cap=0,firstUpgrade=0,maxRound=0,stuck=0,lastLevel=4;
  let previous=initial;
  function account(){
   const current=snap(s);
   for(const k of wallets){
    assert(Number.isSafeInteger(current[k])&&current[k]>=0,k);
    const diff=current[k]-previous[k];
    if(diff>0)income[k]+=diff;else costs[k]-=diff;
   }
   previous=current;
  }
  for(let day=1;day<=28;day++){
   const result=playDay(s,clock,day,{games,baseline,account});
   opened+=result.opened;maxRound+=result.maxRound;
   if(result.upgrades)firstUpgrade||=day;
   const total=sum(s.team.map(id=>s.owned[id].level));
   if(total===lastLevel&&total<60)stuck++;
   lastLevel=total;
   if(s.season.xp>=M.passThreshold(M.PASS_LEVELS))cap||=day;
   if(days.includes(day))out[day]={
    ...snap(s),wins:s.wins,battles:s.battles,win:100*s.wins/s.battles,level:total/4,cap,firstUpgrade,stuck,
    pass:Math.min(40,Math.floor(s.season.xp/120)),over:s.season.bonusClaimed,
    opened,reserve:sum(Object.values(s.reserve))+(s.reserveRun?.types.length||0),slots:s.chests.length,maxRound,
    income:{...income},costs:{...costs}
   };
  }
  for(const k of wallets)assert.equal(initial[k]+income[k]-costs[k],s[k]);
  return out;
 });
}
const avg=xs=>format(sum(xs)/xs.length);
const cohort=(p,table,baseline=false)=>Array.from({length:N},(_,i)=>simulate(p,17001+i,table,baseline));
const results=profiles.map(p=>cohort(p));
assert.deepEqual(results[0][0],simulate(profiles[0],17001));
const lines=[],print=(...s)=>lines.push(s.join(' '));
print('# BEAST//BREAK · Проверка экономики v20\n');
print('Запуск из корня проекта через `node scripts/economy.mjs '+N+'`. Node 24, начальные числа генератора от 17001 до '+(17000+N)+'. В каждом профиле '+N+' новых аккаунтов. Основная выборка содержит '+sum(profiles.map(p=>28*N*p.games))+' боёв. Контрольные прогоны с прежними правилами и с прежними наградами считаются отдельно.\n');
print('Используются настоящие правила из `battle.mjs`, `meta.mjs` и `systems.mjs`. Оба отряда ведёт автоматика. Для случайности задана последовательность воспроизводимых чисел. День 1 — 25 января 2027, начало второго сезона UTC. Игра в один заход с 12 ч, по две минуты на бой. Первый бой — кампания, третий — событие, остальные — арена. Отряд стартовый. В двух последних профилях права выданы в начале, оплата кристаллами не вычитается.\n');
print('Ежедневно забираем почту, вход, бесплатный сундук, доступные задания, дорожки аккаунта, трофеев, события, связи героев, звёзды и сезон. Проверяем сундуки при входе и после боёв, начинаем один самый редкий из доступных. Без ускорений. В конце дня покупаем карты за золото, поднимаем уровни от слабейшего и один навык. В мастерскую отправляем до 8 резервных сундуков, при следующем входе забираем их содержимое. Сундуки в работе входят в резерв до получения. Первые 200 XP в сутки учитываются в сезоне один к одному, далее десять к одному. Кристаллы копим. Без рекламы, рун, экспедиций и смены отряда. Темп, выборы, время между ходами и доход в рублях эта модель не предсказывает.\n');
print('## Продвижение\n');
print('Медианы, в скобках 10-й и 90-й процентили по аккаунтам, ближайший ранг. Резерв указан сверх занятых слотов. Доля побед накопительная.\n');
print('| Профиль | День | Победы, % | Уровень отряда | Пропуск | Бонусы сверх 40 | Открыто сундуков | Резерв | Кристаллы | Золото |');
print('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for(const [i,p] of profiles.entries())for(const d of days){
 const at=k=>results[i].map(x=>x[d][k]);
 print('|',p.name,'|',d,'|',range(at('win')),'|',range(at('level')),'|',median(at('pass')),'|',median(at('over')),'|',median(at('opened')),'|',range(at('reserve')),'|',range(at('gems')),'|',range(at('gold')),'|');
}
print('\n| Профиль | Первое улучшение, день | Закрыли сезон | День 40-го уровня среди завершивших | Дней без роста до максимума | Боёв по лимиту раундов |');
print('|---|---:|---:|---:|---:|---:|');
for(const [i,p] of profiles.entries()){
 const at=k=>results[i].map(x=>x[28][k]),done=at('cap').filter(Boolean);
 print('|',p.name,'|',range(at('firstUpgrade')),'|',done.length,'из',N,'|',done.length?range(done):'—','|',range(at('stuck')),'|',sum(at('maxRound')),'|');
}
print('\n## Балансы за 28 дней\n');
print('Средние по каждому профилю. Порядок чисел в ячейке — приход / расход / остаток. Начисления и списания сверены до округления для каждого аккаунта. Сброс билетов учитывается как изменение запаса. Валюты без расхода показывают границы выбранной стратегии.\n');
print('| Ресурс | Старт | '+profiles.map(p=>p.name).join(' | ')+' |');
print('|---|---:|---:|---:|---:|---:|');
for(const k of wallets)print('|',M.CURRENCY[k].name,'|',M.defaults(start)[k],'|',results.map(set=>{
 const v=set.map(x=>x[28]);
 return [avg(v.map(s=>s.income[k])),avg(v.map(s=>s.costs[k])),avg(v.map(s=>s[k]))].join(' / ');
}).join(' | '),'|');
print('\n## Проверка темпа и резерва\n');
print('Контрольный прогон тех же аккаунтов с прежними правилами. В нём нет мастерской, весь опыт аккаунта идёт в сезон один к одному, у платных дорожек прежние награды. Оба прогона используют один и тот же обновлённый боевой код. В ячейках медианы до → после. Сравнение отражает совместное действие изменений. При открытии разного числа сундуков меняется и последовательность случайных боёв.\n');
print('| Профиль | День завершения | Открыто сундуков | Резерв | Золото | Кристаллы |');
print('|---|---:|---:|---:|---:|---:|');
for(const [i,p] of profiles.entries()){
 const before=cohort(p,1,true);
 const pair=k=>[before,results[i]].map(set=>median(set.map(x=>x[28][k]))).join(' → ');
 print('|',p.name,'|',pair('cap'),'|',pair('opened'),'|',pair('reserve'),'|',pair('gold'),'|',pair('gems'),'|');
}
print('\n## Что изменится при переходе на новую таблицу\n');
print('Каждый из двух платных профилей повторно прошёл те же даты с теми же начальными числами. Меняется только таблица наград. В итоговый кошелёк попадают кристаллы из фактически открытых сундуков.\n');
print('| Профиль | Кристаллы в конце по старой таблице | По новой | Изменение по парам |');
print('|---|---:|---:|---:|');
for(const i of [2,3]){
 const old=cohort(profiles[i],1),now=results[i];
 const diff=now.map((x,j)=>{
  for(const k of ['wins','opened','level','gold','over','cap'])assert.equal(x[28][k],old[j][28][k]);
  return x[28].gems-old[j][28].gems;
 });
 print('|',profiles[i].name,'|',range(old.map(x=>x[28].gems)),'|',range(now.map(x=>x[28].gems)),'|',range(diff),'|');
}
print('\nСуммы за все платные уровни вместе с гарантированными кристаллами из сундуков, если открыть каждый. Бесплатные 100 кристаллов за сезон доступны без покупки и исключены из сравнения.\n');
print('| Дорожка | Цена | Прежний возврат | Новый возврат | Новый чистый расход |');
print('|---|---:|---:|---:|---:|');
const s=M.defaults(start);
for(const [name,tiers,price] of [['Золото',[1],M.passPrice(s,1)],['Доплата за алмаз',[2],M.passPrice({...s,season:{tier:1}},2)],['Обе',[1,2],M.passPrice(s,2)]]){
 const total=v=>sum(tiers.map(t=>sum(Array.from({length:40},(_,i)=>{
  const b=M.seasonReward(i+1,t,v);
  return (b.gems??0)+sum(Object.entries(b.chests||{}).map(([type,n])=>n*(M.rollLoot(type,()=>.5).gems??0)));
 }))));
 assert(total(2)<price);print('|',name,'|',price,'|',total(1),'|',total(2),'|',price-total(2),'|');
}
print('\nСверхуровни дают золото, эссенцию и универсальные карты. В платной части звёздной недели и пропуске события прямого возврата кристаллов нет. Одноразовый фонд развития отдельно выдаёт '+sum(X.FUND_LEVELS.map(l=>X.fundReward(l,true).gems))+' кристаллов за 800 при полном прохождении. Повторная активация запрещена. Открытие героев и побочные награды за развитие не включены в прямой возврат.');
console.log(lines.join('\n'));

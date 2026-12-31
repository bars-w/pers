// Reproducible arena sampling and paired counterfactuals. No changes to the game.
import assert from 'node:assert/strict';
import * as B from '../dist/battle.mjs';
import * as M from '../dist/meta.mjs';
import {ROSTER,getBeast} from '../dist/data.mjs';
import {random,sum,format,q} from './simulation.mjs';

const N=Number(process.argv[2]||256);
assert(Number.isInteger(N)&&N>0&&N<=10000);
const teams=[
 ['Старт',[0,1,2,3]],['Запас',[4,7,5,6]],['Атака',[0,4,14,28]],
 ['Поддержка',[2,5,40,51]],['Контроль',[3,6,17,22]],['Защита',[1,7,20,36]],
 ['Легенды и Сумрак',[45,55,54,33]]
];
assert.deepEqual(new Set(teams.flatMap(([,ids])=>ids)),new Set(ROSTER.map(b=>b.id)));
function battleRandom(index){
 // Adjacent LCG seeds give nearly identical first draws when choosing a rival.
 const rng=random(31001+index);
 for(let i=0;i<8;i++)rng();
 return rng;
}
const percent=(n,d)=>d?format(100*n/d):'—';
const fraction=xs=>percent(xs.filter(Boolean).length,xs.length);
const total=(xs,f)=>sum(xs.map(f));

function fight(b,rng,log){

 const first=B.current(b).side;
 const skips=[0,0],moves=[0,0],longest=[0,0],streak={},heals=[0,0];
 let lateDamage=0,lateHeal=0;
 while(b.result===null){
  assert(b.sequence<200&&b.round<=25,'round budget exceeded');
  const actor=B.current(b);
  moves[actor.side]++;streak[actor.id]=0;
  const {skill,target}=B.decide(b,rng);
  if(log)log.push([b.round,actor.id,skill.index,target.id,B.validSkills(actor).some(x=>x.index===3)]);
  const hit=B.action(b,skill.index,target.id,rng);
  assert(hit);
  for(const e of hit.events){
   if(e.kind==='heal'){
    heals[actor.side]+=e.n;
    if(b.round>=10)lateHeal+=e.n;
   }
   if(e.kind==='damage'&&b.round>=10)lateDamage+=e.n;
  }
  B.advance(b);
  for(const e of b.turnEvents){
   if(e.kind==='burnTick'&&b.round>=10)lateDamage+=e.n;
   if(e.kind==='skip'){
    const side=B.getUnit(b,e.id).side;
    skips[side]++;
    streak[e.id]=(streak[e.id]||0)+1;
    longest[side]=Math.max(longest[side],streak[e.id]);
   }
  }
 }
 assert.equal(typeof b.result,'boolean');
 return {win:b.result,first,round:Math.min(25,b.round),limit:b.round>25,
  skips,moves,longest,heals,lateHeal,lateDamage};
}

// Capture the original auto policy independently of the tactical mode.
if(process.argv.includes('--baseline')){
 const results=[];
 for(const rank of [1,5]){
  const s=M.defaults();
  s.trophies=6500;
  for(const id of s.team){s.owned[id].level=15;s.owned[id].ranks.fill(rank)}
  const counts=[0,0,0,0],opening={},rounds=[],replays=[];
  let wins=0,available=0,skips=0,guard=0,burst=0;
  for(let i=0;i<N;i++){
   const rng=battleRandom(i),log=[],b=B.createBattle(s,'arena',rng);
   const match=fight(b,rng,log);
   const own=log.filter(row=>row[1][0]==='p');
   const start=own.map(row=>row[1]+'-'+row[2])[0];
   opening[start]=(opening[start]||0)+1;
   for(const [, ,k] of own){if(k==='guard')guard++;else if(k==='burst')burst++;else counts[k]++}
   if(own.some(row=>row[4]))available++;
   wins+=Number(match.win);rounds.push(match.round);skips+=sum(match.skips);
   if(i<2)replays.push({seed:31001+i,log});
  }
  results.push({rank,wins,available,guard,burst,counts,opening,median:q(rounds),skips,replays});
 }
 console.log(JSON.stringify({version:20,N,results},null,1));
 process.exitCode=0;
} else {
// Sample the shipped matcher, including the player's mastery and keeper.
function arena(trophies,levels,ranks){
 const s=M.defaults();
 s.trophies=trophies;
 s.team.forEach((id,i)=>{s.owned[id].level=levels[i];s.owned[id].ranks.fill(ranks);});
 const level=Math.round(sum(levels)/4);
 const rarity=trophies<160?1:trophies<320?2:3;
 const pool=ROSTER.filter(b=>b.rarity<=rarity),seen=new Set(),matches=[];
 for(let i=0;i<N;i++){
  const rng=battleRandom(i),b=B.createBattle(s,'arena',rng);
  const enemy=b.units.filter(u=>u.side===1);
  assert.equal(new Set(enemy.map(u=>u.b.id)).size,4);
  for(const u of enemy){
   assert.equal(u.level,level);assert(u.b.rarity<=rarity);
   assert.deepEqual(u.ranks,[1,1,1,1]);seen.add(u.b.id);
  }
  matches.push(fight(b,rng));
 }
 return {trophies,levels,ranks,level,rarity,seen:seen.size,pool:pool.length,matches};
}
const samples=[
 arena(0,[1,1,1,1],1),...[159,160,319,320].map(t=>arena(t,[9,8,7,6],1)),
 arena(6500,[15,15,15,15],1),arena(6500,[15,15,15,15],5)
];

// Use the same player's stats on BOTH sides. The regular arena only equips
// the home team. Re-enter round one through advance so the engine owns ties.
function squad(ids){
 const s=M.defaults();
 for(const b of ROSTER){
  if(!s.owned[b.id])M.grantBeast(s,b.id);
  s.owned[b.id].level=15;
 }
 s.team=ids;
 const b=B.createBattle(s,'arena',()=>0);
 return b.units.slice(0,4).map(u=>({...u,energy:M.effectiveStats(s,u.b.id).energy}));
}
const squads=teams.map(([,ids])=>squad(ids));
const template=B.createBattle(M.defaults(),'arena',()=>0);
// Match the opening priority drawn by the game for each seed. Keep the v19
// damage stream independent so that paired controls start on the same rolls.
const leads=Array.from({length:N},(_,i)=>B.createBattle(M.defaults(),'arena',battleRandom(i)).firstSide);
function duel(left,right,index,variant='base'){
 const units=[left,right].flatMap((t,side)=>{
  const order=side===0&&variant==='reverse'?[...squads[t]].reverse():squads[t];
  return order.map((u,slot)=>({...u,id:(side?'e':'p')+slot,side,slot}));
 });
 const firstSide=variant==='priority'?1-leads[index]:leads[index];
 const b={...template,units,firstSide,messages:[],queue:[],gauge:[0,0],keeperUsed:true,round:0,turn:null};
 B.advance(b);
 if(left===right)assert.equal(B.current(b).side,firstSide);
 if(variant==='swap'){
  const first=B.current(b);
  const other=b.queue.findIndex(id=>B.getUnit(b,id).side!==first.side);
  const rival=B.getUnit(b,b.queue[other]);
  assert.equal(first.side,firstSide);assert.equal(first.speed,rival.speed);
  // Swap only the two tied leaders in round one, including start-of-turn energy.
  first.energy-=first.regen;
  b.queue[other]=first.id;
  b.queue.unshift(rival.id);
  B.advance(b);
  assert.equal(B.current(b),rival);
 }
 return fight(b,battleRandom(index));
}
const pairs=[],rows=teams.map(()=>[]);
for(const [a,home] of squads.entries())for(const [b,away] of squads.entries()){
 const fastest=xs=>Math.max(...xs.map(u=>u.speed));
 const tied=fastest(home)===fastest(away);
 for(let i=0;i<N;i++){
  const base=duel(a,b,i),reverse=duel(a,b,i,'reverse');
  const swap=tied?duel(a,b,i,'swap'):null;
  const priority=a===b?duel(a,b,i,'priority'):null;
  if(priority){
   assert.notEqual(base.win,priority.win,'mirror result must flip when swapping priority');
   assert.equal(base.round,priority.round);
  }
  pairs.push({a,b,base,reverse,swap,priority});
  for(const side of [0,1]){
   const enemy=1-side;
   rows[side?b:a].push({win:side?!base.win:base.win,round:base.round,
    skipped:base.skips[enemy],moves:base.moves[enemy],streak:base.longest[enemy],
    heal:base.heals[side],limit:base.limit});
  }
 }
}
assert.deepEqual(duel(0,0,0),pairs[0].base);
const ties=pairs.filter(r=>r.swap),games=pairs.map(r=>r.base);
const mirrors=pairs.filter(r=>r.priority);
const matrixCount=pairs.length*2+ties.length+mirrors.length;
const lines=[],print=(...s)=>lines.push(s.join(' '));
print('# Арена и парные бои v20\n');
print('Запуск командой `node scripts/balance.mjs '+N+'`. Для каждого условия выполнено '+N+' повторов с начальными числами 31001–'+(31000+N)+'. Первые восемь значений генератора для каждого числа отброшены, чтобы разнообразить выбор первого соперника в соседних запусках. Общее число боёв — '+(matrixCount+samples.length*N)+'. Обеими командами управляет игровой ИИ из `battle.mjs`. Автоматический выбор не использует действия «Защита» и «Дикий разлом».\n');
print('## Обычный подбор арены\n');
print('В каждом срезе играет стартовая четвёрка без рун, звёзд и талантов, с начальным хранителем и базовой коллекцией. Трофеи и уровни задаются независимо. Для каждого соперника проверяются четыре разных героя, граница редкости, округление среднего уровня и первый ранг умений.\n');
print('| Трофеи | Уровни | Ранг | Уровень ИИ | Макс. редкость | Встретились / доступны | Ходили первыми, % | Победы, % | Лимит, % |');
print('|---:|---|---:|---:|---:|---:|---:|---:|---:|');
for(const r of samples){
 const m=r.matches;
 print('|',r.trophies,'|',r.levels.join(', '),'|',r.ranks,'|',r.level,'|',r.rarity,'|',r.seen+'/'+r.pool,'|',fraction(m.map(x=>!x.first)),'|',fraction(m.map(x=>x.win)),'|',fraction(m.map(x=>x.limit)),'|');
}
print('\n## Сравнение составов\n');
print('В контрольной серии обе стороны берут характеристики игрока с полной коллекцией из 20 героев уровня 15. Ранги умений равны 1. Нет рун, талантов, звёзд или срабатывания хранителя в третьем раунде. Каждый состав играет слева и справа против всех семи составов, включая собственную копию. Всего '+pairs.length+' базовых боёв. Составы в порядке слотов перечислены ниже.\n');
for(const [name,ids] of teams)print('- **'+name+'** — '+ids.map(id=>getBeast(id).name).join(', ')+'.');
print('\nЗеркальный бой даёт по одному наблюдению за каждую сторону. Лечение — фактически восстановленные HP за бой в среднем. Пропуски — доля ходов соперника, потерянных из-за оглушения или пробоя, среди выполненных и пропущенных. Серия ≥ 2 означает, что хотя бы один соперник подряд пропустил минимум два собственных хода.\n');
print('| Состав | Победы, % | Раунды p50 / p95 | Лечение | Пропуски, % | Серия ≥ 2, % боёв | Макс. серия | Лимит, % |');
print('|---|---:|---:|---:|---:|---:|---:|---:|');
for(const [i,xs] of rows.entries()){
 const turns=xs.map(x=>x.round);
 print('|',teams[i][0],'|',fraction(xs.map(x=>x.win)),'|',q(turns),'/',q(turns,.95),'|',format(total(xs,x=>x.heal)/xs.length),'|',percent(total(xs,x=>x.skipped),total(xs,x=>x.moves+x.skipped)),'|',fraction(xs.map(x=>x.streak>=2)),'|',xs.reduce((max,x)=>Math.max(max,x.streak),0),'|',fraction(xs.map(x=>x.limit)),'|');
}
print('\n## Первый ход и позиции\n');
print('При равной скорости стороны чередуются внутри группы. Начальную сторону определяет игровой генератор. В каждом новом раунде право начать среди равных переходит другой стороне. В парном повторе меняем местами только двух лидеров с одинаковой скоростью в первом раунде. Остальная очередь и начальные числа для урона сохраняются. После изменения действий порядок расхода случайных чисел может различаться.\n');
print('| Выборка | Пар | Победы слева в базе, % | Левые первыми, % побед | Левые вторыми, % побед | Разница, п. п. | Изменился исход, % |');
print('|---|---:|---:|---:|---:|---:|---:|');
for(const [name,xs] of [['Зеркала',mirrors],['Разные составы',ties.filter(r=>r.a!==r.b)]]){
 const wins=xs.filter(r=>(r.base.first?r.swap:r.base).win).length;
 const other=xs.filter(r=>(r.base.first?r.base:r.swap).win).length;
 print('|',name,'|',xs.length,'|',fraction(xs.map(r=>r.base.win)),'|',percent(wins,xs.length),'|',percent(other,xs.length),'|',percent(wins-other,xs.length),'|',fraction(xs.map(r=>r.base.win!==r.swap.win)),'|');
}
print('\nВ '+mirrors.length+' базовых зеркалах левая сторона получила стартовый приоритет в '+fraction(mirrors.map(r=>!r.base.first))+' % случаев. В дополнительном повторе меняем стартовый приоритет на противоположный на весь матч с теми же бросками урона. Победитель сменился во всех парах, число раундов в каждой паре совпало. Доля побед слева при учёте обеих версий составляет 50 %.\n');
print('| Зеркало | Победы слева в базе, % | Победы слева с обратным приоритетом, % |');
print('|---|---:|---:|');
for(const [i,[name]] of teams.entries()){
 const xs=mirrors.filter(r=>r.a===i);
 print('|',name,'|',fraction(xs.map(r=>r.base.win)),'|',fraction(xs.map(r=>r.priority.win)),'|');
}
const flips=pairs.filter(r=>r.base.win!==r.reverse.win).length;
print('\nВ отдельном повторе всех '+pairs.length+' базовых боёв слоты слева идут в обратном порядке. Изменился исход '+flips+' пар ('+percent(flips,pairs.length)+' %). Победы слева до перестановки составили '+fraction(games.map(x=>x.win))+' %, после '+fraction(pairs.map(r=>r.reverse.win))+' %. Позиции влияют в том числе через разрешение равенства при выборе цели и очереди.\n');
print('## Затяжные бои\n');
print('Начиная с десятого раунда складываем фактический урон здоровью, включая горение, и лечение обеих сторон. В лимит попадает бой, который движок завершил сравнением остатка HP после 25-го раунда.\n');
print('| Составы | Боёв | Дошли до 10-го | Урон с 10-го | Лечение с 10-го | Лечение / урон, % | Лимит |');
print('|---|---:|---:|---:|---:|---:|---:|');
for(const [name,xs] of [['С четвёркой поддержки',pairs.filter(r=>r.a===3||r.b===3)],['Остальные',pairs.filter(r=>r.a!==3&&r.b!==3)],['Все',pairs]]){
 const damage=total(xs,r=>r.base.lateDamage),heal=total(xs,r=>r.base.lateHeal);
 print('|',name,'|',xs.length,'|',xs.filter(r=>r.base.round>=10).length,'|',damage,'|',heal,'|',percent(heal,damage),'|',xs.filter(r=>r.base.limit).length,'|');
}
print('\nВыборка проверяет конкретные составы и поведение текущей автоматики. Для переноса выводов на ручную игру нужны партии с игроками.');
console.log(lines.join('\n'));
}

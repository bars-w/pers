import {baseStats} from './data.mjs';
import {recover} from './series.mjs';
// Offline training saves commands and a reproducible start. Never deserialize a
// battle state or executable UI, and never submit practice orders to the server.
import * as T from './tactics.mjs';
import {academy,challenge,drills,response} from './challenges.mjs';

// This experiment changes starting stats locally, after roster selection.
// Never pass a modified unit or the experiment flag to a network match.
export const trial='third-v1';
export const styles=[
 'Преследует раненых и добивает открытые цели.',
 'Ставит щиты, перехватывает и лечит.',
 'Оставляет стихийные метки и завершает комбинации.',
 'Меняет цель после защиты и наказывает повторные выпады.'
];
const inList=(v,list)=>Number.isInteger(v)&&v>=0&&v<list.length;
const seedOf=()=>crypto.getRandomValues(new Uint32Array(1))[0];
export function sparring(team,opts={}){
 if(!T.validTeam(team))throw Error('Нужны четыре разных героя');
 const seed=Number.isInteger(opts.seed)?opts.seed>>>0:seedOf();
 const random=T.rng(seed);
 return {
  seed,team:team.slice(),
  ...(opts.balance===trial?{balance:trial}:{}),
  enemy:T.validTeam(opts.enemy)?opts.enemy.slice():T.botTeam(team,random),
  lead:[0,1].includes(opts.lead)?opts.lead:+(random()<.5),
  field:inList(opts.field,T.fields)?opts.field:Math.floor(random()*T.fields.length),
  style:inList(opts.style,T.styles)?opts.style:Math.floor(random()*T.styles.length),
  forms:opts.forms!==false,drill:-1
 };
}
export function lesson(i,counter=false){
 if(!academy.includes(i))throw Error('Нет такой задачи');
 return {drill:i,counter:!!drills[i].counter&&counter===true};
}
export function start(config){
 if(config.drill>=0)return challenge(config.drill,config.counter).state;
 const {field,lead,forms,balance}=config;
 const state=T.create([config.team,config.enemy],{field,lead,forms});
 if(balance===trial)for(const u of state.units){
  const h=T.hero(u);
  const {hp,atk}=baseStats(h.id,h.role,h.rarity/3);
  u.max=u.hp=hp;
  u.atk=atk;
 }
 return state;
}
export function opponent(config,b){
 if(b.winner!==null)return [];
 if(config.drill>=0)return response(config.drill,b,config.counter);
 // Separate stream for every round. A rewind does not advance the bot RNG.
 return T.plan(b,1,config.style,T.rng(config.seed^Math.imul(0x61c88647,b.round)));
}
// A coach sees exactly the board the player sees. Evaluate the advice without
// the opposing draft so its explanation remains a forecast, never a spoiler.
export function advise(b){
 if(b.winner!==null)return null;
 const style=b.units.some(u=>u.side===1&&u.cast)?3:
  T.alive(b,0).some(u=>u.hp/u.max<.4)?1:2;
 const orders=T.plan(b,0,style,T.rng(0x35738^b.round^b.field*59));
 if(!orders.length)return null;
 const {events}=T.resolve(b,[orders,[]]);
 const own=events.filter(e=>b.units[e.a].side===0);
 const sequence=own.filter(e=>e.kind==='act').map(e=>e.a);
 orders.sort((a,c)=>sequence.indexOf(a.a)-sequence.indexOf(c.a));
 const name=i=>T.hero(b.units[i]).name;
 const combo=own.find(e=>e.kind==='combo');
 const interrupt=own.find(e=>e.kind==='interrupt');
 const defeat=own.find(e=>e.kind==='ko'&&b.units[e.t].side===1);
 const charge=own.find(e=>e.kind==='cast');
 const tips=[];
 if(interrupt)tips.push('Стан прервёт подготовку сильного удара. Цель · '+name(interrupt.t)+'.');
 if(combo)tips.push('Связка «'+combo.msg+'» · цель — '+name(combo.t)+'. Порядок ударов зависит от скорости бойцов.');
 if(defeat)tips.push('Урона хватит, чтобы вывести из боя героя '+name(defeat.t)+'. Перехват и щит могут его спасти.');
 if(charge)tips.push('Заряд оставит сопернику раунд на ответ. Прикройте героя до удара по колонке.');
 if(orders.some(o=>o.k==='take'))tips.push('Свободный маяк даст щит всему отряду. Если обе стороны заявят захват, щита не будет.');
 if(orders.some(o=>o.k==='block'))tips.push('Защитник примет первый прямой удар по союзнику. Урон по площади проходит мимо перехвата.');
 if(orders.some(o=>o.k==='riposte'))tips.push('Ответный удар сработает против ближней атаки. Стан может сорвать контратаку.');
 if(orders.some(o=>o.k==='shift'))tips.push('Манёвр меняет позицию до атаки. Избегайте отмеченных клеток и опасной колонки.');
 if(orders.some(o=>o.k==='guard'))tips.push('Защита даст щит и ещё 18 энергии. Следующий приём будет доступен раньше.');
 const heal=own.filter(e=>e.kind==='heal').reduce((n,e)=>n+e.n,0);
 const damage=own.filter(e=>e.kind==='damage'&&b.units[e.t].side===1).reduce((n,e)=>n+e.n,0);
 if(heal)tips.push('Отряд восстановит до '+heal+' здоровья. Проверьте, успеет ли лекарь сходить до атак соперника.');
 if(damage&&!tips.length)tips.push('Ожидаемый урон по здоровью · '+damage+'. Проверьте, кто ходит первым и может ли цель уйти под прикрытие.');
 return {orders,tips:tips.slice(0,2)};
}
export function snapshot(config,history,draft,timed,fast){
 return JSON.stringify({v:T.VERSION,bot:T.BOT_VERSION,config,timed,fast,draft,
  rounds:history.map(h=>[h.plans[0],h.timeout[0]])});
}
export function restore(raw){
 if(!raw||raw.length>8192)return null;
 try{
  const {v,bot,config:s,timed,fast,rounds,draft}=JSON.parse(raw);
  if(v!==T.VERSION||!Array.isArray(rounds)||rounds.length>10)return null;
  let config;
  if(s.drill===-1){
   if(bot!==T.BOT_VERSION||s.balance!==undefined&&s.balance!==trial)return null;
   if(!T.validTeam(s.enemy)||!inList(s.field,T.fields)||!inList(s.style,T.styles)||
      !Number.isInteger(s.seed)||s.seed!==(s.seed>>>0)||![0,1].includes(s.lead))return null;
   config=sparring(s.team,s);
   if(s.series!==undefined)config=recover(config,s.series);
  }else config=lesson(s.drill,s.counter);
  let b=start(config);
  const history=[];
  for(const [own,missed] of rounds){
   if(typeof missed!=='boolean'||!T.valid(b,0,own))return null;
   const h={before:b,plans:[own,opponent(config,b)],timeout:[missed,false]};
   b=T.resolve(b,h.plans,{timeout:h.timeout}).state;
   history.push(h);
  }
  return {config,b,history,draft:T.valid(b,0,draft)?draft:[],timed:timed===true,fast:fast===true};
 }catch{return null}
}
export function health(b,side){
 const team=b.units.filter(u=>u.side===side);
 const hp=team.reduce((n,u)=>n+u.hp,0),max=team.reduce((n,u)=>n+u.max,0);
 return {hp,max,percent:Math.round(1000*hp/max)/10};
}
export function review(history,side){
 const totals=[0,1].map(()=>({damage:0,heal:0,absorb:0,combos:0,losses:0,misses:0}));
 const turning=[];
 for(const h of history){
  const {events}=T.resolve(h.before,h.plans,{timeout:h.timeout});
  const units=h.before.units;
  for(const event of events){
   const {kind,a,t,msg,n}=event;
   const src=units[a],dst=units[t];
   const actor=totals[src.side],target=totals[dst.side];
   if(kind==='damage'&&actor!==target)actor.damage+=n;
   if(kind==='heal'||kind==='absorb')target[kind]+=n;
   if(kind==='miss')actor.misses++;
   if(kind==='ko')target.losses++;
   if(kind==='combo')actor.combos++;
   let tip,weight=0;
   if(kind==='interrupt'){tip=T.hero(src).name+' → '+T.hero(dst).name+' · оглушение прервало сильный удар.';weight=8}
   if(kind==='ko'&&src===dst){
    const why=events.findLast(e=>e.kind==='damage'&&e.t===t&&e.a===t&&e.n>0);
    tip=(why?.msg||'Поле')+' · '+T.hero(dst).name+' выбывает.';weight=9;
   }
   if(kind==='damage'&&msg&&src!==dst&&n){tip=T.hero(src).name+' → '+T.hero(dst).name+' · '+msg+' · −'+n+' здоровья.';weight=7}
   if(kind==='miss'&&src.side===side){tip='Удар пропал. Проверьте скорость и выберите другую цель.';weight=6}
   if(kind==='block'){tip='Перехват · защитник — '+T.hero(src).name+'. Под защитой — '+T.hero(dst).name+'.';weight=5}
   if(kind==='wall'){tip='Стена поглотила выстрел. Второй снаряд пробьётся.';weight=4}
   if(kind==='capture'){tip='Маяк дал щит всему отряду на следующий раунд.';weight=3}
   if(kind==='combo'){tip=T.hero(src).name+' → '+T.hero(dst).name+' · связка «'+msg+'».';weight=5}
   if(tip)turning.push({tip,weight,round:h.before.round});
  }
 }
 const pivot=turning.sort((a,b)=>b.weight-a.weight||b.round-a.round)[0];
 return {totals,pivot};
}

// Offline training saves commands and a reproducible start. Never deserialize a
// battle state or executable UI, and never submit practice orders to the server.
import * as T from './tactics.mjs';
import {academy,challenge,drills,response} from './challenges.mjs';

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
 return config.drill>=0?challenge(config.drill,config.counter).state:
  T.create([config.team,config.enemy],config);
}
export function opponent(config,b){
 if(b.winner!==null)return [];
 if(config.drill>=0)return response(config.drill,b,config.counter);
 // Separate stream for every round. A rewind does not advance the bot RNG.
 return T.plan(b,1,config.style,T.rng(config.seed^Math.imul(0x61c88647,b.round)));
}
export function snapshot(config,history,draft,timed,fast){
 return JSON.stringify({v:T.VERSION,config,timed,fast,draft,
  rounds:history.map(h=>[h.plans[0],h.timeout[0]])});
}
export function restore(raw){
 if(!raw||raw.length>8192)return null;
 try{
  const {v,config:s,timed,fast,rounds,draft}=JSON.parse(raw);
  if(v!==T.VERSION||!Array.isArray(rounds)||rounds.length>10)return null;
  let config;
  if(s.drill===-1){
   if(!T.validTeam(s.enemy)||!inList(s.field,T.fields)||!inList(s.style,T.styles)||
      !Number.isInteger(s.seed)||s.seed!==(s.seed>>>0)||![0,1].includes(s.lead))return null;
   config=sparring(s.team,s);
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
   if(kind==='interrupt'){tip='Оглушение прервало сильный удар.';weight=8}
   if(kind==='ko'&&src===dst){
    const why=events.findLast(e=>e.kind==='damage'&&e.t===t&&e.a===t&&e.n>0);
    tip=(why?.msg||'Поле')+' · '+T.hero(dst).name+' выбывает.';weight=9;
   }
   if(kind==='damage'&&msg&&src!==dst&&n){tip=msg+' · '+T.hero(dst).name+' −'+n+' HP.';weight=7}
   if(kind==='miss'&&src.side===side){tip='Удар пропал. Проверьте скорость и выберите другую цель.';weight=6}
   if(kind==='block'){tip=T.hero(src).name+' принял удар за героя '+T.hero(dst).name+'.';weight=5}
   if(kind==='wall'){tip='Стена поглотила выстрел. Второй снаряд пробьётся.';weight=4}
   if(kind==='capture'){tip='Маяк дал щит всему отряду на следующий раунд.';weight=3}
   if(kind==='combo'){tip=T.hero(src).name+' завершает связку «'+msg+'».';weight=5}
   if(tip)turning.push({tip,weight,round:h.before.round});
  }
 }
 const pivot=turning.sort((a,b)=>b.weight-a.weight||b.round-a.round)[0];
 return {totals,pivot};
}

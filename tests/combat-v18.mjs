import assert from 'node:assert/strict';
import * as B from '../dist/battle.mjs';
import * as M from '../dist/meta.mjs';
import {ROSTER} from '../dist/data.mjs';
import {battleFeedback,eventLabels,eventText,eventColor} from '../dist/feedback.mjs';

const all=new Set(),fixed=()=>.45;
function setup(hero){
 const s=M.defaults();
 const id=hero.id;
 s.owned[id]=structuredClone(s.owned[0]);
 s.owned[id].level=15;
 s.team=[id,...s.team.filter(x=>x!==id)].slice(0,4);
 const b=B.createBattle(s,'arena',fixed);
 b.turn='p0';b.queue=['e0','p1'];b.gauge[0]=100;
 for(const u of b.units){
  u.hp=Math.floor(u.max*.67);
  u.energy=100;
  if(u.side){u.max=u.hp=100000;u.shield=7;}
  else if(u.id==='p0'){u.burn=1;u.burnDamage=3;}
 }
 return b;
}
function check(events){
 for(const e of events)assert(Number.isSafeInteger(e.n));
 for(const e of eventLabels(events)){
  assert(eventText(e).length>0);assert(eventColor(e,'#ffd680'));
  all.add(e.kind);
 }
}
// Lumen and ward add to the same recipient. A blocked attack still
// triggers recoil, but only its absorption amount is printed.
{
 const log=[
  {id:'p0',kind:'heal',n:16},{id:'p1',kind:'heal',n:32},
  {id:'p0',kind:'heal',n:8},{id:'p2',kind:'heal',n:0},
  {id:'p0',kind:'shield',n:8},{id:'p0',kind:'shield',n:11},
  {id:'e3',kind:'damage',n:0,absorbed:41}
 ];
 const original=structuredClone(log),{labels,hits}=battleFeedback(log);
 assert.deepEqual(labels.map(e=>[e.id,e.kind,e.n]),[
  ['p0','heal',24],['p1','heal',32],['p0','shield',19],['e3','absorb',41]
 ]);
 assert.deepEqual(hits.map(e=>e.kind),['heal','heal','shield','damage']);
 assert.deepEqual(log,original);
}
let count=0;
for(const hero of ROSTER){
 assert.equal(hero.skills.length,4);
 for(const index of [0,1,2,3,'guard','burst']){
  const b=setup(hero),u=B.current(b),skill=hero.skills[index]||{type:index};
  const targets=B.eligible(b,u,skill),side=['teamheal','heal','guard'].includes(skill.type)?0:1;
  assert.equal(targets.length,4);
  assert(targets.every(t=>t.hp>0&&t.side===side));
  if(index!=='guard')assert.equal(B.action(b,index,side?'p1':'e0',fixed),null);
  const old=structuredClone(b.units);
  const result=B.action(b,index,targets[0].id,fixed);
  assert(result,hero.name+'/'+index);
  assert.equal(result.skill.type,skill.type);
  assert.equal(b.sequence,1);assert(result.events.length);
  check(result.events);
  const seen=kind=>result.events.filter(e=>e.kind===kind);
  if(skill.effect){
   const kind=({ward:'shield',lumen:'heal'})[skill.effect]||skill.effect;
   assert(seen(kind).length,hero.name+' '+skill.effect);
  }
  if(['burst','aoe'].includes(skill.type))assert.equal(seen('damage').length,4);
  if(skill.type==='teamheal')assert.equal(seen('heal').length,4);
  if(index==='guard')assert.equal(u.shield,Math.round(u.max*.36*(1+u.guard)));
  for(const [i,v] of b.units.entries()){
   const prev=old[i],changes=result.events.filter(e=>e.id===v.id);
   const add=kind=>changes.filter(e=>e.kind===kind).reduce((a,e)=>a+e.n,0);
   assert.equal(v.hp-prev.hp,add('heal')-add('damage'));
   assert.equal(v.shield-prev.shield,add('shield')-changes.reduce((a,e)=>a+(e.absorbed||0),0));
   assert.equal(v.energy-prev.energy,add('charge')+add('steal')-(i===0?result.skill.cost:0));
   assert(v.hp>=0&&v.hp<=v.max&&v.energy>=0&&v.energy<=100&&v.shield>=0&&v.shield<=v.max);
  }
  B.advance(b);assert(B.current(b));assert.notEqual(b.turn,'p0');check(b.turnEvents);
  if(typeof index==='number')count++;
 }
}
assert.equal(count,80);
const capped=setup(ROSTER[0]),unit=B.current(capped);
unit.shield=unit.max-2;unit.energy=99;
let r=B.action(capped,'guard','p0');
assert.deepEqual(r.events.map(e=>e.n),[2,1]);
assert.deepEqual(eventLabels(B.action(capped,'guard','p0').events),[]);
const d=setup(ROSTER.find(b=>b.skills.some(s=>s.type==='drain')));
const foe=B.getUnit(d,'e0'),caster=B.current(d);
foe.hp=4;foe.shield=10;
r=B.action(d,caster.b.skills.findIndex(s=>s.type==='drain'),foe.id,()=>0);
assert.deepEqual(r.events.map(e=>e.n),[4,2]);
assert.equal(r.events[0].absorbed,10);assert(r.events[0].crit);
assert.match(eventText(r.events[0]),/КРИТ/);
const b=setup(ROSTER[0]),target=B.getUnit(b,'e0');
target.hp=5;target.burn=2;target.burnDamage=3;target.stun=1;
B.advance(b);check(b.turnEvents);
assert.deepEqual(b.turnEvents.map(e=>[e.kind,e.n]),[['burnTick',3],['skip',1]]);
assert.equal(b.turn,'p1');b.queue=['e0','p2'];B.advance(b);
assert.deepEqual(b.turnEvents.map(e=>e.n),[2]);assert.equal(b.turn,'p2');
b.queue=['p3'];B.advance(b);assert.deepEqual(b.turnEvents,[]);
const block=setup(ROSTER[0]),victim=B.getUnit(block,'e0');
victim.shield=victim.max;victim.b={...victim.b,e:{...victim.b.e,weak:B.current(block).b.element}};
victim.break=1;
r=B.action(block,0,victim.id,fixed);check(r.events);
assert.equal(r.events.find(e=>e.kind==='damage').n,0);
assert(!eventLabels(r.events).some(e=>e.kind==='damage'));
for(const k of ['burn','stun','cleanse','haste','charge','steal','shield','break','heal','absorb','damage','burnTick','skip'])assert(all.has(k),k);
console.log(count,'skills + guard/burst on each hero,',all.size,'kinds of visible event, deltas and turn transitions OK');

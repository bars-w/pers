import assert from 'node:assert/strict';
import * as M from '../dist/meta.mjs';
import * as D from '../dist/economy-diary.mjs';
import {ROSTER} from '../dist/data.mjs';
const t=Date.UTC(2027,0,25),s=M.defaults(t);
for(let n=0;n<35;n++){
 const now=t+n*M.DAY;
 const before=JSON.stringify(s);
 for(const {id} of ROSTER.filter(b=>!s.owned[b.id])){
  const hint=M.heroRoute(s,id,now);
  const date=hint.match(/\d{4}-\d\d-\d\d/)?.[0];
  const at=date?Date.parse(date):now;
  assert(at>=now&&at<=now+7*M.DAY);
  if(M.EVENT_EXCLUSIVE.includes(id))assert.equal(M.eventInfo(at).featured.id,id);
  else{
   const slot=M.offers(M.defaults(at),at).find(o=>o.b.id===id);
   assert(slot&&hint.includes(String(slot.cost)));
  }
 }
 assert.equal(JSON.stringify(s),before);
}
s.offers.claimed=[M.offers(s,t)[0].b.id];
assert(!M.heroRoute(s,s.offers.claimed[0],t).includes('Сегодня'));
assert.equal(D.record(s,t),false);
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
assert(D.toggle(s,true,t));
assert.equal(D.read().firstUpgrade,undefined);
s.owned[s.team[0]].level++;
assert(D.record(s,t+1));
assert.equal(D.read().firstUpgrade,1);
for(let day=1;day<=28;day++)assert.equal(D.record(s,t+day*M.DAY),day<28);
assert.equal(D.read().days.length,28);
assert(!JSON.stringify(D.read()).includes('mail'));
assert(D.toggle(s,false));assert.equal(store.size,0);
import {execFileSync} from 'node:child_process';
D.toggle(s,true,t);s.season.xp=M.passThreshold(M.PASS_LEVELS);D.record(s,t+27*M.DAY);
const report=execFileSync(process.execPath,['scripts/diary-report.mjs','-'],{input:JSON.stringify(D.read()),encoding:'utf8'});
assert.match(report,/завершили пропуск 1/);

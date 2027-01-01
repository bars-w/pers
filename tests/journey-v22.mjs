import assert from 'node:assert/strict';
import * as M from '../dist/meta.mjs';
import {journey,guide,badge,compact} from '../dist/journey.mjs';

const s=M.defaults();
assert.equal(journey(s).stage,0);
assert.match(guide(s),/Кампания/);
assert.match(badge(s),/0 \/ 3/);
M.forfeit(s,'campaign',1);
assert.equal(journey(M.normalizeState(s)).stage,0);
M.settle(s,false,'campaign',5);
assert.equal(journey(s).stage,1);
assert.equal(journey(s).gift,true);
assert(M.freeChest(s));assert(!M.freeChest(s));
assert.equal(journey(s).gift,false);
const keys=s.keys,box=journey(s).chest;
assert.equal(box.type,'scout');
const now=Date.now();
assert(M.startChest(s,box.id,now));
assert(!M.openChest(s,box.id,now+59999));
assert(M.openChest(s,box.id,now+60000));
assert(!M.openChest(s,box.id,now+60000));
assert.equal(s.keys,keys);
assert.equal(journey(s).stage,2);
assert.equal(journey(s).hero,0);
assert.match(guide(s),/Искра/);
assert(M.upgrade(s,journey(s).hero));
assert.equal(journey(s).stage,-1);
assert.match(badge(s),/Школа/);
s.academy=511;
assert.match(badge(s),/9 \/ 11/);
const afterReset=M.normalizeState(structuredClone(s),now+86400000*8);
assert.equal(journey(afterReset).stage,-1);
assert.equal(afterReset.academy,511);
const previous=structuredClone(s);
delete previous.openedChest;delete previous.finishedBattle;
assert.equal(journey(M.normalizeState(previous)).stage,-1);
const incomplete=M.defaults();
Object.assign(incomplete,{history:[null,7],daily:{counters:null},weekly:{counters:null}});
assert.equal(journey(M.normalizeState(incomplete)).stage,0);

const choice=M.defaults();
M.settle(choice,false,'campaign',8);
M.addChest(choice,'royal');
assert(journey(choice).gift);
M.freeChest(choice);
assert.equal(journey(choice).chest.type,'scout');
choice.chests[0].readyAt=now-1;
assert.equal(journey(choice).chest.type,'royal');
assert.match(guide(choice),/уже готов/);
choice.owned[0].level=15;
assert.equal(journey(choice).hero,1);
for(const [n,formatted] of [[4200,'4 200'],[9999,'9 999'],[10000,'10К'],[999999,'999К'],[10876000,'10М'],[1999999,'1,9М'],[1000000000,'1 млрд']]){
 assert.equal(compact(n).replaceAll('\u00a0',' '),formatted);
}
console.log('v22 • first steps, loss, free timer, ready priority, no double claim, legacy saves and large amounts OK');
const pupil=M.defaults();
assert.match(guide(pupil),/Научиться перехвату/);
for(const bit of [9,10]){
 pupil.academy=1<<bit;
 assert.equal(journey(pupil).stage,0);
}
pupil.academy=(1<<9)|(1<<10);
assert.equal(journey(pupil).stage,1);
assert.equal(pupil.finishedBattle,false);

import assert from 'node:assert/strict';
import * as T from '../dist/tactics.mjs';
import {review} from '../dist/turn-review.mjs';
assert.equal(review([],0),null);
let alternatives=0;
for(let field=0;field<6;field++){
 const team=[0,1,2,3],rng=T.rng(31+field),history=[];
 let b=T.create([team,team],{field});
 while(b.winner===null){
  const plans=[0,1].map(s=>T.plan(b,s,field%4,rng));
  history.push({before:b,plans,timeout:[false,false]});
  b=T.resolve(b,plans).state;
 }
 const snapshot=structuredClone(history);
 for(const side of [0,1]){
  const r=review(history,side);
  if(!r?.order)continue;
  const h=history.find(h=>h.before.round===r.round);
  const plans=h.plans.map(row=>row.slice());
  const i=h.plans[side].indexOf(r.replaced);
  plans[side][i<0?plans[side].length:i]=r.order;
  assert(T.valid(h.before,side,plans[side]));
  const alt=T.resolve(h.before,plans).state;
  assert.equal(T.alive(alt,side).reduce((s,u)=>s+u.hp,0),r.hp+r.saved);
  assert(r.saved>0);
  const actual=T.resolve(h.before,h.plans).state;
  const rival=b=>T.alive(b,1-side).reduce((sum,u)=>sum+u.hp,0);
  assert.equal(rival(alt)-rival(actual),r.rivalDelta);
  assert.equal(h.before.units[r.hit.t].side,side);
  for(const u of T.alive(actual,side))assert(alt.units[u.id].hp>0);
  alternatives++;
 }
 assert.deepEqual(history,snapshot);
}
assert(alternatives>0);
console.log({alternatives});

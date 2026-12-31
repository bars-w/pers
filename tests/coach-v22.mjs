import assert from 'node:assert/strict';
import * as T from '../dist/tactics.mjs';
import {advise,opponent,sparring,start} from '../dist/practice.mjs';
const a=[0,1,2,3],enemy=[4,7,5,6];
let total=0;
for(let field=0;field<6;field++)for(let style=0;style<4;style++){
 const config=sparring(a,{field,style,enemy,seed:42+style+field*31});
 let b=start(config);
 while(b.winner==null){
  const before=JSON.stringify(b),cpu=opponent(config,b),tip=advise(b);
  const own=tip?.orders||[];
  assert(T.valid(b,1,cpu));assert(T.valid(b,0,own));
  assert.equal(JSON.stringify(b),before);assert.deepEqual(advise(b),tip);
  if(tip){
   assert.doesNotMatch(tip.tips.join(' '),/undefined|NaN/);
   assert(tip.orders.length>0&&tip.orders.length<=2);
  }
  // Drafting a different action cannot alter the AI or coach recommendation.
  T.resolve(b,[T.fallback(b,0),cpu]);
  assert.deepEqual(opponent(config,b),cpu);
  assert.deepEqual(advise(b),tip);
  b=T.resolve(b,[own,cpu]).state;
  total++;
 }
 assert.equal(advise(b),null);
}
const fight=T.create([a,a]);
fight.units[0].hp=4;
assert.equal(T.plan(fight,1,0,T.rng(781)).filter(o=>o.t===0).length,1);
console.log('v22 • '+total+' public board decisions, reproducible drafts, advice and no wasted double KO OK');

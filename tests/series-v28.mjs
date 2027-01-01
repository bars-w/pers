import assert from 'node:assert/strict';
import * as S from '../dist/series.mjs';
import * as P from '../dist/practice.mjs';
import * as T from '../dist/tactics.mjs';
const seed=281703,base=P.sparring([0,1,2,3],{enemy:[4,7,5,6],seed,field:0,style:0,lead:0});
for(const axis of ['field','style']){
 let run=S.begin(base,axis);
 const starts=[],opponents=new Set();
 for(let i=0;i<10;i++){
  const h=[];
  assert.equal(run.series.rows.length,i);
  assert.deepEqual(run.team,base.team);assert.deepEqual(run.enemy,base.enemy);
  assert.equal(run.seed,seed);assert.equal(run.lead,0);
  assert.equal(run.style,axis==='style'?i%4:0);assert.equal(run.field,axis==='field'?i%6:0);
  let b=P.start(run);
  while(b.winner===null){
   const plans=[T.plan(b,0,2,T.rng(seed+b.round)),P.opponent(run,b)];
   const turn={before:b,plans,timeout:[false,false]};
   h.push(turn);
   b=T.resolve(b,plans).state;
   const saved=P.restore(P.snapshot(run,h,[],false,true));
   assert.deepEqual(saved.config,run);assert.deepEqual(saved.b,b);
  }
  opponents.add(JSON.stringify(h.slice(0,2).map(t=>t.plans[1])));
  const row=S.result(run,b,h);
  starts.push(row);
  assert.deepEqual(row,S.result(run,b,h));
  if(i<9)run=S.advance(run,b,h,0);
  else assert.throws(()=>S.advance(run,b,h,0));
 }
 assert(opponents.size>1);
 assert.equal(S.summary(starts).reasons[0],10);
 console.log(axis,S.summary(starts),'opponent openings',opponents.size);
 const bad=JSON.parse(P.snapshot(run,[],[],false,false));
 bad.config.series.rows[0].opening='<invalid>';
 assert.equal(P.restore(JSON.stringify(bad)),null);
}
const {ROSTER}=await import('../dist/data.mjs');
const {counters}=await import('../dist/counters.mjs');
assert.deepEqual(new Set(Object.keys(counters).map(Number)),new Set(ROSTER.map(h=>h.id)));

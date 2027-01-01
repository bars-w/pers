import assert from 'node:assert/strict';
import * as C from '../dist/challenges.mjs';
import * as T from '../dist/tactics.mjs';
import * as P from '../dist/practice.mjs';
import * as UI from '../dist/practice-ui.mjs';
import {defaults,normalizeState} from '../dist/meta.mjs';

const a=(a,k,t=a,form=false)=>form?{a,k,t,form}:{a,k,t};
const orders=[
 [[a(0,'block',2),a(2,1,4)],[a(2,2),a(0,2,5)]],
 [[a(0,0,6),a(1,0,4)]],
 [[a(0,1,4)]],
 [[a(0,'guard'),a(1,0,4)]],
 [[a(0,'take'),a(1,1,4)],[a(0,2),a(1,0,5)]],
 [[a(0,0,4),a(1,'block',3)],[a(0,0,4,true),a(1,'block',2,true)],[a(0,2),a(3,2)]],
 [[a(0,'guard'),a(1,'shift',3)]],
 [[a(0,0,4),a(1,0,4)]],
 [[a(2,'shift',0),a(0,0,4)]]
 ,[[a(0,'block',2)]],[[a(1,'block',3)]]
];
assert.equal(new Set(C.academy).size,C.drills.length);
let stars=0;
for(const i of C.academy){
 const config=P.lesson(i);
 let b=P.start(config);
 const history=[],events=[];
 for(const own of orders[i]){
  const cpu=P.opponent(config,b),h={before:b,plans:[own,cpu],timeout:[false,false]};
  assert(T.valid(b,0,own));assert(T.valid(b,1,cpu));
  const checkpoint=P.restore(P.snapshot(config,history,own,true,false));
  assert.deepEqual(checkpoint.b,b);assert.deepEqual(checkpoint.draft,own);
  assert.deepEqual(P.opponent(config,b),cpu);
  history.push(h);
  const r=T.resolve(b,h.plans);
  events.push(...r.events);
  b=r.state;
  if(i===5){
   const pair=b.units.slice(0,2);
   if(b.round===9)assert(pair.every(u=>T.canForm(b,u)));
   else if(b.winner===null)assert(pair.every(u=>u.form===1&&u.used&&u.rage===0));
   else assert(pair.every(u=>u.form===0&&u.used&&!T.canForm(b,u)));
  }
 }
 assert.equal(C.solved(i,b,history),true,'solution #'+i);
 assert.equal(b.winner,0);
 assert.equal(C.solved(i,{...b,winner:1},history),false);
 if(i===5){
  assert.equal(events.filter(e=>e.kind==='form').length,2);
  assert(events.some(e=>e.kind==='block'&&e.t===2));
 }
 const replay=P.restore(P.snapshot(config,history,[],false,false));
 assert.deepEqual(replay.b,b);
 assert.deepEqual(replay.history,history);
 assert.doesNotMatch(UI.resultStats(b,0,history),/undefined|NaN/);
 stars|=1<<i;
}
assert.equal(UI.progress(stars),'11 / 11');
assert.equal(normalizeState({...defaults(),academy:stars}).academy,stars);
const team=[0,1,2,3],enemy=[4,5,6,7];
for(let field=0;field<T.fields.length;field++)for(let style=0;style<4;style++){
 const config=P.sparring(team,{field,style,seed:123,enemy,forms:true});
 const history=[];
 let b=P.start(config);
 while(b.winner===null){
  const own=T.plan(b,0,0,T.rng(b.round)),cpu=P.opponent(config,b);
  const h={before:b,plans:[own,cpu],timeout:[false,false]};
  assert.deepEqual(P.opponent(config,b),cpu);
  history.push(h);
  b=T.resolve(b,h.plans).state;
 }
 assert.deepEqual(P.restore(P.snapshot(config,history,[],false,true)).history,history);
 assert.deepEqual(P.start(config),history[0].before);
 assert.deepEqual(config.enemy,enemy);
 assert.doesNotMatch(UI.setup(config,false),/undefined|NaN/);
}
for(const raw of ['','not json','<tag>','null','x'.repeat(10000),JSON.stringify({v:1,config:{drill:18},rounds:[]}),
 P.snapshot(P.lesson(1),[{plans:[[a(6,0,0)],[]],timeout:[false,false]}],[],false,false)]){
 assert.equal(P.restore(raw),null);
}
console.log('Eleven puzzles solved with ordinary orders, full rage cycle, scorecards, 24 reproducible field/style pairs, save and draft replay OK');

import assert from 'node:assert/strict';
import {finishDuel,journey} from '../dist/journey.mjs';
import {defaults,normalizeState} from '../dist/meta.mjs';
import {challenge,response,solved} from '../dist/challenges.mjs';
import {resolve} from '../dist/tactics.mjs';
import {review} from '../dist/turn-review.mjs';

for(const id of [9,10]){
 const before=challenge(id).state;
 const a=id===9?0:1;
 for(const k of ['guard','block']){
  const plans=[[{a,k,t:k==='block'?a+2:a}],response(id,before)];
  const history=[{before,plans,timeout:[false,false]}];
  const {state}=resolve(before,plans);
  assert.equal(solved(id,state,history),k==='block');
  assert.equal(review(history,0,{lesson:true}).order,undefined);
  if(k==='block'){
   assert.equal(state.units[a+2].hp,10);
   assert.equal(review(history,0).order,undefined,'never trade the protected ally for HP');
  }
 }
}
const history=[{plans:[[{a:0,k:'guard',t:0}],[{a:4,k:'guard',t:4}]],timeout:[false,false]}];
const match={mode:'public',side:0,rounds:1,end:{reason:'Итог',winner:0},state:{winner:0}};
for(const mode of ['bot','public','friend'])for(const winner of [0,1,2])for(const side of [0,1]){
 const m={...match,mode,side,end:{...match.end,winner},state:{winner}};
 const s=defaults(),expected=structuredClone(s);
 expected.finishedBattle=true;
 assert(finishDuel(s,m,history));
 assert.deepEqual(s,expected);
 assert.equal(journey(s).stage,1);
 const restored=normalizeState(JSON.parse(JSON.stringify(s)));
 assert(!finishDuel(restored,m,history));
 assert.equal(journey(restored).stage,1);
}
for(const patch of [{end:null},{end:{reason:'Сдача',winner:0}},{end:{reason:'Два пропуска',winner:0}},
 {mode:'shared'},{cup:true},{state:{winner:0,event:'relay'}},{rounds:0},{state:{winner:null}}]){
 const s=defaults();
 assert(!finishDuel(s,{...match,...patch},history));
 assert.equal(journey(s).stage,0);
}
assert(!finishDuel(defaults(),match,history,{replay:true}));
assert(!finishDuel(defaults(),match,[{...history[0],timeout:[true,false]}]));
assert(!finishDuel(defaults(),match,[]));
console.log('First step, normal outcomes, lost connections, replays, protected allies and no extra resources OK');

import assert from 'node:assert/strict';
import {Matches} from '../server/matches.mjs';
import {VERSION} from '../dist/tactics.mjs';
import {simulate,studySeason} from '../scripts/arena-rating.mjs';

const day=86400000;
function game(a,b,winner,at,reason='Итог'){
 return {mode:'public',ids:[a,b],end:{winner,reason,at},
  history:[{timeout:[false,false],plans:[[{a:0}],[{a:4}]]}]};
}
const win=game('a','b',0,1),draw=game('a','b',2,2);
assert.equal(simulate([draw]).pointsTransferred,0);
const tied=simulate([win,draw]);
assert.deepEqual([tied.min,tied.max,tied.draws],[989,1011,1]);
const repeats=simulate([win,game('b','a',1,2),game('b','a',1,3),game('a','b',0,4)]);
assert.deepEqual([repeats.rated,repeats.repeat,repeats.oneWayPairs],[3,1,1]);
const boundary=simulate([win,game('a','b',1,2),game('b','a',1,3),game('a','b',1,day+1)]);
assert.deepEqual([boundary.rated,boundary.repeat,boundary.oneWayPairs],[4,0,0]);
const opponents=['b','b','b','c','d'].map((id,i)=>game('a',id,0,i));
assert.equal(simulate(opponents.slice(0,4)).calibrated,0);
assert.equal(simulate(opponents).calibrated,1);
assert.equal(simulate(['b','b','b','c','c'].map((id,i)=>game('a',id,0,i))).calibrated,0);
const timeout=game('a','b',0,5,'Два пропуска');
assert.equal(simulate([timeout]).timeouts,1);
timeout.history[0].timeout[1]=true;
assert.equal(simulate([timeout]).noOrders,1);
assert.equal(simulate([{...win,mode:'friend'},{...win,mode:'bot',ids:['a',null]}]).pointsTransferred,0);
assert.throws(()=>simulate([game('a','a',0,6)]),/pairing/);

// A real private pilot: three fresh opponents concede immediately. Both
// the private pilot and the offline calculation should reject the gains.
const season=710,team=[0,1,2,3];
let now=season*28*day+100;
const arena=new Matches(':memory:',{ranked:true,clock:()=>now});
const player=()=>arena.request('',{cmd:'login'}).token;
const api=(token,cmd,x={})=>arena.request(token,{cmd,...x});
const a=player(),b=player();
function pair(p,q){
 assert(api(p,'find',{team}).queue);
 const match=api(q,'find',{team}).match.id;
 api(p,'ready',{match});api(q,'ready',{match});return match;
}
function submit(token,match,unit){
 return api(token,'submit',{match,version:VERSION,round:1,op:'rating-test',orders:[{a:unit,k:'guard',t:unit}]});
}
try{
 for(const rival of [b,player(),player()]){
  const match=pair(a,rival);
  const end=api(rival,'leave',{match}).match.end;
  assert.deepEqual(end.rewards,[{change:0,medals:0},{change:0,medals:0}]);
  assert.equal(arena.sql('SELECT sum(rated) AS n FROM ledger WHERE match=?').get(match).n,0);
  assert.deepEqual(api(rival,'leave',{match}).match.end,end);
 }
 const before=api(a,'status').profile;
 assert.equal(before.rating,1000);
 const trial=studySeason(arena.db,season);
 assert.deepEqual([trial.matches,trial.noOrders,trial.review,trial.pointsTransferred],[3,3,1,0]);
 assert.deepEqual(api(a,'status').profile,before);
 assert(!JSON.stringify(trial).includes(before.history[0].id));
 // A server defence after a timeout must not make the game eligible.
 const abandoned=pair(a,b);
 submit(a,abandoned,0);now=api(a,'status').match.deadline;
 const snapshot=api(a,'status').match;
 now=snapshot.start;
 api(a,'submit',{match:abandoned,version:VERSION,round:2,op:'rating-round2',orders:[{a:0,k:'guard',t:0}]});
 now=snapshot.deadline;
 const loss=api(a,'status',{match:abandoned}).match.end;
 assert.equal(loss.winner,0);assert.equal(loss.reason,'Два пропуска');
 assert.deepEqual(loss.rewards,[{change:0,medals:0},{change:0,medals:0}]);
 const interrupted=pair(a,b);
 now=api(a,'status').match.deadline;now=api(a,'status').match.deadline;
 assert.equal(api(a,'status',{match:interrupted}).match.end.winner,3);
 api(a,'find',{team});now+=5000;
 const bot=api(a,'status').match;
 api(a,'ready',{match:bot.id});api(a,'leave',{match:bot.id});
 const invite=api(a,'invite',{team}).queue.invite;
 const friend=api(b,'join',{team,invite}).match.id;
 api(a,'ready',{match:friend});api(b,'ready',{match:friend});api(b,'leave',{match:friend});
 // A match starting before midnight stays in its original season.
 now=(season+1)*28*day-500;
 const old=pair(a,b);
 submit(a,old,0);submit(b,old,4);now+=1000;
 api(b,'leave',{match:old});
 const next=pair(b,a);
 submit(b,next,0);submit(a,next,4);api(a,'leave',{match:next});
 const first=studySeason(arena.db,season),second=studySeason(arena.db,season+1);
 assert.deepEqual([first.matches,first.surrenders,first.bot,first.friend,first.cancelled],[8,1,1,1,1]);
 assert.equal(first.noOrders,4);
 assert.deepEqual([second.matches,second.min,second.max,second.calibrated],[1,988,1012,0]);
 assert.deepEqual(studySeason(arena.db,season),first);
 // A new season does not give the same two players three extra games.
 for(let i=0;i<2;i++){
  const match=pair(b,a);
  submit(b,match,0);submit(a,match,4);
  const {end}=api(a,'leave',{match}).match;
  assert.equal(end.rewards[0].change===0,i===1);
 }
 const capped=studySeason(arena.db,season+1);
 assert.equal(capped.repeat,1);assert.equal(capped.rated,2);
 assert.equal(capped.max,api(b,'status').profile.rating);
 assert.throws(()=>studySeason(arena.db,NaN));
 arena.sql('DELETE FROM matches WHERE id=?').run(old);
 assert.throws(()=>studySeason(arena.db,season),/expired/);
 console.log(JSON.stringify({fixture:'synthetic',immediateConcessions:{pilot:before.rating-1000,trial:trial.pointsTransferred},first,second},null,2));
}finally{arena.db.close()}

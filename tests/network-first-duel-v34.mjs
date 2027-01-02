import assert from 'node:assert/strict';
import {Matches} from '../server/matches.mjs';
import {create,VERSION,plan,rng} from '../dist/tactics.mjs';
import {finishDuel,journey} from '../dist/journey.mjs';
import {defaults,normalizeState} from '../dist/meta.mjs';

const team=[0,1,2,3];
// Fixed opening boards and AI seeds cover the rare draw without forging a
// result. All orders, timeouts, rounds, outcomes and replays go through Matches.
const scenarios=[
 {field:0,seed:1,styles:[0,0],winner:1},
 {field:1,seed:2,styles:[0,1],winner:0},
 {field:3,seed:16,styles:[3,3],winner:2}
];
for(const bot of [true,false])for(const {field,seed,styles,winner} of scenarios){
 let now=1800000000000;
 const db=new Matches(':memory:',{clock:()=>now,ranked:true});
 try{
  const users=Array.from({length:bot?1:2},()=>db.request('',{cmd:'login'}).token);
  const api=(s,cmd,args={})=>db.request(users[s],{cmd,wire:2,...args}).match;
  api(0,'find',{team});
  if(bot)now+=5001;
  const {id,mode}=bot?api(0,'status'):api(1,'find',{team});
  assert.equal(mode,bot?'bot':'public');
  const stored=db.get('matches',id);
  db.save({...stored,state:create([team,team],{field}),style:styles[1],seed});
  for(const s of users.keys())api(s,'ready',{match:id});
  let m=api(0,'status',{match:id});
  while(!m.end){
   now=m.start+3000;
   const {round}=m.state;
   for(const s of users.keys()){
    const orders=plan(m.state,s,styles[s],rng(seed+round));
    if(orders.length)api(s,'submit',{match:id,op:'submit-turn-'+round,round,version:VERSION,orders});
   }
   m=api(0,'status',{match:id});
   assert(m.end||m.state.round>round);
  }
  assert.equal(m.end.winner,winner);
  for(const s of users.keys()){
   const end=api(s,'status',{match:id}),local=normalizeState(defaults());
   assert.equal(end.side,s);
   assert(finishDuel(local,end,end.replay));
   assert.equal(journey(local).stage,1);
   const reloaded=normalizeState(JSON.parse(JSON.stringify(local)));
   assert(!finishDuel(reloaded,end,end.replay));
   assert.deepEqual(reloaded,local);
  }
 }finally{db.db.close()}
}
console.log('Authoritative win, loss and draw against server bot and second client, reload and replay OK');

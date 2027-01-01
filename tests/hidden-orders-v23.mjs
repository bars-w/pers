// v23.5: replay the same public position with different hidden player
// orders on either side of the bot's scheduled submission time.
import assert from 'node:assert/strict';
import {Matches} from '../server/matches.mjs';
import {create,fields,styles,plan,rng,VERSION} from '../dist/tactics.mjs';

let now=1800000000000;
const server=new Matches(':memory:',{clock:()=>now,ranked:true});
const teams=[[0,1,2,3],[4,7,5,6]];
const trials=[
 [{a:0,k:'guard',t:0}],
 [{a:0,k:0,t:4},{a:1,k:'guard',t:1}],
 [{a:0,k:'shift',t:2},{a:3,k:0,t:5}]
];
let comparisons=0;
try{
 const token=server.request('',{cmd:'login'}).token;
 const api=(cmd,params)=>server.request(token,{cmd,...params});
 api('find',{team:teams[0]});now+=5000;
 const {id}=api('status').match;
 const original=server.get('matches',id);
 assert.equal(original.mode,'bot');
 for(const field of fields.keys())for(const style of styles.keys()){
  const seed=47109,initial=create(teams,{field,lead:field%2});
  const expected=plan(initial,1,style,rng(seed+initial.round));
  for(const orders of trials)for(const late of [false,true]){
   const fixture={...structuredClone(original),seed,style,state:initial,deadline:now+15000};
   server.save(fixture);
   const started=api('ready',{match:id}).match;
   assert.deepEqual(started.state,initial);
   assert.equal(started.own,null);
   const {bot,botAt}=server.get('matches',id);
   assert.deepEqual(bot,expected);
   if(late)now=botAt;
   const pending=api('status',{match:id}).match;
   assert.deepEqual(pending,started);
   for(const name of ['pending','bot','botAt','seed'])assert(!(name in pending));
   const ack=api('submit',{match:id,op:'trial-order',round:1,version:VERSION,orders}).match;
   if(!late){
    assert.equal(ack.rounds,0);
    assert.deepEqual(ack.own,orders);
    assert.deepEqual(ack.state,initial);
    assert.deepEqual(server.get('matches',id).bot,expected);
    now=botAt;
   }
   const result=api('status',{match:id}).match;
   assert.equal(result.rounds,1);
   assert.deepEqual(result.last.plans,[orders,expected]);
   assert(!result.end);
   comparisons++;
  }
 }
 assert.equal(comparisons,144);
 console.log('Bot orders unchanged across',comparisons,'submissions on six fields with four bot styles');
}finally{server.db.close()}

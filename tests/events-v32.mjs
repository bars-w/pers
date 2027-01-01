import {simulate} from "../scripts/arena-rating.mjs";
import {eventReport} from "../scripts/event-report.mjs";
import {audit} from "../scripts/arena-audit.mjs";
import assert from 'node:assert/strict';
import * as T from '../dist/tactics.mjs';
import {Matches} from '../server/matches.mjs';
const team=[0,1,2,3],start=event=>T.create([team,team],{event});
const take=a=>({a,k:'take',t:a});
assert.throws(()=>start('other'));
let b=start('relay');
b=T.resolve(b,[[take(0)],[take(4)]]).state;
assert.deepEqual(b.captures,[0,0]);
for(let i=1;i<=3;i++){
 const orders=[take(i)];
 assert(T.valid(b,0,orders));
 b=T.resolve(b,[orders,[]]).state;
 assert.equal(b.captures[0],i);
}
assert.equal(b.winner,0);
b=start('relay');b.round=10;b.units[0].hp=1;
assert(T.valid(b,0,[take(0)]));
assert.equal(T.resolve(b,[[take(0)],[]]).state.winner,0);
b=start('captain');b.units[0].hp=b.units[4].hp=1;
b.units[0].burn=b.units[4].burn=1;
assert.equal(T.resolve(b,[[],[]]).state.winner,2);
b.units[1].hp--;
assert.equal(T.resolve(b,[[],[]]).state.winner,1);
b.units[4].burn=0;
assert.equal(T.resolve(b,[[],[]]).state.winner,1);
b=start('captain');
b=T.resolve(b,[[{a:0,k:'shift',t:2}],[]]).state;
b.units[0].hp=1;b.units[0].burn=1;
assert.equal(T.resolve(b,[[],[]]).state.winner,1);
let now=1770000000000;
const db=new Matches(':memory:',{clock:()=>now,ranked:true});
const users=Array.from({length:6},()=>db.request('',{cmd:'login'}).token);
const ask=(i,cmd,extra={})=>db.request(users[i],{cmd,...extra});
try{
 assert.throws(()=>ask(0,'find',{team,event:'other'}));
 for(const [i,event] of [undefined,'relay','captain'].entries())assert(ask(i,'find',{team,event}).queue);
 const match=ask(3,'find',{team,event:'relay'}).match;
 assert.equal(match.state.event,'relay');
 assert.equal(ask(1,'status').match.id,match.id);
 assert(ask(2,'status').queue);assert(ask(0,'status').queue);
 const ready=i=>ask(i,'ready',{match:match.id}).match;
 ready(1);let m=ready(3);
 while(!m.end){
  now=m.start;
  for(const [side,i] of [1,3].entries()){
   const orders=T.plan(m.state,side,0,T.rng(40+m.state.round+side));
   if(!orders.length)continue;
   m=ask(i,'submit',{orders,version:T.VERSION,op:'round-v32-'+m.state.round,round:m.state.round,match:m.id}).match;
  }
  if(!m.end&&m.start===now){now=m.deadline;db.tick();m=ask(1,'status',{match:m.id}).match}
 }
 assert.equal(m.end.reason,'Итог');
 assert.equal(simulate([db.get("matches",match.id)]).rated,0);
 assert.equal(eventReport(db.db,0,now+1).relay.finished,2);
 assert.equal(audit(db.db).matchesByMode['relay-public'].completed,1);
 for(const reward of m.end.rewards)assert.deepEqual(reward,{change:0,medals:0});
 assert.equal(ask(1,'status').profile.rating,1000);
 ask(4,'find',{team,event:'captain'});ask(5,'find',{team});
 now+=5001;
 assert.equal(ask(4,'status').match.state.event,'captain');
 assert.equal(ask(5,'status').match.state.event,undefined);
 console.log('Event objectives, independent queues, score, fallback and rewards OK');
}finally{db.db.close()}

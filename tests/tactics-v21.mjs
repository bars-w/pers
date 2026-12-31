import assert from 'node:assert/strict';
import * as T from '../dist/tactics.mjs';
import {ROSTER} from '../dist/data.mjs';
import {challenge} from '../dist/challenges.mjs';

const team=[0,1,2,3],build=(field=0,a=team,b=team)=>T.create([a,b],{field,forms:true});
const o=(a,k,t=a)=>({a,k,t});
const events=(r,k)=>r.events.filter(e=>e.kind===k);
const run=(b,x=[],y=[],options={})=>{
 const frozen=JSON.stringify(b),plans=[x,y];
 const r=T.resolve(b,plans,{capture:true,...options});
 assert.deepEqual(T.resolve(JSON.parse(frozen),plans,{capture:true,...options}),r);
 assert.equal(JSON.stringify(b),frozen);
 assert.deepEqual(r.frames.at(-1).state,r.state);
 for(const u of r.state.units)assert(u.hp>=0&&u.hp<=u.max&&u.energy>=0&&u.energy<=100);
 return r;
};
for(const h of ROSTER){
 const a=[h.id,...team.filter(id=>id!==h.id).slice(0,3)];
 for(let k=0;k<4;k++){
  const b=build(0,a);
  const u=b.units[0];u.energy=100;
  const order=T.choices(b,u).find(v=>v.k===k);
  assert(order,h.name+' '+k);
  const r=run(b,[order]);
  assert(!events(r,'miss').length);
  assert.equal(events(r,'act')[0].msg,h.skills[k].name);
  if(k===3&&h.skills[k].type==='aoe'){
   assert(!T.free(r.state,r.state.units[0]));
   assert.equal(events(run(r.state),'fire').length,1);
  }
 }
}
let b=build(),r;
for(const bad of [[o(4,0,0)],[o(0,0,6)],[o(0,0,4),o(0,'guard')],[o(0,3,1)],[o(1,'block',2)],
 [o(0,'shift',3),o(2,'shift',1)],[o(0,'guard'),o(1,'guard'),o(2,'guard')],[{...o(0,'guard'),damage:999}]]){
 assert(!T.valid(b,0,bad));
}
r=run(b,[o(0,1,4)],[o(6,'shift',0)]);
assert.equal(events(r,'miss').length,1);assert.equal(r.state.units[0].energy,62);
r=run(b,[o(2,0,4)],[o(6,'shift',0)]);
assert.equal(events(r,'damage')[0].t,4);
b.units[4].hp=1;
r=run(b,[o(3,0,4),o(0,1,4)]);
assert.equal(events(r,'miss').length,1);assert.equal(r.state.units[0].energy,62);
b=build();
r=run(b,[o(0,'riposte')],[o(4,0,0),o(5,0,0)]);
assert.equal(events(r,'riposte').length,1);
for(const k of [o(6,0,0),o(7,1,0),o(4,2)])assert(!events(run(b,[o(0,'riposte')],[k]),'riposte').length);
b.units[0].hp=1;assert(!events(run(b,[o(0,'riposte')],[o(4,0,0)]),'riposte').length);
b=build(0,team,[2,5,0,3]);
r=run(b,[o(1,'block',3)],[o(4,0,3),o(5,0,3)]);
assert.deepEqual(events(r,'damage').map(x=>x.t),[1,3]);
r=run(b,[o(1,'block',3),o(2,'shift',3)],[o(4,0,3)]);
assert.equal(events(r,'block').length,0);
assert(!events(run(b,[o(1,'block',3)],[o(6,2)]),'block').length);
b=build(4,team,[2,5,0,3]);
r=run(b,[],[o(4,0,0),o(5,0,0)]);
assert.equal(events(r,'wall').length,1);assert(!r.state.walls[0]);
assert.equal(events(r,'damage').length,1);
assert(run(b,[],[o(6,2)]).state.walls[0]);
assert(run(b,[o(0,'shift',2)],[o(4,0,0)]).state.walls[0]);
b=build();
r=run(b,[o(3,1,4)]);
assert.equal(r.state.units[4].stun,2);
assert(!events(run(r.state,[o(3,1,4)]),'stun').length);
b.units[4].mark={element:'tide',until:1};b.units[4].burn=1;
assert.equal(run(b,[],[o(6,1,4)]).state.units[4].mark,null);
assert.equal(run(b).state.units[4].mark,null);
for(const [a,c,name] of [[2,3,'Цепная молния'],[1,0,'Разрушение брони'],[0,4,'Огненный смерч'],[2,1,'Грязевая ловушка'],[5,6,'Затмение']]){
 b=build(0,[a,c,14,55]);b.units[4].shield=100;
 const start=run(b,[o(0,0,4)]).state;
 r=run(start,[o(1,0,4)]);
 assert.deepEqual(events(r,'combo').map(e=>e.msg),[name]);
 assert.equal(r.state.units[4].mark,null);
 const clean=run(start,[],[o(6,1,4)]);assert(events(clean,'cleanse').length);
 assert(!events(run(clean.state,[o(1,0,4)]),'combo').length);
 if(c===1)assert.equal(events(run(r.state,[],[o(4,'shift',2)]),'trap').length,1);
 if(c===0)assert(r.state.units[4].shield<25);
 if(c===4)assert.equal(r.state.units[6].burn,1);
 if(c===6)assert.equal(r.state.units[4].shield,0);
}
b=build();
assert.equal(events(run(b,[o(2,0,4),o(3,0,4)]),'combo').length,0); // Zik moves first.
b.units[1].rage=1;
r=run(b,[o(1,'block',3)],[o(6,0,3)]);
assert(T.canForm(r.state,r.state.units[1]));
r=run(r.state,[{...o(1,'block',2),form:true}],[o(6,0,2)]);
assert.equal(events(r,'block').length,1);assert.equal(r.state.units[1].form,1);
r=run(r.state);
assert.equal(r.state.units[1].form,0);assert(r.state.units[1].used);
b.units[0].rage=2;
r=run(b,[{...o(0,0,4),form:true}]);
assert.deepEqual(events(r,'damage').map(e=>e.t),[4,5]);
assert.equal(run(b,T.fallback(b,0),[],{timeout:[true,false]}).state.units[0].energy,62);
b=build(5);
r=run(b,[o(0,'take')]);
assert(r.state.units[2].shield>0);
assert.equal(run(r.state).state.units[2].shield,0);
assert.equal(events(run(b,[o(0,'take')],[o(4,'take')]),'tie').length,1);
assert(!events(run(b,[o(0,'take'),o(1,'shift',0)]),'capture').length);
assert(!events(run(b,[o(0,'take')],[o(7,1,0)]),'capture').length);
b.units[0].hp=1;assert(!events(run(b,[o(0,'take')],[o(4,0,0)]),'capture').length);
b=build(3);
assert.equal(events(run(b),'damage').length,4);
b=build(2);b.units[0].hp=1;assert(run(b).state.units[0].hp>1);
b=build(1);
for(const u of b.units)u.hp=u.pos?0:1;
assert.equal(T.fallback(b,0).length,1);assert.equal(run(b).state.winner,2);
b=build();b.round=10;assert.equal(run(b).state.winner,2);
for(const i of [0,1]){
 const {state,orders}=challenge(i);
 const plan=i?[o(0,0,6),o(1,0,4)]:[o(0,'block',2),o(2,1,4)];
 let result=run(state,plan,orders).state;
 if(!i)result=run(result,[o(2,2),o(0,2,5)],[o(5,0,2),o(6,0,0)]).state;
 assert.equal(result.winner,0);
 assert.equal(run(state,plan,challenge(i,true).orders).state.winner,1);
 if(i)assert.equal(run(state,[o(0,0,6),o(1,0,5)],orders).state.winner,1);
 else assert.equal(run(state,[o(0,0,4),o(2,0,4)],orders).state.winner,1);
}
console.log('80 skills, timing, statuses, reactions, five combinations, six arenas, forms, two comebacks and counters OK');

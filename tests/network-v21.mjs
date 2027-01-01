import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Matches} from '../server/matches.mjs';
import {audit} from '../scripts/arena-audit.mjs';
import * as T from '../dist/tactics.mjs';

const day=86400000,team=[0,1,2,3],other=[4,7,5,6];
let now=28*day*700+10000,db;
const open=(path=':memory:')=>{db=new Matches(path,{clock:()=>now,ranked:true})};
const login=recover=>db.request('',{cmd:'login',recover});
const api=(p,cmd,opts={})=>db.request(p.token,{cmd,...opts});
const status=(p,match)=>api(p,'status',{match});
const submit=(p,m,orders,op='operation-'+m.state.round)=>api(p,'submit',{op,orders,match:m.id,round:m.state.round,version:T.VERSION});
const ready=(a,b,id)=>{api(a,'ready',{match:id});return api(b,'ready',{match:id}).match};
const random=T.rng(45711);
function pair(a,b){
 assert(api(a,'find',{team}).queue);
 const m=api(b,'find',{team}).match;
 assert.equal(m.mode,'public');
 return ready(a,b,m.id);
}
function play(a,b,m,chaos=false){
 const players=[a,b];
 let prior=m.state;
 while(!m.end){
  now=Math.max(now,m.start)+Math.floor(random()*1600);
  const plans=players.map((_,side)=>T.plan(prior,side,(prior.round+side)%4,random));
  const order=random()<.5?[0,1]:[1,0];
  for(const i of order){
   if(!plans[i].length)continue;
   const player=players[i];
   now+=Math.floor(random()*1500);
   const ack=submit(player,m,plans[i]).match;
   if(chaos){
    now+=Math.floor(random()*180);
    const again=submit(player,m,plans[i]).match;
    assert.deepEqual(ack.state,again.state);
    if(ack.rounds===m.rounds){
     const x=status(players[1-i],m.id).match;
     assert.equal(x.own,null);assert.deepEqual(x.state,prior);
     assert(!('pending' in x||'bot' in x||'seed' in x));
    }
   }
  }
  now+=241;
  m=status(a,m.id).match;
  const second=status(b,m.id).match;
  const expected=T.resolve(prior,plans).state;
  assert.deepEqual(m.state,expected);assert.deepEqual(second.state,expected);
  assert.deepEqual(m.end,second.end);prior=m.state;
 }
 let b0=m.replay[0].before;
 for(const h of m.replay){
  assert.deepEqual(h.before,b0);
  b0=T.resolve(b0,h.plans,{timeout:h.timeout}).state;
 }
 assert.deepEqual(m.state,b0);
 assert.equal(m.end.winner,b0.winner);
 assert.equal(db.sql('SELECT COUNT(*) AS n FROM ledger WHERE match=?').get(m.id).n,2);
 return m;
}
if(process.argv.includes('--stress')){
 open();
 const a=login(),b=login(),fields=Array(6).fill(0);
 let rounds=0;
 for(let i=0;i<1000;i++){
  const m=play(a,b,pair(a,b),true);
  fields[m.state.field]++;rounds+=m.rounds;
 }
 assert.equal(db.sql('SELECT COUNT(*) AS n FROM ledger').get().n,2000);
 assert(fields.every(Boolean));db.db.close();
 console.log({matches:1000,fields,rounds,ledger:2000});
}else{
 const dir=mkdtempSync(join(tmpdir(),'beast-test-')),path=join(dir,'arena.db');
 try{
  open(path);
  // Casual levels come from the trainer. The pilot ignores the same client hint.
  db.ranked=false;
  const left=login(),right=login(),high=login(),heavy=login();
  api(left,'find',{team,trainer:12});
  assert(api(high,'find',{team,trainer:13}).queue);
  assert(api(heavy,'find',{team:[45,55,28,33],trainer:12}).queue);
  let paired=api(right,'find',{team,trainer:12}).match;
  assert.deepEqual(paired.levels,[12,12]);
  api(left,'ready',{match:paired.id});
  for(const player of [high,heavy])api(player,'cancel');
  now+=5000;
  assert.equal(status(left).match.mode,'bot');
  assert.equal(status(right,paired.id).match.end.winner,3);
  api(left,'leave',{match:status(left).match.id});
  db.ranked=true;
  const a=login(),b=login(),c=login();
  assert.throws(()=>api(a,'find',{team:[1,1,2,3]}));
  assert.throws(()=>api(a,'find',{team:[1,2,3,1111]}));
  const invite=api(a,'invite',{team}).queue.invite;
  assert.equal(api(a,'invite',{team:other}).queue.invite,invite);
  assert(api(c,'find',{team}).queue);
  assert(!api(c,'cancel').queue&&!status(c).match);
  const friend=api(b,'join',{team:other,invite}).match;
  const match=friend.id;
  assert.equal(friend.mode,'friend');
  assert.throws(()=>api(c,'join',{team,invite}));
  assert.throws(()=>status(c,match));
  assert.equal(status(a).profile.team[0],0);
  assert.deepEqual(api(a,'find',{team:other}).profile.team,team);
  const guard=[{a:0,t:0,k:'guard'}],defend=[{a:4,t:4,k:'guard'}];
  assert.throws(()=>submit(a,friend,guard));
  let m=ready(a,b,match);
  assert.throws(()=>submit(b,m,guard));
  assert.throws(()=>api(a,'submit',{match,version:0,round:1,op:'abcdefgh',orders:guard}));
  const hidden=status(b).match;
  submit(a,m,guard);
  assert.deepEqual(status(b).match,hidden);
  assert.throws(()=>submit(a,m,[{...guard[0],k:'riposte'}]));
  assert.throws(()=>submit(a,m,guard,'different'));
  db.db.close();now+=50000;open(path);
  assert.deepEqual(status(a).match.own,guard);
  assert.equal(status(b).match.miss,0);
  const second=login(b.code);
  assert.throws(()=>login(b.code));assert.throws(()=>status(b));
  assert.deepEqual(status(second).profile.team,other);
  m=submit(second,m,defend).match;
  assert.equal(m.rounds,1);
  assert.equal(submit(a,friend,guard).match.rounds,1);
  assert.throws(()=>submit(a,friend,guard,'obsolete'));
  now=m.deadline;
  assert.equal(status(a).match.miss,1);
  now=status(a).match.deadline;
  const cancel=status(a,match).match;
  assert.equal(cancel.end.winner,3);
  assert.deepEqual(cancel.end.rewards,[{change:0,medals:0},{change:0,medals:0}]);
  api(a,'rematch',{match});m=api(second,'rematch',{match}).match;
  assert.notEqual(m.id,match);assert.equal(m.mode,'friend');
  assert.equal(api(a,'leave',{match:m.id}).match.end.winner,3);
  m=pair(a,second);
  // A disconnect after an actual played round is still a rated loss.
  submit(a,m,guard);m=submit(second,m,defend).match;
  now=m.deadline;
  assert.throws(()=>submit(a,m,guard));
  m=status(a).match;
  now=m.start+1;submit(second,m,defend);
  now=m.deadline;
  const lost=status(a,m.id).match;
  assert.equal(lost.end.winner,1);
  assert.equal(lost.end.rewards[0].change,-12);
  assert.deepEqual(api(a,'leave',{match:m.id}).match.end,lost.end);
  db.db.close();open(path);
  assert.equal(status(a,m.id).profile.rating,988);
  for(let n=0;n<3;n++){
   m=pair(a,second);
   submit(a,m,guard);submit(second,m,defend);
   const end=api(a,'leave',{match:m.id}).match.end;
   if(n===2)assert.equal(end.rewards[0].change,0);
   else assert(end.rewards[0].change<0);
  }
  now+=day;
  m=pair(a,second);
  const raw=db.get('matches',m.id);
  raw.state.round=10;raw.state.field=0;db.save(raw);
  m=status(a).match;
  submit(a,m,guard);
  const draw=submit(second,m,defend).match;
  assert.equal(draw.end.winner,2);
  now+=28*day;
  assert.equal(status(a).profile.rating,1000);
  assert(api(a,'find',{team}).queue);
  now+=5000;
  assert(api(c,'find',{team}).queue);
  assert.equal(status(a).match.mode,'bot');
  api(c,'cancel');
  m=api(a,'ready',{match:status(a).match.id}).match;
  const bot=db.get('matches',m.id);
  assert.deepEqual(bot.bot,T.plan(m.state,1,bot.style,T.rng(bot.seed+m.state.round)));
  submit(a,m,guard);now+=2500;
  m=status(a).match;
  assert.deepEqual(m.last.plans[1],bot.bot);
  assert.equal(api(a,'leave',{match:m.id}).match.end.rewards[0].change,0);
  const account=db.sql('SELECT id FROM profiles').all().map(row=>db.profile(row.id)).find(p=>p.last===m.id);
  account.games=5;db.update(account);
  assert(api(a,'find',{team}).queue);
  assert(api(c,'find',{team}).queue);
  api(c,'cancel');api(a,'cancel');
  assert(api(a,'invite',{team}).queue);
  now+=300001;assert(!status(a).queue);
  // A disconnect between frames can never commit a second strike or reaction.
  const viewer=login(),opponent=login();
  const link=api(viewer,'invite',{team}).queue.invite;
  let sync=ready(viewer,opponent,api(opponent,'join',{team,invite:link}).match.id);
  for(const [stance,attack,kind] of [
   [{a:1,k:'block',t:3},{a:6,k:0,t:3},'block'],
   [{a:0,k:'riposte',t:0},{a:4,k:0,t:0},'riposte']
  ]){
   now=sync.start;submit(viewer,sync,[stance]);
   const result=submit(opponent,sync,[attack]).match;
   const h=result.last,local=T.resolve(h.before,h.plans);
   assert(local.events.some(e=>e.kind===kind));
   assert.deepEqual(local.state,result.state);
   db.db.close();open(path);
   sync=status(viewer).match;
   assert.deepEqual(sync.state,result.state);
   assert.deepEqual(T.resolve(sync.last.before,sync.last.plans).events,local.events);
   assert.deepEqual(status(opponent).match.replay,sync.replay);
  }
  api(viewer,'leave',{match:sync.id});
  // Admission tests for the optional invitation-only forms. Configure each
  // field separately, then compare the shared log after every acknowledged turn.
  db.privateForms=true;
  const holder=login(),attacker=login();
  function trial(field,ids=team){
   const code=api(holder,'invite',{team:ids}).queue.invite;
   const id=api(attacker,'join',{team,invite:code}).match.id;
   const raw=db.get('matches',id);
   assert(raw.state.forms);
   raw.state=T.create([ids,team],{field,forms:true});
   db.save(raw);return ready(holder,attacker,id);
  }
  function step(m,one,two){
   now=m.start;
   submit(holder,m,one);
   const v=submit(attacker,m,two).match;
   const h=status(holder,m.id).match;
   const expected=T.resolve(m.state,[one,two]);
   assert.deepEqual(h.state,v.state);assert.deepEqual(h.state,expected.state);
   assert.deepEqual(h.replay,v.replay);
   for(const [i,t] of h.replay.entries()){
    const last=T.resolve(t.before,t.plans);
    assert.deepEqual(last.state,h.replay[i+1]?.before||h.state);
   }
   return h;
  }
  const stand={a:5,k:'guard',t:5};
  for(let field=0;field<6;field++){
   let s=trial(field);
   s=step(s,[field===5?{a:0,k:'take',t:0}:guard[0]],[{a:6,k:0,t:0}]);
   if(field===4)assert(!s.state.walls[0]);
   if(field===5)assert(s.state.beacon&&s.state.units[1].shield);
   s=step(s,guard,[stand]);
   if(field===5)assert.equal(s.state.units[1].shield,0);
   api(holder,'leave',{match:s.id});
  }
  for(const [first,next] of [[2,3],[1,0],[0,4],[2,1],[5,6]]){
   let s=trial(0,[first,next,14,55]);
   s=step(s,[{a:0,t:4,k:0}],[stand]);
   assert(s.state.units[4].mark);
   s=step(s,[{a:1,t:4,k:0}],[stand]);
   assert.equal(s.state.units[4].mark,null);
   assert.equal(s.state.units[1].rage,1);
   api(holder,'leave',{match:s.id});
  }
  let forms=trial(0);
  for(let i=0;i<2;i++){
   forms=step(forms,[{a:1,k:'block',t:3}],[{a:6,t:3,k:0}]);
   assert.equal(forms.state.units[1].rage,i+1);
  }
  forms=step(forms,[{a:1,k:'block',t:2,form:true}],[{a:6,t:2,k:0}]);
  assert.equal(forms.state.units[1].form,1);
  forms=step(forms,guard,[stand]);assert.equal(forms.state.units[1].form,0);
  api(holder,'leave',{match:forms.id});
  forms=trial(0);
  for(let i=0;i<2;i++){
   forms=step(forms,[{a:1,k:0,t:4}],[{a:4,k:'guard',t:4}]);
   forms=step(forms,[{a:0,k:0,t:4}],[stand]);
  }
  assert.equal(forms.state.units[0].rage,2);
  forms=step(forms,[{a:0,k:0,t:5,form:true}],[stand]);
  assert.equal(forms.state.units[0].form,1);
  forms=step(forms,guard,[stand]);assert.equal(forms.state.units[0].form,0);
  api(holder,'leave',{match:forms.id});
  assert.equal(pair(holder,attacker).state.forms,false);
  api(holder,'leave',{match:status(holder).match.id});
  const x=login(),durations=[draw.end.at-draw.start];
  function earn(){
   const y=login();
   const id=db.sql('SELECT id FROM profiles ORDER BY rowid DESC LIMIT 1').get().id;
   const opponent=db.profile(id);opponent.games=(status(x).profile.level-1)*5;db.update(opponent);
   const paired=pair(x,y),finished=play(x,y,paired);
   durations.push(finished.end.at-paired.start);
  }
  for(let n=0;n<21;n++)earn();
  assert.equal(status(x).profile.medals,20);
  durations.sort((a,b)=>a-b);
  assert.equal(audit(db.db).matchesByMode.public.medianMs,(durations[10]+durations[11])/2);
  now+=day;
  earn();assert(status(x).profile.medals>20);
  const report=audit(db.db);
  assert(report.rounds>100);
  const stats=report.matchesByMode.public;
  assert.equal(stats.timed,23);
  durations.sort((a,b)=>a-b);
  assert.equal(stats.medianMs,durations[11]);
  assert.equal(stats.p95Ms,durations[21]);
  assert.equal(report.matchesByMode.friend.timed,0);
  assert.equal(report.matchesByMode.friend.medianMs,null);
  now+=31*day;
  assert.throws(()=>status(viewer,sync.id));
  assert.deepEqual(status(viewer).profile.history,[]);
  console.log('Private matches, secrets, restart, recovery, timeout, rematch, level, bot, ledger and season OK');
 }finally{db.db.close();rmSync(dir,{recursive:true})}
}

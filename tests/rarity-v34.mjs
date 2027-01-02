import assert from 'node:assert/strict';
import * as T from '../dist/tactics.mjs';
import {ROSTER} from '../dist/data.mjs';
import {sparring,trial,start,snapshot,opponent,restore,lesson} from '../dist/practice.mjs';
import {setup} from '../dist/practice-ui.mjs';
import {begin} from '../dist/series.mjs';

const team=[0,1,2,3],enemy=[45,55,54,33];
const defaults=structuredClone(ROSTER);
for(const h of ROSTER){
 const lineup=[h.id,...team.filter(id=>id!==h.id).slice(0,3)];
 const main=sparring(lineup,{seed:58});
 const test=sparring(lineup,{seed:58,balance:trial});
 assert.deepEqual(main.enemy,test.enemy);
 const b=T.create([lineup,main.enemy],main);
 assert.deepEqual(start(main),b);
 assert.deepEqual(T.create([lineup,main.enemy],test),b);
 for(const [i,state] of [b,start(test)].entries()){
  const u=state.units[0],r=h.rarity/(i?3:1);
  assert.equal(u.hp,Math.round((h.role==='tank'?140:h.role==='support'?106:112)*(1+r*.13)+(h.id%5)*3));
  assert.equal(u.max,u.hp);
  assert.equal(u.atk,Math.round((h.role==='assault'?28:h.role==='control'?24:h.role==='tank'?21:20)*(1+r*.10)+h.id%4));
  assert.equal(u.speed,h.speed);
 }
}
assert.deepEqual(ROSTER,defaults);
const c=sparring(team,{seed:29,enemy,balance:trial,forms:false});
assert.doesNotMatch(setup(sparring(team),false),/Треть бонуса/);
assert.match(setup(c,false,true),/Треть бонуса/);
const before=start(c);
assert(before.units[4].hp<T.hero(before.units[4]).hp);
const plans=[T.plan(before,0,1,T.rng(9)),opponent(c,before)];
const h={before,plans,timeout:[false,false]};
for(const config of [c,begin(c,'style'),begin(c,'field')]){
 const raw=snapshot(config,[h],[],false,false),res=restore(raw);
 assert.deepEqual(res.b,T.resolve(before,plans).state);
 assert.deepEqual(res.config,config);
 assert.equal(restore(raw.replace(trial,'third-v0')),null);
}
assert.deepEqual(start({...lesson(9),balance:trial}),start(lesson(9)));
console.log('Roster reference stats, shared matchmaking, isolated trial, reload, two series and lessons OK');

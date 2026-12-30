import assert from 'node:assert/strict';
import * as M from '../dist/meta.mjs';
import * as X from '../dist/systems.mjs';
import * as UI from '../dist/festival-ui.mjs';
import {ROSTER} from '../dist/data.mjs';

const real=Date.now;
let now=Date.UTC(2026,11,28);
try{
 Date.now=()=>now;
 const s=M.defaults(),cycles=[1,2,3].map(r=>ROSTER.filter(b=>b.rarity===r&&!M.EVENT_EXCLUSIVE.includes(b.id)).map(b=>b.id));
 const history=cycles.map(()=>[]);
 assert.deepEqual(cycles.map(p=>p.length),[4,4,2]);
 for(let day=0;day<800;day++,now+=M.DAY){
  s.gems=1000;
  const offers=M.offers(s);
  for(const [i,o] of offers.entries()){
   assert(!o.claimed);assert(cycles[i].includes(o.b.id));
   history[i].push(o.b.id);
   if(day+1>=cycles[i].length)assert.deepEqual(new Set(history[i].slice(-cycles[i].length)),new Set(cycles[i]));
   assert(M.buyOffer(s,o.b.id));assert(!M.buyOffer(s,o.b.id));
  }
  assert.equal(s.gems,655);
  assert(M.offers(s,now+M.DAY-1).every(o=>o.claimed));
 }
 now=Date.UTC(2026,11,30);
 const old=M.defaults();assert.equal(old.season.table,1);
 old.offers.claimed=[cycles[1].find(id=>id!==M.offers(old)[1].b.id)];
 assert(M.offers(M.normalizeState(old))[1].claimed);
 old.season.xp=4800+240;old.season.tier=2;
 delete old.season.table;delete old.season.pace;
 const current=M.normalizeState(old);
 assert.equal(current.season.table,1);
 assert(M.claimPass(current,10,1));assert(!M.claimPass(current,10,1));
 const previousGems=current.gems;
 now=M.seasonInfo().end;
 M.syncCalendar(current);
 assert.equal(current.season.table,2);assert.equal(current.season.pace,2);
 const mail=current.mail.find(m=>m.id==='season-end-season-1');
 assert.equal(mail.bundle.gems,100+268+470-45);
 assert(M.mailbox(current,mail.id));assert(!M.mailbox(current,mail.id));
 assert.equal(current.gems,previousGems+mail.bundle.gems);
 const legacy=M.defaults();delete legacy.season.table;delete legacy.season.pace;
 const loaded=M.normalizeState(legacy);
 assert.equal(loaded.season.table,1);assert.equal(loaded.season.pace,1);
 M.reward(loaded,{xp:701});assert.equal(loaded.season.xp,701);
 const fresh=M.defaults();
 M.reward(fresh,{xp:199});M.reward(fresh,{xp:10});
 assert.equal(fresh.season.xp,200);
 const saved=M.normalizeState(structuredClone(fresh));M.reward(saved,{xp:1});
 assert.equal(saved.season.xp,201);assert.equal(saved.xp,210);
 assert(UI.passView(saved,0).includes('seasonHelp'));
 now+=M.DAY;
 M.reward(saved,{xp:200});assert.equal(saved.season.xp,401);
 const direct=M.defaults(),steps=M.defaults();
 for(const a of [direct,steps]){
  a.gems=600;
  if(a===steps){assert(M.activatePass(a,1));assert(!M.activatePass(a,1));}
  assert(M.activatePass(a,2));assert.equal(a.gems,0);assert(!M.activatePass(a,2,true));
  a.season.xp=4800+3*240;
  assert.equal(M.claimAllPass(a),120);assert.equal(M.claimAllPass(a),0);
  assert.equal(a.gems,100+164+123);
  assert.equal(M.claimPassBonus(a).gold,900);assert(!M.claimPassBonus(a));
  assert.equal(a.gems,387);
  assert.equal((a.reserve.legend||0)+a.chests.filter(c=>c.type==='legend').length,4);
  assert.equal(M.rollLoot('legend').gems,35);
 }
 const f=M.defaults();f.gems=800;f.xp=240*40;
 assert(X.activateFund(f));assert(!X.activateFund(f,true));
 for(const l of X.FUND_LEVELS){assert(X.claimFund(f,l,true));assert(!X.claimFund(f,l,true));}
 assert.equal(f.gems,2380);
 assert(X.activateEventPass(f));assert(!X.activateEventPass(f,true));f.extra.eventPass.xp=800;
 for(const n of [1.01,NaN,'2',-1,16]){
  assert(!X.claimEventPass(f,n,true));assert(!X.claimTrial(f,n));
 }
 for(let i=1;i<=15;i++){assert(X.claimEventPass(f,i,true));assert(!X.claimEventPass(f,i,true));}
 assert.equal(f.gems,2160);
 const box=M.defaults();M.addChest(box,'scout',13);M.addChest(box,'legend');
 assert(M.startChest(box,box.chests[0].id));
 assert(M.startReserve(box));assert(!M.startReserve(box));
 const run=box.reserveRun;
 assert.equal(run.types.length,8);assert.equal(run.types[0],'legend');assert.equal(box.reserve.scout,2);
 assert.equal(run.readyAt,now+2220000);
 assert(!M.claimReserve(box,run.id));
 now+=M.DAY;
 const back=M.normalizeState(JSON.parse(JSON.stringify(box)));
 assert(!M.claimReserve(back,'other'));
 const result=M.claimReserve(back,run.id,now,()=>.6);
 assert.equal(result.bundle.gold,7*180+1500);
 assert.equal(back.daily.counters.battleChest,8);assert.equal(back.chests.length,4);
 assert.equal(back.gems,255);
 assert(!M.claimReserve(back,run.id));assert(M.startReserve(back));
 now+=M.DAY;
 assert(!M.claimReserve(back,run.id));assert.equal(M.claimReserve(back,back.reserveRun.id).count,2);
 assert(!M.startReserve(back));assert.equal(back.daily.counters.battleChest,2);
 console.log('800 UTC days, migration and mail, passes, XP rounding, ten reserved chests and no duplicate claims OK');
}finally{Date.now=real;}

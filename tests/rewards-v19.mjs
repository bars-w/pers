import assert from 'node:assert/strict';
import * as M from '../dist/meta.mjs';
import * as X from '../dist/systems.mjs';

const realClock=Date.now;
let now=Date.UTC(2027,0,25)-1000;
const reload=s=>M.normalizeState(JSON.parse(JSON.stringify(s)));
try{
 Date.now=()=>now;
 const s=M.defaults(),old=M.eventInfo(),day=M.dateKey(),week=M.weekKey();
 M.addChest(s,'scout',4);
 s.daily.counters={play:3,wins:2,upgrade:1};
 s.weekly.counters={wins:8,play:15};
 s.event.points=700;
 s.extra.eventPass.xp=250;
 s.extra.trial.stage=5;
 s.sky.tour.stars=3;
 s.season.xp=5040;
 assert(M.activatePass(s,2,true));
 assert(X.activateEventPass(s,true));
 // Only unclaimed prizes should move to the mailbox.
 assert(M.quest(s,'play'));
 assert(M.claimWeekly(s,'play'));
 assert(M.claimPass(s,10,1));
 assert(M.claimEvent(s,30));
 assert(X.claimEventPass(s,5,true));
 assert(X.claimTrial(s,3));
 assert(M.eventEntry(s));
 assert.equal(s.tickets,4);
 const direct=structuredClone(s);
 M.claimAllPass(direct);
 M.claimStars(direct);
 M.claimAllQuests(direct);
 // Isolate the same earned season XP in both paths. Quest XP is tested separately.
 direct.season.xp=s.season.xp;
 M.claimPassBonus(direct);
 for(const q of M.EVENT_ROAD)M.claimEvent(direct,q.points);
 for(let i=1;i<=5;i++){
  X.claimTrial(direct,i);
  for(const paid of [true,false])X.claimEventPass(direct,i,paid);
 }
 now+=1000;
 assert.notEqual(old.featured.id,M.eventInfo().featured.id);
 const live=structuredClone(s);
 assert(!X.claimTrial(live,5));
 assert(!X.claimEventPass(live,5));
 assert(!M.claimEvent(live,700));
 assert(!M.claimPass(live,10,2));
 const loaded=reload(s);
 assert.deepEqual(reload(live),loaded);
 assert.equal(loaded.tickets,5);
 assert.equal(loaded.extra.trial.attempts,5);
 const ids=['daily-'+day,'weekly-'+week,'trial-'+day,'road-'+old.id,'circuit-'+old.id,'sky-'+week,'season-end-season-1'];
 assert.deepEqual(loaded.mail.map(m=>m.id).sort(),[...ids,'welcome-v2'].sort());
 assert.deepEqual(loaded.mail.find(m=>m.id==='daily-'+day).bundle,{gold:450,gems:20,xp:75});
 assert.deepEqual(loaded.mail.find(m=>m.id==='road-'+old.id).bundle.beasts,[old.featured.id]);
 let back=loaded;
 for(const id of ids){
  assert(M.mailbox(back,id));
  const once=structuredClone(back);
  assert(!M.mailbox(back,id));
  assert.deepEqual(back,once);
  back=reload(back);
  assert(!M.mailbox(back,id));
 }
 // XP from mailed quests is counted toward the new pass on collection.
 assert.equal(back.season.xp,208);
 assert.equal(back.chests.length,4);
 assert(back.reserve.legend>0);
 assert(back.owned[old.featured.id]);
 assert(!back.owned[M.eventInfo().featured.id]);
 const inventory=a=>({
  ...Object.fromEntries(Object.keys(M.CURRENCY).filter(k=>k!=='tickets').map(k=>[k,a[k]])),
  owned:a.owned,choice:a.extra.choice,keepers:a.extra.keepers,
  wildcards:a.wildcards,reserve:a.reserve,chests:a.chests,
  runes:a.runes.map(({stat,rarity,level})=>[stat,rarity,level])
 });
 assert.deepEqual(inventory(back),inventory(direct));
 assert.equal(reload(direct).mail.length,1);
 assert(M.daily(back));assert(!M.daily(reload(back)));
 assert(M.freeChest(back));assert(!M.freeChest(reload(back)));
 assert.equal(back.reserve.scout,1);
 assert(M.startReserve(back));
 const run=back.reserveRun;
 now+=M.DAY;
 back=reload(back);
 const opened=M.claimReserve(back,run.id);
 assert.equal(opened.count,run.types.length);
 assert(!M.claimReserve(reload(back),run.id));
 assert.equal(back.daily.counters.battleChest,opened.count);
 assert.equal(back.chests.length,4);

 // Pending ads can be cancelled, retried and completed after a midnight reset.
 let finish,stored,fail=false;
 const adapter=new M.PlatformAdapter({rewardedAd:()=>new Promise(resolve=>finish=resolve)},next=>{
  if(fail)throw Error('storage');
  stored=structuredClone(next);
 });
 const ad=M.defaults();
 const first=adapter.rewarded(ad,'ticket');
 assert(!await adapter.rewarded(ad,'ticket'));
 finish(false);assert(!await first);
 assert.equal(ad.daily.adCount,0);assert.equal(ad.tickets,5);
 assert(M.eventEntry(ad));
 ad.daily.adCount=4;
 const pending=adapter.rewarded(ad,'ticket');
 now+=M.DAY;
 finish(true);assert(await pending);
 assert.equal(reload(stored).tickets,6);
 assert.equal(ad.daily.adCount,1);
 fail=true;
 const failed=adapter.rewarded(ad,'gold');
 finish(true);await assert.rejects(failed,/storage/);
 assert.deepEqual(ad,stored);
 fail=false;
 const retry=adapter.rewarded(ad,'gold');
 finish(true);assert(await retry);
 assert.equal(ad.gold,M.defaults().gold+180);
 assert.equal(ad.daily.adCount,2);
 console.log('UTC rollover, 7 reward tracks, full slots, reload, repeat claims and delayed ad grants OK');
}finally{Date.now=realClock;}

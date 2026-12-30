import assert from 'node:assert/strict';
import * as M from '../dist/meta.mjs';
import * as S from '../dist/starlight.mjs';
import * as UI from '../dist/festival-ui.mjs';
import {ROSTER} from '../dist/data.mjs';
import {createBattle} from '../dist/battle.mjs';

const old=M.defaults();delete old.sky;
old.season.xp=480;old.season.paid=[2];old.season.tier=1;
old.owned[0].level=7;old.trophies=275;
const s=M.normalizeState(structuredClone(old));
assert.deepEqual(s.team,old.team);assert.deepEqual(s.owned,old.owned);
assert.equal(s.trophies,275);assert.equal(s.season.tier,1);assert.deepEqual(s.season.paid,[2]);
assert.deepEqual(s.sky.heroes,{});
const team=s.team;
M.forfeit(s,'arena',1);
assert.equal(s.trophies,263);assert.deepEqual(s.sky.heroes,{});
assert.equal(s.gold,old.gold);assert.equal(s.season.xp,480);
assert.equal(s.sky.tour.stars,0);assert.equal(s.history[0].bonusClaimed,true);
M.settle(s,false,'campaign',3);
assert.equal(s.sky.tour.stars,1);
for(const id of team){
 assert.equal(S.hero(s,id).bond,5);
 const before=s.cardBook[id];
 assert(M.claimBond(s,id,5));assert(!M.claimBond(s,id,5));
 assert.equal(s.cardBook[id],before+4);
}
assert.equal(S.hero(s,7).bond,0);assert(!M.claimBond(s,7,5));
assert(!S.equip(s,0,'jade'));assert(!S.equip(s,0,'eclipse'));
M.settle(s,true,'arena',2);M.settle(s,true,'campaign',4);
assert.equal(s.sky.tour.stars,3);
for(let i=0;i<5;i++)M.settle(s,true,'trial',3);
assert.equal(s.sky.tour.stars,3);
assert.equal(S.hero(s,0).bond,75);assert(!S.equip(s,0,'jade'));
assert(M.claimBond(s,0,75));assert(S.equip(s,0,'jade'));assert(!S.equip(s,1,'jade'));
assert(UI.results(s).includes('after-bonds'));
const stats=()=>createBattle(s,'arena',()=>.25).units.slice(0,4).map(({style,...unit})=>unit);
const before=stats();s.gems=S.COST-1;assert(!M.unlockEclipse(s));
s.gems++;assert(M.unlockEclipse(s));assert.equal(s.gems,0);
s.gems=450;assert(!M.unlockEclipse(s));assert.equal(s.gems,450);
assert(S.equip(s,0,'eclipse'));assert.deepEqual(stats(),before);
assert.equal(createBattle(s).units[0].style,'eclipse');
for(const {id} of ROSTER){
 if(!s.owned[id]){assert(!S.equip(s,id,'eclipse'));M.grantBeast(s,id);}
 assert(S.equip(s,id,'eclipse'));
}
const saved=M.normalizeState(JSON.parse(JSON.stringify(s)));
assert.deepEqual(saved.sky,s.sky);
for(let i=0;i<25;i++)S.earnBonds(saved,true,'campaign');
for(const id of team){
 assert.equal(S.hero(saved,id).bond,260);
 for(const n of S.readyBonds(saved,id))assert(M.claimBond(saved,id,n));
 assert.deepEqual(S.readyBonds(saved,id),[]);
}
const batch=structuredClone(s);
const claimed=M.claimAllBonds(batch);
assert.deepEqual(claimed.jade,team.slice(1));assert.equal(claimed.bundle.essence,48);
assert(!M.claimAllBonds(batch));assert.equal(S.pendingBonds(batch).length,0);
for(const id of team){
 assert.equal(S.hero(batch,id).style,'eclipse');
 assert(S.hasStyle(batch,id,'jade'));
}
const broken=M.defaults();broken.sky.heroes[0]={style:'jade',bond:-1,taken:[5,75,260]};
broken.sky.heroes[1]={style:'eclipse',taken:[],bond:600};
broken.sky.tour={day:[M.dateKey()],week:M.weekKey(),stars:777};
const clean=M.normalizeState(broken);
assert.equal(S.hero(clean,0).style,'classic');assert.equal(S.hero(clean,1).style,'classic');
assert.equal(S.hero(clean,1).bond,260);assert.equal(clean.sky.tour.stars,0);

// Earn 15 stars over 5 days. Upgrade after taking the free rewards.
const monday=Date.UTC(2027,0,18,12);
const tour=M.defaults(monday);
for(let i=0;i<5;i++){
 M.syncCalendar(tour,monday+i*M.DAY);
 assert.equal(tour.sky.tour.plays,0);
 assert.equal(S.earnBonds(tour,true,'campaign').stars,1);
 assert.equal(S.earnBonds(tour,true,'event').stars,2);
 assert.equal(S.earnBonds(tour,true,'trial').stars,0);
}
assert.equal(S.unclaimed(tour).length,6);
assert.deepEqual(M.claimStars(tour,monday+4*M.DAY).choice,[1,2]);
assert(!M.claimStars(tour,monday+4*M.DAY));
tour.season.tier=1;tour.season.premium=true;tour.season.xp=120;
assert.equal(S.unclaimed(tour).length,6);
const branch=structuredClone(tour);
const premium=M.claimStars(branch,monday+4*M.DAY);
assert.deepEqual(premium.choice,[2]);assert.equal(premium.keys,2);
assert(!M.claimStars(branch,monday+4*M.DAY));
M.syncCalendar(tour,monday+7*M.DAY);
M.syncCalendar(tour,monday+7*M.DAY);
const mails=tour.mail.filter(m=>m.id.startsWith('sky-'));
assert.equal(mails.length,1);assert.deepEqual(mails[0].bundle,premium);
assert.equal(tour.season.tier,0);assert.equal(tour.sky.tour.stars,0);
assert.equal(S.hero(tour,0).bond,150);
assert(M.mailbox(tour,mails[0].id));assert(!M.mailbox(tour,mails[0].id));
assert.deepEqual(tour.extra.choice,[1,2,2]);

const pass=M.defaults();pass.gems=800;pass.season.xp=4800+240*4;
assert.equal(M.claimAllPass(pass),40);assert(M.activatePass(pass,1));
assert.equal(M.claimAllPass(pass),40);assert(!M.claimPass(pass,3,1.1));
assert.equal(M.passPrice(pass,2),340);assert(M.activatePass(pass,2));
assert.equal(M.claimAllPass(pass),40);assert.equal(M.claimAllPass(pass),0);
assert.equal(M.claimPassBonus(pass).gold,1200);assert(!M.claimPassBonus(pass));
assert.equal(UI.passPage(pass),7);
for(let i=0;i<8;i++)assert.equal(UI.passView(pass,i).match(/data-act="passInfo"/g).length,15);

const account=M.defaults(),paid=M.defaults();
let verified=false,failSave=true,persisted,verifiedCount=0,ack=0;
const sku=S.STYLE_SKU,receipt={sku,id:42};
const bridge=new M.PlatformAdapter({
 purchase:async()=>receipt,
 verifyReceipt:async r=>{verifiedCount++;return verified?r:null;},
 getPendingPurchases:async()=>[receipt,{sku,id:'42'},{id:'u',sku:'unknown'}],
 acknowledgePurchase:async()=>{assert(persisted.sky.eclipse);ack++}
},state=>{if(failSave)throw Error('storage');persisted=structuredClone(state);});
assert(!await bridge.purchase(account,sku));assert.equal(account.sky.eclipse,false);
verified=true;await assert.rejects(bridge.purchase(account,sku),/storage/);
assert.equal(ack,0);assert.deepEqual(account.receipts,[]);assert.equal(account.sky.eclipse,false);
failSave=false;
const first=bridge.purchase(account,sku);
assert(!await bridge.purchase(account,'gems_300'));assert(await first);
assert.equal(verifiedCount,3);assert.equal(account.sky.eclipse,true);
assert.equal(account.gems,220);assert.equal(ack,1);
assert(!await bridge.purchase(account,sku));
assert.equal(await bridge.restore(account),0);assert.equal(account.receipts.length,1);
assert.equal(await bridge.restore(paid),1);assert.equal(paid.purchases[sku],1);
assert.equal(await bridge.restore(paid),0);assert(!M.unlockEclipse(paid));
assert(!M.applyEntitlement(paid,{sku:'gems_300',id:42}));
assert(!M.applyEntitlement(paid,{sku:'gems_300',id:' 42 '}));
assert(!M.applyEntitlement(paid,{sku:'gems_300',id:{}}));
assert(!M.applyEntitlement(paid,{sku:'pass_upgrade',id:'wrong-upgrade'}));
assert(M.applyEntitlement(paid,{sku:'pass_gold',id:'base'}));
assert(!M.applyEntitlement(paid,{sku:'pass_diamond',id:'double'}));
assert(M.applyEntitlement(paid,{sku:'pass_upgrade',id:'upgrade'}));
assert(!await bridge.purchase(M.defaults(),'gems_300')); // receipt belongs to a different SKU
console.log('Save migration, team rewards, 20 costumes, 120 pass prizes, simultaneous UTC resets, receipt verification, persistence and recovery OK');

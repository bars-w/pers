import assert from 'node:assert/strict';
import {ROSTER, getBeast, QUESTS} from '../dist/data.mjs';
import {defaults,upgrade,upgradeSkill,levelCost,chest,daily,quest,purchasePremium,claimPass,settle,PlatformAdapter} from '../dist/meta.mjs';
import {createBattle,current,decide,action,advance,eligible} from '../dist/battle.mjs';
import {makeCreature,animateCreature} from '../dist/creatures.mjs';
assert.equal(ROSTER.length,20);
for (const b of ROSTER){assert.equal(b.skills.length,4);let root=makeCreature(b);animateCreature(root,1);root.updateMatrixWorld(true);root.traverse(m=>assert.ok(m.matrixWorld.elements.every(Number.isFinite), b.name));}
let s=defaults();
assert.equal(s.team.length,4);let initial=s.gold;
assert(upgrade(s,0));assert.equal(s.owned[0].level,2);assert.equal(s.gold,initial-levelCost(1).gold);
assert(upgradeSkill(s,0,0));assert.equal(s.owned[0].ranks[0],2);
assert.equal(upgradeSkill(s,0,3),false);assert(daily(s));assert.equal(daily(s),false);
assert(chest(s,'standard'));assert(chest(s,'premium'));assert(s.gold>=0&&s.gems>=0);
s.gems+=200;assert(purchasePremium(s));assert(!purchasePremium(s));s.season.xp=205;assert(claimPass(s,1,false));assert(!claimPass(s,1,false));assert(claimPass(s,1,true));
s.daily.counters.play=3;assert(quest(s,'play'));assert(!quest(s,'play'));
let wins=0,loses=0,stepsTotal=0;
for(let i=0;i<100;i++){let b=createBattle(defaults(),'campaign'),steps=0;while(b.result===null&&steps++<500){let d=decide(b);assert(d);assert(action(b,d.skill.index,d.target.id));advance(b);assert(b.units.every(u=>u.hp>=0&&u.hp<=u.max&&u.energy>=0&&u.energy<=100));}
 assert(b.result!==null,'battle termination');wins+=Number(b.result);loses+=Number(!b.result);stepsTotal+=steps;}
let previous=s.battles;settle(s,true,'campaign',5);assert.equal(s.battles,previous+1);
const adapter=new PlatformAdapter({purchase:async()=>({}),verifyReceipt:async()=>({id:'test',sku:'gems_300'}),rewardedAd:async()=>true});let gems=s.gems;assert(await adapter.purchase(s,'gems_300'));assert.equal(s.gems,gems+300);assert(!(await adapter.purchase(s,'gems_300')));assert(await adapter.rewarded(s));
console.log(JSON.stringify({roster:ROSTER.length,models:'finite matrices',simulations:100,wins,loses,averageTurns:stepsTotal/100,economy:'OK',paymentAdapter:'duplicate rejected'}));

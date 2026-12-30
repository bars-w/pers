import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {ROSTER,ROLES,RARITIES,ELEMENTS,LAUNCH_IDS,getBeast} from '../dist/data.mjs';
import {collection} from '../dist/sakura.mjs';
import {createBattle} from '../dist/battle.mjs';
import * as M from '../dist/meta.mjs';
import * as X from '../dist/systems.mjs';
import {periodFor} from '../dist/cast.mjs';
import {makeCreature,animateCreature,T} from '../dist/creatures.mjs';
import {partners,spar} from '../dist/duel.mjs';
import shadows from '../dist/art/costume-shading.mjs';

assert.equal(new Set(LAUNCH_IDS).size,20);
assert.equal(ROSTER.length,20);
assert.equal(new Set(ROSTER.map(b=>b.species)).size,19);
for(const role of Object.keys(ROLES))assert.equal(ROSTER.filter(b=>b.role===role).length,5);
assert.deepEqual(RARITIES.map((_,i)=>ROSTER.filter(b=>b.rarity===i).length),[8,4,4,4]);
const fresh=M.defaults();
assert.equal(Object.keys(fresh.owned).length,8);
assert(collection(fresh).includes('8/20'));
for(const role of Object.keys(ROLES))for(const element of ['all',...ELEMENTS.map(e=>e.id)]){
 const html=collection(fresh,'all',element,role);
 const ids=Array.from(html.matchAll(/data-act="detail" data-id="(\d+)"/g),v=>+v[1]);
 assert.deepEqual(ids,ROSTER.filter(b=>b.role===role&&(element==='all'||b.element===element)).map(b=>b.id));
 if(!ids.length)assert(html.includes('clearFilters'));
}
const old=M.defaults(),now=Date.now();
old.team=[8,1,18,3];old.gold=12345;old.xp=987;
for(const id of [8,18,52]){
 old.owned[id]={...structuredClone(old.owned[0]),level:11,stars:3,shards:51,talents:[1,0,null]};
 old.cardBook[id]=92;
}
old.owned[8].sockets[0]=true;
const rune=M.createRune(old,{stat:'atk',rarity:3});old.owned[8].runes[0]=rune.id;
old.cardBook[53]=13;
old.extra.expeditions=[{route:'grove',id:'trip',beast:52,end:now},{route:'grove',id:'active',beast:4,end:now+1234}];
const migrated=M.normalizeState(structuredClone(old),now);
assert.equal(migrated.gold,old.gold);assert.equal(migrated.xp,old.xp);
assert.equal(migrated.team[1],1);assert.equal(migrated.team[3],3);
assert.equal(new Set(migrated.team).size,4);
assert(migrated.team.every(i=>getBeast(i)&&migrated.owned[i]&&i!==4));
assert.deepEqual(migrated.rosterArchive.team,old.team);
assert.deepEqual(migrated.rosterArchive.owned[8],old.owned[8]);
assert.equal(migrated.rosterArchive.cardBook[53],13);
assert.equal(migrated.owned[8],undefined);assert.equal(migrated.cardBook[52],undefined);
assert(!M.runeOwner(migrated,rune.id));assert(migrated.runes.some(r=>r.id===rune.id));
assert(X.claimExpedition(migrated,'trip',now));assert(!X.claimExpedition(migrated,'trip',now));
const again=M.normalizeState(JSON.parse(JSON.stringify(migrated)),now);
assert.deepEqual(again.rosterArchive,migrated.rosterArchive);assert.deepEqual(again.team,migrated.team);
assert(!M.grantCards(again,8,121));assert(!M.grantBeast(again,18));
const sunset={...old,team:[8,9,10,11],extra:{},owned:Object.fromEntries([8,9,10,11].map(id=>[id,old.owned[8]]))};
const renewed=M.normalizeState(sunset);
assert.equal(new Set(renewed.team).size,4);assert(renewed.team.every(id=>getBeast(id)&&renewed.owned[id]));
assert.equal(renewed.gold,old.gold);
for(const b of ROSTER)if(!fresh.owned[b.id])M.grantBeast(fresh,b.id);
for(const e of ELEMENTS){
 const n=M.collectionCount(fresh,e.id);
 assert(n===2||n===3);
 assert.equal(M.collectionSteps(e.id).at(-1),n);
 for(const step of M.collectionSteps(e.id)){
  assert(M.claimCollection(fresh,e.id,step));assert(!M.claimCollection(fresh,e.id,step));
 }
 assert(!M.claimCollection(fresh,e.id,n+1));
}
const active=id=>getBeast(id)&&!M.EVENT_EXCLUSIVE.includes(+id);
const weeks=new Set();
for(let i=0;i<100;i++){
 const rng=()=>i/100;
 for(const type of Object.keys(M.CHESTS))assert(Object.keys(M.rollLoot(type,rng).cards).every(active));
 const b=M.eventInfo(Date.UTC(2027,0,1)+i*7*M.DAY).featured;weeks.add(b.id);
 fresh.stage=i+1;
 const enemy=createBattle(fresh,['campaign','event','arena','trial'][i%4],rng).units.slice(4);
 assert.equal(new Set(enemy.map(u=>u.b.id)).size,4);
 assert(enemy.every(u=>getBeast(u.b.id)));
}
assert.deepEqual([...weeks].sort(),[54,55]);assert(M.offers(fresh).every(o=>active(o.b.id)));
const worker=readFileSync(new URL('../dist/sw.js',import.meta.url),'utf8');
for(const m of worker.matchAll(/art\/(faces|rigframes)\/(\d+)/g))assert(getBeast(m[2])||m[1]==='faces'&&+m[2]>=56);
const actors=new Map();
for(const b of ROSTER){
 assert(worker.includes('./art/faces/'+b.id+'.webp'));
 for(const suffix of ['','-1','-2','-idle'])assert(worker.includes('./art/rigframes/'+b.id+suffix+'.webp'));
 const obj=makeCreature(b,{lod:0}),rig=obj.userData.rig;
 actors.set(b.id,obj);
 let count=0;obj.traverse(o=>{if(o.name==='cel')count+=o.geometry.attributes.position.count});
 assert.equal(count,atob(shadows[b.id][1]).length);
 const pose=t=>{
  animateCreature(obj,t,{pose:'idle',loop:true});
  obj.updateMatrixWorld(true);
  for(const foot of rig.feet)assert(Math.abs(foot.localToWorld(new T.Vector3(0,-.115,0)).y)<.00001,b.name);
  return [rig.head,...rig.wings,...rig.tails,...rig.hands,...rig.eyes].flatMap(o=>o.matrixWorld.elements.slice());
 };
 const start=pose(0),end=pose(periodFor(b.id));
 assert(start.every((v,i)=>Math.abs(v-end[i])<1e-5),b.name+' idle');
}
for(const b of ROSTER)for(let skill=0;skill<4;skill++){
 const duo=[actors.get(b.id),actors.get(partners[b.id])];
 for(const p of [0,.205,.47,.697,1]){
  const state=spar(...duo,b,skill,p,p*2.4);
  if(b.role==='assault'&&skill===0&&p===.47)assert(state.point.distanceTo(state.target)<.06,b.name+' missed the shield');
  assert([...state.point.toArray(),...state.target.toArray()].every(Number.isFinite));
 }
}
const folder=new URL('../design/build-v14/models/',import.meta.url);
const exported=new Set();
for(const file of readdirSync(folder).filter(f=>f.endsWith('.glb'))){
 const buf=readFileSync(new URL(file,folder));
 assert.equal(buf.toString('ascii',0,4),'glTF');assert.equal(buf.readUInt32LE(8),buf.length);
 const json=JSON.parse(buf.toString('utf8',20,20+buf.readUInt32LE(12)));
 assert.equal(json.animations.length,11);assert(json.animations.every(a=>a.channels.length>0));
 assert.equal(new Set(json.animations.map(a=>a.name)).size,11);
 assert(json.skins[0].joints.length>50);assert(!json.buffers[0].uri);
 exported.add(json.scenes[0].name);
}
assert.deepEqual(exported,new Set(ROSTER.map(b=>b.name)));
console.log('20 heroes, 220 GLB clips, 80 skill pairs, archived saves and active pools verified');

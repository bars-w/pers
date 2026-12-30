import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {ROSTER} from '../dist/data.mjs';
import * as M from '../dist/meta.mjs';
import * as X from '../dist/systems.mjs';
import * as V from '../dist/systems-ui.mjs';
import * as F from '../dist/festival-ui.mjs';
import shadows from '../dist/art/costume-shading.mjs';
import loaded,{lightHeroes} from '../dist/lighting.mjs';
const root=new URL('../dist/',import.meta.url);
const sw=readFileSync(new URL('sw.js',root),'utf8');
const files=JSON.parse(sw.match(/const FILES=(\[[\s\S]*?\]);/)[1]);
const shell=JSON.parse(sw.match(/const SHELL=(\[[\s\S]*?\]);/)[1].replaceAll("'",'"'));
assert.equal(new Set(files).size,files.length);
assert(shell.every(f=>files.includes(f)&&!/three|rigframes|shade|arena|stances|wardrobe|costume/.test(f)));
assert(shell.reduce((n,f)=>n+statSync(new URL(f,root)).size,0)+Buffer.byteLength(sw)<1e6);
assert.equal(loaded.length,0);
await lightHeroes([3,3,14]);
assert.deepEqual(Object.keys(loaded),['3','14']);
await lightHeroes([1,2],()=>false);
assert.deepEqual(Object.keys(loaded),['3','14']);
await lightHeroes(ROSTER.map(b=>b.id));
for(const {id} of ROSTER){
 assert.deepEqual(loaded[id],shadows[id]);
 assert.equal(loaded[id].length,4);
 assert(files.includes('./art/shade/'+id+'.mjs'));
}
const s=M.defaults(),lot=M.MARKETS.find(q=>q.id==='daily_sakura');
assert(F.marketOffer(s,lot.id).body.includes('95'));
let before=s.gems,keys=s.keys;
assert(M.buyMarket(s,lot.id));assert.equal(s.gems,before-95);assert.equal(s.keys,keys+4);
assert.equal(s.chests.at(-1).type,'royal');
const saved=M.normalizeState(JSON.parse(JSON.stringify(s)));
assert.equal(M.marketStock(saved,lot),0);assert(!M.buyMarket(saved,lot.id));
assert.equal(saved.gems,s.gems);assert.equal(saved.keys,s.keys);
saved.daily.date='2001-01-01';assert.equal(M.marketStock(saved,lot),1);
saved.gems=94;assert(!M.buyMarket(saved,lot.id));assert.equal(saved.gems,94);
saved.gems=95;
M.addChest(saved,'scout',M.chestCapacity(saved));
const reserve=saved.reserve.royal||0;
assert(M.buyMarket(saved,lot.id));assert.equal(saved.reserve.royal,reserve+1);
for(const {id} of X.BUILDINGS){
 const fresh=M.defaults();
 assert(V.valley(fresh).includes('data-id="'+id+'"'));
 assert(V.placeInfo(fresh,id).body.includes('data-system="building"'));
 assert(X.improveBuilding(fresh,id));assert(!X.improveBuilding(fresh,id));
 assert.equal(fresh.extra.sanctuary.buildings[id],1);
}
assert.equal(F.storefront(s).match(/data-act="viewLot"/g).length,4);
assert.equal(F.storefront(s,'heroes').match(/data-act="heroOffer"/g).length,3);
console.log('v17 shell, lighting, shop limits, reserve, save reload and valley progression OK');
let calls=0;
const sdk=new M.PlatformAdapter({
 purchase(){throw Error('catalog must never open checkout')},
 verifyReceipt(){throw Error('no local receipt')},
 getCatalog(ids){
  assert(ids.includes('starter_bundle'));calls++;
  return [{sku:'gems_300',formattedPrice:' 249 ₽ '},{sku:'unknown',formattedPrice:'100'},
    {sku:'growth_bundle',formattedPrice:123},{sku:'starter_bundle',formattedPrice:''}];
 }
});
const quotes=await Promise.all([sdk.catalog(1000),sdk.catalog(1001)]);
assert.deepEqual([...quotes[0]],[['gems_300','249 ₽']]);assert.equal(calls,1);
await sdk.catalog(300000);assert.equal(calls,1);
await sdk.catalog(301001);assert.equal(calls,2);
assert.equal((await new M.PlatformAdapter().catalog()).size,0);
console.log('Platform quote lookup, SKU filter, concurrency, expiry and standalone fallback OK');

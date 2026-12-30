import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {defaults,effectiveStats,upgrade,normalizeState} from '../dist/meta.mjs';
import {home,collection} from '../dist/sakura.mjs';
import {beastDetail} from '../dist/meta-ui.mjs';
import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';
import {ROSTER} from '../dist/data.mjs';

const file=path=>new URL('../dist/'+path,import.meta.url);
const html=readFileSync(file('index.html'),'utf8');
const dock=html.match(/<nav class="rail"[\s\S]*?<\/nav>/)[0];
assert.deepEqual([...dock.matchAll(/data-nav="(\w+)"/g)].map(m=>m[1]),
 ['shop','collection','home','team','sanctuary']);
const worker=readFileSync(file('sw.js'),'utf8');
for(const m of worker.matchAll(/"\.\/([^"]+)"/g))assert(statSync(file(m[1])).isFile(),m[1]);
const save=defaults();
const city=home(save);
assert.equal(city.match(/class="coffer /g).length,4);
for(const mode of ['campaign','arena'])assert(city.includes('data-mode="'+mode+'"'));
for(const status of ['all','owned','locked']){
 const found=[];
 let page=0,more;
 do{
  const html=collection(save,status,'all','all',page);
  const section=page?html.split('class="book-reserve"')[1]:html;
  const ids=Array.from(section.matchAll(/data-act="detail" data-id="(\d+)"/g),m=>Number(m[1]));
  assert(ids.length<=(page===0&&status==='all'?13:9));
  found.push(...ids);
  more=html.includes('aria-label="Дальше" >');
  assert(++page<=3);
 }while(more);
 const expected=ROSTER.filter(b=>status==='all'||!!save.owned[b.id]===(status==='owned'));
 assert.deepEqual(found.sort((a,b)=>a-b),expected.map(b=>b.id));
}
for(const id of save.team){
 const b=ROSTER[id],root=makeCreature(b),rig=root.userData.rig;
 assert(worker.includes('./art/rigframes/'+id+'-idle.webp'));
 for(const time of [0,.5,1.3,2.1]) {
  animateCreature(root,time,{pose:'idle',active:true});
  root.updateMatrixWorld(true);
  for(const foot of rig.feet){
   const sole=foot.localToWorld(new T.Vector3(0,-.115,0));
   assert(Math.abs(sole.y)<1e-5,b.name+' foot drift');
  }
 }
 const s=normalizeState(JSON.parse(JSON.stringify(save)));
 const before=JSON.stringify(s);
 const preview=beastDetail(s,b);
 assert.equal(JSON.stringify(s),before);
 assert(upgrade(s,id));
 const after=effectiveStats(s,id);
 for(const value of [after.hp,after.atk])assert(preview.includes('→ '+value+'</b>'));
 assert(beastDetail(s,b).includes(b.skills[2].name));
 s.owned[id].level=15;
 assert(!beastDetail(s,b).includes('next-level'));
}
console.log('Dawn: dock, offline assets, collection filters, stances and upgrade preview OK');

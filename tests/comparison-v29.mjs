import assert from 'node:assert/strict';
import {schedule,compare} from '../scripts/player-study.mjs';
function synthetic(rows){
 rows.forEach((r,i)=>{
  r.device='test';r.consent=true;r.choice=i<60?'beast':i<80?'castle':'neither';
  for(const g of [r.beast,r.castle])Object.assign(g,{version:'test',training:120,play:300,wait:2,opponent:'human',progress:'new'});
 });
 return rows;
}
assert(!compare(synthetic(schedule('pilot',6,6))).threshold);
const rows=synthetic(schedule('main',49,51));
assert(compare(rows).threshold);
rows[0].castle.opponent='bot';
assert.equal(compare(rows).humanOnly.n,99);
assert.equal(compare(rows).groups.all.neither,20);
rows[0].beast.play=200;
assert(!compare(rows).threshold);
rows[1].consent=false;
assert.throws(()=>compare(rows));
assert.throws(()=>compare(schedule('pilot',6,6)));
assert.throws(()=>schedule('main',30,20));

// Local, read-only audit. No tokens, invite links or account IDs in the report.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
import {resolve,VERSION} from '../dist/tactics.mjs';
import {RATING_START} from '../server/rating.mjs';

export function audit(db){
 const report={version:VERSION,matches:0,rounds:0,accounts:0,levels:{},matchesByMode:{}};
 const durations=new Map();
 const rewards=db.prepare('SELECT * FROM ledger WHERE match=? AND account=?');
 for(const row of db.prepare('SELECT data FROM matches WHERE closed>0').iterate()){
  const m=JSON.parse(row.data);
  const group=report.matchesByMode[m.state.event?m.state.event+'-'+m.mode:m.mode]??={matched:0,completed:0,abandoned:0,cancelled:0,rematchRequests:0,mutualRematches:0};
  report.matches++;group.matched++;
  group.rematchRequests+=m.rematch.length;
  if(m.rematch.length===2)group.mutualRematches++;
  if(!durations.has(group))durations.set(group,[]);
  if(m.end.winner===3)group.cancelled++;
  else if(m.end.reason==='Итог'){
   group.completed++;
   // Start at mutual readiness. Queuing and abandoned games would skew
   // the phone test. Older records may lack the first-round timestamp.
   if(Number.isSafeInteger(m.started)&&m.started<=m.end.at)
    durations.get(group).push(m.end.at-m.started);
  }else group.abandoned++;
  let current=m.history[0]?.before??m.state;
  if(current.version!==VERSION)throw Error('Use the matching version of the simulation');
  for(const h of m.history){
   assert.deepEqual(current,h.before);
   current=resolve(current,h.plans,{timeout:h.timeout}).state;
   report.rounds++;
  }
  assert.deepEqual(current,m.state);
  if(m.end.reason==='Итог')assert.equal(current.winner,m.end.winner);
  let net=0;
  for(const [side,id] of m.ids.entries())if(id){
   const record=rewards.get(m.id,id);
   assert(record);
   const {change,medals}=m.end.rewards[side];
   assert.equal(record.delta,change);assert.equal(record.medals,medals);
   if(m.mode!=='public'||!record.rated)assert.equal(change,0);
   if(m.state.event||m.mode==='friend'||m.end.reason!=='Итог')assert.equal(medals,0);
   net+=change;
   if(m.state.event||m.mode==='friend')continue;
   const level=report.levels[m.levels[side]]??={entries:0,bots:0,totalWaitMs:0};
   level.entries++;level.totalWaitMs+=m.wait[side];
   if(m.mode==='bot')level.bots++;
  }
  assert.equal(net,0);
 }
 for(const [group,values] of durations){
  values.sort((a,b)=>a-b);
  const n=group.timed=values.length;
  group.medianMs=n?(values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2:null;
  group.p95Ms=n?values[Math.ceil(.95*n)-1]:null;
 }
 const totals=db.prepare('SELECT sum(medals) AS medals,sum(CASE WHEN season=? THEN delta ELSE 0 END) AS delta FROM ledger WHERE account=?');
 for(const row of db.prepare('SELECT data FROM profiles').iterate()){
  const p=JSON.parse(row.data),t=totals.get(p.season,p.id);
  assert.equal(p.medals,t.medals??0);assert.equal(p.rating,RATING_START+(t.delta??0));
  report.accounts++;
 }
 assert.equal(db.prepare('SELECT 1 FROM ledger GROUP BY account, CAST(at/86400000 AS INTEGER) HAVING sum(medals)>20 LIMIT 1').get(),undefined);
 return report;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const db=new DatabaseSync(process.argv[2]||'.arena/arena.sqlite',{readOnly:true});
 try{db.exec('BEGIN');console.log(JSON.stringify(audit(db),null,2))}
 finally{db.close()}
}

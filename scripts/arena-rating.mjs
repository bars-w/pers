// Offline v24.2 experiment. Read a consented test database, never persist or
// expose individual ratings. Only the aggregate report leaves this process.
import {RATING_START,PAIR_LIMIT,ratingDelta,unplayedLoss} from '../server/rating.mjs';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
const day=86400000;
function account(){
 return {rating:RATING_START,played:0,rivals:new Set(),inactiveOpponents:new Set()};
}
function distribution(players){
 let calibrated=0,review=0,min=null,max=null;
 for(const p of players.values()){
  if(p.played>=5&&p.rivals.size>=3)calibrated++;
  if(p.inactiveOpponents.size>=3)review++;
  min=Math.min(min??p.rating,p.rating);
  max=Math.max(max??p.rating,p.rating);
 }
 return {players:players.size,calibrated,review,min,max};
}

// The pilot uses 24-point Elo, capped at three meetings per rolling day.
// In this trial, discard forfeits where the losing side never issued an
// order. Keep genuine losses after a disconnect and score draws normally.
export function simulate(records,season){
 const players=new Map(),pairs=new Map();
 const report={matches:0,bot:0,friend:0,cancelled:0,noOrders:0,repeat:0,
  rated:0,draws:0,surrenders:0,timeouts:0,pointsTransferred:0,oneWayPairs:0};
 for(const m of records){
  if(m.state?.event)continue;
  const {winner,reason,at}=m.end;
  if(![0,1,2,3].includes(winner)||!Number.isSafeInteger(at))throw Error('Invalid result');
  // Keep the 24-hour pair cap across rollover, but reset Elo, calibration
  // and all report counters. A prior match only seeds the time window.
  const prior=season!==undefined&&m.season!==season;
  if(!prior)report.matches++;
  if(m.mode==='bot'||m.mode==='friend'){
   if(!prior)report[m.mode]++;
   continue;
  }
  if(m.mode!=='public'||!m.ids[0]||!m.ids[1]||m.ids[0]===m.ids[1])throw Error('Invalid pairing');
  if(winner===3){
   if(!prior)report.cancelled++;
   continue;
  }
  const forfeit=reason==='Выход'||reason==='Два пропуска';
  if(forfeit?winner===2:reason!=='Итог')throw Error('Invalid outcome');
  if(!prior)for(const id of m.ids)if(!players.has(id))players.set(id,account());
  if(unplayedLoss(m)){
   if(!prior){
    players.get(m.ids[winner]).inactiveOpponents.add(m.ids[1-winner]);
    report.noOrders++;
   }
   continue;
  }
  const key=JSON.stringify([...m.ids].sort());
  const pair=pairs.get(key)??{recent:[],review:false};
  pairs.set(key,pair);
  pair.recent=pair.recent.filter(x=>x.at>at-day);
  const win=winner===2?null:m.ids[winner];
  pair.recent.push({at,win});
  if(pair.recent.length>PAIR_LIMIT){
   pair.recent.shift();
   if(!prior)report.repeat++;
   continue;
  }
  if(prior)continue;
  if(!pair.review&&win&&pair.recent.length===PAIR_LIMIT&&pair.recent.every(x=>x.win===win)){
   pair.review=true;report.oneWayPairs++;
  }
  const [a,b]=m.ids.map(id=>players.get(id));
  const delta=ratingDelta(a.rating,b.rating,winner);
  a.rating+=delta;b.rating-=delta;
  a.played++;b.played++;
  a.rivals.add(m.ids[1]);b.rivals.add(m.ids[0]);
  report.rated++;report.pointsTransferred+=Math.abs(delta);
  if(winner===2)report.draws++;
  if(reason==='Выход')report.surrenders++;
  if(reason==='Два пропуска')report.timeouts++;
 }
 return {...report,...distribution(players)};
}

// Ledger order survives rematch requests, which replace the match row. Use
// the season assigned at match start, even for games ending after rollover.
export function studySeason(db,season){
 if(!Number.isSafeInteger(season)||season<0)throw Error('Expected a non-negative season number');
 const rows=db.prepare(`SELECT m.data, l.n, l.season FROM
  (SELECT match, season, min(rowid) AS seq, count(*) AS n FROM ledger
   WHERE season=? OR (season=? AND at>?) GROUP BY match,season) l
  LEFT JOIN matches m ON m.id=l.match ORDER BY l.seq`);
 function* read(){
  for(const row of rows.iterate(season,season-1,season*28*day-day)){
   if(!row.data)throw Error('Incomplete season: a replay has expired');
   const m=JSON.parse(row.data);
   if(m.season!==row.season||!m.end||row.n!==(m.mode==='bot'?1:2))throw Error('Incomplete season ledger');
   yield m;
  }
 }
 return {season,...simulate(read(),season)};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [, ,file,season]=process.argv;
 if(!file||!/^\d+$/.test(season))throw Error('Usage: node scripts/arena-rating.mjs TEST.sqlite SEASON');
 const db=new DatabaseSync(file,{readOnly:true});
 try{console.log(JSON.stringify(studySeason(db,Number(season)),null,2))}
 finally{db.close()}
}

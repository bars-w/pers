import {DatabaseSync} from 'node:sqlite';
// Aggregate by queue. Never emit account IDs, invitation codes or orders.
export function eventReport(db,from,until){
 const groups=new Map();
 for(const row of db.prepare('SELECT data FROM matches WHERE closed>0 AND closed>=? AND closed<?').iterate(from,until)){
  const m=JSON.parse(row.data);
  if(m.mode==='friend')continue;
  const key=m.state.event||'standard';
  if(!groups.has(key))groups.set(key,{wait:[],participants:new Map(),bot:0,finished:0});
  const g=groups.get(key);
  for(const [side,id] of m.ids.entries()){
   if(!id)continue;
   g.wait.push(m.wait[side]);g.bot+=Number(m.mode==='bot');
   if(m.end.reason==='Итог'){
    g.finished++;g.participants.set(id,1+(g.participants.get(id)||0));
   }
  }
 }
 const report={};
 for(const [key,g] of groups){
  g.wait.sort((a,b)=>a-b);
  const n=g.wait.length,repeated=[...g.participants.values()].filter(v=>v>=2).length;
  report[key]={entries:n,bot:g.bot,finished:g.finished,players:g.participants.size,repeated,
   medianWaitMs:(g.wait[Math.floor((n-1)/2)]+g.wait[Math.floor(n/2)])/2,p95WaitMs:g.wait[Math.ceil(.95*n)-1]};
 }
 return report;
}
if(import.meta.main){
 const db=new DatabaseSync(process.argv[2],{readOnly:true}),now=Date.now();
 try{console.log(JSON.stringify(eventReport(db,now-7*86400000,now),null,2))}finally{db.close()}
}

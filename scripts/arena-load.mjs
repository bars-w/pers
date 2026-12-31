// Synthetic, in-memory status benchmark. No sockets or real player data.
// Pass a second module path to compare an earlier server on the same host.
import {pathToFileURL} from 'node:url';
import {Matches} from '../server/matches.mjs';
import * as T from '../dist/tactics.mjs';
function benchmark(DB,wire){
 let now=8640000000;
 const arena=new DB(':memory:',{clock:()=>now});
 const team=[0,1,2,3],ids=[];
 const login=()=>{
  const token=arena.login({}).token;
  const id=arena.sql('SELECT id FROM profiles ORDER BY rowid DESC LIMIT 1').get().id;
  const p=arena.profile(id);p.team=team;
  return {token,p};
 };
 for(let i=0;i<96;i++){
  const a=login(),b=login(),m=arena.pair(a.p,b.p,'public');
  m.ready=[true,true];m.state=T.create([team,team],{field:0});
  arena.begin(m);
  for(let turn=0;turn<8;turn++){
   const plans=[[{a:0,k:'guard',t:0}],[{a:4,k:'guard',t:4}]];
   m.history.push({before:m.state,plans,timeout:[false,false]});m.state=T.resolve(m.state,plans).state;
  }
  arena.save(m);ids.push([a.token,m.id]);
 }
 let total=0;const times=[];
 const revisions=new Map();
 for(let i=0;i<320;i++){
  const [token,match]=ids[i%ids.length];
  const start=performance.now(),res=arena.request(token,{cmd:'status',match,seen:8,wire,revision:revisions.get(match)});
  const size=Buffer.byteLength(JSON.stringify(res));
  if(res.match)revisions.set(match,res.match.revision);
  if(i>=ids.length){times.push(performance.now()-start);total+=size}
 }
 times.sort((a,b)=>a-b);
 console.log({wire,matches:ids.length,samples:times.length,p50:times[times.length/2],p95:times[Math.floor(.95*times.length)],avgBytes:total/times.length});
 arena.db.close();
}
const previous=process.argv[2]?(await import(pathToFileURL(process.argv[2]))).Matches:Matches;
benchmark(previous,1);
benchmark(Matches,2);

// Run from the repository root with Node 24. No network or production data.
import assert from 'node:assert/strict';
import * as T from '../dist/tactics.mjs';
import {ROSTER} from '../dist/data.mjs';
const teams=[[0,1,2,3],[4,7,5,6],[0,4,14,28],[2,5,40,51],[3,6,17,22],[1,7,20,36],[45,55,54,33]];
assert.deepEqual(new Set(teams.flat()),new Set(ROSTER.map(h=>h.id)));
const N=2000;
function game(team,field,seed,styles,forms=false){
 const r=T.rng(seed);
 for(let i=0;i<8;i++)r();
 const lead=+(r()<.5),history=[],used=new Set();
 let b=T.create([team,team],{field,lead,forms});
 while(b.winner===null){
  const pair=styles.map((s,i)=>T.plan(b,i,s,r));
  const result=T.resolve(b,pair);
  for(const e of result.events){
   if(e.kind==='act'){
    const order=pair.flat().find(o=>o.a===e.a);
    used.add(order.k);
   }
   if(e.kind==='combo')used.add(e.msg);
  }
  history.push(pair);b=result.state;
 }
 return {field,seed,lead,styles,opening:history.slice(0,2),rounds:history.length,winner:b.winner,used:[...used]};
}
const sample=()=>({games:0,left:0,priority:0,draws:0,limit:0});
function add(x,g){
 x.games++;x.left+=g.winner===2?.5:+(g.winner===0);
 x.priority+=g.winner===2?.5:+(g.winner===g.lead);
 x.draws+=+(g.winner===2);x.limit+=+(g.rounds===10);
}
const compositions=teams.map(team=>({team,...sample()})),arenas=[];
const uses={},lengths=[];
for(let field=0;field<T.fields.length;field++){
 const x={field,...sample()},openings=new Map();
 for(let i=0;i<N;i++){
  const n=i%teams.length,s=Math.floor(i/teams.length)%4;
  const g=game(teams[n],field,415023+i,[s,s]);
  add(x,g);add(compositions[n],g);lengths.push(g.rounds);
  const opening=JSON.stringify(g.opening[0][0].slice().sort((a,b)=>a.a-b.a));
  openings.set(opening,1+(openings.get(opening)||0));
  for(const k of g.used)uses[k]=(uses[k]||0)+1;
 }
 arenas.push({...x,openings:openings.size,mostCommon:Math.max(...openings.values())});
}
const series=[0,1].map(s=>Array.from({length:10},(_,i)=>game(teams[0],s?i%6:0,97116+i,[0,s?2:i%4],true)));
const report={version:T.VERSION,perField:N,arenas,compositions,median:lengths.sort((a,b)=>a-b)[lengths.length/2],uses,series};
console.log(JSON.stringify(report,null,1));

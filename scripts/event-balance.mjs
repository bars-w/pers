import * as T from '../dist/tactics.mjs';
import assert from 'node:assert/strict';
const report={};
for(const event of ['relay','captain']){
 const results={played:0,rounds:0,first:0,lead:0,draws:0,limit:0,objective:0};
 for(let i=0;i<1000;i++){
  const seed=320000+i,r=T.rng(seed);
  const team=T.botTeam([0,1,2,3],r);
  const lead=i%2,style=Math.floor(i/2)%4;
  let b=T.create([team,team],{lead,event});
  while(b.winner===null){
   const plans=[0,1].map(side=>T.plan(b,side,style,r));
   assert(plans.every((orders,side)=>T.valid(b,side,orders)));
   b=T.resolve(b,plans).state;
   results.rounds++;
  }
  results.played++;
  results.first+=b.winner===2?.5:Number(!b.winner);
  results.lead+=b.winner===2?.5:Number(b.winner===lead);
  results.draws+=Number(b.winner===2);
  results.limit+=Number(b.round===10);
  results.objective+=Number(event==='relay'?Math.max(...b.captures)>=3:!b.units[0].hp||!b.units[4].hp);
 }
 report[event]=results;
}
console.log(JSON.stringify(report,null,2));

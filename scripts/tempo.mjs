// Pair each historical match with a side swap. Keep the RNG sequence
// attached to the original player, including the shared v21 draw order.
import {readFileSync} from 'node:fs';
const trial=process.argv.includes('--trial');
const source=new URL('../dist/tactics.mjs',import.meta.url);
async function experiment(){
 const code=readFileSync(source,'utf8');
 const marker='const gain=Math.min(v.max-v.hp,n);';
 assert.equal(code.split(marker).length,2);
 // Sandbox module, never writes to the game or changes the live server.
 const modified=code.replace("'./data.mjs'",JSON.stringify(new URL('./data.mjs',source).href))
  .replace(marker,'const gain=Math.min(v.max-v.hp,Math.round(n*(1-Math.max(0,r-6)*0.15)));');
 return import('data:text/javascript;base64,'+Buffer.from(modified).toString('base64'));
}
const T=trial?await experiment():await import(source);
import assert from 'node:assert/strict';
const teams=[[0,1,2,3],[4,7,5,6],[0,4,14,28],[2,5,40,51],[3,6,17,22],[1,7,20,36],[45,55,54,33]];
const groups={};
function record(key,g){
 const x=groups[key]??={games:0,rounds:Array(10).fill(0),pointsLeft:0,pointsLead:0,decisions:0,draws:0,firstLoss:0,comebacks:0};
 x.games++;
 x.rounds[g.round-1]++;
 x.pointsLeft+=g.winner===2?0.5:Number(g.winner===0);
 x.pointsLead+=g.winner===2?0.5:Number(g.winner===g.lead);
 x.decisions+=Number(g.decision);
 x.draws+=Number(g.winner===2);
 if(g.loss!==null){
  x.firstLoss++;
  x.comebacks+=Number(g.loss===g.winner);
 }
}
function play(i,field,flip){
 const rand=T.rng(415023+i);
 for(let j=0;j<8;j++)rand();
 const lead=Number(rand()<.5)^flip,team=teams[i%7],style=Math.floor(i/7)%4;
 let b=T.create([team,team],{field,lead,forms:false}),loss=null,seen=false;
 while(b.winner===null){
  const pair=[];
  for(const side of [flip,1-flip])pair[side]=T.plan(b,side,style,rand);
  const {state,events}=T.resolve(b,pair);
  if(!seen&&events.some(e=>e.kind==='ko')){
   seen=true;
   const sides=new Set(events.filter(e=>e.kind==='ko').map(e=>b.units[e.t].side));
   if(sides.size===1)loss=[...sides][0];
  }
  b=state;
 }
 const decision=[0,1].every(s=>T.alive(b,s).length>0);
 if(decision)assert.equal(b.round,10);
 return {round:b.round,winner:b.winner,lead,loss,decision};
}
let asymmetric=0;
for(let field=0;field<T.fields.length;field++){
 for(let i=0;i<2000;i++){
  const a=play(i,field,0),b=play(i,field,1);
  if(a.round!==b.round||a.winner!==(b.winner===2?2:1-b.winner))asymmetric++;
  record('original',a);
  record('swapped',b);
  for(const g of [a,b]){
   record(T.fields[field][0],g);
   record(teams[i%7].join(','),g);
  }
 }
}
console.log(JSON.stringify({trial,asymmetric,groups},null,1));

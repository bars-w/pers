import {randomInt} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {evaluate} from './preference.mjs';

export function schedule(phase,newcomers,experienced){
 assert(['pilot','main'].includes(phase));
 assert([newcomers,experienced].every(n=>Number.isSafeInteger(n)&&n>=2&&n<=10000));
 assert(phase==='pilot'?newcomers+experienced===12:newcomers+experienced>=100);
 const rows=[];
 for(const [experience,count] of [['new',newcomers],['experienced',experienced]]){
  const offset=randomInt(2);
  const order=Array.from({length:count},(_,i)=>(i+offset)%2?'beast':'castle');
  for(let i=order.length-1;i>0;i--){
   const j=randomInt(i+1);
   [order[i],order[j]]=[order[j],order[i]];
  }
  for(const first of order){
   const session=()=>({version:'',training:null,play:null,wait:null,opponent:'',progress:'',clarity:null,tension:null,fairness:null});
   rows.push({phase,id:phase+'-'+(rows.length+1),experience,first,consent:false,device:'',beast:session(),castle:session(),choice:'',moment:''});
  }
 }
 return rows;
}
export function compare(rows){
 assert(Array.isArray(rows)&&rows.length);
 const phase=rows[0].phase;
 assert(phase==='pilot'?rows.length===12:phase==='main'&&rows.length>=100);
 assert(['new','experienced'].every(x=>rows.filter(r=>r.experience===x).length>=2));
 let unequal=0;
 const clean=rows.map(r=>{
  assert(r.phase===phase&&r.consent===true&&r.device?.trim(),r.id+' · проверьте согласие и устройство');
  for(const game of [r.beast,r.castle]){
   assert(game.version?.trim()&&game.progress?.trim(),r.id+' · укажите версию и прогресс');
   assert(['human','bot','unknown'].includes(game.opponent));
   assert([game.training,game.play,game.wait].every(t=>Number.isSafeInteger(t)&&t>=0)&&game.play>0);
   assert([game.clarity,game.tension,game.fairness].every(n=>n===null||Number.isInteger(n)&&n>=1&&n<=5));
  }
  if(r.beast.training!==r.castle.training||r.beast.play!==r.castle.play)unequal++;
  const opponent=r.beast.opponent===r.castle.opponent?r.beast.opponent:'unknown';
  return {...r,opponent};
 });
 const report=evaluate(clean);
 const ratings={};
 for(const k of ['clarity','tension','fairness']){
  const paired=clean.filter(r=>r.beast[k]!==null&&r.castle[k]!==null);
  ratings[k]={n:paired.length,meanDifference:paired.length?paired.reduce((n,r)=>n+r.beast[k]-r.castle[k],0)/paired.length:null};
 }
 return {...report,phase,unequal,ratings,threshold:phase==='main'&&!unequal&&report.threshold,
  humanOnly:report.groups.human??null};
}
if(import.meta.main){
 const [cmd,arg,n,e]=process.argv.slice(2);
 assert(['schedule','report'].includes(cmd));
 console.log(JSON.stringify(cmd==='schedule'?schedule(arg,Number(n),Number(e)):compare(JSON.parse(readFileSync(arg,'utf8'))),null,2));
}

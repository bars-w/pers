import {ROSTER} from '../dist/data.mjs';
import * as M from '../dist/meta.mjs';
import {withClock,playDay} from './simulation.mjs';
const targets=ROSTER.filter(b=>!M.defaults().owned[b.id]);
console.log('| Герой | 2 боя | 2 с событием | 6 боёв |\n|---|---|---|---|');
for(const {id,name} of targets){
 const results=[[2,2],[2,1],[6,2]].map(([games,eventIndex])=>{
  const days=Array.from({length:16},(_,i)=>withClock(17001+i,clock=>{
   const s=M.defaults();
   for(let d=1;d<=28;d++){
    playDay(s,clock,d,{games,eventIndex});
    if(!s.owned[id]){
     if(M.eventInfo().featured.id===id)M.buyFeatured(s);
     else M.buyOffer(s,id);
    }
    if(s.owned[id])return d;
   }
   return null;
  })).filter(Boolean);
  return days.length?days.length+'/16 · '+Math.min(...days)+'–'+Math.max(...days):'0/16';
 });
 console.log('| '+[name,...results].join(' | ')+' |');
}

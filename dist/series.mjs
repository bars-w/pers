import {fields,styles} from './tactics.mjs';

export const reasons=['Без ответа','Арена','Стиль ИИ','Угроза герою','Пробую новое','План прежний'];
const variants={field:fields.length,style:styles.length};
export function begin(config,axis){
 if(config.drill!==-1||!Object.hasOwn(variants,axis))throw Error('Invalid series');
 return {...config,series:{axis,rows:[]}};
}
// Only keep a short local summary of resolved rounds. Never log drafts.
export function result(config,b,history,reason=0){
 if(!config.series||![0,1,2].includes(b.winner)||!history.length||!Number.isInteger(reason)||!reasons[reason])throw Error('Incomplete game');
 const opening=history.slice(0,2).map(h=>h.plans[0].map(o=>
  [o.a,o.k,o.t,Number(!!o.form)].join(':')).sort().join(',')).join('/');
 return {winner:b.winner,rounds:history.length,opening,reason};
}
export function advance(config,b,history,reason){
 const {axis,rows}=config.series;
 if(rows.length>=9)throw Error('Series complete');
 return {...config,[axis]:(config[axis]+1)%variants[axis],
  series:{axis,rows:[...rows,result(config,b,history,reason)]}};
}
export function recover(config,s){
 if(!s||!Array.isArray(s.rows)||s.rows.length>9)throw Error('Invalid series');
 const restored=begin(config,s.axis);
 for(const r of s.rows){
  const {winner,rounds,opening,reason}=r;
  if(![0,1,2].includes(winner)||!Number.isInteger(rounds)||rounds<1||rounds>10||
   typeof opening!=='string'||opening.length>128||!/^[a-z0-9:,/]*$/.test(opening)||
   !Number.isInteger(reason)||!reasons[reason])throw Error('Invalid result');
  restored.series.rows.push({winner,rounds,opening,reason});
 }
 return restored;
}
export function summary(rows){
 const wins=rows.filter(r=>r.winner===0).length,draws=rows.filter(r=>r.winner===2).length;
 return {wins,draws,losses:rows.length-wins-draws,openings:new Set(rows.map(r=>r.opening)).size,
  reasons:reasons.map((_,i)=>rows.filter(r=>r.reason===i).length)};
}

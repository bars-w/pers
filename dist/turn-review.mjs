import * as T from './tactics.mjs';

// Only call with resolved rounds after match end. Never inspect a draft.
export function review(history,side){
 const hp=b=>T.alive(b,side).reduce((n,u)=>n+u.hp,0);
 let worst;
 for(const h of history){
  const after=T.resolve(h.before,h.plans,{timeout:h.timeout}).state;
  const lost=hp(h.before)-hp(after);
  if(lost>0&&(!worst||lost>worst.lost))worst={h,lost,after};
 }
 if(!worst)return null;
 const {h,lost,after}=worst;
 const result={round:h.before.round,lost,hp:hp(after),saved:0};
 if(h.timeout?.[side])return {...result,timeout:true};
 const mine=h.plans[side];
 for(const unit of T.alive(h.before,side)){
  for(const order of T.choices(h.before,unit)){
   if(!['block','guard','riposte'].includes(order.k))continue;
   for(let i=0;i<Math.min(2,mine.length+1);i++){
    const plans=h.plans.map(row=>row.slice());
    plans[side][i]=order;
    if(!T.valid(h.before,side,plans[side]))continue;
    const alternate=T.resolve(h.before,plans,{timeout:h.timeout}).state;
    const saved=hp(alternate)-result.hp;
    if(saved>result.saved)Object.assign(result,{order,replaced:mine[i],saved});
   }
  }
 }
 return result;
}

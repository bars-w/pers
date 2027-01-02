import * as T from './tactics.mjs';

// Only call with resolved rounds after match end. Never inspect a draft.
export function review(history,side,{lesson=false}={}){
 const hp=(b,s=side)=>T.alive(b,s).reduce((n,u)=>n+u.hp,0);
 let worst;
 for(const h of history){
  const {state:after,events}=T.resolve(h.before,h.plans,{timeout:h.timeout});
  const lost=hp(h.before)-hp(after);
  if(lost>0&&(!worst||lost>worst.lost))worst={h,lost,after,events};
 }
 if(!worst)return null;
 const {h,lost,after,events}=worst;
 const hit=events.filter(e=>e.kind==='damage'&&e.n&&h.before.units[e.t].side===side)
  .sort((a,b)=>b.n-a.n)[0];
 const result={round:h.before.round,lost,hp:hp(after),hit,saved:0};
 if(h.timeout?.[side])return {...result,timeout:true};
 // The school scores a specific objective, sometimes over several turns.
 // A single-turn HP comparison cannot grade those decisions.
 if(lesson)return result;
 const mine=h.plans[side];
 for(const unit of T.alive(h.before,side)){
  for(const order of T.choices(h.before,unit)){
   if(!['block','guard','riposte'].includes(order.k))continue;
   for(let i=0;i<Math.min(2,mine.length+1);i++){
    const plans=h.plans.map(row=>row.slice());
    plans[side][i]=order;
    if(!T.valid(h.before,side,plans[side]))continue;
    const alternate=T.resolve(h.before,plans,{timeout:h.timeout}).state;
    // More HP at the expense of another ally or the objective is not an upgrade.
    if(T.alive(after,side).some(u=>!alternate.units[u.id].hp))continue;
    if(after.event==='relay'&&alternate.captures[side]-alternate.captures[1-side]<
       after.captures[side]-after.captures[1-side])continue;
    if(alternate.winner===1-side&&after.winner!==1-side)continue;
    if(after.winner===side&&alternate.winner!==side)continue;
    const saved=hp(alternate)-result.hp;
    const rivalDelta=hp(alternate,1-side)-hp(after,1-side);
    if(saved>result.saved||saved>0&&saved===result.saved&&rivalDelta<result.rivalDelta)
     Object.assign(result,{order,replaced:mine[i],saved,rivalDelta});
   }
  }
 }
 return result;
}

// Only resolved rounds count. A private pending order must not affect
// the result, and automatic timeout defence is not a player's action.
export function unplayedLoss(m){
 const {reason,winner}=m.end;
 if(reason!=='Выход'&&reason!=='Два пропуска')return false;
 const loser=1-winner;
 return !m.history.some(h=>!h.timeout[loser]&&h.plans[loser].length>0);
}

export const RATING_START=1000,PAIR_LIMIT=3;
export function ratingDelta(left,right,winner){
 const score=winner===2?.5:1-winner;
 return Math.round(24*(score-1/(1+10**((right-left)/400))));
}

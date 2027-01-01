import {DatabaseSync} from 'node:sqlite';
// Aggregate only. Count each two-player duel once, including forfeits.
export function socialReport(db,until){
 const from=until-7*86400000;
 const args=[from,until];
 const {matches,pairs,repeated}=db.prepare(`
  WITH counts AS (
   SELECT account,opponent,count(*) n FROM ledger
   WHERE at>=? AND at<? AND account<opponent GROUP BY account,opponent
  ) SELECT coalesce(sum(n),0) matches,count(*) pairs,count(*) FILTER(WHERE n>1) repeated FROM counts`).get(...args);
 const {reports}=db.prepare(`
  SELECT count(*) reports FROM complaints c JOIN ledger l
  ON l.match=c.match AND l.account=c.author WHERE l.at>=? AND l.at<? AND c.at<?`).get(...args,until);
 return {from,until,matches,pairs,repeated,reports,
  repeatPairRate:pairs?repeated/pairs:null,reportsPer100:matches?reports*100/matches:null};
}
if(import.meta.main){
 const db=new DatabaseSync(process.argv[2],{readOnly:true});
 try{console.log(JSON.stringify(socialReport(db,Date.now()),null,2))}finally{db.close()}
}

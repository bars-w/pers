// Fixed teams, identical random seeds within each comparison.
// Compare the bot's own decisions, not a human preference or retention proxy.
import * as T from '../dist/tactics.mjs';
import * as P from '../dist/practice.mjs';
const teams=[[0,1,2,3],[4,7,5,6],[0,4,14,28],[2,5,40,51],[3,6,17,22],[1,7,20,36],[45,55,54,33]];
const rows=[];
for(const axis of ['field','style']){
 for(const [index,team] of teams.entries()){
  let changed=0,distinct=0,firstChanged=0;
  const variants=axis==='field'?T.fields.length:T.styles.length;
  for(let n=0;n<100;n++){
   const seed=280000+index*100+n,enemy=teams[n%teams.length];
   const starts=new Set(),first=new Set();
   for(let variant=0;variant<variants;variant++){
    const run=P.sparring(team,{seed,enemy,lead:n%2,field:0,style:0,[axis]:variant});
    let b=P.start(run);
    const moves=[];
    for(let i=0;i<2&&b.winner===null;i++){
     const ai=P.opponent(run,b);
     moves.push(ai.slice().sort((a,c)=>a.a-c.a));
     b=T.resolve(b,[T.plan(b,0,2,T.rng(seed+i)),ai]).state;
    }
    starts.add(JSON.stringify(moves));first.add(JSON.stringify(moves[0]));
   }
   if(first.size>1)firstChanged++;
   if(starts.size>1)changed++;
   distinct+=starts.size;
  }
  rows.push({axis,team,variants,firstChanged,changed,mean:distinct/100});
 }
}
console.log(JSON.stringify(rows,null,2));

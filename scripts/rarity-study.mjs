// Paired, offline sensitivity test. Never changes the live roster, AI or queue.
// node scripts/rarity-study.mjs [repetitions per field/priority/style pair]
import {rng,botTeam,plan,resolve,fields,styles,power,BOT_VERSION} from '../dist/tactics.mjs';
import {sparring,start,trial} from '../dist/practice.mjs';
import {getBeast} from '../dist/data.mjs';
import assert from 'node:assert/strict';

const reps=Number(process.argv[2]??25);
assert(Number.isInteger(reps)&&reps>0&&reps<=100);
const starter=[0,1,2,3];
const rosters=[starter,[4,7,5,6],[0,4,14,28],[2,5,40,51],[3,6,17,22],[1,7,20,36],[45,55,54,33]];
const tally=()=>({wins:0,draws:0,round10:0});
function fight(config,ai,seeds,side){
 const a=side?{...config,team:config.enemy,enemy:config.team,lead:1-config.lead}:config;
 let b=start(a);
 while(b.winner===null){
  const orders=ai.map((style,i)=>plan(b,i^side,style,rng(seeds[i]+b.round)));
  b=resolve(b,side?orders.reverse():orders).state;
 }
 return [b.winner===side?0:b.winner===2?2:1,b.round];
}
function sample(team,seed,random,times){
 const n=fields.length*2*styles.length**2*times;
 const rows=[tally(),tally()];
 const byField=fields.map(()=>[tally(),tally()]),byStyle=styles.map(()=>[tally(),tally()]);
 for(let i=0;i<n;i++){
  const field=i%fields.length,rot=Math.floor(i/fields.length),lead=rot%2;
  const ai=[Math.floor(rot/2)%styles.length,Math.floor(rot/(2*styles.length))%styles.length];
  const enemy=botTeam(team,random),seeds=ai.map(()=>Math.floor(random()*2**32));
  const options={enemy,field,lead,seed,forms:false};
  for(const [k,balance] of [undefined,trial].entries()){
   const c=sparring(team,{...options,balance});
   const result=fight(c,ai,seeds,0);
   assert.deepEqual(fight(c,ai,seeds,1),result,'Swapping sides and initiative must preserve the outcome');
   for(const count of [rows[k],byField[field][k],byStyle[ai[0]][k]]){
    count.wins+=Number(result[0]===0);
    count.draws+=Number(result[0]===2);
    count.round10+=Number(result[1]===10);
   }
  }
 }
 return {seed,team,n,names:team.map(id=>getBeast(id).name),power:power(team),standard:rows[0],trial:rows[1],byField,byStyle};
}
const seeds=[913008,7231140],check=660195,random=rng(check);
const main=seeds.map(seed=>sample(starter,seed,rng(seed),reps));
const extremes=rosters.map(team=>sample(team,check,random,Math.min(reps,6)));
console.log(JSON.stringify({trial,bot:BOT_VERSION,order:['standard',trial],main,extremes},null,2));

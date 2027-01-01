// One complete cohort per file. Every participant must have a row,
// including participants who declined both games.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
export function evaluate(rows){
 assert(Array.isArray(rows)&&rows.length>0);
 const ids=new Set(),groups=new Map();
 for(const r of rows){
  assert(typeof r.id==='string'&&r.id.trim()&&!ids.has(r.id));
  ids.add(r.id);
  assert(['new','experienced'].includes(r.experience));
  assert(['beast','castle'].includes(r.first));
  assert(['beast','castle','neither'].includes(r.choice));
  assert(['human','bot','unknown'].includes(r.opponent));
  for(const key of ['all',r.experience,r.first+'-first',r.opponent,r.experience+'/'+r.first]){
   const g=groups.get(key)??{n:0,beast:0,castle:0,neither:0};
   g.n++;g[r.choice]++;groups.set(key,g);
  }
 }
 for(const g of groups.values()){
  const {n,beast}=g,p=beast/n,z=1.959963984540054;
  const center=(p+z*z/(2*n))/(1+z*z/n);
  const half=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/(1+z*z/n);
  Object.assign(g,{share:p,low:Math.max(0,center-half),high:Math.min(1,center+half)});
 }
 const all=groups.get('all');
 const balanced=['new','experienced'].every(x=>Math.abs((groups.get(x+'/beast')?.n??0)-(groups.get(x+'/castle')?.n??0))<=1);
 return {groups:Object.fromEntries(groups),balanced,threshold:balanced&&all.n>=100&&all.share>=.6&&all.low>.5};
}
if(import.meta.main)console.log(JSON.stringify(evaluate(JSON.parse(readFileSync(process.argv[2],'utf8'))),null,2));

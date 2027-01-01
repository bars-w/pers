// UTC calendar days. Include every consenting new player, including zero fights.
// asOf is the first day not fully observed, excluded from every denominator.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
function day(s){
 assert(typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s));
 const ms=Date.parse(s);
 assert(Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===s);
 return ms/86400000;
}
export function retention({asOf,players}){
 const cutoff=day(asOf),ids=new Set(),groups=new Map();
 for(const p of players){
  assert(typeof p.id==='string'&&p.id.trim()&&!ids.has(p.id));
  ids.add(p.id);
  assert(typeof p.version==='string'&&p.version.trim());
  const start=day(p.firstOpen);
  assert(start<cutoff);
  const fought=new Set(p.battleDays.map(day));
  for(const d of fought)assert(d>=start&&d<cutoff);
  const key=p.version+' / '+p.firstOpen;
  if(!groups.has(key))groups.set(key,[1,7,30].map(days=>({days,eligible:0,returned:0})));
  for(const metric of groups.get(key)){
   const target=start+metric.days;
   if(target>=cutoff)continue;
   metric.eligible++;
   if(fought.has(target))metric.returned++;
  }
 }
 for(const cohort of groups.values())for(const m of cohort){
  const n=m.eligible;
  if(!n){m.rate=null;continue}
  const p=m.rate=m.returned/n,z=1.96;
  const mid=(p+z*z/(2*n))/(1+z*z/n);
  const delta=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/(1+z*z/n);
  m.interval95=[Math.max(0,mid-delta),Math.min(1,mid+delta)];
 }
 return Object.fromEntries(groups);
}
if(import.meta.main)console.log(JSON.stringify(retention(JSON.parse(readFileSync(process.argv[2],'utf8'))),null,2));

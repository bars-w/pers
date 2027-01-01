// node scripts/pilot-report.mjs pilot-v25.json [more.json...]
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const rows=process.argv.slice(2).flatMap(path=>JSON.parse(readFileSync(path,'utf8')));
assert(rows.length&&new Set(rows.map(r=>r.match)).size===rows.length,'Missing or duplicate match codes');
const groups=new Map();
for(const r of rows){
 assert(r.consent==='on'&&r.match&&r.version&&r.mode);
 assert(['duration','queue','choice','animation'].every(k=>Number.isFinite(r[k])&&r[k]>=0));
 assert(r.duration>0&&r.choice+r.animation<=r.duration);
 const key=r.version+' / '+r.mode;
 if(!groups.has(key))groups.set(key,[]);
 groups.get(key).push(r);
}
for(const [group,all] of groups){
 const finished=all.filter(r=>r.result!=='Обрыв');
 function timing(k){
  const values=finished.map(r=>r[k]).sort((a,b)=>a-b),n=values.length;
  return n?{median:(values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2,p90:values[Math.ceil(.9*n)-1]}:null;
 }
 function count(key,rows){
  const known=rows.filter(r=>['Да','Нет'].includes(r[key]));
  return {yes:known.filter(r=>r[key]==='Да').length,answered:known.length};
 }
 console.log(JSON.stringify({group,total:all.length,disconnects:all.length-finished.length,
  duration:timing('duration'),queue:timing('queue'),choice:timing('choice'),animation:timing('animation'),
  understood:count('understood',finished.filter(r=>r.result!=='Ничья')),again:count('again',finished)},null,2));
}

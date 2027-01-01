import {readFileSync} from 'node:fs';
import {median} from './simulation.mjs';
import {seasonInfo} from '../dist/meta.mjs';
const files=process.argv.slice(2);
if(!files.length)throw Error('Передайте файлы JSON одной группы, по одному на человека');
const logs=files.map(file=>{
 const log=JSON.parse(readFileSync(file==='-'?0:file));
 const {version,start,days}=log;
 if(version!==33||!Array.isArray(days)||!days.length||days.length>28||
  !Number.isFinite(Date.parse(start))||days.some((r,i)=>!Number.isInteger(r.day)||r.day<1||r.day>28||
  r.day<=(days[i-1]?.day??0)||typeof r.completed!=='boolean'||
  ![r.slots,r.reserve,r.gold,r.gems,r.battles].every(n=>Number.isSafeInteger(n)&&n>=0)))throw Error(file);
 return log;
});
const cohort=logs.filter(l=>seasonInfo(Date.parse(l.start)).start===Date.parse(l.start));
const end=cohort.filter(l=>l.days.at(-1).day===28);
const upgrades=logs.filter(l=>l.firstUpgrade);
console.log('Дневников',logs.length,'улучшили',upgrades.length,'медиана дня среди улучшивших',upgrades.length?median(upgrades.map(l=>l.firstUpgrade)):'—');
console.log('Начали в первый день сезона',cohort.length,'из них есть запись на 28-й день',end.length,'из них завершили пропуск',end.filter(l=>l.days.at(-1).completed).length);
for(const day of [1,7,14,28]){
 const rows=logs.flatMap(l=>l.days.filter(r=>r.day===day));
 console.log('День',day,'записей',rows.length,rows.length?Object.fromEntries(['slots','reserve','gold','gems'].map(k=>[k,median(rows.map(r=>r[k]))])):{});
}

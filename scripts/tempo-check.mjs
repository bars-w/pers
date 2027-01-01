import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const baseline=read(process.argv[2]),{groups,asymmetric,trial}=read(process.argv[3]);
const total=k=>baseline.arenas.reduce((s,x)=>s+x[k],0);
const {original:g}=groups;
assert.equal(g.games,12000);
if(!trial)for(const [key,ref] of Object.entries({pointsLeft:'left',pointsLead:'priority',draws:'draws',games:'games'}))assert.equal(g[key],total(ref));
if(!trial)assert.equal(g.rounds[9],total('limit'));
console.log('Расхождения при смене сторон:',asymmetric);
console.log('| Выборка | Бои | Раунд 10 | По HP | Очки слева | Очки инициативы | Отыгрыш после первого KO |');
console.log('|---|---:|---:|---:|---:|---:|---:|');
for(const [key,x] of Object.entries(groups)){
 assert.equal(x.rounds.reduce((a,b)=>a+b),x.games);
 assert(x.decisions<=x.rounds[9]&&x.comebacks<=x.firstLoss&&x.firstLoss<=x.games);
 const pct=n=>(100*n/x.games).toFixed(2)+'%';
 console.log('| '+[key,x.games,pct(x.rounds[9]),pct(x.decisions),pct(x.pointsLeft),pct(x.pointsLead),x.comebacks+'/'+x.firstLoss].join(' | ')+' |');
}

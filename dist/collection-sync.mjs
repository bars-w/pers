import {getBeast} from './data.mjs';
const number=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
export function validate(data){
 const fail=()=>{throw Error('Проверьте данные коллекции')};
 if(!data||!number(data.academy,0,2047)||!Array.isArray(data.heroes)||!data.heroes.length||data.heroes.length>20)fail();
 const seen=new Set(),heroes=[];
 for(const row of data.heroes){
  if(!Array.isArray(row)||row.length!==7)fail();
  const [id,level,stars,...ranks]=row;
  if(!Number.isInteger(id)||!getBeast(id)||seen.has(id)||!number(level,1,15)||
   !number(stars,0,5)||!ranks.every(n=>number(n,1,5)))fail();
  seen.add(id);heroes.push([id,level,stars,...ranks]);
 }
 return {academy:data.academy,heroes:heroes.sort((a,b)=>a[0]-b[0])};
}
export function collect(state){
 return validate({academy:state.academy,heroes:Object.entries(state.owned).filter(([id])=>getBeast(+id))
  .map(([id,u])=>[+id,u.level,u.stars,...u.ranks])});
}
export function merge(a,b){
 const map=new Map();
 for(const row of [...validate(a).heroes,...validate(b).heroes]){
  const old=map.get(row[0]);
  map.set(row[0],old?row.map((n,i)=>Math.max(n,old[i])):row);
 }
 return validate({academy:a.academy|b.academy,heroes:[...map.values()]});
}
export function apply(state,cloud){
 const next=structuredClone(state),combined=merge(collect(state),cloud);
 next.academy=combined.academy;
 for(const [id,level,stars,...ranks] of combined.heroes){
  next.owned[id]??={shards:0,sockets:[false,false,false],runes:[null,null,null],talents:[null,null,null]};
  Object.assign(next.owned[id],{level,stars,ranks});
  next.cardBook[id]??=0;
 }
 return next;
}
export function writeImport(storage,key,original,next){
 if(storage.getItem(key)!==original)throw Error('Прогресс изменился. Откройте коллекцию заново.');
 const updated=JSON.stringify(next);
 storage.setItem(key+':collectionUndo',JSON.stringify({backup:original,after:updated}));
 storage.setItem(key,updated);
}
export function undoImport(storage,key){
 const {backup,after}=JSON.parse(storage.getItem(key+':collectionUndo')||'{}');
 if(!after||storage.getItem(key)!==after)throw Error('После переноса прогресс изменился. Отмена недоступна.');
 if(backup)storage.setItem(key,backup);
 else storage.removeItem(key);
 storage.removeItem(key+':collectionUndo');
}

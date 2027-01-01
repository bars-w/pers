import {DAY,dateKey,PASS_LEVELS,passThreshold} from './meta.mjs';
const KEY='beastbreak:economy:33';
export function read(){
 try{
  const log=JSON.parse(localStorage.getItem(KEY));
  return log?.version===33&&Array.isArray(log.days)?log:null;
 }catch{return null}
}
function levels(s){
 return Object.fromEntries(Object.entries(s.owned).map(([id,b])=>[id,b.level]));
}
export function toggle(s,on,now=Date.now()){
 try{
  if(!on){localStorage.removeItem(KEY);return true}
  if(read())return false;
  return record(s,now,{version:33,start:dateKey(now),initial:levels(s),days:[]});
 }catch{return false}
}
export function record(s,now=Date.now(),log=read()){
 if(!log)return false;
 try{
  const day=1+Math.floor((now-Date.parse(log.start))/DAY);
  const last=log.days.at(-1);
  if(!(day>=1&&day<=28)||day<last?.day)return false;
  const heroes=levels(s);
  if(Object.entries(heroes).some(([id,l])=>l>(last?.heroes[id]??1)))log.firstUpgrade??=day;
  const row={day,heroes,battles:s.battles,season:s.season.id,xp:s.season.xp,
   completed:s.season.xp>=passThreshold(PASS_LEVELS),slots:s.chests.length,
   reserve:Object.values(s.reserve).reduce((a,b)=>a+b,0)+(s.reserveRun?.types.length||0),
   gold:s.gold,gems:s.gems,eventCoins:s.eventCoins};
  if(last?.day===day)log.days.pop();
  log.days.push(row);
  localStorage.setItem(KEY,JSON.stringify(log));return true;
 }catch{return false}
}

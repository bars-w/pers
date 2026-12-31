// Fixed fixtures for repeatable rendering tests. Never read or settle a player battle.
import {defaults} from './meta.mjs';
import {createBattle,current,decide,action,advance} from './battle.mjs';
import {rng} from './tactics.mjs';
import {isHardware,isSoftware} from './graphics.mjs';

export const seedBase=18317459;
export function scenario(index){
 const seed=seedBase+index,random=rng(seed);
 const save=defaults(Date.UTC(2026,1,1));
 save.stage=11+(index%5)*2;
 const level=1+Math.floor((save.stage-1)/2);
 const ids=index%2?[4,7,5,6]:[0,1,2,3];
 save.team=ids;
 for(const id of ids)save.owned[id].level=level;
 const battle=createBattle(save,'campaign',random);
 const next=()=>{
  const actor=current(battle),choice=decide(battle,random);
  if(!actor||!choice)throw Error('Нет активного героя');
  const {target,skill}=choice;
  return {actor,target,skill,apply(){
   const outcome=action(battle,skill.index,target.id,random);
   if(!outcome)throw Error('Недопустимый ход');
   return outcome.events;
  },end(){advance(battle);return battle.turnEvents}};
 };
 return {seed,battle,next};
}
const round=n=>Math.round(n*100)/100;
export function summary(data){
 const series=values=>{
  if(!values.length)return null;
  const sorted=values.slice().sort((a,b)=>a-b);
  const p=q=>round(sorted[Math.ceil(values.length*q)-1]);
  return {count:sorted.length,mean:round(sorted.reduce((a,b)=>a+b)/sorted.length),p50:p(.5),p95:p(.95)};
 };
 const frameMs=series(data.frame);
 return {fps:frameMs?.mean?round(1000/frameMs.mean):null,frameMs,cpuMs:series(data.cpu),gpuMs:series(data.gpu),
  over50:data.frame.filter(ms=>ms>50).length};
}
export function recorder(){
 const frame=[],cpu=[],gpu=[];
 function add(dt,work,query){
  if(!(dt>0)||!Number.isFinite(dt)||!Number.isFinite(work))return;
  frame.push(dt);cpu.push(work);
  if(Number.isFinite(query)&&query>=0)gpu.push(query);
 }
 return {frame,cpu,gpu,add};
}
export function driver({backend,adapter,reason}){
 if(backend!=='three-webgl2')return reason==='software'?'software-fallback':'fallback';
 if(isSoftware(adapter))return 'software-webgl2';
 return isHardware(adapter)?'hardware-webgl2':'unverified-webgl2';
}

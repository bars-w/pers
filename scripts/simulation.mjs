// Shared by the 28- and 84-day offline models. Use only in a dedicated Node process.
import assert from 'node:assert/strict';
import * as M from '../dist/meta.mjs';
import * as X from '../dist/systems.mjs';
import * as B from '../dist/battle.mjs';

export const start=Date.UTC(2027,0,25);
export const sum=list=>list.reduce((a,b)=>a+b,0);
export const q=(xs,f=.5)=>[...xs].sort((a,b)=>a-b)[Math.ceil(xs.length*f)-1];
export const format=n=>String(+n.toFixed(2)).replace('.',',');
export const median=xs=>format(q(xs));
export const range=xs=>median(xs)+' ['+format(q(xs,.1))+'–'+format(q(xs,.9))+']';

export function random(seed){
 return ()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 };
}
export function withClock(seed,run){
 const clock={now:start};
 const originalClock=Date.now,originalRng=Math.random;
 try{
  Date.now=()=>clock.now;Math.random=random(seed);
  return run(clock);
 }finally{Date.now=originalClock;Math.random=originalRng;}
}
function collect(s){
 M.claimAllQuests(s);M.claimAllBonds(s);M.claimStars(s);
 for(const q of M.ROAD)if(q.at<=s.peakTrophies)M.claimRoad(s,q.at);
 for(const q of M.ACCOUNT_ROAD)if(q.level<=M.playerLevel(s))M.claimAccount(s,q.level);
 for(const q of M.EVENT_ROAD)if(q.points<=s.event.points)M.claimEvent(s,q.points);
 for(let i=1;i<=15&&i*50<=s.extra.eventPass.xp;i++)X.claimEventPass(s,i);
 for(let t=0;t<=s.season.tier;t++){
  for(let i=s.season[M.passKey(t)].length+1;i<=M.PASS_LEVELS&&M.passThreshold(i)<=s.season.xp;i++)assert(M.claimPass(s,i,t));
 }
 M.claimPassBonus(s);
}
export function playDay(s,clock,day,{games,eventIndex=2,baseline=false,account=()=>{},train=s.team,extra}){
 let opened=0,maxRound=0,upgrades=0;
 function queue(){
  for(const c of [...s.chests]){
   if(c.readyAt&&c.readyAt<=clock.now){
    assert(M.openChest(s,c.id));opened++;
   }
  }
  for(const type of ['legend','royal','veteran','scout'])while(M.moveReserve(s,type)){}
  if(M.activeChest(s))return;
  const next=[...s.chests].sort((a,b)=>M.CHESTS[b.type].minRarity-M.CHESTS[a.type].minRarity)[0];
  if(next)assert(M.startChest(s,next.id));
 }
 clock.now=start+(day-1)*M.DAY+12*3600000;
 M.syncCalendar(s);
 assert.equal(s.season.id,'season-'+(2+Math.floor((day-1)/28)));account();
 for(const m of s.mail)if(!m.claimed)assert(M.mailbox(s,m.id));
 M.daily(s);M.vipDaily(s);M.freeChest(s);
 if(s.reserveRun)opened+=M.claimReserve(s,s.reserveRun.id).count;
 queue();account();
 for(let i=0;i<games;i++){
  const mode=i===0?'campaign':i===eventIndex?'event':'arena';
  if(mode==='event'){assert(M.eventEntry(s));account();}
  const battle=B.createBattle(s,mode);
  for(let step=0;battle.result===null;step++){
   assert(step<220,'non-terminating battle');
   const {skill,target}=B.decide(battle);
   assert(B.action(battle,skill.index,target.id));B.advance(battle);
  }
  if(battle.round>25)maxRound++;
  clock.now+=120000;
  M.settle(s,battle.result,mode,battle.round);
  queue();account();
 }
 collect(s);account();
 const byLevel=()=>[...train].sort((a,b)=>s.owned[a].level-s.owned[b].level);
 if(train.some(id=>s.owned[id].level<15))M.buyMarket(s,'daily_cards');
 while(byLevel().some(id=>M.upgrade(s,id)))upgrades++;
 byLevel().some(id=>[0,1,2,3].some(i=>M.upgradeSkill(s,id,i)));account();
 extra?.(s,day);
 collect(s);queue();account();
 if(!baseline)M.startReserve(s);
 return {opened,maxRound,upgrades};
}

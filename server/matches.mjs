import {cup,installCup} from './cup.mjs';
import {install,blocked,social} from './social.mjs';
import {validate,merge} from '../dist/collection-sync.mjs';
import {RATING_START,PAIR_LIMIT,ratingDelta,unplayedLoss} from './rating.mjs';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomInt,createHash} from 'node:crypto';
import {arenaEvents,rng,create,validTeam,power,botTeam,valid,resolve,plan,free,fallback,VERSION} from '../dist/tactics.mjs';

const key=()=>randomBytes(24).toString('base64url');
const digest=text=>createHash('sha256').update(text).digest('hex');
const DAY=86400000;
function check(condition,message='Действие недоступно'){
 if(!condition)throw new Error(message);
}
// Casual play matches the local trainer level. The pilot never trusts a client level.
const level=p=>p.casualLevel??(1+Math.floor(p.games/5));
const season=t=>Math.floor(t/(28*DAY));
const compatible=(x,y)=>x.level===y.level&&Math.max(x.power,y.power)<=Math.min(x.power,y.power)*1.15;
const active=m=>!m.end;
const isReady=m=>m.ready.every(Boolean);
const waits=(m,i)=>m.state.units.some(u=>u.side===i&&free(m.state,u));
const queuedFor=q=>q.invite?300000:5000;
// Keep only the next server-side transition in the index. A client polling an
// unrelated game should never deserialize this one's combat log.
function nextWake(m){
 if(m.end)return null;
 if(!isReady(m))return m.deadline;
 if(m.pending.every(Boolean))return m.start;
 if(!m.ids[1]&&!m.pending[1])return Math.min(m.deadline,m.botAt);
 return m.deadline;
}

// One process owns the clock and serializes all changes in SQLite transactions.
export class Matches{
 constructor(file,{clock=Date.now,ranked=false,privateForms=false}={}){
  this.clock=clock;this.ranked=ranked;this.privateForms=privateForms;
  this.db=new DatabaseSync(file);
  this.db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS profiles(id TEXT PRIMARY KEY,token TEXT UNIQUE,recovery TEXT UNIQUE,data TEXT);
    CREATE TABLE IF NOT EXISTS collections(profile TEXT PRIMARY KEY,revision INTEGER NOT NULL,data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS transfers(profile TEXT PRIMARY KEY,token TEXT UNIQUE,recovery TEXT UNIQUE,expires INTEGER);
    CREATE TABLE IF NOT EXISTS matches(id TEXT PRIMARY KEY,closed INTEGER,data TEXT);
    CREATE TABLE IF NOT EXISTS queue(id TEXT PRIMARY KEY,invite TEXT UNIQUE,data TEXT);
    CREATE TABLE IF NOT EXISTS ledger(match TEXT,account TEXT,opponent TEXT,season INTEGER,at INTEGER,delta INTEGER,medals INTEGER,rated INTEGER,PRIMARY KEY(match,account));`);
  install(this);installCup(this);
  this.atomic(()=>{
   // Additive migration from v21. The startup pass below also reschedules
   // interrupted games on databases created before these columns existed.
   for(const table of ['matches','queue']){
    if(!this.sql('PRAGMA table_info('+table+')').all().some(c=>c.name==='due'))
     this.db.exec('ALTER TABLE '+table+' ADD COLUMN due INTEGER');
   }
   this.db.exec('CREATE INDEX IF NOT EXISTS nextGame ON matches(closed,due);DROP INDEX IF EXISTS pending;'+
    'CREATE INDEX IF NOT EXISTS nextQueue ON queue(due);'+
    'CREATE INDEX IF NOT EXISTS daily ON ledger(account,at);'+
    'CREATE INDEX IF NOT EXISTS repeatPair ON ledger(account,opponent,at) WHERE rated=1;');
   const now=clock();
   this.sql('DELETE FROM queue').run();
   this.sql('DELETE FROM matches WHERE closed>0 AND closed<?').run(now-30*DAY);
   for(const m of this.live()){
    if(m.state.version!==VERSION)this.finish(m,3,'Версия правил изменилась');
    else{m.deadline=now+20000;m.start=now}
    this.save(m);
   }
  });
 }
 sql(q){return this.db.prepare(q)}
 atomic(fn){
  this.db.exec('BEGIN IMMEDIATE');
  try{const x=fn();this.db.exec('COMMIT');return x}
  catch(e){this.db.exec('ROLLBACK');throw e}
 }
 get(table,id){
  const row=this.sql('SELECT data FROM '+table+' WHERE id=?').get(id);
  return row&&JSON.parse(row.data);
 }
 live(){return this.sql('SELECT data FROM matches WHERE closed=0').all().map(row=>JSON.parse(row.data))}
 save(m){this.sql('INSERT OR REPLACE INTO matches(id,closed,data,due) VALUES(?,?,?,?)').run(m.id,m.end?.at||0,JSON.stringify(m),nextWake(m))}
 update(p){this.sql('UPDATE profiles SET data=? WHERE id=?').run(JSON.stringify(p),p.id)}
 profile(id){
  const p=this.get('profiles',id);
  if(this.ranked)delete p.casualLevel;
  if(p.season!==season(this.clock())&&!p.current){p.season=season(this.clock());p.rating=RATING_START;this.update(p)}
  return p;
 }
 login(input){
  const token=key(),code=key();
  let id;
  if(input.recover!=null||input.cmd==='transfer'){
   check(typeof input.recover==='string'&&input.recover.length===32,'Неверный код восстановления');
   id=this.sql('SELECT id FROM profiles WHERE recovery=?').get(digest(input.recover))?.id;
   check(id,'Неверный код восстановления');
   // The new client must durably store both values before activation. A lost
   // prepare response never invalidates the old device. Keep v21 login support.
   if(input.cmd==='transfer'){
    this.sql('INSERT OR REPLACE INTO transfers VALUES(?,?,?,?)')
     .run(id,digest(token),digest(code),this.clock()+120000);
    return {token,code};
   }
   this.sql('DELETE FROM transfers WHERE profile=?').run(id);
   this.sql('UPDATE profiles SET token=?,recovery=? WHERE id=?').run(digest(token),digest(code),id);
  }else{
   id=key();
   const p={id,season:season(this.clock()),games:0,rating:RATING_START,medals:0,team:null,history:[]};
   this.sql('INSERT INTO profiles VALUES(?,?,?,?)').run(id,digest(token),digest(code),JSON.stringify(p));
  }
  return {token,code};
 }
 activate(token){
  const hash=digest(token);
  const draft=this.sql('SELECT * FROM transfers WHERE token=?').get(hash);
  if(!draft){
   // A previous activation committed but the client may have lost the receipt.
   check(this.sql('SELECT 1 FROM profiles WHERE token=?').get(hash),'Перенос истёк. Введите код заново');
   return {ok:true};
  }
  check(this.clock()<draft.expires,'Перенос истёк. Введите код заново');
  this.sql('UPDATE profiles SET token=?,recovery=? WHERE id=?').run(hash,draft.recovery,draft.profile);
  this.sql('DELETE FROM transfers WHERE profile=?').run(draft.profile);
  const p=this.profile(draft.profile);
  p.transfers=(p.transfers||0)+1;this.update(p);
  return {ok:true};
 }
 squad(p,team){
  check(validTeam(team),'Неверный состав');
  if(p.team?.every((hero,i)=>hero===team[i]))return;
  p.team=team;p.teamRev=(p.teamRev||0)+1;
 }
 queue(p,invite=null,since=this.clock(),event=null){
  const q={event,id:p.id,level:level(p),power:power(p.team),team:p.team,since,invite};
  this.sql('INSERT INTO queue(id,invite,data,due) VALUES(?,?,?,?)').run(p.id,invite,JSON.stringify(q),since+queuedFor(q));
 }
 cancel(id){this.sql('DELETE FROM queue WHERE id=?').run(id)}
 pair(p,q,mode,event=null){
  const now=this.clock(),ids=[p.id,q?.id||null];
  const teams=[p.team,q?.team||botTeam(p.team,()=>randomInt(100000)/100000)];
  const seed=randomInt(2**32);
  const state=create(teams,{event,field:randomInt(6),lead:randomInt(2),forms:mode==='friend'&&this.privateForms});
  const wait=ids.map(id=>id?now-(this.get('queue',id)?.since??now):0);
  const m={id:key(),ids,mode,seed,wait,state,created:now,pilot:this.ranked,season:season(now),ready:[false,!q],pending:[null,null],miss:[0,0],
   start:now,deadline:now+(mode==='public'?Math.max(500,5000-wait[0]):15000),history:[],rematch:[],style:randomInt(4),ranked:!event&&this.ranked&&mode==='public',
   levels:[level(p),level(q||p)],receipts:[{},{}]};
  for(const player of [p,q])if(player){
   this.cancel(player.id);player.current=m.id;this.update(player);
  }
  this.save(m);return m;
 }
 begin(m,delay=0){
  m.start=this.clock()+delay;m.started??=m.start;m.deadline=m.start+15000;m.pending=[null,null];
  for(const i of [0,1])if(!waits(m,i))m.pending[i]=[];
  if(!m.ids[1]){
   // Decide before receiving the human orders. Only the time of reveal varies.
   m.bot=plan(m.state,1,m.style,rng(m.seed+m.state.round));
   m.botAt=m.start+600+randomInt(900)+m.bot.length*240;
  }
 }
 finish(m,winner,reason){
  if(!active(m))return;
  const now=this.clock();
  m.end={at:now,winner,reason,rewards:[]};
  m.pending=[null,null];
  const players=m.ids.map(id=>id&&this.get('profiles',id));
  const rated=m.ranked&&this.ranked&&winner!==3&&!unplayedLoss(m);
  const repeat=rated&&this.sql('SELECT COUNT(*) AS n FROM ledger WHERE account=? AND opponent=? AND at>? AND rated=1').get(m.ids[0],m.ids[1],now-DAY).n>=PAIR_LIMIT;
  const delta=!rated||repeat?0:ratingDelta(players[0].rating,players[1].rating,winner);
  for(const [i,p] of players.entries())if(p){
   const completed=!m.state.event&&m.history.length>=2&&winner!==3&&m.mode!=='friend'&&reason==='Итог';
   const earned=this.sql('SELECT coalesce(sum(medals),0) AS total FROM ledger WHERE account=? AND at>=?').get(p.id,Math.floor(now/DAY)*DAY).total;
   const medals=completed&&m.pilot&&this.ranked&&!repeat?Math.min(20-earned,winner===i?3:1):0;
   const change=i?-delta:delta;
   // Unique key and the transaction also cover the two profile updates.
   this.sql('INSERT INTO ledger VALUES(?,?,?,?,?,?,?,?)').run(m.id,p.id,m.ids[1-i],m.season,now,change,medals,Number(rated));
   p.rating+=change;p.medals+=medals;
   if(completed)p.games++;
   m.end.rewards.push({change,medals});
   p.current=null;p.last=m.id;
   p.history.unshift({id:m.id,mode:m.mode,level:m.levels[1-i],wait:m.wait[i],at:now,winner,side:i,change,medals,reason});
   p.history=p.history.filter(h=>now-h.at<30*DAY).slice(0,20);
   this.update(p);
  }
 }
 abandon(m,reason){
  this.finish(m,3,reason);
  const side=m.ready.indexOf(true);
  if(m.mode==='public'&&side>=0){
   const player=this.profile(m.ids[side]);
   const since=m.created-m.wait[side];
   if(this.clock()-since>=5000)this.pair(player,null,'bot',m.state.event);
   else this.queue(player,null,since,m.state.event);
  }
 }
 step(m){
  if(!active(m))return;
  const now=this.clock();
  if(!isReady(m)){
   if(now>=m.deadline){
    this.abandon(m,'Соперник не подключился');
   }
   return;
  }
  if(now<m.start)return;
  if(!m.ids[1]&&now>=m.botAt)m.pending[1]=m.bot;
  if(!m.pending.every(Boolean)&&now<m.deadline)return;
  const timeout=m.pending.map(x=>!x);
  for(const i of [0,1]){
   if(timeout[i]){m.miss[i]++;m.pending[i]=fallback(m.state,i)}
   else if(waits(m,i))m.miss[i]=0;
  }
  const lost=m.miss.map(n=>n>=2);
  if(lost.some(Boolean))return this.finish(m,lost.every(Boolean)?3:lost[0]?1:0,'Два пропуска');
  const plans=m.pending,before=m.state;
  const {state}=resolve(before,plans,{timeout});
  m.history.push({before,plans,timeout});m.state=state;
  if(state.winner!==null)this.finish(m,state.winner,'Итог');
  else this.begin(m,4000);
 }
 tick(){
  const now=this.clock();
  if(this.purgeAt>now&&!this.sql('SELECT 1 FROM queue WHERE due<=? LIMIT 1').get(now)&&
    !this.sql('SELECT 1 FROM matches WHERE closed=0 AND due<=? LIMIT 1').get(now))return;
  this.atomic(()=>{
   if(!this.purgeAt||now>=this.purgeAt){
    this.sql('DELETE FROM matches WHERE closed>0 AND closed<?').run(now-30*DAY);
    this.sql('DELETE FROM transfers WHERE expires<=?').run(now);
    this.purgeAt=now+DAY;
   }
   for(const {data} of this.sql('SELECT data FROM queue WHERE due<=?').all(now)){
    const q=JSON.parse(data);
    if(q.invite)this.cancel(q.id);
    else this.pair(this.profile(q.id),null,'bot',q.event);
   }
   for(const {data} of this.sql('SELECT data FROM matches WHERE closed=0 AND due<=?').all(now)){
    const m=JSON.parse(data);
    this.step(m);this.save(m);
   }
  });
 }
 view(p,matchId,client={}){
  const now=this.clock(),queue=this.get('queue',p.id);
  const out={now,profile:{team:p.team,teamRev:p.teamRev||0,level:level(p),rating:p.rating,medals:p.medals,history:p.history.filter(h=>now-h.at<30*DAY),season:p.season},ranked:this.ranked};
  if(queue)out.queue={...(queue.event?{event:queue.event}:{}),invite:queue.invite,until:queue.since+queuedFor(queue)};
  const id=matchId||p.current;
  if(!id)return out;
  const m=this.get('matches',id);
  check(m&&m.ids.includes(p.id),'Матч недоступен');
  const side=m.ids.indexOf(p.id);
  out.match={id,side,mode:m.mode,state:m.state,start:m.start,deadline:m.deadline,end:m.end,
   ready:m.ready[side],playing:isReady(m),levels:m.levels,miss:m.miss[side],style:m.mode==='bot'?m.style:null,
   own:m.pending[side],wants:m.rematch.includes(side)&&now-m.end.at<90000,last:m.history.at(-1),rounds:m.history.length};
  if(m.cup)out.match.cup=true;
  const seen=client.match===id?client.seen:undefined;
  if(client.wire===2){
   const v=out.match;
   // The revision is deliberately independent of the opponent's pending orders.
   v.revision=[side,v.rounds,+v.ready,+v.playing,+!!v.own,+!!v.end,+v.wants,v.deadline].join('.');
   if(client.cmd==='status'&&seen===v.rounds&&client.revision===v.revision)return {now,same:true};
   if(seen===v.rounds)delete v.last;
   else if(seen!==v.rounds-1||!v.rounds)v.replay=m.history;
  }else if(m.end||seen!==m.history.length)out.match.replay=m.history;
  if(m.end)out.match.seed=m.seed;
  return out;
 }
 request(token,x){
  this.tick();
  return this.atomic(()=>{
   if(x.cmd==='login'||x.cmd==='transfer')return this.login(x);
   if(x.cmd==='activate')return this.activate(token);
   const id=this.sql('SELECT id FROM profiles WHERE token=?').get(digest(token))?.id;
   check(id,'Нужен вход');
   let p=this.profile(id);
   const queued=this.get('queue',id);
   if(x.cmd==='cup')return cup(this,p,x);
   if(x.cmd==='social')return social(this,p,x);
   if(x.cmd==='status')return this.view(p,p.current||(!queued&&x.match||null),x);
   if(x.cmd==='collection'||x.cmd==='saveCollection'){
    const saved=this.sql('SELECT revision,data FROM collections WHERE profile=?').get(id);
    const revision=saved?.revision??0;
    const collection=saved?JSON.parse(saved.data):null;
    if(x.cmd==='collection')return {revision,collection};
    check(!p.current&&!queued,'Завершите бой или поиск');
    const incoming=validate(x.collection);
    const combined=collection?merge(collection,incoming):incoming;
    if(JSON.stringify(combined)===saved?.data)return {revision,collection};
    check(x.revision===revision,'Копия изменилась. Откройте коллекцию заново.');
    this.sql('INSERT OR REPLACE INTO collections VALUES(?,?,?)').run(id,revision+1,JSON.stringify(combined));
    return {revision:revision+1,collection:combined};
   }
   if(x.cmd==='squad'){
    check(!p.current&&!queued,'Состав закреплён до конца матча или поиска');
    check(x.teamRev===(p.teamRev||0),'Состав уже изменился. Обновите профиль');
    this.squad(p,x.team);this.update(p);
    return this.view(p);
   }
   if(x.cmd==='cancel'){
    if(queued)this.cancel(id);
    return this.view(p);
   }
   if(['find','invite','join'].includes(x.cmd)){
    if(p.current||queued)return this.view(p);
    check(validTeam(x.team),'Неверный состав');
    if(!this.ranked&&x.trainer!==undefined){
     check(Number.isSafeInteger(x.trainer)&&x.trainer>0,'Неверный уровень');
     p.casualLevel=x.trainer;
    }
    this.squad(p,x.team);this.update(p);
    if(x.cmd==='join'){
     check(typeof x.invite==='string'&&x.invite.length>0);
     const host=this.sql('SELECT id FROM queue WHERE invite=?').get(x.invite);
     check(host&&host.id!==id&&!blocked(this,id,host.id),'Приглашение истекло');
     this.pair(this.profile(host.id),p,'friend');
    }else if(x.cmd==='invite')this.queue(p,key());
    else{
     const event=x.event??null;
     check(event===null||typeof event==='string'&&Object.hasOwn(arenaEvents,event),'Событие недоступно');
     const me={level:level(p),power:power(p.team)};
     const [q]=this.sql('SELECT data FROM queue WHERE invite IS NULL').all().map(row=>JSON.parse(row.data))
       .filter(y=>(y.event??null)===event&&compatible(me,y)&&!blocked(this,id,y.id)).sort((a,b)=>Math.abs(me.power-a.power)-Math.abs(me.power-b.power)||a.since-b.since);
     if(q)this.pair(this.profile(q.id),p,'public',event);
     else this.queue(p,null,this.clock(),event);
    }
    return this.view(this.profile(id));
   }
   check(typeof x.match==='string');
   const m=this.get('matches',x.match);
   check(m&&m.ids.includes(id));
   const i=m.ids.indexOf(id);
   if(x.cmd==='rematch'){
    check(m.end&&!m.cup&&!blocked(this,...m.ids)&&p.last===m.id&&!p.current&&!queued&&m.mode!=='bot'&&this.clock()-m.end.at<90000);
    if(!m.rematch.includes(i))m.rematch.push(i);
    if(m.rematch.length===2){
     const other=this.profile(m.ids[1-i]);
     check(!other.current&&!this.get('queue',other.id)&&other.last===m.id);
     this.pair(p,other,'friend',m.state.event);
    }
   }else if(x.cmd==='submit'){
    check(typeof x.op==='string'&&/^[a-zA-Z0-9-]{8,64}$/.test(x.op));
    const old=Object.hasOwn(m.receipts[i],x.op)&&m.receipts[i][x.op];
    const payload=JSON.stringify([x.round,x.version,x.orders]);
    if(old){
     check(old===payload,'Операция изменена');
     return this.view(p,p.current||m.id,x);
    }
    check(active(m)&&isReady(m)&&this.clock()>=m.start&&this.clock()<m.deadline&&
     x.version===VERSION&&x.round===m.state.round&&!m.pending[i],'Раунд уже закрыт');
    check(valid(m.state,i,x.orders)&&x.orders.length,'Проверьте приказы');
    m.receipts[i][x.op]=payload;m.pending[i]=x.orders;
    this.step(m);
   }else if(x.cmd==='ready'){
    if(active(m)&&!m.ready[i]){
     m.ready[i]=true;
     if(isReady(m))this.begin(m);
    }
   }else if(x.cmd==='leave'){
    if(active(m)){
     if(isReady(m))this.finish(m,1-i,'Выход');
     else{m.ready[i]=false;this.abandon(m,'Выход')}
    }
   }else throw Error('Неизвестная команда');
   this.save(m);
   p=this.profile(id);
   return this.view(p,p.current||m.id,x);
  });
 }
}

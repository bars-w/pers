import {randomBytes} from 'node:crypto';
import {blocked} from './social.mjs';
import {validTeam} from '../dist/tactics.mjs';
const requireThat=(ok,message='Кубок недоступен')=>{if(!ok)throw Error(message)};
export function installCup(db){
 db.db.exec('CREATE TABLE IF NOT EXISTS cups(code TEXT PRIMARY KEY,expires INTEGER,data TEXT);CREATE TABLE IF NOT EXISTS seats(player TEXT PRIMARY KEY,code TEXT)');
}
export function cup(db,p,x){
 const now=db.clock(),sql=q=>db.sql(q);
 sql('DELETE FROM cups WHERE expires<=?').run(now);
 sql('DELETE FROM seats WHERE code NOT IN (SELECT code FROM cups)').run();
 const current=sql('SELECT code FROM seats WHERE player=?').get(p.id)?.code;
 const joining=x.action==='join',creating=x.action==='create';
 if(!current&&x.action==='status')return {room:null};
 requireThat(!(creating||joining)||!current,'Сначала выйдите из текущего кубка');
 const code=creating?randomBytes(8).toString('hex'):joining?x.code:current;
 requireThat(typeof code==='string'&&/^[a-f0-9]{16}$/.test(code));
 const record=sql('SELECT data FROM cups WHERE code=?').get(code);
 const r=creating?{slots:[null,null,null,null],ready:[0,0,0,0],rounds:[],expires:now+3600000}:record&&JSON.parse(record.data);
 requireThat(r);
 if(creating||joining){
  requireThat(!p.current&&!db.get('queue',p.id)&&!r.rounds.length);
  requireThat([0,1].includes(x.side));
  const place=r.slots.findIndex((v,i)=>!v&&Math.floor(i/2)===x.side);
  requireThat(place>=0,'В этой команде нет мест');
  requireThat(r.slots.every(id=>!id||!blocked(db,id,p.id)));
  r.slots[place]=p.id;
  sql('INSERT INTO seats VALUES(?,?)').run(p.id,code);
 }
 const seat=r.slots.indexOf(p.id);
 requireThat(seat>=0);
 const save=()=>sql('INSERT OR REPLACE INTO cups VALUES(?,?,?)').run(code,r.expires,JSON.stringify(r));
 const score=[0,0];
 let unfinished=false,match=null;
 const results=r.rounds.map(round=>round.map(id=>{
  const m=db.get('matches',id);
  if(!m.end){
   unfinished=true;
   if(m.ids.includes(p.id))match=id;
   return null;
  }
  const w=m.end.winner;
  if(w<2)score[w]+=2;
  if(w===2){score[0]++;score[1]++}
  return w;
 }));
 if(x.action==='leave'){
  requireThat(!unfinished,'Дождитесь окончания тура');
  if(!r.rounds.length){
   r.slots[seat]=null;r.ready.fill(0);
  }else if(r.rounds.length<2)r.cancelled=true;
  sql('DELETE FROM seats WHERE player=?').run(p.id);
  save();return {room:null};
 }
 if(x.action==='ready'){
  requireThat(!unfinished&&r.rounds.length<2&&!r.cancelled&&x.round===r.rounds.length);
  requireThat(!p.current&&!db.get('queue',p.id)&&validTeam(x.team));
  db.squad(p,x.team);db.update(p);
  r.ready[seat]=now+30000;
  if(r.slots.every(Boolean)&&r.ready.every(t=>t>now)){
   const players=r.slots.map(id=>db.profile(id));
   for(const a of players){
    requireThat(!a.current&&!db.get('queue',a.id),'Один из участников занят');
    requireThat(players.every(b=>a===b||!blocked(db,a.id,b.id)),'Состав недоступен');
   }
   const order=r.rounds.length?[3,2]:[2,3];
   const round=order.map((op,i)=>{
    const m=db.pair(players[i],players[op],'friend');
    m.cup=true;db.save(m);return m.id;
   });
   r.rounds.push(round);r.ready.fill(0);save();
   return cup(db,p,{action:'status'});
  }
 }
 if(creating||joining||x.action==='ready')save();
 return {room:{code,seat,score,results,match,unfinished,cancelled:!!r.cancelled,
  slots:r.slots.map((id,i)=>!id?'empty':r.ready[i]>now?'ready':'joined')}};
}

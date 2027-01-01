import {randomBytes} from 'node:crypto';
const code=()=>randomBytes(18).toString('hex');
const check=(x,msg='Действие недоступно')=>{if(!x)throw Error(msg)};
const pair=(a,b)=>[a,b].sort();
export function install(db){
 db.db.exec(`
 CREATE TABLE IF NOT EXISTS contacts (a TEXT,b TEXT,ref TEXT UNIQUE,askA INTEGER DEFAULT 0,askB INTEGER DEFAULT 0,stopA INTEGER DEFAULT 0,stopB INTEGER DEFAULT 0,PRIMARY KEY(a,b));
 CREATE INDEX IF NOT EXISTS contactsB ON contacts(b);
 CREATE TABLE IF NOT EXISTS complaints (match TEXT,author TEXT,subject TEXT,reason TEXT,at INTEGER,PRIMARY KEY(match,author));
 CREATE TABLE IF NOT EXISTS sharing (match TEXT PRIMARY KEY,link TEXT UNIQUE,leftOK INTEGER DEFAULT 0,rightOK INTEGER DEFAULT 0);
 `);
}
export function blocked(db,a,b){
 return !!db.sql('SELECT 1 FROM contacts WHERE a=? AND b=? AND (stopA OR stopB)').get(...pair(a,b));
}
export function social(db,p,x){
 const id=p.id,now=db.clock();
 const lookup=ref=>db.sql('SELECT * FROM contacts WHERE ref=? AND (a=? OR b=?)').get(ref,id,id);
 const list=()=>db.sql('SELECT * FROM contacts WHERE a=? OR b=?').all(id,id).flatMap(r=>{
  const left=r.a===id,mine=left?r.askA:r.askB,theirs=left?r.askB:r.askA;
  const state=(left?r.stopA:r.stopB)?'blocked':mine&&theirs?'friends':mine?'sent':theirs?'received':null;
  return state?[{ref:r.ref,state}]:[];
 });
 if(x.action==='list')return {contacts:list()};
 if(x.action==='watch'){
  check(typeof x.link==='string'&&/^[a-f0-9]{36}$/.test(x.link));
  const row=db.sql('SELECT match FROM sharing WHERE link=? AND leftOK AND rightOK').get(x.link);
  const m=row&&db.get('matches',row.match);
  check(m?.end&&now-m.end.at<30*86400000&&!blocked(db,...m.ids)&&!m.ids.some(v=>blocked(db,id,v)),'Повтор недоступен');
  return {replay:{history:m.history,state:m.state,winner:m.end.winner}};
 }
 let r,m;
 if(x.match){
  check(typeof x.match==='string');
  m=db.get('matches',x.match);
  check(m?.end&&m.ids.includes(id)&&m.ids.every(Boolean)&&now-m.end.at<30*86400000);
  const other=m.ids.find(v=>v!==id);
  if(x.action==='report'){
   check(['conduct','abuse','collusion'].includes(x.reason));
   db.sql('INSERT OR IGNORE INTO complaints VALUES(?,?,?,?,?)').run(m.id,id,other,x.reason,now);
   return {reported:true};
  }
  if(['share','unshare','permissions'].includes(x.action)){
   check(m.history.length,'Нет сыгранных раундов');
   const col=m.ids[0]===id?'leftOK':'rightOK';
   if(x.action==='share'){
    check(!blocked(db,id,other));
    db.sql('INSERT OR IGNORE INTO sharing(match,link) VALUES(?,?)').run(m.id,code());
    db.sql('UPDATE sharing SET '+col+'=1 WHERE match=?').run(m.id);
   }else if(x.action==='unshare'){
    db.sql('UPDATE sharing SET '+col+'=0,link=? WHERE match=?').run(code(),m.id);
   }
   const s=db.sql('SELECT * FROM sharing WHERE match=?').get(m.id);
   return {allowed:!!s?.[col],link:s?.leftOK&&s.rightOK&&!blocked(db,id,other)?s.link:null};
  }
  const [a,b]=pair(id,other);
  db.sql('INSERT OR IGNORE INTO contacts(a,b,ref) VALUES(?,?,?)').run(a,b,code());
  r=db.sql('SELECT * FROM contacts WHERE a=? AND b=?').get(a,b);
 }else{
  check(typeof x.ref==='string');
  r=lookup(x.ref);
 }
 check(r);
 const mine=r.a===id?'A':'B';
 if(x.action==='add'){
  check(!r.stopA&&!r.stopB,'Контакт недоступен');
  db.sql('UPDATE contacts SET ask'+mine+'=1 WHERE ref=?').run(r.ref);
 }else if(x.action==='block'){
  db.sql('UPDATE contacts SET stop'+mine+'=1,askA=0,askB=0 WHERE ref=?').run(r.ref);
  db.sql('DELETE FROM sharing WHERE match IN (SELECT match FROM ledger WHERE account=? AND opponent=?)').run(r.a,r.b);
 }else if(x.action==='unblock'){
  db.sql('UPDATE contacts SET stop'+mine+'=0 WHERE ref=?').run(r.ref);
 }else if(x.action==='remove'){
  db.sql('UPDATE contacts SET askA=0,askB=0 WHERE ref=?').run(r.ref);
 }else throw Error('Неизвестная команда');
 return {contacts:list()};
}

import assert from 'node:assert/strict';
import {Matches} from '../server/matches.mjs';
import {defaults} from '../dist/meta.mjs';
import {mayImport} from '../dist/arena-profile.mjs';

let now=1770000000000;
const arena=new Matches(':memory:',{clock:()=>now});
const api=(who,cmd,extra={})=>arena.request(who?.token||'',{cmd,...extra});
try{
 const original=api(null,'login');
 const party=[1,0,3,7];
 assert.throws(()=>api(original,'squad',{team:[1,1,2,3],teamRev:0}),/состав/);
 assert.equal(api(original,'squad',{team:party,teamRev:0}).profile.teamRev,1);
 assert.throws(()=>api(original,'squad',{team:[0,1,2,3],teamRev:0}),/изменился/);
 const prepare=()=>api(null,'transfer',{recover:original.code});
 const dropped=prepare();
 assert.throws(()=>api(dropped,'status'),/Нужен вход/);
 assert.deepEqual(api(original,'status').profile.team,party);
 const timed=prepare();
 assert.throws(()=>api(dropped,'activate'),/истёк/);
 now+=120001;
 assert.throws(()=>api(timed,'activate'),/истёк/);
 assert.deepEqual(api(original,'status').profile.team,party);
 const active=prepare();
 api(active,'activate');
 // Simulate losing the response after the commit and retry the exact activation.
 assert.deepEqual(api(active,'activate'),{ok:true});
 assert.throws(prepare,/Неверный код/);
 assert.throws(()=>api(original,'status'),/Нужен вход/);
 assert.deepEqual(api(active,'status').profile.team,party);
 const p=arena.sql('SELECT data FROM profiles').get();
 assert.equal(JSON.parse(p.data).transfers,1);
 assert(!p.data.includes(original.code)&&!p.data.includes(active.token)&&!p.data.includes(active.code));
 api(active,'find',{team:party});
 assert.throws(()=>api(active,'squad',{team:[0,1,2,3],teamRev:1}),/закреплён/);
 api(active,'cancel');
 assert.equal(api(active,'squad',{team:[0,1,2,3],teamRev:1}).profile.teamRev,2);
 const local=defaults();
 assert(mayImport(local,party));
 assert(!mayImport(local,[0,1,2,45]));
 local.extra.expeditions.push({beast:1});
 assert(!mayImport(local,party));assert(!mayImport(local,null));
 console.log('v22 • two-phase transfer, lost response, expiration, repeated activation, old device and squad conflict OK');
}finally{arena.db.close()}

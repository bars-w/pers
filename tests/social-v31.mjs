import {socialReport} from "../scripts/social-report.mjs";
import assert from 'node:assert/strict';
import {Matches} from '../server/matches.mjs';
import {VERSION} from '../dist/tactics.mjs';
let now=1770000000000;
const db=new Matches(':memory:',{clock:()=>now,ranked:true});
const team=[0,1,2,3],users=Array.from({length:5},()=>db.request('',{cmd:'login'}).token);
const ask=(i,cmd,extra={})=>db.request(users[i],{cmd,...extra});
const cup=(i,action,extra={})=>ask(i,'cup',{action,...extra}).room;
const social=(i,action,extra={})=>ask(i,'social',{action,...extra});
try{
 const {code}=cup(0,'create',{side:0});
 for(let i=1;i<4;i++)cup(i,'join',{code,side:i>>1});
 assert.throws(()=>cup(4,'join',{code,side:1}));
 const played=[];
 for(let round=0;round<2;round++){
  for(let i=0;i<4;i++)cup(i,'ready',{round,team});
  for(let i=0;i<2;i++){
   const j=round?3-i:2+i;
   const match=cup(i,'status').match;
   assert(match);assert.equal(cup(j,'status').match,match);
   played.push(match);
   for(const n of [i,j])ask(n,'ready',{match});
   for(const [n,a] of [[i,0],[j,4]])ask(n,'submit',{match,version:VERSION,round:1,op:'operation-01',orders:[{a,k:'guard',t:a}]});
   ask(j,'leave',{match});
  }
 }
 assert.deepEqual(cup(1,'status').score,[8,0]);
 assert.equal(ask(0,'status').profile.rating,1000);
 assert.equal(ask(0,'status').profile.medals,0);
 assert.throws(()=>cup(2,'ready',{round:2,team}));
 for(let i=0;i<4;i++)cup(i,'leave');
 const match=played[0];
 assert.throws(()=>social(4,'add',{match}));
 assert.equal(social(0,'add',{match}).contacts[0].state,'sent');
 const {ref}=social(2,'list').contacts[0];
 assert.equal(social(2,'add',{ref}).contacts[0].state,'friends');
 assert.throws(()=>social(4,'remove',{ref}));
 assert.equal(social(0,'share',{match}).link,null);
 const {link}=social(2,'share',{match});
 const replay=social(4,'watch',{link}).replay;
 assert.equal(replay.history.length,1);
 assert(!/pending|receipts|token|rematch/.test(JSON.stringify(replay)));
 social(0,'unshare',{match});assert.throws(()=>social(4,'watch',{link}));
 const fresh=social(0,'share',{match}).link;
 assert.notEqual(fresh,link);
 for(let i=0;i<2;i++)social(0,'report',{match,reason:'conduct'});
 assert.equal(db.sql('SELECT count(*) n FROM complaints').get().n,1);
 const report=socialReport(db.db,now+1);assert.equal(report.matches,4);assert.equal(report.reportsPer100,25);
 social(0,'block',{ref});
 assert.throws(()=>social(4,'watch',{link:fresh}));
 assert.throws(()=>social(2,'add',{ref}));
 const invite=ask(2,'invite',{team}).queue.invite;
 assert.throws(()=>ask(0,'join',{team,invite}));
 ask(2,'cancel');
 assert(ask(0,'find',{team}).queue);assert(ask(2,'find',{team}).queue);
 social(0,'unblock',{ref});assert.equal(social(2,'list').contacts.length,0);
 console.log('2v2, 4 matches, contacts, private replays, revocation, reports and blocking OK');
}finally{db.db.close()}

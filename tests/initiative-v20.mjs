import assert from 'node:assert/strict';
import * as B from '../dist/battle.mjs';
import {defaults} from '../dist/meta.mjs';

const order=b=>[b.turn,...b.queue];
function setup(lead,mode='arena'){
 let draws=0;
 const b=B.createBattle(defaults(),mode,()=>++draws===5?(lead?.5:.49):.25);
 assert.equal(draws,5);
 assert.equal(b.firstSide,lead);
 b.keeperUsed=true;
 b.round=0;b.queue=[];
 for(const u of b.units){u.speed=12;u.energy=40;u.hp=u.max=100;}
 return b;
}
for(const lead of [0,1]){
 const front=lead?'e':'p',other=lead?'p':'e';
 for(const mode of ['campaign','arena','trial','event']){
  const b=setup(lead,mode);
  b.units.reverse();
  for(let round=1;round<=25;round++){
   B.advance(b);
   const sequence=[0,1,2,3].flatMap(i=>round%2?[front+i,other+i]:[other+i,front+i]);
   assert.equal(b.round,round);assert.deepEqual(order(b),sequence);
   for(const id of sequence.slice(1)){
    B.advance(b);assert.equal(b.turn,id);
   }
  }
  B.advance(b);
  assert.equal(b.result,lead===1);assert.equal(b.turn,null);
 }
 // Unequal groups, haste expiration and KO. Rounding must merge 0.1+0.2
 // with 0.3 but never a real speed advantage.
 const b=setup(lead);
 B.getUnit(b,'p3').hp=0;
 B.getUnit(b,'e2').haste=1;
 B.getUnit(b,'p2').speed+=.0001;
 B.getUnit(b,'p1').speed=.1+.2;
 B.getUnit(b,'e1').speed=.3;
 B.advance(b);
 assert.deepEqual(order(b),['e2','p2',front+'0',other+'0','e3',front+'1',other+'1']);
 assert.equal(B.getUnit(b,'e2').haste,0);
 b.queue=[];B.advance(b);
 assert.equal(b.turn,'p2');
 assert.equal(new Set(order(b)).size,7);
 const skipped=setup(lead);
 B.getUnit(skipped,front+'0').stun=1;
 B.getUnit(skipped,other+'0').burn=1;
 B.getUnit(skipped,other+'0').burnDamage=100;
 B.advance(skipped);
 assert.equal(skipped.turn,front+'1');
 assert.deepEqual(skipped.turnEvents.map(e=>e.kind),['skip','burnTick']);
 for(const side of [0,1]){
  const close=setup(lead);
  close.round=25;
  close.units.find(u=>u.side===side).hp--;
  B.advance(close);assert.equal(close.result,side===1);
 }
}
console.log('All modes, both starting sides, 25 rounds, slot order, unequal speeds, haste, skip, burn and HP tiebreak OK');

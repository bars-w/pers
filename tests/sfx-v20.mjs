import assert from 'node:assert/strict';
import {ELEMENTS,ROSTER} from '../dist/data.mjs';
import {defaults,normalizeState} from '../dist/meta.mjs';
import {duelCue,impactCues,renderCue,SoundEffects} from '../dist/sfx.mjs';

const names=['intercept','restore','shock','scorch','tap','close','cast','fail','network','win','loss','reward','wood','metal','crystal',...ELEMENTS.map(e=>e.id)];
for(const rate of [22050,44100,48000,96000]){
 const sounds=new Set();
 for(const key of names){
  const samples=renderCue(key,rate);
  let squares=0,peak=0;
  for(const sample of samples){
   peak=Math.max(peak,Math.abs(sample));squares+=sample*sample;
  }
  assert(peak<1&&peak>.025,key+' peak '+peak);
  assert(Math.sqrt(squares/samples.length)>.009,key+' too quiet');
  assert(samples.length<=rate*.6);
  assert.equal(samples[0],0);assert(Math.abs(samples.at(-1))<.0001);
  sounds.add(samples.length+'-'+squares.toFixed(5));
 }
 assert.equal(sounds.size,names.length);
}
for(const b of ROSTER){
 assert(names.includes(b.element));
 const hit=events=>impactCues({actor:{b},events});
 assert.deepEqual(hit([{kind:'damage',n:10}]),[b.element]);
 assert.deepEqual(hit([{kind:'shield'},{absorbed:9}]),[b.element,'metal']);
 assert.deepEqual(hit([{kind:'damage',absorbed:9}]),[b.element,'metal']);
}
const s=defaults();
delete s.settings.volume;
assert.equal(normalizeState(s).settings.volume,65);
for(const [value,expected] of [[-1,0],[111,100],[41.7,42],[null,65],['50',65]]){
 s.settings.volume=value;s.settings.sound=false;
 const {settings}=normalizeState(s);
 assert.equal(settings.volume,expected);assert(!settings.sound);
}
const fx=new SoundEffects();
fx.configure(defaults().settings,false);
fx.play('tap'); // No window or audio hardware in Node.
assert(!fx.ctx);
console.log('22 distinct short effects, four sample rates, 20 heroes, absorption, migration and silent fallback OK');

assert.equal(duelCue([{kind:'damage'}],'ember'),'scorch');
assert.equal(duelCue([{kind:'heal',n:12}],'tide'),'restore');
assert.equal(duelCue([{kind:'heal',n:0}],'tide'),'tide');
assert.equal(duelCue([{kind:'stun'}],'volt'),'shock');
assert.equal(duelCue([{kind:'shield'},{kind:'block'}],'terra'),'intercept');

const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {options,allowSoftware,software}=require('./fixtures/webgl.cjs');
const fs=require('node:fs');
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch(options(['--disable-webgl']));
 try{
  const p=await browser.newPage({viewport:{width:360,height:720},serviceWorkers:'block',reducedMotion:'no-preference'});
  await allowSoftware(p);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  // Drive the real board and renderer without an online opponent or a timer.
  const source=fs.readFileSync('dist/arena-ui.mjs','utf8').replace(/boot\(\);\s*$/,`
   window.setup=(id,k)=>{ locked=false;
    view.clear();
    const team=[id,...[0,1,2,3].filter(n=>n!==id).slice(0,3)];
    b=T.create([team,[4,7,5,6]]);
    for(const u of b.units){u.hp-=20;u.energy=100}
    const o=T.choices(b,b.units[0]).find(o=>o.k===k&&o.t!==0)||T.choices(b,b.units[0]).find(o=>o.k===k);
    const res=T.resolve(b,[[o],[]],{capture:true});
    const frame=res.frames[0];
    board(b);
    window.run=(speed,reduced)=>{
     view.clear();view.reduced=reduced;
     view.begin(b,frame.state,res.events.slice(0,frame.end),o,760/speed);
     view.impact();
     for(const u of frame.state.units){
      const tile=document.querySelector('[data-unit="'+u.id+'"]');
      const value=Number(tile.querySelector('.info .life + b').firstChild.nodeValue);
      const bar=parseFloat(tile.querySelector('.life').style.getPropertyValue('--hp'));
      if(value!==u.hp||Math.abs(bar-u.hp/u.max*100)>.001)throw Error('Stale HP on unit '+u.id);
     }
     return {events:res.events.slice(0,frame.end),element:T.hero(b.units[0]).element,actual:document.querySelector('.duel-mark.source')?.dataset.effect,
      contacts:[...document.querySelectorAll('.duel-mark.contact')].map(e=>e.dataset.effect),
      curves:document.querySelectorAll('.echoes svg:not(.duel-mark)').length};
    };
   };window.setup(0,0);`);
  await p.route('**/arena-ui.mjs',r=>r.fulfill({contentType:'text/javascript',body:source}));
  await p.goto('http://127.0.0.1:'+server.address().port+'/duel.html');
  await p.waitForSelector(software?'#map.has-rigs':'.figure.decoded',{timeout:15000});
  const ids=await p.evaluate(async()=>(await import('./data.mjs')).ROSTER.map(h=>h.id));
  const seen=new Set();
  for(const id of ids){
   for(let k=0;k<4;k++){
    const rows=await p.evaluate(([id,k])=>{
     window.setup(id,k);
     return [1,2].flatMap(speed=>[false,true].map(reduced=>window.run(speed,reduced)));
    },[id,k]);
    for(const [i,r] of rows.entries()){
     assert.equal(r.actual,r.element);
     assert.deepEqual(r.contacts,rows[0].contacts);
     if(i%2)assert.equal(r.curves,0);
     if(k===0)assert(r.contacts.length>0,JSON.stringify([id,r]));
     seen.add(r.actual);
    }
   }
  }
  assert.equal(seen.size,7);assert.equal(ids.length,20);
  if(process.env.QA_SHOTS){
   for(const id of [0,1,2,3]){
    await p.evaluate(id=>window.setup(id,1),id);
    await p.waitForTimeout(500);
    await p.evaluate(()=>window.run(1,true));
    await p.locator('#map').screenshot({path:process.env.QA_SHOTS+'/'+id+'.png'});
   }
  }
  assert.deepEqual(errors,[]);
  console.log('20 heroes × 4 skills × 2 speeds × 2 motion settings OK');
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

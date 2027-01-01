const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-webgl']});
 try{
  const p=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(8000);
  const cmd=k=>p.click('[data-cmd="'+k+'"]');
  await p.goto('http://127.0.0.1:'+server.address().port+'/duel.html?play=train');
  await cmd('practice');await cmd('series-field');
  await p.waitForSelector('#place:text("1/10")');
  for(let n=1;n<=10;n++){
   // Replay a legal completed match through the regular session restore.
   await p.evaluate(async()=>{
    const P=await import('./practice.mjs'),T=await import('./tactics.mjs');
    const {config}=P.restore(sessionStorage.getItem('beast.practice'));
    const history=[];let b=P.start(config);
    while(b.winner===null){
     const plans=[T.plan(b,0,1,T.rng(b.round)),P.opponent(config,b)];
     history.push({before:b,plans,timeout:[false,false]});
     b=T.resolve(b,plans).state;
    }
    sessionStorage.setItem('beast.practice',P.snapshot(config,history,[],false,false));
   });
   await p.reload();await cmd('seriesResult');
   assert.match(await p.innerText('dialog'),new RegExp('Серия · '+n+' / 10'));
   assert.equal(await p.locator('dialog details p').count(),n);
   if(n<10)await cmd('reason-1');
   else await cmd('freeAfter');
  }
  await p.waitForSelector('[data-key="guard"]');
  assert(!/\/10/.test(await p.innerText('#place')));
  await p.click('#more');await cmd('rules');
  assert.match(await p.innerText('dialog'),/Как ответить сопернику/);
  assert.deepEqual(errors,[]);
  console.log('10 games, reload, next arena, summary and free practice OK');
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

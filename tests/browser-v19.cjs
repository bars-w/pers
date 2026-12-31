// Run from the repository root with CHROME_BIN and playwright-core.
const {chromium}=require('playwright-core');
const path=require('node:path');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-webgl']});
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
 try{
  const errors=[];
  p.setDefaultTimeout(20000);
  p.on('pageerror',err=>errors.push(err.message));
  let intercept;
  await p.route('**/*',async r=>{
   const url=new URL(r.request().url());
   if(url.host!=='beast.test')return r.abort();
   const name=url.pathname==='/'?'index.html':url.pathname.slice(1);
   if(name==='arena.mjs'&&intercept){
    const handle=intercept;
    intercept=null;
    if(await handle()==='fail')return r.abort();
   }
   const mime={'.mjs':'text/javascript','.js':'text/javascript','.woff2':'font/woff2'};
   await r.fulfill({path:path.join('dist',name),contentType:mime[path.extname(name)]});
  });
  await p.addInitScript(()=>{
   Date.now=()=>Number(sessionStorage.clock)||Date.UTC(2027,0,24,23,59);
   const set=Storage.prototype.setItem;
   Storage.prototype.setItem=function(key,value){
    if(key==='beastbreak:v1'&&window.rejectEntry&&JSON.parse(value).tickets===4)
     throw new DOMException('Full','QuotaExceededError');
    set.call(this,key,value);
    if(key==='beastbreak:v1'&&window.pauseOnWin&&JSON.parse(value).wins){
     window.pauseOnWin=false;
     window.dispatchEvent(new Event('beast:pause'));
    }
   };
  });
  const click=sel=>p.locator(sel).first().click();
  const double=sel=>p.locator(sel).first().evaluate(btn=>{btn.click();btn.click()});
  const state=()=>p.evaluate(()=>JSON.parse(localStorage['beastbreak:v1']));
  const reload=async()=>{await p.reload();await p.waitForSelector('.city')};
  const signal=name=>p.evaluate(name=>window.dispatchEvent(new Event('beast:'+name)),name);
  const event='[data-meta=eventFight]';
  const events=()=>click('#home [data-nav=events]');
  const arena=()=>p.waitForSelector('#battle.active .battle-label');
  const gate=async()=>{
   let release;
   const blocked=new Promise(r=>release=r);
   intercept=()=>blocked;
   await events();
   const request=p.waitForRequest('**/arena.mjs');
   await double(event);await request;
   return release;
  };
  await p.goto('https://beast.test/');
  for(const reason of ['cancel','pause','fail','midnight']){
   const release=await gate();
   if(reason==='cancel')await click('.match-load [data-act=close]');
   if(reason==='pause')await signal('pause');
   if(reason==='midnight')await p.evaluate(()=>sessionStorage.clock=String(Date.UTC(2027,0,25)));
   release(reason);
   if(reason==='fail')await p.waitForSelector('.modal [data-mode=event]');
   else await p.evaluate(()=>import('./arena.mjs').then(()=>true));
   if(reason==='pause')await signal('resume');
   await p.waitForSelector('.match-load',{state:'detached'});
   assert.equal((await state()).tickets,5);
   assert.equal(await p.locator('#battle.active,#battleCanvas canvas').count(),0);
   await reload();
   assert.equal((await state()).tickets,5);
  }
  assert.equal((await state()).season.id,'season-2');
  await events();
  await p.evaluate(()=>window.rejectEntry=true);
  await double(event);
  await p.waitForSelector('.modal [data-mode=event]');
  assert.match(await p.locator('.modal').innerText(),/сохранить вход/);
  assert.equal((await state()).tickets,5);
  await p.evaluate(()=>window.rejectEntry=false);
  await double('.modal [data-mode=event]');await arena();
  assert.equal((await state()).tickets,4);
  await click('#battleTop [data-nav=home]');await double('[data-act=retreat]');
  await reload();
  const lost=await state();
  assert.equal(lost.tickets,4);assert.equal(lost.battles,1);assert.equal(lost.history.length,1);
  assert(lost.history[0].forfeit);assert.deepEqual(lost.history[0].reward,{});
  await events();await click('#events [data-nav=trial]');
  await double('[data-system=trialBattle]');await arena();await reload();
  assert.equal((await state()).extra.trial.attempts,4);
  assert.equal((await state()).tickets,4);
  console.log('Cancel, pause, network error, UTC rollover, storage error, retry, event and trial entries OK');

  // A strong fixture makes the campaign result quick. Keep all four slots full.
  await p.evaluate(async()=>{
   const M=await import('./meta.mjs'),s=M.load();
   for(const id of s.team){s.owned[id].level=15;s.owned[id].ranks.fill(5)}
   M.addChest(s,'scout',4);M.save(s);
  });
  await reload();
  await signal('pause');
  await double('#home [data-meta=progressTab][data-id=mail]');
  assert.equal(await p.locator('#home.active').count(),1);
  await signal('resume');
  await click('#home [data-meta=progressTab][data-id=mail]');
  await double('[data-meta=mailClaim][data-id=welcome-v2]');
  await reload();
  const before=await state();
  assert.equal(before.gold,lost.gold+700);assert.equal(before.reserve.scout,1);
  await p.evaluate(()=>window.pauseOnWin=true);
  await double('#home [data-mode=campaign]');await arena();
  await click('[data-act=speed]');await click('[data-act=auto]');
  await p.waitForFunction(()=>window.pauseOnWin===false);
  await p.waitForTimeout(1000);
  assert.equal(await p.locator('.result-pane').count(),0);
  const saved=await state();
  assert.equal(saved.battles,2);assert.equal(saved.wins,1);
  assert.equal(saved.gold,before.gold+saved.history[0].reward.gold);
  assert.equal(saved.chests.length,4);
  assert.equal(Object.values(saved.reserve).reduce((a,b)=>a+b,0),2);
  await signal('resume');await signal('resume');
  await p.waitForSelector('.result-pane');
  assert.equal(await p.locator('.result-pane').count(),1);
  await reload();
  assert.deepEqual(await state(),saved);
  await events();
  await click('#events [data-nav=eventpass]');
  await click('#eventpass [data-system=eventPassBuy]');
  await p.evaluate(()=>sessionStorage.clock=String(Date.UTC(2027,1,1)));
  await double('.modal [data-system=eventPassConfirm]');
  await reload();
  const rolled=await state();
  assert.notEqual(rolled.extra.eventPass.id,saved.extra.eventPass.id);
  assert(!rolled.extra.eventPass.premium);
  assert.equal(rolled.gems,saved.gems);
  assert.deepEqual(errors,[]);
  console.log('Double mail claim, full slots, pause at victory, repeated resume, reload and stale event offer OK');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

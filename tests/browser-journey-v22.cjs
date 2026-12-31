// Exercise the normal app with real clocks, clicks and a fresh profile.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
  args:['--disable-dev-shm-usage','--disable-gpu','--disable-webgl']});
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
 const state=()=>p.evaluate(async()=>(await import('./meta.mjs')).load());
 const click=selector=>p.locator(selector).first().click({timeout:15000});
 const shot=async n=>{
  if(process.env.QA_SHOTS)await p.screenshot({path:path.join(process.env.QA_SHOTS,'journey-'+n+'.png')});
 };
 try{
  await p.goto(origin);
  await click('#home .path-entry');
  assert(await p.locator('#app').evaluate(app=>app.inert));
  assert(await p.locator('.modal').evaluate(root=>root.contains(document.activeElement)));
  await p.keyboard.press('Escape');
  assert(await p.locator('#home .path-entry').evaluate(el=>el===document.activeElement));
  await click('#home .path-entry');
  await shot('start');
  await click('.modal [data-act="battle"][data-mode="campaign"]');
  await click('#battleTop .fast');
  await click('#battleTop .auto');
  await p.waitForSelector('#battleStage.acting');
  await shot('fight');
  await p.evaluate(()=>window.dispatchEvent(new Event('beast:pause')));
  assert.equal(await p.locator('#battle.on-hold').count(),1);
  const before=await p.locator('#battleNotice').innerText();
  await p.waitForTimeout(1400);
  assert.equal(await p.locator('#battleNotice').innerText(),before);
  await p.evaluate(()=>window.dispatchEvent(new Event('beast:resume')));
  await click('#battleTop [data-nav="home"]');
  assert.equal(await p.locator('#battle.on-hold').count(),1);
  const hp=await p.locator('#battleLabels').innerHTML();
  await p.waitForTimeout(1000);
  assert.equal(await p.locator('#battleLabels').innerHTML(),hp);
  await click('.modal .close');
  assert.equal(await p.locator('#battle.on-hold').count(),0);
  await p.waitForSelector('.modal [data-act="journey"]',{timeout:150000});
  await shot('result');
  const settled=await state();
  assert.equal(settled.battles,1);assert.equal(settled.finishedBattle,true);
  assert.equal(settled.openedChest,false);
  assert.equal(settled.history[0].mode,'campaign');
  await click('.modal [data-act="journey"]');
  await shot('second');
  await click('.modal [data-act="firstBox"],.modal [data-act="firstGift"]');
  await shot('choice');
  const id=await p.locator('.mx-loot-preview').getAttribute('data-box');
  const chest=(await state()).chests.find(c=>c.id===id);
  assert.equal((await state()).keys,settled.keys,'only the player can choose to spend a key');
  const cost=await p.evaluate(async type=>(await import('./meta.mjs')).CHESTS[type].keys,chest.type);
  await click('.modal [data-meta="speedChest"][data-method="keys"]');
  assert.equal((await state()).keys,settled.keys-cost);
  await click('.modal [data-meta="openChest"]');
  await shot('loot');
  const loot=await state();
  assert(loot.openedChest);
  assert.equal(loot.chests.some(c=>c.id===id),false);
  assert.equal(loot.daily.counters.battleChest,1);
  assert.equal(loot.keys>=settled.keys-cost,true);
  await click('.loot-modal .path-next');
  const level='.modal [data-meta="beastLevel"]';
  const hero=await p.locator(level).first().getAttribute('data-id');
  assert.ok(loot.owned[hero]);
  await shot('level');
  await click(level);
  const upgraded=await state();
  assert.equal(upgraded.owned[hero].level,loot.owned[hero].level+1);
  assert.ok(upgraded.gold<loot.gold);
  assert.equal(upgraded.battles,1);assert.equal(upgraded.daily.counters.battleChest,1);
  await click('.modal .close');
  await p.reload();
  await p.waitForSelector('#home .path-entry');
  assert.match(await p.locator('.path-entry').innerText(),/Школа/);
  assert.equal((await state()).owned[hero].level,2);
  await p.evaluate(async()=>{
   const M=await import('./meta.mjs'),s=M.load();
   M.save({...s,gold:9999999999,gems:12000000,essence:123456});
  });
  await p.reload();
  await p.waitForSelector('#home .path-entry');
  await p.evaluate(()=>document.fonts.ready);
  for(const [width,height] of [[320,568],[568,320],[844,390],[390,844],[768,1024],[1280,720]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(100);
   const broken=await p.evaluate(()=>{
    const elements=document.querySelectorAll('.city .path-entry,.sky-link,.rail .nav,.funds button,#settingsBtn,.city .duel');
    return [...elements].flatMap(el=>{
     const b=el.getBoundingClientRect();
     if(!b.width)return [];
     const top=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
     if(!el.contains(top)||b.x<0||b.y<0||b.right>innerWidth+1||b.bottom>innerHeight+1||b.height<24||b.width<24)
      return [[el.innerText,b.toJSON(),top?.className]];
     return [];
    });
   });
   await shot('completed-'+width);
   assert.deepEqual(broken,[],width+'×'+height+' '+JSON.stringify(broken));
  }
  assert.match(await p.locator('#gold').evaluate(el=>el.parentElement.title),/9.999.999.999/);
  await click('.path-entry');
  await click('.path-guide a');
  await p.waitForURL(/play=academy/);
  await p.waitForSelector('#map .actor');
  assert.deepEqual(errors,[]);
  console.log('v22 • campaign, pause, consent to pay '+cost+' key(s), chest, upgrade, reload and academy at six sizes OK');
 }catch(e){console.error(errors);await shot('failed');throw e}
 finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)});

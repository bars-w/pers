// Fresh, disposable Chromium profile. The fixtures only change local game state.
// Run from the repository root with CHROME_BIN and playwright-core.
const {chromium}=require('playwright-core');
const fs=require('node:fs/promises'),path=require('node:path');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1.5,serviceWorkers:'block'});
 const errors=[];
 try{
  const pictures=process.env.QA_SHOTS;
  const shot=async(name)=>{if(pictures)await p.screenshot({path:path.join(pictures,name+'.jpg'),quality:90})};
  p.setDefaultTimeout(15500);
  p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  await p.route('**/*',async r=>{
   const u=new URL(r.request().url()),name=u.pathname==='/'?'index.html':u.pathname.slice(1);
   if(u.host!=='beast.test'||name.includes('..'))return r.abort();
   await r.fulfill({body:await fs.readFile(path.join('dist',name)),
    contentType:{'.mjs':'text/javascript','.js':'text/javascript','.webp':'image/webp','.woff2':'font/woff2','.html':'text/html','.css':'text/css'}[path.extname(name)]});
  });
  await p.addInitScript(()=>{
   const animate=Element.prototype.animate;
   window.accents=[];
   Element.prototype.animate=function(...args){
    const anim=animate.apply(this,args);
    window.accents.push({node:this,anim});
    return anim;
   };
  });
  const click=sel=>p.locator(sel).first().click();
  const nav=name=>click('.rail [data-nav='+name+']');
  const state=()=>p.evaluate(async()=>(await import('./meta.mjs')).load());
  const close=()=>click('.modal .close');
  const reacted=async sel=>{
   assert(await p.evaluate(sel=>accents.some(x=>x.node.matches(sel)),sel),'Missing motion '+sel);
   await p.evaluate(()=>{window.accents=[];});
  };
  const reload=async()=>{await p.reload();await p.waitForSelector('.city')};
  const reachable=async()=>{
   const ok=await p.locator('.loot-end').evaluate(el=>{
    const rect=el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
   });
   assert(ok,'loot footer must be visible');
  };
  await p.goto('https://beast.test/');
  if(process.argv.includes('--reduce')){
   await p.emulateMedia({reducedMotion:'reduce'});
   await click('.coffer.gift');await click('[data-meta=chestDialog]');
   await click('[data-meta=speedChest]');await click('[data-meta=openChest]');
   assert.equal(await p.locator('.loot-end').innerText(),'Готово');await click('.loot-end');
   await nav('collection');await click('#collection [data-act=bookPage]:enabled');
   await click('.book-party .portrait-card');
   await click('.modal [data-meta=beastLevel]');await close();
   await nav('team');await click('#team [data-act=swap]');await click('.modal [data-act=chooseSwap]');
   await nav('shop');await click('.fortune');await click('[data-act=confirmLot]');await close();
   await nav('sanctuary');await click('.temple.forge');await click('.modal [data-system=building]');await close();
   await click('.departure');await click('.modal [data-system=expPick]:enabled');await click('.modal [data-system=expSend]');await close();
   await nav('home');
   const s=await state();
   assert.equal(s.owned[0].level,2);assert.equal(s.team[0],4);assert.equal(s.gems,125);
   assert.equal(s.extra.sanctuary.buildings.forge,1);assert.equal(s.extra.expeditions.length,1);
   assert.equal(await p.evaluate(()=>accents.length),0);
   assert.deepEqual(errors,[]);
   console.log('All six screens with reduced motion, no WAAPI accents, actions saved OK');
   return;
  }
  await click('.coffer.gift');await reacted('.coffer');
  await click('[data-meta=chestDialog]');await click('[data-meta=speedChest]');
  await click('[data-meta=openChest]');
  await p.waitForSelector('.treasure.scout');
  assert.equal((await state()).chests.length,0);
  assert(await p.locator('.chest-lid').evaluate(el=>el.getAnimations().length>0));
  await click('.loot-end');
  assert.equal(await p.locator('.loot-end').innerText(),'Готово');await reachable();
  const once=await state();
  await reload();
  assert.equal((await state()).gold,once.gold);
  assert.equal(await p.locator('[data-meta=chestDialog]').count(),0);
  assert.equal((await state()).daily.counters.battleChest,1);
  console.log('Gift, speed, reveal, skip and reload without a duplicate OK');
  await p.evaluate(async()=>{
   const M=await import('./meta.mjs'),s=M.load();
   for(const type of ['legend','royal','veteran','scout'])M.addChest(s,type);
   for(const c of s.chests)c.readyAt=Date.now()-1;
   M.addChest(s,'scout',6);M.addChest(s,'royal',2);M.save(s);
  });
  await reload();
  for(const [i,type] of ['legend','royal','veteran'].entries()){
   if(i===2)await p.emulateMedia({reducedMotion:'reduce'});
   const id=(await state()).chests[0].id;
   await click('#home .coffer[data-id="'+id+'"]');await click('[data-meta=openChest]');
   await p.waitForSelector('.treasure.'+type);
   if(i===0){
    await p.waitForSelector('.loot-modal.revealed');
    await shot('treasure');
    for(const [width,height] of [[320,568],[844,390],[390,844]]){
     await p.setViewportSize({width,height});await reachable();
    }
   }else if(i===1){
    const gold=(await state()).gold;
    await reload();assert.equal((await state()).gold,gold);continue;
   }else{
    assert.equal(await p.locator('.loot-end').innerText(),'Готово');
    assert.equal(await p.locator('.treasure').evaluate(el=>el.getAnimations({subtree:true}).length),0);
   }
   await click('.loot-end');
  }
  await click('.all-chests');await click('[data-meta=startReserve]');
  const run=(await state()).reserveRun;assert.equal(run.types.length,8);
  await reload();assert.equal((await state()).reserveRun.id,run.id);
  await click('.all-chests');await p.waitForSelector('.workshop');
  assert.equal(await p.locator('.workshop progress').count(),1);
  await shot('workshop');
  await p.evaluate(async()=>{const M=await import('./meta.mjs'),s=M.load();s.reserveRun.readyAt=Date.now()-1;M.save(s)});
  await reload();await click('.all-chests');await click('[data-meta=claimReserve]');
  await reachable();
  assert.equal((await state()).reserveRun,null);
  assert.equal((await state()).daily.counters.battleChest,12);
  await click('.loot-end');await reload();assert.equal((await state()).daily.counters.battleChest,12);
  console.log('All four rarities, reduced motion, queue persistence, batch and interruption OK');
  await nav('collection');await click('#collection [data-act=bookPage]:enabled');
  assert.equal(await p.evaluate(()=>accents.filter(x=>x.node.closest('.book-reserve')).length),0);
  await p.emulateMedia({reducedMotion:'no-preference'});
  await click('#collection [data-act=bookPage]:enabled');await reacted('.book-reserve button');
  await click('.book-party .portrait-card');await p.waitForSelector('#detailCanvas .actors');
  await click('.modal [data-meta=beastLevel]');await reacted('.level-panel');await close();
  await nav('team');await click('#team [data-act=swap]');await click('.modal [data-act=chooseSwap]');
  await reacted('.party-slot');assert.equal((await state()).team[0],4);
  await nav('shop');await click('.fortune');await click('[data-act=confirmLot]');await reacted('.prize-show .crest');await close();
  await nav('sanctuary');await click('.temple.forge');await click('.modal [data-system=building]');
  await reacted('.visit .mx-card');await close();
  await click('.departure');await click('.modal [data-system=expPick]:enabled');await click('.modal [data-system=expSend]');
  await reacted('.exp-running');await close();
  console.log('Collection, level, replacement, shop, forge and expedition accents OK');
  for(let i=0;i<6;i++){
   await nav('collection');await click('#collection [data-act=bookPage]:enabled');
   for(const page of ['home','shop','sanctuary','team'])await nav(page);
  }
  await nav('home');
  assert.equal(await p.evaluate(()=>accents.filter(x=>x.anim.playState==='running'||x.anim.pending).length),0);
  assert.equal(await p.locator('.loot-modal,.damage-float,.treasure,.finish-cut').count(),0);
  console.log('30 transitions, no remaining accent or loot layer');
  await click('.city [data-mode=arena]');await click('[data-act=auto]');
  await p.waitForSelector('#battleStage .damage-float.damage');
  await p.waitForTimeout(140);await shot('battle');
  await p.waitForSelector('#battleStage .damage-float.charge');
  await click('#battleTop [data-nav=home]');await click('[data-act=retreat]');
  await p.waitForTimeout(1050);
  assert.equal(await p.locator('.damage-float,.finish-cut').count(),0);
  assert.deepEqual(errors,[]);
  console.log('Live attack, energy, battle cleanup, no browser errors OK');
 }catch(e){
  if(process.env.QA_SHOTS)await p.screenshot({path:path.join(process.env.QA_SHOTS,'failure.jpg')});
  console.error(errors);throw e;
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

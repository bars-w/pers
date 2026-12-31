// Exercise the actual Web Audio graph in an isolated Chromium page.
// Run with CHROME_BIN and playwright-core. QA_SHOTS is an optional directory.
const {chromium}=require('playwright-core');
const path=require('node:path');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-webgl','--disable-gpu']});
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
 try{
  const errors=[];
  let failArena=false;
  p.setDefaultTimeout(20000);
  p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
  await p.route('**/*',r=>{
   const url=new URL(r.request().url());
   if(url.host!=='beast.test')return r.abort();
   const name=url.pathname==='/'?'index.html':url.pathname.slice(1);
   if(name==='arena.mjs'&&failArena)return r.abort();
   const mime={'.mjs':'text/javascript','.js':'text/javascript','.woff2':'font/woff2'};
   return r.fulfill({path:path.join('dist',name),contentType:mime[path.extname(name)]});
  });
  await p.addInitScript(()=>{
   // Identify the PCM actually sent to the device, independently of UI labels.
   window.sounds=[];window.activeNodes=new Set();
   const start=AudioBufferSourceNode.prototype.start,connect=GainNode.prototype.connect;
   GainNode.prototype.connect=function(...args){
    if(args[0]===this.context.destination)window.master=this;
    return connect.apply(this,args);
   };
   AudioBufferSourceNode.prototype.start=function(...args){
    if(this.loop)return start.apply(this,args); // Music has its own integration test.
    const pcm=this.buffer.getChannelData(0);
    sounds.push([pcm.length,pcm[43],pcm[251]]);
    window.activeNodes.add(this);
    this.addEventListener('ended',()=>window.activeNodes.delete(this));
    return start.apply(this,args);
   };
  });
  const click=sel=>p.locator(sel).first().click();
  const close=()=>click('.modal .close');
  const reload=async()=>{await p.reload();await p.waitForSelector('.city')};
  const signal=name=>p.evaluate(name=>window.dispatchEvent(new Event(name)),name);
  const state=()=>p.evaluate(()=>JSON.parse(localStorage['beastbreak:v1']));
  const count=()=>p.evaluate(()=>sounds.length);
  const cue=async(key,last=true)=>{
   const found=await p.evaluate(async({key,last})=>{
    if(!window.master)return false;
    const {renderCue}=await import('./sfx.mjs');
    const pcm=renderCue(key,master.context.sampleRate);
    return (last?sounds.slice(-1):sounds).some(([length,x,y])=>length===pcm.length&&x===pcm[43]&&y===pcm[251]);
   },{key,last});
   if(!found)console.error(await p.evaluate(async key=>{
    if(!window.master)return 'No master gain';
    const pcm=(await import('./sfx.mjs')).renderCue(key,master.context.sampleRate);
    return {expected:[pcm.length,pcm[43],pcm[251]],observed:sounds.slice(-6),state:master.context.state};
   },key));
   assert(found,'Missing cue '+key);
  };
  const picture=async name=>{
   if(process.env.QA_SHOTS)await p.screenshot({path:path.join(process.env.QA_SHOTS,name+'.png')});
  };
  await p.goto('https://beast.test/');
  assert.equal(await count(),0);
  await click('#settingsBtn');await cue('tap');
  await p.waitForFunction(()=>master.context.state==='running');
  await p.locator('#volume').fill('32');
  await p.waitForFunction(()=>Math.abs(master.gain.value-.32)<.005);
  assert.equal((await state()).settings.volume,32);
  await click('.audio-panel summary');
  const demos=await p.locator('[data-act=demo]').evaluateAll(nodes=>nodes.map(n=>n.dataset.id));
  assert.equal(demos.length,10);
  for(const name of demos){
   await click('[data-act=demo][data-id='+name+']');await cue(name);
   assert.equal(await p.locator('.audio-panel .heard').getAttribute('data-id'),name);
  }
  await p.locator('.audio-panel').evaluate(el=>el.scrollIntoView({block:'center'}));
  await picture('sound');
  await p.setViewportSize({width:320,height:568});
  assert(await p.locator('.modal').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await click('[data-act=demo][data-id=wood]');await cue('wood');await picture('narrow');
  await click('[data-act=sound]');
  await p.waitForFunction(()=>master.context.state==='suspended');
  assert(await p.locator('#volume').isDisabled());
  const muted=await count();
  await close();await click('#profileBtn');await close();
  assert.equal(await count(),muted);
  await reload();await click('#settingsBtn');
  assert.equal(await count(),0);
  assert.equal(await p.locator('#volume').inputValue(),'32');
  await click('[data-act=sound]');await cue('tap');
  await p.locator('#volume').fill('0');await close();
  const silent=await count();
  await click('#settingsBtn');assert.equal(await count(),silent);
  await p.locator('#volume').fill('72');
  await p.waitForFunction(()=>master.context.state==='running');
  await p.evaluate(()=>{
   document.querySelector('.audio-panel summary').click();
   document.querySelector('[data-id=crystal][data-act=demo]').click();
   window.dispatchEvent(new Event('beast:pause'));
  });
  await p.waitForFunction(()=>master.context.state==='suspended');
  const stopped=await count();
  await signal('pageshow');
  assert.equal(await p.evaluate(()=>master.context.state),'suspended');
  await signal('beast:resume');
  await p.waitForFunction(()=>master.context.state==='running'&&!activeNodes.size);
  assert.equal(await count(),stopped);
  await signal('pagehide');
  await p.waitForFunction(()=>master.context.state==='suspended');
  await signal('pageshow');
  await p.waitForFunction(()=>master.context.state==='running');
  await close();await cue('close');
  console.log('10 samples, 320px layout, persisted volume, zero, mute, pause, pagehide and resume OK');

  await p.setViewportSize({width:390,height:844});
  await p.evaluate(async()=>{
   const M=await import('./meta.mjs'),s=M.load();
   s.gems=20;M.save(s);
  });
  await reload();
  await click('.rail [data-nav=shop]');await click('.fortune');
  await cue('fail');
  assert(await p.locator('[data-act=confirmLot]').isDisabled());
  assert.match(await p.locator('.shortfall').innerText(),/75/);
  assert.equal((await state()).gems,20);
  await picture('shortfall');await close();
  await click('.rail [data-nav=home]');
  await click('#home [data-meta=progressTab][data-id=mail]');
  await click('[data-meta=mailClaim][data-id=welcome-v2]');
  await cue('reward');
  assert(await p.locator('[data-meta=mailClaim][data-id=welcome-v2]').isDisabled());
  await click('.rail [data-nav=home]');
  if(process.env.QA_SHOTS)await p.waitForSelector('#toastRoot .toast',{state:'detached'});
  failArena=true;
  await click('#home [data-nav=events]');await click('[data-meta=eventFight]');
  await p.waitForSelector('.modal [role=alert]');
  await cue('network');
  assert.match(await p.locator('.modal [role=alert]').innerText(),/Билет сохранён/);
  assert.equal((await state()).tickets,5);
  await picture('network');
  failArena=false;
  await click('.modal [data-act=battle]');
  await p.waitForSelector('#battle.active .battle-label, .modal [role=alert]');
  assert.equal((await state()).tickets,4,'retry should enter the arena and use one ticket');
  await click('#battleTop [data-nav=home]');await click('[data-act=retreat]');
  console.log('Resource shortfall, mail reward, network failure and successful retry OK');

  await reload();
  await click('.coffer.gift');await click('[data-meta=chestDialog]');
  await click('[data-meta=speedChest]');await click('[data-meta=openChest]');
  await cue('wood');await click('.loot-end');
  await click('.rail [data-nav=collection]');await click('[data-act=bookFilters]');
  await click('.modal [data-nav=forge]');
  const runes=(await state()).runes.length;
  await click('[data-meta=craft][data-kind=standard]');
  await cue('crystal');
  assert.equal((await state()).runes.length,runes+1);
  console.log('Wooden chest and crystal crafting feedback OK');

  await reload();
  await p.evaluate(()=>Math.random=()=>.01);
  await click('#home [data-mode=campaign]');
  await p.waitForSelector('[data-skill=guard]:enabled');
  const controls=await p.locator('#battleTop button').elementHandles();
  assert.equal(controls.length,3);
  await click('[data-skill=guard]:enabled');
  await p.waitForSelector('.damage-float.shield');
  await cue('metal',false);await cue('volt',false);
  for(const button of controls)assert(await button.evaluate(el=>el.isConnected),'Detached battle control');
  await click('#battleTop [data-nav=home]');await click('[data-act=retreat]');
  // Exercise actual win and defeat, not a forged result dialog.
  for(const won of [false,true]){
   await p.evaluate(async won=>{
    const M=await import('./meta.mjs'),s=M.load();
    s.stage=won?1:40;
    for(const id of s.team){s.owned[id].level=won?15:1;s.owned[id].ranks.fill(won?5:1)}
    M.save(s);
   },won);
   await reload();await p.evaluate(()=>Math.random=()=>.01);
   await click('#home [data-mode=campaign]');
   // At stage 40 the enemy wins on its first action, before a player turn.
   if(won){await click('[data-act=speed]');await click('[data-act=auto]');}
   await p.waitForSelector('.result-pane');
   assert.equal((await state()).history[0].won,won);
   assert.equal(await p.locator('.result-win').innerText(),won?'ПОБЕДА!':'ПОРАЖЕНИЕ');
   await cue(won?'win':'loss',false);
   const length=await count();
   await p.evaluate(()=>document.querySelector('[data-act=auto]').click());
   assert.equal(await count(),length,'a late auto tap must not mask the result');
   if(!won)await picture('defeat');
  }
  assert.deepEqual(errors,[]);
  console.log('Live shield and element, victory and defeat with matching visual and audio feedback OK');
 }catch(e){
  if(process.env.QA_SHOTS)await p.screenshot({path:path.join(process.env.QA_SHOTS,'failure.png')});
  throw e;
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

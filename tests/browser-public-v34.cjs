const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright-core');
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const home='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-webgl']});
 try{
 const errors=[];
 const pg=async width=>{
  const p=await browser.newPage({viewport:{width,height:width===360?720:844},serviceWorkers:'block',reducedMotion:'reduce',isMobile:true,hasTouch:true});
  p.setDefaultTimeout(15500);
  p.on('pageerror',e=>errors.push(e.message));await p.goto(home);return p;
 };
 const pages=await Promise.all([390,360].map(pg));
 const each=async fn=>Promise.all(pages.map(fn));
 await each(p=>p.click('.fight-now'));
 await each(p=>p.click('[data-cmd=duel]'));
 for(let k=1;k<=11;k++){
  await each(p=>p.waitForFunction(k=>document.querySelector('[data-cmd=rematch], [data-cmd=again]')||document.querySelector('.seam')?.innerText.includes('Раунд '+k+' /')&&document.querySelector('[data-key=guard]:enabled'),k));
  if(await pages[0].isVisible('[data-cmd=rematch]'))break;
  assert(k<=10,'Public duel must finish in at most 10 rounds');
  if(k===1)await each(async p=>assert.match(await p.innerText('#rival'),/Игрок/));
  await each(async(p,i)=>{
   for(let j=0;j<2;j++){
    if(!await p.isVisible('[data-key=guard]:enabled'))break;
    if(i===1)await p.click('[data-key=guard]');
    else{
     const o=p.locator('[data-key="1"]:enabled');
     if(await o.isVisible()&&!((await o.getAttribute('aria-label')).includes('родник')))await o.click();
     else await p.click('[data-key="0"]');
     let t=p.locator('.tile.target.foe').last();
     if(await t.isVisible())await t.click();else await p.click('[data-key=guard]');
    }
   }
   await p.click('[data-cmd=confirm]');
  });
 }
 await each(async(p,i)=>{
  assert.match(await p.innerText('#title'),i===0?/Победа/:/Поражение/);
  assert.match(await p.innerText('[data-cmd=path]'),/Старт 1\/3/);
  if(process.env.QA_SHOTS)await p.screenshot({path:path.join(process.env.QA_SHOTS,'public-'+i+'.png')});
  await p.click('[data-cmd=journal]');await p.waitForSelector('dialog .review');
  await p.waitForSelector('dialog .after-match');
 });
 for(const [i,p] of pages.entries()){
  if(process.env.QA_SHOTS)await p.screenshot({path:path.join(process.env.QA_SHOTS,'journal'+i+'.png')});
  await p.click('[data-cmd^="social:add:match:"]');
  await p.waitForSelector('#watch-code');
  assert.match(await p.innerText('dialog'),i===0?/Заявка отправлена/:/Друг ·/);
  await p.click('[data-cmd=close]');await p.click('[data-cmd=home]');await p.waitForSelector('.path-entry');
  assert.match(await p.innerText('.path-entry'),/1 \/ 3/);
  assert.deepEqual(await p.evaluate(async()=>{
   const s=(await import('./meta.mjs')).load();
   return [s.finishedBattle,s.battles,s.xp,s.keys,s.gold,s.chests.length,s.trophies];
  }),[true,0,0,2,4200,0,0]);
  await p.click('[data-act=cityFriends]');
  await p.click('.modal a[href*="cup=1"]');await p.waitForSelector('#cup-code');
 }
 assert.deepEqual(errors,[]);
 console.log('Two new profiles, public win and defeat, guide, separate wallets, mutual friend requests and cup entry OK');
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright-core');
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const home='http://127.0.0.1:'+server.address().port+'/duel.html?play=train';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-webgl']});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',req=>{if(req.method()!=='GET')errors.push(req.url())});
  p.setDefaultTimeout(13000);
  const cmd=k=>'[data-cmd="'+k+'"]';
  await p.goto(home+'&balance=third-v1');
  await p.waitForSelector(cmd('third')+'[aria-pressed=true]');
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>document.fonts.ready);
   assert(await p.locator('dialog').evaluate(el=>el.clientWidth>=el.scrollWidth-1));
  }
  if(process.env.QA_SHOTS)await p.screenshot({path:path.join(process.env.QA_SHOTS,'balance.png')});
  const rows=()=>p.locator('.lineup tbody tr:has(td)').allInnerTexts();
  const first=await rows();
  assert.equal(first.length,8);
  await p.click(cmd('standard'));
  const base=await rows();
  assert.deepEqual(first.map(s=>s.split('\t')[0]),base.map(s=>s.split('\t')[0]));
  await p.click(cmd('third'));assert.deepEqual(await rows(),first);
  await p.click(cmd('start'));
  await p.click('[data-key=guard]');await p.click(cmd('confirm'));
  await p.waitForFunction(()=>document.querySelector('.seam').innerText.includes('Раунд 2'));
  await p.reload();await p.waitForSelector('[data-key=guard]');
  assert.match(await p.innerText('#rival'),/Тест ⅓/);
  await p.click('#mode');assert.deepEqual(await rows(),first);
  await p.goto(home);await p.waitForSelector('[data-key=guard]');
  assert.doesNotMatch(await p.innerText('#rival'),/Тест/);
  assert.match(await p.innerText('.seam'),/Раунд 1/);
  await p.click('#mode');assert.equal(await p.locator(cmd('third')).count(),0);
  assert.deepEqual(errors,[]);
  console.log('Balance preview, draft and turn restoration, isolated regular training and no network orders OK');
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright-core');
const swift=process.argv.includes('--swiftshader');
const cmd=k=>'[data-cmd="'+k+'"]',key=k=>'[data-key="'+k+'"]',unit=n=>'[data-unit="'+n+'"]';
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const home='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
  args:['--disable-dev-shm-usage',...(swift?['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']:['--disable-gpu','--disable-webgl'])]});
 const errors=[];
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
 page.setDefaultTimeout(20000);
 page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
 page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url())});
 if(swift)await page.route('**/graphics.mjs',async route=>{
  const res=await route.fetch();
  await route.fulfill({response:res,body:(await res.text())
   .replace('failIfMajorPerformanceCaveat:true','failIfMajorPerformanceCaveat:false')
   .replace('if(isSoftware(adapter))','if(false)')});
 });
 const click=async(...selectors)=>{for(const selector of selectors)await page.click(selector)};
 const play=()=>page.waitForSelector(key('guard')+':enabled');
 const shot=async label=>{
  if(!process.env.QA_SHOTS)return;
  await page.waitForTimeout(330);
  await page.screenshot({path:path.join(process.env.QA_SHOTS,(swift?'webgl2-':'atlas-')+label+'.png')});
 };
 const ready=()=>page.waitForSelector(swift?'#map.has-rigs':'.figure.decoded');
 const starts=async i=>{
  await click('#more',cmd('school'),cmd('drill'+i));
  await play();await ready();
 };
 try{
  await page.goto(home+'duel.html?play=academy');await play();await ready();
  await shot('lesson');await click('#speed',key(1),unit(4));
  const order=await page.textContent('#orders');
  await page.reload();await ready();
  assert.equal(await page.textContent('#orders'),order);
  await click(cmd('confirm'));await page.waitForSelector(cmd('restart'));
  assert.match(await page.textContent('#title'),/решена/);
  assert.match(await page.textContent('#clock'),/1 \/ 9/);
  await click(cmd('journal'));await shot('review');
  await click('dialog details summary',cmd('watch-0'));
  await page.waitForSelector(cmd('restart'));
  await click(cmd('school'));await shot('school');
  await click(cmd('drill5'));await ready();await play();
  await shot('rage');
  await click(key(0),unit(4),key('block'),unit(3),cmd('confirm'));await play();
  assert.equal(await page.locator('.status').filter({hasText:/Готов/}).count(),2);
  await click('#form',key(0),unit(4),'#form',key('block'),unit(2),cmd('confirm'));await play();
  await page.waitForSelector('.tile.awake.stone');
  await ready();await shot('forms');
  assert.equal(await page.locator('.tile.awake.flame').count(),1);
  if(!swift){
   for(const [width,height] of [[320,568],[568,320],[844,390],[1380,870]]){
    await page.setViewportSize({width,height});await shot('forms'+width);
   }
   await page.setViewportSize({width:390,height:844});
  }
  await click(key(2),unit(4),unit(3),key(2),unit(4),cmd('confirm'));
  await page.waitForSelector(cmd('restart'));
  assert.equal(await page.locator('.awake').count(),0);
  assert.match(await page.textContent('#title'),/решена/);
  assert.match(await page.textContent('#clock'),/2 \/ 9/);
  await click('#more',cmd('rewind'));await play();await ready();
  assert.equal(await page.locator('.awake').count(),2);
  await click('#more',cmd('configure'),cmd('field-5'),cmd('style-3'));
  await shot('options');await click(cmd('start'));await play();await ready();
  assert.match(await page.textContent('#place'),/Святилище/);
  assert.match(await page.textContent('#rival'),/Хитрость/);
  const squad=await page.locator('.tile .info strong').allTextContents();
  assert.equal(squad.length,8);
  await click('#mode',cmd('field-1'),cmd('style-2'),cmd('start'));await play();await ready();
  assert.deepEqual(await page.locator('.tile .info strong').allTextContents(),squad);
  assert.match(await page.textContent('#place'),/Вулкан/);await shot('volcano');
  await click('#journal',cmd('advice'));await shot('coach');
  assert.equal(await page.locator('.advice-order').count(),2);
  await click(cmd('useAdvice'));
  assert.equal(await page.locator('#orders [data-cmd^="undo"]').count(),2);
  assert.match(await page.textContent('.seam'),/Раунд 1/);
  await click(cmd('undo1'),cmd('undo0'));
  await click('#more',cmd('timer'));
  assert.match(await page.textContent('#clock'),/\d+ с/);
  await starts(1);
  await click('#journal');assert.equal(await page.locator(cmd('advice')).count(),0);
  await click(cmd('close'));
  assert.match(await page.textContent('#clock'),/Без таймера/);
  await click('#more',cmd('counter'));await play();
  assert.match(await page.textContent('#rival'),/ответ/);
  assert.deepEqual(errors,[]);
  console.log('Academy, refresh and replay, rage on two heroes, rewind, progress, controls, fixed teams, clock and counters OK');
 }catch(e){
  console.error((await page.locator('body').innerText()).slice(0,800));
  await shot('error');throw e;
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)});

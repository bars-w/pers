// Two independent browser storage partitions against a disposable real HTTP server.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const home='http://127.0.0.1:'+server.address().port+'/';
 const duel=home+'duel.html';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-gpu','--disable-webgl']});
 const errors=[];
 const page=async(width,height)=>{
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  return p;
 };
 const key=k=>'[data-key="'+k+'"]',cmd=k=>'[data-cmd="'+k+'"]';
 const playable=p=>p.waitForSelector(key('guard')+':enabled');
 const submit=async p=>{
  await p.click(key('guard'));await p.click(key('guard'));await p.click(cmd('confirm'));
 };
 const shot=async(p,name)=>{
  if(process.env.QA_SHOTS)await p.screenshot({path:path.join(process.env.QA_SHOTS,name+'.png')});
 };
 const inspect=p=>p.evaluate(async()=>{
  const r=await fetch('/api/arena',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+localStorage.arenaToken},body:'{"cmd":"status"}'});
  return r.json();
 });
 const title=(p,re)=>p.locator('#title').filter({hasText:re}).waitFor();
 let a=await page(390,844);
 const b=await page(320,568);
 try{
  await a.goto(home);
  await a.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await a.locator('[data-nav=team]:visible').first().click();
  await a.locator('#team [data-act=swap]').first().click();
  await a.locator('.modal [data-act=chooseSwap]').first().click();
  await a.reload();
  await a.click('[href*="play=train"]');
  await playable(a);
  assert.match(await a.locator('[data-unit="0"]').textContent(),/Ветрик/);
  await a.click(key(0));await a.click('[data-unit="4"]');await a.click(cmd('undo0'));
  await a.click(key(0));await a.click('[data-unit="5"]');await a.click(key('guard'));
  assert.match(await a.textContent('#actions'),/→/);
  await a.click(cmd('confirm'));await playable(a);
  assert.match(await a.textContent('.seam'),/Раунд 2/);
  await a.click('#more');await a.click(cmd('rewind'));await playable(a);
  assert.match(await a.textContent('.seam'),/Раунд 1/);
  await a.click('#more');await a.click(cmd('drill0'));
  await a.click(key('block'));await a.click('[data-unit="2"]');
  await a.click(key(1));await shot(a,'intercept');
  await a.click('[data-unit="4"]');await a.click(cmd('confirm'));await playable(a);
  assert.match(await a.textContent('.seam'),/Раунд 10/);
  await a.click('#journal');assert.match(await a.textContent('dialog'),/срывает удар/);
  await a.click(cmd('close'));
  await a.context().setOffline(true);
  await a.goto(duel);await playable(a);
  assert.match(await a.textContent('#rival'),/Тренировка/);
  await a.context().setOffline(false);
  console.log('Saved team swap, training, target correction, rewind, interruption and cached offline entry OK');
  await a.goto(duel+'?play=invite');await a.waitForSelector(cmd('copy'));
  assert.equal(await a.locator('.foe[data-unit]').count(),0);
  const invite=(await inspect(a)).queue.invite;
  await b.goto(duel+'#'+invite);
  await Promise.all([playable(a),playable(b)]);
  const state=(await inspect(a)).match;
  assert.equal(state.mode,'friend');assert.equal(state.state.units[0].hero,4);
  assert.deepEqual((await inspect(b)).match.state,state.state);
  assert.equal(await b.locator('.tile[data-unit]').count(),8);
  assert(!/native code|undefined/.test(await b.textContent('#actions')));
  const overlap=await b.evaluate(()=>document.querySelector('#orders').getBoundingClientRect().top<Math.max(...Array.from(document.querySelectorAll('.move'),x=>x.getBoundingClientRect().bottom)));
  assert(!overlap);
  await b.click(key(0));await shot(b,'phone');
  await a.context().setOffline(true);
  await a.click(key('riposte'));await a.click(key('block'));await a.click('[data-unit="3"]');
  await a.context().setOffline(false);
  await a.click(cmd('confirm'));await title(a,/Ход принят/);
  await a.reload();await title(a,/Ход принят/);
  await a.context().setOffline(true);
  await b.click('[data-unit="0"]');await b.click('[data-unit="6"]');
  await b.click(key(0));await b.click('[data-unit="3"]');
  await b.click(cmd('confirm'));
  // The committed round contains both a counter and an interception.
  await b.waitForFunction(()=>document.querySelector('.seam').textContent.includes('Раунд 2'));
  await a.context().setOffline(false);
  await Promise.all([playable(a),playable(b)]);
  assert.match(await b.textContent('.seam'),/Раунд 2/);
  await b.reload();await playable(b);
  for(const p of [a,b]){
   await p.click('#journal');
   const log=await p.textContent('dialog');
   assert.match(log,/прикрывает/);assert.match(log,/отвечает/);await p.click(cmd('close'));
  }
  assert.deepEqual((await inspect(a)).match.state,(await inspect(b)).match.state);
  const old=a;
  const code=await old.evaluate(()=>localStorage.arenaRecovery);
  a=await page(390,844);
  await a.goto(duel+'?play=profile');await a.fill('#restore',code);await a.click(cmd('restore'));
  await playable(a);
  assert.equal((await inspect(a)).match.id,state.id);
  assert.equal((await inspect(old)).error,'Нужен вход');
  assert.match(await a.locator('[data-unit="0"]').textContent(),/Ветрик/);
  await old.close();
  await a.click('#leave');await a.click(cmd('exit'));await title(b,/Победа/);
  console.log('Private invitation, 320px controls, simultaneous orders, reconnect and history OK');
  // Leaving the match already redirects a. A second goto races that navigation.
  await Promise.all([a.waitForURL(home),b.goto(home)]);
  await Promise.all([a.click('#home .fight-now'),b.click('#home .fight-now')]);
  await Promise.all([playable(a),playable(b)]);
  assert.equal((await inspect(a)).match.mode,'public');
  await b.click('#leave');await b.click(cmd('exit'));await title(a,/Победа/);
  await a.reload();await title(a,/Победа/);
  await a.goto(duel);await playable(a);
  assert.equal((await inspect(a)).match.mode,'bot');
  assert.match(await a.textContent('#rival'),/ИИ/);
  await submit(a);await playable(a);
  assert.match(await a.textContent('.seam'),/Раунд 2/);
  assert.deepEqual(errors,[]);
  console.log('Public queue, five-second automatic bot and full first round OK');
 }catch(e){
  for(const p of [a,b])console.error(p.url(),(await p.locator('body').innerText()).slice(0,800));
  throw e;
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)});

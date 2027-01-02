const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright-core');
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const home='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-webgl']});
 const errors=[];
 const page=async()=>{
  const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce',isMobile:true,hasTouch:true});
  p.setDefaultTimeout(16500);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(home);
  await p.waitForSelector('.first-mission');
  return p;
 };
 const cmd=k=>'[data-cmd="'+k+'"]';
 const shot=async(p,id)=>{
  if(process.env.QA_SHOTS)await p.screenshot({path:path.join(process.env.QA_SHOTS,id+'.png')});
 };
 const sizes=[[390,844],[360,720],[320,568],[568,320],[412,915],[768,1024]];
 async function check(p,name,selector){
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(100);
   const failures=await p.locator(selector).evaluateAll(elements=>elements.flatMap(el=>{
    const r=el.getBoundingClientRect();
    if(!r.width&&!r.height)return [];
    const dialog=el.closest('dialog');
    const clipped=el.scrollWidth>el.clientWidth+1&&el.clientWidth>0;
    const obscured=!dialog&&el.tagName==='BUTTON'&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    return clipped||obscured||r.left<-.5||r.right>innerWidth+.5||!dialog&&(r.top<-.5||r.bottom>innerHeight+.5)?
      [[el.className,el.innerText,clipped,obscured,r.toJSON()]]:[];
   }));
   await shot(p,name+'-'+width);
   assert.deepEqual(failures,[],name+' '+width+' '+JSON.stringify(failures));
  }
  await p.setViewportSize({width:390,height:844});
 }
 try{
  const p=await page();
  await check(p,'home','.first-mission,.path-entry,.city .quick,.city .fight-now,.duel-links>*');
  await p.click('[data-act=cityMore]');await p.waitForSelector('.modal [data-nav=pass]');
  await p.click('.modal .close');await p.click('.fight-now');
  for(const [target,i] of [[2,1],[3,2]]){
   await p.waitForSelector('[data-key=block]');
   assert.match(await p.innerText('.seam'),new RegExp('Урок '+i+' / 2'));
   assert.equal(await p.innerText('#clock'),'Без таймера');
   await check(p,'lesson'+i,'#actions button,#orders button,#hint');
   await p.click('[data-key=guard]');await p.click(cmd('confirm'));
   await p.click(cmd('journal'));assert.match(await p.innerText('.turn-review'),/без прикрытия/);
   await p.click(cmd('close'));await p.click(cmd('rewind'));
   await p.click('[data-key=block]');await p.click('[data-unit="'+target+'"]');
   await p.reload();await p.click(cmd('confirm'));await p.click(cmd('journal'));
   const advice=await p.innerText('dialog .turn-review');
   assert.match(advice,/Брум спас/);assert.doesNotMatch(advice,/Вместо/);
   await check(p,'review'+i,'dialog .turn-review,dialog .turn-review>*');
   await p.click(cmd('close'));
   await p.click(cmd(i===1?'drill10':'path'));
  }
  await p.waitForSelector('.path-guide');
  assert.match(await p.innerText('.path-entry'),/1 \/ 3/);
  assert.equal(await p.getAttribute('.fight-now','href'),'./duel.html');
  await p.close();
  const a=await page();await a.click('.fight-now');await a.click(cmd('duel'));
  await a.waitForSelector(cmd('exit'));await a.click(cmd('exit'));
  await a.waitForSelector('.city');assert.match(await a.innerText('.path-entry'),/0 \/ 3/);
  assert.equal(await a.getAttribute('.fight-now','href'),'./duel.html');
  await a.click('.fight-now');
  await a.waitForSelector('[data-key=guard]:enabled');
  assert.match(await a.innerText('#rival'),/ИИ/);
  for(let round=1;round<=10;round++){
   await a.waitForFunction(n=>document.querySelector('[data-cmd=again]')||
     document.querySelector('.seam')?.innerText.includes('Раунд '+n+' /')&&document.querySelector('[data-key=guard]:enabled'),round);
   if(await a.isVisible(cmd('again')))break;
   await a.click('[data-key=guard]');await a.click(cmd('confirm'));
  }
  await a.waitForSelector(cmd('path'));
  await shot(a,'bot-result');
  const read=()=>a.evaluate(async()=>{
   const s=(await import('./meta.mjs')).load();
   return [s.finishedBattle,s.battles,s.xp,s.keys,s.gold,s.chests.length,s.trophies];
  });
  const expected=[true,0,0,2,4200,0,0];
  assert.deepEqual(await read(),expected);
  await a.reload();await a.waitForSelector(cmd('path'));
  await a.click(cmd('replay'));await a.click(cmd('skip'));assert.deepEqual(await read(),expected);
  await a.click(cmd('path'));await a.waitForSelector('.path-guide');
  assert.match(await a.innerText('.path-entry'),/1 \/ 3/);
  await a.click('[data-act=firstGift]');await a.waitForSelector('.mx-loot-preview');
  assert.deepEqual(await read(),[true,0,0,2,4200,1,0]);
  await a.close();
  const local=await page();
  await local.route('**/index.html?arena-check',r=>r.fulfill({status:200,body:'static page'}));
  await local.click('.fight-now');await local.click(cmd('duel'));
  await local.waitForSelector('[data-key=guard]');
  assert.match(await local.innerText('#hint'),/Тренировка с ИИ · без сервера/);
  await local.click('#leave');await local.waitForSelector('.city');
  assert.match(await local.innerText('.path-entry'),/0 \/ 3/);
  assert.equal(await local.getAttribute('.fight-now','href'),'./duel.html');
  assert.deepEqual(errors,[]);
  console.log('Six layouts, school, draft reload, skip, cancellation, bot, replay, guide, chest and static fallback OK');
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port+'/';
 const profile=origin+'duel.html?play=profile';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
  args:['--disable-dev-shm-usage','--disable-gpu','--disable-webgl']});
 const errors=[];
 const page=async()=>{
  const p=await browser.newPage({viewport:{width:320,height:568},serviceWorkers:'block',reducedMotion:'reduce'});
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(14000);return p;
 };
 const [a,b,nosave]=await Promise.all([page(),page(),page()]);
 const button=cmd=>'[data-cmd="'+cmd+'"]';
 const state=p=>p.evaluate(async()=>(await import('./meta.mjs')).load());
 const enter=async p=>{await p.goto(profile);await p.waitForSelector('#recovery')};
 const shot=async n=>{if(process.env.QA_SHOTS)await a.screenshot({path:path.join(process.env.QA_SHOTS,'account-'+n+'.png')})};
 try{
  await a.goto(origin);
  const squad=[4,1,2,3];
  await a.evaluate(async team=>{
   const M=await import('./meta.mjs');const s=M.load();s.team=team;s.gold=1123;M.save(s);
  },squad);
  await enter(a);
  assert.equal(await a.locator('#recovery').getAttribute('type'),'password');
  await shot('upload');
  await a.click(button('uploadTeam'));
  await a.waitForFunction(()=>document.querySelector('#account-error').textContent.includes('сохранён'));
  await shot('active');
  await a.click(button('reveal'));
  assert.equal(await a.locator('#recovery').getAttribute('type'),'text');
  const code=await a.locator('#recovery').inputValue();
  await a.click(button('reveal'));
  await enter(b);
  let interrupted=0;
  await b.route('**/api/arena',async route=>{
   const cmd=route.request().postDataJSON().cmd;
   if(interrupted<2&&cmd===(interrupted===0?'transfer':'activate')){
    ++interrupted;await route.fetch();await route.abort('failed');
   }else await route.continue();
  });
  await b.fill('#restore',code);await b.uncheck('#carry');
  await b.click(button('restore'));
  await b.waitForFunction(()=>document.querySelector('#account-error').textContent.includes('Связь'));
  await enter(a);
  assert.match(await a.locator('dialog').innerText(),/совпадает/);
  await b.click(button('restore'));
  await b.waitForFunction(()=>document.querySelector('#account-error').textContent.includes('Данные переноса'));
  assert.equal(interrupted,2);
  assert.equal(await b.evaluate(()=>!!localStorage.arenaTransfer),true);
  await b.click(button('restore'));await b.waitForURL(origin);
  assert.equal(await b.evaluate(()=>!!localStorage.arenaTransfer),false);
  assert.deepEqual((await state(b)).team,[0,1,2,3]);
  await enter(b);await b.click(button('downloadTeam'));
  await b.waitForFunction(()=>document.querySelector('dialog').innerText.includes('совпадает'));
  assert.deepEqual((await state(b)).team,squad);
  assert.equal((await state(b)).gold,4200);
  assert.notEqual(await b.locator('#recovery').inputValue(),code);
  await a.goto(profile);await a.waitForSelector(button('newProfile'));
  assert.equal(await a.locator('#recovery').count(),0);
  await a.click(button('newProfile'));await a.waitForSelector('#recovery');
  assert.equal((await state(a)).gold,1123);
  assert.notEqual(await a.locator('#recovery').inputValue(),code);
  await nosave.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new DOMException('disabled','SecurityError')}});
  await nosave.goto(profile);await nosave.waitForSelector('dialog a[href*="play=train"]');
  assert.match(await nosave.textContent('dialog'),/Хранилище недоступно/);
  await nosave.click('dialog a[href*="play=train"]');
  await nosave.waitForSelector('[data-key="guard"]');
  assert.deepEqual(errors,[]);
  console.log('v22 • 2 lost responses, 2 browsers, opt-in team transfer, separate campaigns, revoked device and storage restrictions OK');
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)});

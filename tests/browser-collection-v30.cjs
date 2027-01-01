const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/duel.html?play=profile';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-webgl']});
 try{
  const open=async()=>{
   const p=await browser.newPage({viewport:{width:320,height:568}});
   p.setDefaultTimeout(10000);await p.goto(url);await p.waitForSelector('#recovery');return p;
  };
  const act=(p,cmd)=>p.click('[data-cmd="'+cmd+'"]');
  const a=await open(),b=await open();
  await a.evaluate(async()=>{const M=await import('./meta.mjs'),s=M.load();s.owned[0].level=11;s.gold=1123;M.save(s)});
  const code=await a.inputValue('#recovery');
  await act(a,'collectionSync');await act(a,'collectionUpload');
  await a.waitForSelector('#account-error:text("Коллекция сохранена")');
  await b.fill('#restore',code);await act(b,'restore');
  await b.waitForURL(/\/$/);await b.goto(url);
  await act(b,'collectionSync');await act(b,'collectionApply');
  await b.waitForSelector('#account-error:text("объединены")');
  const state=()=>b.evaluate(async()=>{const s=(await import('./meta.mjs')).load();return [s.owned[0].level,s.gold]});
  assert.deepEqual(await state(),[11,4200]);
  await act(b,'collectionSync');await act(b,'collectionUndo');
  await b.waitForSelector('#account-error:text("восстановлена")');
  assert.deepEqual(await state(),[1,4200]);
  console.log('Two browser profiles, direct transfer, isolated wallet and undo OK');
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-webgl']});
 try{
  for(const [width,height] of [[320,568],[568,320],[390,844]]){
   const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(10000);
   const cmd=k=>p.click('[data-cmd="'+k+'"]');
   await p.goto('http://127.0.0.1:'+server.address().port+'/');
   const click=key=>p.click('[data-act="'+key+'"]');
   await p.click('#settingsBtn');
   await click('diary');
   await click('diaryStart');
   await click('monitor');
   await click('diary');
   const [file]=await Promise.all([p.waitForEvent('download'),click('diaryExport')]);
   const log=JSON.parse(require('node:fs').readFileSync(await file.path()));
   assert.equal(log.days.length,1);
   await click('diaryStop');
   assert.equal(await p.evaluate(()=>localStorage.getItem('beastbreak:economy:33')),null);
   assert.deepEqual(errors,[]);
   await p.close();
  }
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

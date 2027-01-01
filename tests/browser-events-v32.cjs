const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:',{ranked:true});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const home='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-webgl']});
 const errors=[];
 try{
  for(const event of ['relay','captain']){
   const p=await browser.newPage({viewport:{width:360,height:720},reducedMotion:'reduce'});
   p.setDefaultTimeout(13000);
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(home);await p.click('#home [data-nav="events"]');
   await p.click('#events a[href$="event='+event+'"]');
   await p.waitForSelector('[data-key="guard"]:enabled');
   assert.match(await p.innerText('#rival'),/ИИ/);
   assert.match(await p.innerText('#place'),event==='relay'?/Эстафета/:/Капитан/);
   assert.equal(await p.locator('.tile .tag').count(),2);
   if(process.env.QA_SHOTS)await p.screenshot({path:process.env.QA_SHOTS+'/'+event+'.png'});
   if(event==='relay'){
    await p.click('[data-key="take"]');await p.click('[data-cmd="confirm"]');
    await p.waitForSelector('.seam:text("Раунд 2")');
    assert.equal(await p.locator('.tile.spot').count(),2);
   }
   await p.close();
  }
  assert.deepEqual(errors,[]);
  console.log('Both event entries, bot fallback, objective markers and moving beacon OK');
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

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
   await p.click('.path-entry');
   await p.click('.path-guide a');
   for(const target of [2,3]){
    await p.waitForSelector('[data-key="block"]');
    assert.equal(await p.locator('#actions button.move').count(),2);
    assert.equal(await p.locator('.tile.threat').count(),target===2?1:0);
    assert.match(await p.innerText('[data-key="block"]'),/Перехват/);
    assert(await p.locator('#actions button.move').evaluateAll(nodes=>nodes.every(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1)));
    if(target===2){
     await p.click('[data-key="guard"]');await cmd('confirm');
     await cmd('rewind');
    }
    await p.evaluate(()=>{
     window.seenBlock=false;
     const observer=new MutationObserver(records=>{
      if(records.some(r=>[...r.addedNodes].some(n=>n.classList?.contains('intercept-label')))){
       window.seenBlock=true;observer.disconnect();
      }
     });
     observer.observe(document.querySelector('.echoes'),{childList:true});
    });
    await p.click('[data-key="block"]');await p.click('[data-unit="'+target+'"]');await cmd('confirm');
    await p.waitForFunction(()=>window.seenBlock);
    await cmd(target===2?'drill10':'path');
   }
   await p.waitForSelector('.path-guide');
   assert.match(await p.innerText('.path-entry'),/1 \/ 3/);
   assert(await p.locator('[data-act="firstGift"],[data-act="firstBox"]').count());
   assert.deepEqual(errors,[]);
   await p.close();console.log(width,height,'OK');
  }
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright-core');
const swift=process.argv.includes('--swiftshader');
const full=process.argv.includes('--full');
const hardware=process.argv.includes('--require-hardware');
assert(!(hardware&&swift));
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
  headless:!process.argv.includes('--headed'),
  args:['--disable-dev-shm-usage',...(swift?['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']:[])]});
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
 const errors=[];
 p.setDefaultTimeout(30000);
 p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
 const backend=swift?'shader':'actual';
 const shot=async n=>{if(process.env.QA_SHOTS)await p.screenshot({path:path.join(process.env.QA_SHOTS,backend+'-bench-'+n+'.png')})};
 if(swift)await p.route('**/graphics.mjs',async route=>{
  const res=await route.fetch();await route.fulfill({response:res,body:(await res.text())
   .replace('failIfMajorPerformanceCaveat:true','failIfMajorPerformanceCaveat:false')
   .replace('if(isSoftware(adapter))','if(false)')});
 });
 try{
  await p.goto(origin);
  await p.waitForFunction(()=>!!sessionStorage.getItem('beast.cityStarts'));
  await p.reload();
  await p.waitForFunction(()=>JSON.parse(sessionStorage.getItem('beast.cityStarts')).length===2);
  const old=await p.evaluate(()=>localStorage.getItem('beastbreak:v1'));
  await p.click('#settingsBtn');
  await p.click('[href="./performance.html"]');
  await p.waitForFunction(()=>document.querySelector('#phase')?.innerText.includes('Тестовые'));
  await shot('home');
  await p.click('#full');
  await p.waitForSelector('#scene .actors');
  await p.evaluate(()=>window.dispatchEvent(new Event('beast:pause')));
  await p.waitForFunction(()=>document.querySelector('#phase').innerText==='Пауза');
  await p.evaluate(()=>window.dispatchEvent(new Event('beast:resume')));
  await p.click('#cancel');await p.waitForSelector('#quick');
  assert.equal(await p.locator('#scene canvas').count(),0);
  await p.click(full?'#full':'#quick');
  await p.waitForSelector('#scene .actors');
  await p.waitForFunction(()=>document.querySelector('#fps').textContent!=='—');
  await shot('combat');
  const start=Date.now();
  await p.waitForSelector('#quick',{timeout:full?1800000:180000});
  assert.match(await p.textContent('#phase'),/Завершено/);
  const download=p.waitForEvent('download');await p.click('#download');
  const report=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
  assert.equal(report.complete,true);assert.equal(report.cityStartsMs.length,2);
  assert.equal(report.battles.length,full?20:1);
  assert.equal(report.battles.reduce((n,x)=>n+x.actions,0),full?629:15);
  assert.equal(report.stats.frameMs.count,report.battles.reduce((n,x)=>n+x.frameMs.count,0));
  for(const entry of report.battles){
   assert(entry.frameMs.p95>=entry.frameMs.p50&&entry.frameMs.count>1);
   assert.equal(entry.models,8);
   if(swift){assert.equal(entry.driver,'software-webgl2');assert(entry.triangles>0)}
   if(hardware)assert.equal(entry.driver,'hardware-webgl2');
  }
  if(hardware)assert(report.hardwareOnly);
  if(swift||report.battles[0].driver.includes('fallback'))assert(!report.hardwareOnly);
  assert.equal(await p.evaluate(()=>localStorage.getItem('beastbreak:v1')),old);
  assert.equal(await p.locator('#scene canvas').count(),0);
  await shot('done');
  if(process.env.QA_SHOTS)await fs.writeFile(path.join(process.env.QA_SHOTS,backend+'-bench-'+report.battles.length+'.json'),JSON.stringify(report,null,2));
  console.log({driver:report.battles[0].driver,battles:report.battles.length,ms:Date.now()-start,hardware:report.hardwareOnly,...report.stats});
  assert.deepEqual(errors,[]);
 }catch(e){console.error(errors,await p.locator('body').innerText().then(s=>s.slice(0,320)));await shot('failed');throw e}
 finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)});

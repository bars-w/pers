// Run from the repository root with playwright-core and CHROME_BIN.
// Default exercises unmodified production decisions. --swiftshader is a
// separate shader conformance run on CPU. It cannot certify hardware speed.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright-core');
const swift=process.argv.includes('--swiftshader');
const hardware=process.argv.includes('--require-hardware');
assert(!(swift&&hardware),'Hardware certification forbids a software override');
const options={
 executablePath:process.env.CHROME_BIN,
 headless:!process.argv.includes('--headed'),
 args:['--disable-dev-shm-usage',...(swift?['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']:[])]
};
const cmd=k=>'[data-cmd="'+k+'"]',key=k=>'[data-key="'+k+'"]';
async function run(){
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const home='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch(options);
 const errors=[],requested=[];
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(25000);
  const shot=async label=>{
   if(process.env.QA_SHOTS)await page.screenshot({path:path.join(process.env.QA_SHOTS,(swift?'webgl2-':'default-')+label+'.png')});
  };
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
  page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url())});
  page.on('request',req=>requested.push(new URL(req.url()).pathname));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  if(swift)await page.route('**/graphics.mjs',async route=>{
   const res=await route.fetch();
   await route.fulfill({response:res,body:(await res.text())
    .replace('failIfMajorPerformanceCaveat:true','failIfMajorPerformanceCaveat:false')
    .replace('if(isSoftware(adapter))','if(false)')});
  });
  await page.addInitScript(()=>{
   const fn=HTMLCanvasElement.prototype.getContext;
   window.deviceChecks=[];
   HTMLCanvasElement.prototype.getContext=function(kind,attributes,...rest){
    const context=fn.call(this,kind,attributes,...rest);
    if(kind==='webgl2'&&attributes?.powerPreference)window.deviceChecks.push({...attributes,available:!!context});
    return context;
   };
  });
  async function check(host,fallback){
   const el=page.locator(host);
   await page.waitForFunction(host=>{
    const el=document.querySelector(host);
    return el?.dataset.backend&&el.dataset.reason!=='loading';
   },host);
   const report=await el.evaluate(async el=>{
    const request=window.deviceChecks.at(-1),canvas=el.querySelector('canvas.live-rigs,canvas.actors');
    const gl=el.dataset.backend==='three-webgl2'?canvas.getContext('webgl2'):null;
    const debug=gl?.getExtension('WEBGL_debug_renderer_info');
    const adapter=debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
    const {isSoftware}=await import('./graphics.mjs');
    return {...el.dataset,request,adapter,software:isSoftware(adapter),glError:gl?.getError(),width:gl?.drawingBufferWidth};
   });
   assert.equal(report.request.powerPreference,'high-performance');
   assert.equal(report.request.failIfMajorPerformanceCaveat,!swift);
   if(hardware||swift)assert.equal(report.backend,'three-webgl2',JSON.stringify(report));
   if(report.backend==='three-webgl2'){
    assert.equal(report.glError,0);
    assert(report.width>0);
    if(hardware){
     assert(report.adapter&&!report.software,'An unmasked hardware adapter is required');
     assert.match(report.adapter,/NVIDIA|GeForce|Radeon|Intel|Apple|Adreno|Mali|PowerVR|AMD|Xclipse|Immortalis|Qualcomm/i);
    }
    if(!swift)assert(!report.software);
   }else{
    assert.equal(report.backend,fallback);
    assert(['software','unavailable'].includes(report.reason),report.reason);
   }
   console.log(host,report.backend,report.adapter||report.reason,report.drawCalls||'',report.triangles||'');
   return report;
  }
  async function lose(host,expected){
   await page.locator(host).evaluate(el=>{
    const canvas=el.querySelector('canvas.live-rigs,canvas.actors');
    const ext=canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
    if(!ext)throw Error('Missing WEBGL_lose_context');
    ext.loseContext();
   });
   await page.waitForSelector(host+'[data-backend="'+expected+'"][data-reason=lost]');
   assert.equal(await page.locator(host+' canvas.live-rigs').count(),0);
  }
  await page.goto(home);
  const city=await check('.art-layer','illustration');
  await shot('city');
  if(city.backend==='three-webgl2'){
   await page.setViewportSize({width:844,height:390});
   await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('terrace-wide.webp')));
   await lose('.art-layer','illustration');
   await page.setViewportSize({width:390,height:844});
  }else assert(!requested.some(x=>x.includes('three.')||x.includes('terrace')));
  await page.click('#settingsBtn');
  assert.match(await page.textContent('#graphics-report'),/Город · Иллюстрация/);
  await page.click('.modal .close');
  await page.click('#home [data-mode=campaign]');
  const arena=await check('#battleCanvas','sprite-atlas');
  if(arena.backend==='three-webgl2'){
   await page.waitForSelector('#battleStage.acting,.battle-label.target');
   await lose('#battleCanvas','sprite-atlas');
  }
  await page.waitForSelector('.battle-label.target');
  assert.equal(await page.locator('#battleCanvas canvas.actors').count(),1);
  assert.equal(await page.locator('.battle-label').count(),8);
  await page.click('.battle-label.target');
  await page.waitForSelector('#battleStage.acting');
  await page.waitForSelector('#battleStage.acting',{state:'detached'});
  await page.click('#battleTop [data-nav=home]');
  await page.click('[data-act=retreat]');
  await page.waitForSelector('.city');
  assert.equal(await page.locator('#battleCanvas canvas').count(),0);
  if(city.backend==='three-webgl2')assert.equal((await check('.art-layer','illustration')).backend,'three-webgl2');
  requested.length=0;
  await page.click('#home [href*="play=train"]');
  await page.waitForSelector(key('guard'));
  const duel=await check('#map','sprite-atlas');
  const gpu=duel.backend==='three-webgl2';
  if(gpu){
   assert.equal(+duel.drawCalls,8);
   assert(+duel.triangles>10000);
  }else{
   await page.waitForSelector('.figure.decoded');
   assert(!requested.some(x=>x.includes('three.')||x.includes('live-rigs')));
  }
  await page.click(key(0));
  assert.equal(await page.locator('.tile.target.foe').count(),2);
  assert.match(await page.textContent('.target .forecast'),/−\d+ HP/);
  await page.click('[data-unit="4"]');
  await page.click(key('guard'));
  const draft=await page.textContent('#orders');
  if(gpu)await lose('#map','sprite-atlas');
  assert.equal(await page.textContent('#orders'),draft);
  await page.waitForSelector('.figure.decoded');
  await page.click(cmd('confirm'));
  await page.waitForSelector(key('guard'));
  assert.match(await page.textContent('.seam'),/Раунд 2/);
  await page.click('#more');await page.click(cmd('graphics'));
  assert.match(await page.textContent('#device-info'),/Анимированные кадры/);
  if(gpu)assert.match(await page.textContent('#device-info'),/видеодрайвером/);
  await page.click(cmd('close'));
  assert.deepEqual(errors,[]);
  console.log('City, campaign, duel, one committed round, fallback, resource cleanup and diagnostics OK');
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exit(1)});

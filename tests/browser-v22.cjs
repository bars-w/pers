// Run from the repository root with playwright-core and CHROME_BIN.
// Default exercises unmodified production decisions. Either software mode is a
// separate shader conformance run on CPU. It cannot certify hardware speed.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright-core');
const {software,options,allowSoftware}=require('./fixtures/webgl.cjs');
const hardware=process.argv.includes('--require-hardware');
const cmd=k=>'[data-cmd="'+k+'"]',key=k=>'[data-key="'+k+'"]';
async function run(){
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const home='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch(options());
 const errors=[],requested=[];
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(25000);
  const shot=async label=>{
   if(process.env.QA_SHOTS)await page.screenshot({path:path.join(process.env.QA_SHOTS,(software?'webgl2-':'default-')+label+'.png')});
  };
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
  page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url())});
  page.on('request',req=>requested.push(new URL(req.url()).pathname));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  await allowSoftware(page);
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
   assert.equal(report.request.failIfMajorPerformanceCaveat,!software);
   if(hardware||software)assert.equal(report.backend,'three-webgl2',JSON.stringify(report));
   if(report.backend==='three-webgl2'){
    assert.equal(report.glError,0);
    assert(report.width>0);
    if(hardware){
     assert(report.adapter&&!report.software,'An unmasked hardware adapter is required');
     assert.match(report.adapter,/NVIDIA|GeForce|Radeon|Intel|Apple|Adreno|Mali|PowerVR|AMD|Xclipse|Immortalis|Qualcomm/i);
    }
    if(!software)assert(!report.software);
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
  await page.waitForSelector('.battle-label.target');
  assert.equal(await page.locator('.battle-label').count(),8);
  // Freeze after the player commits, before the 47% impact timer. Losing
  // the context between turns would never exercise a live cast.
  const first=await page.locator('.battle-label.target').first().evaluate(el=>{
   const before=el.querySelector('.health i').style.width;
   el.click();
   window.dispatchEvent(new Event('beast:pause'));
   return {id:el.id,before};
  });
  await page.waitForSelector('#battle.on-hold #battleStage.acting');
  if(arena.backend==='three-webgl2')await lose('#battleCanvas','sprite-atlas');
  assert.equal(await page.locator('#battleCanvas canvas.actors').count(),1);
  assert.equal(await page.locator('#'+first.id+' .health i').evaluate(el=>el.style.width),first.before);
  await page.evaluate(()=>window.dispatchEvent(new Event('beast:resume')));
  await page.waitForFunction(({id,before})=>parseFloat(document.getElementById(id).querySelector('.health i').style.width)<parseFloat(before),first);
  await page.waitForSelector('.battle-label.target');
  // Cancel the next attack in the same task as the click, even on slow GPUs.
  const cancelled=await page.locator('.battle-label.target').first().evaluate(el=>{
   const before=el.querySelector('.health i').style.width;
   el.click();
   document.querySelector('#battleTop [data-nav=home]').click();
   return {id:el.id,before};
  });
  await page.waitForSelector('#battle.on-hold #battleStage.acting');
  await page.click('[data-act=retreat]');
  await page.waitForSelector('.city');
  await page.waitForTimeout(1000);
  assert.equal(await page.locator('#'+cancelled.id+' .health i').evaluate(el=>el.style.width),cancelled.before);
  assert.equal(await page.locator('#battleCanvas canvas,#battleStage.acting,#battleStage.ultimate,.damage-float,.finish-cut').count(),0);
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

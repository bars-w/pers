// Optional integration suite. Run from the repository root with playwright-core.
// Every request is served from dist/. The test profile is disposable.
const {chromium}=require('playwright-core');
const fs=require('node:fs/promises'),path=require('node:path');
const assert=require('node:assert/strict');

(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,
   args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 const errors=[],useSwiftShader=process.argv.includes('--swiftshader');
 try{
  const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  await p.route('**/*',async r=>{
   const u=new URL(r.request().url()),name=u.pathname==='/'?'index.html':u.pathname.slice(1);
   if(u.host!=='beast.test'||name.includes('..'))return r.abort();
   let body=await fs.readFile(name==='standalone.html'?'design/build-v16/showroom.html':path.join('dist',name));
   // Override only the test response. The production renderer rejects software GL.
   if(useSwiftShader&&name==='render-runtime.mjs')body=body.toString()
    .replace('failIfMajorPerformanceCaveat:true','failIfMajorPerformanceCaveat:false')
    .replace('if(/swiftshader|','if(false&&/swiftshader|');
   await r.fulfill({body,contentType:{'.mjs':'text/javascript','.js':'text/javascript','.webp':'image/webp','.woff':'font/woff','.html':'text/html','.css':'text/css'}[path.extname(name)]});
  });
  const click=sel=>p.locator(sel).first().click({timeout:15000});
  const act=x=>click('[data-act="'+x+'"]:visible');
  const meta=x=>click('[data-meta="'+x+'"]:visible');
  const nav=x=>click('.rail [data-nav="'+x+'"]');
  const state=()=>p.evaluate(async()=>(await import('./meta.mjs')).load());
  const check=async (selector,count)=>{
   const bad=await p.evaluate(({selector,count})=>{
    const nodes=[...document.querySelectorAll(selector)];
    if(nodes.length!==count)return ['count',nodes.length];
    const rect=document.querySelector('.screen.active').getBoundingClientRect();
    const bottom=Math.min(rect.bottom,document.querySelector('.rail').getBoundingClientRect().top);
    return nodes.flatMap(n=>{
     const r=n.getBoundingClientRect();
     const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
     return r.width<19||r.height<19||r.left<rect.left-1||r.right>rect.right+1||r.top<rect.top-1||r.bottom>bottom+2||!n.contains(hit)?
      [[n.innerText.slice(0,30),[r.x,r.y,r.width,r.height,bottom].map(Math.round),hit?.className]]:[];
    });
   },{selector,count});
   assert.deepEqual(bad,[],selector+' at '+JSON.stringify(p.viewportSize())+' '+JSON.stringify(bad));
  };
  const layouts=async(selector,n)=>{
   for(const [width,height] of [[320,568],[844,390],[1280,720],[390,844]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(300);
    await check(selector,n);
   }
  };
  if(process.argv.includes('--showroom')){
   for(const name of ['showroom.html','standalone.html']){
    await p.goto('https://beast.test/'+name+'?hero=14&style=eclipse#14');
    await p.waitForSelector('nav button[aria-pressed=true]');
    assert.equal(await p.locator('#outfit').inputValue(),'eclipse');
    assert.equal(await p.locator('h1').innerText(),'Вулкано');
    await p.locator('#outfit').selectOption('jade');await click('#spar');await click('#hold');
    await p.locator('#outfit').selectOption('classic');
    assert.equal(await p.locator('#spar').getAttribute('aria-pressed'),'true');
    await click('#spar');await click('nav [data-id="2"]');
    await p.waitForFunction(()=>document.querySelector('h1').innerText==='Нери');
    assert.deepEqual(errors,[]);
   }
   console.log('Both inspection builds loaded, switched styles and demonstrated partner moves');return;
  }
  await p.goto('https://beast.test/');
  await p.waitForSelector('.city');await p.evaluate(()=>document.fonts.ready);
  if(useSwiftShader){
   // Deterministic shader and pose checks. SwiftShader is a CPU-backed
   // conformance test only. Its timings have no hardware benchmarking value.
   const run=await p.evaluate(async()=>{
    const {Stage}=await import('./arena.mjs'),{createBattle}=await import('./battle.mjs');
    const {defaults}=await import('./meta.mjs'),s=defaults();
    const host=document.createElement('div');
    host.style.cssText='position:fixed;inset:0;width:320px;height:480px;z-index:10000';
    document.body.append(host);
    const render=new Stage(host,{quality:'low'});render.pause=true;
    const battle=createBattle(s,'arena',()=>.5);
    for(const u of battle.units)u.style=u.slot%2?'eclipse':'jade';
    render.showBattle(battle.units,'#f9b578');
    if(render.soft)throw Error('WebGL2 was not available');
    const gl=render.renderer.getContext();
    const actors=render.models.slice(0,4);
    for(const actor of actors){
     const n=actor.u.slot,id=actor.id;
     render.act(id,'e0',actor.b.skills[n],n);
     for(const z of [.19,.4,.53,.73]){
      const tick=render.cast.start+z*render.cast.duration;
      if(z===.4)render.burst('e0','#ffc755','damage',{weak:true,crit:true,absorbed:9});
      render.frame(tick,z);
     }
    }
    gl.finish();
    const diag=render.diagnostics(),error=gl.getError();
    const activeId=render.cast.actor.id;
    render.switchToSprites();
    const preserved=render.cast.actor.id===activeId&&render.cast.actor===render.models[3]&&render.cast.actor.style==='eclipse';
    render.frame(performance.now(),2);render.dispose();host.remove();
    return {backend:diag.backend,drawCalls:diag.drawCalls,triangles:diag.triangles,error,preserved};
   });
   assert.equal(run.backend,'three-webgl2');assert.equal(run.error,0);assert(run.drawCalls>=8);
   assert(run.preserved);assert.deepEqual(errors,[]);console.log(run);return;
  }
  await nav('shop');
  await layouts('.storefront button',12);
  await click('[data-act="catalog"][data-id="premium"]');
  assert(!/SDK|отключены/.test(await p.locator('.shop-catalog').innerText()));
  await click('.shop-catalog [data-nav="pass"]');
  await layouts('.star-grid button',15);
  await click('[data-meta="passPage2"][data-delta="1"]');
  assert.equal(await p.locator('.star-grid button').first().getAttribute('data-n'),'6');
  await click('.star-grid button');
  await click('.modal [data-nav="quests"]');
  assert(await p.locator('#quests.active').count());
  await nav('shop');await click('.storefront .event-art');
  assert.equal((await state()).sky.eclipse,false);
  const canvas=await p.locator('#skyModel .actors').elementHandle();
  await act('pickHero');
  assert.equal(await p.locator('.star-picker button').count(),20);
  await click('[data-act=selectHero][data-id="14"]');
  assert.equal(await p.locator('.outfit-buy button').innerText(),'Как получить');
  await click('[data-act=tryStyle][data-id=jade]');
  assert(await canvas.evaluate(c=>c===document.querySelector('#skyModel .actors')));
  await act('pickHero');await click('[data-act=selectHero][data-id="0"]');
  await click('[data-act=tryStyle][data-id=eclipse]');
  await act('seeEclipse');await act('buyEclipse');
  const saved=await state();
  assert.equal(saved.gems,40);assert.equal(saved.sky.heroes[0].style,'eclipse');
  console.log('Store, pass, modal navigation and cosmetic checkout OK');
  await p.reload();await click('.sky-link');
  assert(await p.locator('.dyes [data-id="eclipse"][aria-pressed=true]').count());
  await act('starMove');await click('[data-act=skyTab][data-id=week]');
  await layouts('.sky-controls button',13);
  await nav('team');
  assert.equal(await p.locator('.parade .style-eclipse').count(),1);
  await click('#team .fight-now');
  await click('#battleTop [data-nav=home]');await act('retreat');
  assert.equal((await state()).sky.tour.stars,0);
  await nav('team');await click('#team .fight-now');
  await act('speed');await act('auto');
  await p.waitForSelector('.after-bonds',{timeout:115000});
  const result=await state();
  assert.equal(result.sky.tour.stars,1);assert.equal(result.history[0].sky.heroes.length,4);
  console.log('Auto match',result.history[0].won?'win':'loss','round',result.history[0].round);
  await click('.after-bonds');await click('[data-act=bondInfo][data-n="5"]');
  assert.equal(await p.locator('[data-act=claimRoster]').count(),1);
  await act('claimRoster');await click('.prize-show [data-act=close]');
  await click('[data-act=skyTab][data-id=week]');await act('takeStars');
  let collected=await state();
  assert.deepEqual(collected.sky.tour.free,[1]);assert.deepEqual(collected.sky.heroes[0].taken,[5]);
  await p.evaluate(async()=>{
   const M=await import('./meta.mjs'),s=M.load();
   s.gems=870;s.season.xp=480;s.sky.heroes[0].bond=75;M.save(s);
  });
  await p.reload();await click('.sky-link');
  await click('[data-act=tryStyle][data-id=jade]');await act('getJade');
  await click('.prize-show [data-act=close]');
  assert.equal((await state()).sky.heroes[0].style,'jade');
  await nav('home');await click('#home [data-nav=pass]');
  await click('.pass-buy [data-tier="1"]');await meta('passConfirm');
  await meta('passAll');await click('.prize-show [data-act=close]');
  const final=await state();
  assert.equal(final.season.tier,1);assert.equal(final.season.paid.length,4);
  assert.deepEqual(errors,[]);
  console.log('4 viewport sizes, save, retreat, auto battle, results, milestones, wardrobe and retroactive pass rewards OK');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

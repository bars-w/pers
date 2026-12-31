// Run node scripts/build.mjs all first. Real HTTP and a fresh SW profile.
// Uses static local files only. Counts raw response bodies, without compression.
const {chromium}=require('playwright-core'),http=require('node:http');
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const out=path.resolve(__dirname,'../out');
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.webp':'image/webp'};
const errors=[],requests=[];
let blockArena=true,release;
const gate=new Promise(resolve=>release=resolve);
const server=http.createServer(async(req,res)=>{
 const addr=new URL(req.url,'http://127.0.0.1');
 let name=addr.pathname.slice(1);
 if(name.endsWith('/'))name+='index.html';
 const file=path.resolve(out,name);
 if(!file.startsWith(out+path.sep)||!fs.existsSync(file)){res.writeHead(404);res.end();return}
 const body=fs.readFileSync(file);
 requests.push({name,bytes:body.length});
 if(blockArena&&name.endsWith('/arena.mjs'))await gate;
 res.writeHead(200,{'Content-Type':types[path.extname(name)]||'application/octet-stream',
  'Cache-Control':'public, max-age=60'});
 res.end(body);
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{
  const c=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await c.addInitScript(()=>{window.BeastBreakPlatform={ready:({target})=>window.cityReady=target}});
  const p=await c.newPage();
  p.setDefaultTimeout(22000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
  const click=sel=>p.locator(sel).first().click();
  const nav=page=>click('.rail [data-nav='+page+']');
  const state=()=>p.evaluate(async()=>(await import('./meta.mjs')).load());
  const close=()=>click('.modal .close');
  const layouts=async(id,selector)=>{
   for(const [width,height] of [[320,568],[844,390],[1280,720],[390,844]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(280);
    const bad=await p.evaluate(({id,selector})=>{
     const root=document.getElementById(id),r=root.getBoundingClientRect();
     const found=[...root.querySelectorAll(selector)];
     if(!found.length)return ['empty'];
     return found.flatMap(node=>{
      const b=node.getBoundingClientRect();
      const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
      return (b.left<r.left-1||b.top<r.top-1||b.right>r.right+1||b.bottom>r.bottom+1||
       b.width<18||b.height<18||!node.contains(hit))?
       [[node.className||node.innerText,b.toJSON(),hit?.className]]:[];
     });
    },{id,selector});
    assert.deepEqual(bad,[],id+' '+width+'×'+height+' '+JSON.stringify(bad));
   }
  };
  await p.goto(origin+'web/');
  await p.waitForFunction(()=>window.cityReady==='web'&&navigator.serviceWorker.controller);
  await p.waitForTimeout(3000);
  const bytes=requests.reduce((n,f)=>n+f.bytes,0);
  console.log('Cold city + 3s',{bytes,requests:requests.length});
  assert(bytes<1e6);assert(!requests.some(r=>/arena\.mjs|art\/(rigframes|shade|valley|fortune|alliance)|three\.|costume/.test(r.name)));
  await c.setOffline(true);
  await p.reload();await p.waitForFunction(()=>window.cityReady==='web');
  assert.equal(await p.locator('#home .coffer').count(),4);await c.setOffline(false);
  await click('#home [data-nav=events]');
  const start=(await state()).tickets;
  await click('[data-meta=eventFight]');
  await p.waitForSelector('.match-load');await close();
  blockArena=false;release();await nav('home');await p.waitForTimeout(300);
  assert.equal((await state()).tickets,start);assert.equal(await p.locator('#battleCanvas canvas').count(),0);
  await nav('shop');await layouts('shop','button,select');
  await click('#shop .fortune');await click('[data-act=confirmLot]');
  const after=await state();
  assert.equal(after.chests.at(-1).type,'royal');assert.equal(after.gems,125);
  await close();await p.selectOption('#storeSection','heroes');assert.equal(await p.locator('#shop [data-act=heroOffer]').count(),3);
  await nav('sanctuary');await layouts('sanctuary','button');
  await click('.temple.forge');await click('.modal [data-system=building]');
  assert.equal((await state()).extra.sanctuary.buildings.forge,1);
  await close();await click('.departure');
  await click('.modal [data-system=expPick]:enabled');await click('.modal [data-system=expSend]');
  assert.equal((await state()).extra.expeditions.length,1);await close();
  await nav('team');await layouts('team','.party-slot button,.fight-now,.team-links button,.view-party');
  const onlyNew=requests.length;
  await click('.view-party');await p.waitForTimeout(200);
  assert(requests.slice(onlyNew).some(f=>f.name.includes('-idle.webp')));
  await nav('collection');await layouts('collection','button');
  await click('#collection [data-act=bookPage]:enabled');
  assert.equal(await p.locator('.book-reserve button').count(),7);
  await click('[data-act=bookFilters]');await p.selectOption('#ownedFilter','owned');await click('[data-act=applyFilters]');
  assert.equal(await p.locator('.book-reserve button').count(),8);
  await click('.book-reserve [data-id="0"]');await p.waitForSelector('#detailCanvas .actors');
  assert.deepEqual(requests.filter(f=>f.name.includes('art/shade/')).map(f=>f.name),['web/art/shade/0.mjs']);
  await click('.modal [data-meta=beastLevel]');assert.equal((await state()).owned[0].level,2);
  await close();assert.equal(await p.locator('#detailCanvas').count(),0);
  console.log('Four layouts, cancellation, store, buildings, expeditions, party, filters and upgrade OK');
  await nav('home');await click('#settingsBtn');await click('[data-act=offline]');
  await p.waitForFunction(()=>document.querySelector('[data-act=offline]')?.innerText.includes('доступна офлайн'),null,{timeout:120000});
  await c.setOffline(true);await p.reload();await p.waitForFunction(()=>window.cityReady==='web');
  await nav('team');await click('#team .fight-now');await p.waitForSelector('#battleCanvas .actors');
  assert.equal(await p.locator('.battle-label').count(),8);
  assert.equal((await state()).gems,125);await c.setOffline(false);
  console.log('Full opt-in cache and offline battle OK');
  for(const name of ['vk','playgama','android']){
   await p.goto(origin+(name==='android'?'android/www':name)+'/');
   await p.waitForFunction(target=>window.cityReady===target,name);
   assert.equal(await p.evaluate(()=>!!navigator.serviceWorker.controller),false);
   await nav('sanctuary');await click('.temple.garden');
   const back=()=>p.evaluate(()=>!window.dispatchEvent(new Event('beast:back',{cancelable:true})));
   assert(await back());assert(await back());assert(!await back());
   await p.evaluate(()=>{window.dispatchEvent(new Event('beast:pause'));window.dispatchEvent(new Event('beast:resume'))});
   assert.equal(await p.locator('#home.active').count(),1);
   if(name==='vk'){
    // This is a local contract test, without platform requests or checkout.
    await p.evaluate(()=>Object.assign(window.BeastBreakPlatform,{
     getCatalog:async()=>[{sku:'gems_300',formattedPrice:'<Цена> 12'}],
     purchase(){throw Error('Unexpected checkout')},verifyReceipt(){throw Error('Unexpected receipt')}
    }));
    await nav('shop');await click('#shop [data-id=premium]');
    const button=p.locator('.paid-product [data-id=gems_300]');
    await p.waitForFunction(()=>document.querySelector('.paid-product [data-id=gems_300]')?.textContent.includes('<Цена> 12'));
    assert.equal(await button.locator('*').count(),0);
    await button.click();
    await p.waitForFunction(()=>document.querySelector('[data-meta=purchaseSku]')?.textContent.includes('<Цена> 12'));
    await close();
   }
   console.log(name,'web payload OK');
  }
  assert.deepEqual(errors,[]);
 }finally{release();await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());

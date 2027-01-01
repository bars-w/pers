const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/duel.html?play=profile';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-webgl']});
 const errors=[];
 try{
  const open=async()=>{
   const p=await browser.newPage({viewport:{width:360,height:720},reducedMotion:'reduce'});
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(14000);
   await p.goto(url);await p.waitForSelector('#recovery');return p;
  };
  const act=(p,cmd)=>p.click('[data-cmd="'+cmd+'"]');
  const pages=await Promise.all([open(),open(),open(),open()]);
  const [a,b,c,d]=pages;
  await Promise.all(pages.map(p=>act(p,'cup:status')));
  await act(a,'cup:create');
  const code=await a.inputValue('input[readonly]');
  for(const p of [b,c,d]){
   await p.fill('#cup-code',code);
   await act(p,p===b?'cup:red':'cup:blue');
   await p.waitForSelector('[data-cmd="cup:ready"]');
  }
  await Promise.all(pages.map(p=>act(p,'cup:ready')));
  await Promise.all(pages.map(p=>p.waitForSelector('[data-key="guard"]:enabled')));
  await Promise.all(pages.map(async p=>{
   await p.click('[data-key="guard"]');await act(p,'confirm');
  }));
  await Promise.all(pages.map(p=>p.waitForSelector('#board .seam:text("Раунд 2")')));
  await Promise.all([c,d].map(p=>p.evaluate(async()=>{
   await (await import('./arena-profile.mjs')).access.request('leave',{match:new URL(location).searchParams.get('resume')});
  })));
  await act(a,'backCup');
  await a.waitForSelector('dialog h3:text("Тур 2")');
  await act(a,'collectionBack');await act(a,'social:list');
  await a.click('dialog details summary');await a.click('[data-cmd^="social:add:"]');
  await a.waitForSelector('summary:text("Заявка отправлена")');
  await c.goto(url);await act(c,'social:list');await c.click('summary:text("Входящая")');
  await c.click('[data-cmd^="social:add:ref:"]');await c.waitForSelector('summary:text("Друг")');
  for(const p of [a,c]){
   await p.click('dialog details:last-of-type summary');
   await p.click('[data-cmd^="social:permissions:"]');
   await p.click('[data-cmd^="social:share:"]');
   await p.waitForSelector('[data-cmd^="social:unshare:"]');
  }
  const link=await c.inputValue('dialog input[readonly]');
  await b.goto(url);await act(b,'social:list');
  await b.fill('#watch-code',link);await act(b,'social:watch');
  await b.waitForSelector('[data-cmd="backProfile"]');
  await a.click('[data-cmd^="social:unshare:"]');
  await a.waitForSelector('[data-cmd^="social:share:"]');
  await act(b,'backProfile');await act(b,'social:list');
  await b.fill('#watch-code',link);await act(b,'social:watch');
  await b.waitForSelector('#contact-status:text("Повтор недоступен")');
  assert.deepEqual(errors,[]);
  console.log('Four profiles, team cup, two simultaneous duels, second round and mutual friendship OK');
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const home='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-gpu','--disable-webgl']});
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
 const errors=[],songs=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{
  if(r.url().endsWith('.mp3'))songs.push([new URL(r.url()).pathname,r.headers()['content-type']]);
 });
 p.setDefaultTimeout(15000);
 await p.addInitScript(()=>{
  window.tracks=new Set();window.notes=0;
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.loop){
    tracks.add(this);this.addEventListener('ended',()=>tracks.delete(this),{once:true});
   }else notes++;
   return start.apply(this,args);
  };
 });
 const track=seconds=>p.waitForFunction(t=>tracks.size===1&&Math.abs([...tracks][0].buffer.duration-t)<.1,seconds);
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage['beastbreak:v1']).settings);
 const signal=name=>p.evaluate(name=>window.dispatchEvent(new Event(name)),name);
 const idle=()=>p.waitForFunction(()=>tracks.size===0);
 try{
  await p.goto(home);await p.waitForSelector('.city');
  assert.equal(await p.evaluate(()=>notes+tracks.size),0);
  assert.equal(songs.length,0);
  await p.click('#settingsBtn');await track(42.667);
  assert.deepEqual(songs,[['/music/city.mp3','audio/mpeg']]);
  await p.fill('#musicVolume','15');assert.equal((await saved()).musicVolume,15);
  await p.click('[data-act=music]');await idle();
  assert.equal((await saved()).music,false);
  const old=await p.evaluate(()=>notes);
  await p.click('.modal .close');await p.click('#settingsBtn');
  assert(await p.evaluate(()=>notes)>old);
  await p.click('[data-act=music]');await track(42.667);
  await signal('beast:pause');
  await p.waitForFunction(()=>[...tracks][0].context.state==='suspended');
  await signal('beast:resume');
  await p.waitForFunction(()=>[...tracks][0].context.state==='running');
  await p.click('.modal .close');await p.click('#home [data-mode=campaign]');await track(48);
  await p.click('#battleTop [data-nav=home]');await p.click('[data-act=retreat]');await track(42.667);
  await p.goto(home+'duel.html?play=train');
  await p.click('#more');await track(48);
  await p.click('[data-cmd=music]');await idle();
  await p.reload();await p.click('#more');
  assert.match(await p.textContent('[data-cmd=music]'),/выкл/);
  await p.route('**/music/*.mp3',r=>r.abort());
  await p.click('[data-cmd=music]');await p.click('[data-cmd=close]');
  await p.click('[data-key=guard]');await p.click('[data-key=guard]');
  await p.click('[data-cmd=confirm]');await p.waitForSelector('[data-key=guard]');
  assert.match(await p.textContent('.seam'),/Раунд 2/);await idle();
  assert((await p.evaluate(()=>notes))>1);
  assert.deepEqual(errors,[]);
  console.log('No pre-gesture audio, both decoded loops, music-only mute, volume, pause, transitions and missing track OK');
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)});

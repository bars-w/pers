const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright-core');
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
  args:['--disable-dev-shm-usage','--disable-gpu','--disable-webgl']});
 const p=await browser.newPage({viewport:{width:320,height:568},serviceWorkers:'block',reducedMotion:'reduce',hasTouch:true});
 const errors=[],issues=[];
 p.setDefaultTimeout(18000);
 p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
 try{
  await p.goto(origin+'duel.html?play=train');
  await p.waitForSelector('[data-key="guard"]');
  // Real free practice after four rounds. The frontline tank has a beacon,
  // full team gauge and a living partner, giving all ten command buttons.
  await p.evaluate(async()=>{
   const T=await import('./tactics.mjs'),P=await import('./practice.mjs'),seed=5;
   const c=P.sparring([1,0,2,3],{enemy:[0,1,2,3],field:5,lead:0,forms:true,style:1,seed}),history=[];
   let b=P.start(c);
   for(let r=1;r<=4;r++){
    const plans=[T.plan(b,0,0,T.rng(seed+b.round)),P.opponent(c,b)];
    history.push({before:b,plans,timeout:[false,false]});b=T.resolve(b,plans).state;
   }
   sessionStorage.setItem('beast.practice',P.snapshot(c,history,[],false,false));
  });
  await p.reload();
  await p.waitForSelector('[data-key="take"]');
  assert.equal(await p.locator('#actions button.move').count(),10);
  await p.evaluate(()=>document.fonts.ready);
  async function check(width,height,key){
   const bad=await p.evaluate(()=>{
    const failures=[];
    const nodes=document.querySelectorAll('header button,#actions button,#orders button,#form,#board button');
    for(const node of nodes){
     const rect=node.getBoundingClientRect();
     if(!rect.width)continue;
     const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
     const id=node.dataset.key??node.dataset.cell??node.id??node.innerText;
     if(!node.contains(hit)||rect.width<24||rect.height<24||rect.x<-.5||rect.right>innerWidth+.5||rect.y<-.5||rect.bottom>innerHeight+.5)
      failures.push([id,'bounds',rect.toJSON(),hit?.className]);
     if(node.matches('#actions button,#orders button')&&node.scrollWidth>node.clientWidth+1)
      failures.push([id,'overflow',node.innerText,node.scrollWidth,node.clientWidth]);
    }
    for(const label of document.querySelectorAll('.move>span,.info small,.info strong,#orders small')){
     const r=label.getBoundingClientRect(),box=label.closest('button').getBoundingClientRect();
     if(r.width&&(r.left<box.left||r.right>box.right+.6||r.top<box.top||r.bottom>box.bottom+.6||label.scrollWidth>label.clientWidth+1))
      failures.push([label.innerText,'label',r.width,box.width,label.scrollWidth]);
    }
    return failures;
   });
   if(bad.length)issues.push([width,height,key,bad]);
  }
  for(const [width,height] of [[320,568],[568,320],[667,375],[844,390],[390,844],[768,1024],[1024,768],[1280,720]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(140);
   if(process.env.QA_SHOTS)await p.screenshot({path:path.join(process.env.QA_SHOTS,'layout-'+width+'.png')});
   await check(width,height,'tank');
   await p.tap('[data-key="riposte"]');
   await p.waitForSelector('[data-cmd="undo0"]');await check(width,height,'draft');
   await p.tap('[data-cmd="undo0"]');await p.waitForSelector('[data-key="take"]');
  }
  assert.deepEqual(errors,[]);
  if(issues.length)console.error(JSON.stringify(issues).slice(0,1700));
  assert.equal(issues.length,0);
  console.log('v22 • 10 moves, labels, pending riposte and touch centres in 8 layouts OK');
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)});

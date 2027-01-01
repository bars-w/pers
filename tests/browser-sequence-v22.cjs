// Render the real 4v4 sprite stage, including effects. QA_SHOTS receives one
// sheet per hero, with consecutive rows for the two speeds of each skill.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const out=process.env.QA_SHOTS;
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-gpu','--disable-webgl']});
 try{
  const page=await browser.newPage({serviceWorkers:'block',reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await page.route('**/sequence.html',route=>route.fulfill({contentType:'text/html',body:
   '<!doctype html><div id="board" style="width:242px;height:224px"></div>'}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/sequence.html');
  const count=await page.evaluate(async()=>{
   const {Stage}=await import('./arena.mjs'),{ROSTER,getBeast}=await import('./data.mjs');
   const {createBattle,action}=await import('./battle.mjs'),{defaults}=await import('./meta.mjs');
   const {eventColor,battleFeedback}=await import('./feedback.mjs');
   const {melee}=await import('./move-set.mjs');
   const s=new Stage(document.getElementById('board'),{forceSprites:true});
   s.pause=true;
   // Wait for a newly requested direction or action strip before recording
   // the frame. The loader can start another transfer after the first pair.
   const pending=new Set(),OriginalImage=Image;
   window.Image=class extends OriginalImage{
    set src(url){super.src=url;pending.add(this)}
    get src(){return super.src}
   };
   const rows=[],draw=s.renderer.ctx.drawImage.bind(s.renderer.ctx);
   s.renderer.ctx.drawImage=(img,x,y,w,h,...rest)=>{
    if(img.src.includes('/rigframes/'))rows.push(y/h);
    draw(img,x,y,w,h,...rest);
   };
   const phases=[19,35,47,57,71,87,132],w=242,h=224,pitch=w+4,step=h+22;
   const sheet=document.createElement('canvas'),c=sheet.getContext('2d',{alpha:false});
   sheet.width=4+pitch*phases.length;sheet.height=26+8*step;
   const sky=c.createLinearGradient(0,0,0,h);
   sky.addColorStop(0,'#2c214a');sky.addColorStop(1,'#886167');
   async function render(ms){
    rows.length=0;
    s.frame(ms,2+ms/1000);
    if(pending.size){
     while(pending.size){
      const images=[...pending];pending.clear();
      await Promise.all(images.map(i=>i.decode()));
     }
     rows.length=0;
     s.renderer.renderStage(s,2+ms/1000);
    }
    if(s.renderer.info.render.calls!==8)throw Error('Missing fighter');
   }
   window.review=async index=>{
    const hero=ROSTER[index],b=createBattle(defaults(),'campaign',()=>.25);
    const order=[0,1,2,3,2,1,3,4],at=order.slice(0,4).indexOf(hero.id);
    if(at>=0)order[at]=3;
    order[3]=hero.id;
    b.units.forEach((unit,i)=>{
     const h=getBeast(order[i]);
     Object.assign(unit,{b:h,level:6,atk:h.atk,max:h.hp*2,hp:unit.side?h.hp*2:h.hp,energy:100});
    });
    const actor=b.units[3];b.turn=actor.id;
    const initial=b.units.map(u=>({...u}));
    s.units.clear();s.models=[];s.forceResize=true;
    s.showBattle(b.units,'#f9b578');s.start=-5000;s.setActive(actor.id,[]);
    c.fillStyle='#171423';c.fillRect(0,0,sheet.width,sheet.height);
    c.font='bold 14px sans-serif';c.fillStyle='#ffda8b';
    phases.forEach((pct,i)=>c.fillText(pct+'%',8+pitch*i,18));
    const checks=[];
    for(const [k,skill] of hero.skills.entries())for(const speed of [1,2]){
     b.units.forEach((unit,i)=>Object.assign(unit,initial[i]));
     const support=skill.type.includes('heal'),target=b.units[support?1:7];
     const duration=s.act(actor.id,target.id,skill,k,speed),spell=s.cast;
     spell.start=spell.actor.start=0;
     const y=26+step*(k*2+speed-1);
     c.fillStyle=speed===1?'#ffda8b':'#9ceee3';
     c.fillText(hero.name+' · '+skill.name+' · ×'+speed,8,y+h+16);
     const trace=[],events=[];
     for(const [col,pct] of phases.entries()){
      const ms=duration*pct/100;
      if(pct===47){
       const {events:log}=action(b,k,target.id,()=>.2);
       for(const ev of battleFeedback(log).hits){
        s.burst(ev.id,eventColor(ev,hero.e.color),ev.kind,ev);
        const hit=s.hits.at(-1);hit.start=ms;
        if(ev.kind==='damage')hit.r.start=ms;
        events.push(ev.kind+'@'+ev.id);
       }
      }
      await render(ms);
      const reach=spell.actor.m.position.distanceTo(spell.target.m.position);
      if(!Number.isFinite(reach))throw Error('Invalid projection');
      trace.push(+reach.toFixed(5));
      if(pct<100&&!rows.includes(k+1))throw Error('Missing attack strip '+[index,k,speed,pct,rows]);
      if(pct===57&&!support&&rows.filter(row=>row===7).length!==spell.targets.length)throw Error('Missing recoil');
      if(pct>100&&(s.cast||s.hits.length||s.models.some(m=>m.pose||m.m.position.distanceTo(m.base)>.0001)))throw Error('Incomplete return');
      c.save();c.translate(4+col*pitch,y);c.fillStyle=sky;c.fillRect(0,0,w,h);
      for(const src of [s.terrain.canvas,s.floor.canvas,s.renderer.domElement,s.fg.canvas])c.drawImage(src,0,0,w,h);
      c.restore();
     }
     if(melee.has(spell.pose)&&trace[2]>=trace.at(-1))throw Error('Missing approach');
     checks.push({hero:hero.name,skill:skill.name,speed,duration,events,trace});
    }
    return {checks,sheet:sheet.toDataURL('image/jpeg',.92)};
   };
   window.closeStage=()=>s.dispose();
   return ROSTER.length;
  });
  const results=[];
  if(out)await fs.mkdir(out,{recursive:true});
  for(let i=0;i<count;i++){
   const {checks,sheet}=await page.evaluate(i=>window.review(i),i);
   for(let j=0;j<checks.length;j+=2){
    const [normal,fast]=checks.slice(j,j+2);
    assert.equal(normal.duration,fast.duration*2);
    assert.deepEqual(normal.events,fast.events);
    assert.deepEqual(normal.trace,fast.trace);
   }
   results.push(...checks);
   if(out)await fs.writeFile(path.join(out,'sequence-'+i+'.jpg'),Buffer.from(sheet.split(',')[1],'base64'));
   console.log(i,checks[0].hero,'OK');
  }
  await page.evaluate(()=>window.closeStage());
  assert.equal(results.length,160);
  assert.deepEqual(errors,[]);
  if(out)await fs.writeFile(path.join(out,'sequences.json'),JSON.stringify(results,null,2));
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)});

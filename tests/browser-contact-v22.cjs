// Check sprite silhouettes before foreground spell FX. An attacker must not
// hide most of the defender or just transfer that overlap to a neighbour.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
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
  await page.route('**/contact.html',route=>route.fulfill({contentType:'text/html',body:
   '<!doctype html><div id="board" style="width:242px;height:224px"></div>'}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/contact.html');
  const results=await page.evaluate(async()=>{
   const {Stage}=await import('./arena.mjs'),{ROSTER,getBeast}=await import('./data.mjs');
   const {melee,moveFor}=await import('./move-set.mjs');
   // The atlas loader starts at most two transfers at a time.
   const pending=new Set(),OriginalImage=Image;
   window.Image=class extends OriginalImage{
    set src(url){super.src=url;pending.add(this)}
    get src(){return super.src}
   };
   const ready=async()=>{
    while(pending.size){
     const images=Array.from(pending);pending.clear();
     await Promise.all(images.map(i=>i.decode()));
    }
   };
   const host=document.getElementById('board'),s=new Stage(host,{forceSprites:true});
   s.pause=true;s.buildFloor=()=>{};
   const team=[2,1,3,4].map(id=>getBeast(id));
   const masks=Array.from({length:team.length+1},()=>{
    const canvas=document.createElement('canvas');
    canvas.width=host.clientWidth;canvas.height=host.clientHeight;
    return canvas.getContext('2d',{willReadFrequently:true});
   });
   // Copy each draw at its actual scale, mirror, crop and position.
   const ctx=s.renderer.ctx,draw=ctx.drawImage.bind(ctx);
   let draws=0,measure=false;
   ctx.drawImage=(img,...args)=>{
    if(measure){
     const c=masks[draws++];
     if(!c||args.length!==8||img.src.includes('/faces/'))throw Error('Missing sprite strip '+img.src);
     c.setTransform(ctx.getTransform());c.imageSmoothingQuality=ctx.imageSmoothingQuality;
     c.drawImage(img,...args);c.resetTransform();
    }
    draw(img,...args);
   };
   function coverage(actor,target){
    if(draws!==masks.length)throw Error('Expected all combatants');
    const order=s.models.slice().sort((a,b)=>s.point(a.m.position).y-s.point(b.m.position).y);
    const pixels=i=>masks[i].getImageData(0,0,s.w,s.h).data;
    const index=order.indexOf(actor),front=pixels(index);
    let victim=0,neighbour=0;
    for(let i=0;i<index;i++){
     const back=pixels(i);
     let hidden=0,total=0;
     for(let j=3;j<back.length;j+=4){
      total+=back[j];hidden+=back[j]*front[j]/255;
     }
     if(!total)throw Error('Empty silhouette');
     if(order[i]===target)victim=hidden/total;
     else neighbour=Math.max(neighbour,hidden/total);
    }
    return {victim,neighbour};
   }
   const rows=[];
   try{
    for(const hero of ROSTER)for(const [index,skill] of hero.skills.entries()){
     const pose=moveFor(hero,index);
     if(!melee.has(pose))continue;
     for(const [slot,target] of team.entries()){
      // Only the moving unit and the opposing row can overlap at contact.
      const units=[hero,...team].map((b,i)=>({b,side:i?1:0,slot:i?i-1:slot,id:'unit'+i,hp:100}));
      s.units.clear();s.models=[];s.forceResize=true;
      s.showBattle(units,'#ffaaee');s.start-=5000;
      const a=s.models[0],b=s.models[slot+1];
      for(const speed of [1,2]){
       const duration=s.act(a.id,b.id,skill,index,speed),start=s.cast.start;
       const frame=z=>s.frame(start+duration*z,2+duration*z/1000);
       const hit=()=>{s.burst(b.id,'#ffffbb','damage');s.hits[0].start=b.start=start+duration*.47};
       // Warm both strips before measuring. Replay the impact on the attack clock.
       frame(.47);hit();frame(.53);await ready();
       b.pose=null;s.hits=[];
       const row={hero:hero.name,pose,target:target.name,slot,speed,victim:0,neighbour:0};
       for(const pct of [37,40,41,43,45,47,49,51,53,55,57,59,61,63,65,67,69,71]){
        if(pct===49)hit();
        measure=true;draws=0;
        for(const c of masks)c.clearRect(0,0,s.w,s.h);
        frame(pct/100);
        measure=false;
        const {victim,neighbour}=coverage(a,b);
        if(victim>row.victim){row.victim=victim;row.phase=pct/100}
        row.neighbour=Math.max(row.neighbour,neighbour);
       }
       frame(1.32);
       if(s.cast||s.hits.length||a.pose||b.pose||a.m.position.distanceTo(a.base)>1e-5)throw Error('Failed to return');
       rows.push(row);
      }
     }
    }
   }finally{s.dispose();window.Image=OriginalImage}
   return rows;
  });
  assert.deepEqual(errors,[]);
  assert.equal(results.length,25*4*2);
  if(process.env.QA_SHOTS){
   await fs.mkdir(process.env.QA_SHOTS,{recursive:true});
   await fs.writeFile(path.join(process.env.QA_SHOTS,'contact.json'),JSON.stringify(results,null,2));
  }
  for(const key of ['victim','neighbour']){
   const worst=results.reduce((a,b)=>a[key]>=b[key]?a:b);
   const mean=results.reduce((n,r)=>n+r[key],0)/results.length;
   console.log(key,{mean,worst});
   assert(worst[key]<.5,'Majority of silhouette hidden: '+JSON.stringify(worst));
  }
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)});

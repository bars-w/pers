// Measure the foreground spell canvas in camera-projected regions. Include
// projectiles and actual hit events, before CSS numbers and banners.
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
  await page.route('**/area.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><div id="board"></div>'}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/area.html');
  const results=await page.evaluate(async single=>{
   const {Stage}=await import('./arena.mjs'),{ROSTER}=await import('./data.mjs');
   const {createBattle,action}=await import('./battle.mjs'),{defaults}=await import('./meta.mjs');
   const {eventColor,battleFeedback}=await import('./feedback.mjs');
   const host=document.getElementById('board'),s=new Stage(host,{forceSprites:true});
   s.pause=true;
   // The court and the character art are separate layers. Only the
   // foreground canvas contributes to these opacity samples.
   s.buildFloor=()=>{};s.renderCourt=()=>{};s.renderer.renderStage=()=>{};
   function sample(targets){
    const c=s.fg.canvas,fx=s.fg.getImageData(0,0,c.width,c.height).data;
    const sx=c.width/s.w,sy=c.height/s.h;
    const mean=(left,right,top,bottom)=>{
     let total=0,n=0;
     for(let y=Math.max(0,Math.round(top*sy));y<Math.min(c.height,Math.round(bottom*sy));y++)
      for(let x=Math.max(0,Math.round(left*sx));x<Math.min(c.width,Math.round(right*sx));x++){
       total+=fx[4*(y*c.width+x)+3];n++;
      }
     if(!n)throw Error('Empty region');
     return total/(255*n);
    };
    return targets.map(m=>{
     const root=m.m.position,w=s.size*m.fit*.24;
     const high=s.point(root,2.52*m.fit),mid=s.point(root,1.12*m.fit),foot=s.point(root);
     return {
      upper:mean(high.x-w,high.x+w,high.y,mid.y),
      lower:mean(foot.x-s.size*.36,foot.x+s.size*.36,mid.y,foot.y+s.size*.12)
     };
    });
   }
   const rows=[];
   try{
    for(const [w,h] of [[242,224],[480,260]]){
     host.style.cssText='width:'+w+'px;height:'+h+'px';
     for(const hero of ROSTER){
      const b=createBattle(defaults(),'campaign',()=>.25);
      const actor=b.units[3];b.turn=actor.id;
      Object.assign(actor,{b:hero,level:6,atk:hero.atk,energy:100,max:hero.hp});
      const initial=b.units.map(u=>({...u,max:u.max*2,hp:u.side?u.max*2:u.max}));
      s.units.clear();s.models=[];s.forceResize=true;s.showBattle(b.units,'#f9b578');
      s.start=-4000;
      const skills=[...hero.skills.entries(),['burst',{type:'aoe',name:'Дикий разлом'}]];
      for(const [index,skill] of skills){
       const group=skill.type==='aoe'||skill.type==='teamheal';
       if(group===single)continue;
       for(const speed of [1,2]){
        b.units.forEach((unit,i)=>Object.assign(unit,initial[i]));
        b.gauge[0]=100;
        const heal=skill.type.includes('heal'),target=b.units[heal?1:7];
        const duration=s.act(actor.id,target.id,skill,index,speed),{targets}=s.cast;
        // Zero the clock so the projectile cutoff at .51 is reproducible.
        s.cast.start=s.cast.actor.start=0;
        if(targets.length!==(group?4:1))throw Error('Unexpected recipient count');
        const row={width:w,hero:hero.name,element:hero.element,index,speed,heal,peak:0};
        const feedback=targets.map(()=>0);
        for(const pct of [34,38,41,44,46,47,49,51,53,56,59,62,66,71,77,83,90]){
         if(pct===47){
          const {events}=action(b,index,target.id,()=>.2);
          for(const ev of battleFeedback(events).hits){
           s.burst(ev.id,eventColor(ev,hero.e.color),ev.kind,ev);
           const hit=s.hits.at(-1);hit.start=duration*.47;
           if(ev.kind==='damage')hit.r.start=hit.start;
          }
          if(targets.some(t=>!s.hits.some(e=>e.r===t&&e.type===(heal?'heal':'damage'))))throw Error('Missing combat feedback');
         }
         const ms=duration*pct/100;
         s.frame(ms,2+ms/1000);
         for(const [slot,{upper,lower}] of sample(targets).entries()){
          if(upper>row.peak)Object.assign(row,{peak:upper,slot,phase:pct/100});
          if(pct>=47)feedback[slot]=Math.max(feedback[slot],lower);
         }
        }
        row.cue=Math.min(...feedback);
        s.frame(duration*1.32,2+duration*.00132);
        if(s.cast||s.hits.length)throw Error('Unfinished effect');
        rows.push(row);
       }
      }
     }
    }
   }finally{s.dispose()}
   return rows;
  },process.argv.includes('--single'));
  assert.deepEqual(errors,[]);
  const single=process.argv.includes('--single');
  assert.equal(results.length,(single?47:33+20)*2*2);
  if(process.env.QA_SHOTS){
   await fs.mkdir(process.env.QA_SHOTS,{recursive:true});
   await fs.writeFile(path.join(process.env.QA_SHOTS,single?'single.json':'area.json'),JSON.stringify(results,null,2));
  }
  const peak=results.reduce((a,b)=>a.peak>=b.peak?a:b);
  const cue=results.reduce((a,b)=>a.cue<=b.cue?a:b);
  console.log({peak,cue,mean:results.reduce((a,b)=>a+b.peak,0)/results.length});
  assert(peak.peak<.5,'Heavy foreground over a target');
  assert(cue.cue>.10,'Missing impact at the feet of a target');
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)});

// Render actual Stage frames. Optional QA_SHOTS receives review sheets, never
// game assets. A software override only checks GL correctness on CPU.
const {chromium}=require('playwright-core');
const path=require('node:path');
const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const {software,options,allowSoftware}=require('./fixtures/webgl.cjs');
const photos=process.argv.includes('--portraits');
const moves=process.argv.includes('--moves');
const from=Number(process.argv.find(arg=>arg.startsWith('--start='))?.split('=')[1]||0);
const out=process.env.QA_SHOTS;
(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch(options());
 const errors=[],records=[];
 const p=await browser.newPage({viewport:{width:720,height:700},serviceWorkers:'block'});
 p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
 await p.route('**/proof.html',route=>route.fulfill({contentType:'text/html',body:
  '<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"./art/costume-shading.mjs":"./lighting.mjs"}}</script><body></body>'}));
 await allowSoftware(p);
 const write=async(name,url)=>{
  if(out)await fs.writeFile(path.join(out,name+'.jpg'),Buffer.from(url.split(',')[1],'base64'));
 };
 try{
  if(out)await fs.mkdir(out,{recursive:true});
  await p.goto(origin+'proof.html');
  await p.evaluate(async()=>{
   const {Stage}=await import('./arena.mjs'),{ROSTER}=await import('./data.mjs');
   const {lightHeroes}=await import('./lighting.mjs');
   const {createBattle,action}=await import('./battle.mjs'),{defaults}=await import('./meta.mjs');
   const {eventColor,eventText}=await import('./feedback.mjs');
   const {melee}=await import('./move-set.mjs'),{isHardware}=await import('./graphics.mjs');
   await lightHeroes(ROSTER.map(h=>h.id));
   function setup(w,h){
    const host=document.createElement('div');
    host.style.cssText='position:fixed;inset:0;width:'+w+'px;height:'+h+'px';
    document.body.append(host);
    const stage=new Stage(host,{quality:'low'});stage.pause=true;
    if(stage.soft)throw Error('WebGL2 required for this visual pass');
    return stage;
   }
   function close(stage){
    stage.renderer.getContext().finish();
    const e=stage.renderer.getContext().getError();
    stage.dispose();stage.host.remove();
    if(e)throw Error('WebGL error '+e);
   }
   function canvas(w,h){
    const el=document.createElement('canvas');
    el.width=w;el.height=h;
    const c=el.getContext('2d',{alpha:false});
    c.fillStyle='#160f24';c.fillRect(0,0,w,h);
    c.font='bold 14px sans-serif';c.fillStyle='#ffe0a2';return c;
   }
   function frame(c,x,y,stage,width,height){
    const g=c.createLinearGradient(x,y,x,y+height);
    g.addColorStop(0,'#2d2549');g.addColorStop(1,'#755c66');
    c.save();c.fillStyle=g;c.fillRect(x,y,width,height);c.restore();
    for(const src of [stage.floor.canvas,stage.renderer.domElement,stage.fg.canvas]){
     if(src.style.display!=='none')c.drawImage(src,x,y,width,height);
    }
   }
   const image=async url=>{
    const i=new Image();i.src=url;await i.decode();return i;
   };
   window.qa={ROSTER,setup,close,image,canvas,frame,createBattle,defaults,melee,isHardware,action,eventColor,eventText};
  });
  const portraits=async index=>{
   const result=await p.evaluate(async({index,software})=>{
    const {ROSTER,setup,close,image,canvas,frame,isHardware}=window.qa;
    const width=210,height=226,step=height+28;
    const c=canvas(5*(width+4)+4,step*4+32),s=setup(width,height);
    const names=[];
    if(!software&&!isHardware(s.device.adapter))throw Error('Unverified hardware');
    ['Портрет','Спереди','В профиль','Со спины','В бою · 64 пкс'].forEach((text,j)=>c.fillText(text,8+j*(width+4),21));
    for(const [i,h] of ROSTER.slice(index,index+4).entries()){
     const y=28+i*step;
     c.drawImage(await image('./art/faces/'+h.id+'.webp'),4,y+8,width,width);
     c.fillText(h.name,7,y+height+18);names.push(h.name);
     s.showSingle(h,false);const model=s.models[0];
     for(const [j,angle] of [0,Math.PI/2,Math.PI].entries()){
      model.rot=angle;
      s.frame(s.start+1050,1.05);
      frame(c,4+(j+1)*(width+4),y,s,width,height);
     }
     model.rot=-.39;s.frame(s.start+1050,1.05);
     frame(c,4+4*(width+4)+40,y+78,s,59,64);
     model.rot=Math.PI+.29;s.frame(s.start+1050,1.05);
     frame(c,4+4*(width+4)+110,y+78,s,59,64);
    }
    close(s);
    return {names,sheet:c.canvas.toDataURL('image/jpeg',.92)};
   },{index,software});
   await write('heroes-'+index,result.sheet);console.log(index,result.names.join(' · '));
  };
  if(!moves||photos)for(let i=from;i<20;i+=4)await portraits(i);
  if(!photos||moves)for(let index=from;index<20;index++){
   const result=await p.evaluate(({index,software})=>{
    const {ROSTER,setup,close,canvas,frame,createBattle,defaults,melee,isHardware,action,eventColor,eventText}=window.qa;
    const w=242,h=224,step=h+27,poses=[.29,.47,.61,1.32];
    const c=canvas(4*(w+4)+4,8*step+30);
    ['Подход','Контакт','Ответ цели','Возврат'].forEach((text,i)=>c.fillText(text,8+i*(w+4),20));
    const s=setup(w,h),b=createBattle(defaults(),'campaign',()=>.25);
    if(!software&&!isHardware(s.device.adapter))throw Error('Unverified hardware');
    const hero=ROSTER[index],actor=b.units[0];
    Object.assign(actor,{b:hero,max:hero.hp,atk:hero.atk,energy:100,level:6});
    b.turn=actor.id;
    // Let heals and drains restore real HP. Keep every defender alive for
    // the recoil and return frames, even against an elemental weakness.
    const initial=b.units.map(u=>({...u,hp:u.side?u.max:Math.floor(u.max/2)}));
    s.showBattle(b.units,'#f9b578');
    s.start-=4000;
    s.setActive(actor.id,[]);
    // Prime the rig once. Each row already ends with a rendered idle pose.
    s.frame(performance.now(),2);
    const stats=[];
    const gl=s.renderer.getContext();
    for(const [k,skill] of hero.skills.entries())for(const speed of [1,2]){
     const row=k*2+speed-1,y=28+step*row;
     const allies=skill.type==='heal'||skill.type==='teamheal';
     b.units.forEach((unit,i)=>Object.assign(unit,initial[i]));
     const target=b.units[allies?2:4]; // Directly across from the attacker.
     c.fillText(hero.name+' · '+skill.name+' · ×'+speed,8,y+h+17);
     const duration=s.act(actor.id,target.id,skill,k,speed),spell=s.cast;
     const start=spell.start,rec=spell.actor,points=[];
     const targets=spell.targets.slice(),effects=[];
     if(!targets.includes(spell.target))throw Error('Missing target');
     const area=skill.type==='aoe'||skill.type==='teamheal';
     if(targets.length!==(area?4:1))throw Error('Invalid area');
     for(const [j,z] of poses.entries()){
      if(j===2){
       const {events}=action(b,k,target.id,()=>.2);
       if(b.units.some(u=>u.hp<=0))throw Error('Lethal hit in recoil fixture');
       for(const ev of events){
        if(ev.kind!=='damage'&&!eventText(ev))continue;
        s.burst(ev.id,eventColor(ev,hero.e.color),ev.kind,ev);
        const hit=s.hits.at(-1);
        hit.start=start+duration*.47;
        if(ev.kind==='damage')hit.r.start=hit.start;
        effects.push(hit.type+'@'+hit.r.id);
       }
       const expected=allies?'heal':'damage';
       if(targets.some(t=>!effects.includes(expected+'@'+t.id)))throw Error('Missing '+expected);
       if(skill.type==='shield'&&b.units.some(u=>!u.side&&!effects.includes('shield@'+u.id)))throw Error('Missing party shield');
       if(skill.type==='drain'&&!effects.includes('heal@'+actor.id))throw Error('Missing drain');
      }
      s.frame(start+duration*z,2+duration*z/1000);
      const delta=rec.m.position.distanceTo(rec.base);
      const reach=rec.m.position.distanceTo(spell.target.m.position);
      if(!Number.isFinite(delta+reach))throw Error('Non-finite pose');
      points.push({delta,reach,pose:rec.pose,phase:rec.phase});
      if(j===2&&!allies&&targets.some(t=>t.pose!=='hit'))throw Error('Missing hit response');
      frame(c,4+j*(w+4),y,s,w,h);
     }
     if(s.cast||rec.pose||points.at(-1).delta>.0001||s.hits.length)throw Error('Return failed for '+hero.name);
     if(melee.has(spell.pose)&&points[1].reach>points.at(-1).reach+.01)throw Error('Reverse lunge');
     const error=gl.getError();if(error)throw Error('WebGL error '+error);
     stats.push({hero:hero.id,k,speed,skill:skill.name,targets:targets.length,effects,duration,points});
    }
    close(s);
    return {stats,sheet:c.canvas.toDataURL('image/jpeg',.90)};
   },{index,software});
   for(let j=0;j<8;j+=2){
    const [normal,fast]=result.stats.slice(j,j+2);
    assert.equal(normal.duration,fast.duration*2);
    assert.deepEqual(normal.effects,fast.effects);
    for(const [k,p] of normal.points.entries()){
     const q=fast.points[k];
     assert.equal(p.pose,q.pose);
     assert(Math.abs(p.delta-q.delta)<.00001);
     assert(Math.abs(p.phase-q.phase)<.00001);
    }
   }
   records.push(...result.stats);
   await write('moves-'+index,result.sheet);
   if(out)await fs.writeFile(path.join(out,'moves-'+index+'.json'),JSON.stringify(result.stats,null,2));
   console.log(index,result.stats[0].hero,'four moves × two speeds · OK');
  }
  if(!photos||moves){
   assert.equal(records.length,(20-from)*8);
   if(out)await fs.writeFile(path.join(out,'motion.json'),JSON.stringify(records,null,2));
  }
  assert.deepEqual(errors,[]);
  console.log('v22 • motion plates, no GL errors. Reviewed sequences generated:',records.length);
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)});

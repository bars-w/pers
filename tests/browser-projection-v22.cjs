// Project the articulated meshes before rasterization. Exercise the real resize,
// first-open, outfit change, rotation, greeting and skill paths without a GPU.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');

(async()=>{
 const {serve}=await import('../server/start.mjs');
 const server=serve(':memory:');
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-gpu','--disable-webgl']});
 try{
  const page=await browser.newPage({serviceWorkers:'block',reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/projection.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><div id="host"></div>'}));
  await page.goto('http://127.0.0.1:'+server.address().port+'/projection.html');
  const result=await page.evaluate(async()=>{
   const {Stage}=await import('./arena.mjs'),{T}=await import('./creatures.mjs');
   const {ROSTER}=await import('./data.mjs');
   const host=document.getElementById('host');
   const stage=new Stage(host,{forceSprites:true});
   stage.pause=true;
   const view=new T.Matrix4(),clip=new T.Matrix4(),v=new T.Vector3();
   let frames=0,worst=0,largest,failures=0;
   // Replace only the final pixel pass. Every visible body, weapon and
   // costume vertex must be in the camera frustum, including the near plane.
   stage.renderInspection=()=>{
    const [r]=stage.models,c=stage.camera;
    view.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
    r.m.updateMatrixWorld(true);
    let extent=0;
    r.m.traverseVisible(mesh=>{
     if(mesh.name!=='cel')return;
     clip.multiplyMatrices(view,mesh.matrixWorld);
     const p=mesh.geometry.attributes.position;
     for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(clip);
      extent=Math.max(extent,Math.abs(v.x),Math.abs(v.y));
      if(!(Math.abs(v.z)<=1))throw Error('Depth clipping on '+r.b.name);
     }
    });
    if(!(extent>0))throw Error('Missing or invalid vertices on '+r.b.name);
    if(extent>1)failures++;
    if(extent>worst){
     worst=extent;
     largest={hero:r.b.name,style:r.style,pose:r.pose,phase:r.phase,yaw:r.rot,aspect:c.aspect};
    }
    frames++;
   };
   try{
    for(const [w,h] of [[160,260],[210,226],[360,190]]){
     host.style.cssText='width:'+w+'px;height:'+h+'px';
     stage.resize(); // The empty preview can be measured before the rig loads.
     for(const hero of ROSTER)for(const style of ['classic','jade','eclipse']){
      stage.showSingle(hero,true,style);
      const [r]=stage.models;
      const yaw=r.rot;
      for(const key of ['signature',0,1,2,3]){
       if(key!=='signature')stage.preview(key);
       const {start,duration}=r;
       for(const phase of [0,.08,.23,.47,.61,.85,.94,1.01]){
        r.rot=yaw+2*Math.PI*phase;
        stage.frame(start+duration*phase,1.3+duration*phase/1000);
       }
       if(r.pose||stage.cast)throw Error('Unfinished preview on '+hero.name);
      }
      for(let i=0;i<16;i++){
       r.rot=(i-8)*Math.PI/8;
       stage.frame(stage.start+135*i,.135*i);
      }
      r.rot=yaw;
     }
    }
   }finally{stage.dispose()}
   return {frames,worst,largest,failures};
  });
  console.log(result);
  assert.deepEqual(errors,[]);
  assert.equal(result.frames,20*3*3*(5*8+16));
  assert.equal(result.failures,0,'Clipped inspection frames');
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exit(1)});

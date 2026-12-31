// CPU shader conformance only. Never let a software override certify a GPU.
const swift=process.argv.includes('--swiftshader');
const mesa=process.argv.includes('--llvmpipe');
const software=swift||mesa;
if(swift&&mesa)throw Error('Choose a single WebGL driver');
if(software&&process.argv.includes('--require-hardware'))throw Error('Hardware certification forbids a software override');

function options(fallbackArgs=[]){
 const args=swift?['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']:
  mesa?['--use-gl=angle','--use-angle=gl-egl','--ozone-platform=headless','--enable-gpu',
   '--ignore-gpu-blocklist','--disable-software-rasterizer','--disable-gpu-compositing','--disable-accelerated-2d-canvas']:fallbackArgs;
 return {
  executablePath:process.env.CHROME_BIN,
  headless:!process.argv.includes('--headed'),
  ...(mesa?{env:{...process.env,EGL_PLATFORM:'surfaceless',LIBGL_ALWAYS_SOFTWARE:'1',LP_NUM_THREADS:'2'}}:{}),
  args:['--disable-dev-shm-usage',...args]
 };
}

async function allowSoftware(page){
 if(!software)return;
 // Verify the actual adapter before changing the test page's fallback decision.
 const name=await page.evaluate(()=>{
  const gl=document.createElement('canvas').getContext('webgl2');
  const debug=gl?.getExtension('WEBGL_debug_renderer_info');
  const name=debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return name;
 });
 if(!(mesa?/llvmpipe/i:/swiftshader/i).test(name))throw Error('Unexpected WebGL adapter: '+name);
 console.log('Software WebGL2:',name);
 await page.route('**/graphics.mjs',async route=>{
  const res=await route.fetch();
  await route.fulfill({response:res,body:(await res.text())
   .replace('failIfMajorPerformanceCaveat:true','failIfMajorPerformanceCaveat:false')
   .replace('if(isSoftware(adapter))','if(false)')});
 });
}
module.exports={software,options,allowSoftware};

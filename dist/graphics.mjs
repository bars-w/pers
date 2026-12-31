// Small enough for the city shell. A successful context is reused by Three.js.
// Neither the browser's GPU preference nor the existence of WebGL proves hardware use.
export const gpuOptions=Object.freeze({
 alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance',
 failIfMajorPerformanceCaveat:true,depth:true,stencil:false,preserveDrawingBuffer:false
});
export const isSoftware=name=>/swiftshader|llvmpipe|softpipe|software (?:rasterizer|renderer|adapter)|microsoft basic render|lavapipe|swrast|apple software|\bWARP\b/i.test(name);
export const isHardware=name=>!!name&&!isSoftware(name)&&/NVIDIA|GeForce|Radeon|Intel|Apple|Adreno|Mali|PowerVR|AMD|Xclipse|Immortalis|Qualcomm/i.test(name);
export function releaseContext(gl){
 try{if(gl&&!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext()}catch{}
}
export function openDevice(canvas=document.createElement('canvas')){
 let gl;
 try{
  gl=canvas.getContext('webgl2',gpuOptions)||
   canvas.getContext('webgl2',{...gpuOptions,antialias:false});
  if(!gl)return {reason:'unavailable'};
  // Privacy filters may block the diagnostic extension on a perfectly usable GPU.
  let adapter='';
  try{
   const debug=gl.getExtension('WEBGL_debug_renderer_info');
   adapter=gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)||'';
  }catch{}
  if(isSoftware(adapter)){
   releaseContext(gl);
   return {reason:'software',adapter};
  }
  if(gl.isContextLost())return {reason:'lost'};
  return {gl,canvas,adapter,reason:''};
 }catch{
  releaseContext(gl);
  return {reason:'unavailable'};
 }
}
const reasons={
 unavailable:'WebGL2 недоступен в этом браузере',
 software:'браузер предложил программный WebGL2',
 lost:'потеряна связь с видеодрайвером',
 renderer:'не удалось запустить 3D',
 loading:'модели загружаются',
 assets:'не удалось загрузить модели',
 data:'включена экономия трафика',
 forced:'выбран резервный режим'
};
const names={'three-webgl2':'WebGL2','sprite-atlas':'Анимированные кадры','cpu-model':'3D на ЦП',illustration:'Иллюстрация'};
const places={city:'Город',duel:'Дуэль',battle:'Кампания и арена ИИ',hero:'Герой'};
const seen=new Map();
export function recordBackend(host,place,backend,device={}){
 const reason=device.reason||'';
 host.dataset.backend=backend;
 host.dataset.reason=reason;
 const entry={backend,reason,adapter:device.adapter||''};
 seen.set(place,entry);
 // Keep only the mode between the city and duel pages, never the device name.
 try{sessionStorage.setItem('beast.graphics.'+place,JSON.stringify({backend,reason}))}catch{}
}
export function graphicsLabel(place,driver=false){
 let entry=seen.get(place);
 if(!entry)try{entry=JSON.parse(sessionStorage.getItem('beast.graphics.'+place))}catch{}
 if(!entry||!Object.hasOwn(names,entry.backend))return '';
 let label=places[place]+' · '+names[entry.backend];
 if(Object.hasOwn(reasons,entry.reason))label+=' — '+reasons[entry.reason];
 if(driver&&seen.has(place)&&entry.adapter)label+=' · '+entry.adapter;
 return label;
}
export function showGraphics(el){
 if(el)el.textContent=Object.keys(places).map(p=>graphicsLabel(p)).filter(Boolean).join('\n')||'Откройте бой для проверки графики.';
}

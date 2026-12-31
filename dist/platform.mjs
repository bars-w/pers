// The host installs its bridge before app.mjs. A plain web build has no SDK.
export const target=document.querySelector('meta[name=beast-platform]')?.content||'web';
export const canCache=target==='web'&&location.protocol!=='file:'&&'serviceWorker' in navigator;
export const host=window.BeastBreakPlatform||null;
let registration;
export function connect({back,pause}){
 let interrupted=false;
 const update=()=>pause(interrupted||document.hidden);
 document.addEventListener('visibilitychange',update);
 window.addEventListener('pagehide',()=>pause(true));
 window.addEventListener('pageshow',update);
 window.addEventListener('beast:back',e=>{if(back())e.preventDefault()});
 window.addEventListener('beast:pause',()=>{interrupted=true;update()});
 window.addEventListener('beast:resume',()=>{interrupted=false;update()});
 document.documentElement.dataset.platform=target;
 // Two frames give the host an interactive city before secondary downloads.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  performance.mark('beast-city-ready');
  try{
   const times=JSON.parse(sessionStorage.getItem('beast.cityStarts')||'[]');
   const current=Math.round(performance.now());
   sessionStorage.setItem('beast.cityStarts',JSON.stringify(times.length?[times[0],current]:[current]));
  }catch{}
  window.dispatchEvent(new CustomEvent('beast:ready',{detail:{target}}));
  Promise.resolve().then(()=>host?.ready?.({target})).catch(()=>{});
 }));
 if(canCache){
  registration=new Promise(resolve=>{
   const start=()=>resolve(navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}));
   if(document.readyState==='complete')start();
   else window.addEventListener('load',start,{once:true});
  }).catch(()=>null);
 }
}
export async function cacheEverything(progress){
 const reg=await registration;
 if(!reg)throw new Error('Кеш недоступен');
 let limit,worker;
 try{
  worker=(await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{
   limit=setTimeout(()=>reject(new Error('Кеш не активен')),45000);
  })])).active;
 }finally{clearTimeout(limit)}
 if(!worker)throw new Error('Нет обработчика кеша');
 const {port1,port2}=new MessageChannel();
 return new Promise((resolve,reject)=>{
  let timer;
  function timeout(){clearTimeout(timer);timer=setTimeout(()=>end(false),90000)}
  function end(ok){clearTimeout(timer);port1.close();if(ok)resolve();else reject(new Error('Загрузка прервана'))}
  port1.onmessage=({data})=>{
   timeout();progress(data.done,data.total);
   if(data.finished)end(data.ok);
  };
  timeout();worker.postMessage({type:'offline'},[port2]);
 });
}

// Everything in FILES is cacheable. Only the small city shell is required on install.
const PREFIX='beastbreak@'+self.registration.scope+'#';
const CACHE=PREFIX+'v28.0.0';
const FILES=[
 "./",
 "./app.mjs",
 "./graphics.mjs",
 "./performance.html",
 "./performance.css",
 "./performance.mjs",
 "./bench.mjs",
 "./city.mjs",
 "./journey.mjs",
 "./timeline.mjs",
 "./terrace.mjs",
 "./art/terrace.webp",
 "./art/terrace-wide.webp",
 "./art/courts.webp",
 "./duel.html",
 "./awaken.mjs",
 "./art/stances/form0.webp",
 "./art/stances/form1.webp",
 "./art/rigframes/form0.webp",
 "./art/rigframes/form1.webp",
 "./duel-view.mjs",
 "./duel-marks.mjs",
 "./duel-fit.mjs",
 "./move-set.mjs",
 "./live-rigs.mjs",
 "./duel.css",
 "./arena-ui.mjs",
 "./turn-review.mjs",
 "./arena-profile.mjs",
 "./tactics.mjs",
 "./challenges.mjs",
 "./practice.mjs",
 "./series.mjs",
 "./counters.mjs",
 "./practice-ui.mjs",
 "./sfx.mjs",
 "./score.mjs",
 "./music/city.mp3",
 "./music/battle.mp3",
 "./feedback.mjs",
 "./festival.css",
 "./festival-ui.mjs",
 "./reward-ui.mjs",
 "./starlight.mjs",
 "./ornaments.mjs",
 "./art/eclipse.webp",
 "./art/wardrobe/0.webp",
 "./art/wardrobe/1.webp",
 "./art/wardrobe/14.webp",
 "./art/wardrobe/17.webp",
 "./art/wardrobe/2.webp",
 "./art/wardrobe/20.webp",
 "./art/wardrobe/22.webp",
 "./art/wardrobe/28.webp",
 "./art/wardrobe/3.webp",
 "./art/wardrobe/33.webp",
 "./art/wardrobe/36.webp",
 "./art/wardrobe/4.webp",
 "./art/wardrobe/40.webp",
 "./art/wardrobe/45.webp",
 "./art/wardrobe/5.webp",
 "./art/wardrobe/51.webp",
 "./art/wardrobe/54.webp",
 "./art/wardrobe/55.webp",
 "./art/wardrobe/6.webp",
 "./art/wardrobe/7.webp",
 "./art/stances/0.webp",
 "./art/stances/0-1.webp",
 "./art/stances/0-2.webp",
 "./art/stances/1.webp",
 "./art/stances/1-1.webp",
 "./art/stances/1-2.webp",
 "./art/stances/2.webp",
 "./art/stances/2-1.webp",
 "./art/stances/2-2.webp",
 "./art/stances/3.webp",
 "./art/stances/3-1.webp",
 "./art/stances/3-2.webp",
 "./art/stances/4.webp",
 "./art/stances/4-1.webp",
 "./art/stances/4-2.webp",
 "./art/stances/5.webp",
 "./art/stances/5-1.webp",
 "./art/stances/5-2.webp",
 "./art/stances/6.webp",
 "./art/stances/6-1.webp",
 "./art/stances/6-2.webp",
 "./art/stances/7.webp",
 "./art/stances/7-1.webp",
 "./art/stances/7-2.webp",
 "./art/stances/14.webp",
 "./art/stances/14-1.webp",
 "./art/stances/14-2.webp",
 "./art/stances/17.webp",
 "./art/stances/17-1.webp",
 "./art/stances/17-2.webp",
 "./art/stances/20.webp",
 "./art/stances/20-1.webp",
 "./art/stances/20-2.webp",
 "./art/stances/22.webp",
 "./art/stances/22-1.webp",
 "./art/stances/22-2.webp",
 "./art/stances/28.webp",
 "./art/stances/28-1.webp",
 "./art/stances/28-2.webp",
 "./art/stances/33.webp",
 "./art/stances/33-1.webp",
 "./art/stances/33-2.webp",
 "./art/stances/36.webp",
 "./art/stances/36-1.webp",
 "./art/stances/36-2.webp",
 "./art/stances/40.webp",
 "./art/stances/40-1.webp",
 "./art/stances/40-2.webp",
 "./art/stances/45.webp",
 "./art/stances/45-1.webp",
 "./art/stances/45-2.webp",
 "./art/stances/51.webp",
 "./art/stances/51-1.webp",
 "./art/stances/51-2.webp",
 "./art/stances/54.webp",
 "./art/stances/54-1.webp",
 "./art/stances/54-2.webp",
 "./art/stances/55.webp",
 "./art/stances/55-1.webp",
 "./art/stances/55-2.webp",
 "./cast.mjs",
 "./heraldry.mjs",
 "./wild-motion.mjs",
 "./bestiary.mjs",
 "./visage.mjs",
 "./insignia.mjs",
 "./drape.mjs",
 "./silk.mjs",
 "./footwork.mjs",
 "./duel.mjs",
 "./showroom.html",
 "./brocade.mjs",
 "./relics.mjs",
 "./dawn.css",
 "./art/dawn.webp",
 "./art/court.webp",
 "./art/rigframes/0-idle.webp",
 "./art/rigframes/0.webp",
 "./art/rigframes/0-1.webp",
 "./art/rigframes/0-2.webp",
 "./art/rigframes/1-idle.webp",
 "./art/rigframes/1.webp",
 "./art/rigframes/1-1.webp",
 "./art/rigframes/1-2.webp",
 "./art/rigframes/2-idle.webp",
 "./art/rigframes/2.webp",
 "./art/rigframes/2-1.webp",
 "./art/rigframes/2-2.webp",
 "./art/rigframes/3-idle.webp",
 "./art/rigframes/3.webp",
 "./art/rigframes/3-1.webp",
 "./art/rigframes/3-2.webp",
 "./art/rigframes/4-idle.webp",
 "./art/rigframes/4.webp",
 "./art/rigframes/4-1.webp",
 "./art/rigframes/4-2.webp",
 "./art/rigframes/5-idle.webp",
 "./art/rigframes/5.webp",
 "./art/rigframes/5-1.webp",
 "./art/rigframes/5-2.webp",
 "./art/rigframes/6-idle.webp",
 "./art/rigframes/6.webp",
 "./art/rigframes/6-1.webp",
 "./art/rigframes/6-2.webp",
 "./art/rigframes/7-idle.webp",
 "./art/rigframes/7.webp",
 "./art/rigframes/7-1.webp",
 "./art/rigframes/7-2.webp",
 "./art/rigframes/14-idle.webp",
 "./art/rigframes/14.webp",
 "./art/rigframes/14-1.webp",
 "./art/rigframes/14-2.webp",
 "./art/rigframes/17-idle.webp",
 "./art/rigframes/17.webp",
 "./art/rigframes/17-1.webp",
 "./art/rigframes/17-2.webp",
 "./art/rigframes/20-idle.webp",
 "./art/rigframes/20.webp",
 "./art/rigframes/20-1.webp",
 "./art/rigframes/20-2.webp",
 "./art/rigframes/22-idle.webp",
 "./art/rigframes/22.webp",
 "./art/rigframes/22-1.webp",
 "./art/rigframes/22-2.webp",
 "./art/rigframes/28-idle.webp",
 "./art/rigframes/28.webp",
 "./art/rigframes/28-1.webp",
 "./art/rigframes/28-2.webp",
 "./art/rigframes/33-idle.webp",
 "./art/rigframes/33.webp",
 "./art/rigframes/33-1.webp",
 "./art/rigframes/33-2.webp",
 "./art/rigframes/36-idle.webp",
 "./art/rigframes/36.webp",
 "./art/rigframes/36-1.webp",
 "./art/rigframes/36-2.webp",
 "./art/rigframes/40-idle.webp",
 "./art/rigframes/40.webp",
 "./art/rigframes/40-1.webp",
 "./art/rigframes/40-2.webp",
 "./art/rigframes/45-idle.webp",
 "./art/rigframes/45.webp",
 "./art/rigframes/45-1.webp",
 "./art/rigframes/45-2.webp",
 "./art/rigframes/51-idle.webp",
 "./art/rigframes/51.webp",
 "./art/rigframes/51-1.webp",
 "./art/rigframes/51-2.webp",
 "./art/rigframes/54-idle.webp",
 "./art/rigframes/54.webp",
 "./art/rigframes/54-1.webp",
 "./art/rigframes/54-2.webp",
 "./art/rigframes/55-idle.webp",
 "./art/rigframes/55.webp",
 "./art/rigframes/55-1.webp",
 "./art/rigframes/55-2.webp",
 "./arena.mjs",
 "./booth.mjs",
 "./art/booth.mjs",
 "./art/400Regular.woff2",
 "./art/700Bold.woff2",
 "./art/faces/0.webp",
 "./art/faces/1.webp",
 "./art/faces/14.webp",
 "./art/faces/17.webp",
 "./art/faces/2.webp",
 "./art/faces/20.webp",
 "./art/faces/22.webp",
 "./art/faces/28.webp",
 "./art/faces/3.webp",
 "./art/faces/33.webp",
 "./art/faces/36.webp",
 "./art/faces/4.webp",
 "./art/faces/40.webp",
 "./art/faces/45.webp",
 "./art/faces/5.webp",
 "./art/faces/51.webp",
 "./art/faces/54.webp",
 "./art/faces/55.webp",
 "./art/faces/56.webp",
 "./art/faces/57.webp",
 "./art/faces/58.webp",
 "./art/faces/59.webp",
 "./art/faces/6.webp",
 "./art/faces/60.webp",
 "./art/faces/7.webp",
 "./art/gate.webp",
 "./art/moon.webp",
 "./battle.mjs",
 "./creatures.mjs",
 "./atelier.mjs",
 "./art/costume-shading.mjs",
 "./portrait-sculpt.mjs",
 "./choreography.mjs",
 "./imperial.css",
 "./art/engage.webp",
 "./art/heading.webp",
 "./art/counter.webp",
 "./data.mjs",
 "./effects.mjs",
 "./game-v3.css",
 "./index.html",
 "./meta-ui.mjs",
 "./meta.css",
 "./meta.mjs",
 "./motion.mjs",
 "./sakura.css",
 "./sakura.mjs",
 "./sculpt.mjs",
 "./scenery.mjs",
 "./gpu-rig.mjs",
 "./render-runtime.mjs",
 "./software.mjs",
 "./style.css",
 "./systems-ui.mjs",
 "./systems.mjs",
 "./vendor/three.core.min.js",
 "./vendor/three.module.min.js",
 "./lighting.mjs",
 "./platform.mjs",
 "./spring.css",
 "./art/city.webp",
 "./art/avatar.webp",
 "./art/navigation.webp",
 "./art/title.webp",
 "./art/tokens.webp",
 "./art/resources.webp",
 "./art/abilities.webp",
 "./art/valley.webp",
 "./art/fortune.webp",
 "./art/alliance.webp",
 "./art/shade/0.mjs",
 "./art/shade/1.mjs",
 "./art/shade/14.mjs",
 "./art/shade/17.mjs",
 "./art/shade/2.mjs",
 "./art/shade/20.mjs",
 "./art/shade/22.mjs",
 "./art/shade/28.mjs",
 "./art/shade/3.mjs",
 "./art/shade/33.mjs",
 "./art/shade/36.mjs",
 "./art/shade/4.mjs",
 "./art/shade/40.mjs",
 "./art/shade/45.mjs",
 "./art/shade/5.mjs",
 "./art/shade/51.mjs",
 "./art/shade/54.mjs",
 "./art/shade/55.mjs",
 "./art/shade/6.mjs",
 "./art/shade/7.mjs"
];
const SHELL=['./index.html', './style.css', './meta.css', './game-v3.css', './sakura.css', './dawn.css', './imperial.css', './festival.css', './spring.css', './app.mjs', './journey.mjs', './timeline.mjs', './graphics.mjs', './city.mjs', './sfx.mjs', './feedback.mjs', './lighting.mjs', './platform.mjs', './art/avatar.webp', './art/city.webp', './art/tokens.webp', './art/navigation.webp', './art/400Regular.woff2', './art/700Bold.woff2', './starlight.mjs', './festival-ui.mjs', './cast.mjs', './sakura.mjs', './systems.mjs', './systems-ui.mjs', './meta.mjs', './meta-ui.mjs', './data.mjs', './battle.mjs', './reward-ui.mjs', './art/title.webp', './art/counter.webp', './art/engage.webp'];
const url=f=>new URL(f,self.registration.scope).href;
const catalogue=new Set(FILES.map(url));
const pending=new Map();
async function asset(cache,key,policy='default'){
 const hit=await cache.match(key);
 if(hit)return hit;
 if(!pending.has(key)){
  pending.set(key,fetch(key,{cache:policy}).then(async response=>{
   if(response.ok&&!response.redirected){
    try{await cache.put(key,response.clone())}catch{/* Storage pressure must not stop play. */}
   }
   return response;
  }).finally(()=>pending.delete(key)));
 }
 return (await pending.get(key)).clone();
}
async function batches(cache,items,limit,policy,onDone=()=>{}){
 const queue=items.slice();
 async function work(){
  while(queue.length){
   const key=url(queue.shift());
   const result=await asset(cache,key,policy);
   if(!result.ok||!(await cache.match(key)))throw Error('Missing asset');
   onDone();
  }
 }
 await Promise.all(Array.from({length:limit},work));
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 // Reuse HTTP responses from this launch. Revalidate when replacing a release.
 await batches(cache,SHELL,3,self.registration.active?'reload':'force-cache');
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k!==CACHE&&(k.startsWith(PREFIX)||
  (new URL(self.registration.scope).pathname==='/'&&k==='beastbreak-v16.0.0'))).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin||req.headers.has('range'))return;
 if(req.mode==='navigate')u.search='';
 const key=u.href===url('./')?url('./index.html'):u.href;
 if(!catalogue.has(key))return;
 event.respondWith((async()=>{
  try{return await asset(await caches.open(CACHE),key)}
  catch{return fetch(req)}
 })());
});
let pack;
const listeners=new Set();
self.addEventListener('message',event=>{
 const port=event.ports[0];
 if(event.data?.type!=='offline'||!port)return;
 listeners.add(port);
 if(!pack)pack=(async()=>{
  const files=FILES.filter(f=>f!=='./');
  let done=0;
  const report=(finished=false,ok=true)=>{
   for(const channel of listeners)channel.postMessage({done,total:files.length,finished,ok});
  };
  try{
   await batches(await caches.open(CACHE),files,2,'force-cache',()=>{done++;report()});
   report(true);
  }catch{report(true,false)}
  finally{listeners.clear();pack=null}
 })();
 event.waitUntil(pack);
});

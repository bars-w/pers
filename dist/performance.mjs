import {load} from './meta.mjs';
import {ARENAS} from './data.mjs';
import {Stage} from './arena.mjs';
import {lightHeroes} from './lighting.mjs';
import {Timeline} from './timeline.mjs';
import {scenario,recorder,summary,driver} from './bench.mjs';
import {graphicsLabel,openDevice,releaseContext} from './graphics.mjs';
import {eventColor} from './feedback.mjs';

const $=sel=>document.querySelector(sel);
const host=$('#scene'),quality=load().settings.quality||'auto';
const names={auto:'Авто',low:'Экономия',balanced:'Баланс',high:'Высокое'};
const labels={'hardware-webgl2':'GPU · WebGL2','unverified-webgl2':'WebGL2 · адаптер скрыт',
 'software-webgl2':'Программный WebGL2','software-fallback':'Резерв · программный адаптер',fallback:'Резерв · 2D'};
const heap=()=>performance.memory?.usedJSHeapSize?Math.round(performance.memory.usedJSHeapSize/104857.6)/10:null;
const ms=n=>Number.isFinite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:1})+' мс':'—';
const starts=(()=>{
 try{
  const a=JSON.parse(sessionStorage.getItem('beast.cityStarts')||'[]');
  return Array.isArray(a)?a.filter(Number.isFinite).slice(0,2):[];
 }catch{return []}
})();
let run,report,interrupted=false;
function describe(record){
 const type=driver(record);
 $('#renderer').textContent=labels[type];
 $('#quality').textContent=names[record.quality]||'Авто';
 $('#adapter').textContent=record.reason==='lost'?'Потерян контекст WebGL2. Измерение продолжается в 2D.':
  record.adapter||'Браузер не сообщил название видеоустройства.';
}
function probe(){
 const device=openDevice();
 describe({backend:device.gl?'three-webgl2':'sprite-atlas',reason:device.reason,adapter:device.adapter,quality});
 releaseContext(device.gl);
 $('#phase').textContent='Тестовые бои · 4 на 4';
 $('#startup').textContent=starts.length?'Первый запуск города в этой вкладке · '+ms(starts[0])+
  (starts.length>1?'. Последний · '+ms(starts[1]):'')+'. Кеш браузера мог быть заполнен ранее.':
  'Чтобы измерить старт, сначала откройте город.';
}
function readout(fps,p50,p95,cpu,gpu){
 $('#fps').textContent=fps>0?fps.toFixed(1):'—';
 $('#p50').textContent=ms(p50);$('#p95').textContent=ms(p95);
 $('#cpu').textContent=ms(cpu);$('#gpu').textContent=ms(gpu);
 const h=heap();$('#heap').textContent=h?h+' МБ':'—';
}
function sync(){
 const r=run;
 if(!r)return;
 const paused=document.hidden||interrupted;
 r.timeline.pause(paused);
 if(r.stage)r.stage.pause=paused;
 if(paused)$('#phase').textContent='Пауза';
 else $('#phase').textContent=r.label;
}
function resetButtons(){
 $('#quick').hidden=$('#full').hidden=!!run;
 $('#cancel').hidden=!run;
 $('#download').hidden=!!run||!report?.battles.length;
}
function cancel(){
 if(!run)return;
 run.aborted=true;
 run.timeline.clear();
 run.wake?.();
}
function delay(r,ms){
 return new Promise(resolve=>{
  r.wake=resolve;
  r.timeline.after(()=>{r.wake=null;resolve()},ms);
 });
}
async function match(r,i){
 const begin=performance.now(),{seed,battle,next}=scenario(i);
 r.label='Бой '+(i+1)+' из '+r.count+' · загрузка';
 $('#phase').textContent=r.label;
 const stage=r.stage=new Stage(host,{quality});
 stage.pause=true;
 const samples=recorder();
 const {adapter,reason}=stage.device;
 const meta={seed,backend:stage.backend,quality:stage.quality,adapter,reason};
 describe(meta);
 try{
  if(!stage.soft){
   await Promise.race([
    lightHeroes(battle.units.map(u=>u.b.id),()=>!r.aborted),
    new Promise(resolve=>{r.wake=resolve})
   ]);
   r.wake=null;
  }
  if(r.aborted)return;
  stage.monitor=true;
  const before=heap();
  stage.showBattle(battle.units,ARENAS[i%ARENAS.length][3]);
  const built=performance.now()-begin;
  const modes=new Set();
  stage.meter.onSample=(dt,cpu,gpu)=>{
   samples.add(dt,cpu,gpu);
   modes.add(stage.backend+'/'+stage.quality);
  };
  sync();await delay(r,650);
  let count=0;
  while(!r.aborted&&battle.result===null){
   const turn=next(),{actor,target,skill}=turn;
   r.label='Бой '+(i+1)+' / '+r.count+' · '+actor.b.name+' · '+skill.name;
   $('#phase').textContent=r.label;
   stage.setActive(actor.id,[target.id]);
   const duration=stage.act(actor.id,target.id,skill,skill.index,2);
   await delay(r,duration*.47);
   if(r.aborted)return;
   for(const e of turn.apply())stage.burst(e.id,eventColor(e,actor.b.e.color),e.kind,e);
   await delay(r,duration*.55);
   if(r.aborted)return;
   for(const e of turn.end())stage.burst(e.id,eventColor(e,actor.b.e.color),e.kind,e);
   count++;
   const d=stage.diagnostics();
   describe({...meta,...d});
   readout(d.fps,d.frameP50,d.frameP95,d.p95Ms,d.gpuP95);
   await delay(r,85);
  }
  if(r.aborted)return;
  const d=stage.diagnostics(),stats=summary(samples);
  for(const key of ['frame','cpu','gpu'])for(const ms of samples[key])r.all[key].push(ms);
  const entry={...meta,driver:driver(meta),modes:[...modes],finalBackend:d.backend,
   finalReason:d.reason,finalQuality:d.quality,actions:count,rounds:battle.round,won:battle.result,
   setupMs:Math.round(built),wallMs:Math.round(performance.now()-begin),heapMB:[before,heap()],
   models:d.models,drawCalls:d.drawCalls,triangles:d.triangles,
   viewport:[host.clientWidth,host.clientHeight],buffer:[stage.renderer.domElement.width,stage.renderer.domElement.height],
   ...stats};
  report.battles.push(entry);
  const result=document.createElement('span');
  result.textContent='Бой '+(i+1)+' · '+(stats.fps??'—')+' FPS · p95 '+ms(stats.frameMs?.p95)+' · '+names[d.quality];
  $('#results').prepend(result);
  $('#progress').value=i+1;
 }finally{stage.dispose();r.stage=null}
}
async function start(count){
 if(run)return;
 const r=run={count,timeline:new Timeline(),all:recorder()};
 $('#results').replaceChildren();$('#progress').max=count;$('#progress').value=0;
 $('#note').textContent='Оставьте вкладку открытой. При уходе в фон замер приостановится.';
 readout();resetButtons();sync();
 report={version:22,quality,cityStartsMs:starts,requested:count,scale:devicePixelRatio,
  reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,battles:[]};
 try{
  for(let i=0;i<count&&!r.aborted;i++)await match(r,i);
  const complete=report.battles.length===count;
  report.complete=complete;
  report.stats=summary(r.all);
  const d=report.stats;
  const hardware=complete&&report.battles.every(x=>x.driver==='hardware-webgl2'&&x.finalBackend==='three-webgl2');
  report.hardwareOnly=hardware;
  readout(d.fps,d.frameMs?.p50,d.frameMs?.p95,d.cpuMs?.p95,d.gpuMs?.p95);
  $('#phase').textContent=(complete?'Завершено':'Остановлено')+' · '+report.battles.length+' / '+count;
  $('#note').textContent=(hardware?'Все бои прошли в WebGL2 на распознанном GPU. ':'Аппаратный рендер всех боёв не подтверждён. ')+
   'Кадров в выборке · '+(d.frameMs?.count||0)+'. Дольше 50 мс · '+d.over50+'.';
 }catch(error){
  console.warn('Performance test interrupted',error);
  report.complete=false;report.hardwareOnly=false;
  $('#phase').textContent='Проверка прервана';
  $('#note').textContent='Не удалось подготовить бой. Проверьте загрузку ресурсов и повторите тест.';
 }finally{
  r.timeline.clear();run=null;resetButtons();
 }
}
$('#quick').onclick=()=>start(1);
$('#full').onclick=()=>start(20);
$('#cancel').onclick=cancel;
$('#download').onclick=()=>{
 const link=document.createElement('a');
 link.download='beast-break-graphics.json';
 link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
document.addEventListener('visibilitychange',sync);
window.addEventListener('beast:pause',()=>{interrupted=true;sync()});
window.addEventListener('beast:resume',()=>{interrupted=false;sync()});
window.addEventListener('pagehide',cancel);
window.addEventListener('beast:back',event=>{event.preventDefault();if(run)cancel();else location.replace('./')});
probe();

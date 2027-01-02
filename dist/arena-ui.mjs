import {finishDuel,journey} from './journey.mjs';
import {contactsPanel,sharingPanel,cupPanel} from './social-ui.mjs';
import * as Sync from './collection-sync.mjs';
import {SAVE_KEY} from './meta.mjs';
import {counters} from "./counters.mjs";
import * as Series from './series.mjs';
import {access,accountPanel,mayImport,storageError} from './arena-profile.mjs';
import {fitAtlas,artKey} from './duel-fit.mjs';
import {DuelView} from './duel-view.mjs';
import {skillMark} from './sakura.mjs';
import * as T from './tactics.mjs';
import {load,playerLevel,save as store} from './meta.mjs';
import {ELEMENTS} from './data.mjs';
import {academy,drills,solved,lessonHint} from './challenges.mjs';
import {review} from './turn-review.mjs';
import * as Practice from './practice.mjs';
import * as Guide from './practice-ui.mjs';
import {periodFor} from './cast.mjs';
import {SoundEffects,musicOn,duelCue} from './sfx.mjs';

const $=sel=>document.querySelector(sel);
const popup=$('#popup'),params=new URLSearchParams(location.search);
const save=load(),fx=new SoundEffects(),team=save.team;
fx.soundtrack('battle');
const view=new DuelView($('#map'),save);
let fast=false;
const button=(act,text,cls='',disabled=false)=>'<button data-cmd="'+act+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+text+'</button>';
const row=(text)=>'<div class="note">'+text+'</div>';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const flag=(text,cls)=>text?'<span class="'+cls+'">'+text+'</span>':'';
const fieldName=['','Лава','Цветок','Гроза','Стена','Маяк'];
const short=['Удар','Навык','Резонанс','Ульта'];
const narrowMove={'Контратака':'Ответ','Манёвр':'Шаг','Спасение':'Помощь',
 'Лечение':'Лечить','По всем':'Всем','По зоне':'Зона','Атака':'Удар'};
const moveCaption=text=>narrowMove[text]?'<span class="long-move">'+text+'</span><span class="short-move">'+narrowMove[text]+'</span>':'<span>'+text+'</span>';
const icons={shift:'⇄',guard:'◈',riposte:'↶',take:'⚑',block:'⬡',burst:'✦'};
const mode=params.get('play')||'find';
let b=T.create([team,team]),side=0,style=0,online=false,match=null,profile,queue;
let drill=-1,counter=false,config,custom,optionsTimer,earned=false,stars=save.academy|0;
const experiment=mode==='train'&&params.get('balance')===Practice.trial;
const sessionKey=experiment?'beast.balance.'+Practice.trial:mode==='intro'?'beast.intro':'beast.practice';
const firstLessons=()=>!online&&(drill===9||drill===10);
let timedTraining=false;
const timedRound=()=>online||drill<0&&timedTraining;
let selected=null,kind=null,transform=false,orders=[],history=[],cpu,deadline=0,locked=true;
let activity=0,animating=false,paused=0,offset=0,polling=false,busy=false,warning='',attempt=null;
let currentId='',roundKey='',lastReplay=false,queuedRequest,firstStep='';
const now=()=>Date.now()+offset;
const name=id=>T.hero(b.units[id]).name;
const outcome=n=>n===side?'Победа!':n===2?'Ничья':n===3?'Матч отменён':'Поражение';
const ended=()=>!!match?.end||b.winner!==null;
const isActing=()=>!animating&&!locked&&!ended()&&(!online||match?.playing&&now()>=match.start);
const limit=()=>Math.min(2,T.alive(b,side).filter(u=>T.free(b,u)).length);
const freeToPick=u=>T.free(b,u)&&u.side===side;
const ready=()=>T.alive(b,side).filter(freeToPick);
function reset(){
 orders=[];kind=null;transform=false;attempt=null;warning='';
 selected=ready()[0]?.id??null;
}
function show(title,html){
 popup.innerHTML='<button data-cmd="close" class="close" aria-label="Закрыть">×</button><h2>'+title+'</h2>'+html;
 if(!popup.open)popup.showModal();
 popup.scrollTop=0;
 localPause();
}
let interrupted=false;
function localPause(){
 const hidden=document.hidden||interrupted;
 fx.configure(save.settings,hidden);
 view.pause(hidden||!online&&popup.open);
 if(online){paused=0;return}
 if(hidden||popup.open){if(!paused)paused=Date.now()}
 else if(paused){deadline+=Date.now()-paused;paused=0}
}
document.addEventListener('visibilitychange',localPause);
window.addEventListener('pagehide',()=>fx.configure(save.settings,true));
window.addEventListener('pageshow',localPause);
window.addEventListener('beast:pause',()=>{interrupted=true;localPause()});
window.addEventListener('beast:resume',()=>{interrupted=false;localPause()});
window.addEventListener('beast:back',event=>{
 event.preventDefault();
 if(popup.open)popup.close();else $('#leave').click();
});
popup.addEventListener('close',localPause);
localPause();

function optionList(){
 const u=b.units[selected];
 if(!u||!isActing())return [];
 const rest=orders.filter(o=>o.a!==selected);
 return T.choices(b,u,transform).filter(o=>T.valid(b,side,[...rest,o]));
}
function onCell(o,u,pos,owner){
 const actor=b.units[o.a];
 if(o.k==='burst'||o.k===2&&T.hero(actor).skills[o.k].type==='aoe')return owner!==side&&!!u;
 if(o.k==='shift')return owner===side&&o.t===pos;
 if(o.k===3&&T.hero(b.units[o.a]).skills[3].type==='aoe')return owner!==side&&pos%2===o.t;
 return u?.id===o.t;
}
function unitTile(state,owner,pos,targets){
 const u=T.cell(state,owner,pos),enemy=owner!==side;
 if(enemy&&!match&&locked)return '<div class="tile foe empty waiting">···</div>';
 const hazard=T.alive(state,1-owner).some(v=>v.cast?.col===pos%2);
 const spot=state.field&&state.spot===pos&&(state.field!==4||state.walls[owner])&&(state.field!==5||state.event==='relay'||state.beacon<state.round);
 const order=orders.findIndex(o=>o.a===u?.id);
 const lessonTarget=!online&&drill===9&&u?.id===2&&isActing();
 const tag=[state.event==='captain'&&u?.id===4*owner?'♛ Капитан':null,lessonTarget?'Под ударом':null,u?.cast?'⚡ Удар 1':null,hazard?'⚠ Удар 1':null,spot?(state.event==='relay'?'Маяк':fieldName[state.field]+' 1'):null].filter(Boolean).join(' · ');
 const choice=targets.find(o=>onCell(o,u,pos,owner));
 const chosen=u&&isActing()&&u.id===selected;
 const cls=['tile',enemy?'foe':'',lessonTarget||hazard||spot&&[1,3].includes(state.field)?'threat':'',choice?'target':'',
  chosen?'chosen':'',u?.form?(u.hero===0?'awake flame':'awake stone'):'',!u?'empty':'',spot?'spot':''].join(' ');
 const label=(enemy?'Соперник':'Ваш отряд')+', '+(pos<2?'передний':'задний')+' ряд, '+(pos%2?'справа':'слева');
 const open='<button class="'+cls+'" data-cell="'+owner+'-'+pos+'" aria-pressed="'+!!chosen+'" '+
  (u?'data-unit="'+u.id+'"':'')+'><span class="sr">'+label+'</span>';
 if(!u)return open+flag(tag,'tag')+(choice?'Сюда':'·')+'</button>';
 const h=T.hero(u),mark=ELEMENTS.find(e=>e.id===u.mark?.element);
 const status=[u.cast?'Удар '+(u.cast.col?'→':'←'):'',u.stun===state.round?'Стан':'',u.burn?'Огонь '+u.burn:'',
  mark?mark.icon+' '+(u.mark.until-state.round+1):'',u.trap===state.round?'Ловушка':'',u.form?'Ярость '+u.form:'',
  T.canForm(state,u)?'✦ Готов':'',u.haste?'↑'+u.haste:''].filter(Boolean).join(' ');
 const forecast=choice&&forecastText(state,choice,u);
 const art=artKey(u);
 const orderFlag=order>=0?'<span class="number">'+(order+1)+'</span>':'';
 const rage=state.forms&&[0,1].includes(h.id)&&!u.used?' <span class="rage" title="Ярость '+u.rage+' из 2">'+('◆'.repeat(u.rage)+'◇'.repeat(2-u.rage))+'</span>':'';
 return open+flag(tag,'tag')+orderFlag+
  '<span class="figure" aria-hidden="true" style="'+fitAtlas(art)+';--face:url(art/faces/'+h.id+'.webp);--art:url(art/stances/'+art+'.webp);--motion:url(art/rigframes/'+art+'.webp);--pace:'+periodFor(h.id)+'s">'+
  '<i class="aura"></i><i class="actor"></i></span>'+
  '<span class="info"><strong><span style="color:'+h.e.color+'">'+h.e.icon+'</span> '+h.name+'</strong>'+
  '<i class="life" style="--hp:'+u.hp/u.max*100+'%"></i><b>'+u.hp+'<em> / '+u.max+'</em></b>'+
  '<small>ϟ '+u.energy+(u.shield?' ◈ '+u.shield:'')+rage+'</small></span>'+
  flag(forecast||status,forecast?'status forecast':'status')+'</button>';
}
// Resolve only our draft against public information. Exclude the end-of-round
// arena pulse and other units' damage from the selected skill's estimate.
function forecastText(state,o,target){
 const u=state.units[o.a],k=o.k,s=T.hero(u).skills[k];
 if(k==='shift')return 'Обмен';
 if(k==='block')return 'Прикрыть';
 if(k===3&&s.type==='aoe')return '≈ '+Math.round(T.amount(u,k,target)*1.35)+' · через ход';
 if(!s&&k!=='burst')return '';
 const draft=orders.filter(p=>p.a!==u.id).concat(o);
 const plans=side?[[],draft]:[draft,[]];
 const {events,frames}=T.resolve(state,plans,{capture:true});
 let start=0;
 for(const f of frames){
  const turn=events.slice(start,f.end);start=f.end;
  if(!turn.some(e=>e.kind==='act'&&e.a===u.id))continue;
  if(turn.some(e=>e.kind==='miss'))return 'Мимо';
  if(turn.some(e=>e.kind==='wall'))return 'Стена · 0';
  const hit=turn.find(e=>e.t===target.id&&['damage','heal'].includes(e.kind));
  const combo=turn.find(e=>e.kind==='combo'&&e.t===target.id);
  if(!hit)return '';
  return (combo?combo.msg+' ':'')+(hit.kind==='heal'?'+':'−')+hit.n+' HP';
 }
 return 'Нет хода';
}
function board(state){
 const targets=optionList().filter(o=>o.k===kind);
 const first=(state.lead+state.round-1)%2;
 document.body.dataset.field=state.field;
 const group=(s,positions)=>positions.map(i=>unitTile(state,s,i,targets)).join('');
 $('#place').textContent=state.event==='relay'?'Эстафета · '+state.captures[side]+' : '+state.captures[1-side]:
  state.event==='captain'?'Капитан':T.fields[state.field][0];
 const divider=firstLessons()?'<div class="seam">Урок '+(drill-8)+' / 2</div>':
  '<div class="seam" title="Флажок показывает приоритет при равной скорости"><span>'+(first!==side?'⚑ ':'')+'✦ '+state.gauge[1-side]+'%</span> Раунд '+state.round+' / 10 <b>'+(first===side?'⚑ ':'')+'✦ '+state.gauge[side]+'%</b></div>';
 $('#board').innerHTML=group(1-side,[2,3,0,1])+divider+group(side,[0,1,2,3]);
 view.sync(state,side,isActing()?selected:null);
}
function updateTime(){
 const remaining=deadline-now();
 const active=timedRound()&&isActing()||queue;
 $('#clock').textContent=active?Math.max(0,Math.ceil(remaining/1000))+' с':isActing()?'Без таймера':
  ended()&&!online&&drill>=0?'★ '+Guide.progress(stars):'';
 $('#time').style.width=(active?Math.max(0,Math.min(1,remaining/(queue?.invite?300000:queue?5000:15000)))*100:0)+'%';
 $('#time').style.background=remaining<4000?'#ff8b67':'';
}
function description(u,k){
 if(k==='burst')return 'Разлом ударит по всем. Нажмите на любого врага.';
 if(k===2&&T.hero(u).skills[k].type==='aoe')return 'По всем врагам. Выберите врага. Прогноз учитывает щит.';
 if(k==='shift')return 'Выберите клетку на своей половине. Обмен стоит один приказ.';
 if(k==='block')return 'Выберите союзника. Первый прямой удар примет защитник.';
 const s=T.hero(u).skills[k];
 if(k===3&&s.type==='aoe')return 'Отметьте колонку. Удар в конце следующего раунда. Стан прервёт приём.';
 if(s.type==='heal')return s.name+' · Выберите союзника для лечения.';
 return s.name+' · '+(T.melee(u,k)?'Ближний бой. ':'')+'Выберите цель. Учтён щит.';
}
function summary(o){
 const unit=b.units[o.a];
 let target=o.k==='shift'?' → '+(o.t+1):o.k===3&&T.hero(unit).skills[3].type==='aoe'?
  (o.t?' → право':' → лево'):o.t!==o.a?' → '+name(o.t):'';
 return name(o.a)+' · '+T.label(unit,o.k)+target+(o.form?' ✦':'');
}
function draw(){
 if(animating)return;
 const focus=document.activeElement;
 const ref=focus?.matches(':focus-visible')&&['key','cell','cmd'].find(k=>focus.dataset[k]!==undefined);
 render();
 if(ref&&!popup.open){
  const replacement=$('[data-'+ref+'="'+focus.dataset[ref]+'"]');
  (replacement||$('#board .chosen')||$('#orders .gold:enabled'))?.focus({preventScroll:true});
 }
}
function recordResult(m){
 firstStep='';
 if(lastReplay||!m.end||m.end.reason!=='Итог'||m.state.event||m.cup)return;
 try{
  const latest=load();
  if(finishDuel(latest,m,history))store(latest);
  const {stage,steps}=journey(latest);
  if(stage>0)firstStep='Старт '+steps.filter(Boolean).length+'/3 · '+(stage===1?'Сундук':'Усиление');
 }catch{warning='Не удалось сохранить шаг. Проверьте хранилище и обновите страницу.'}
}
function outcomeHint(w,pivot){
 const reason=match?.end?.reason;
 if(reason&&reason!=='Итог')return reason;
 if(b.event==='relay'&&b.captures[0]!==b.captures[1]&&T.alive(b,0).length&&T.alive(b,1).length)
  return 'Маяки · '+b.captures[side]+' : '+b.captures[1-side];
 if(b.event==='captain'&&Boolean(b.units[0].hp)!==Boolean(b.units[4].hp))
  return 'Выбыл капитан · '+name(w===side?(1-side)*4:side*4);
 if(b.round===10&&T.alive(b,0).length&&T.alive(b,1).length)
  return 'По здоровью · вы '+Practice.health(b,side).percent+'% · соперник '+Practice.health(b,1-side).percent+'%';
 return pivot?eventText(pivot):'Раундов сыграно · '+history.length;
}
function render(){
 board(b);updateTime();
 const title=$('#title'),actions=$('#actions'),footer=$('#orders'),hint=$('#hint');
 const u=b.units[selected],options=optionList(),field=T.arenaEvents[b.event]||T.fields[b.field];
 const intro=firstLessons();
 actions.classList.toggle('intro',intro&&!!u&&isActing());
 document.body.classList.toggle('intro-lesson',intro);
 const menu=$('#mode');
 menu.disabled=online||locked;
 if(!online&&config?.series)$('#place').textContent=(config.series.rows.length+1)+'/10 · '+field[0];
 if(drill>=0&&!online)$('#place').textContent=drills[drill].name;
 $('#rival').textContent=online?(match?(match.mode==='bot'?'ИИ · '+T.styles[match.style]:match.mode==='friend'?'Дружеская дуэль':'Игрок')+' · Ур. '+match.levels[1-side]:'Сетевая арена'):locked?'Подключение…':drill>=0?field[0]+' · ИИ'+(counter?' · ответ':''):'Тренировка · ИИ · '+T.styles[style];
 if(experiment&&!online&&drill<0)$('#rival').textContent=(config?.balance?'Тест ⅓':'Тест 1')+' · ИИ · '+T.styles[style];
 menu.setAttribute('aria-label',$('#place').textContent+' · '+$('#rival').textContent+(menu.disabled?'':drill>=0?' · Школа арены':' · Настроить тренировку'));
 $('#form').hidden=!isActing()||!u||!T.canForm(b,u);
 $('#form').className=transform?'on':'';
 hint.className=warning?'error':'';
 hint.textContent=warning||field[1];
 footer.innerHTML='';actions.innerHTML='';
 if(queue){
  if(queue.event)$('#place').textContent=T.arenaEvents[queue.event][0];
  title.textContent=queue.invite?'Пригласите друга':'Поиск игрока · Ур. '+profile.level;
  hint.textContent=queue.event?'Без рейтинга и призов. Если за 5 секунд нет игрока, выйдет ИИ.':queue.invite?'Ссылка действует пять минут. После подключения бой начнётся автоматически.':'Ищем соперника. Через 5 секунд без пары выйдет ИИ.';
  actions.innerHTML=row(queue.invite?button('copy','Скопировать ссылку','gold'):'Ищем соперника…');
  footer.innerHTML=button('exit','Отмена');return;
 }
 if(ended()){
  const w=match?.end?.winner??b.winner,reward=!b.event&&profileEnabled&&match?.end?.rewards?.[side];
  if(match?.mode==='shared'){
   title.textContent=w===2?'Ничья':w===3?'Отмена':w===0?'Победа нижней стороны':'Победа верхней стороны';
   hint.textContent='Общий повтор · нижняя сторона показана от первого лица';
   actions.innerHTML=row(button('replay','Смотреть снова'));
   footer.innerHTML=button('home','В город')+button('journal','Разбор')+button('backProfile','Профиль');
   return;
  }
  title.textContent=outcome(w);
  const last=history.at(-1),log=last?eventsOf(last):[];
  const pivot=log.find(x=>['interrupt','combo','block','riposte','capture'].includes(x.kind))||log.filter(e=>e.kind==='ko').at(-1);
  if(!online&&drill>=0){
   const next=academy[academy.indexOf(drill)+1];
   title.textContent=earned?'★ Задача решена!':'☆ Цель не выполнена';
   hint.textContent=warning||(earned?'Цель выполнена · '+drills[drill].name:drills[drill].goal);
   actions.innerHTML=row(button('journal',earned?'Разбор':'Подсказка и разбор')+button('replay','Повтор'));
   if(intro&&!earned&&!warning)hint.textContent='Защита прикрыла самого Брума. Попробуйте перехватить удар по союзнику.';
   if(intro&&earned&&!warning)hint.textContent=drill===9?'Брум принял удар. Зик выжил!':'Искра спасена! Вернитесь в город или продолжите уроки.';
   if(mode==='intro'&&intro&&earned&&drill===10&&Guide.completed(stars,9)&&!warning){
    hint.textContent='Искра спасена! Проверьте два приказа вместе или начните дуэль.';
    footer.innerHTML=button('path',save.openedChest?'В город':'К сундуку')+button('drill0','Сорвать удар')+button('duel','В дуэль','gold');
    return;
   }
   footer.innerHTML=(drill===10&&earned?button('path','В город'):button('school','Задачи'))+button('restart','Заново')+
    (earned?button(next===undefined?'school':'drill'+next,next===undefined?'Итоги':'Далее ›','gold'):button('rewind','Изменить ход','gold'));
   return;
  }
  hint.textContent=warning||outcomeHint(w,pivot);
  actions.innerHTML=row((reward?'Рейтинг '+(reward.change>=0?'+':'')+reward.change+' · Медали +'+reward.medals+'<br>':'')+
    (online&&firstStep?button('path',firstStep,'journey-next'):'')+
    (last?button('replay','Повтор')+(!online?button('journal','Разбор'):''):'')+(!online&&last?button('rewind','Переиграть раунд'):''));
  if(!online&&config?.series){
   const n=config.series.rows.length+1;
   footer.innerHTML=button('home','В город')+button('journal','Разбор')+
    button('seriesResult',n===10?'Итоги':'Далее '+(n+1)+'/10','gold');
   return;
  }
  footer.innerHTML=button('home','В город')+(online?button('journal','Разбор'):button('restart','Реванш'))+
    (online&&match.cup?button('backCup','К кубку','gold'):online&&match.mode!=='bot'&&!lastReplay?button('rematch',match.wants?'Ждём…':'Реванш','gold',match.wants):button('again','Ещё бой','gold'));return;
 }
 if(!isActing()){
  title.textContent=online&&match?.own?'Ход принят':'Синхронизация';
  actions.innerHTML=row(online&&match?.playing?'Ожидаем следующий ход…':'Выводим отряды на поле…');return;
 }
 title.textContent=intro?(u?'Что сделает Брум?':'Приказ выбран'):u?name(u.id)+' · '+u.energy+' ϟ · '+(u.speed+(u.haste?2:0))+' ↑':'Ваш ход';
 if(!warning)hint.textContent=kind!==null?description(u,kind):orders.length===limit()?'Приказы готовы. Нажмите «Ход» или измените выбор.':
  selected===null?'Нажмите на своего героя, затем выберите действие.':
   (u?.cast?'Подготовка удара':(drill>=0?lessonHint(drill,b,u):b.event?field[1]:field[1].replace(/\.?$/,'.')+' Выберите действие.'));
 if(!warning&&u&&kind===null&&transform)hint.textContent=u.hero===0?'Ярость · обычная атака разделит урон между врагами в ряду.':'Ярость · перехват в любой колонке. Выберите союзника.';
 if(orders.length===2&&!warning&&kind===null){
  const pair=side?[[],orders]:[orders,[]];
  const preview=T.resolve(b,pair).events;
  const combo=preview.find(e=>e.kind==='combo'&&b.units[e.a].side===side);
  if(combo)hint.textContent=combo.msg+' · '+name(combo.t)+'. Сработает, если соперник не помешает.';
  else if(preview.some(e=>e.kind==='miss'&&b.units[e.a].side===side))hint.textContent='Один приказ может пропасть. Проверьте цели и скорость.';
 }
 if(u){
  const h=T.hero(u),moves=intro?['guard','block']:[0,1,2,3,'shift','guard','riposte',h.role==='tank'?'block':'burst'];
  if(!intro&&h.role==='tank'&&b.gauge[side]>=100)moves.push('burst');
  if(options.some(o=>o.k==='take'))moves.push('take');
  actions.innerHTML=moves.map(k=>{
   const s=typeof k==='number'&&h.skills[k],available=options.some(o=>o.k===k);
   const desc=s?['Атака',({stun:'Стан',damage:'Выпад',heal:'Лечение',shield:'Барьер'})[s.type],({aoe:'По всем',drain:'Отток',teamheal:'Помощь'})[s.type],s.type==='aoe'?'По зоне':'Спасение'][k]:T.names[k];
   const cost=s?s.cost+' ϟ':k==='burst'?b.gauge[side]+'%':icons[k];
   const picture=s||k==='guard'||k==='burst'?skillMark(h,k):'<i class="tactic-glyph">'+icons[k]+'</i>';
   const label=T.label(u,k);
   const caption=intro?(k==='guard'?'Защита':'Перехват'):null;
   return '<button class="move '+(k===kind?'picked':'')+'" style="--tone:'+(s?h.e.color:'#bf9dd7')+'" data-key="'+k+'" aria-pressed="'+(k===kind)+'" aria-label="'+label+(s?' · энергия '+s.cost:'')+'" title="'+label+'" '+(available?'':'disabled')+'>'+picture+(intro?'<span>'+caption+'</span>':moveCaption(desc))+'<small>'+(s||k==='burst'?cost:'')+'</small></button>';
  }).join('');
 }else actions.innerHTML=row(orders.length?orders.map(summary).join('<br>'):'Выберите бойца на поле');
 footer.innerHTML=[0,1].map(i=>{
  if(intro&&i===1)return button('duel','Пропустить');
  const o=orders[i];
  return o?button('undo'+i,name(o.a)+' ×<small>'+ (typeof o.k==='number'?short[o.k]:o.k==='riposte'?'Ответ':T.names[o.k])+'</small>'):
    button('slot'+i,i>=limit()?'—':'＋ Приказ '+(i+1),'',i>=limit());
 }).join('')+button('confirm','Ход ›','gold',!orders.length||!!attempt);
}
function choose(id){
 if(!freeToPick(b.units[id])){warning='Этот герой пропускает раунд или готовит сильный удар.';return}
 if(orders.length===2&&!orders.some(o=>o.a===id)){warning='Сначала отмените один приказ внизу.';return}
 selected=id;kind=null;transform=false;
}
function assign(o){
 orders=orders.filter(x=>x.a!==o.a).concat([o]);
 view.prepare([artKey(b.units[o.a],o.form||b.units[o.a].form)]);
 selected=ready().find(v=>!orders.some(x=>x.a===v.id))?.id??null;
 if(orders.length>=limit())selected=null;
 kind=null;transform=false;fx.play('crystal');
}
function selectKey(k){
 const list=optionList().filter(x=>x.k===k);
 if(!list.length)return;
 if(k==='burst'||k===2&&T.hero(b.units[selected]).skills[k].type==='aoe')kind=kind===k?null:k;
 else if(list.length===1&&list[0].t===selected&&k!=='shift'&&!(k===3&&T.hero(b.units[selected]).skills[3].type==='aoe'))assign(list[0]);
 else kind=kind===k?null:k;
}
function selectCell(owner,pos){
 const u=T.cell(b,owner,pos);
 const choice=optionList().find(o=>o.k===kind&&onCell(o,u,pos,owner));
 if(choice)return assign(choice);
 if(u?.side===side)choose(u.id);
 else warning=u?name(u.id)+' · '+T.hero(u).skills[1].name+' · '+(u.cast?'Готовит удар!':'Выберите своего героя и приём.'):'Выберите «Манёвр», чтобы занять клетку.';
}

function eventsOf(h){return T.resolve(h.before,h.plans,{timeout:h.timeout}).events}
function eventText(e){
 const a=name(e.a),v=name(e.t),n=e.n;
 return ({
  act:a+' · '+e.msg,damage:v+' −'+n+(e.msg?' · '+e.msg:''),heal:v+' +'+n,shield:v+' щит +'+n,
  absorb:v+' поглощено '+n,miss:a+' · цель недоступна',ko:v+' выбывает',block:a+' прикрывает '+v,
  riposte:a+' отвечает '+v,trap:a+' задержан ловушкой',shift:a+' → позиция '+(n+1),
  combo:e.msg+' · '+v,cast:a+' готовит удар '+(n?'справа':'слева'),fire:a+' · '+e.msg,
  steal:a+' забирает '+n+' энергии у '+v,stun:v+' оглушён',interrupt:a+' срывает удар '+v,cleanse:v+' очищение',rage:a+' +1 ярость',
  wall:'Стена спасает '+v,form:a+' меняет форму',capture:a+' захватывает маяк',tie:'Маяк оспорен'
 })[e.kind]||e.kind;
}
const canAdvise=()=>!online&&drill<0&&isActing()&&limit()>0;
function advice(){
 const pick=Practice.advise(b);
 if(!pick)return;
 show('Совет тактика', '<p>Раунд '+b.round+' · порядок действий до ответа соперника</p>'+
  pick.orders.map((o,i)=>'<div class="advice-order"><img alt="" src="./art/faces/'+b.units[o.a].hero+'.webp"><span>'+
   (i+1)+' · '+summary(o)+'</span></div>').join('')+
  pick.tips.map(t=>'<p>'+t+'</p>').join('')+
  button('useAdvice',orders.length?'Заменить мои приказы':'Выбрать эти приказы','gold')+
  '<small>Ход начнётся после подтверждения или по таймеру.</small>'+button('close','Решу сам'));
}
function reviewCard(){
 if(!ended()||!history.length)return '';
 const lesson=!online&&drill>=0;
 const r=review(history,side,{lesson});
 if(!r)return '';
 const swap=r.order?(r.replaced?'Вместо «'+summary(r.replaced)+'» — «':'Дополнительный приказ «')+summary(r.order)+'».':'';
 const index=history.findIndex(h=>h.before.round===r.round);
 const rescue=firstLessons();
 const hit=r.hit;
 const source=hit&&(hit.a===hit.t?(hit.msg||'Арена'):name(hit.a));
 const trade=r.rivalDelta?' У соперника — на '+Math.abs(r.rivalDelta)+(r.rivalDelta>0?' больше.':' меньше.'):' Здоровье соперника осталось бы прежним.';
 let insight='<strong>Самая большая потеря здоровья · раунд '+r.round+'</strong>'+
  (hit?'<p>'+source+' → '+name(hit.t)+' · −'+hit.n+' здоровья</p>':'')+
  '<p>Здоровье отряда за раунд снизилось на '+r.lost+'. Осталось '+r.hp+'.</p>';
 if(rescue){
  const ally=drill===9?2:3;
  const target=drill===9?'Зика':'Искру';
  insight=earned?'<strong>Брум спас '+target+'</strong><p>Брум принял '+r.lost+
    ' урона. У '+(drill===9?'Зика':'Искры')+' осталось '+b.units[ally].hp+' здоровья.</p>':
    '<strong>Союзник остался без прикрытия</strong><p>«Защита» ставит щит Бруму. Выберите «Перехват», затем '+target+'.</p>';
 }
 return '<section class="turn-review">'+insight+
  (r.timeout?'<p>Время вышло. Сработала автоматическая защита.</p>':r.order?
   '<p>'+swap+' При тех же приказах соперника в конце раунда у отряда было бы на '+r.saved+' здоровья больше.'+trade+'</p>':'')+
  button('pivot-'+index,'Посмотреть этот обмен')+'</section>';
}
function journal(){
 const lesson=!online&&drill>=0&&!firstLessons()?Guide.lessonCard(drill,earned,stars):'';
 const intro=firstLessons();
 const stats=history.length&&!intro?Guide.resultStats(b,side,history):'';
 const player=online&&match?.end&&match.end.winner!==3&&!lastReplay&&['public','friend'].includes(match.mode);
 const contacts=player?'<div class="after-match"><p id="contact-status" role="status"></p>'+
  button('social:add:match:'+match.id,'Предложить дружбу')+
  '<details><summary>Повтор и безопасность</summary>'+
  button('social:permissions:match:'+match.id,'Доступ к повтору')+
  button('social:reportMenu:match:'+match.id,'Пожаловаться')+
  button('social:block:match:'+match.id,'Заблокировать соперника')+'</details></div>':'';
 const turns=history.map((h,i)=>'<details><summary>'+(intro?'Приказы в уроке':'Раунд '+h.before.round)+'</summary>'+
  [side,1-side].map(s=>'<p><b>'+(s===side?'Вы':'Соперник')+'</b> · '+(h.timeout[s]?'Пропуск':h.plans[s].map(summary).join(', ')||'Нет действий')+'</p>').join('')+
  '<p>'+eventsOf(h).map(eventText).join('<br>')+'</p>'+
  (!intro&&!animating&&(!online||ended())?button('watch-'+i,'Посмотреть этот раунд'):'')+'</details>').join('');
 show(intro?'Урок '+(drill-8)+' из 2':'Хроника дуэли',(canAdvise()?button('advice','Совет тактика · раунд '+b.round,'gold'):'')+lesson+reviewCard()+contacts+stats+
  (turns||'<p>События появятся после первого хода.</p>'));
}
// Display already resolved frames. Changing speed, pausing training and
// skipping a replay never dispatch actions or change the shared rules.
async function waitBeat(fraction,seq){
 while(seq===activity){
  if(online&&(document.hidden||interrupted))return true;
  const action=view.action;
  const left=action.start+fraction*action.duration-performance.now();
  if(!paused&&left<=0)return true;
  await sleep(paused?50:Math.min(50,left));
 }
 return false;
}
async function animate(rounds,replay=false){
 const seq=++activity;
 animating=true;
 $('#form').hidden=true;$('#orders').innerHTML='';$('#actions').innerHTML=replay?row(button('skip','Завершить повтор')):'';
 $('#clock').textContent='';$('#time').style.width='0';
 for(const h of rounds){
  view.prepare(h.plans.flat().map(o=>artKey(h.before.units[o.a],o.form||h.before.units[o.a].form)));
  const res=T.resolve(h.before,h.plans,{timeout:h.timeout,capture:true});
  let from=0,state=h.before;
  board(state);
  for(const frame of res.frames){
   if(seq!==activity)return;
   const events=res.events.slice(from,frame.end);from=frame.end;
   if(!events.length)continue;
   const main=events.find(e=>e.kind==='act')||events[0],actor=h.before.units[main.a],o=h.plans.flat().find(x=>x.a===actor.id);
   const length=replay?1040:Math.min(760,3410/res.frames.length);
   const duration=(view.reduced?Math.min(340,length):length)/(fast?2:1);
   const environment=!events.some(e=>['act','fire'].includes(e.kind));
   $('#title').textContent=environment?'Эффекты раунда':(actor.side===side?'Вы':'Соперник')+' · '+eventText(main);
   $('#hint').textContent=events.filter(e=>environment||e!==main).map(eventText).join(' · ');
   view.begin(state,frame.state,events,o,duration);
   if(!await waitBeat(.47,seq))return;
   view.impact();
   fx.play(duelCue(events,T.hero(actor).element));
   if(!await waitBeat(1,seq))return;
   view.clear();
   state=frame.state;
   board(state);
  }
 }
 if(seq!==activity)return;
 animating=false;
 if(!online){deadline=Date.now()+15000;if(paused)paused=Date.now()}
 if(ended())fx.play((match?.end?.winner??b.winner)===side?'win':'loss');
 draw();
}
function memorise(){
 if(online||!config)return;
 try{sessionStorage.setItem(sessionKey,Practice.snapshot(config,history,orders,timedTraining,fast))}catch{}
}
function award(){
 earned=drill>=0&&solved(drill,b,history);
 if(!earned||counter||Guide.completed(stars,drill))return;
 stars|=1<<drill;
 try{
  const latest=load();
  latest.academy|=stars;store(latest);
 }catch{warning='Задача решена. Браузер не смог сохранить звезду.'}
}
function training(run=Practice.sparring(team),resume){
 activity++;view.clear();animating=false;
 if(popup.open)popup.close();
 online=false;match=null;queue=null;locked=false;offset=0;side=0;paused=0;
 config=run;drill=run.drill;counter=!!run.counter;style=run.style??0;
 b=resume?.b||Practice.start(run);
 history=resume?.history||[];
 if(resume){
  timedTraining=resume.timed;fast=resume.fast;
  $('#speed').textContent=fast?'×2':'×1';$('#speed').setAttribute('aria-pressed',String(fast));
 }
 localPause();localStart(resume?.draft);
}
function localStart(draft=[]){
 cpu=Practice.opponent(config,b);
 deadline=Date.now()+15000;
 reset();
 if(draft.length){
  orders=draft;
  selected=draft.length>=limit()?null:ready().find(u=>!orders.some(o=>o.a===u.id))?.id??null;
 }
 award();memorise();draw();
}
function rewind(){
 const h=history.pop();
 b=h.before;paused=0;localPause();localStart();
}
function finishLocal(timed){
 const own=orders.length?orders:T.fallback(b,0);
 const h={before:b,plans:[own,cpu],timeout:[timed&&!orders.length,false]};
 history.push(h);b=T.resolve(b,h.plans,{timeout:h.timeout}).state;
 cpu=Practice.opponent(config,b);
 reset();award();memorise();animate([h]);
}
function confirm(timed=false){
 if(!isActing()||attempt)return;
 if(!online)return finishLocal(timed);
 if(!orders.length||timed)return;

 attempt={match:currentId,round:b.round,version:T.VERSION,op:crypto.randomUUID?.()||crypto.getRandomValues(new Uint32Array(4)).join('-'),orders};
 draw();send('submit',attempt);
}
function profileMenu(){
 const local='<p>Герои выходят в порядке из «Отряда». Выберите бойца и приём, затем нажмите на подсвеченную цель. Два приказа раскрываются вместе. ✦ — заряд Разлома.</p>'+
  '<p>Задний ряд защищён от ближних атак. При угрозе уйдите из отмеченной колонки, оглушите атакующего или поставьте щит. Перехват и контратака действуют один раунд.</p>'+
  '<p>Вода + молния бьёт по ряду. Земля + огонь ломает щит. Стихийная метка живёт до конца следующего раунда.</p>'+
  '<p>'+(T.arenaEvents[b.event]||T.fields[b.field])[1]+'</p>';
 const links=(!online||ended())?'<a href="./duel.html?play=train">Тренировка с ИИ</a><a href="./duel.html?play=invite">Пригласить друга</a>':'';
 show(online?'Дуэль · время идёт':'Тренировка · пауза',
  (canAdvise()?button('advice','Совет тактика','gold'):'')+
  (!online?button('school','Школа арены · ★ '+Guide.progress(stars),'gold')+
    button('configure','Выбрать арену и стиль ИИ')+button('restart','Сыграть заново теми же отрядами'):'')+local+
  (online?'<p>Уровень '+profile.level+' · '+(profileEnabled?'Пилот · рейтинг '+profile.rating+' · Медали '+profile.medals:'Без рейтинга')+'</p>':'')+
  (!online&&drill<0&&!ended()?button('timer',timedTraining?'Убрать таймер':'Включить таймер · 15 с'):'')+
  (history.length&&!online?button('rewind','Переиграть последний раунд'):'')+
  button('rules','Все правила и связки')+button('graphics','Графика и FPS')+
  button('audio','Звук · '+(save.settings.sound?'вкл':'выкл'))+
  button('music','Музыка · '+(musicOn(save.settings)?'вкл':'выкл'),'',!save.settings.sound)+links+
  (!online?'<h3>Двое против троих</h3>'+drills.slice(0,2).map((d,i)=>button('drill'+i,d.name)+(drill===i?button('counter',counter?'Вернуть первый ход ИИ':'Сыграть против ответа ИИ'):'')).join(''):'')+
  (access.token?button('profile','Сетевой профиль'):'')+button('exit','Завершить и выйти'));
 localPause();
}
function school(){
 show('Школа арены',Guide.school(stars,drill)+button('configure','Свободная тренировка'));
}
function seriesResult(){
 const rows=[...config.series.rows,Series.result(config,b,history)];
 const stats=Series.summary(rows),last=rows.length===10;
 const progress='Победы · '+stats.wins+'　Ничьи · '+stats.draws+'　Поражения · '+stats.losses;
 const changes=stats.reasons.map((n,i)=>i&&n?'<p>'+Series.reasons[i]+' · '+n+'</p>':'').join('');
 const variants=config.series.axis==='field'?T.fields.map(f=>f[0]):T.styles;
 const breakdown=rows.map((r,i)=>{
  const variant=variants[(config[config.series.axis]+i-rows.length+1+10*variants.length)%variants.length];
  const repeated=rows.findIndex(x=>x.opening===r.opening);
  const note=repeated===i?'Новое начало':'Как в бою '+(repeated+1);
  return '<p><b>'+(i+1)+' · '+variant+' · '+['Победа','Поражение','Ничья'][r.winner]+'</b><br>'+note+' · Раундов '+r.rounds+'</p>';
 }).join('');
 const next=last?'':config.series.axis==='field'?T.fields[(b.field+1)%T.fields.length][0]:T.styles[(style+1)%T.styles.length];
 show('Серия · '+rows.length+' / 10','<p>'+progress+'</p><p>Разных начал за первые два раунда · '+stats.openings+'</p>'+
  '<details><summary>Сравнить бои</summary>'+breakdown+'</details>'+
  (last?changes+button('freeAfter','Свободная тренировка')+button('home','В город'):
   '<p>Следующий бой · '+next+'</p><h3>Что повлияло на выбор ходов?</h3>'+
   Series.reasons.map((label,i)=>button('reason-'+i,i?label:'Продолжить без ответа',i?'':'gold')).join('')));
}
function configure(reset=false){
 const top=popup.scrollTop,focus=popup.querySelector(':focus-visible')?.dataset.cmd;
 if(reset){
  custom=drill<0?Practice.sparring(config.team,config):Practice.sparring(team);
  optionsTimer=timedTraining;
 }
 show('Свободная тренировка',Guide.setup(custom,optionsTimer,experiment)+
  '<h3>Серия из 10 боёв</h3><p>Оба отряда остаются прежними. Меняется только выбранное условие. Результаты хранятся в этой вкладке до смены тренировки.</p>'+
  button('series-field','Менять арену')+button('series-style','Менять стиль ИИ')+button('school','Школа арены'));
 if(!reset){
  popup.scrollTop=top;
  if(focus)popup.querySelector('[data-cmd="'+focus+'"]')?.focus({preventScroll:true});
 }
}
let stale=false,profileActive=false;
function account(){
 show('Профиль арены',accountPanel({profile,ranked:profileEnabled,current:profileActive,stale,local:load(),button}));
 if($('#recovery'))$('#recovery').value=access.code();
}
async function loadAccount(){
 let message='';
 try{
  const result=await access.request('status');
  profile=result.profile;profileEnabled=result.ranked;stale=false;
  profileActive=!!(result.match||result.queue);
 }catch(e){
  stale=e.message==='Нужен вход';
  if(stale){profile=null;profileActive=false}
  else message='Нет связи с сервером. Проверьте подключение.';
 }
 account();
 $('#account-error').textContent=message;
}
let cupTimer,cupRound=0,cupBusy=false;
async function cupAction(action){
 if(cupBusy||!popup.open)return;
 clearTimeout(cupTimer);
 const anchor=$('#cup-status')||$('#account-error');
 if(!anchor)return;
 const extra={action};
 if(action==='red'||action==='blue'){
  extra.action='join';extra.side=Number(action==='blue');extra.code=$('#cup-code').value.trim();
 }
 if(action==='create')extra.side=0;
 if(action==='ready'){extra.round=cupRound;extra.team=load().team}
 cupBusy=true;
 try{
  const {room}=await access.request('cup',extra);
  if(!anchor.isConnected||!popup.open)return;
  if(room?.match)return location.replace('./duel.html?resume='+room.match);
  cupRound=room?.results.length||0;
  const stamp=JSON.stringify(room);
  if(anchor.dataset.stamp!==stamp){
   show('Командный кубок',cupPanel(room,button));
   $('#cup-status').dataset.stamp=stamp;
  }
  if(room&&!room.cancelled&&(cupRound<2||room.unfinished)){
   const active=$('#cup-status');
   cupTimer=setTimeout(()=>{if(active.isConnected&&popup.open)cupAction('status')},1600);
  }
 }catch(e){
  anchor.textContent=/^[А-Я]/.test(e.message)?e.message:'Связь прервана. Откройте кубок заново.';
 }finally{cupBusy=false}
}
async function socialAction(cmd,el){
 const [,action,kind,value,reason]=cmd.split(':');
 if(action==='reportMenu'){
  show('Причина жалобы','<p id="contact-status" role="status"></p>'+
   [['conduct','Поведение'],['abuse','Злоупотребление'],['collusion','Сговор']].map(([key,title])=>
    button('social:report:match:'+value+':'+key,title)).join('')+button('social:list','Отмена'));
  return;
 }
 el.disabled=true;
 try{
  const args={action,reason};
  if(kind==='ref'||kind==='match')args[kind]=value;
  if(action==='watch')args.link=$('#watch-code').value.trim();
  const data=await access.request('social',args);
  if(!el.isConnected||!popup.open)return;
  if(data.replay){
   const replay=data.replay;
   popup.close();localPause();online=true;polling=false;lastReplay=true;locked=true;
   side=0;history=replay.history;b=replay.state;
   match={mode:'shared',levels:[1,1],end:{winner:replay.winner,reason:'Общий повтор'}};
   return animate(history,true);
  }
  if(data.reported)return show('Жалоба сохранена',button('social:list','К списку'));
  if('allowed' in data)return show('Доступ к повтору',sharingPanel(data,value,button));
  show('Друзья и повторы',contactsPanel(data.contacts,profile.history,button));
  if(action!=='list')$('#contact-status').textContent=action==='add'?'Дружба требует согласия обоих игроков. Проверьте статус в списке.':'Список обновлён';
 }catch(e){
  const area=$('#contact-status')||$('#account-error');
  if(area)area.textContent=/^[А-Я]/.test(e.message)?e.message:'Нет связи с сервером';
 }finally{el.disabled=false}
}
let syncPreview;
async function collectionAction(cmd,el){
 if(cmd==='collectionBack')return loadAccount();
 el.disabled=true;
 try{
  if(cmd==='collectionSync'){
   const cloud=await access.request('collection');
   if(!el.isConnected||!popup.open)return;
   const original=localStorage.getItem(SAVE_KEY),local=load(),data=Sync.collect(local);
   const merged=cloud.collection?Sync.merge(data,cloud.collection):data;
   const describe=d=>d.heroes.length+' героев · сумма уровней '+d.heroes.reduce((sum,row)=>sum+row[1],0);
   syncPreview={cloud,original,local,data};
   show('Копия коллекции','<p>Здесь · '+describe(data)+'</p><p>На сервере · '+(cloud.collection?describe(cloud.collection):'нет копии')+'</p>'+
    '<p>После объединения · '+describe(merged)+'</p><p>Сохраняются открытые герои, лучшие уровни, звёзды, ранги приёмов и звёзды школы. Валюты, предметы, кампания и рейтинг остаются без изменений.</p>'+
    button('collectionUpload','Объединить на сервере','gold')+
    (cloud.collection&&JSON.stringify(data)!==JSON.stringify(merged)?button('collectionApply','Объединить на устройстве'):'')+
    (localStorage.getItem(SAVE_KEY+':collectionUndo')?button('collectionUndo','Отменить последний перенос на устройство'):'')+
    '<p id="sync-status" role="status"></p>'+button('collectionBack','К профилю'));
   return;
  }
  if(!syncPreview)return;
  const {cloud,original,local,data}=syncPreview;
  let message;
  if(cmd==='collectionUpload'){
   if(original!==localStorage.getItem(SAVE_KEY))throw Error('Прогресс изменился. Откройте коллекцию заново.');
   await access.request('saveCollection',{revision:cloud.revision,collection:data});
   message='Коллекция сохранена на сервере.';
  }else if(cmd==='collectionApply'){
   Sync.writeImport(localStorage,SAVE_KEY,original,Sync.apply(local,cloud.collection));
   message='Коллекции объединены на устройстве. До следующего изменения доступна отмена.';
  }else if(cmd==='collectionUndo'){
   Sync.undoImport(localStorage,SAVE_KEY);
   message='Локальная копия восстановлена.';
  }else return;
  if(el.isConnected&&popup.open){account();$('#account-error').textContent=message}
 }catch(e){
  const area=$('#sync-status')||$('#account-error');
  if(area)area.textContent=/^[А-Я]/.test(e.message)?e.message:'Не удалось сохранить данные. Проверьте сеть и свободное место.';
 }finally{el.disabled=false}
}
function applyTeam(ids){
 const latest=load();
 if(!mayImport(latest,ids))return false;
 latest.team=ids.slice();
 try{store(latest)}catch{throw Error(storageError)}
 team.splice(0,team.length,...ids);
 return true;
}
async function changeAccount(cmd,el){
 const message=$('#account-error');
 if(!message||message.dataset.busy)return;
 const input=$('#restore');
 if(cmd==='restore'&&profile?.history?.length&&!el.dataset.confirm){
  message.textContent='Сохраните текущий код. После замены профиля он понадобится для возврата.';
  el.dataset.confirm='1';el.textContent='Подтвердить замену профиля';return;
 }
 message.dataset.busy='1';el.disabled=true;
 try{
  if(cmd==='newProfile'&&stale){
   await access.start(true);return location.replace('./duel.html?play=profile');
  }
  if(cmd==='uploadTeam'){
   const res=await access.request('squad',{team:load().team,teamRev:profile.teamRev});
   profile=res.profile;account();$('#account-error').textContent='Отряд сохранён на арене.';return;
  }
  if(cmd==='downloadTeam'){
   if(!applyTeam(profile.team))throw Error('Проверьте доступность героев');
   account();$('#account-error').textContent='Отряд сохранён на устройстве.';return;
  }
  if(cmd!=='restore'||!input)return;
  const code=input.value.trim(),carry=$('#carry').checked;
  if(!code&&!access.pending())throw Error('Введите код со второго устройства');
  message.textContent='Восстанавливаем профиль…';
  await access.transfer(code);
  // The new access is already active. Losing the optional squad sync must
  // not invite another transfer using a code that has already rotated.
  try{
   const r=await access.request('status');
   if(carry)applyTeam(r.profile.team);
   location.replace(r.match||r.queue?'./duel.html':'./');
  }catch{location.replace('./duel.html?play=profile')}
 }catch(e){
  if(access.pending()){
   message.textContent='Данные переноса сохранены. Повторите подтверждение при подключении к сети.';
   el.textContent='Завершить перенос';
  }else message.textContent=/^[А-Я]/.test(e.message)?e.message:'Связь прервана. Попробуйте ещё раз.';
 }finally{delete message.dataset.busy;el.disabled=false}
}
function rules(){
 show('Справочник',(b.event?'<h3>'+T.arenaEvents[b.event][0]+'</h3><p>'+T.arenaEvents[b.event][1]+(b.event==='relay'?' При спорном захвате балл не получает никто. После десятого раунда сравниваются захваты, затем здоровье.':' При гибели обоих капитанов за раунд побеждает отряд с большей долей здоровья. При равенстве — ничья.')+'</p>':'')+'<p>Перемещения → защита → действия по скорости → сильные приёмы → арена. При равной скорости начинает сторона с флажком ⚑. Приоритет меняется каждый раунд. За 10 раундов уничтожьте противников или сохраните большую долю здоровья.</p>'+
  '<p>Перехват защищает союзника в той же колонке от одного прямого удара. Контратака отвечает на первый ближний удар. Два пропуска подряд в сети — поражение.</p>'+
  '<p>Огонь + ветер разносит горение. Вода + земля задерживает перемещение. Свет + тьма снимает усиление. Вода + молния бьёт соседа по ряду. Земля + огонь снимает половину щита.</p>'+
  '<p>В тренировке и тестовых дуэлях с формами Искра и Брум за два деления ярости могут сменить форму на два раунда. Перехватывайте, срывайте удар или завершайте связки. Искра делит базовый удар по ряду, Брум перехватывает через колонку.</p>'+
  '<h3>Как ответить сопернику</h3>'+T.alive(b,1-side).map(u=>'<details><summary>'+name(u.id)+' · '+T.hero(u).skills[1].name+'</summary><p>'+counters[u.hero]+'</p></details>').join('')+'<h3>Ваши приёмы</h3>'+
  T.alive(b,side).map(u=>'<details><summary>'+name(u.id)+'</summary>'+T.hero(u).skills.map((s,i)=>'<p>'+s.name+' · '+s.cost+' ϟ<br>'+(i===3&&s.type==='aoe'?'Удар по колонке в конце следующего раунда.':s.desc)+'</p>').join('')+'</details>').join(''));
}
let profileEnabled=false;
async function request(cmd,extra={}){
 const current=match&&match.id===(extra.match??currentId);
 const revision=cmd==='status'&&current&&!warning?match.revision:undefined;
 return access.request(cmd,{match:currentId,seen:current?history.length:undefined,revision,...extra});
}
async function send(cmd,extra={}){
 if(cmd==='submit'&&(extra!==attempt||extra.match!==currentId||extra.round!==b.round||locked))return;
 if(busy){
  if(cmd!=='status'&&(!queuedRequest||cmd==='leave'||cmd==='cancel'))queuedRequest={cmd,extra,id:currentId};
  return;
 }
 busy=true;
 try{
  let res=await request(cmd,extra);
  if(res.same){offset=res.now-Date.now();return}
  if(res.match&&!res.match.ready&&!res.match.end)
   res=await request('ready',{match:res.match.id});
  if(cmd==='cancel'&&!res.match||cmd==='leave'){location.replace('./');return}
  profile=res.profile;profileEnabled=res.ranked;
  queue=res.queue;offset=res.now-Date.now();
  if(queue){
   deadline=queue.until;
   if(!polling||match){polling=true;match=null;side=0;b=T.create([profile.team,profile.team]);locked=true;draw()}
   return;
  }
  if(!res.match){
   if(cmd==='status'&&!polling&&!params.has('resume'))return;
   show('Поиск завершён',button('again','Искать снова')+button('home','В город'));polling=false;return;
  }
  const m=res.match;
  profileActive=!m.end;
  if(!m.end)lastReplay=false;
  const key=[m.id,m.rounds,!!m.end,m.playing,!!m.own,m.wants,m.deadline].join('/');
  if(currentId!==m.id){
   // Reloading an archived match must keep it read-only.
   window.history.replaceState(null,'','?resume='+encodeURIComponent(m.id)+(lastReplay?'&replay=1':''));
  }
  currentId=m.id;polling=!m.end||m.wants;
  if(roundKey===key&&!warning)return;
  if(warning.startsWith('Связь'))warning='';
  const previous=match;
  roundKey=key;match=m;deadline=m.deadline;b=m.state;side=m.side;
  if(previous?.id!==m.id)history=[];
  if(m.replay)history=m.replay;
  else if(m.last&&history.length<m.rounds)history.push(m.last);
  locked=!m.playing||!!m.own||!!m.end;
  if(!previous||previous.id!==m.id||previous.rounds!==m.rounds||locked)reset();
  if(previous?.id!==m.id||(m.end&&!previous?.end))recordResult(m);
  if(previous?.id===m.id&&previous.rounds<m.rounds&&m.last&&!document.hidden)animate([m.last]);
  else draw();
 }catch(e){
  warning=/^[А-Я]/.test(e.message)?e.message:'Связь прервана. Повторяем подключение…';
  if(!polling||warning==='Нужен вход'||warning==='Матч недоступен'){
   polling=false;
   show(warning,button('again','Повторить')+(access.token?button('profile','Профиль'):'')+button('home','В город'));
  }else{
   $('#hint').textContent=warning;
   if(cmd==='submit'&&!warning.startsWith('Связь'))attempt=null;
   if(cmd==='submit'&&attempt&&warning.startsWith('Связь'))setTimeout(()=>send('submit',extra),1000);
  }
 }finally{
  busy=false;
  const next=queuedRequest;queuedRequest=null;
  if(next&&next.id===currentId)queueMicrotask(()=>send(next.cmd,next.extra));
 }
}
async function boot(){
 draw();
 if(mode==='train'||mode==='academy'||mode==='intro'){
  if(performance.getEntriesByType('navigation')[0]?.type==='reload'){
   let saved;
   try{saved=Practice.restore(sessionStorage.getItem(sessionKey))}catch{}
   if(saved&&(experiment||!saved.config.balance))return training(saved.config,saved);
  }
  if(experiment){
   training(Practice.sparring(team,{balance:Practice.trial,forms:false}));
   return configure(true);
  }
  if(mode==='intro')return training(Practice.lesson(Guide.completed(stars,9)?10:9));
  if(mode==='academy')return training(Practice.lesson(academy.find(i=>!Guide.completed(stars,i))??academy[0]));
  return training();
 }
 try{
  const check=await fetch('./index.html?arena-check',{cache:'no-store',signal:AbortSignal.timeout(3000)});
  if(check.headers.get('X-Beast-Arena')!=='1')throw Error();
 }catch{
  if(mode==='event'||mode==='invite'||mode==='profile'||location.hash||params.has('resume')){
   show('Нужен сервер дуэлей','<p>События и встречи с друзьями доступны на сервере BEAST//BREAK.</p><a href="./duel.html?play=train">Тренировка с ИИ</a>'+button('home','В город'));return;
  }
  training();warning='Тренировка с ИИ · без сервера. Рейтинг и награды недоступны.';draw();return;
 }
 online=true;
 try{
  await access.start();
  if(mode==='profile'){
   await loadAccount();
   if(params.has('cup')&&profile&&!profileActive)return cupAction('status');
   return;
  }
  if(params.has('resume')){
   lastReplay=params.get('replay')==='1';
   return send('status',{match:params.get('resume')});
  }
  if(mode==='event'){
   const event=params.get('event');
   if(!Object.hasOwn(T.arenaEvents,event))throw Error('Событие недоступно');
   return send('find',{team,trainer:playerLevel(save),event});
  }
  await send(location.hash?'join':mode==='invite'?'invite':'find',{team,trainer:playerLevel(save),invite:location.hash.slice(1)});
 }catch(e){
  show(e.message===storageError?'Хранилище недоступно':'Сервер недоступен',
   (e.message===storageError?'<p>'+storageError+'.</p>':'')+
   button('retryEntry','Повторить')+'<a href="./duel.html?play=train">Тренировка с ИИ</a>'+button('home','В город'));
 }
}
document.addEventListener('click',async e=>{
 const el=e.target.closest('button');
 if(!el||el.disabled)return;
 fx.play('tap');
 const cmd=el.dataset.cmd||el.id;
 if(cmd==='close'){if(mode==='profile'&&!match)location.replace('./');popup.close();return}
 if(cmd==='backCup')return location.replace('./duel.html?play=profile&cup=1');
 if(cmd==='backProfile')return location.replace('./duel.html?play=profile');
 if(cmd==='duel'&&firstLessons()){
  try{
   const latest=load();
   if(journey(latest).stage===0){latest.skippedIntro=true;store(latest)}
  }catch{} // A failed preference write must not trap the player in a lesson.
  return location.replace('./duel.html');
 }
 if(cmd==='path'&&(!online||firstStep))return location.replace('./#first-steps');
 if(cmd==='home')return location.replace('./');
 if(cmd==='again')return location.replace(b.event?'./duel.html?play=event&event='+b.event:!online&&mode==='train'?'./duel.html?play=train':'./duel.html');
 if(cmd==='graphics'){
  show('Графика','<p id="device-info" style="white-space:pre-line"></p>'+button('more','Назад'));
  $('#device-info').textContent=view.details();return;
 }
 if(cmd==='timer'&&!online&&drill<0){
  timedTraining=!timedTraining;deadline=Date.now()+15000;paused=Date.now();popup.close();updateTime();memorise();return;
 }
 if(cmd==='speed'){fast=!fast;el.textContent=fast?'×2':'×1';el.setAttribute('aria-pressed',String(fast));memorise();return}
 if(cmd==='skip'){activity++;view.clear();animating=false;draw();return}
 if(!online&&config){
  if(cmd==='school'||cmd==='practice'&&drill>=0)return school();
  if(cmd==='configure'||cmd==='practice')return configure(true);
  if(cmd==='restart')return training(config);
  if(config.series&&ended()){
   if(cmd==='seriesResult')return seriesResult();
   if(cmd==='freeAfter')return training(Practice.sparring(config.team,config));
   if(/^reason-[0-5]$/.test(cmd)&&config.series.rows.length<9)
    return training(Series.advance(config,b,history,Number(cmd.at(-1))));
  }
  if(cmd.startsWith('drill')||cmd==='counter'){
   return training(cmd==='counter'?Practice.lesson(drill,!counter):Practice.lesson(Number(cmd.slice(5))));
  }
  if(custom){
   if(cmd==='series-field'||cmd==='series-style'){
    timedTraining=optionsTimer;return training(Series.begin(custom,cmd.slice(7)));
   }
   if(cmd==='start'){timedTraining=optionsTimer;return training(custom)}
   if(experiment&&(cmd==='standard'||cmd==='third')){
    if(cmd==='third')custom.balance=Practice.trial;else delete custom.balance;
    return configure();
   }
   if(cmd==='lead'){custom.lead=1-custom.lead;return configure()}
   if(cmd==='shuffle'){custom=Practice.sparring(team,{...custom,enemy:null,seed:null});return configure()}
   if(cmd.startsWith('field-')){custom.field=+cmd.at(-1);return configure()}
   if(cmd.startsWith('style-')){custom.style=+cmd.at(-1);return configure()}
   if(cmd.startsWith('timer-')){optionsTimer=!optionsTimer;return configure()}
   if(cmd.startsWith('forms-')){custom.forms=!custom.forms;return configure()}
  }
 }
 if(cmd==='leave'){
  if(!match&&!queue)return location.replace('./');
  if(ended()||!online||queue)return queue?send('cancel'):location.replace('./');
  show('Покинуть арену?','<p>Выход из активной дуэли засчитывается как поражение.</p>'+button('exit','Выйти')+button('close','Продолжить'));return;
 }
 if(cmd==='exit'){
  popup.close();
  if(queue)return send('cancel');
  if(online&&!ended()&&match)return send('leave');
  return location.replace('./');
 }
 if(cmd==='more'&&online&&!profile)return loadAccount();
 if(cmd==='more')return profileMenu();
 if(cmd==='audio'||cmd==='music'){
  const s=save.settings;
  if(cmd==='audio'){
   s.sound=!s.sound;if(s.sound&&!s.volume)s.volume=65;
  }else{
   s.music=!musicOn(s);if(s.music&&!s.musicVolume)s.musicVolume=32;
  }
  try{
   const latest=load();
   for(const k of ['sound','music','volume','musicVolume'])latest.settings[k]=s[k];
   store(latest);
  }catch{warning='Звук изменён до закрытия страницы.'}
  localPause();fx.play('tap');
  const top=popup.scrollTop;profileMenu();popup.scrollTop=top;
  popup.querySelector('[data-cmd="'+cmd+'"]').focus({preventScroll:true});return;
 }
 if(cmd==='rules')return rules();
 if(cmd==='profile')return loadAccount();
 if(cmd==='retryEntry')return location.reload();
 if(cmd==='resume')return location.replace('./duel.html');
 if(cmd==='reveal'){
  const input=$('#recovery'),reveal=input.type==='password';
  input.type=reveal?'text':'password';
  el.textContent=reveal?'Скрыть':'Показать';
  if(reveal)input.select();
  return;
 }
 if(cmd.startsWith('cup:')&&profile&&!profileActive)return cupAction(cmd.slice(4));
 if(cmd.startsWith('social:')&&profile&&!profileActive)return socialAction(cmd,el);
 if(cmd.startsWith('collection')&&profile&&!profileActive)return collectionAction(cmd,el);
 if(['restore','newProfile','uploadTeam','downloadTeam'].includes(cmd))return changeAccount(cmd,el);
 if(cmd==='journal'){journal();return}
 if(cmd==='advice'&&canAdvise())return advice();
 if(cmd==='useAdvice'&&canAdvise()){
  const pick=Practice.advise(b);
  if(pick){
   reset();orders=pick.orders;selected=null;popup.close();memorise();draw();
  }
  return;
 }
 if(cmd==='copy'){
  const url=location.origin+location.pathname+'#'+queue.invite;
  try{await navigator.clipboard.writeText(url);el.textContent='Ссылка скопирована'}
  catch{show('Ссылка на дуэль','<input readonly>');$('dialog input').value=url;$('dialog input').select()}
  return;
 }
 if(cmd.startsWith('record-')){
  if(match&&!ended()||queue)return show('Сначала завершите бой',button('close','Понятно'));
  popup.close();online=true;paused=0;lastReplay=true;
  return send('status',{match:cmd.slice(7)});
 }
 if(cmd==='rematch')return send('rematch');
 if(animating&&!online&&cmd==='rewind'){
  activity++;view.clear();animating=false;
 }
 if(animating)return;
 if((cmd.startsWith('watch-')||cmd.startsWith('pivot-'))&&(!online||ended())){
  popup.close();localPause();return animate([history[+cmd.slice(6)]],true);
 }
 if(cmd==='rewind'&&history.length&&!online){popup.close();rewind();return}
 if(cmd==='replay'&&history.length)return animate(history,true);
 if(!isActing()||attempt)return;
 warning='';
 if(cmd==='confirm')return confirm();
 if(cmd==='form'){transform=!transform;kind=null}
 if(cmd.startsWith('undo'))choose(orders.splice(+cmd.at(-1),1)[0].a);
 if(cmd.startsWith('slot')){selected=ready().find(v=>!orders.some(x=>x.a===v.id))?.id??null;kind=null;transform=false}
 if(el.dataset.key)selectKey(isNaN(el.dataset.key)?el.dataset.key:+el.dataset.key);
 if(el.dataset.cell)selectCell(...el.dataset.cell.split('-').map(Number));
 memorise();draw();
});
setInterval(()=>{
 if(animating||paused)return;
 if(online&&match?.playing&&!locked&&now()>=match.start&&$('#title').textContent==='Синхронизация')draw();
 updateTime();
 if(!online&&isActing()&&(timedRound()&&now()>=deadline||!limit()))confirm(true);
},160);
setInterval(()=>{if(polling&&!busy&&!animating)send('status')},650);
boot();

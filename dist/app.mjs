import * as Diary from './economy-diary.mjs';
import {Timeline} from './timeline.mjs';
import {badge,guide,journey,compact} from './journey.mjs';
import {City} from './city.mjs';
import {showGraphics} from './graphics.mjs';
import {SoundEffects,impactCues,musicOn} from './sfx.mjs';
import {battleFeedback,eventText,eventColor,accent,shimmer,turnPage,treasure,stopAccents} from './feedback.mjs';
import * as Star from './starlight.mjs';
import * as Fest from './festival-ui.mjs';
import {periodFor} from './cast.mjs';
import * as S from './sakura.mjs';
import * as X from './systems.mjs';
import * as V from './systems-ui.mjs';
import * as M from './meta.mjs';
import * as UI from './meta-ui.mjs';
import {ROSTER,ELEMENTS,RARITIES,ROLES,ARENAS,QUESTS,getBeast,knownBeastId} from './data.mjs';
import {load,save,defaults,dateKey,playerLevel,power,levelCost,skillCost,pay,reward,track,upgrade,upgradeSkill,grantBeast,chest,daily,quest,seasonReward,claimPass,settle,purchasePremium,ascend,WEEKLY,weeklyState,claimWeekly,ACHIEVEMENTS,claimAchievement,offers,buyOffer,league,PlatformAdapter} from './meta.mjs';
import {lightHeroes} from './lighting.mjs';
import {connect,canCache,cacheEverything,host as platform} from './platform.mjs';
const cachedPortrait=id=>'./art/faces/'+Number(id)+'.webp';
let preparing=null,paused=false;
let stageEpoch=0,city=null;
function loading(host,on){if(on)host.setAttribute('aria-busy','true');else host.removeAttribute('aria-busy');}
const turns=new Timeline();
const waitTurn=(fn,ms)=>turns.after(fn,ms);
function syncPause(){
 const blocked=!!$('#modalRoot').firstChild;
 city?.pause(paused||blocked);
 const frozen=paused||screen==='battle'&&blocked;
 turns.pause(frozen);
 $('#battle').classList.toggle('on-hold',frozen);
 if(stage)stage.pause=paused||blocked;
 if(detailStage)detailStage.pause=paused;
}
function resumeGame(stop){
 paused=stop;
 // A slow import can otherwise spend a ticket while the page is hidden.
 if(paused&&preparing)closeModal();
 syncPause();
 effects.configure(s.settings,paused);
}
function cancelTurns(){
 sequence++;
 turns.clear();
 // Retreat can cancel the timer that normally ends the attack animation.
 const arena=$('#battleStage');
 arena.classList.remove('acting','ultimate');
 arena.style.removeProperty('--impact');
 $('#battle').querySelectorAll('.damage-float,.finish-cut').forEach(el=>el.remove());
}

import {createBattle,current,getUnit,validSkills,eligible,decide,action,advance} from './battle.mjs';
let fast=false,s=load(),screen='home',stage=null,stageHost=null,battle=null,selected=null,busy=false,auto=false,sequence=0,roleFilter='all',filter='all',element='all',passPage=0,modalType='',battleDone=false;
let detailStage=null,progressTab='road',progressPage=0,eventPage=0,forgePage=0,shopTab='featured',questsTab='daily',detailTab='level',detailId=null;
let keeperSelected=s.extra.activeKeeper,sanctuaryTab='base',eventPassPage=0,fundPage=0,choicePage=0;
let bridge=new PlatformAdapter(platform,save);
const formatter=new Intl.NumberFormat('ru-RU');
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],fmt=n=>formatter.format(n),level=id=>s.owned[id]?.level||0;
const icons={gold:'●',gems:'◆',essence:'✦',xp:'⬟'},formatCost=c=>Object.entries(c).map(([k,v])=>'<span style="color:'+({gold:'#ffcf74',gems:'#9decff',essence:'#d7b0ff',xp:'#81f1d8'}[k])+'">'+icons[k]+' '+fmt(v)+'</span>').join(' · ');
const oldRewardHTML=r=>'<div class="reward-list">'+Object.entries(r).map(([k,v])=>'<span class="reward '+k+'">'+icons[k]+' '+fmt(v)+(k==='xp'?' XP':'')+'</span>').join('')+'</div>';
const rewardHTML=r=>UI.currencies(r);
const fill=(a,b)=>'<div class="progress"><i style="width:'+Math.min(100,Math.max(0,a/b*100))+'%"></i></div>';
const iconRow=b=>'<span class="element-icon" style="--c:'+b.e.color+'">'+b.e.icon+'</span>';
const image=(b,cls='')=>'<img class="beast-img '+cls+'" data-portrait="'+b.id+'" alt="'+b.name+'" decoding="async" />';
const title=(label,headline,sub,right='')=>'<div class="screen-title"><div><div class="eyebrow">'+label+'</div><h1>'+headline+'</h1><p>'+sub+'</p></div>'+right+'</div>';
const teamPower=()=>s.team.reduce((a,id)=>a+power(s,id),0);
const bInfo=b=>RARITIES[b.rarity];
function hydrate(root=document){
 for(let el of root.querySelectorAll('img[data-portrait]:not([src])'))el.src=cachedPortrait(el.dataset.portrait);
}
function saveNow(){M.syncCalendar(s);effects.configure(s.settings,paused);try{save(s);Diary.record(s)}catch(e){toast('Не удалось сохранить прогресс','error')}wallet();}
function wallet(){M.syncCalendar(s);['gold','gems','essence'].forEach(k=>{
 const el=$('#'+k),full=M.CURRENCY[k].name+' · '+fmt(s[k]);
 el.textContent=compact(s[k]);el.classList.toggle('long-amount',el.textContent.length>5);el.parentElement.title=full;el.parentElement.setAttribute('aria-label',full);
});$('#profileLevel').textContent=playerLevel(s);$('#profileBtn').style.setProperty('--level-xp',(s.xp%240)/2.4+'%');$('.top-center').textContent=screen==='home'?'':({sky:'Созвездия',keeper:'Хранители',trial:'Испытания',progress:'Путь',events:'События',quests:'Задания',fund:'Фонд развития',offers:'Акции',pass:'Боевой пропуск',eventpass:'Пропуск события',collection:'Коллекция',team:'Отряд',shop:'Магазин',vault:'Сундуки',sanctuary:'Святилище',forge:'Кузница',choice:'Контракты'})[screen]||'';}
const effects=new SoundEffects();
function sound(type='tap'){
 if(!paused&&!document.hidden)effects.play(type);
}
function toast(message,error='',cue='fail'){
 if(error)sound(cue);
 const e=document.createElement('div');
 e.className='toast '+error;e.textContent=message;
 $('#toastRoot').append(e);setTimeout(()=>e.remove(),3400);
}
const card=(b,a,x)=>S.rosterCard(s,b,a,x);
async function skyModel(host,b,style){
 const epoch=++stageEpoch;
 const active=()=>screen==='sky'&&host.isConnected&&epoch===stageEpoch;
 loading(host,true);
 try{
  const [{Stage}]=await Promise.all([import('./arena.mjs'),lightHeroes([b.id],active)]);
  if(!active())return;
  if(!stage||stageHost!==host){
   stage?.dispose();host.replaceChildren();
   stage=new Stage(host,s.settings);stageHost=host;
  }
  stage.showSingle(b,stage.models[0]?.b.id!==b.id,style);
  stage.pause=paused||!!$('#modalRoot').children.length;
 }catch{
  if(!active())return;
  stage?.dispose();stage=null;stageHost=null;
  host.innerHTML='<button class="btn" data-act="retrySky">Загрузить модель ещё раз</button>';
 }finally{if(active())loading(host,false)}
}
function openScreen(name,force=false){if(screen==='battle'&&!force){modal('Покинуть бой?','<p>Текущий бой будет завершён поражением. Прогресс сохранится.</p><div class="stack"><button class="btn warn full" data-act="retreat" data-navto="'+name+'">Покинуть арену</button><button class="btn full" data-act="close">Продолжить бой</button></div>',true);return;}stageEpoch++;if(name!=='home'){city?.dispose();city=null}if(stage){stage.dispose();stage=null;stageHost=null;}screen=name;$('#app').dataset.page=name;document.getElementById(name).scrollTop=0;$$('.screen').forEach(e=>e.classList.toggle('active',e.id===name));
 effects.soundtrack(name==='battle'?'battle':'city');
 stopAccents();
 const tab=({keeper:'collection',forge:'collection',choice:'collection',fund:'shop',offers:'shop',
   sky:'home',pass:'home',progress:'home',quests:'home',vault:'home',events:'home',trial:'home',eventpass:'home'})[name]||name;
 for(const button of $$('.rail .nav')){
  const current=button.dataset.nav===tab;
  button.classList.toggle('active',current);
  if(current)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 }
 M.syncCalendar(s);if(name==='sky')renderSky();if(name==='pass')passPage=Fest.passPage(s);if(name==='home')renderHome();if(name==='collection')renderCollection();if(name==='team')renderTeam();if(name==='pass')renderPass();if(name==='quests')renderQuests();if(name==='shop')renderShop();if(name==='progress')renderProgress();if(name==='events')renderEvents();if(name==='vault')renderVault();if(name==='forge')renderForge();renderV3(name);document.getElementById('app').classList.toggle('in-battle',name==='battle');wallet();hydrate();}
function renderHome(){
 M.syncCalendar(s);
 let intro=journey(s).stage===0&&!s.skippedIntro;
 // An existing online player may need to resume a match immediately.
 try{if(localStorage.getItem('arenaToken'))intro=false}catch{}
 $('#home').innerHTML=S.home(s,intro);
 $('.city').insertAdjacentHTML('beforeend',Fest.cityLink(s)+badge(s));
 const layer=$('.city .art-layer'),style=Star.hero(s,0).style;
 if(city&&city.quality===s.settings.quality&&city.style===style&&city.monitor===!!s.settings.monitor){
  layer.replaceWith(city.layer);
  city.scene?.world.invalidate();
 }else{
  city?.dispose();city=new City(layer,s.settings,style);
 }
 city.pause(paused||!!$('#modalRoot').children.length);
}
function renderV3(name){let host=document.getElementById(name),markup='';switch(name){case 'keeper':markup=V.keeperView(s,keeperSelected);break;case 'sanctuary':markup=V.valley(s);break;case 'trial':markup=V.trialView(s);break;case 'eventpass':markup=V.eventPassView(s,eventPassPage,bridge);break;case 'fund':markup=V.fundView(s,fundPage,bridge);break;case 'offers':markup=V.offerView(s);break;case 'choice':markup=V.choiceInventory(s);break;}if(host&&markup){host.innerHTML=markup;hydrate(host);}}
let bookPage=0,liveParty=false,storeSection='goods',visitId=null;
function renderCollection(reset=false){
 if(reset)bookPage=0;
 $('#collection').innerHTML=S.collection(s,filter,element,roleFilter,bookPage);
}
function visit(id){
 const info=V.placeInfo(s,id);
 modal(info.head,info.body,true);
 visitId=id;modalType='place';
}
function valleyDialog(tab){
 sanctuaryTab=tab;
 modal('Святилище',V.sanctuaryView(s,tab));
 $('.modal').classList.add('valley-dialog');
 modalType='valley';
}
// Defer the four large animated strips until the illustrated squad has
// actually been replaced. A stale party never starts its next transfer.
async function animateParty(){
 const slots=[...document.querySelectorAll('#team .lineup [data-strip]')];
 async function fillSlot(){
  while(slots.length&&screen==='team'){
   const el=slots.shift();
   if(!el.isConnected)return;
   const picture=new Image();picture.decoding='async';picture.src=el.dataset.strip;
   try{
    await picture.decode();
    if(el.isConnected){
     el.style.backgroundImage='url("'+el.dataset.strip+'")';
     el.classList.remove('waiting');
    }
   }catch{/* The hero's portrait stays accessible on the card. */}
  }
 }
 await Promise.all([fillSlot(),fillSlot()]);
}
function renderTeam(){
 const party=s.team.map(getBeast);
 const original=party.every((b,i)=>b.id===i&&Star.hero(s,b.id).style==='classic');
 const painted=original&&!liveParty;
 const view=original?`<button class="view-party" data-act="partyStyle">${painted?'Модели':'Иллюстрация'}</button>`:'';
 const roles=new Set(party.map(b=>b.role));
 const figures=painted?party.map(b=>`<button class="ally ally-${b.id}" data-act="detail" data-id="${b.id}" aria-label="${b.name}"></button>`).join(''):party.map(b=>`
  <button data-act="detail" data-id="${b.id}" aria-label="Рассмотреть: ${b.name}">
   <i class="fighter-pose large-strip waiting style-${Star.hero(s,b.id).style}" style="--pace:${periodFor(b.id)}s" data-strip="./art/${Star.hero(s,b.id).style==='classic'?'rigframes/'+b.id+'-idle':'wardrobe/'+b.id}.webp"></i>
  </button>`).join('');
 const slots=party.map((b,i)=>`<div class="party-slot">
   ${card(b,'detail')}
   <span>${ROLES[b.role]}</span>
   <button class="replace" data-act="swap" data-slot="${i}" aria-label="Заменить: ${b.name}">Заменить</button>
  </div>`).join('');
 $('#team').innerHTML=`<section class="party">
  <div class="parade ${painted?'painted':''}">
   <div class="lineup">${figures}${painted?'<i class="aura staff"></i><i class="aura volt"></i>':''}</div>
   <h1 class="banner-title">Отряд</h1>${view}
  </div>
  <div class="party-grid">${slots}</div>
  <div class="party-stats">${S.icon(11)}<span>Сила отряда <strong>${fmt(teamPower())}</strong></span></div>
  <button class="fight-now" data-act="battle" data-mode="arena" aria-label="Классическая арена против ИИ">${S.icon(11)}<span>Арена ИИ</span>${S.icon(11)}</button>
  <div class="team-links"><button class="chapter" data-act="battle" data-mode="campaign">Кампания · Глава ${s.stage}　›</button>
  <a class="strategy" href="./duel.html">В бой</a><button class="strategy" data-act="strategy">Тактика · ${roles.size}/4</button></div>
 </section>`;
 if(!painted)animateParty();
}
let returnFocus;
function modal(head,body,narrow=false){
 const root=$('#modalRoot');
 if(!root.firstChild)returnFocus=document.activeElement;
 if(detailStage){detailStage.dispose();detailStage=null;}
 $('#app').inert=true;
 root.innerHTML='<div class="modal-shade" data-act="shade"><section class="modal '+(narrow?'narrow':'')+'" role="dialog" aria-modal="true" aria-labelledby="modalHeading" tabindex="-1"><button class="close" data-act="close" aria-label="Закрыть">×</button><h2 id="modalHeading">'+head+'</h2>'+body+'</section></div>';
 hydrate(root);
 syncPause();
 root.querySelector('.modal').focus({preventScroll:true});
}
function closeModal(){
 stopAccents();preparing?.cancel();preparing=null;
 if(detailStage){detailStage.dispose();detailStage=null;}
 $('#modalRoot').innerHTML='';modalType='';
 syncPause();
 $('#app').inert=false;
 if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
 returnFocus=null;
}
async function showDetail(id,tab=null){const greeting=modalType!=='detail'||detailId!==id;const b=getBeast(id);if(!b)return;if(detailId!==id){detailTab='level';detailId=id;}if(tab)detailTab=tab;modalType='detail';modal(detailTab==='level'&&s.owned[id]?'Улучшение героя':b.name,UI.beastDetail(s,b,detailTab));
 if(detailTab==='level'&&s.owned[id]){
  const o=s.owned[id];
  $('.modal').classList.add('training-card');
  $('.mx-detail-hero').insertAdjacentHTML('beforeend',`<div class="hero-name"><strong>${b.name}</strong><b>${'★'.repeat(o.stars)}<span>${'☆'.repeat(5-o.stars)}</span></b></div>`);
 }
 const host=$('#detailCanvas');
 if(!host)return;
 const active=()=>host.isConnected&&$('#detailCanvas')===host;
 loading(host,true);
 try{if(detailTab==='talents')host.closest('.modal').classList.add('chart-open');host.closest('.modal').classList.add('examine');host.closest('.modal').dataset.view=detailTab;host.closest('.mx-detail-hero').insertAdjacentHTML('beforeend',S.previewBar(b,s));
 host.closest('.mx-detail-hero').insertAdjacentHTML('beforeend','<button class="detail-star" data-act="sky" data-id="'+id+'">✦ '+(Star.readyBonds(s,id).length?'Забрать':'Образы')+'</button>');
 host.closest('.mx-detail-hero').insertAdjacentHTML('beforeend',
  '<button class="inspect-model" data-act="inspectModel" aria-label="Рассмотреть 3D-модель и приёмы">3D <span aria-hidden="true">⤢</span></button>');
 const inspect=host.closest('.modal').querySelector('.inspect-model');
 inspect.disabled=true;
 const [{Stage}]=await Promise.all([import('./arena.mjs'),lightHeroes([b.id],active)]);
 if(!active())return;
 host.replaceChildren();
 detailStage=new Stage(host,s.settings);
 detailStage.showSingle(b,greeting,Star.hero(s,id).style);detailStage.pause=paused;
 inspect.disabled=false;
 const selected=$('.show-moves .viewing');
 if(selected)detailStage.preview(+selected.dataset.skill);
 }catch{
  if(!active())return;
  detailStage?.dispose();detailStage=null;
  host.innerHTML=image(b)+'<button class="btn retry-model" data-act="detail" data-id="'+id+'">Повторить загрузку</button>';hydrate(host);
 }finally{if(active())loading(host,false)}
}
// Keep the roster state and selected detail tab intact while the training room is open.
function inspectModel(){
 if(!detailStage||!getBeast(detailId))return;
 const dialog=document.createElement('dialog');
 dialog.className='training-room';
 dialog.setAttribute('aria-label','Просмотр героев и приёмов');
 const frame=document.createElement('iframe');
 frame.title='Тренировочная арена';frame.src='./showroom.html?hero='+detailId+'&style='+Star.hero(s,detailId).style+'#'+detailId;
 const back=document.createElement('button');
 back.className='training-back';back.textContent='‹  К герою';
 back.onclick=()=>dialog.close();
 dialog.append(back,frame);
 document.body.append(dialog);
 const id=detailId,tab=detailTab;
 dialog.onclose=()=>{
  dialog.remove();
  if(modalType==='detail'&&detailId===id){
   showDetail(id,tab);
   $('.inspect-model')?.focus({preventScroll:true});
  }
 };
 frame.onload=()=>frame.contentDocument?.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();dialog.close()}
 });
 dialog.showModal();
 detailStage.dispose();detailStage=null;
}
function canPay(c){return Object.entries(c).every(([k,v])=>s[k]>=v);}
function swapModal(slot,preferred=null){modalType='swap';const list=ROSTER.filter(b=>s.owned[b.id]&&!s.team.includes(b.id)&&!s.extra.expeditions.some(e=>e.beast===b.id));if(preferred!=null){modal('Выбери позицию','<p>Кого заменить зверьком '+getBeast(preferred).name+'?</p><div class="collection-grid">'+s.team.map((id,i)=>card(getBeast(id),'equipSlot','data-slot="'+i+'" data-new="'+preferred+'"')).join('')+'</div>');return;}modal('Замена · позиция '+(slot+1),'<p>Выбери зверька из своей коллекции.</p><div class="collection-grid">'+list.map(b=>card(b,'chooseSwap','data-slot="'+slot+'"')).join('')+'</div>'+(list.length?'':'<p>Все доступные зверьки уже в отряде.</p>'));}
function renderProgress(){$('#progress').innerHTML=UI.progressView(s,progressTab,progressPage);hydrate($('#progress'));}
function renderPass(){$('#pass').innerHTML=Fest.passView(s,passPage);hydrate($('#pass'));}
function renderQuests(){$('#quests').innerHTML=UI.questsView(s,questsTab);hydrate($('#quests'));}
function renderEvents(){$('#events').innerHTML=V.shortcuts(s)+UI.eventsView(s,eventPage);hydrate($('#events'));}
function renderVault(){$('#vault').innerHTML=UI.vaultView(s);}
function renderForge(){$('#forge').innerHTML=UI.forgeView(s,forgePage);hydrate($('#forge'));}
function renderShop(){$('#shop').innerHTML=Fest.storefront(s,storeSection);}
let skyId=0,styleKey='classic',skyTab='hero';
function openSky(id,style,tab='hero'){
 if(screen==='battle'){
  if(!battleDone)return;
  cancelTurns();battle=null;
 }
 closeModal();
 skyId=getBeast(id)?id:Star.focusHero(s);
 styleKey=Object.hasOwn(Star.STYLES,style)?style:Star.hero(s,skyId).style;
 skyTab=tab;
 if(screen==='sky')renderSky();else openScreen('sky',true);
}
function renderSky(){
 const host=$('#sky'),before=host.querySelector('#skyModel');
 const reuse=before&&stage&&stageHost===before;
 if(reuse){
  const next=document.createElement('template');
  next.innerHTML=Fest.skyView(s,skyId,styleKey,skyTab);
  for(const selector of ['.hero-switch','.sky-controls']){
   host.querySelector(selector).replaceWith(next.content.querySelector(selector));
  }
  host.querySelector('.observatory').style.setProperty('--aura',Star.STYLES[styleKey].color);
  const same=stage.models[0]?.b.id===skyId;
  if(!same||stage.style!==styleKey||before.hasAttribute('aria-busy'))skyModel(before,getBeast(skyId),styleKey);
  return;
 }
 host.innerHTML=Fest.skyView(s,skyId,styleKey,skyTab);
 skyModel($('#skyModel'),getBeast(skyId),styleKey);
}
async function showPrices(dialog){
 if(!bridge.supportsPayments)return;
 const offers=dialog.querySelectorAll('[data-meta="product"]:enabled,[data-meta="purchaseSku"]:enabled');
 if(!offers.length)return;
 const prices=await bridge.catalog();
 if(!dialog.isConnected)return;
 for(const button of offers){
  const value=prices.get(button.dataset.id);
  if(!value||button.disabled)continue;
  const checkout=button.dataset.meta==='purchaseSku';
  button.textContent=(checkout?'К оплате · ':'Выбрать · ')+value;
 }
}
function productDialog(id){
 const offer=UI.productDialog(s,id,bridge);
 modal(offer.head,offer.body,true);
 showPrices($('.modal'));
}
function showCatalog(tab){
 if(tab==='featured'){closeModal();return;}
 shopTab=tab;
 modal('Магазин',UI.marketView(s,tab,bridge));
 $('.modal').classList.add('shop-catalog');
 if(tab==='premium')showPrices($('.modal'));
}
function showPath(){
 if(screen==='battle'&&battleDone)retreat('home');
 modal(journey(s).stage===-1?'Путь пройден':'Первые шаги',guide(s),true);
}
function showLoot({type,count,bundle}){
 const {stage:step,hero}=journey(s);
 const {cards,...items}=bundle;
 const portraits=Object.entries(cards||{}).map(([id,qty])=>{
  const b=getBeast(id);
  return `<li style="--edge:${RARITIES[b.rarity].color}">
   <img alt="" src="${cachedPortrait(id)}"><strong>+${qty}</strong><span>${b.name}</span></li>`;
 }).join('');
 const title=count?'Мастерская · ×'+count:M.CHESTS[type].name;
 modal(title,`<div class="loot-body">${treasure(type)}
  <h3>Трофеи получены</h3>
  <ul class="loot-heroes">${portraits}</ul>
  ${rewardHTML(items)}
 </div>${step===2&&hero!=null?'<button class="btn full line path-next" data-act="firstLevel">Дальше · усилить героя</button>':''}
 <button class="sun loot-end" data-act="skipReveal">Пропустить</button>`,true);
 const box=$('.modal');
 box.classList.add('loot-modal');
 const end=box.querySelector('.loot-end');
 const complete=()=>{
  box.classList.add('revealed');
  end.dataset.act='close';end.textContent='Готово';
 };
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){complete();return;}
 box.querySelectorAll('li,.mx-reward').forEach((el,i)=>el.style.setProperty('--delay',Math.min(i,10)*46+'ms'));
 end.addEventListener('animationend',complete,{once:true});
 end.addEventListener('animationcancel',complete,{once:true});
 if(getComputedStyle(end).animationName==='none')complete();
}
function prize(head,bundle,extra=''){
 sound('reward');
 modal(head,'<div class="prize-show"><i class="crest royal"></i>'+extra+rewardHTML(bundle)+'<button class="sun" data-act="close">Готово</button></div>',true);
}
function takeBond(n){
 const loot=M.claimBond(s,skyId,n);
 if(!loot)return;
 if(n===75){
  styleKey='jade';
  Star.equip(s,skyId,'jade');
 }
 refresh();
 prize('Награда за связь',loot,n===75?'<b>Открыт и надет образ «Нефрит»</b>':'');
}
function starAction(a,el){
 const id=el.dataset.id,n=Number(el.dataset.n);
 switch(a){
  case 'catalog':showCatalog(id);break;
  case 'sky':openSky(id===undefined?undefined:Number(id),el.dataset.style,el.dataset.tab);break;
  case 'pickHero':modal('Выбери героя',Fest.heroPicker(s));break;
  case 'selectHero':openSky(Number(id),styleKey,skyTab);break;
  case 'cycle':{
   const ids=ROSTER.map(b=>b.id);
   skyId=ids[(ids.indexOf(skyId)+n+ids.length)%ids.length];
   renderSky();break;
  }
  case 'tryStyle':styleKey=id;renderSky();break;
  case 'starMove':stage?.preview(3);break;
  case 'skyTab':skyTab=id;renderSky();break;
  case 'wear':if(Star.equip(s,skyId,styleKey)){refresh();stage?.preview(1);toast('Образ надет');}break;
  case 'getJade':takeBond(75);break;
  case 'seeEclipse':modal('Коллекция «Затмение»',Fest.eclipseOffer(s,bridge),true);break;
  case 'buyEclipse':
   if(!bridge.pending.size&&M.unlockEclipse(s)){
    Star.equip(s,skyId,'eclipse');closeModal();refresh();stage?.preview(3);sound('reward');toast('Затмение открыто для всех героев');
   }break;
  case 'bondInfo':{
   const h=Star.hero(s,skyId),taken=h.taken.includes(n),ready=Star.pendingBonds(s).length;
   modal('Связь · '+n+' очков',`<div class="stack">${n===75?'<b>Образ «Нефрит» для этого героя</b>':''}
    ${rewardHTML(Star.bondLoot(skyId,n))}
    ${taken?'<b>Уже получено</b>':h.bond>=n?'<button class="sun" data-act="claimBond" data-n="'+n+'">'+(n===75?'Забрать и надеть':'Забрать')+'</button>':'<p>Осталось набрать '+(n-h.bond)+' очков связи с героем.</p>'}
    ${ready>1&&!taken&&h.bond>=n?'<button class="mist" data-act="claimRoster">Забрать у всех героев · '+ready+'</button>':''}
    </div>`,true);break;
  }
  case 'claimRoster':{
   const reward=M.claimAllBonds(s);
   if(reward){
    refresh();
    prize('Путь героя',reward.bundle,reward.jade.length?'<b>Открыт «Нефрит» · '+reward.jade.map(i=>getBeast(i).name).join(', ')+'</b>':'');
   }
   break;
  }
  case 'claimBond':takeBond(n);break;
  case 'weekInfo':case 'weekHelp':modal(n?n+' ✦ · Награды':'Звёздная неделя',Fest.weekHelp(s,n),true);break;
  case 'takeStars':{
   const loot=M.claimStars(s);
   if(loot){refresh();prize('Награды недели',loot,loot.choice?'<button class="mist" data-nav="choice">Выбрать героя ›</button>':'');}
   else{closeModal();refresh();}break;
  }
  case 'heroOffer':{const d=Fest.offerDetail(s,Number(id));if(d)modal(d.head,d.body,true);else refresh();break;}
  case 'passInfo':modal('Уровень '+n,Fest.passInfo(s,n,+el.dataset.tier),true);break;
 }
}
function chestModal(res){sound('reward');modalType='chest';modal('Капсула открыта!','<div class="chest-reveal" style="--rarity-glow:'+bInfo(res.b).color+'"><div class="eyebrow" style="color:'+bInfo(res.b).color+'">'+bInfo(res.b).name+'</div>'+image(res.b)+'<h3>'+res.b.name+'</h3><p>'+(res.fresh?'Новый зверёк в коллекции!':'Дубликат: карточки, +10 осколков и +3 эссенции')+'</p><div style="display:flex;justify-content:center">'+rewardHTML(res.r)+'</div></div><button class="btn primary full" data-act="close">Забрать</button>',true);}
function soundPanel(){
 const {sound:on,volume,musicVolume=32}=s.settings,music=musicOn(s.settings);
 const demo=(id,name,icon,color)=>`<button data-act="demo" data-id="${id}" style="--cue:${color}">
  <span aria-hidden="true">${icon}</span>${name}</button>`;
 return `<section class="panel audio-panel">
  <div class="row between"><h3>Звук игры</h3>
   <button class="btn small ${on?'primary':''}" data-act="sound" aria-label="Звук игры" aria-pressed="${on}">${on?'Вкл':'Выкл'}</button>
  </div>
  <label for="volume">Громкость <output for="volume">${volume}%</output></label>
  <input id="volume" type="range" min="0" max="100" value="${volume}" ${on?'':'disabled'}>
  <div class="row between"><b>Музыка</b>
   <button class="btn small ${music?'primary':''}" data-act="music" aria-label="Музыка" aria-pressed="${music}" ${on?'':'disabled'}>${music?'Вкл':'Выкл'}</button>
  </div>
  <label for="musicVolume">Громкость музыки <output for="musicVolume">${musicVolume}%</output></label>
  <input id="musicVolume" type="range" min="0" max="100" value="${musicVolume}" ${on&&music?'':'disabled'}>
  <details><summary>Послушать эффекты</summary>
   <fieldset ${on&&volume?'':'disabled'}>
    ${ELEMENTS.map(e=>demo(e.id,e.name,e.icon,e.color)).join('')}
    ${demo('wood','Дерево','▣','#ffd48b')}${demo('metal','Металл','◈','#beddfd')}${demo('crystal','Кристалл','◆','#ffc3fe')}
   </fieldset>
  </details>
 </section>`;
}
function updateSoundPanel(){
 const {sound:on,volume}=s.settings,button=$('.audio-panel [data-act=sound]');
 button.textContent=on?'Вкл':'Выкл';
 button.classList.toggle('primary',on);
 button.setAttribute('aria-pressed',String(on));
 $('#volume').disabled=!on;
 $('#volume').value=volume;
 $('.audio-panel output').value=volume+'%';
 $('.audio-panel fieldset').disabled=!on||!volume;
 const enabled=musicOn(s.settings),level=s.settings.musicVolume??32;
 const toggle=$('.audio-panel [data-act=music]');
 toggle.textContent=enabled?'Вкл':'Выкл';
 toggle.disabled=!on;toggle.classList.toggle('primary',enabled);
 toggle.setAttribute('aria-pressed',String(enabled));
 $('#musicVolume').disabled=!on||!enabled;
 $('#musicVolume').value=level;
 $('.audio-panel output[for=musicVolume]').value=level+'%';
 effects.configure(s.settings,paused);
}
document.addEventListener('input',e=>{
 if(!['volume','musicVolume'].includes(e.target.id))return;
 s.settings[e.target.id]=e.target.valueAsNumber;
 updateSoundPanel();
});
document.addEventListener('change',e=>{
 if(e.target.id==='volume'){saveNow();sound('crystal');}
 if(e.target.id==='musicVolume')saveNow();
});
function settings(){let quality=s.settings.quality||'auto';modal('Настройки','<div class="stack preferences"><a class="btn line" href="./duel.html?play=profile">Профиль арены и повторы</a><button class="btn line" data-act="diary">Дневник экономики</button>'+(canCache?'<button class="btn line" data-act="offline">Скачать игру для офлайна · до 65 МБ</button>':'')+'<div class="panel graphics-settings"><h3>Графика</h3><div class="quality-picks">'+[['auto','Авто'],['low','Экономия'],['balanced','Баланс'],['high','Высокое']].map(([key,name])=>'<button class="btn small '+(quality===key?'primary':'')+'" data-act="graphics" data-quality="'+key+'">'+name+'</button>').join('')+'</div><p>Игра запрашивает WebGL2 с приоритетом производительности. В режиме «Авто» разрешение зависит от частоты кадров.</p><p id="graphics-report" style="white-space:pre-line" role="status"></p><div class="row between"><b>Показывать FPS и нагрузку</b><button class="btn small '+(s.settings.monitor?'primary':'')+'" data-act="monitor">'+(s.settings.monitor?'Вкл':'Выкл')+'</button></div><a class="btn line full graphics-test" href="./performance.html">Проверить графику · 1 или 20 боёв</a></div>'+soundPanel()+'<div class="panel"><b>Локальные данные</b><p>Игра сохраняется в браузере. Экспортируй резервную копию для переноса.</p>'+(s.rosterArchive?'<p>В архиве сохранены герои и карты из прошлого состава. Открытых героев в архиве — '+Object.keys(s.rosterArchive.owned||{}).length+'. Архив входит в экспорт.</p>':'')+'<div class="row"><button class="btn small" data-act="export">Экспорт</button><button class="btn small" data-act="import">Импорт</button></div><input id="importInput" type="file" accept=".json,application/json" hidden></div><div class="panel"><b>Сброс прогресса</b><p>Безвозвратно удалить сохранение на этом устройстве.</p><button class="btn small" data-act="resetConfirm">Сбросить</button></div></div>',true);showGraphics($('#graphics-report'))}
function profile(){modal('Дрессировщик','<div class="stack"><div class="panel"><div class="row between"><h3>Уровень '+playerLevel(s)+'</h3><span class="pill">'+(s.xp%240)+' / 240 XP</span></div><div style="margin-top:10px">'+fill(s.xp%240,240)+'</div></div><div class="stats-grid"><div class="stat"><small>Трофеи</small><b>'+s.trophies+'</b></div><div class="stat"><small>Победы</small><b>'+s.wins+'</b></div><div class="stat"><small>Бои</small><b>'+s.battles+'</b></div></div><div class="panel"><div class="row between"><b>'+league(s).name+' лига</b><span class="pill">♜ '+s.trophies+'</span></div><div style="margin-top:10px">'+fill(s.trophies-league(s).min,(league(s).next||league(s).min+1)-league(s).min)+'</div></div><h3>Последние бои</h3>'+(s.history.map(h=>'<div class="result-stat"><span>'+(h.won?'✓ Победа':'Поражение')+' · '+(h.mode==='arena'?'Арена':'Кампания')+'</span><span>'+h.round+' раундов</span></div>').join('')||'<p>Ты ещё не сражался.</p>')+'<button class="btn full" data-meta="wallet">Кошелёк и карточки</button><button class="btn full" data-act="settings">Настройки</button></div>',true)}
function refresh(){saveNow();switch(screen){case 'sky':renderSky();break;case 'home':renderHome();break;case 'collection':renderCollection();break;case 'team':renderTeam();break;case 'pass':renderPass();break;case 'quests':renderQuests();break;case 'shop':renderShop();break;case 'progress':renderProgress();break;case 'events':renderEvents();break;case 'vault':renderVault();break;case 'forge':renderForge();break;default:renderV3(screen);}}
async function startBattle(mode){
 if(paused||document.hidden||preparing||screen==='battle'&&!battleDone)return;
 M.syncCalendar(s);
 if(screen==='battle'&&battleDone)retreat('home');
 const origin=screen,day=s.daily.date;
 const match=createBattle(s,mode);
 modal('Арена','<div class="stack match-load"><div>'+s.team.map(id=>image(getBeast(id))).join('')+
  '</div><b role="status">Готовим арену…</b><button class="btn line" data-act="close">Отмена</button></div>',true);
 const popup=$('.match-load');
 let next,entry,writing=false;
 const token=preparing={cancel(){next?.dispose();next=null}};
 const active=()=>preparing===token&&popup.isConnected;
 try{
  const {Stage}=await import('./arena.mjs');
  if(!active())return;
  next=new Stage($('#battleCanvas'),s.settings);
  next.pause=true;
  if(!next.soft){
   popup.querySelector('b').textContent='Собираем команды…';
   await lightHeroes(match.units.map(u=>u.b.id),active);
  }
  if(!active())return;
  next.showBattle(match.units,ARENAS[(s.stage-1)%ARENAS.length][3]);
  if(mode==='event'||mode==='trial'){
   entry=structuredClone(s);
   const allowed=mode==='event'?M.eventEntry(entry):X.trialEntry(entry);
   if(day!==entry.daily.date){
    closeModal();refresh();toast('Начался новый день. Проверь условия боя.');return;
   }
   if(!allowed){
    closeModal();toast(mode==='event'?'Нет билетов события':'Нет попыток или маршрут завершён','error');return;
   }
  }
  preparing=null;closeModal();cancelTurns();battleDone=false;busy=false;selected=0;auto=false;
  battle=match;
  openScreen('battle',true);
  stage=next;next=null;stageHost=$('#battleCanvas');stage.pause=paused;stage.forceResize=true;stage.resize();
  buildLabels();renderBattle();
  // No turn can start until both the first render and the local write succeed.
  if(entry){
   writing=true;
   save(entry);
   Object.assign(s,entry);
  }
 }catch(err){
  if(screen==='battle'&&battle===match){
   cancelTurns();battle=null;openScreen(origin,true);
  }else if(!active())return;
  const reason=writing?'Не удалось сохранить вход. Проверь свободное место.':'Проверь соединение и повтори загрузку.';
  sound(writing?'fail':'network');
  const kept=mode==='event'?' Билет сохранён.':mode==='trial'?' Попытка сохранена.':'';
  modal('Не удалось открыть арену','<p role="alert">'+reason+kept+'</p><button class="btn primary full" data-act="battle" data-mode="'+mode+'">Повторить</button>',true);
  return;
 }finally{next?.dispose();if(preparing===token)preparing=null}
 scheduleTurn();
}
function buildLabels(){
 // Keep controls attached for the whole fight, even across a turn during a tap.
 const arena=ARENAS[(s.stage-1)%ARENAS.length];
 const mode=battle.mode==='arena'?'АРЕНА · БОТ':battle.mode==='event'?'СОБЫТИЕ · '+battle.event?.name:battle.mode==='trial'?'ИСПЫТАНИЕ · '+battle.trial?.name:'КАМПАНИЯ · 4×4';
 $('#battleTop').innerHTML=`<div class="battle-top-side">
  <button class="btn icon small" data-nav="home" aria-label="Выйти из боя">‹</button>
  <div><strong>${arena[0]}</strong><small>${mode}</small></div></div>
  <div class="turn-queue" role="group" aria-label="Очередь ходов"></div>
  <div class="round-label"><small class="muted">РАУНД</small><br><b></b></div>
  <div class="battle-top-side"><button class="btn small fast" data-act="speed"></button><button class="btn small auto" data-act="auto"></button></div>`;
 $('#battleLabels').innerHTML=battle.units.map(u=>'<button class="battle-label '+(u.side?'enemy':'')+(u.slot<2?' front':'')+'" id="label-'+u.id+'" data-act="target" data-id="'+u.id+'"></button>').join('');
 if(stage){stage.attachLabels(battle.units.map(u=>({id:u.id,el:$('#label-'+u.id)})));stage.onPick=chooseTarget;}
 else battle.units.forEach((u,i)=>{let e=$('#label-'+u.id);e.style.left=((i%4)*19+(u.side?25:6))+'%';e.style.top=(u.side?35:70)+'%'});
}
function labelUpdate(u){
 let el=$('#label-'+u.id);if(!el)return;let a=current(battle),skill=a&&selected!==null?selected==='burst'?{type:'aoe'}:selected==='guard'?{type:'guard'}:a.b.skills[selected]:null;let targets=skill&&a.side===0&&!busy?eligible(battle,a,skill):[];
 const advantage=targets.includes(u)&&u.side!==a?.side&&u.b.e.weak===a?.b.element;
 el.classList.toggle('weak-target',advantage);
 el.setAttribute('aria-label',u.b.name+' · '+u.hp+' из '+u.max+(advantage?' · уязвимость':''));
 el.classList.toggle('active',u.id===battle.turn);el.classList.toggle('target',targets.includes(u));let markup='<div class="name"><span style="color:'+u.b.e.color+'">'+u.b.e.icon+' '+u.b.name+'</span><span>'+u.level+'</span></div><div class="health"><i style="width:'+u.hp/u.max*100+'%"></i></div><div class="energy"><i style="width:'+u.energy+'%"></i></div><div class="status">'+(u.shield?'▣ '+u.shield+' ':'')+(u.stun?'ϟ СТАН ':'')+(u.break?'◇ '+u.break+'/2 ':'')+(u.burn?'✹ '+u.burn:'')+(u.haste?' ✣':'')+(!u.shield&&!u.stun&&!u.break&&!u.burn&&!u.haste?u.hp+' / '+u.max:'')+'</div>';if(el.dataset.markup!==markup){el.innerHTML=markup;el.dataset.markup=markup;}
}
function renderBattle(){
 if(!battle)return;const u=current(battle);let q=[battle.turn,...battle.queue].filter(Boolean).map(id=>getUnit(battle,id)).filter(x=>x.hp>0);
 const queue=$('#battleTop .turn-queue');
 const lead=(battle.firstSide+battle.round-1)%2;
 queue.title='При равной скорости команды чередуются. В этом раунде приоритет у '+(lead?'соперника':'твоего отряда')+'.';
 queue.innerHTML=q.slice(0,8).map((v,i)=>'<div title="'+v.b.name+'" class="turn-tile '+(v.side?'enemy':'')+(i===0?' current':'')+'">'+image(v.b)+'</div>').join('');
 $('#battleTop .round-label b').textContent=battle.round;
 $('#battleTop .fast').textContent=fast?'×2':'×1';
 const autoButton=$('#battleTop .auto');
 autoButton.classList.toggle('active',auto);
 autoButton.textContent=auto?'Авто ✓':'Авто';
 battle.units.forEach(labelUpdate);
 if(!u||battle.result!==null){$('#battleControls').innerHTML='<div class="battle-loading">Сражение завершено</div>';if(stage)stage.setActive(null,[]);hydrate($('#battleTop'));return;}
 let isPlayer=u.side===0;
 $('#battleControls').innerHTML=S.controls(s,u,selected,busy,battle.gauge[0]);
 let sk=isPlayer?selected==='burst'?{type:'aoe'}:u.b.skills[selected]:null;
 if(stage)stage.setActive(u.id,isPlayer&&!busy&&sk?eligible(battle,u,sk).map(x=>x.id):[]);
 let notice=busy?'<span class="accent">'+u.b.name+'</span> · '+(battle.messages.at(-1)?.split(' · ')[1]||'Действие'):isPlayer?'<span class="accent">'+(selected==='burst'?'Разлом':sk?.name||'Твой ход')+'</span> · '+(sk?.type?.includes('heal')?'Выбери союзника':'Выбери цель'):'<span style="color:#ffb29f">Ход противника</span>';
 $('#battleNotice').innerHTML='<div class="battle-notice">'+notice+'</div>';hydrate($('#battleTop'));hydrate($('#battleControls'));
}
function showEvents(events,base){
 const arena=$('#battleStage'),rows={};
 const {labels,hits}=battleFeedback(events);
 for(const ev of hits)stage?.burst(ev.id,eventColor(ev,base),ev.kind,ev);
 if(!labels.length)return;
 const counts={};
 for(const ev of labels)counts[ev.id]=(counts[ev.id]||0)+1;
 const narrow=arena.clientHeight<330;
 for(const ev of labels){
  const el=$('#label-'+ev.id);
  if(!el)continue;
  const n=document.createElement('span');
  const offset=rows[ev.id]??arena.querySelectorAll('.damage-float[data-unit="'+ev.id+'"]').length;
  rows[ev.id]=offset+1;
  n.className='damage-float '+ev.kind+(ev.crit?' critical':'')+(ev.weak?' weak-hit':'');
  n.dataset.unit=ev.id;
  const x=el.style.left||'50%',y=el.style.top||'50%';
  n.style.left='clamp(39px,'+x+',calc(100% - 39px))';
  // Enemy labels can touch the top notice in landscape. Put that group
  // below the health bar instead of letting it drift through the name.
  const below=narrow&&ev.id.startsWith('e');
  const lift=below ? 9+(offset%4)*17 : -(narrow?44:69)-(offset%4)*(narrow?17:23);
  n.style.top='clamp(12px,calc('+y+' + '+lift+'px),calc(100% - 21px))';
  if(counts[ev.id]>1||ev.kind!=='damage')n.classList.add('compact-hit');
  if(ev.kind!=='damage')n.style.color=eventColor(ev,base);
  n.textContent=eventText(ev);
  n.style.animationDuration=fast?'500ms':'900ms';
  arena.append(n);
  waitTurn(()=>n.remove(),fast?510:920);
 }
}
function chooseSkill(index){let u=current(battle);if(!u||busy||u.side!==0)return;if(index==='guard'){perform('guard',u.id);return;}if(index==='burst'){if(battle.gauge[0]<100)return;selected='burst';renderBattle();return;}index=Number(index);if(!validSkills(u).some(s=>s.index===index))return;selected=index;renderBattle();}
function chooseTarget(id){
 let u=current(battle);if(!u||u.side!==0||busy)return;
 let sk=selected==='burst'?{type:'aoe'}:u.b.skills[selected];if(!sk)return;
 let target=getUnit(battle,id);if(!eligible(battle,u,sk).includes(target)){toast('Эта цель недоступна','error');return;}
 perform(selected,id);
}
function scheduleTurn(){
 if(!battle||battleDone||screen!=='battle')return;if(battle.result!==null){finishBattle();return;}let u=current(battle);if(!u)return;
 if(u.side===1||auto){let seq=sequence;waitTurn(()=>{if(seq!==sequence||battleDone||busy||screen!=='battle'||(u.side===0&&!auto))return;let d=decide(battle);if(d)perform(d.skill.index,d.target.id)},(auto?170:350)/(fast?2:1));}
}
function perform(index,id){
 if(!battle||busy||battleDone||turns.paused||screen!=='battle')return;let u=current(battle),target=getUnit(battle,id);if(!u||!target)return;
 let skill=index==='guard'?{name:'Защита',cost:0,type:'guard'}:index==='burst'?{name:'Дикий разлом',cost:0,type:'aoe'}:u.b.skills[index];if(!skill)return;
 if(index!=='guard'&&(!eligible(battle,u,skill).includes(target)||u.energy<skill.cost||u.level<(skill.unlock||1)))return;
 busy=true;let seq=sequence;renderBattle();const arena=$('#battleStage');arena.style.setProperty('--impact',u.b.e.color);arena.classList.remove('acting','ultimate');void arena.offsetWidth;arena.classList.add('acting');if(index==='burst'||skill.cost>=72)arena.classList.add('ultimate');$('#battleNotice').innerHTML='<div class="battle-notice"><span class="accent">'+u.b.name+'</span> · '+skill.name+'</div>';sound('cast');let speed=fast?2:1,ms=stage?.act(u.id,target.id,skill,index,speed)||850/speed;
 if(index===3||index==='burst'){
   let banner=document.createElement('div');banner.className='finish-cut';banner.innerHTML=image(u.b)+'<div><small>'+u.b.e.icon+' '+u.b.name+'</small><strong>'+skill.name+'</strong></div>';arena.append(banner);hydrate(banner);banner.style.animationDuration=ms*.49+'ms';waitTurn(()=>banner.remove(),ms*.5);
 }
 waitTurn(()=>{
  if(seq!==sequence||screen!=='battle')return;let res=action(battle,index,id);if(!res){busy=false;renderBattle();scheduleTurn();return;}
  showEvents(res.events,u.b.e.color);
  battle.units.forEach(labelUpdate);
  for(const cue of impactCues(res))sound(cue);
  waitTurn(()=>{if(seq!==sequence||screen!=='battle')return;advance(battle);showEvents(battle.turnEvents,'#fff');if(battle.keeperTrigger){battle.keeperTrigger=false;let k=X.KEEPERS.find(g=>g.id===battle.keeper);toast(k.name+' · '+k.skill);sound('reward');}$('#battleStage').classList.remove('acting','ultimate');busy=false;selected=0;renderBattle();scheduleTurn();},ms*.55);
 },ms*.47);
}
function finishBattle(){
 if(battleDone||!battle)return;battleDone=true;busy=true;const won=battle.result===true,mode=battle.mode,r=settle(s,won,mode,battle.round);saveNow();sound(won?'win':'loss');let heading=won?'ПОБЕДА!':'ПОРАЖЕНИЕ';if(stage&&won){stage.models.filter(m=>m.u.side===0&&m.u.hp>0).forEach(m=>{m.pose='victory';m.start=performance.now();m.duration=1650})}
 const step=journey(s).stage;
 const nextStep=step>0?'<button class="btn primary full" data-act="journey">Дальше · '+(step===1?'сундук':'улучшение')+'</button>':'';
 const text='<div class="result-pane" style="text-align:center;margin:15px 0">'+S.icon(won?4:5)+
  '<div class="result-win '+(!won?'result-lose':'')+'">'+heading+'</div><p>'+(won?'Твой отряд завоевал арену.':'Улучши отряд и попробуй снова.')+'</p>'+
  '<div style="display:flex;justify-content:center;margin:16px 0">'+rewardHTML(r)+'</div></div>'+Fest.results(s)+
  '<div class="stack"><div class="result-stat"><span>Раунды</span><b>'+battle.round+'</b></div>'+
  '<div class="result-stat"><span>'+(mode==='event'?'Очки события':'Трофеи')+'</span><b>'+(mode==='arena'?(won?38:-12):mode==='event'?(won?35:10):0)+'</b></div>'+
  nextStep+'<button class="btn full'+(nextStep?'':' primary')+'" data-act="battle" data-mode="'+mode+'">Следующий бой</button>'+
  '<button class="btn full" data-act="backHome">В город</button></div>';
 const seq=sequence;waitTurn(()=>{if(seq===sequence&&screen==='battle')modal(won?'Награды получены':'Результат боя',text,true)},won?(fast?535:882):345);
}
function retreat(nav){if(battle&&!battleDone)M.forfeit(s,battle.mode,battle.round);battleDone=true;cancelTurns();battle=null;closeModal();saveNow();openScreen(nav||'home',true);}
function importSave(file){if(!file)return;file.text().then(text=>{try{let x=JSON.parse(text);let valid=[1,2,3].includes(x.version)&&Array.isArray(x.team)&&x.team.length===4&&new Set(x.team.map(Number)).size===4&&x.team.every(id=>knownBeastId(id)&&x.owned?.[id])&&['gold','gems','essence','xp','trophies','wins','battles','stage'].every(k=>Number.isSafeInteger(x[k])&&x[k]>=0)&&Object.entries(x.owned).every(([id,o])=>knownBeastId(id)&&o.level>=1&&o.level<=15&&Array.isArray(o.ranks)&&o.ranks.length===4&&o.ranks.every(r=>Number.isInteger(r)&&r>=1&&r<=5))&&x.daily?.counters&&x.season&&Array.isArray(x.receipts);if(!valid)throw Error('Некорректный файл');s=M.normalizeState(x);saveNow();closeModal();openScreen('home',true);toast('Сохранение восстановлено');}catch(e){toast('Некорректный файл сохранения','error')}})}
document.addEventListener('change',e=>{if(e.target.id==='storeSection'){storeSection=e.target.value;renderShop()}else if(e.target.id==='importInput')importSave(e.target.files[0]);});
async function handleMeta(el){
 if(el.disabled)return;let a=el.dataset.meta,id=el.dataset.id,num=Number(id),slot=Number(el.dataset.slot),tier=Number(el.dataset.tier),delta=Number(el.dataset.delta)||0,ok=false;
 function done(message='Готово',cue='reward'){const catalog=$('.shop-catalog');refresh();if(catalog)showCatalog(shopTab);toast(message);sound(cue);}
 function fail(text='Недостаточно ресурсов или награда недоступна'){toast(text,'error');}
 switch(a){
  case 'wallet':modal('Кошелёк и карточки',UI.walletView(s));break;
  case 'ledger':modal('Журнал операций',UI.ledgerView(s));break;
  case 'progressTab':if(id==='pass'||id==='quests'){closeModal();openScreen(id);}else{progressTab=id;progressPage=0;closeModal();openScreen('progress');}break;
  case 'progressPage':progressPage=Math.max(0,progressPage+delta);renderProgress();break;
  case 'questsTab':questsTab=id;renderQuests();break;
  case 'shopTab':showCatalog(id);break;
  case 'shopJump':closeModal();openScreen('shop');showCatalog(id);break;
  case 'passPage2':passPage=Math.max(0,Math.min(7,passPage+delta));renderPass();break;
  case 'eventPage':eventPage=Math.max(0,Math.min(1,eventPage+delta));renderEvents();break;
  case 'forgePage':forgePage=Math.max(0,forgePage+delta);renderForge();break;
  case 'beastTab':showDetail(detailId,id);break;
  case 'beastLevel':if(M.upgrade(s,num)){done('Уровень зверька повышен');showDetail(num,'level');$('.modal')?.classList.add('evolved');accent($('.level-panel'),'level');}else fail();break;
  case 'ascend2':if(M.ascend(s,num)){done('Получена новая звезда');showDetail(num,'level');}else fail();break;
  case 'skillRank':if(M.upgradeSkill(s,num,Number(el.dataset.skill))){done('Навык улучшен');showDetail(num,'skills');}else fail();break;
  case 'talent':if(M.selectTalent(s,num,tier,Number(el.dataset.choice))){done('Талант освоен');showDetail(num,'talents');}else fail();break;
  case 'talentReset':if(M.resetTalent(s,num,tier)){done('Талант сброшен');showDetail(num,'talents');}else fail();break;
  case 'socket':if(M.unlockSocket(s,num,slot)){done('Гнездо открыто');showDetail(num,'runes');}else fail();break;
  case 'runePicker':modal('Выбрать сигил',UI.runePicker(s,num,slot));hydrate($('#modalRoot'));break;
  case 'equipRune':if(M.equipRune(s,num,slot,el.dataset.rune)){done('Сигил экипирован','crystal');showDetail(num,'runes');}else fail();break;
  case 'unequip':if(M.unequipRune(s,num,slot)){done('Сигил снят');showDetail(num,'runes');}else fail();break;
  case 'craft':{let r=M.craftRune(s,el.dataset.kind,$('#runeStat')?.value&&el.dataset.kind==='focused'?$('#runeStat').value:null);if(r){done('Сигил выкован','crystal');modal('Новый сигил','<div class="mx-loot-preview" style="--rare:'+RARITIES[r.rarity].color+'"><div class="mx-rune-icon">'+M.RUNE_STATS[r.stat].icon+'</div><h3>'+UI.runeText(r)+'</h3><p>'+RARITIES[r.rarity].name+' · Уровень '+r.level+'</p></div><button class="btn full primary" data-act="close">В инвентарь</button>',true);}else fail();break;}
  case 'runeUpgrade':if(M.upgradeRune(s,id))done('Сигил усилен','crystal');else fail();break;
  case 'runeSalvage':modal('Разобрать сигил?','<p>Сигил будет уничтожен, часть пыли возвращена.</p><div class="stack"><button class="btn warn full" data-meta="salvageConfirm" data-id="'+id+'">Разобрать</button><button class="btn full" data-act="close">Отмена</button></div>',true);break;
  case 'salvageConfirm':if(M.salvageRune(s,id)){closeModal();done('Сигил разобран');}else fail();break;
  case 'roadClaim':if(M.claimRoad(s,num))done('Награда дороги получена');else fail();break;
  case 'accountClaim':if(M.claimAccount(s,num))done('Награда уровня получена');else fail();break;
  case 'claimRoadAll':{let n=0;if(id==='road')M.ROAD.forEach(x=>{if(M.claimRoad(s,x.at))n++;});else M.ACCOUNT_ROAD.forEach(x=>{if(M.claimAccount(s,x.level))n++;});if(n)done('Получено наград: '+n);else fail('Пока нет доступных наград');break;}
  case 'collectionClaim':if(M.claimCollection(s,id,Number(el.dataset.level)))done('Награда коллекции получена');else fail();break;
  case 'mailClaim':if(M.mailbox(s,id))done('Содержимое письма получено');else fail();break;
  case 'login':if(M.daily(s))done('Ежедневный подарок получен');else fail('Подарок уже получен');break;
  case 'questClaim':{let kind=el.dataset.kind;ok=kind==='daily'?M.quest(s,id):kind==='weekly'?M.claimWeekly(s,id):M.claimAchievement(s,id);if(ok)done('Награда получена');else fail();break;}
  case 'questAll':{let n=M.claimAllQuests(s);for(let q of M.ACHIEVEMENTS)if(M.claimAchievement(s,q.id))n++;if(n)done('Получено наград: '+n);else fail('Нет готовых наград');break;}
  case 'passActivate':modal(tier===2?'Алмазный пропуск':'Золотой пропуск',Fest.upgradeInfo(s,tier,bridge),true);break;
  case 'passConfirm':
   M.syncCalendar(s);
   if(s.season.id!==el.dataset.season||M.passPrice(s,tier)!==+el.dataset.price){
    closeModal();refresh();fail('Изменились условия сезона. Проверь цену.');break;
   }
   if(!bridge.pending.size&&M.activatePass(s,tier)){passPage=Fest.passPage(s);closeModal();done('Пропуск активирован');}else fail();break;
  case 'restorePurchases':try{
   el.disabled=true;
   const n=await bridge.restore(s);
   done(n?'Восстановлено покупок · '+n:'Новых покупок нет');
  }catch{refresh();fail('Проверь подключение и повтори восстановление');}finally{el.disabled=false;}break;
  case 'passClaim':if(M.claimPass(s,Number(el.dataset.level),tier)){refresh();prize('Уровень '+el.dataset.level,M.seasonReward(Number(el.dataset.level),tier,s.season.table));}else fail();break;
  case 'passAll':{const loot={};for(let level=1;level<=M.PASS_LEVELS;level++)for(let t=0;t<=s.season.tier;t++)if(M.claimPass(s,level,t))X.mergeRewards(loot,M.seasonReward(level,t,s.season.table));if(Object.keys(loot).length){refresh();prize('Награды сезона',loot);}else fail('Нет доступных наград');break;}
  case 'passBonus':{const loot=M.claimPassBonus(s);if(loot){refresh();prize('Бонус сезона',loot);}else fail();break;}
  case 'eventFight':startBattle('event');break;
  case 'buyTickets':if(M.buyTickets(s))done('3 билета добавлены');else fail();break;
  case 'eventFeatured':if(M.buyFeatured(s))done('Эксклюзив события получен');else fail();break;
  case 'eventClaim':if(M.claimEvent(s,num))done('Награда события получена');else fail();break;
  case 'freeChest':if(M.freeChest(s)){
   done('Сундук в хранилище');
   accent($('#home .coffer:nth-child('+s.chests.length+')')||$('#home .all-chests'),'gift');
  }else fail('Подарок уже получен');break;
  case 'chestDialog':{const d=UI.chestDialog(s,id);modal(d.head,d.body,true);break;}
  case 'startChest':if(M.startChest(s,id)){closeModal();done('Таймер открытия запущен');}else fail('Уже открывается другой сундук');break;
  case 'speedChest':if(M.speedChest(s,id,el.dataset.method)){refresh();sound('reward');const d=UI.chestDialog(s,id);modal(d.head,d.body,true);}else fail();break;
  case 'openChest':{let r=M.openChest(s,id);if(r){refresh();sound('wood');showLoot(r);}else fail('Сундук ещё закрыт');break;}
  case 'startReserve':if(M.startReserve(s))done('Мастерская открывает сундуки');else fail('Проверь резерв');break;
  case 'claimReserve':{
   const r=M.claimReserve(s,id);
   if(r){refresh();sound('wood');showLoot(r);}else fail('Проверь очередь мастерской');
   break;
  }
  case 'reserve':if(M.moveReserve(s,id))done('Сундук перенесён');else fail();break;
  case 'capsule':{let r=M.chest(s,el.dataset.kind);if(r){refresh();chestModal(r);}else fail();break;}
  case 'dailyBeast':if(M.buyOffer(s,num)){done('Предложение получено');showDetail(num,'level');}else fail();break;
  case 'marketBuy':if(M.buyMarket(s,id))done('Покупка за игровую валюту выполнена');else fail();break;
  case 'vipActivate':modal('Клуб укротителей','<p>30 календарных дней. Внутриигровая покупка за кристаллы, без автоматического списания и без подписки на реальные деньги.</p><button class="btn warn full" data-meta="vipConfirm" '+(s.gems<450?'disabled':'')+'>Активировать · ◆ 450</button>',true);break;
  case 'vipConfirm':if(M.activateVip(s)){closeModal();done('Клуб активирован');}else fail();break;
  case 'vipDaily':if(M.vipDaily(s))done('Подарок клуба получен');else fail();break;
  case 'product':{productDialog(id);break;}
  case 'purchaseSku':try{el.disabled=true;if(await bridge.purchase(s,id)){if(id===Star.STYLE_SKU&&screen==='sky')Star.equip(s,skyId,'eclipse');closeModal();done('Покупка подтверждена');}else fail('Покупка не подтверждена');}catch(e){fail(e.message)}finally{el.disabled=false}break;
  case 'rewarded':try{el.disabled=true;if(await bridge.rewarded(s,id))done('Рекламная награда получена');else fail('Просмотр не завершён или исчерпан лимит');}catch(e){fail(e.message)}finally{el.disabled=false}break;
 }
}
async function handleSystem(el){
 let a=el.dataset.system,id=el.dataset.id,num=Number(id),slot=Number(el.dataset.slot),paid=el.dataset.tier==='1',delta=Number(el.dataset.delta)||0,ok=false;
 function finished(msg){saveNow();refresh();toast(msg||'Готово');sound('reward');}function fail(){toast('Недостаточно ресурсов или действие недоступно','error');}
 switch(a){
 case 'keeperSelect':keeperSelected=id;renderV3('keeper');return;
 case 'keeperEquip':ok=X.assignKeeper(s,id);break;
 case 'keeperUpgrade':ok=X.upgradeKeeper(s,id);break;
 case 'keeperUnlock':ok=X.unlockKeeper(s,id);break;
 case 'keeperSkill':ok=X.skillKeeper(s,id,slot);break;
 case 'keeperReset':ok=X.resetKeeper(s,id);break;
 case 'visit':visit(id);return;
 case 'sanctuaryTab':valleyDialog(id);return;
 case 'building':ok=X.improveBuilding(s,id);break;
 case 'donate':ok=X.donate(s,id);break;
 case 'expPick':modal('Выбрать зверька',V.expeditionPicker(s,id));return;
 case 'expSend':ok=X.depart(s,el.dataset.route,num);if(ok)closeModal();break;
 case 'expClaim':ok=X.claimExpedition(s,id);break;
 case 'expRush':ok=X.rushExpedition(s,id);break;
 case 'trialBattle':startBattle('trial');return;
 case 'trialMore':ok=X.moreTrials(s);break;
 case 'trialClaim':ok=X.claimTrial(s,num);break;
 case 'eventPassClaim':ok=X.claimEventPass(s,num,paid);break;
 case 'eventPassBuy':modal('Пропуск Кубка','<p>Открывает платную дорожку на текущую неделю. Награды за пройденные этапы доступны сразу.</p><button class="btn warn full" data-system="eventPassConfirm" data-event="'+M.eventInfo().id+'">Активировать · ◆ 220</button>',true);return;
 case 'eventPassConfirm':
  if(el.dataset.event!==M.eventInfo().id){closeModal();refresh();toast('Началась новая неделя. Проверь условия Кубка.');return;}
  ok=!bridge.pending.size&&X.activateEventPass(s);if(ok)closeModal();break;
 case 'eventPassPage':eventPassPage=Math.max(0,Math.min(2,eventPassPage+delta));renderV3('eventpass');return;
 case 'fundClaim':ok=X.claimFund(s,num,paid);break;
 case 'fundBuy':modal('Фонд развития','<p>Постоянный доступ к дополнительным наградам за уровни аккаунта. Разовая покупка за игровую валюту.</p><button class="btn warn full" data-system="fundConfirm">Активировать · ◆ 800</button>',true);return;
 case 'fundConfirm':ok=!bridge.pending.size&&X.activateFund(s);if(ok)closeModal();break;
 case 'fundPage':fundPage=Math.max(0,Math.min(3,fundPage+delta));renderV3('fund');return;
 case 'extraOffer':ok=X.buyExtra(s,id);break;
 case 'choiceDialog':choicePage=0;modal('Контракт выбора',V.choiceView(s,num,choicePage));return;
 case 'choicePage':choicePage=Math.max(0,choicePage+delta);modal('Контракт выбора',V.choiceView(s,Number(el.dataset.index),choicePage));return;
 case 'chooseBeast':ok=X.chooseBeast(s,Number(el.dataset.index),num);if(ok)closeModal();break;
 case 'product':{productDialog(id);return;}
 default:return;
 }
 if(ok){
  finished();
  if(screen==='sanctuary'){
   if(modalType==='place')visit(visitId);
   else if(modalType==='valley'||a==='expSend')valleyDialog(sanctuaryTab);
   if(a==='building')accent($('.visit .mx-card')||$('.valley-dialog [data-system=building][data-id="'+id+'"]')?.closest('.mx-card'),'level');
   if(a==='expSend')accent($$('.valley-dialog .exp-running').at(-1),'depart');
  }
 }else fail();
}
document.addEventListener('click',async e=>{
 if(paused||document.hidden)return;
 let v=e.target.closest('[data-system]');if(v){if(!v.disabled){sound();await handleSystem(v);}return;}let m=e.target.closest('[data-meta]');if(m){if(!m.disabled){sound();await handleMeta(m);}return;}let nav=e.target.closest('[data-nav]'),el=e.target.closest('[data-act]');if(nav&&(!el||nav===el||el.dataset.act==='shade')){if(battleDone&&screen==='battle'){cancelTurns();battle=null;closeModal();openScreen(nav.dataset.nav,true)}else{closeModal();openScreen(nav.dataset.nav)}sound();return;}
 if(!el)return;if(el.disabled)return;
 let a=el.dataset.act,id=el.dataset.id; if(a==='shade'&&e.target!==el)return;
 if(a==='shade'||a==='close'){sound('close');if(screen==='battle'&&battleDone){retreat('home')}else closeModal();return;}
 if((a==='auto'||a==='speed')&&battleDone)return;
 if(a!=='sound'&&a!=='demo')sound();
 switch(a){
 case 'journey':showPath();break;
 case 'cityFriends':
 case 'cityMore':{
  const more=a==='cityMore';
  modal(more?'Ещё в городе':'С друзьями','<div class="stack">'+
   (more?'<button class="btn line full" data-nav="quests">Задания</button>'+
   '<button class="btn line full" data-nav="pass">Сезонный пропуск</button>':'')+
   '<a class="btn line full" href="./duel.html?play=invite">Пригласить в дуэль</a>'+
   '<a class="btn line full" href="./duel.html?play=profile&cup=1">Командный кубок</a>'+
   '<a class="btn line full" href="./duel.html?play=profile">Профиль и друзья</a>'+
   (more?'<a class="btn primary full" href="./duel.html">Сразу в дуэль</a>':'')+'</div>',true);break;
 }
 case 'firstGift':
 case 'firstBox':{
  if(a==='firstGift'&&journey(s).gift&&M.freeChest(s))refresh();
  const c=journey(s).chest;
  if(c){const d=UI.chestDialog(s,c.id);modal(d.head,d.body,true);}
  else showPath();
  break;
 }
 case 'firstLevel':{
  const {hero}=journey(s);
  if(hero!=null)showDetail(hero,'level');else showPath();
  break;
 }
 case 'skipReveal':
  el.closest('.loot-modal').classList.add('revealed');
  el.dataset.act='close';el.textContent='Готово';break;
 case 'seasonHelp':modal('Опыт сезона',Fest.seasonHelp(s),true);break;
 case 'retrySky':renderSky();break;
 case 'offline':{
  el.disabled=true;el.textContent='Подготовка…';
  try{
   await cacheEverything((done,total)=>el.textContent='Загружено '+done+' / '+total);
   el.textContent='Игра доступна офлайн';toast('Игра доступна офлайн');
  }catch{el.disabled=false;el.textContent='Продолжить загрузку';toast('Проверь соединение и свободное место','error','network')}
  break;
 }
 case 'battle':startBattle(el.dataset.mode);break;
 case 'backHome':retreat('home');break;
 case 'retreat':retreat(el.dataset.navto);break;
 case 'detail':showDetail(Number(id));break;
 case 'node':$('.mx-detail-stack').innerHTML=S.talentWheel(s,getBeast(detailId),Number(id));break;
 case 'inspectModel':inspectModel();break;
 case 'preview':{
   let idx=Number(el.dataset.skill),b=getBeast(detailId);detailStage?.preview(idx);
   $$('.show-moves button').forEach(x=>x.classList.toggle('viewing',Number(x.dataset.skill)===idx));$('.try-move').textContent=b.skills[idx].name+' · '+b.skills[idx].cost+' ⚡';break;}
 case 'speed':fast=!fast;renderBattle();break;
 case 'partyStyle':liveParty=!liveParty;renderTeam();break;
 case 'strategy':modal('Тактика',`<p>Защитник принимает урон, поддержка лечит, контроль мешает сопернику, а штурмовик наносит высокий урон.</p>
   <div class="row">${s.team.map(i=>iconRow(getBeast(i))).join('')}</div>
   <p>Атакуй слабость противника, чтобы быстрее зарядить Дикий разлом.</p>`,true);break;
 case 'bookPage':{
  const dir=Math.sign(+id-bookPage);
  bookPage=+id;renderCollection();turnPage(dir);break;
 }
 case 'bookFilters':modal('Коллекция',S.collectionFilters(filter,element,roleFilter),true);break;
 case 'applyFilters':
  filter=$('#ownedFilter').value;roleFilter=$('#roleFilter').value;element=$('#elementFilter').value;
  closeModal();renderCollection(true);turnPage(1);break;
 case 'clearFilters':roleFilter=filter=element='all';closeModal();renderCollection(true);turnPage(1);break;
 case 'viewLot':{
  if(id==='daily_sakura'&&!M.marketStock(s,M.MARKETS.find(item=>item.id===id))){openScreen('vault');break}
  const offer=Fest.marketOffer(s,id);
  if(offer){
   modal(offer.head,offer.body,true);
   if(offer.insufficient)sound('fail');
  }
  break;
 }
 case 'confirmLot':{
  if(!el.isConnected||bridge.pending.size)break;
  const item=M.MARKETS.find(item=>item.id===id&&item.tab==='daily');
  if(item&&M.buyMarket(s,id)){
   closeModal();refresh();
   prize(item.name,item.bundle,id==='daily_sakura'?'<button class="btn line" data-nav="vault">В хранилище</button>':'');
   shimmer($('.prize-show'));
   accent($('.prize-show .crest'),'order');
  }else toast('Недостаточно ресурсов или предложение закончилось','error');
  break;
 }
 case 'swap':swapModal(Number(el.dataset.slot));break;
 case 'equip':if(s.extra.expeditions.some(e=>e.beast===Number(id)))toast('Зверёк находится в экспедиции','error');else swapModal(null,Number(id));break;
 case 'chooseSwap':if(!s.owned[id]||!getBeast(id)||s.team.includes(Number(id)))break;if(s.extra.expeditions.some(e=>e.beast===Number(id))){toast('Зверёк в экспедиции','error');break;}s.team[Number(el.dataset.slot)]=Number(id);closeModal();refresh();
  accent(screen==='team'?$$('#team .party-slot')[Number(el.dataset.slot)]:$('#collection .book-party'),'member');
  toast('Отряд обновлён');break;
 case 'equipSlot':s.team[Number(el.dataset.slot)]=Number(el.dataset.new);closeModal();refresh();
  accent(screen==='team'?$$('#team .party-slot')[Number(el.dataset.slot)]:$('#collection .book-party'),'member');
  toast('Отряд обновлён');break;
 case 'levelup':if(upgrade(s,Number(id))){refresh();showDetail(Number(id));toast('Зверёк улучшен!')}else toast('Недостаточно ресурсов','error');break;
 case 'ascend':if(ascend(s,Number(id))){refresh();showDetail(Number(id));toast('Зверёк получил новую звезду!')}break;
 case 'skillup':if(upgradeSkill(s,Number(id),Number(el.dataset.skill))){refresh();showDetail(Number(id));toast('Навык улучшен!')}else toast('Недостаточно ресурсов','error');break;
 case 'chest':{let r=chest(s,el.dataset.kind);if(r){refresh();chestModal(r)}else toast('Недостаточно ресурсов','error');break;}
 case 'exchange':{let c=id==='gold'?55:40;if(pay(s,{gems:c})){reward(s,id==='gold'?{gold:1000}:{essence:30});refresh();toast('Ресурсы получены')}break;}
 case 'daily':if(daily(s)){refresh();toast('Ежедневный подарок получен');sound('reward')}break;
 case 'achievement':if(claimAchievement(s,id)){refresh();toast('Достижение получено');sound('reward')}break;
 case 'buyOffer':if(buyOffer(s,Number(id))){refresh();toast('Зверёк получен');sound('reward')}break;
 case 'weekly':if(claimWeekly(s,id)){refresh();toast('Недельная награда получена');sound('reward')}break;
 case 'quest':if(quest(s,id)){refresh();toast('Награда получена');sound('reward')}break;
 case 'claimPass':if(claimPass(s,Number(el.dataset.level),el.dataset.premium==='1')){refresh();toast('Награда получена');sound('reward')}break;
 case 'passPage':passPage=Math.max(0,Math.min(4,passPage+Number(el.dataset.delta)));renderPass();break;
 case 'ad':try{el.disabled=true;if(await bridge.rewarded(s)){refresh();toast('Награда получена')}else toast('Просмотр не завершён','error')}catch(err){toast(err.message,'error')}finally{el.disabled=false}break;
 case 'purchase':try{el.disabled=true;if(await bridge.purchase(s,id)){refresh();toast('Покупка подтверждена')}else toast('Покупка не подтверждена','error')}catch(err){toast(err.message,'error')}finally{el.disabled=false}break;
 case 'battleSkill':chooseSkill(el.dataset.skill);break;
 case 'target':chooseTarget(id);break;
 case 'auto':auto=!auto;renderBattle();scheduleTurn();break;
 case 'diary':{
  const log=Diary.read();
  modal('Дневник экономики','<div class="stack"><p>28 дней UTC только на этом устройстве. При сохранении записываются дни, бои, уровни и номера героев, сезон, сундуки и остатки валют. Автоматической отправки нет. При смене профиля удалите дневник.</p>'+(log?
   '<p>Дней с записями — '+log.days.length+'</p><button class="btn line" data-act="diaryExport">Скачать JSON</button><button class="btn line" data-act="diaryStop">Остановить и удалить</button>':
   '<button class="btn line" data-act="diaryStart">Согласен, начать запись</button>')+'</div>');
  break;
 }
 case 'diaryStart':case 'diaryStop':
  if(Diary.toggle(s,a==='diaryStart'))settings();else toast('Хранилище недоступно','error');
  break;
 case 'diaryExport':{
  const log=Diary.read();if(!log)break;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(log)],{type:'application/json'}));
  a.download='economy.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);break;
 }
 case 'settings':settings();break;
 case 'graphics':s.settings.quality=['auto','low','balanced','high'].includes(el.dataset.quality)?el.dataset.quality:'auto';saveNow();if(screen==='home')renderHome();settings();break;
 case 'monitor':s.settings.monitor=!s.settings.monitor;saveNow();if(screen==='home')renderHome();settings();break;
 case 'music':
  s.settings.music=!musicOn(s.settings);
  if(s.settings.music&&!s.settings.musicVolume)s.settings.musicVolume=32;
  updateSoundPanel();saveNow();break;
 case 'sound':
  s.settings.sound=!s.settings.sound;
  if(s.settings.sound&&!s.settings.volume)s.settings.volume=65;
  updateSoundPanel();saveNow();sound();break;
 case 'demo':
  sound(id);
  for(const button of $$('.audio-panel [data-act=demo]'))button.classList.toggle('heard',button===el);
  break;
 case 'export':{let url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='beastbreak-save.json';a.click();URL.revokeObjectURL(url);toast('Резервная копия создана');break;}
 case 'import':$('#importInput')?.click();break;
 case 'resetConfirm':modal('Сбросить прогресс?','<p>Все локальные ресурсы, зверьки и достижения будут удалены.</p><div class="stack"><button class="btn warn full" data-act="reset">Удалить прогресс</button><button class="btn full" data-act="close">Отмена</button></div>',true);break;
 case 'reset':s=defaults();saveNow();closeModal();openScreen('home',true);toast('Прогресс сброшен');break;
 default:starAction(a,el);
 }
});
$('#profileBtn').addEventListener('click',()=>{if(screen!=='battle'&&!paused){sound();profile();}});
$('#settingsBtn').addEventListener('click',()=>{if(screen!=='battle'&&!paused){sound();settings();}});
document.addEventListener('keydown',e=>{if(paused||document.hidden)return;if(e.key==='Escape'){if($('.training-room[open]'))return;if(screen==='battle'&&battleDone)retreat('home');else if($('#modalRoot').children.length)closeModal();else if(screen==='battle'&&!battleDone)openScreen('home');}if(screen==='battle'&&!$('#modalRoot').children.length&&['1','2','3','4'].includes(e.key))chooseSkill(Number(e.key)-1)});

let lastChestReady=new Set();
setInterval(()=>{let now=Date.now();
if(s.daily.date!==dateKey(now)&&screen!=='battle'&&!$('#modalRoot').children.length)refresh();
for(let el of $$('[data-meta-countdown]')){let end=Number(el.dataset.metaCountdown),sec=Math.max(0,Math.ceil((end-now)/1000));el.textContent=sec>=86400?Math.floor(sec/86400)+' д '+Math.floor(sec%86400/3600)+' ч':sec>=3600?Math.floor(sec/3600)+':'+String(Math.floor(sec%3600/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0'):Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');}
const waiting=$('.mx-loot-preview [data-meta-countdown]');
if(waiting&&Number(waiting.dataset.metaCountdown)<=now){
 const d=UI.chestDialog(s,waiting.closest('[data-box]').dataset.box);
 modal(d.head,d.body,true);
}
const progress=screen==='vault'&&$('.workshop progress');
if(progress)progress.value=Math.max(0,now-Number(progress.dataset.workStart));
if(s.reserveRun&&s.reserveRun.readyAt<=now){
 if(screen==='vault'&&$('.workshop[data-ready="false"]'))renderVault();
 if(screen==='home')$('.all-chests')?.classList.add('stock-ready');
}
for(const id of lastChestReady)if(!s.chests.some(c=>c.id===id))lastChestReady.delete(id);
let freshlyReady=s.chests.filter(c=>c.readyAt&&c.readyAt<=now&&!lastChestReady.has(c.id));freshlyReady.forEach(c=>lastChestReady.add(c.id));if(freshlyReady.length){wallet();if(screen==='vault'&&!$('#modalRoot').children.length)renderVault();else if(screen==='home'&&!$('#modalRoot').children.length){renderHome();}}
if(screen==='sanctuary'){
 const ready=s.extra.expeditions.filter(e=>e.end<=now).length;
 if(ready!==Number($('.departure')?.dataset.ready))renderV3('sanctuary');
 if(modalType==='valley'&&sanctuaryTab==='exp'&&ready!==$$('.exp-running [data-system="expClaim"]').length)valleyDialog('exp');
}
},1000);
// Returning via the browser's back/forward cache must not restore a stale guide.
window.addEventListener('pageshow',e=>{
 if(e.persisted&&screen==='home'){
  s=load();wallet();renderHome();
 }
});
saveNow();openScreen('home',true);
if(location.hash==='#first-steps'){
 history.replaceState(null,'',location.pathname+location.search);
 showPath();
}
connect({pause:resumeGame,back(){
 if($('.training-room[open]'))$('.training-room').close();
 else if(screen==='battle'&&battleDone)retreat('home');
 else if($('#modalRoot').children.length)closeModal();
 else if(screen!=='home')openScreen('home');
 else return false;
 return true;
}});

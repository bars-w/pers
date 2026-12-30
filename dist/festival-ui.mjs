import * as Star from './starlight.mjs';
import * as M from './meta.mjs';
import { ROSTER, getBeast, RARITIES } from './data.mjs';
import { resource, icon } from './sakura.mjs';
import { currencies, price } from './reward-ui.mjs';

const timer = end => `<span data-meta-countdown="${end}">${Math.max(1,Math.ceil((end-Date.now())/3600000))} ч</span>`;
const face = id => `<img alt="" src="./art/faces/${id}.webp">`;
const disabled = test => test ? ' disabled' : '';
const sparks = '<i class="streak"></i><i class="streak second"></i>';
const tierNames = ['Основной','Золотой','Алмазный'];
const opened = (s, n, tier) => s.season[M.passKey(tier)].includes(n);
const reached = (s, n) => s.season.xp >= M.passThreshold(n);
const pct = (x, max) => Math.min(100, Math.round(x/max*100));
export const meter = (x, max) => `<div class="star-meter"><i style="width:${pct(x,max)}%"></i></div>`;
const mark = (loot,n) => {
  if(loot.chests)return `<i class="crest ${Object.keys(loot.chests)[0]}"></i>`;
  if(loot.choice)return icon(13);
  if(loot.runes)return icon(5,'extra');
  if(loot.wildcards||loot.cards)return icon(13);
  if(loot.shards)return icon(12);
  return resource(Object.keys(loot)[0]);
};
function prizeButton(act,n,loot,done,ready,label,custom=''){
  return `<button class="star-stop ${done?'got':ready?'hot':''}" data-act="${act}" data-n="${n}" aria-label="${label} · ${n}${ready?' · забрать':''}">
    <span>${done?'✓':custom||mark(loot,n)}</span><b>${n}</b></button>`;
}
export function cityLink(s) {
  const id=Star.focusHero(s), row=Star.hero(s,id), next=Star.BONDS.find(n=>n>row.bond);
  const ready=Star.readyBonds(s,id).length || Star.unclaimed(s).length;
  return `<button data-act="sky" data-tab="${ready&&!Star.readyBonds(s,id).length?'week':'hero'}" class="sky-link" aria-label="Созвездия · Путь героя и награды недели">
    <i>✦</i><b>Созвездия</b><small>${ready?'Забрать':next?row.bond+' / '+next:'★ '+s.sky.tour.stars}</small>
    ${ready?'<i class="ruby"></i>':''}</button>`;
}
export function skyView(s,id,style,tab) {
  const b=getBeast(id),h=Star.hero(s,id), q=s.sky.tour;
  const next=Star.BONDS.find(n=>n>h.bond),ready=Star.readyBonds(s,id);
  const locked=!s.owned[id],selected=!locked&&h.style===style,owned=Star.hasStyle(s,id,style);
  const stars=Star.unclaimed(s).length;
  const picks=Object.entries(Star.STYLES).map(([k,item])=>
    `<button data-act="tryStyle" data-id="${k}" aria-pressed="${style===k}" style="--jewel:${item.color}"><i></i>${item.name}${!locked&&h.style===k?' ✓':''}</button>`).join('');
  const equip=locked?'Как получить':selected?'Надето':owned?'Надеть':style==='jade'?(h.bond<75?'Нужно 75 очков':'Забрать образ'):'Открыть · '+resource('gems')+' '+Star.COST;
  const cta=locked?'detail':owned?'wear':style==='jade'?'getJade':'seeEclipse';
  const equipped=`<div class="outfit">
    <div class="dyes">${picks}</div>
    <div class="outfit-buy"><div><b>${Star.STYLES[style].name}</b>
    <small>${style==='classic'?'Изначальный образ':style==='jade'?'За 75 очков связи':s.sky.eclipse?'Для всей коллекции':'Для всех 20 героев'}</small></div>
    <button class="sun" data-act="${cta}" data-id="${id}"${disabled(selected||!locked&&style==='jade'&&!owned&&h.bond<75)}>${equip}</button></div></div>`;
  const bonds=locked?`<div class="bond-panel">
    <div class="paired"><strong>${b.name}</strong><b>${RARITIES[b.rarity].name}</b></div>
    <p>Примерка доступна сразу. Путь героя откроется после получения.</p>
    ${meter(s.cardBook[id]||0,M.CARD_UNLOCK[b.rarity])}
    <b>Карты · ${s.cardBook[id]||0} / ${M.CARD_UNLOCK[b.rarity]}</b>
    <button class="mist" data-nav="${M.EVENT_EXCLUSIVE.includes(id)?'events':'shop'}">${M.EVENT_EXCLUSIVE.includes(id)?'К событиям':'В магазин'}</button>
  </div>`:`<div class="bond-panel">
    <div class="paired"><strong>Связь · ${b.name}</strong><b>${h.bond} / ${next??260}</b></div>
    ${meter(h.bond,next??260)}
    <p>Победа +10 · Поражение +5 · Всем в отряде</p>
    <div class="stop-row">${Star.BONDS.map(n=>prizeButton('bondInfo',n,Star.bondLoot(id,n),h.taken.includes(n),ready.includes(n),'Очки связи',n===75?'<i class="jade-icon">✦</i>':'')).join('')}</div>
    ${ready.length?'<button class="sun" data-act="bondInfo" data-n="'+ready[0]+'">Забрать награду</button>':
      s.team.includes(id)?'<button class="mist" data-act="battle" data-mode="arena">В бой · Арена</button>':
      '<button class="mist" data-nav="team">Собрать отряд</button>'}
  </div>`;
  const week=`<div class="week-panel"><div class="paired"><strong>✦ Звёзды · ${q.stars}</strong><small>До сброса · ${timer(Date.parse(q.week)+7*M.DAY)}</small></div>
    <div class="week-goals">${Star.dailyGoals(q).map(([name,value,n])=>`<div class="${value>=n?'lit':''}"><span>${value>=n?'✦':'✧'}　${name}</span><b>${Math.min(n,value)} / ${n}</b></div>`).join('')}</div>
    <div class="stop-row">${Star.STARS.map(n=>prizeButton('weekInfo',n,Star.tourLoot(n,false),q.free.includes(n)&&(!s.season.tier||q.gold.includes(n)),q.stars>=n,'Звёзды')).join('')}</div>
    <button class="${stars?'sun':'mist'}" data-act="${stars?'takeStars':'weekHelp'}">${stars?'Забрать всё · '+stars:'Правила и награды'}</button>
  </div>`;
  return `<section class="observatory" style="--aura:${Star.STYLES[style].color}">
    <div class="dome"><div id="skyModel" class="canvas-wrap" aria-label="3D · ${b.name}"></div>
      <div class="hero-switch"><button data-act="cycle" data-n="-1" aria-label="Предыдущий герой">‹</button>
       <button class="hero-chip" data-act="pickHero">${face(id)}${b.name} ﹀</button>
       <button data-act="cycle" data-n="1" aria-label="Следующий герой">›</button></div>
      <button class="star-action" data-act="starMove" aria-label="Показать особый приём">${icon(15,'move')}<small>Приём</small></button>
    </div>
    <section class="sky-controls">${equipped}
      <div class="sky-tabs"><button data-act="skyTab" data-id="hero" aria-pressed="${tab==='hero'}">Путь героя ${ready.length?'✦':''}</button>
      <button data-act="skyTab" data-id="week" aria-pressed="${tab==='week'}">Неделя ${stars?'✦':''}</button></div>
      ${tab==='week'?week:bonds}
    </section>
  </section>`;
}
export function heroPicker(s) {
  return `<div class="star-picker">${ROSTER.map(b=>
    `<button data-act="selectHero" data-id="${b.id}">${face(b.id)}${b.name}<small>${!s.owned[b.id]?'Примерить':Star.readyBonds(s,b.id).length?'Забрать':'✦ '+Star.hero(s,b.id).bond}</small></button>`).join('')}</div>`;
}
export function eclipseOffer(s,bridge) {
  return `<div class="event-art"></div><div class="stack"><p>Навсегда открывает образы для всех 20 героев, в том числе тех, которых ты получишь позже. Характеристики и состав отряда сохранятся.</p>
    <button class="sun" data-act="buyEclipse"${disabled(s.gems<Star.COST||s.sky.eclipse)}>Купить · ${resource('gems')} ${Star.COST}</button>
    ${s.gems<Star.COST?'<button class="mist" data-nav="quests">Получить кристаллы за задания</button>':''}
    ${bridge.supportsPayments?'<button class="mist" data-meta="product" data-id="'+Star.STYLE_SKU+'">Купить через площадку</button>':''}
    <button class="mist" data-act="close">Отмена</button></div>`;
}
export function weekHelp(s,n) {
  return `<div class="stack">${n?`<b>Основная награда ${s.sky.tour.free.includes(n)?'✓':''}</b>${currencies(Star.tourLoot(n,false))}
    <b>С золотым или алмазным пропуском ${s.sky.tour.gold.includes(n)?'✓':''}</b>${currencies(Star.tourLoot(n,true))}`:''}
    <p>За каждую цель даётся звезда. Цели обновляются в 00:00 UTC. Играй в кампании, на арене, в событиях и испытаниях. Отступление не засчитывается.</p>
    <p>Пропуск открывает дополнительные призы за все собранные на этой неделе звёзды. В понедельник оставшиеся доступные награды придут по почте.</p>
    ${Star.unclaimed(s).length?'<button class="sun" data-act="takeStars">Забрать всё</button>':''}
    <button class="mist" data-nav="pass">Боевой пропуск</button>
    <button class="mist" data-nav="events">К событиям</button></div>`;
}
export function results(s) {
  const sky=s.history[0]?.sky;
  if (!sky) return '';
  return `<button class="after-bonds" data-act="sky"><span>Связь с отрядом <b>${sky.stars?'✦ +'+sky.stars+'　':''}›</b></span>
    <div>${sky.heroes.map(({id,gain,at,ready})=>`<span class="${ready?'lit':''}">${face(id)}${at===260?'★':'+'+gain}</span>`).join('')}</div></button>`;
}
const lot=id=>M.MARKETS.find(item=>item.id===id);
export function marketOffer(s,id){
 const item=lot(id);
 if(!item||item.tab!=='daily')return null;
 const stock=M.marketStock(s,item),enough=M.canPay(s,item.cost);
 const missing=Object.fromEntries(Object.entries(item.cost).filter(([key,n])=>n>s[key]).map(([key,n])=>[key,n-s[key]]));
 return {head:item.name,insufficient:!!stock&&!enough,body:`<div class="stack">
  ${id==='daily_sakura'?'<div class="lot-art"></div><p>Королевский сундук попадёт в хранилище. Открой его за 4 ключа из набора или запусти таймер на 15 минут.</p>':''}
  ${currencies(item.bundle)}<b>Осталось сегодня · ${stock} / ${item.limit}</b>
  ${stock&&!enough?'<div class="shortfall" role="status">Не хватает '+price(missing)+'</div>':''}
  <button class="btn primary" data-act="confirmLot" data-id="${id}" ${disabled(!stock||!enough)}>${!stock?'Раскуплено':'Купить · '+price(item.cost)}</button>
  ${!stock&&id==='daily_sakura'?'<button class="btn line" data-nav="vault">В хранилище</button>':''}
 </div>`};
}
export function storefront(s,tab='goods'){
 const end=Date.parse(s.daily.date)+M.DAY,special=lot('daily_sakura'),available=M.marketStock(s,special);
 const daily=[['daily_cards',13,'Карты','12 + 4'],['daily_gold',10,'Золото','1 400'],['daily_essence',9,'Эссенция','35']];
 const goods=daily.map(([id,n,label,count])=>{
  const item=lot(id),stock=M.marketStock(s,item);
  return `<button class="goods" data-act="viewLot" data-id="${id}" ${disabled(!stock)}>
    <b>${label}</b>${icon(n)}<strong>× ${count}</strong><span class="sun">${stock?price(item.cost):'Раскуплено'}</span></button>`;
 }).join('');
 const characters=()=>M.offers(s).map(({b,cost,claimed})=>`<button data-act="heroOffer" data-id="${b.id}" style="--aura:${RARITIES[b.rarity].color}"${disabled(claimed)}>
  ${face(b.id)}<b>${b.name}</b><small>${s.owned[b.id]?'Дубликат':RARITIES[b.rarity].name}</small>
  <span class="sun">${claimed?'Получено':resource('gems')+' '+cost}</span></button>`).join('');
 return `<section class="storefront">
  <h1 class="scroll-title">Магазин</h1>
  <button class="fortune" data-act="viewLot" data-id="daily_sakura">
   <strong>Сундук<br>сакуры</strong><small>+ 4 ключа</small>
   <b class="sun">${available?price(special.cost):'В хранилище'}　›</b>${sparks}
  </button>
  <div class="shops"><button class="event-art" data-act="sky" data-style="eclipse">Образы</button>
   <button data-act="catalog" data-id="daily">Обмен</button><button data-act="catalog" data-id="premium">Премиум</button></div>
  <section class="today">
   <div class="paired"><select aria-label="Предложения" id="storeSection">
    <option value="goods">Товары дня</option><option value="heroes" ${tab==='heroes'?'selected':''}>Герои дня</option>
   </select><small>До смены · ${timer(end)}</small></div>
   <div class="shop-heroes">${tab==='heroes'?characters():goods}</div>
  </section>
  <button class="gift-shop" ${s.daily.freeChest?'data-nav="vault"':'data-meta="freeChest"'}>${icon(8)}
   <span><b>Ежедневный тайник</b><small>${s.daily.freeChest?'Открыть хранилище':'Бесплатный сундук'}</small></span><strong>${s.daily.freeChest?'Сундуки ›':'Забрать'}</strong></button>
  <div class="shops more"><button data-nav="offers">Акции</button><button data-nav="fund">Фонд</button>
   <button data-nav="choice">Контракты${s.extra.choice.length?' · '+s.extra.choice.length:''}</button><button data-act="catalog" data-id="capsules">Капсулы</button></div>
 </section>`;
}
export function offerDetail(s,id){
  const o=M.offers(s).find(q=>q.b.id===id);
  if(!o||o.claimed)return null;
  const {b,cost}=o;
  return {head:b.name,body:`<div class="stack offer-copy">${face(id)}
    <b>${RARITIES[b.rarity].name} · ${b.e.name}</b>
    ${s.owned[id]?'<p>Уже в коллекции. За дубликат получишь</p>'+currencies({cards:{[id]:M.CARD_UNLOCK[b.rarity]},shards:{[id]:10},essence:3}):'<p>Герой откроется сразу. В комплекте '+Math.ceil(M.CARD_UNLOCK[b.rarity]/2)+' карт для улучшения.</p>'}
    <button class="sun" data-meta="dailyBeast" data-id="${id}"${disabled(s.gems<cost)}>Купить · ${resource('gems')} ${cost}</button>
    <button class="mist" data-act="detail" data-id="${id}">Модель и навыки</button></div>`};
}
export function passPage(s) {
  for(let n=1;n<=40;n++) if(!reached(s,n)||[0,1,2].some(t=>t<=s.season.tier&&!opened(s,n,t)))return (n-1)/5|0;
  return 7;
}
export function passView(s,page=0) {
  const info=M.seasonInfo(), xp=s.season.xp, lv=Math.min(40,Math.floor(xp/120));
  const levels=Array.from({length:5},(_,i)=>page*5+i+1);
  const bonus=Math.floor((xp-4800)/240)-s.season.bonusClaimed;
  const ready=Array.from({length:lv},(_,i)=>i+1).some(n=>[0,1,2].some(t=>t<=s.season.tier&&!opened(s,n,t)));
  return `<section class="sky-pass">
    <div class="season-art"><small>СЕЗОН ${String(info.number).padStart(2,'0')}　·　${timer(info.end)}</small>
      <strong>${info.name}</strong><b>Ур. ${lv} / 40　·　${lv<40?xp%120+' / 120 XP':(xp-4800)%240+' / 240 XP'}</b>${s.season.pace===2?'<button class="pass-guide" data-act="seasonHelp" aria-label="Как начисляется опыт сезона">?</button>':''}
      ${meter(lv<40?xp%120:(xp-4800)%240,lv<40?120:240)}
    </div>
    <div class="pass-buy">${[1,2].map(t=>`<button class="track${t}" data-meta="passActivate" data-tier="${t}"${disabled(s.season.tier>=t)}>${t===1?'✦':'◆'} ${tierNames[t]} <b>${s.season.tier>=t?'✓':resource('gems')+' '+M.passPrice(s,t)}</b></button>`).join('')}</div>
    <section class="pass-loot">
     <div class="paired"><button class="week-link" data-act="sky" data-tab="week">✦ Неделя　›</button>
      ${bonus>0?'<button class="mist" data-meta="passBonus">Бонус ×'+bonus+'</button>':''}
      <button class="sun" data-meta="passAll"${disabled(!ready)}>Забрать всё</button></div>
     <div class="star-grid"><span></span>${levels.map(n=>`<b class="${reached(s,n)?'lit':''}">${n}</b>`).join('')}
     ${tierNames.map((name,t)=>`<span class="row-title track${t}">${icon([3,5,1][t])}${name}</span>${levels.map(n=>{
        const taken=opened(s,n,t),active=t<=s.season.tier&&reached(s,n);
        const loot=M.seasonReward(n,t,s.season.table), count=Object.values(loot).filter(v=>v).length;
        return `<button data-act="passInfo" data-tier="${t}" data-n="${n}" class="track${t} ${taken?'got':active?'hot':''}" aria-label="${name} · уровень ${n}${active&&!taken?' · забрать':''}">
        ${taken?'✓':mark(loot,n)}${!taken&&count>1?'<small>+'+(count-1)+'</small>':''}</button>`;
     }).join('')}`).join('')}</div>
     <div class="paired book"><button class="mist" data-meta="passPage2" data-delta="-1"${disabled(page===0)}>‹</button>
       <b>Уровни ${levels[0]}–${levels.at(-1)} из 40</b>
       <button class="mist" data-meta="passPage2" data-delta="1"${disabled(page===7)}>›</button></div>
    </section>
  </section>`;
}
export function seasonHelp(s){
 if(s.season.pace!==2)return '';
 const remaining=Math.max(0,M.DAILY_PASS_BASE-(s.daily.passBase||0));
 return `<p>Первые ${M.DAILY_PASS_BASE} XP аккаунта в сутки идут в сезон полностью. Затем каждые 10 XP дают 1 очко сезона. До полуночи UTC по полному курсу осталось ${remaining} XP.</p>`;
}
export function passInfo(s,n,t) {
  return `<div class="stack"><b>${tierNames[t]} · ${M.passThreshold(n)} XP</b>${currencies(M.seasonReward(n,t,s.season.table))}${seasonHelp(s)}
    ${opened(s,n,t)?'<b>Уже получено</b>':s.season.tier<t?`<button class="mist" data-meta="passActivate" data-tier="${t}">Открыть дорожку · ${price({gems:M.passPrice(s,t)})}</button>`:
    reached(s,n)?`<button class="sun" data-meta="passClaim" data-level="${n}" data-tier="${t}">Забрать</button>`:
    `<p>До награды ещё ${M.passThreshold(n)-s.season.xp} XP</p><button class="mist" data-nav="quests">К заданиям</button>`}
    </div>`;
}
export function upgradeInfo(s,tier,bridge){
 const price=M.passPrice(s,tier), offer=tier===1?'pass_gold':s.season.tier===1?'pass_upgrade':'pass_diamond';
 const unlocked=tierNames.slice(s.season.tier+1,tier+1);
 const levels=Math.min(M.PASS_LEVELS,Math.floor(s.season.xp/120));
 const count=levels*unlocked.length, stars=s.season.tier?0:Star.STARS.filter(n=>n<=s.sky.tour.stars).length;
 return `<div class="stack"><b>${M.seasonInfo().name} · ${timer(M.seasonInfo().end)}</b>
  <p>${unlocked.join(' и ')} · 40 уровней. Действует до конца сезона. ${s.season.tier?'Цена учитывает золотой пропуск.':'Включены дополнительные призы звёздной недели.'}</p>
  ${count||stars?`<b>Сразу можно забрать</b><p>Награды сезона · ${count} ${stars?'　Награды недели · '+stars:''}</p>`:'<p>Первые призы откроются за бои и задания.</p>'}
  ${seasonHelp(s)}<b>На уровне 40</b>${unlocked.map((_,i)=>currencies(M.seasonReward(40,s.season.tier+1+i,s.season.table))).join('')}
  <button class="sun" data-meta="passConfirm" data-tier="${tier}" data-price="${price}" data-season="${s.season.id}"${disabled(s.gems<price)}>Активировать · ${resource('gems')} ${price}</button>
  ${s.gems<price?'<button class="mist" data-nav="quests">К заданиям · не хватает '+(price-s.gems)+' ◆</button>':''}
  ${bridge.supportsPayments?'<button class="mist" data-meta="product" data-id="'+offer+'">Купить через площадку</button>':''}
  <button class="mist" data-act="close">Отмена</button></div>`;
}

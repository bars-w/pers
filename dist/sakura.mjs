import * as M from './meta.mjs';
import {ROSTER, RARITIES, ROLES, getBeast, ELEMENTS} from './data.mjs';
const fmt=n=>n.toLocaleString('ru-RU');
const at=i=>`${i%4*100/3}% ${Math.floor(i/4)*100/3}%`;
export const icon=(i,role='item')=>`<i aria-hidden="true" class="paint ${role}" style="background-position:${at(i)}"></i>`;
export const skillMark=(b,i)=>icon(i==='guard'?14:i==='burst'?15:b.skills[i]?.type==='heal'?5:b.skills[i]?.type==='shield'?14:({ember:[0,1,2,3],tide:[4,7,6,7],wind:[4,5,6,11],lumen:[8,5,10,11],terra:[0,9,10,9],volt:[8,13,10,15],shade:[12,13,2,15]})[b.element][i],'move');
const face=id=>`<img src="./art/faces/${id}.webp" alt="${getBeast(id).name}">`;
export function home(s,intro=false){
 const rank=M.league(s),trophy=s.trophies,mail=s.mail.some(x=>!x.claimed);
 const second=!!(s.academy&512);
 const side=(i,title,target,flag=false)=>`<button class="quick" ${target==='mail'?'data-meta="progressTab" data-id="mail"':'data-nav="'+target+'"'}>${icon(i)}<b>${title}</b>${flag?'<i class="ruby"></i>':''}</button>`;
 const chest=(c,i)=>{
  if(!c){
   const gift=!s.daily.freeChest&&i===s.chests.length;
   return `<button class="coffer ${gift?'gift':'empty'}" ${gift?'data-meta="freeChest"':'data-nav="vault"'}>
    ${gift?icon(8):`<i class="crest ${['bronze','veteran','royal','legend'][i]}"></i>`}<b>${gift?'Забрать':'Пусто'}</b></button>`;
  }
  const time=c.readyAt?c.readyAt<=Date.now()?'Забрать':`<span data-meta-countdown="${c.readyAt}">Таймер</span>`
   :Math.round(M.CHESTS[c.type].duration/60)+' мин';
  return `<button class="coffer" data-meta="chestDialog" data-id="${c.id}" title="${M.CHESTS[c.type].name}">
   <i class="crest ${c.type}"></i><b>${time}</b></button>`;
 };
 const questReady=!s.daily.claimed||M.DAILY_QUESTS.some(q=>!s.daily.rewards.includes(q.id)&&(s.daily.counters[q.id]||0)>=q.target);
 const passReady=[0,1,2].some(t=>t<=s.season.tier&&s.season[M.passKey(t)].length<Math.min(40,Math.floor(s.season.xp/120)))||
   Math.floor((s.season.xp-4800)/240)>s.season.bonusClaimed;
 return `<div class="city${intro?' first-visit':''}"><div class="art-layer"></div>
 <button class="meet-hero" data-act="detail" data-id="0" aria-label="Рассмотреть Искру в 3D"></button>
 <div class="petals" aria-hidden="true">${Array.from({length:15},(_,i)=>`<i style="left:${i*7.7%112-14}%;animation-delay:-${i*7.7}s;animation-duration:${8+i%6*1.6}s;--s:${.5+i%5*.23}"></i>`).join('')}</div>
 <img class="game-title" src="./art/title.webp" alt="Beast Break">
 <button class="league-badge" data-meta="progressTab" data-id="road" aria-label="Трофейная дорога · ${rank.name} · ${fmt(trophy)}">
  <i class="crest"></i>${fmt(trophy)}</button>
 <div class="town-shortcuts">
  ${side(4,'События','events')+(intro?'<button class="quick" data-act="cityMore">'+icon(6)+'<b>Ещё</b></button>':side(6,'Задания','quests',questReady)+side(5,'Пропуск','pass',passReady))+side(7,'Почта','mail',mail)}
 </div>
 <div class="town-actions">
  <div class="duel-links">
   <button data-act="battle" data-mode="campaign">Кампания · ${s.stage}</button>
   <button data-act="battle" data-mode="arena" title="Классическая арена против ИИ">Арена ИИ</button>
   <a href="./duel.html?play=train">Тренировка</a>
   ${intro?'':'<button data-act="cityFriends">С друзьями</button>'}
  </div>
  <a class="fight-now" href="./duel.html${intro?'?play=intro':''}" aria-label="В бой · ${intro?'Спасти союзника':'Тактическая дуэль'}">
   ${icon(11)}<span>В бой</span>${icon(11)}</a>
  <div class="chest-row">
   ${intro&&s.chests.length<2?'<div class="first-mission"><small>ПЕРВЫЙ БОЙ</small><strong>'+(second?'Прикрой Искру':'Спаси Зика')+'</strong><span>'+(second?'Урок 2 из 2':'Два урока без таймера')+'</span></div>':''}
   ${Array.from({length:Math.min(4,M.chestCapacity(s))},(_,i)=>chest(s.chests[i],i)).join('')}
   <button class="all-chests ${s.reserveRun?.readyAt<=Date.now()?'stock-ready':''}" data-nav="vault" aria-label="Все сундуки и резерв">›${s.reserveRun||Object.values(s.reserve).some(Boolean)?'<i></i>':''}</button>
  </div>
 </div></div>`;
}
export function rosterCard(s,b,act='detail',attrs=''){
 let o=s.owned[b.id],n=s.cardBook[b.id]||0,total=o?M.cardNeed(o.level,b.rarity):M.CARD_UNLOCK[b.rarity];
 let r=RARITIES[b.rarity];
 return `<button aria-label="${b.name} · ${o?'Уровень '+o.level:n+' из '+total+' карт'}" class="portrait-card tier${b.rarity} ${o?'':'silver'}" data-act="${act}" data-id="${b.id}" style="--rare:${r.color};--element:${b.e.color}" ${attrs}>
 ${face(b.id)}<span class="gem-mark">${b.e.icon}</span><b class="grade">${o?'Ур. '+o.level:n+'/'+total}</b>
 <span class="ribbon">${b.name}</span><span class="starrow">${o?'<span class="shine-stars">'+'★'.repeat(o.stars)+'</span>'+'☆'.repeat(5-o.stars):r.name}</span>
 ${M.canUpgrade(s,b.id)?'<span class="ready-dot" title="Можно улучшить">+</span>':''}</button>`
}
const classLabels={assault:'Штурмовики',tank:'Защитники',support:'Поддержка',control:'Контроль'};
export function collectionFilters(filter,element,role){
 const select=(title,id,list,value)=>`<label>${title}<select id="${id}">${list.map(([k,label])=>`<option value="${k}" ${k===value?'selected':''}>${label}</option>`).join('')}</select></label>`;
 return `<div class="stack catalogue-tools">
  ${select('Доступ','ownedFilter',[['all','Все герои'],['owned','Открытые'],['locked','Закрытые']],filter)}
  ${select('Роль','roleFilter',[['all','Все роли'],...Object.entries(classLabels)],role)}
  ${select('Стихия','elementFilter',[['all','Все стихии'],...ELEMENTS.map(e=>[e.id,e.name])],element)}
  <button class="btn primary" data-act="applyFilters">Показать</button>
  <button class="btn line" data-act="clearFilters">Сбросить фильтры</button>
  <div class="row wrap"><button class="btn" data-nav="keeper">Хранители</button><button class="btn" data-nav="forge">Сигилы</button><button class="btn" data-nav="choice">Контракты</button></div></div>`;
}
export function collection(s,filter='all',element='all',role='all',page=0){
 const filtered=[filter,element,role].some(x=>x!=='all');
 const list=ROSTER.filter(b=>(filtered||!s.team.includes(b.id))&&
  (filter==='all'||filter==='owned'&&s.owned[b.id]||filter==='locked'&&!s.owned[b.id])&&
  (element==='all'||b.element===element)&&(role==='all'||b.role===role));
 const size=9,pages=Math.max(1,Math.ceil(list.length/size)),current=Math.max(0,Math.min(pages-1,page));
 const party=filtered?'':`<section class="book-party"><button class="party-title" data-nav="team">Отряд　›</button>
   <div>${s.team.map(id=>rosterCard(s,getBeast(id))).join('')}</div></section>`;
 const entries=list.slice(current*size,(current+1)*size);
 const nav=(delta,label)=>`<button data-act="bookPage" data-id="${current+delta}" aria-label="${label}" ${current+delta<0||current+delta>=pages?'disabled':''}>${delta<0?'‹':'›'}</button>`;
 return `<div class="hero-book ${filtered?'filtered':''}">
  <h1 class="scroll-title">Коллекция</h1>
  ${party}
  <section class="book-reserve">${entries.map(b=>rosterCard(s,b)).join('')||'<button class="btn empty-heroes" data-act="clearFilters">Нет совпадений · Сбросить фильтры</button>'}</section>
  <div class="book-tools">
   <button data-act="bookFilters">${filtered?'Фильтры •':'Фильтры'}　${Object.keys(s.owned).length}/${ROSTER.length}</button>
   <div>${nav(-1,'Назад')}<b aria-live="polite">${current+1} / ${pages}</b>${nav(1,'Дальше')}</div>
  </div></div>`;
}
export function previewBar(b,s){
 return `<div class="show-moves">${b.skills.map((skill,i)=>`<button data-act="preview" title="${skill.name}" aria-label="Показать навык — ${skill.name}" data-skill="${i}">${skillMark(b,i)}<small>${s.owned[b.id]?.level>=skill.unlock?'Ур. '+s.owned[b.id].ranks[i]:'с ур. '+skill.unlock}</small></button>`).join('')}</div><span class="try-move">Нажми на навык для просмотра</span>`
}
export function controls(s,u,selected,busy,gauge){
 const own=u.side===0,dead=!own||busy;
 const shortLabel=i=>i==='guard'?'Защита':i==='burst'?'Разлом':i===0?'Атака':({
  stun:'Стан',damage:'Выпад',aoe:'По всем',drain:'Отток',heal:'Лечение',shield:'Барьер',teamheal:'Помощь'
 }[u.b.skills[i].type]||'Навык');
 const item=(i,title,sub,locked)=>`<button class="command ${selected===i?'picked':''}" data-act="battleSkill" data-skill="${i}" ${locked?'disabled':''} aria-label="${title} · ${sub}" title="${title} · ${sub}">${skillMark(u.b,i)}<span>${sub}</span><b>${title}</b><small aria-hidden="true">${shortLabel(i)}</small></button>`;
 return `<div class="moves"><div class="turn-avatar" style="--tone:${u.b.e.color}">${face(u.b.id)}<strong>${u.b.name}</strong><small>${u.energy} ⚡</small></div>
 ${u.b.skills.map((q,i)=>item(i,q.name,q.unlock>u.level?'Ур. '+q.unlock:q.cost+' ⚡',dead||q.unlock>u.level||q.cost>u.energy)).join('')}
 ${item('guard','Щит','Щит',dead)}${item('burst','Разлом',gauge+'%',dead||gauge<100)}</div>`;
}

export const resource=k=>k==='gold'?icon(0):k==='gems'?icon(1):icon(({essence:8,dust:9,keys:10,marks:11,honor:12,tickets:13,eventCoins:14,insight:15,xp:7})[k]??5,'extra');
export function talentWheel(s,b,index){
 let o=s.owned[b.id],tier=Math.floor(index/2),choice=index%2,slot=o.talents[tier],selected=M.TALENTS[tier][choice],need=M.TALENT_LEVELS[tier],cost=M.talentCost(tier),learn=o.level>=need&&slot===null&&M.canPay(s,cost);
 return `<div class="constellation" style="--shine:${b.e.color}">
 <div class="chart">${face(b.id)}${M.TALENTS.flatMap((pair,i)=>pair.map((q,j)=>{
 let idx=i*2+j,a=(idx-1.5)*Math.PI/3;
 return `<button data-act="node" data-id="${idx}" aria-label="${q.name}" class="node ${idx===index?'selected':''} ${o.talents[i]===j?'learnt':''}" style="top:${50+44*Math.sin(a)}%;left:${50+44*Math.cos(a)}%">${icon([5,0,8,15,12,14][idx],'move')}<small>${o.talents[i]===j?'✓':'Ур. '+M.TALENT_LEVELS[i]}</small></button>`})).join('')}</div>
 <div class="talent-choice"><h3>${selected.name}</h3><b>${selected.desc}</b><p>${slot!==null?('Выбран талант «'+M.TALENTS[tier][slot].name+'»'):o.level<need?'Откроется на уровне '+need:'В этой паре можно выбрать один талант'}</p>
 ${slot!==null?`<button class="btn line" data-meta="talentReset" data-tier="${tier}" data-id="${b.id}" ${s.gold>=250*(tier+1)?'':'disabled'}>Сбросить выбор · ${icon(0)} ${250*(tier+1)}</button>`:`<button class="btn primary" data-meta="talent" data-tier="${tier}" data-id="${b.id}" data-choice="${choice}" ${learn?'':'disabled'}>Изучить · ${Object.entries(cost).map(([k,v])=>resource(k)+' '+v).join(' ')}</button>`}
 </div></div>`
}


const rewardKeys={'◆':'gems','●':'gold','⚿':'keys','✶':'dust','◫':'tickets','⬢':'eventCoins','♣':'marks','♜':'honor'};
export const withIcons=text=>String(text).replace(/[◆●⚿✶◫⬢♣♜](?=\s*\d)/g,symbol=>resource(rewardKeys[symbol]));

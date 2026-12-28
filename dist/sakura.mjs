import * as M from './meta.mjs';
import {ROSTER, RARITIES, ROLES, getBeast, ELEMENTS} from './data.mjs';
const fmt=n=>n.toLocaleString('ru-RU');
const at=i=>`${i%4*100/3}% ${Math.floor(i/4)*100/3}%`;
export const icon=(i,role='item')=>`<i aria-hidden="true" class="paint ${role}" style="background-position:${at(i)}"></i>`;
export const skillMark=(b,i)=>icon(i==='guard'?14:i==='burst'?15:b.skills[i]?.type==='heal'?5:b.skills[i]?.type==='shield'?14:({ember:[0,1,2,3],tide:[4,7,6,7],wind:[4,5,6,11],lumen:[8,5,10,11],terra:[0,9,10,9],volt:[8,13,10,15],shade:[12,13,2,15]})[b.element][i],'move');
const face=id=>`<img src="./art/faces/${id}.webp" alt="${getBeast(id).name}">`;
export function home(s){
 const rank=M.league(s),trophy=s.trophies,mail=s.mail.some(x=>!x.claimed);
 const side=(i,title,target,flag=false)=>`<button class="quick" ${target==='mail'?'data-meta="progressTab" data-id="mail"':'data-nav="'+target+'"'}>${icon(i)}<b>${title}</b>${flag?'<i class="ruby"></i>':''}</button>`;
 const chest=(c,i)=>{
  if(!c)return `<button class="cache-slot ${!s.daily.freeChest&&i===s.chests.length?'free':'ghost'}" data-nav="vault">${icon(i%2?2:3)}<b>${!s.daily.freeChest&&i===s.chests.length?'Подарок':'Пусто'}</b></button>`;
  let ready=c.readyAt&&c.readyAt<=Date.now();
  return `<button class="cache-slot" data-meta="chestDialog" data-id="${c.id}">${icon(['scout','veteran'].includes(c.type)?3:2)}<b>${ready?'Забрать':c.readyAt?'<span data-meta-countdown="'+c.readyAt+'">Таймер</span>':Math.round(M.CHESTS[c.type].duration/60)+' мин'}</b></button>`
 };
 return `<div class="city"><div class="art-layer"></div><button class="meet-hero" data-act="detail" data-id="54" aria-label="Рассмотреть Кицунэ в 3D" title="Кицунэ · 3D"></button>
 <div class="petals" aria-hidden="true">${Array.from({length:20},(_,i)=>`<i style="left:${i*37%112-14}%;animation-delay:-${i*7.7}s;animation-duration:${8+i%6*1.6}s;--s:${.5+i%5*.23}"></i>`).join('')}</div>
 <img class="game-title" src="./art/brand.webp" alt="Beast Break">
 <div class="left-menu">${side(4,'События','events')+side(5,'Пропуск','pass',s.season.xp>=120&&s.season.free.length<Math.min(40,Math.floor(s.season.xp/120)))+side(10,'Фонд','fund',M.playerLevel(s)>=2&&!s.extra.fund.free.includes(2))+side(8,'Акции','offers')}</div>
 <div class="right-menu">${side(6,'Задания','quests',!s.daily.claimed||M.DAILY_QUESTS.some(q=>!s.daily.rewards.includes(q.id)&&(s.daily.counters[q.id]||0)>=q.target))+side(7,'Почта','mail',mail)+side(13,'Отряд','team')}</div>
 <div class="duel-bar">
 <button class="campaign" data-act="battle" data-mode="campaign"><span>Кампания</span><small>Глава ${s.stage}</small></button>
 <button class="duel" data-act="battle" data-mode="arena">${icon(11)}<span>В бой</span></button>
 </div>
 <div class="loot-bar">
 <button class="trophy" data-meta="progressTab" data-id="road">${icon(4)}<div><b>Трофейная дорога</b><strong>${fmt(trophy)}</strong><small>${rank.name} лига</small></div></button>
 <div class="caches">${Array.from({length:Math.min(4,M.chestCapacity(s))},(_,i)=>chest(s.chests[i],i)).join('')}</div>
 <button class="vault-link" data-nav="vault" aria-label="Хранилище сундуков">›</button></div></div>`;
}
export function rosterCard(s,b,act='detail',attrs=''){
 let o=s.owned[b.id],n=s.cardBook[b.id]||0,total=o?M.cardNeed(o.level,b.rarity):M.CARD_UNLOCK[b.rarity];
 let r=RARITIES[b.rarity];
 return `<button class="portrait-card tier${b.rarity} ${o?'':'silver'}" data-act="${act}" data-id="${b.id}" style="--rare:${r.color};--element:${b.e.color}" ${attrs}>
 ${face(b.id)}<span class="gem-mark">${b.e.icon}</span><b class="grade">${o?'Ур. '+o.level:n+'/'+total}</b>
 <span class="ribbon">${b.name}</span><span class="starrow">${o?'<span class="shine-stars">'+'★'.repeat(o.stars)+'</span>'+'☆'.repeat(5-o.stars):r.name}</span>
 ${M.canUpgrade(s,b.id)?'<span class="ready-dot" title="Можно улучшить">+</span>':''}</button>`
}
export function collection(s,filter,element,page,size){
 const all=ROSTER.filter(b=>(filter==='all'||filter==='owned'&&s.owned[b.id]||filter==='locked'&&!s.owned[b.id])&&(element==='all'||b.element===element));
 let pages=Math.max(1,Math.ceil(all.length/size));page=Math.max(0,Math.min(page,pages-1));
 return {page,html:`<div class="index-view" style="--rows:${size<=8?2:3}">
 <div class="index-title"><h1>Открыто <small>${Object.keys(s.owned).length}/56</small></h1><button class="btn small" data-nav="team">${icon(11)} Отряд</button></div>
 <div class="sorter">${[['all','Все'],['owned','Открытые'],['locked','Закрытые']].map(([key,title])=>`<button class="${key===filter?'on':''}" data-act="filter" data-filter="${key}">${title}</button>`).join('')}
 <select id="elementFilter" aria-label="Стихия"><option value="all">Стихии</option>${ELEMENTS.map(e=>`<option value="${e.id}" ${element===e.id?'selected':''}>${e.icon} ${e.name}</option>`).join('')}</select></div>
 <div class="roster-grid">${all.slice(page*size,(page+1)*size).map(b=>rosterCard(s,b)).join('')||'<p>Зверьков с такой стихией нет.</p>'}</div>
 <div class="leaf"><button class="btn small line" data-act="page" data-delta="-1" ${page===0?'disabled':''}>Назад</button><b>${page+1} / ${pages}</b><button class="btn small line" data-act="page" data-delta="1" ${page===pages-1?'disabled':''}>Далее</button></div>
 <div class="subnav"><button data-nav="keeper">Хранители</button><button data-nav="forge">Сигилы</button><button data-nav="choice">Контракты</button></div></div>`}
}
export function previewBar(b,s){
 return `<div class="show-moves">${b.skills.map((skill,i)=>`<button data-act="preview" title="${skill.name}" aria-label="Показать навык — ${skill.name}" data-skill="${i}">${skillMark(b,i)}<small>${s.owned[b.id]?.level>=skill.unlock?'Ур. '+s.owned[b.id].ranks[i]:'с ур. '+skill.unlock}</small></button>`).join('')}</div><span class="try-move">Нажми на навык для просмотра</span>`
}
export function controls(s,u,selected,busy,gauge){
 const own=u.side===0,dead=!own||busy;
 const item=(i,title,sub,locked)=>`<button class="command ${selected===i?'picked':''}" data-act="battleSkill" data-skill="${i}" ${locked?'disabled':''} aria-label="${title} · ${sub}" title="${title} · ${sub}">${skillMark(u.b,i)}<span>${sub}</span><b>${title}</b></button>`;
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

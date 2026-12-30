import {icon,resource} from './sakura.mjs';
import * as X from './systems.mjs';
import * as M from './meta.mjs';
import {getBeast,RARITIES} from './data.mjs';
export const fmt=n=>new Intl.NumberFormat('ru-RU').format(n), safe=s=>String(s??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[x]));
export const currencies=(bundle={},compact=false)=>{
 let out=[];
 for(let [k,v] of Object.entries(bundle)){
  if(typeof v==='number'&&v!==0&&M.CURRENCY[k]){let c=M.CURRENCY[k];out.push(`<span class="mx-reward" style="--reward:${c.color}" title="${c.name}"><b>${resource(k)}</b> ${fmt(v)}${k==='xp'?' XP':''}</span>`);}
  else if(k==='cards')for(let [id,n] of Object.entries(v)){let b=getBeast(id);if(b)out.push(`<span class="mx-reward" style="--reward:${RARITIES[b.rarity].color}" title="Карты ${safe(b.name)}">${icon(13)} ${fmt(n)} ${safe(b.name)}</span>`);}
  else if(k==='wildcards')v.forEach((v,i)=>{if(v)out.push(`<span class="mx-reward" style="--reward:${RARITIES[i].color}" title="Универсальные карты · ${RARITIES[i].name}">${icon(13)} ${fmt(v)}${compact?'':' '+['ОБ','РЕД','ЭП','ЛЕГ'][i]}</span>`);});
  else if(k==='chests')for(let [type,n] of Object.entries(v)){let c=M.CHESTS[type];if(c&&n)out.push(`<span class="mx-reward" style="--reward:${c.color}" title="${c.name}">${icon(2)} ×${n}${compact?'':' '+c.name.replace(' сундук','')}</span>`);}
  else if(k==='runes')v.forEach(r=>out.push(`<span class="mx-reward" style="--reward:${RARITIES[r.rarity].color}" title="Сигил ${M.RUNE_STATS[r.stat].name}">${icon(5,'extra')} ${compact?'':M.RUNE_STATS[r.stat].name}</span>`));
  else if(k==='beasts')v.forEach(id=>{let b=getBeast(id);if(b)out.push(`<span class="mx-reward" style="--reward:${RARITIES[b.rarity].color}">✦ ${safe(b.name)}</span>`);});
  else if(k==='keeperFragments')for(let [id,n] of Object.entries(v))out.push(`<span class="mx-reward" style="--reward:#ffdd97">☀ ${n} ${X.KEEPERS.find(g=>g.id===id)?.name||''}</span>`);
  else if(k==='choice')v.forEach(i=>out.push(`<span class="mx-reward" style="--reward:${RARITIES[i].color}">◆ Выбор ${['','редк.','эпич.','легенд.'][i]}</span>`));
  else if(k==='sanctuaryXP'&&v)out.push(`<span class="mx-reward" style="--reward:#9fe99a">${icon(0,'extra')} ${v} XP</span>`);
  else if(k==='shards')for(let [id,n] of Object.entries(v))out.push(`<span class="mx-reward">✦ ${n} ${safe(getBeast(id)?.name||'')}</span>`);
 }
 return `<div class="mx-rewards ${compact?'compact':''}">${out.join('')||'<span class="muted">—</span>'}</div>`;
};
export const price=b=>Object.entries(b).map(([k,v])=>`<span style="color:${M.CURRENCY[k]?.color||'#fff'}">${resource(k)} ${fmt(v)}</span>`).join(' · ');

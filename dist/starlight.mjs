// Hero bonds survive season rollover. Only the weekly constellation uses UTC.
import { ROSTER, getBeast } from './data.mjs';

export const BONDS = [5, 30, 75, 150, 260];
export const STARS = [1, 3, 6, 9, 12, 15];
export const STYLES = {
  classic: { name: 'Классика', color: '#ffc574' },
  jade: { name: 'Нефрит', color: '#59fada' },
  eclipse: { name: 'Затмение', color: '#ef93ff' }
};
export const COST = 180;
export const STYLE_SKU = 'eclipse_collection';
const modes = ['campaign', 'event', 'trial', 'arena'];
const int = (v, max) => Number.isSafeInteger(v) ? Math.min(max, Math.max(0, v)) : 0;
const valid = (a, allow) => [...new Set(Array.isArray(a) ? a.filter(v => allow.includes(v)) : [])];
const emptyDay = day => ({ day, plays: 0, wins: 0, modes: [] });
const emptyWeek = (week, day) => ({ week, ...emptyDay(day), stars: 0, free: [], gold: [] });
export function newSky(week, day) {
  return { heroes: {}, eclipse: false, tour: emptyWeek(week, day) };
}
export function normalizeSky(s, week, day) {
  const raw = s.sky, sky = newSky(week, day);
  sky.eclipse = raw?.eclipse === true || s.purchases?.[STYLE_SKU] > 0;
  for (const {id} of ROSTER) {
    const row = raw?.heroes?.[id];
    if (!row || !s.owned[id]) continue;
    const bond = int(row.bond, BONDS.at(-1));
    const taken = valid(row.taken, BONDS).filter(n => n <= bond);
    const style = row.style === 'jade' && taken.includes(75) || row.style === 'eclipse' && sky.eclipse
      ? row.style : 'classic';
    sky.heroes[id] = { bond, taken, style };
  }
  const q = raw?.tour;
  if (q && typeof q.week==='string' && typeof q.day==='string' && /^\d{4}-\d{2}-\d{2}$/.test(q.week) && /^\d{4}-\d{2}-\d{2}$/.test(q.day)) {
    const stars = int(q.stars, 21), earned = STARS.filter(n => n <= stars);
    sky.tour = { week:q.week, day:q.day, stars, plays:int(q.plays, 99), wins:int(q.wins, 99),
      modes:valid(q.modes, modes), free:valid(q.free, earned), gold:valid(q.gold, earned) };
  }
  s.sky = sky;
}
export function hero(s, id) {
  return s.sky?.heroes[id] ?? { bond:0, taken:[], style:'classic' };
}
export const bondLoot = (id, n) => ({
  5: { cards:{[id]:4}, gold:100 },
  30: { essence:12, shards:{[id]:4} },
  75: { cards:{[id]:8} },
  150: { shards:{[id]:6}, dust:50 },
  260: { shards:{[id]:10}, gems:15, cards:{[id]:14} }
})[n];
export const tourLoot = (n, gold) => (gold ? {
  1:{essence:8}, 3:{dust:45, gold:250}, 6:{keys:2}, 9:{wildcards:[10,5,2,1]},
  12:{chests:{royal:1}}, 15:{choice:[2], insight:30}
} : {
  1:{gold:120, xp:25}, 3:{essence:10, keys:1}, 6:{choice:[1]},
  9:{dust:70, insight:10}, 12:{chests:{veteran:1}, gems:15}, 15:{choice:[2]}
})[n];
export const dailyGoals = tour => [
  ['Завершить бой', tour.plays, 1],
  ['Победить дважды', tour.wins, 2],
  ['Сыграть в двух режимах', tour.modes.length, 2]
];
const earnedToday = t => dailyGoals(t).filter(([,v,n]) => v >= n).length;
export function unclaimed(s) {
  const q = s.sky.tour, out = [];
  for (const n of STARS) if (q.stars >= n) {
    for (const track of s.season.tier ? ['free','gold'] : ['free']) {
      if (!q[track].includes(n)) out.push({ n, track, loot:tourLoot(n,track==='gold') });
    }
  }
  return out;
}
export function syncSky(s, week, day, now, merge) {
  if (!s.sky) normalizeSky(s, week, day);
  const t = s.sky.tour;
  // Called before the old season tier is reset on a Monday.
  if (week > t.week) {
    const bundle = {};
    for (const {loot} of unclaimed(s)) merge(bundle, loot);
    if (Object.keys(bundle).length) s.mail.unshift({
      id:'sky-'+t.week, title:'Итоги звёздной недели', text:'Награды за собранные звёзды.',
      bundle, claimed:false, date:now
    });
    s.sky.tour = emptyWeek(week, day);
  } else if (day > t.day) Object.assign(t, emptyDay(day));
}
export function earnBonds(s, won, mode) {
  if (!modes.includes(mode)) return null;
  const tour = s.sky.tour, before = earnedToday(tour);
  tour.plays++;
  if (won) tour.wins++;
  if (!tour.modes.includes(mode)) tour.modes.push(mode);
  const stars = earnedToday(tour) - before;
  tour.stars = Math.min(21, tour.stars + stars);
  const heroes = s.team.map(id => {
    const row = s.sky.heroes[id] ??= hero(s,id), was = row.bond;
    row.bond = Math.min(BONDS.at(-1), was + (won ? 10 : 5));
    return {id, gain:row.bond-was, at:row.bond, ready:BONDS.some(n => was<n && row.bond>=n)};
  });
  return {stars, heroes};
}
export function readyBonds(s, id) {
  const h = hero(s,id);
  return BONDS.filter(n => n <= h.bond && !h.taken.includes(n));
}
export function pendingBonds(s) {
  return ROSTER.flatMap(({id})=>s.owned[id]?readyBonds(s,id).map(n=>({id,n})):[]);
}
export function focusHero(s) {
  const ids = [...new Set([...s.team, ...Object.keys(s.owned).map(Number)])];
  return ids.find(id => readyBonds(s,id).length) ?? ids[0];
}
export function hasStyle(s, id, key) {
  if (!s.owned[id] || !getBeast(id)) return false;
  return key === 'classic' || key === 'eclipse' && s.sky.eclipse ||
    key === 'jade' && hero(s,id).taken.includes(75);
}
export function equip(s, id, key) {
  if (!hasStyle(s,id,key)) return false;
  (s.sky.heroes[id] ??= hero(s,id)).style = key;
  return true;
}

// Shared by the training ground, authoritative server and replay verifier.
// No wall clock, storage, animation timing or hidden random rolls in resolve().
import {getBeast,ROSTER} from './data.mjs';
export const VERSION=1;
export const arenaEvents={
 relay:['Эстафета','Три захвата — победа. Маяк переходит на следующую клетку каждый раунд.'],
 captain:['Капитан','Капитан получает +50% здоровья. Выведите из боя чужого и защитите своего.']
};
export const fields=[
 ['Площадь','Обычные правила. Прикройте задний ряд.'],
 ['Вулкан','Лава в конце раунда • −20% здоровья'],
 ['Сад сакуры','Цветок в конце раунда • +20% здоровья'],
 ['Грозовой храм','Разряд бьёт по занятой клетке и соседу'],
 ['Каменный двор','Стена поглотит один дальний выстрел'],
 ['Святилище','Захватите маяк ради командного щита']
];
export const names={guard:'Защита',shift:'Манёвр',block:'Перехват',riposte:'Контратака',take:'Маяк',burst:'Разлом'};
export const styles=['Натиск','Оборона','Связки','Хитрость'];
export const combos={tidevolt:'Цепная молния',terraember:'Разрушение брони',emberwind:'Огненный смерч',tideterra:'Грязевая ловушка',lumenshade:'Затмение'};
export const hero=u=>getBeast(u.hero);
export const alive=(b,s)=>b.units.filter(u=>u.hp>0&&u.side===s);
export const cell=(b,s,pos)=>b.units.find(u=>u.hp>0&&u.side===s&&u.pos===pos);
export const free=(b,u)=>u.hp>0&&!u.cast&&u.stun!==b.round;
export const canForm=(b,u)=>b.forms&&u.rage===2&&!u.used&&[0,1].includes(u.hero);
export const power=ids=>ids.reduce((n,id)=>{const h=getBeast(id);return n+h.hp+4*h.atk+2*h.speed},0);
export const validTeam=ids=>Array.isArray(ids)&&ids.length===4&&new Set(ids).size===4&&ids.every(id=>Number.isInteger(id)&&!!getBeast(id));
export function rng(seed){
 let x=seed>>>0;
 return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296};
}
export function botTeam(team,random){
 const score=power(team);
 for(let i=0;i<80;i++){
  const pool=ROSTER.map(h=>h.id);
  const ids=team.map(()=>pool.splice(Math.floor(random()*pool.length),1)[0]);
  if(Math.max(score,power(ids))<=1.15*Math.min(score,power(ids)))return ids;
 }
 return [...team].reverse();
}
export function create(teams,{field=0,lead=0,forms=false,event=null}={}){
 if(event!==null){
  if(typeof event!=='string'||!Object.hasOwn(arenaEvents,event))throw Error('Событие недоступно');
  field=event==='relay'?5:0;
 }
 if(teams.length!==2||!teams.every(validTeam)||!fields[field])throw Error('Состав недоступен');
 // The pilot lends all four abilities and uses a common stat scale on both sides.
 const units=teams.flatMap((ids,side)=>ids.map((id,pos)=>{
  const h=getBeast(id);
  const hp=event==='captain'&&pos===0?Math.round(h.hp*1.5):h.hp;
  return {id:side*4+pos,hero:id,side,pos,hp,max:hp,atk:h.atk,speed:h.speed,
   energy:50,shield:0,mark:null,cast:null,burn:0,stun:0,trap:0,haste:0,rage:0,used:false,form:0};
 }));
 return {...(event?{event}:{}),...(event==='relay'?{captures:[0,0]}:{}),version:VERSION,units,round:1,lead,field,forms,spot:0,walls:field===4?[true,true]:[false,false],
  gauge:[0,0],winner:null,last:[[],[]],beacon:0};
}
export const label=(u,k)=>names[k]||hero(u).skills[k].name;
export const melee=(u,k)=>[0,1].includes(k)&&!['support'].includes(hero(u).role)&&hero(u).skills[k].type!=='shield';
function reach(b,u,k,t){
 return t.hp>0&&(!melee(u,k)||t.pos<2||!cell(b,t.side,t.pos-2));
}
const move=(a,k,t)=>({a:a.id,k,t});
export function choices(b,u,form=false){
 if(!free(b,u)||b.winner!==null||(form&&!canForm(b,u)))return [];
 const side=u.side,foes=alive(b,1-side),allies=alive(b,side);
 const out=['guard','riposte'].map(k=>move(u,k,u.id));
 for(let pos=0;pos<4;pos++)if(u.pos!==pos)out.push(move(u,'shift',pos));
 if(hero(u).role==='tank')for(const v of allies)if(v!==u&&(v.pos%2===u.pos%2||form||u.form))out.push(move(u,'block',v.id));
 if(b.field===5&&(b.event==='relay'||b.round<10&&b.beacon<b.round)&&u.pos===b.spot)out.push(move(u,'take',u.id));
 if(b.gauge[side]>=100)out.push(move(u,'burst',u.id));
 hero(u).skills.forEach((s,k)=>{
  if(s.cost>u.energy||k===3&&s.type==='aoe'&&b.round===10)return;
  if(s.type==='teamheal'||(s.type==='aoe'&&k!==3))out.push(move(u,k,u.id));
  else if(k===3)for(const col of [0,1])out.push(move(u,k,col));
  else for(const t of s.type==='heal'?allies:foes)if(reach(b,u,k,t))out.push(move(u,k,t.id));
 });
 return out.map(o=>form?{...o,form:true}:o);
}
export function valid(b,side,orders){
 if(b.winner!==null||!Array.isArray(orders)||orders.length>2)return false;
 const seen=new Set(),exclusive=new Set();
 for(const o of orders){
  if(!o||!Number.isInteger(o.a)||!Number.isInteger(o.t)||!['number','string'].includes(typeof o.k)||
   Object.keys(o).some(k=>!['a','k','t','form'].includes(k))||('form' in o&&o.form!==true))return false;
  const u=b.units[o.a];
  if(!u||u.side!==side||seen.has(o.a)||!choices(b,u,o.form).some(x=>x.k===o.k&&x.t===o.t))return false;
  if(['shift','burst'].includes(o.k)&&exclusive.has(o.k))return false;
  exclusive.add(o.k);seen.add(o.a);
 }
 return true;
}
export function fallback(b,side){
 return alive(b,side).filter(u=>free(b,u)).sort((a,c)=>a.hp/a.max-c.hp/c.max).slice(0,2).map(u=>move(u,'guard',u.id));
}
export function danger(b,u){
 return alive(b,1-u.side).some(v=>v.cast?.col===u.pos%2)||
  ([1,3].includes(b.field)&&b.spot===u.pos);
}
export const bonus=(u,v)=>v?.mark?combos[v.mark.element+hero(u).element]:null;
export function amount(u,k,v){
 const skill=hero(u).skills[k];
 const mult=k==='burst'?1.45:skill.power*(skill.type==='shield'?.72:1);
 return Math.round(u.atk*mult*(v&&hero(v).e.weak===hero(u).element?1.32:1));
}
function priority(o){
 if(o.k==='shift')return 0;
 if(['block','guard','riposte'].includes(o.k))return 1;
 return 2;
}

export function resolve(state,plans,{timeout=[false,false],capture=false}={}){
 if(state.version!==VERSION||plans.length!==2||!plans.every((p,i)=>valid(state,i,p)))throw Error('Недопустимый приказ');
 const b=structuredClone(state),r=b.round,U=b.units,events=[],frames=[];
 const standing=new Map(),intercepts=new Map(),claimed=[],late=[],charged=new Set();
 const emit=(kind,u,v=u,n=0,msg='')=>events.push({kind,a:u.id,t:v.id,n,msg});
 const frame=()=>{if(capture)frames.push({end:events.length,state:structuredClone(b)})};
 const ordered=(u,v)=>(v.speed+(v.haste?2:0))-(u.speed+(u.haste?2:0))||
   (u.side===v.side?u.pos-v.pos:u.side===(b.lead+r-1)%2?-1:1);
 const orders=plans.flat().sort((x,y)=>priority(x)-priority(y)||ordered(U[x.a],U[y.a]));
 const delayed=U.filter(u=>u.hp&&u.cast).sort(ordered);
 function rage(u){
  if(b.forms&&!u.used&&!charged.has(u.id)&&u.rage<2){u.rage++;charged.add(u.id);emit('rage',u)}
 }
 function heal(u,v,n){
  const gain=Math.min(v.max-v.hp,n);
  v.hp+=gain;emit('heal',u,v,gain);
 }
 function ward(u,v,n){
  const gain=Math.min(v.max-v.shield,n);
  v.shield+=gain;emit('shield',u,v,gain);
 }
 function damage(u,v,n,msg=''){
  const absorb=Math.min(n,v.shield);
  v.shield-=absorb;
  if(v.boon)v.boon=Math.max(0,v.boon-absorb);
  if(absorb)emit('absorb',u,v,absorb);
  const loss=Math.min(n-absorb,v.hp);
  v.hp-=loss;emit('damage',u,v,loss,msg);
  if(!v.hp){
   if(v.cast&&u.side!==v.side)rage(u);
   v.cast=null;emit('ko',u,v);
  }
  return loss;
 }
 function mark(u,v){
  const el=hero(u).element,combo=bonus(u,v);
  if(!combo){v.mark={element:el,until:r+1};return}
  v.mark=null;rage(u);emit('combo',u,v,0,combo);
  if(el==='volt'||el==='wind'){
   const near=cell(b,v.side,v.pos^(el==='volt'?1:2));
   if(near){
    if(el==='volt')damage(u,near,Math.round(u.atk*.65),combo);
    else near.burn=2;
   }
  }else if(el==='ember'){
   v.shield=Math.floor(v.shield/2);
   if(v.boon)v.boon=Math.min(v.boon,v.shield);
  }
  else if(el==='terra')v.trap=r+1;
  else if(v.shield){v.shield=0;v.boon=0}
  else v.haste=0;
 }
 function signature(effect,u,target){
  const rival=target.side!==u.side?target:alive(b,1-u.side)[0];
  const ally=target.side===u.side?target:alive(b,u.side).sort((a,c)=>a.hp/a.max-c.hp/c.max)[0];
  switch(effect){
   case 'burn':if(rival?.hp)rival.burn=2;break;
   case 'cleanse':ally.mark=null;ally.burn=ally.stun=ally.trap=0;emit('cleanse',u,ally);break;
   case 'ward':ward(u,u,Math.round(u.max*.13));break;
   case 'haste':u.haste=3;break;
   case 'charge':u.energy=Math.min(100,u.energy+14);break;
   case 'steal':if(rival?.hp){
    const x=Math.min(rival.energy,12);rival.energy-=x;u.energy=Math.min(100,u.energy+x);
    emit('steal',u,rival,x);
   }break;
   case 'lumen':heal(u,ally,Math.round(u.atk*.7));break;
  }
 }
 function strike(u,target,k,factor=1,area=false){
  let v=target;
  const close=melee(u,k);
  if(!area&&!close&&b.walls[v.side]&&v.pos===b.spot){
   b.walls[v.side]=false;emit('wall',u,v);return;
  }
  const tank=intercepts.get(v.id);
  if(!area&&tank?.hp&&tank.stun!==r+1&&(tank.pos%2===v.pos%2||tank.form)){
   intercepts.delete(v.id);emit('block',tank,v);rage(tank);v=tank;
  }
  const skill=hero(u).skills[k];
  if(!area)mark(u,v);
  const n=damage(u,v,Math.round(amount(u,k,v)*factor));
  if(k!=='burst')b.gauge[u.side]=Math.min(100,b.gauge[u.side]+(hero(v).e.weak===hero(u).element?25:12));
  if(skill?.type==='drain')heal(u,u,Math.round(n*.62));
  if(skill?.effect)signature(skill.effect,u,v);
  if(!v.hp)return;
  if(skill?.type==='stun'&&v.stun!==r&&v.stun!==r+1){
   if(v.cast){v.cast=null;rage(u);emit('interrupt',u,v)}
   v.stun=r+1;emit('stun',u,v);
  }
  if(close&&!area&&target===v&&standing.delete(v.id)&&v.stun!==r+1){
   emit('riposte',v,u);damage(v,u,amount(v,0,u),'Контратака');
  }
 }
 function shift(u,pos){
  const other=cell(b,u.side,pos);
  if(other)other.pos=u.pos;
  u.pos=pos;emit('shift',u,other||u,pos);
 }
 function execute({a,k,t,form}){
  const u=U[a],v=U[t],side=u.side;
  if(!u.hp)return;
  if(form){u.used=true;u.rage=0;u.form=2;emit('form',u)}
  emit('act',u,u,0,label(u,k));
  if(k==='shift'){
   if(u.trap===r||cell(b,side,t)?.trap===r){late.push([u,t]);emit('trap',u)}
   else shift(u,t);
   return;
  }
  if(k==='guard'){
   ward(u,u,Math.round(u.max*.30));
   if(!timeout[side])u.energy=Math.min(100,u.energy+18);
   return;
  }
  if(k==='block'){intercepts.set(t,u);return}
  if(k==='riposte'){standing.set(a,true);return}
  if(k==='take'){claimed.push(u);return}
  if(k==='burst'){
   b.gauge[side]=0;
   for(const enemy of alive(b,1-side))strike(u,enemy,k,1,true);
   return;
  }
  const skill=hero(u).skills[k];
  const column=k===3&&skill.type==='aoe';
  if(u.energy<skill.cost||(!column&&!reach(b,u,k,v))){emit('miss',u);return}
  u.energy=Math.min(100,u.energy-skill.cost+(k===0?18:0));
  if(column){u.cast={col:t};emit('cast',u,u,t);return}
  if(skill.type==='teamheal')for(const ally of alive(b,side))heal(u,ally,amount(u,k));
  else if(skill.type==='heal'){
   heal(u,v,amount(u,k));
   signature(skill.effect,u,v);
  }else if(skill.type==='aoe'){
   for(const enemy of alive(b,1-side))strike(u,enemy,k,1,true);
  }else if(u.form&&u.hero===0&&k===0){
   const row=alive(b,1-side).filter(x=>x.pos>>1===v.pos>>1);
   for(const x of row)strike(u,x,k,1/row.length,true);
  }else{
   strike(u,v,k);
   if(skill.type==='shield')for(const ally of alive(b,side))ward(u,ally,Math.round(u.atk*.75));
  }
 }
 for(const o of orders){execute(o);frame()}
 for(const u of delayed)if(u.hp&&u.cast){
  const col=u.cast.col;u.cast=null;
  emit('fire',u,u,col,hero(u).skills[3].name);
  for(const v of alive(b,1-u.side))if(v.pos%2===col)strike(u,v,3,1.35,true);
  frame();
 }
 // Environment pulses are simultaneous even when the first one kills a squad.
 for(const side of [0,1]){
  const v=cell(b,side,b.spot);
  if(!v)continue;
  if(b.field===2)heal(v,v,Math.round(v.max*.2));
  if(b.field===1||b.field===3){
   damage(v,v,Math.round(v.max*.2),fields[b.field][0]);
   const other=cell(b,side,b.spot^1);
   if(b.field===3&&other)damage(other,other,Math.round(other.max*.12),'Разряд');
  }
 }
 for(const u of U)if(u.hp&&u.burn){damage(u,u,7,'Горение');u.burn--}
 for(const [u,pos] of late)if(u.hp)shift(u,pos);
 for(const u of U)if(u.boon){u.shield=Math.max(0,u.shield-u.boon);u.boon=0}
 const contenders=claimed.filter(u=>u.hp&&u.pos===b.spot&&u.stun!==r+1);
 if(contenders.length===1){
  const u=contenders[0];b.beacon=r+1;emit('capture',u);
  if(b.event==='relay')b.captures[u.side]++;
  for(const v of alive(b,u.side)){v.boon=Math.min(v.max-v.shield,Math.round(v.max*.2));ward(u,v,v.boon)}
 }else if(contenders.length)emit('tie',contenders[0]);
 for(const u of U){
  if(u.mark?.until<=r)u.mark=null;
  if(u.haste)u.haste--;
  if(u.form)u.form--;
  if(u.hp)u.energy=Math.min(100,u.energy+12);
 }
 const hp=side=>alive(b,side).reduce((s,u)=>s+u.hp,0);
 const max=side=>U.filter(u=>u.side===side).reduce((s,u)=>s+u.max,0);
 if(b.event==='captain'&&Boolean(U[0].hp)!==Boolean(U[4].hp)){
  b.winner=U[0].hp?0:1;
 }else if(b.event==='relay'&&hp(0)&&hp(1)&&b.captures[0]!==b.captures[1]&&(r===10||Math.max(...b.captures)>=3)){
  b.winner=b.captures[0]>b.captures[1]?0:1;
 }else if(!hp(0)||!hp(1)||r===10||(b.event==='captain'&&!U[0].hp&&!U[4].hp)){
  const diff=hp(0)*max(1)-hp(1)*max(0);
  b.winner=diff===0?2:diff>0?0:1;
 }else b.round++;
 if(b.field!==4)b.spot=(b.spot+1)%(b.field===5&&b.event!=='relay'?2:4);
 b.last=structuredClone(plans);
 frame();
 return {state:b,events,frames};
}

// Pick a pair, not two independent winners. All inputs are public (including
// the previous revealed round). The RNG is supplied by the caller.
export const BOT_VERSION=2;
function comboWeight(element,target,forms){
 // Breaking an empty shield earns little unless the hero can earn rage.
 if(element==='shade'&&!target.shield&&!target.haste)return .24;
 if(element==='ember'&&!target.shield&&!forms)return .3;
 return 1;
}
function possibleFocus(b,u,foes){
 if(u.pos>1||u.shield||u.hp<u.max*.7)return false;
 let first=0,second=0;
 for(const enemy of foes){
  if(!free(b,enemy)||!melee(enemy,0))continue;
  const k=melee(enemy,1)&&hero(enemy).skills[1].cost<=enemy.energy?1:0;
  const n=amount(enemy,k,u);
  if(n>first){second=first;first=n}
  else second=Math.max(second,n);
 }
 return first+second>=u.hp;
}
function jointScore(a,b,style){
 const x=a.o,y=b.o;
 if(x.k===y.k&&['shift','burst'].includes(x.k))return -Infinity;
 let score=a.score+b.score;
 if(a.heal&&b.heal){
  // Two healers often compete to restore the same missing HP.
  if(a.area||b.area||x.t===y.t)score-=Math.min(a.score,b.score)*.85;
  else score-=17;
 }
 if(a.defensive&&b.defensive)score-=style===1?10:29;
 if(x.k==='shift'&&x.t===b.u.pos&&y.k==='take'||
    y.k==='shift'&&y.t===a.u.pos&&x.k==='take')score-=65;
 if(a.hit&&b.hit&&x.t===y.t){
  const [first,second]=a.speed>b.speed||a.speed===b.speed&&a.u.pos<b.u.pos?[a,b]:[b,a];
  const hp=a.target.hp+a.target.shield;
  if(first.hit>=hp)return score-Math.max(25,second.score*.8);
  if(first.hit+second.hit>=hp)score+=style===0?31:23;
  else score+=style===0?14:3;
  if(!first.combo&&combos[first.element+second.element])
   score+=(style===2?42:18)*comboWeight(second.element,a.target,second.rage);
  if(first.type==='stun'&&second.type==='stun')score-=12;
  if(first.target.shield&&first.hit>first.target.shield)score+=6;
 }
 return score;
}
export function plan(b,side,style,random){
 const allies=alive(b,side),foes=alive(b,1-side);
 const previous=b.last[1-side],pools=[];
 const supportHeavy=allies.length>1&&allies.every(u=>hero(u).role==='support');
 const healWeight=supportHeavy&&style!==1&&b.round<9?.58:1;
 for(const u of allies){
  if(!free(b,u))continue;
  const form=canForm(b,u),actor=hero(u),risk=danger(b,u),pool=[];
  const repeated=previous.some(p=>p.t===u.id&&[0,1].includes(p.k)&&melee(b.units[p.a],p.k));
  const urgent=risk&&!u.shield;
  const exposed=style!==0&&possibleFocus(b,u,foes);
  const rage=b.forms&&u.hero===0&&!u.used;
  // Charging the shared gauge matters more once a spread attack can
  // finish a wounded enemy or put the next burst in reach.
  const spread=style===0?.37:style===2?.27:.32;
  for(const o of choices(b,u,form)){
   const {k,t}=o,v=b.units[t],s=actor.skills[k],type=s?.type;
   const heal=type==='heal'||type==='teamheal';
   const area=k==='burst'||type==='aoe'||type==='teamheal';
   const defensive=heal||['shift','guard','block','take','riposte'].includes(k);
   let score=0,hit=0,combo=false;
   if(k==='shift'){
    const swap=cell(b,side,t);
    if(urgent&&t%2!==u.pos%2&&(!swap||swap.hp+swap.shield>u.hp+12))score=54;
    if(b.field===2&&t===b.spot&&u.hp/u.max<.65)score+=30;
    if(exposed&&swap&&swap.hp+swap.shield>u.hp+10&&swap.pos>=2)score+=style===3?55:33;
    if(u.trap===b.round||swap?.trap===b.round)score=0;
   }else if(k==='guard'){
    score=(urgent?45:0)+(u.hp/u.max<.35?14:0)+(style===1?12:0);
    if(exposed)score+=style===1?45:23;
    if(u.shield>u.max*.4)score-=24;
   }else if(k==='take'){
    const rival=cell(b,1-side,b.spot);
    const contested=rival&&free(b,rival);
    score=allies.length*13+(style===1?13:0)-(contested?8:0);
    if(b.event==='relay')score+=contested?25:80;
   }else if(k==='burst'){
    score=foes.reduce((sum,t)=>sum+Math.min(t.hp+t.shield,amount(u,k,t))*.78,0)+10;
   }else if(k==='block'){
    score=(v.hp/v.max<.45&&u.hp+u.shield>v.hp?38:0)+(style===1?25:0);
    if(previous.some(p=>p.t===t&&[0,1].includes(p.k)))score+=19;
    if(v.cast)score+=24;
   }else if(k==='riposte')score=repeated||exposed?(style===3?60:25):6;
   else if(type==='heal'){
    score=Math.min(v.max-v.hp,amount(u,k))*(style===1?1.32:.93);
    if(v.hp/v.max<.32)score+=11;
   }else if(type==='teamheal'){
    const gain=amount(u,k);
    score=allies.reduce((n,x)=>n+Math.min(x.max-x.hp,gain),0)*(style===1?.58:.42);
   }else if(type==='aoe'){
    const targets=k===3?foes.filter(x=>x.pos%2===t):foes;
    const rate=k===3?.66:spread+(b.gauge[side]&&b.gauge[side]<100?.066:0);
    score=targets.reduce((sum,x)=>{
     const n=amount(u,k,x),hp=x.hp+x.shield;
     return sum+Math.min(hp,n)*rate+(hp<=n?15:0);
    },0);
    if(k===3&&targets.length)score+=8;
    if(style===3&&k===3&&previous.some(p=>p.k==='shift'&&p.t%2===t))score+=13;
   }else{
    hit=amount(u,k,v);
    score=hit*.78+(1-v.hp/v.max)*(style===0?32:11);
    if(type==='shield')score+=style===1?27:9;
    if(type==='stun')score+=v.cast?60:v.stun===b.round?0:12;
    combo=!!bonus(u,v);
    if(combo)score+=(style===2?42:21)*comboWeight(actor.element,v,rage);
    else if(style===2&&allies.some(x=>x!==u&&combos[actor.element+hero(x).element]))score+=6;
    if(v.hp+v.shield<=hit)score+=29;
    if(k===0&&u.energy>=42&&u.energy<72)score+=style===3?25:12;
    if(!melee(u,k)&&b.walls[v.side]&&v.pos===b.spot){score=5;hit=0}
    if(style===3&&previous.some(p=>p.k==='guard'&&p.a===t)&&v.shield)score-=21;
    if(style===3&&previous.some(p=>p.k==='riposte'&&p.a===t)&&melee(u,k))score-=25;
   }
   if(b.event==='relay'){
    if(type==='stun'&&v?.pos===b.spot)score+=36;
   }
   if(b.event==='captain'){
    if(!area&&!defensive&&v?.id===(1-side)*4)score+=34;
    if((k==='block'||heal)&&v?.id===side*4&&v.hp<v.max*.7)score+=25;
    if(k==='guard'&&u.id===side*4&&u.hp<u.max*.5)score+=30;
   }
   if(heal)score*=b.round===10?1.35:healWeight;
   pool.push({o,u,hit,combo,type,target:v,heal,area,defensive,rage,element:actor.element,
    speed:u.speed+(u.haste?2:0),score:score+random()*31});
  }
  pool.sort((x,y)=>y.score-x.score);
  pools.push(pool.slice(0,5));
 }
 if(!pools.length)return [];
 if(pools.length===1)return [pools[0][0].o];
 let best=-Infinity,result;
 for(let i=0;i<pools.length;i++)for(let j=i+1;j<pools.length;j++){
  for(const a of pools[i])for(const c of pools[j]){
   const score=jointScore(a,c,style);
   if(score>best){result=[a.o,c.o];best=score}
  }
 }
 return result;
}

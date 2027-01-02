import {canUpgrade,CHESTS,levelCost,cardNeed,chestCapacity} from './meta.mjs';
import {getBeast} from './data.mjs';

// A duel advances only the local guide. Campaign rewards, counters, rating
// and collection rights are deliberately outside this operation.
export function finishDuel(s,match,rounds,{replay=false}={}){
 if(replay||s.finishedBattle||!['public','bot','friend'].includes(match?.mode)||
    match.cup||match.state?.event||match.end?.reason!=='Итог'||
    ![0,1,2].includes(match.end.winner)||match.state?.winner!==match.end.winner||
    ![0,1].includes(match.side)||!rounds.length||match.rounds!==rounds.length)return false;
 const side=match.side;
 if(!rounds.some(h=>!h.timeout?.[side]&&h.plans[side].length))return false;
 s.finishedBattle=true;
 return true;
}

export function journey(s,now=Date.now()){
 const levelled=Object.values(s.owned).some(o=>o.level>1);
 const trained=(s.academy&1536)===1536; // Both interception lessons, IDs 9 and 10.
 const steps=[trained||!!s.finishedBattle,!!s.openedChest,levelled],stage=steps.indexOf(false);
 const hero=s.team.find(id=>canUpgrade(s,id))??Object.keys(s.owned).map(Number).find(id=>canUpgrade(s,id));
 const cost=c=>c.readyAt&&c.readyAt<=now?0:CHESTS[c.type].keys;
 const chest=s.chests.slice().sort((a,b)=>cost(a)-cost(b)||(a.readyAt||Infinity)-(b.readyAt||Infinity))[0];
 const gift=(!chest||cost(chest)>s.keys)&&!s.daily.freeChest&&s.chests.length<chestCapacity(s);
 return {steps,stage,hero,chest,gift};
}
export function badge(s){
 const {stage,steps}=journey(s);
 const school=stage<0;
 const stars=(s.academy||0).toString(2).split('1').length-1;
 const progress=school?stars+' / 11':steps.filter(Boolean).length+' / 3';
 return '<button data-act="journey" class="path-entry" aria-label="'+
  (school?'Школа арены':'Первые шаги')+' · '+progress+'">'+
  '<i aria-hidden="true">'+(school?'★':'⚑')+'</i><b>'+(school?'Школа':'Старт')+'</b><small>'+progress+'</small></button>';
}
export function guide(s){
 const {steps,stage,hero,chest,gift}=journey(s);
 const names=['Заверши бой','Открой сундук','Усиль героя'];
 let action='',detail='';
 if(stage===0){
  action='<button class="btn line full" data-act="battle" data-mode="campaign">Кампания · Глава '+s.stage+'</button>';
  detail='Спаси двух союзников в школе, сыграй бой в кампании или заверши обычную дуэль. В дуэли отдай хотя бы один приказ.';
 }else if(stage===1){
  if(gift){
   action='<button class="btn primary full" data-act="firstGift">Забрать бесплатный сундук</button>';
   detail='Сегодня доступен полевой сундук. Подожди минуту после запуска таймера или потрать один ключ.';
  }else if(chest){
   action='<button class="btn primary full" data-act="firstBox">'+CHESTS[chest.type].name+'</button>';
   detail=chest.readyAt&&chest.readyAt<=Date.now()?'Сундук уже готов. Забери награды бесплатно.':
    'Выбери бесплатное открытие по таймеру или используй ключи. Ключей в запасе · '+s.keys+'.';
  }else{
   action='<button class="btn primary full" data-nav="vault">В хранилище</button>';
   detail='В хранилище можно взять сундук из резерва. За победу в кампании ты получишь ещё один.';
  }
 }else if(stage===2&&hero!=null){
  const b=getBeast(hero),level=s.owned[hero].level,cost=levelCost(level,b.rarity);
  action='<button class="btn primary full" data-act="firstLevel">'+b.name+' · к улучшению</button>';
  detail='Для следующего уровня нужно '+cost.gold+' золота, '+cost.essence+' эссенции и '+cardNeed(level,b.rarity)+' карт. Подтверди улучшение в карточке героя.';
 }else if(stage===2){
  action='<button class="btn primary full" data-nav="collection">К коллекции</button>';
  detail='Посмотри, каких ресурсов не хватает. В заданиях и сундуках есть карты, золото и эссенция.';
 }else detail='Твой отряд готов. В школе арены за один, два или три раунда можно испытать связки, перехват и ярость.';
 return '<div class="stack path-guide"><div class="path-steps">'+names.map((name,i)=>
  '<div class="'+(steps[i]?'done':i===stage?'now':'')+'"><b>'+(steps[i]?'✓':i+1)+'</b>'+name+'</div>').join('')+
  '</div><p>'+detail+'</p>'+(stage===0?'':action)+
  '<a href="./duel.html?play=academy" class="btn full '+(stage<=0?'primary':'line')+'">'+
   (stage===0?'Научиться перехвату':'Школа арены · 11 задач')+'</a>'+
   (stage===0?action+'<a class="btn line full" href="./duel.html">Сразу в дуэль</a>':'')+'</div>';
}
export function compact(n){
 if(!Number.isFinite(n)||Math.abs(n)<10000)return Number(n).toLocaleString('ru-RU');
 const unit=Math.min(5,Math.floor(Math.log10(Math.abs(n))/3));
 const value=n/1000**unit;
 const scale=Math.abs(value)<10?10:1;
 return (Math.trunc(value*scale)/scale).toLocaleString('ru-RU')+['','К','М',' млрд',' трлн',' квадр.'][unit];
}

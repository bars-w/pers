import {academy,drills} from './challenges.mjs';
import {fields,styles,hero} from './tactics.mjs';
import {styles as guidance,health,review} from './practice.mjs';

export const completed=(stars,i)=>!!(stars&(1<<i));
export const progress=stars=>academy.filter(i=>completed(stars,i)).length+' / '+academy.length;
export function school(stars,current){
 return '<div class="lesson-progress">Звёзды <strong>★ '+progress(stars)+'</strong></div>'+
  '<p>Завершите бой и выполните цель. Каждая задача занимает от одного до трёх раундов. Все открыты с начала игры.</p>'+
  '<div class="lessons">'+academy.map((i,n)=>{
   const d=drills[i],done=completed(stars,i);
   return '<button data-cmd="drill'+i+'" class="lesson'+(i===current?' current':'')+'">'+
    '<span class="lesson-number">'+(done?'★':n+1)+'</span><span><b>'+d.name+'</b><small>'+d.goal+'</small></span>'+
    '<img src="art/faces/'+d.teams[0][0]+'.webp" alt=""></button>';
  }).join('')+'</div>';
}
export function setup(config,timed){
 const {field,style,forms,lead,enemy}=config;
 const select=(type,i,selected,body)=>'<button data-cmd="'+type+i+'" aria-pressed="'+(i===selected)+'">'+body+'</button>';
 return '<h3>Арена</h3><div class="grids fields">'+fields.map(([name],i)=>select('field-',i,field,
  '<span class="location field'+i+'">'+name+'</span>')).join('')+'</div><p>'+fields[field][1]+'</p>'+
  '<h3>Стиль ИИ</h3><div class="grids">'+styles.map((name,i)=>select('style-',i,style,name)).join('')+
  '</div><p>'+guidance[style]+'</p><div class="sparring">'+
  enemy.map(id=>'<img alt="'+hero({hero:id}).name+'" title="'+hero({hero:id}).name+'" src="art/faces/'+id+'.webp">').join('')+
  '<button data-cmd="shuffle">Сменить отряд ИИ</button></div>'+
  '<div class="grids options">'+select('forms-',+forms,1,'Ярость · '+(forms?'вкл':'выкл'))+
  select('timer-',+timed,1,'Таймер · '+(timed?'15 с':'нет'))+'</div>'+
  '<button data-cmd="lead">⚑ Равная скорость · '+(lead?'ИИ ходит первым':'вы ходите первыми')+'</button>'+
  '<button data-cmd="start" class="gold">Начать тренировку</button>'+
  '<small>Составы и уровни сохраняются, пока вы их не меняете. Текущая тренировка завершится.</small>';
}
export function resultStats(b,side,history){
 const {totals,pivot}=review(history,side);
 const left=health(b,side),right=health(b,1-side);
 const line=(label,a,c)=>'<div class="comparison"><b>'+a+'</b><span>'+label+'</span><b>'+c+'</b></div>';
 const names={damage:'Урон врагу',heal:'Лечение',absorb:'Поглощено',losses:'Выбыло',combos:'Связки',misses:'Промахи'};
 return '<div class="review">'+line('Отряды','Вы','Соперник')+
  line('Здоровье',left.hp+' / '+left.max,right.hp+' / '+right.max)+
  line('Осталось',left.percent+'%',right.percent+'%')+
  Object.entries(names).map(([k,label])=>line(label,totals[side][k],totals[1-side][k])).join('')+
  '</div>'+(pivot?'<p><b>Раунд '+pivot.round+'</b> · '+pivot.tip+'</p>':'');
}
export function lessonCard(i,done,stars){
 const {goal,clue}=drills[i];
 return '<div class="lesson-result">'+(done?'<b>★ Цель выполнена · '+progress(stars)+'</b>':'<b>☆ '+goal+'</b>')+
  '</div>'+(done?'':'<details><summary>Подсказка</summary><p>'+clue+'</p></details>');
}

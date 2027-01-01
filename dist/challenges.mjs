import {create,valid,resolve,plan,rng} from './tactics.mjs';

// Each position uses ordinary combat rules, including the opponent's responses.
// IDs 0 and 1 belong to the two original comeback puzzles.
const o=(a,k,t=a)=>({a,k,t});
const four=[0,1,2,3],duo=[2,5,1,0];
export const drills=[
 {name:'Прервать дыхание',hint:'Вулкано бьёт по колонке. Спасите Зика и прервите удар.',
  goal:'Сорвите дыхание Вулкано и победите.',
  clue:'Брум может перехватить выстрел по Зику. Пока Зик быстрее Вулкано, его стан прервёт дыхание.',
  teams:[[1,0,3,2],[14,2,1,3]],round:9,hp:[90,0,18,0,65,41,26,0],
  setup:{4:{cast:{col:0}}},orders:[[o(5,0,2)],[o(5,0,2),o(6,0,0)]],counter:o(6,'shift',0),
  star:(_,events)=>events.some(e=>e.kind==='interrupt'&&e.t===4)},
 {name:'Цепная молния',hint:'Брум отмечен водой. Попробуйте вывести из боя сразу двоих.',
  goal:'Победите с помощью цепной молнии.',
  clue:'Пусть Зик ударит Брума, пока за ним тянется вода. Нери может ударить дальнюю цель.',
  teams:[[2,3,1,0],[1,0,2,3]],round:10,hp:[25,14,0,0,12,10,42,0],
  setup:{4:{mark:{element:'tide',until:10}}},orders:[[o(6,0,1)]],counter:o(5,'shift',3),
  star:(_,events)=>events.some(e=>e.a===1&&e.kind==='combo')},
 {name:'Первая искра',hint:'У Искры 50 ϟ энергии. Потратьте 28 ϟ на «Выпад» по Бруму.',
  goal:'Победите Брума одним ударом.',
  clue:'Искра быстрее, но пережить ответ не сможет. Базовая атака нанесёт 28 урона, а выпад — 46.',
  teams:[four,[1,0,2,3]],round:10,hp:[12,0,0,0,40,0,0,0],orders:[[o(4,0,0)]]},
 {name:'Лавовый мост',hint:'Лава ранит Искру. Защитите её, затем выберите Зика.',
  goal:'Выиграйте, сохранив обоих героев.',
  clue:'Лава ударит даже после победы над последним врагом. Уйдите с клетки или поставьте щит. Молния сильнее воды.',
  field:1,teams:[[0,3,2,1],[2,1,0,3]],round:10,hp:[12,22,0,0,32,0,0,0],
  orders:[[o(4,0,0)]],star:b=>b.units[0].hp&&b.units[1].hp},
 {name:'Свет маяка',hint:'Брум тянется к маяку. Оглушение помешает ему оспорить захват.',
  goal:'Захватите маяк и выиграйте.',
  clue:'Искра уже на нужной клетке. Выберите «Маяк», затем Зик может оглушить Брума. Щит действует следующий раунд.',
  field:5,teams:[[0,3,2,1],[1,2,0,3]],round:9,hp:[52,45,0,0,54,24,0,0],
  orders:[[o(4,'take'),o(5,0,1)],[o(5,0,1)]],
  star:(_,events)=>events.some(e=>e.kind==='capture'&&e.a<4)},
 {name:'Две стихии',hint:'Искра бьёт по метке земли. Брум прикрывает Зика.',
  goal:'Превратите обоих героев и победите.',
  clue:'Искра завершит связку, а Брум перехватит выстрел Нери. В следующем раунде нажмите «Ярость» перед приказом каждого из них. Брум сможет защитить Нери через колонку.',
  teams:[four,[7,3,2,14]],round:8,hp:[97,112,20,20,74,63,45,46],
  setup:{0:{rage:1},1:{rage:1},4:{mark:{element:'terra',until:8},shield:24}},
  orders:[[o(6,0,3)],[o(6,0,2)],[o(7,0,0)]],forms:true,star:b=>b.units[0].used&&b.units[1].used},
 {name:'Отзвук грома',hint:'Даже соседняя клетка под ударом грозы. Спасите двоих.',
  goal:'Победите без потерь.',
  clue:'Клетка грозы бьёт по обеим сторонам. Готовая защита Брума поглотит первый разряд. Искра может уйти в дальний ряд.',
  field:3,teams:[[1,0,2,3],[7,2,0,1]],round:10,hp:[19,7,0,0,20,0,0,0],
  orders:[[o(4,0,0)]],star:b=>b.units[0].hp&&b.units[1].hp},
 {name:'Трещина в стене',hint:'Стена выдержит только один выстрел. Время на два приказа.',
  goal:'Пробейте укрытие и победите.',
  clue:'Оба целителя стреляют быстрее Брума. Один разрушит стену, второй добьёт цель.',
  field:4,teams:[duo,[1,0,2,3]],round:10,hp:[13,11,0,0,18,0,0,0],
  orders:[[o(4,0,1)]],star:(_,events)=>events.some(e=>e.kind==='wall'&&e.a<4)},
 {name:'Под сакурой',hint:'Цветок лечит бойца в своей клетке. Поменяйте Нери и Брума местами.',
  goal:'Вылечите Нери цветком и победите.',
  clue:'Используйте манёвр, чтобы поменять Нери и Брума местами. Затем дайте Бруму приказ атаковать.',
  field:2,teams:[[1,0,2,3],[7,0,2,3]],round:10,hp:[44,0,6,0,34,0,0,0],
  orders:[[o(4,0,0)]],star:(_,events)=>events.some(e=>e.kind==='heal'&&e.a===2&&e.t===2&&e.n>0)},
 {name:'Прикрой Зика',hint:'Нери целится в Зика. Выберите «Перехват», затем Зика.',
  goal:'Перехватите выстрел Нери по Зику.',
  clue:'Зик оглушён. Защита спасает самого Брума, а «Перехват» — союзника за ним.',
  teams:[[1,0,3,2],[2,0,1,3]],round:10,hp:[90,0,10,0,30,0,0,0],
  setup:{2:{stun:10}},orders:[[o(4,0,2)]],
  star:(_,events)=>events.some(e=>e.kind==='block'&&e.t===2)},
 {name:'Другая колонка',hint:'Нери целится в Искру. Как спасти её от выстрела?',
  goal:'Примите удар вместо Искры.',
  clue:'Брум теперь справа. Выберите «Перехват» и укажите Искру за его спиной.',
  teams:[[3,1,2,0],[2,0,1,3]],round:10,hp:[0,90,0,10,30,0,0,0],
  setup:{3:{stun:10}},orders:[[o(4,0,3)]],
  star:(_,events)=>events.some(e=>e.kind==='block'&&e.t===3)}
];
export const academy=[9,10,2,3,8,7,6,4,1,0,5];
export function challenge(i,counter=false){
 const d=drills[i],state=create(d.teams,{field:d.field,forms:d.forms});
 state.round=d.round;
 state.units.forEach((v,n)=>{
  v.hp=d.hp[n];
  if(d.setup?.[n])Object.assign(v,structuredClone(d.setup[n]));
 });
 return {state,orders:response(i,state,counter)};
}
export function response(i,state,counter=false){
 const d=drills[i],step=state.round-d.round;
 const script=structuredClone(d.orders[step]||[]);
 if(d.counter&&counter&&!step)script.push({...d.counter});
 // A player can remove a scripted actor or move its target out of reach.
 // Re-plan from public state alone when this happens.
 return valid(state,1,script)?script:plan(state,1,0,rng(128*(i+1)+step));
}
export function solved(i,b,history){
 if(b.winner!==0||!history.length)return false;
 const events=history.flatMap(h=>resolve(h.before,h.plans,{timeout:h.timeout}).events);
 return !drills[i].star||!!drills[i].star(b,events);
}
export function lessonHint(i,b,actor){
 const d=drills[i];
 if(i===3&&actor?.id===1)return 'Молния сильнее воды. Ударьте Зиком по Нери.';
 if(b.round===d.round)return d.hint;
 if(i===5&&b.round===9){
  if(!actor||![0,1].includes(actor.id))return 'Выберите Искру или Брума с полной шкалой ярости.';
  if(actor.rage<2)return 'Не хватило ярости. В «Ходах» проверьте связку и перехват.';
  return actor.id===0?'Включите «Ярость». Атака Искры заденет обоих в первом ряду.':'Включите «Ярость». Прикройте Нери в другой колонке.';
 }
 if(i===5)return 'Второй раунд формы. Попробуйте ударить по всем.';
 if(i===0)return 'Зик может ударить по всем. Отток восстановит здоровье Брума.';
 return d.goal;
}

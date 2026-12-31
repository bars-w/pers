import {create} from './tactics.mjs';

// Fixed late-game positions for the training menu and deterministic acceptance tests.
export const drills=[
 {name:'Прервать дыхание',hint:'Вулкано бьёт по колонке. Спасите Зика и прервите удар.',
  teams:[[1,0,3,2],[14,2,1,3]],round:9,hp:[90,0,18,0,65,41,26,0],
  effect:{cast:{col:0}},orders:[{a:5,t:2,k:0}],counter:{a:6,k:'shift',t:0}},
 {name:'Цепная молния',hint:'Брум отмечен водой. Попробуйте вывести из боя сразу двоих.',
  teams:[[2,3,1,0],[1,0,2,3]],round:10,hp:[25,14,0,0,12,10,42,0],
  effect:{mark:{element:'tide',until:10}},orders:[{a:6,t:1,k:0}],counter:{a:5,k:'shift',t:3}}
];
export function challenge(i,counter=false){
 const d=drills[i],state=create(d.teams);
 state.round=d.round;
 state.units.forEach((v,n)=>v.hp=d.hp[n]);
 Object.assign(state.units[4],structuredClone(d.effect));
 return {state,orders:counter?[...d.orders,d.counter]:d.orders};
}

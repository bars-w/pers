// Browser entry for the game. A single shared table is read by makeCreature.
// Each requested hero brings its four mesh qualities together. Unlit geometry
// remains playable when an optional download is interrupted.
const rows=[];
const pending=new Map();
export default rows;
async function load(id){
 if(rows[id])return;
 if(!pending.has(id)){
  const request=import('./art/shade/'+id+'.mjs')
    .then(({default:row})=>{rows[id]=row})
    .catch(()=>{}) // model construction tolerates missing occlusion
    .finally(()=>pending.delete(id));
  pending.set(id,request);
 }
 return pending.get(id);
}
export async function lightHeroes(ids,active=()=>true){
 const queue=[...new Set(ids)];
 async function next(){
  while(queue.length&&active())await load(queue.shift());
 }
 await Promise.all([next(),next()]);
}

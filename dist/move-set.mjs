export function moveFor(b,index){
 if(index==='guard')return 'guard';
 if(index==='burst')return 'nova';
 let sk=b.skills[index];
 if(index===3)return {ember:'inferno',wind:'cyclone',volt:'thunder',tide:'tide',lumen:'radiance',shade:'eclipse',terra:'quake'}[b.element];
 if(index===2)return {aoe:'sweep',drain:'siphon',teamheal:'bloom'}[sk.type];
 if(index===1)return {damage:'pounce',stun:'bind',shield:'slam',heal:'bless'}[sk.type];
 return {assault:'slash',tank:'punch',control:'claw',support:'spark'}[b.role]
}
export const melee=new Set(['punch','slash','pounce','slam','claw']);

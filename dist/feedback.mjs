// Display numbers are deltas after caps. Burn application is a warning, not a hit.
const names={
 break:'ПРОБОЙ',stun:'ОГЛУШЕНИЕ',skip:'ПРОПУСК',burn:'ПОДЖОГ',
 haste:'БЫСТРЕЕ',cleanse:'ОЧИЩЕНИЕ'
};
const colors={
 heal:'#80ffac',shield:'#94ddff',absorb:'#8ce7ff',stun:'#ffc45c',break:'#ffc45c',
 skip:'#ffe4a8',burn:'#ff9057',burnTick:'#ff9057',haste:'#74ffe3',cleanse:'#cefff1',
 steal:'#da9dff',charge:'#9bedff'
};
export const eventColor=(e,base)=>colors[e.kind]||base;
export function eventText(e){
 const n=e.n;
 switch(e.kind){
  case 'damage':return n?(e.crit?'КРИТ ':'')+(e.weak?'ϟ ':'')+'−'+n:'';
  case 'absorb':return 'ЩИТ −'+n;
  case 'shield':return n?'ЩИТ +'+n:'';
  case 'heal':return n?'+'+n:'';
  case 'charge':return n?'ϟ +'+n:'';
  case 'steal':return n?'ϟ −'+Math.abs(n):'';
  case 'burnTick':return 'ОГОНЬ −'+n;
  case 'cleanse':return n?names.cleanse:'';
  default:return names[e.kind]||'';
 }
}
// A ward or a second heal can land in the same action. Render each total
// once without changing the combat log or losing fully absorbed hits.
export function battleFeedback(events){
 const labels=[],hits=[];
 for(const e of events){
  if(e.absorbed)labels.push({id:e.id,kind:'absorb',n:e.absorbed});
  const visible=!!eventText(e);
  if(!visible&&e.kind!=='damage')continue;
  if(e.kind==='shield'||e.kind==='heal'){
   const prev=hits.find(row=>row.kind===e.kind&&row.id===e.id);
   if(prev){prev.n+=e.n;continue}
  }
  const row={...e};
  hits.push(row);
  if(visible)labels.push(row);
 }
 return {labels,hits};
}
export const eventLabels=events=>battleFeedback(events).labels;

// Finite, cancellable accents. Screens keep their DOM while hidden, so cancel
// both the element animations and any decorations on navigation.
const running=new Set();
export function stopAccents(){
 for(const a of running)a.cancel();
 running.clear();
}
function move(el,frames,duration,delay=0){
 if(!el?.animate||matchMedia('(prefers-reduced-motion: reduce)').matches||document.hidden)return;
 const anim=el.animate(frames,{duration,delay,easing:'cubic-bezier(.22,.7,.25,1)',fill:'backwards'});
 running.add(anim);
 anim.onfinish=anim.oncancel=()=>running.delete(anim);
}
export function turnPage(dir){
 const cards=document.querySelectorAll('#collection .book-reserve button');
 for(const [i,node] of cards.entries()){
  move(node,[{opacity:.42,translate:dir*14+'px 4px'},{opacity:1,translate:'0px 0px'}],260,(i%3)*26+Math.floor(i/3)*40);
 }
}
export function accent(el,kind){
 if(!el)return;
 const color=kind==='depart'?'#65faff':kind==='member'?'#96ff6b':'#ffce65';
 const motion=kind==='depart'?[{translate:'-14px 0',opacity:.65},{translate:'0px 0',opacity:1}]:
  [{scale:'0.97'},{scale:'1.025',offset:.27},{scale:'1'}];
 move(el,motion,460);
 move(el,[{boxShadow:'0 0 0px '+color+'00'},{boxShadow:'0 0 17px 3px '+color+',inset 0 0 16px '+color+'ab',offset:.32},{boxShadow:'0 0 0px '+color+'00'}],750);
}
export function shimmer(group){
 if(!group)return;
 for(const [i,node] of group.querySelectorAll('.mx-reward').entries()){
  move(node,[{translate:'0px 8px',opacity:.16},{translate:'0px 0px',opacity:1}],330,Math.min(i*45,410));
 }
}

// Treasure is constructed in layers so the lid pivots independently of the
// inlaid front, the inner light, and the rising gems. No raster or GL preload.
export function treasure(type){
 const band=(x,y,h)=>`<g transform="translate(${x} ${y})">
  <rect x="-7" y="0" width="14" height="${h}" rx="3" fill="url(#bbTrim)" stroke="#682708" stroke-width="1.5"/>
  <path d="M-5 2v${h-4}" stroke="#fff6ae" stroke-width="2"/>
  <circle cy="7" r="2.6" fill="url(#bbGold)"/><circle cy="${h-7}" r="2.6" fill="url(#bbGold)"/></g>`;
 return `<div class="treasure ${type}" aria-hidden="true">
  <i class="dawn-rays"></i>
  <svg viewBox="0 0 240 184" width="240" height="184">
   <defs>
    <linearGradient id="bbGold" x2="0" y2="1">
     <stop stop-color="#fffad5"/><stop offset=".18" stop-color="#ffce55"/><stop offset=".39" stop-color="#ec7a0d"/><stop offset=".61" stop-color="#ffdd61"/><stop offset=".91" stop-color="#d6570e"/><stop offset="1" stop-color="#7c2d0b"/>
    </linearGradient>
    <linearGradient id="bbTrim"><stop stop-color="#ffbe30"/><stop offset=".31" stop-color="#fff3a0"/><stop offset=".63" stop-color="#ffc74c"/><stop offset="1" stop-color="#ad440d"/></linearGradient>
    <linearGradient id="bbWood" x2="0" y2="1"><stop stop-color="var(--shine)"/><stop offset=".4" stop-color="var(--hide)"/><stop offset="1" stop-color="var(--dark)"/></linearGradient>
    <radialGradient id="bbFire"><stop stop-color="white"/><stop offset=".24" stop-color="#fffdca"/><stop offset=".65" stop-color="#ffd633" stop-opacity=".75"/><stop offset="1" stop-color="#ff8324" stop-opacity="0"/></radialGradient>
    <g id="bbStar"><path d="M0 -12Q1 -2 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -2 0 -12" fill="#ffffdf"/></g>
   </defs>
   <ellipse cx="120" cy="170" rx="98" ry="11" fill="#160417" opacity=".58"/>
   <g class="chest-body" stroke="#632109" stroke-width="2" stroke-linejoin="round">
    <g class="chest-lid">
     <path d="M39 111V93Q39 65 64 64H176Q201 65 201 93V111Z" fill="url(#bbWood)" stroke="url(#bbGold)" stroke-width="6"/>
     <path d="M47 85Q50 72 65 72H175Q188 72 193 85Z" fill="#fff" opacity=".24" stroke="none"/>
     <path d="M46 96H194M47 99H193" stroke="var(--dark)" opacity=".55"/>
     ${band(61,62,47)}${band(179,62,47)}
     <rect x="34" y="101" width="172" height="12" rx="4" fill="url(#bbGold)"/>
    </g>
    <g class="chest-light">
     <path d="M41 64H199L193 110H47Z" fill="var(--dark)" stroke="url(#bbTrim)" stroke-width="4"/>
     <path d="M51 69H189L185 105H55Z" fill="url(#bbWood)" stroke="#fff094" stroke-width="1.5"/>
     <ellipse cx="120" cy="105" rx="80" ry="21" fill="#ffb430" stroke="url(#bbGold)" stroke-width="6"/>
     ${[0,1,2,3,4,5,6].map(i=>`<g transform="translate(${57+i*21} ${88+(i*5)%11}) rotate(${(i-3)*11})">
      <path d="M-14 3L-9 -9L4 -16L13 -4L10 15H-10Z" fill="${['#f283ff','#6ae5ff','#ffa72e'][i%3]}" stroke="#fff7c0"/>
      <path d="M-8 -8L4 -16L-1 2L-10 5Z" fill="#fff" opacity=".78" stroke="none"/></g>`).join('')}
     <ellipse cx="120" cy="92" rx="102" ry="55" fill="url(#bbFire)" stroke="none"/>
    </g>
    <path d="M40 118H200L195 163H45Z" fill="url(#bbWood)" stroke-width="4"/>
    <path d="M45 138H194M45 145H194" stroke="var(--dark)" opacity=".4"/>
    ${band(61,115,49)}${band(179,115,49)}
    <rect x="34" y="108" width="172" height="13" rx="3" fill="url(#bbGold)"/>
    <rect x="39" y="157" width="162" height="11" rx="3" fill="url(#bbGold)"/>
    <path d="M79 124Q85 146 99 138Q90 135 82 128M161 124Q155 146 141 138Q150 135 158 128" fill="url(#bbGold)" stroke-width="1"/>
    <g class="clasp">
     <path d="M120 94L131 102L148 106L143 137L120 155L97 137L92 106L109 102Z" fill="url(#bbGold)"/>
     <circle cx="120" cy="124" r="21" fill="var(--dark)" stroke="#ffda61"/>
     <path d="M109 133Q108 129 116 122Q120 118 124 122Q132 129 131 133Q130 138 123 135Q120 134 117 135Q110 138 109 133" fill="url(#bbGold)" stroke="none"/>
     ${[-1.5,-.5,.5,1.5].map(i=>`<ellipse cx="${120+i*8}" cy="${Math.abs(i)===1.5?120:114}" rx="3.6" ry="5.1" fill="#ffdc64" stroke="none" transform="rotate(${i*14} ${120+i*8} ${Math.abs(i)===1.5?120:114})"/>`).join('')}
    </g>
   </g>
   ${[[31,92],[68,36],[163,56],[186,19],[208,64],[194,140],[41,156],[90,69],[124,32]].map(([x,y],i)=>`<g transform="translate(${x} ${y}) scale(${.57+i%4*.2})"><use class="glint" href="#bbStar" style="--d:${i*.065}s"/></g>`).join('')}
  </svg></div>`;
}

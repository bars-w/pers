// Normalised longitudinal and transverse coordinates, projected onto the
// source → target axis. No random calls, including during replay.
const strokes={
 ember:[[0,0],[.28,-.48],[.5,-.74],[.72,-.63],[1,0]],
 terra:[[0,0],[.18,.34],[.4,.34],[.6,-.34],[.82,-.34],[1,0]],
 tide:[[0,0],[.25,-1],[.5,0],[.75,1],[1,0]],
 volt:[[0,0],[.26,-.53],[.22,.12],[.58,-.32],[.48,.46],[.77,-.05],[.72,.44],[1,0]],
 wind:[[0,0],[.24,1],[.76,1],[1,0]],
 lumen:[[0,0],[1,0]],
 shade:[[0,0],[.12,-1],[.88,-1],[1,0]]
};
export function trail(element,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
 const bend=Math.min(32,.17*d)/d;
 const points=(strokes[element]||strokes.lumen).map(([t,q])=>
  [a.x+dx*t-dy*q*bend,a.y+dy*t+dx*q*bend].map(x=>+x.toFixed(2)).join(' '));
 if(element==='tide')return 'M'+points[0]+' Q'+points.slice(1,3).join(' ')+' T'+points[4];
 if(element==='wind'||element==='shade')return 'M'+points[0]+' C'+points.slice(1).join(' ');
 if(element==='ember')return 'M'+points[0]+' Q'+points[2]+' '+points[4];
 return 'M'+points.join(' L');
}
const shapes={
 ember:'M0 -21 Q3 -10 10 -6 Q10 -10 9 -14 Q25 4 9 15 Q-2 23 -13 12 Q-20 1 -8 -10 L-8 -3 Q-1 -9 0 -21Z',
 terra:'M0 -19 L17 -10 17 10 0 19 -17 10 -17 -10Z M0 3 L17 -10 M0 3 L-17 -10 M0 3 V19',
 tide:'M0 -20 Q-25 7 -8 16 Q0 21 8 16 Q25 7 0 -20Z M-8 5 Q-8 11 -2 12',
 volt:'M5 -20 L-13 3 -2 3 -6 20 14 -4 3 -4Z',
 wind:'M-16 -7 H4 C14 -7 11 -17 5 -14 M-20 0 H13 Q21 0 18 -7 M-14 7 H6 C16 7 13 18 7 14',
 lumen:'M0 -20 Q3 -3 20 0 Q3 3 0 20 Q-3 3 -20 0 Q-3 -3 0 -20Z',
 shade:'M3 -18 A18 18 0 1 0 17 8 A16 16 0 0 1 3 -18Z',
 heal:'M-6 -17 H6 V-6 H17 V6 H6 V17 H-6 V6 H-17 V-6 H-6Z',
 shield:'M0 -18 L16 -12 V0 Q15 13 0 20 Q-15 13 -16 0 V-12Z M-7 0 L-1 6 8 -5',
 stun:'M-14 -14 L-6 -7 M14 -14 L6 -7 M0 -20 V-10 M-19 4 A19 6 0 1 0 19 4 A19 6 0 1 0 -19 4Z'
};
export function mark(host,point,kind,color,source,reduced,duration){
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','-24 -24 48 48');
 svg.setAttribute('class','duel-mark '+(source?'source':'contact'));
 svg.dataset.effect=kind;
 const width=Math.min(32,point.w*.36,point.h*.36);
 svg.style.width=width+'px';
 svg.style.left=point.x+(source?-1:1)*(point.w-width)*.45+'px';
 svg.style.top=point.y-(point.h-width)*.45+'px';
 path.setAttribute('d',shapes[kind]||shapes.lumen);
 path.setAttribute('stroke',color);path.setAttribute('stroke-linejoin','round');
 path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-width','3.5');
 path.setAttribute('fill','#20152c');svg.append(path);host.append(svg);
 if(!reduced)svg.animate(source?
  [{scale:.55,opacity:.35},{scale:1,opacity:1,offset:.55},{scale:.92,opacity:0}]:
  [{scale:.72},{scale:1.13,offset:.35},{scale:1}],{duration:duration*(source ? .47 : .53),fill:'both'});
}

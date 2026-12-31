// Orthographic idle extents at ±0.32 rad with the arena camera tilted 0.12.
// X includes moving weapons, ears, scarf and tail. The front-view atlas has
// separate normalized bounds since its camera also fits every attack.
const bounds={
 // left min/max, right min/max, height, atlas x0,y0,x1,y1
 form0:[-1.49,1.15,-1.18,1.46,2.58, .196,.254,.759,.769],
 form1:[-1.09,.98,-1.29,1.09,2.90, .272,.220,.714,.761],
 0:[-.93,.77,-.68,1.30,2.24, .304,.208,.661,.867],
 1:[-.92,.96,-1.29,1.02,2.53, .241,.220,.763,.852],
 2:[-.80,1.18,-.84,1.06,2.64, .304,.231,.821,.811],
 3:[-.89,.95,-1.18,1.45,2.14, .272,.220,.768,.879],
 4:[-1.79,1.46,-1.4,1.76,2.76, .147,.155,.812,.693],
 5:[-.55,.73,-.72,.55,2.60, .366,.273,.665,.807],
 6:[-1.11,.79,-.79,1.34,1.94, .263,.288,.692,.841],
 7:[-.98,1.13,-1.09,1,2.50, .281,.239,.750,.852],
 14:[-1.49,.98,-.97,1.56,2.57, .223,.133,.701,.833],
 17:[-1.25,.95,-.94,1.26,2.82, .223,.178,.732,.727],
 20:[-.96,1.15,-1.2,.86,2.64, .281,.174,.763,.830],
 22:[-.87,.77,-.78,.89,2.32, .295,.258,.688,.663],
 28:[-1.93,.95,-.93,1.93,2.52, .196,.227,.705,.697],
 33:[-1.19,1.75,-.62,1.55,2.63, .246,.227,.897,.784],
 36:[-1,1.13,-1.12,1.4,1.88, .268,.398,.754,.811],
 40:[-1.33,1.18,-1.1,1.38,2.74, .192,.163,.786,.708],
 45:[-1.16,.87,-.79,1.23,2.14, .272,.337,.679,.799],
 51:[-.73,1.59,-.83,1.58,2.43, .326,.288,.871,.682],
 54:[-1.5,1.31,-1.27,1.56,2.72, .165,.170,.812,.795],
 55:[-.91,1.67,-1.13,1.53,2.34, .321,.295,.812,.807]
};
export const artKey=(unit,form=unit.form)=>form&&unit.hero<=1?'form'+unit.hero:unit.hero;
export function fitRig(unit,p,form=unit.form){
 const right=unit.pos%2===1,box=bounds[artKey(unit,form)];
 const left=box[right?2:0],end=box[right?3:1];
 const scale=Math.min(p.w*.99/(end-left),p.h*.87/box[4]);
 return {x:p.x-(left+end)*.5*scale,y:p.y+p.h*.39,scale,angle:right?-.32:.32};
}
export function fitAtlas(id){
 const [,,,,,l,t,r,b]=bounds[id];
 const height=91/(b-t),width=48*132/112/(r-l);
 return '--idle:min('+height.toFixed(2)+'cqh,'+width.toFixed(2)+'cqw);--offset:'+
  (-50*(l+r)).toFixed(2)+'% '+(-50*(t+b)).toFixed(2)+'%';
}

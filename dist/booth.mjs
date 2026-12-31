import models from './art/booth.mjs';
import {melee} from './move-set.mjs';

const tan=Math.tan(12.5*Math.PI/180);
const arc=Math.PI/8;
const ease=n=>n<=0?0:n>=1?1:n*n*(3-2*n);
// The support of the silhouette in any direction is bounded by the two
// neighbouring samples with sine interpolation. Perspective tilts the two
// side planes inwards, so each side needs a different bearing.
function support(shape,angle){
 const t=angle/arc,k=Math.floor(t),u=t-k;
 return (shape[2+(k&15)]*Math.sin(arc*(1-u))+shape[2+((k+1)&15)]*Math.sin(arc*u))/Math.sin(arc);
}
export function booth(id,aspect,yaw,style,pose,phase=0){
 const [idle,greeting,attacks,ornament]=models[id];
 const action=pose==='signature'?greeting:pose?attacks:null;
 const costume=style==='jade'||style==='eclipse';
 const weight=action?ease(phase/.20)*ease((1-phase)/.19):0;
 const blend=(a,b,c)=>{
  const value=a+weight*Math.max(0,b-a);
  return (costume?Math.max(value,c):value)*.01;
 };
 const vertical=k=>blend(idle[k],action?.[k]??0,ornament[k]);
 const horizontal=a=>blend(support(idle,a),action?support(action,a):0,costume?support(ornament,a):0);
 // Leave the rear of the ground seal visible even under a hovering creature.
 const top=vertical(0),bottom=Math.max(.22,vertical(1));
 const theta=Math.atan(aspect*tan);
 const center=(top-bottom)*.5;
 const shift=melee.has(pose)?weight:0;
 const extent=Math.max(horizontal(yaw+theta),horizontal(yaw+Math.PI-theta));
 const width=(extent/Math.cos(theta)+.113*shift)/aspect;
 const height=(top+bottom)*.5;
 const distance=Math.max(height*1.065,width*1.06)/tan+.287*shift;
 return {center,distance};
}

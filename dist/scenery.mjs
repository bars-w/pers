import {T,joint,bake,form,oval,plume,thread,mix} from './sculpt.mjs';
// Authored courtyard geometry; all positions are in the same world as the fighters.
const PI=Math.PI, rng=(i)=>{let x=Math.sin(i*12.9898+78.233)*43758.5453;return x-Math.floor(x)};
function slab(j,x,y,z,w,h,d,c,bevel=.035){
 const b=j.batch??={v:[],c:[],i:[]},col=[(c>>16)/255,(c>>8&255)/255,(c&255)/255];
 const k=Math.min(bevel,w*.2,d*.2,h*.45),levels=[[-h/2,w/2-k,d/2-k],[-h/2+k,w/2,d/2],[h/2-k,w/2,d/2],[h/2,w/2-k,d/2-k]];
 let rings=levels.map(([dy,a,q])=>[[-a,-q+k],[-a+k,-q],[a-k,-q],[a,-q+k],[a,q-k],[a-k,q],[-a+k,q],[-a,q-k]].map(([u,v])=>[x+u,y+dy,z+v]));
 function face(vs,f){let s=b.v.length/3;for(let p of vs){b.v.push(...p);let tone=.94+.09*rng(p[0]*3+p[2]*11);b.c.push(...col.map(t=>Math.min(1,t*f*tone)))}for(let i=1;i<vs.length-1;i++)b.i.push(s,s+i,s+i+1)}
 for(let i=0;i<3;i++)for(let q=0;q<8;q++)face([rings[i][q],rings[i+1][q],rings[i+1][(q+1)%8],rings[i][(q+1)%8]],i===2?1.12:i===0?.73:.91);
 face([...rings[3]].reverse(),1);face(rings[0],.65);
}
function ring(g,x,z,r,width,y,col,steps=64){let b=g.batch??={v:[],c:[],i:[]},c=[(col>>16)/255,(col>>8&255)/255,(col&255)/255];for(let q=0;q<steps;q++){let a=q*2*PI/steps,e=(q+1)*2*PI/steps,s=b.v.length/3;
 for(let [rad,ang] of [[r-width/2,a],[r+width/2,a],[r+width/2,e],[r-width/2,e]]){b.v.push(x+Math.cos(ang)*rad,y,z+Math.sin(ang)*rad);b.c.push(...c)}b.i.push(s,s+2,s+1,s,s+3,s+2)}}
export function courtyard(stage,accent='#2fc7db'){
 let out=new T.Group();out.userData.scenery=true;out.userData.lanterns=[];let mesh=joint(out);mesh.userData.fine=true;
 const near=stage.ground(.5,1.10).z,far=stage.ground(.5,.32).z,mid=(near+far)/2;
 const outer=Math.max(Math.abs(stage.ground(.02,1.03).x),Math.abs(stage.ground(.02,.36).x))+.35;
 const a=parseInt(accent.replace('#',''),16), slate=mix(0x876b84,a,.045),edge=mix(0x754054,a,.1),gold=0xffc674;
 const inner=outer-.63,step=1.48,rows=Math.ceil((near-far)/step),cols=Math.ceil(inner*2/step),tw=inner*2/cols,td=(near-far)/rows;
 slab(mesh,0,-.35,mid,outer*2+.72,.54,near-far+.56,0x312c4a,.13);
 for(let iz=0;iz<rows;iz++)for(let ix=0;ix<cols;ix++){
  let x=-inner+tw*(ix+.5),z=far+td*(iz+.5),v=rng(ix+iz*41);
  slab(mesh,x,-.093,z,tw-.014,.16,td-.014,mix(slate,0xffdaba,v*.356),.016);
 }
 // Outer raised coping and luminous inlaid double circle.
 for(let k of [-1,1]){
  slab(mesh,k*(inner+.31),.015,mid,.61,.23,near-far+.27,edge,.063);
  slab(mesh,k*(inner+.07),.139,mid,.068,.025,near-far,gold,.009);
  for(let i=0;i<rows;i++){
   let z=far+td*(i+.5);slab(mesh,k*(inner+.33),.17,z,.49,.09,td-.035,mix(edge,0x9d8caf,.45),.026);
  }
  for(let i=0;i<3;i++){
   let z=far+(near-far)*(.10+i*.29),x=k*(inner+.31);out.userData.lanterns.push(new T.Vector3(x,1.04,z));
   // Lantern with layered pagoda cap and glowing glass.
   slab(mesh,x,.17,z,.47,.22,.47,0x35314d,.06);slab(mesh,x,.49,z,.18,.52,.18,0x715b76,.025);
   slab(mesh,x,.80,z,.45,.18,.45,0x38283d,.05);
   slab(mesh,x,1.04,z,.33,.34,.33,0xffcb82,.035);
   for(let u of [-1,1])for(let v of [-1,1])slab(mesh,x+u*.175,1.045,z+v*.175,.043,.39,.043,0x733d42,.008);
   slab(mesh,x,1.253,z,.54,.11,.54,0x913f57,.035);
   slab(mesh,x,1.345,z,.37,.075,.37,0x69445f,.026);
   oval(mesh,0xe6b079,x,1.41,z,.09,.08,.09,0,10,5);
  }
 }
 // The paving and the blossom inlay share the same ground plane and projection.
 const z=stage.ground(.5,.553).z,r=Math.min(inner*.71,(near-far)*.213);
 const bronze=0x9f6137,ivory=0xffdb9c;
 for(const [radius,thickness,hue,y] of [[1.03,.026,gold,.003],[1,.102,bronze,.001],[1,.058,gold,.005],
   [.934,.014,ivory,.005],[.871,.01,gold,.005],[.214,.023,bronze,.002],[.20,.029,gold,.005],[.133,.01,ivory,.007]]){
  ring(mesh,0,z,r*radius,r*thickness,y,hue,96);
 }
 const point=(angle,x,d,y)=>[r*(x*Math.cos(angle)+d*Math.sin(angle)),y,z+r*(d*Math.cos(angle)-x*Math.sin(angle))];
 const chalk=(angle,points,radius,y,color)=>thread(mesh,color,r*radius,points.map(([x,d])=>point(angle,x,d,y)),6);
 for(let i=0;i<8;i++){
  const theta=i*PI/4;
  for(let k of [-1,1]){
   const petal=[[0,.21],[.119*k,.326],[.174*k,.528],[.129*k,.652],[.048*k,.709],[0,.776]];
   chalk(theta,petal,.019,.016,bronze);
   chalk(theta,petal,.011,.035,gold);
   chalk(theta,[[0,.289],[k*.051,.415],[0,.59]],.009,.025,ivory);
   chalk(theta+PI/8,[[0,.46],[k*.069,.589],[0,.672]],.012,.024,gold);
  }
  const [x,y,d]=point(theta+PI/8,0,.787,.011);
  ring(mesh,x,d,r*.032,.038,y,ivory,12);
 }
 // Fallen petals follow the tile plane even when the camera lunges forward.
 for(let i=0;i<116;i++){
  const x=(rng(i+432)*2-1)*inner,zz=far+rng(i+39)*(near-far);
  const a=rng(i+17)*PI*2,size=.018+.035*rng(i);
  const pts=[[0,.004],[.52,.55],[1.14,.86],[1.71,.003]].map(([u,v])=>
   [x+size*(u*Math.cos(a)-v*Math.sin(a)),.007,zz+size*(u*Math.sin(a)+v*Math.cos(a)),.012+size*(u===.52?.54:.04)]);
  plume(mesh,i%3?0xffaecb:0xffe6d9,pts,.31,5,[0,1,0]);
 }
 // A low rear platform separates court from the painted distant skyline.
 slab(mesh,0,-.035,far-.24,outer*2,.24,.55,edge,.075);
 slab(mesh,0,.12,far-.44,outer*2,.13,.19,gold,.025);
 return bake(out);
}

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
 const a=parseInt(accent.replace('#',''),16), slate=mix(0x62546f,a,.065),edge=mix(0x40344e,a,.2),gold=0xb99c77;
 const inner=outer-.63,step=1.48,rows=Math.ceil((near-far)/step),cols=Math.ceil(inner*2/step),tw=inner*2/cols,td=(near-far)/rows;
 slab(mesh,0,-.35,mid,outer*2+.72,.54,near-far+.56,0x312c4a,.13);
 for(let iz=0;iz<rows;iz++)for(let ix=0;ix<cols;ix++){
  let x=-inner+tw*(ix+.5),z=far+td*(iz+.5),v=rng(ix+iz*41);
  slab(mesh,x,-.093,z,tw-.034,.16,td-.034,mix(slate,0xb69aa8,v*.36),.035);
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
 let z=stage.ground(.5,.625).z,r=Math.min(inner*.61,(near-far)*.16);
 ring(mesh,0,z,r,.07,.009,gold);ring(mesh,0,z,r*.92,.025,.011,0xd1bbac);ring(mesh,0,z,r*.24,.045,.009,gold);
 for(let i=0;i<8;i++){let p=i*PI/4;let x=Math.cos(p)*r*.77,zz=z+Math.sin(p)*r*.77;ring(mesh,x,zz,r*.075,.035,.01,mix(gold,a,.3),12)}
 // A low rear platform separates court from the painted distant skyline.
 slab(mesh,0,-.035,far-.24,outer*2,.24,.55,edge,.075);
 slab(mesh,0,.12,far-.44,outer*2,.13,.19,gold,.025);
 return bake(out);
}

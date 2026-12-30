// UV atlas for woven silk, hammered armour, brushed fur and the tempered
// edge. A single mask is shared by the CPU, Three.js and the portable GLB.
export const tile=256,side=tile*2;
let pixels;
export function brocade(){
 if(pixels)return pixels;
 const {PI,sin,cos,abs,min,max,hypot}=Math;
 const image=new Uint8Array(side*side*4);
 const write=(x,y,n,value)=>{
  const p=4*((y+(n>>1)*tile)*side+x+(n%2)*tile);
  const c=max(0,min(255,Math.round(value)));
  image[p]=image[p+1]=image[p+2]=c;image[p+3]=255;
 };
 const cut=(v,w)=>max(0,1-abs(v)/w);
 let seed=386;
 const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5};
 const fiber=Float32Array.from({length:tile},()=>noise());
 for(let y=0;y<tile;y++)for(let x=0;x<tile;x++){
  const u=x/tile,v=y/tile,a=2*PI*u,b=2*PI*v;
  // Overlapping arcs of a seigaiha pattern on alternating rows of silk.
  const wave=(i,j)=>{
   const q=(u*5+i)%1-.5,r=(v*4+j)%1;
   if(r>.5)return 0;
   const d=hypot(q,(r-.5)*.88);
   return cut(d-.47,.034)+.75*cut(d-.376,.025)+.42*cut(d-.288,.026);
  };
  const threads=sin(59*a+3*b)*sin(2*a-53*b);
  const jacquard=max(wave(0,0),wave(.5,.5));
  write(x,y,0,209+33*jacquard+8*threads+9*noise()+6*sin(a*4+b*2));
  // Offset lozenges between hammered spots.
  const lattice=abs(cos(6*a)-cos(6*b));
  write(x,y,1,218+18*cut(lattice,.22)+9*sin(a*2+b)+19*noise()+6*fiber[y]);
  const path=(x+10*sin(2*b+a)+3*sin(5*b-2*a)+.5*sin(7*b))&255;
  // Tapered, staggered locks. Blend a long guide with two finer fibre layers.
  // Lower contrast at the roots avoids a dark join on the folded tufts.
  const taper=sin(PI*v)**.68;
  const guide=cos(13*a+2.8*sin(b*2+a)+.38*sin(4*b-9*a));
  const path2=(path+2*sin(3*b+4*a)+5*sin(b+13*a))&255;
  const hair=fiber[path]*(.59+.41*sin(b*3+path*1.63))+.52*fiber[path2];
  write(x,y,2,229+15*v+(.29+.71*taper)*(42*hair+8*guide+6*noise()+4*cos(27*a+b)));
  write(x,y,3,242+12*cos(a*8+2*sin(b*4))+3*noise());
 }
 pixels=image;
 return pixels;
}
export function finish(index,color){
 const fn=typeof color==='function'?(...args)=>color(...args):()=>color;
 fn.tile=index;
 return fn;
}

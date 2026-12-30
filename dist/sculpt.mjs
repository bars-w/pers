import * as T from './vendor/three.module.min.js';
export {T};
export const V=(...a)=>new T.Vector3(...a), mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t).getHex();
export function joint(p,x=0,y=0,z=0){const j=new T.Group();j.position.set(x,y,z);p.add(j);return j}
// All surfaces on a joint share one indexed buffer. Colours are painted in sRGB.
export const ink=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,
 vertexShader:`varying vec3 shade;varying vec3 N;
 void main(){shade=color;N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 shade;varying vec3 N;
 void main(){vec3 n=normalize(N);float l=dot(n,vec3(-.48,.758,.427));float edge=pow(max(0.,1.-abs(n.z)),3.);
 float v=.58+.18*smoothstep(-.35,.53,l)+.19*max(0.,l);
 vec3 c=shade*vec3(v,v-.027,v-.008)+vec3(.023,.012,.086)*(1.-l);
 c+=vec3(.24,.20,.27)*edge*max(.0,n.x*.8+n.y*.5)+vec3(.061,.053,.044)*smoothstep(.861,1.,l);
 gl_FragColor=vec4(c,1.);}`});
const line=new T.ShaderMaterial({side:T.BackSide,vertexShader:`void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.xyz+=normalize(normalMatrix*normal)*.009;gl_Position=projectionMatrix*p;}`,fragmentShader:`void main(){gl_FragColor=vec4(.072,.041,.134,1.);}`});
export function bake(root){
 root.traverse(j=>{let b=j.batch;if(!b)return;delete j.batch;
 const g=new T.BufferGeometry(); for(let [key,arr] of [['position',b.v],['color',b.c]])g.setAttribute(key,new T.Float32BufferAttribute(arr,3));
 if(b.uv)g.setAttribute("uv",new T.Float32BufferAttribute(b.uv,2));
 g.setIndex(b.i);g.computeVertexNormals();
 // A wrapped surface has two UV coordinates on the seam, but shares
 // one normal there. Keep the two vertices for texture interpolation.
 if(b.seams){
  const n=g.attributes.normal,a=V(),d=V();
  for(let i=0;i<b.seams.length;i+=2){
   const left=b.seams[i],right=b.seams[i+1];
   a.fromBufferAttribute(n,left).add(d.fromBufferAttribute(n,right)).normalize();
   n.setXYZ(left,a.x,a.y,a.z);n.setXYZ(right,a.x,a.y,a.z);
  }
 }
 g.computeBoundingSphere();let m=new T.Mesh(g,ink);m.name='cel';j.add(m);
 if(!j.userData.fine){let outline=new T.Mesh(g,line);outline.name='outline';outline.renderOrder=1;j.add(outline)}
 });return root;
}
const tau=2*Math.PI;
let detail=0;
export function meshDetail(value){detail=value}
function sample(rows,steps,positive=[]){
 const result=[],last=rows.length-1;
 for(let i=0;i<last*steps;i++){
  let n=Math.floor(i/steps),u=(i%steps)/steps;
  let a=rows[Math.max(0,n-1)],b=rows[n],c=rows[n+1],d=rows[Math.min(last,n+2)];
  result.push(b.map((v,k)=>{
   let q=c[k],p=a[k],r=d[k],m=(q-p)*.33,o=(r-v)*.33;
   let t=(2*u**3-3*u*u+1)*v+(u**3-2*u*u+u)*m+(-2*u**3+3*u*u)*q+(u**3-u*u)*o;
   return positive.includes(k)?Math.max(.00001,t):t
  }))
 }result.push(rows[last]);return result
}
function rgb(c){if(typeof c==='string')c=parseInt(c.slice(1),16);return [(c>>16)/255,(c>>8&255)/255,(c&255)/255]}
// UV.x below zero marks an untextured surface. -2 means polished
// metal, -1 means matte. The tag is assigned before baking occlusion.
const fittings=new Set([0xf5ab39,0xffdc76,0x9d4a19,0xf6b137,0xffeb8a,0xe3932b,0xb77236,0xffebaa]);
function surf(j,c,n,k,fn,wrap=true){
 let b=j.batch??={v:[],c:[],i:[]},start=b.v.length/3,clr=typeof c==='function'?null:rgb(c);
 const tex=c.tile,paint=tex!==undefined;
 const metal=c.metal||fittings.has(c);
 if((paint||metal||c.iris)&&!b.uv)b.uv=Array(start*2).fill(-1);
 const stride=n+(paint&&wrap?1:0);
 if(paint&&wrap)for(let y=0;y<k;y++)(b.seams??=[]).push(start+y*stride,start+y*stride+n);
 for(let y=0;y<k;y++)for(let x=0;x<stride;x++){
  const i=x===n?0:x,v=y/(k-1);
  let p=fn(i/(wrap?n:n-1),v,i,y);b.v.push(p[0],p[1],p[2]);
  const shade=clr||rgb(c(v,i/n));
  // Retain a little headroom for highlights in the woven material.
  const brightness=tex===0?1.147:tex===1?1.093:tex===2?1.039:1;
  for(let q=0;q<3;q++)b.c.push(Math.min(1,shade[q]*brightness));
  if(b.uv){
   if(paint)b.uv.push((tex%2+.012+.976*x/(stride-1))*.5,((tex>>1)+.012+.976*v)*.5);
   else b.uv.push(c.iris?-3:metal?-2:-1,-1);
  }
  if(y&&(wrap&&!paint||x<stride-1)){
   const a=start+(y-1)*stride+x,d=a+stride,e=x+1===stride?a-stride+1:a+1;
   b.i.push(a,e,d,d,e,e+stride);
  }
 }
}
// Cross sections are [height, half width, depth, center z, center x, border tilt].
export function form(j,c,rows,n=16){
 if(detail<0&&n>=10)n=Math.max(8,Math.round(n*.72));
 if(detail>0&&rows.length>=5&&n>=12){
  rows=sample(rows.map(([h,w,d=w,z=0,o=0,tilt=0])=>[h,w,d,z,o,tilt]),detail>=2?3:2,[1,2]);n=Math.round(n*(detail>=2?1.42:1.13));
 }surf(j,c,n,rows.length,(u,v,x,y)=>{
 let [h,w,d=w,z=0,o=0,tilt=0]=rows[y],a=u*tau;return [o+Math.sin(a)*w,h+Math.cos(a)*tilt,z+Math.cos(a)*d]})}
export function oval(j,c,x,y,z,w,h=w,d=w,r=0,n=12,k=8){
 if(detail<0&&n>=9){n=Math.max(6,Math.round(n*.72));k=Math.max(5,Math.round(k*.72))}
 if(detail>=2&&n>=10){n=Math.round(n*1.35);k=Math.round(k*1.45)}
 const cs=Math.cos(r),sn=Math.sin(r);
 surf(j,c,n,k+1,(u,v)=>{let lat=(v-.5)*Math.PI,a=u*tau,t=Math.cos(lat),dx=w*Math.sin(a)*t,dy=h*Math.sin(lat);return [x+dx*cs-dy*sn,y+dy*cs+dx*sn,z+d*t*Math.cos(a)]})
}
// Bent, tapered oval section extrusions, with a parallel-transport frame.
export function plume(j,c,P,flat=1,n=9,axis=[0,0,1]){
 if(detail<0&&n>=9)n=Math.max(6,Math.round(n*.8));
 if(detail>0&&n>=9&&P.length>=4){P=sample(P,detail>=2?3:2,[3]);n+=detail>=2?3:1;}
 let a=P.map(q=>V(...q)),tangent,side,front=V(...axis),rings=[];
 for(let i=0;i<a.length;i++){
  tangent=a[Math.min(i+1,a.length-1)].clone().sub(a[Math.max(0,i-1)]).normalize();
  side=tangent.clone().cross(front);if(side.lengthSq()<.0001)side=tangent.clone().cross(V(0,1,0));side.normalize();
  front=side.clone().cross(tangent).normalize();
  let r=P[i][3];rings.push([a[i],side.multiplyScalar(r),front.clone().multiplyScalar(r*flat)]);
 }
 surf(j,c,n,P.length,(u,v,x,y)=>{let [p,s,f]=rings[y],a=u*tau;return p.clone().addScaledVector(s,Math.sin(a)).addScaledVector(f,Math.cos(a)).toArray()});
}
export function thread(j,c,r,pts,n=6){plume(j,c,pts.map(q=>[...q,r]),1,n)}
export function band(j,c,x,y,z,w,d,r,tilt=0){form(j,c,[[-1,.1],[-.65,.85],[0,1],[.65,.85],[1,.1]].map(([h,e])=>[y+r*h,w+r*e,d+r*e,z,x,tilt]),20)}
export function gem(j,c,x,y,z,r,h=r*1.25){form(j,c,[[y-h,0,0,z,x],[y,r,r*.62,z,x],[y+h,0,0,z,x]],4)}
export function patch(j,c,rows,fn){surf(j,c,rows[0].length,rows.length,(u,v,x,y)=>fn(...rows[y][x]),false)}

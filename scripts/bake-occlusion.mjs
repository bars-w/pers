// Orthographic visibility integral over a Fibonacci sphere. Distance falloff
// confines contact darkening to nearby layers of the same animated costume.
import {makeCreature,animateCreature,T} from '../dist/creatures.mjs';
import previous from '../dist/art/costume-shading.mjs';
import {ROSTER} from '../dist/data.mjs';
import {writeShading} from "./write-shading.mjs";

const size=576,scale=109,samples=52;
function bake(model){
 animateCreature(model,.149);
 model.updateMatrixWorld(true);
 let n=0,parts=[];
 model.traverse(o=>{if(o.name==='cel'){parts.push(o);n+=o.geometry.attributes.position.count}});
 const p=[],normal=[],partsIndex=[];
 const normalMatrix=new T.Matrix3(),v=new T.Vector3();
 for(const mesh of parts){
  const attributes=mesh.geometry.attributes;
  normalMatrix.getNormalMatrix(mesh.matrixWorld);
  const base=p.length;
  for(let i=0;i<attributes.position.count;i++){
   p.push(v.fromBufferAttribute(attributes.position,i).applyMatrix4(mesh.matrixWorld).sub(new T.Vector3(0,1.22,0)).clone());
   normal.push(v.fromBufferAttribute(attributes.normal,i).applyMatrix3(normalMatrix).normalize().clone());
  }
  for(const a of mesh.geometry.index.array)partsIndex.push(base+a);
 }
 const depth=new Float32Array(size*size),X=new Float32Array(n),Y=new Float32Array(n),Z=new Float32Array(n);
 const weight=new Float32Array(n),block=new Float32Array(n);
 for(let q=0;q<samples;q++){
  const y=2*(q+.5)/samples-1,a=q*2.39996323,r=Math.sqrt(1-y*y);
  const light=new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
  const right=new T.Vector3(light.z,0,-light.x).normalize(),up=new T.Vector3().crossVectors(light,right);
  depth.fill(-Infinity);
  for(let j=0;j<n;j++){
   X[j]=size*.5+scale*right.dot(p[j]);Y[j]=size*.5+scale*up.dot(p[j]);Z[j]=light.dot(p[j]);
  }
  for(let f=0;f<partsIndex.length;f+=3){
   const ia=partsIndex[f],ib=partsIndex[f+1],ic=partsIndex[f+2];
   const x=X[ia],y=Y[ia],bx=X[ib],by=Y[ib],cx=X[ic],cy=Y[ic];
   const x0=Math.max(0,Math.ceil(Math.min(x,bx,cx))),x1=Math.min(size-1,Math.floor(Math.max(x,bx,cx)));
   const y0=Math.max(0,Math.ceil(Math.min(y,by,cy))),y1=Math.min(size-1,Math.floor(Math.max(y,by,cy)));
   if(x1<x0||y1<y0)continue;
   const d=(bx-x)*(cy-y)-(cx-x)*(by-y);
   if(Math.abs(d)<1e-8)continue;
   const ux=(cy-y)/d,uy=(x-cx)/d,vx=(y-by)/d,vy=(bx-x)/d;
   for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
    const u=(i-x)*ux+(j-y)*uy,v=(i-x)*vx+(j-y)*vy;
    if(u<0||v<0||u+v>1)continue;
    const z=Z[ia]*(1-u-v)+Z[ib]*u+Z[ic]*v;
    const offset=i+j*size;
    if(z>depth[offset])depth[offset]=z;
   }
  }
  for(let j=0;j<n;j++){
   const k=normal[j].dot(light);
   if(k<=0)continue;
   weight[j]+=k;
   const dz=depth[Math.round(X[j])+size*Math.round(Y[j])]-Z[j];
   if(dz>.005+.0034/k)block[j]+=k/(1+dz*dz*24);
  }
 }
 // Smooth over the local topology, preserving intentional seams between pieces.
 const sum=new Float32Array(block),count=new Float32Array(weight);
 for(let f=0;f<partsIndex.length;f+=3)for(let k=0;k<3;k++){
  const i=partsIndex[f+k],j=partsIndex[f+(k+1)%3];
  sum[i]+=block[j]*.64;count[i]+=weight[j]*.64;
  sum[j]+=block[i]*.64;count[j]+=weight[i]*.64;
 }
 return Buffer.from(sum.map((s,i)=>Math.round(255*Math.min(1,s/(count[i]||1))))).toString('base64');
}
const targets=process.argv.slice(2).map(Number);
const data=targets.length?previous.slice():[];
for(const b of ROSTER){
 if(targets.length&&!targets.includes(b.id))continue;
 const id=b.id;data[id]=[];
 for(let lod=-1;lod<=2;lod++){
  const encoded=bake(makeCreature(b,{lod}));
  data[id].push(encoded);
  console.log(b.name,lod,Buffer.from(encoded,'base64').length);
 }
}
writeShading(data);

// A continuous surface follows a chain of joints. The cage and the weights
// are shared by the CPU rasterizer, the GPU mesh and the glTF exporter.
import {T,joint} from './sculpt.mjs';
export function flex(r,anchor,kind,knots,axis){
 const nodes=[anchor],bind=[new T.Matrix4()];
 let prev=new T.Vector3();
 for(const point of knots){
  const pos=new T.Vector3(...point),delta=pos.clone().sub(prev);
  const j=joint(nodes.at(-1),...delta.toArray());
  nodes.push(j);bind.push(new T.Matrix4().makeTranslation(-pos.x,-pos.y,-pos.z));
  prev=pos;
 }
 const chain={nodes,bind,axis,kind,mats:nodes.map(()=>new T.Matrix4())};
 (r.flex??=[]).push(chain);
}
export function attachWeights(r){
 for(const chain of r.flex){
  const {nodes,axis}=chain;
  const g=nodes[0].children.find(o=>o.name==='cel').geometry;
  const P=g.attributes.position.array.slice(),N=g.attributes.normal.array.slice();
  const links=new Uint8Array(P.length/3),weight=new Float32Array(links.length);
  for(let i=0;i<links.length;i++){
   const j=i*3,u=Math.max(0,Math.min(nodes.length-1,axis(P[j],P[j+1],P[j+2])));
   const a=Math.min(nodes.length-2,Math.floor(u));
   links[i]=a;weight[i]=u-a;
  }
  g.userData.cage={links,weight,nodes};
  Object.assign(chain,{g,P,N,links,weight});
 }
}
export function deform(r){
 // No per-vertex CPU work for batched heroes.
 if(r.batched)return;
 for(const {nodes,bind,mats,g,P,N,links,weight} of r.flex){
  const {position,normal}=g.attributes;
  for(let k=1;k<nodes.length;k++){
   nodes[k].updateMatrix();
   mats[k].multiplyMatrices(mats[k-1],nodes[k].matrix);
  }
  for(let k=1;k<nodes.length;k++)mats[k].multiply(bind[k]);
  for(let i=0;i<links.length;i++){
   const j=3*i,a=mats[links[i]].elements,b=mats[links[i]+1].elements,t=weight[i],s=1-t;
   for(let q=0;q<3;q++){
    const x=s*a[q]+t*b[q],y=s*a[q+4]+t*b[q+4],z=s*a[q+8]+t*b[q+8];
    position.array[j+q]=x*P[j]+y*P[j+1]+z*P[j+2]+s*a[q+12]+t*b[q+12];
    normal.array[j+q]=x*N[j]+y*N[j+1]+z*N[j+2];
   }
  }
  position.needsUpdate=normal.needsUpdate=true;
 }
}

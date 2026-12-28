import {T,ink} from './sculpt.mjs';
// Rigidly weighted skeletal mesh: retain each authored joint and all motion code,
// but submit the entire character as ONE indexed draw instead of a draw per joint.
const skinInk=ink.clone();
skinInk.vertexShader=`
 varying vec3 shade;varying vec3 N;
 #include <skinning_pars_vertex>
 void main(){
  shade=color;
  vec3 objectNormal=normal;
  vec3 transformed=position;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  N=normalMatrix*objectNormal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
 }`;
const skinLine=new T.ShaderMaterial({side:T.BackSide,vertexShader:`
 #include <skinning_pars_vertex>
 void main(){
  vec3 objectNormal=normal;
  vec3 transformed=position;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 p=modelViewMatrix*vec4(transformed,1.);
  p.xyz+=normalize(normalMatrix*objectNormal)*.007;
  gl_Position=projectionMatrix*p;
 }`,fragmentShader:'void main(){gl_FragColor=vec4(.072,.041,.134,1.);}'});
export function batchRig(root,{outline=false}={}){
 root.updateMatrixWorld(true);
 const parts=[],removed=[],geometries=new Set();
 root.traverse(o=>{if(o.isMesh){removed.push(o);geometries.add(o.geometry);if(o.name==='cel')parts.push(o)}});
 let nv=0,ni=0;
 for(const p of parts){nv+=p.geometry.attributes.position.count;ni+=p.geometry.index.count}
 const pos=new Float32Array(nv*3),normal=new Float32Array(nv*3),color=new Float32Array(nv*3),weights=new Float32Array(nv*4),ids=new Uint16Array(nv*4),idx=new Uint32Array(ni);
 const inv=root.matrixWorld.clone().invert(),mat=new T.Matrix4(),nm=new T.Matrix3(),v=new T.Vector3(),bones=[];
 let vi=0,ii=0;
 for(const p of parts){
  const bone=new T.Bone();p.parent.add(bone);bones.push(bone);
  mat.multiplyMatrices(inv,p.matrixWorld);nm.getNormalMatrix(mat);
  const a=p.geometry.attributes;
  for(let i=0;i<a.position.count;i++){
   v.fromBufferAttribute(a.position,i).applyMatrix4(mat).toArray(pos,(vi+i)*3);
   v.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize().toArray(normal,(vi+i)*3);
   color.set(a.color.array.subarray(i*3,i*3+3),(vi+i)*3);
   weights[(vi+i)*4]=1;ids[(vi+i)*4]=bones.length-1;
  }
  for(const z of p.geometry.index.array)idx[ii++]=vi+z;
  vi+=a.position.count;
 }
 for(const p of removed)p.removeFromParent();for(const g of geometries)g.dispose();
 const geo=new T.BufferGeometry();
 for(const [key,arr,size] of [['position',pos,3],['normal',normal,3],['color',color,3],['skinWeight',weights,4],['skinIndex',ids,4]])geo.setAttribute(key,new T.BufferAttribute(arr,size));
 geo.setIndex(new T.BufferAttribute(nv<65536?new Uint16Array(idx):idx,1));
 geo.computeBoundingSphere();
 const mesh=new T.SkinnedMesh(geo,skinInk);mesh.name='gpu-body';mesh.frustumCulled=false;root.add(mesh);
 root.updateMatrixWorld(true);
 const skeleton=new T.Skeleton(bones);
 mesh.bind(skeleton,root.matrixWorld);
 if(outline){let edge=new T.SkinnedMesh(geo,skinLine);edge.name='gpu-outline';edge.frustumCulled=false;root.add(edge);edge.bind(skeleton,root.matrixWorld);edge.renderOrder=1}
 root.userData.skeleton=skeleton;root.userData.renderStats={originalDraws:removed.length,draws:outline?2:1,triangles:idx.length/3,bones:bones.length};
 return root;
}

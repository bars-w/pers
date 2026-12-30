import {brocade,side} from './brocade.mjs';
import {T,ink} from './sculpt.mjs';
// Batched skeletal mesh: retain each authored joint and all motion code,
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
// Warm key / violet fill with metal glints on gold fittings and a cool edge light.
const paradeInk=skinInk.clone();
paradeInk.vertexShader='varying vec2 textile;\n'+skinInk.vertexShader.replace('shade=color;', 'shade=color;textile=uv;');
const atlas=new T.DataTexture(brocade(),side,side);
atlas.magFilter=T.LinearFilter;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.generateMipmaps=true;atlas.needsUpdate=true;
paradeInk.uniforms.pattern={value:atlas};
paradeInk.fragmentShader=`
 uniform sampler2D pattern;
 varying vec2 textile;
 varying vec3 shade;varying vec3 N;
 void main(){
  vec3 n=normalize(N);
  float d=dot(n,vec3(-.547,.602,.582));
  float brass=float(textile.x< -1.5);
  float fur=float(textile.x>=0.&&textile.x<.5&&textile.y>.5);
  float steel=float(textile.x>.5&&textile.y<.5);
  float rim=pow(1.-min(1.,abs(n.z)),2.)*max(.0,.78*n.x+.65*n.y);
  float sky=pow(max(.0,dot(n,vec3(.59,.711,-.377))),4.);
  float sheen=pow(max(0.,dot(n,vec3(-.309,.355,.882))),14.+12.*brass);
  float reflection=2.*n.y*n.z;
  float glint=pow(max(0.,1.-abs(reflection+.39)),10.);
  float lit=.393-.107*brass+.332*smoothstep(-.23,.34,d)+.397*max(0.,d)+.396*brass*max(0.,reflection+.15);
  vec3 color=shade*vec3(lit,lit-.044,lit-.051)+vec3(.031,.012,.087)*(1.-d);
  float velvet=fur*.19*pow(max(0.,1.-abs(n.z)),3.)*max(0.,n.y+.11);
  color+=vec3(1.,.696,.523)*(.838*rim+.616*sky+velvet);
  float edge=pow(max(0.,-.744*n.x+.502*n.y-.444*n.z),5.);
  float bounce=pow(max(0.,.41*n.x-.725*n.y+.19*n.z),2.);
  color+=vec3(.424,.606,1.)*((.28+.153*fur)*edge+.191*steel*glint+.079*bounce);
  color+=vec3(1.,.867,.569)*(sheen*(.084+brass*.93+steel*.27-fur*.046)+brass*(glint*.72+.024));
  float mask=texture2D(pattern,max(textile,vec2(0.))).r;
  if(textile.x< -2.5)color=shade*(.9333+.098*max(0.,n.z));
  if(textile.x>.5&&textile.y>.5)color=shade*vec3(1.37,1.32,1.25)+vec3(.074,.063,.035);
  gl_FragColor=vec4(color*(textile.x<0.?1.:mask),1.);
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
  p.xyz+=normalize(normalMatrix*objectNormal)*.0038;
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
 const uv=new Float32Array(nv*2).fill(-1);
 const boneIds=new Map();
 function boneFor(j){
  if(!boneIds.has(j)){
   const bone=new T.Bone();j.add(bone);boneIds.set(j,bones.length);bones.push(bone);
  }
  return boneIds.get(j);
 }
 let vi=0,ii=0;
 for(const p of parts){
  const main=boneFor(p.parent),cage=p.geometry.userData.cage;
  const links=cage?.nodes.map(boneFor);
  mat.multiplyMatrices(inv,p.matrixWorld);nm.getNormalMatrix(mat);
  const a=p.geometry.attributes;
  if(a.uv)uv.set(a.uv.array,vi*2);
  for(let i=0;i<a.position.count;i++){
   v.fromBufferAttribute(a.position,i).applyMatrix4(mat).toArray(pos,(vi+i)*3);
   v.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize().toArray(normal,(vi+i)*3);
   color.set(a.color.array.subarray(i*3,i*3+3),(vi+i)*3);
   const k=(vi+i)*4,t=cage?.weight[i]||0;
   weights[k]=1-t;ids[k]=cage?links[cage.links[i]]:main;
   if(t){weights[k+1]=t;ids[k+1]=links[cage.links[i]+1]}
  }
  for(const z of p.geometry.index.array)idx[ii++]=vi+z;
  vi+=a.position.count;
 }
 for(const p of removed)p.removeFromParent();for(const g of geometries)g.dispose();
 const geo=new T.BufferGeometry();
 for(const [key,arr,size] of [['position',pos,3],['normal',normal,3],['color',color,3],['uv',uv,2],['skinWeight',weights,4],['skinIndex',ids,4]])geo.setAttribute(key,new T.BufferAttribute(arr,size));
 geo.setIndex(new T.BufferAttribute(nv<65536?new Uint16Array(idx):idx,1));
 geo.computeBoundingSphere();
 const mesh=new T.SkinnedMesh(geo,root.userData.rig.D.frame!=null?paradeInk:skinInk);mesh.name='gpu-body';mesh.frustumCulled=false;root.add(mesh);
 root.updateMatrixWorld(true);
 const skeleton=new T.Skeleton(bones);
 mesh.bind(skeleton,root.matrixWorld);
 if(outline){let edge=new T.SkinnedMesh(geo,skinLine);edge.name='gpu-outline';edge.frustumCulled=false;root.add(edge);edge.bind(skeleton,root.matrixWorld);edge.renderOrder=1}
 const r=root.userData.rig;
 r.batched=true;
 for(const chain of r.flex||[]){
  for(const key of ['g','P','N','weight','links'])delete chain[key];
 }
 root.userData.skeleton=skeleton;root.userData.renderStats={originalDraws:removed.length,draws:outline?2:1,triangles:idx.length/3,bones:bones.length};
 return root;
}

// Standalone glTF 2.0 export. Each transform in the live rig is a real joint.
// Skin vertices are expressed in the rest pose at t=0. Clips are in place.
import {mkdirSync,writeFileSync} from 'node:fs';
import {T,makeCreature,animateCreature} from '../dist/creatures.mjs';
import {frameFor,periodFor} from '../dist/cast.mjs';
import {ROSTER} from '../dist/data.mjs';
import {moveFor,melee} from '../dist/motion.mjs';
import {crc32,deflateSync} from 'node:zlib';
import {brocade,side} from '../dist/brocade.mjs';
// Embed the actual runtime mask as lossless grayscale PNG. All GLBs work
// offline and have no external texture dependencies.
function png(){
 const word=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b};
 function chunk(name,data){
  const payload=Buffer.concat([Buffer.from(name),data]);
  return Buffer.concat([word(data.length),payload,word(crc32(payload))]);
 }
 const pixels=brocade(),rows=Buffer.alloc(side*(side+1));
 for(let y=0;y<side;y++)for(let x=0;x<side;x++)rows[y*(side+1)+x+1]=pixels[4*(x+y*side)];
 const head=Buffer.concat([word(side),word(side),Buffer.from([8,0,0,0,0])]);
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]);
}
const cloth=png();
const folder=new URL('../design/build-v15/models/',import.meta.url);
mkdirSync(folder,{recursive:true});
const names={0:'Iskra',1:'Brum',2:'Neri',3:'Zik',4:'Vetrik',5:'Blik',6:'Tuman',7:'Mokh',
 14:'Vulkano',17:'Nimb',20:'Solar',22:'Buzz',28:'Aurel',33:'Sumrak',36:'Fjord',40:'Vesper',
 45:'Raizen',51:'Levia',54:'Kitsune',55:'Inferno'};
const srgb=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
function material(name,metallicFactor,roughnessFactor){
 return {name,doubleSided:true,pbrMetallicRoughness:{metallicFactor,roughnessFactor}};
}
function encode(b){
 const root=makeCreature(b,{lod:2}),rig=root.userData.rig,hero=names[b.id];
 const json={
  asset:{version:'2.0',generator:'BEAST BREAK - export-leads.mjs'},
  scene:0,scenes:[{name:b.name,nodes:[0,1]}],nodes:[],meshes:[],skins:[],
  materials:[material('Fibre',.015,.78),material('Gilding',.71,.295),material('Polished stone',.15,.22)],
  buffers:[{byteLength:0}],bufferViews:[],accessors:[],animations:[]
 };
 for(const [name,metal,rough] of [['Brocade',.052,.548],['Engraved steel',.371,.33],['Brushed fur',0,.797],['Edge',.15,.22]]){
  const m=material(name,metal,rough);
  m.pbrMetallicRoughness.baseColorTexture={index:0};
  if(name==='Edge')m.emissiveFactor=b.id===0?[.51,.086,.009]:[.017,.223,.62];
  json.materials.push(m);
 }
 json.materials.push(material('Iris',.013,.29));
 json.images=[{name:hero+'.Textiles',mimeType:'image/png',bufferView:0}];
 json.textures=[{source:0}];
 json.bufferViews.push({buffer:0,byteLength:cloth.length,byteOffset:0});
 let offset=(cloth.length+3)&~3;
 const chunks=[cloth,Buffer.alloc(offset-cloth.length)];
 function attr(a,type,bounds=false,target){
  const n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[type],count=a.length/n;
  const bytes=Buffer.from(a.buffer,a.byteOffset,a.byteLength);
  const bufferView=json.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target})-1;
  chunks.push(bytes);offset+=bytes.length;
  const padding=(4-offset%4)%4;
  if(padding){chunks.push(Buffer.alloc(padding));offset+=padding}
  const out={type,count,componentType:a instanceof Float32Array?5126:a instanceof Uint16Array?5123:5125,bufferView};
  if(bounds){
   out.min=Array(n).fill(Infinity);out.max=Array(n).fill(-Infinity);
   a.forEach((v,i)=>{out.min[i%n]=Math.min(out.min[i%n],v);out.max[i%n]=Math.max(out.max[i%n],v)});
  }
  return json.accessors.push(out)-1;
 }
 const keys=new Map([[root,'Root'],[rig.body,'Spine'],[rig.head,'Head'],[rig.waist,'Pelvis'],[rig.grip,frameFor(b.id)===1?'Shield':'Staff']]);
 for(const [key,name] of Object.entries({arms:'UpperArm',hands:'Forearm',legs:'Thigh',feet:'Foot',boots:'Shin',eyes:'Eyelid',ears:'Ear',skirts:'Coattail',weapons:'Blade'}))
  rig[key].forEach((o,i)=>keys.set(o,name+(i?'.L':'.R')));
 for(const {hip,knee,ankle,front,k} of rig.limbs??[]){
  const suffix=(rig.limbs.length===4?(front?'.Fore':'.Hind'):'')+(k>0?'.L':'.R');
  keys.set(hip,'Thigh'+suffix);keys.set(knee,'Shin'+suffix);keys.set(ankle,'Foot'+suffix);
 }
 for(const name of ['claws','quills','fans','ribs','flippers','orbs','insectLimbs'])
  rig[name]?.forEach((o,i)=>keys.set(o,name+'.'+i));
 for(const name of ['strike','target','tool','clock','orbit','pine','abdomen'])if(rig[name])keys.set(rig[name],name);

 for(const [i,o] of rig.palms.entries())if(o)keys.set(o,'Palm.'+(i?'L':'R'));
 for(const [i,o] of rig.mantle.entries())keys.set(o,'Pauldron.'+(i?'L':'R'));
 rig.gesture?.digits.forEach(([a,b],k)=>{keys.set(a,'Digit.'+k);keys.set(b,'Tip.'+k)});
 keys.set(rig.lumbar,'WaistLock');keys.set(rig.jaw,'Jaw');keys.set(rig.nose,'Nose');keys.set(rig.tongue,'Tongue');
 for(const [i,o] of rig.pupils.entries())keys.set(o,'Pupil.'+(i?'L':'R'));
 for(const [i,o] of rig.catchlights.entries())keys.set(o,'Reflection.'+(i?'L':'R'));
 for(const [i,o] of rig.gaze.entries())keys.set(o,'Iris.'+(i?'L':'R'));
 for(const [i,o] of rig.brows.entries())keys.set(o,'Brow.'+(i?'L':'R'));
 rig.flex.forEach(({nodes,kind},i)=>nodes.slice(1).forEach((o,j)=>{if(!keys.has(o))keys.set(o,kind+'.'+i+'.'+j)}));
 rig.tails.forEach((o,i)=>keys.set(o,i?'Tail.'+i:'Tail'));
 rig.wings.forEach((o,i)=>keys.set(o,'Wing.'+(i?'L':'R')));
 rig.ties.forEach((o,i)=>keys.set(o,'Charm.'+i));
 rig.streamers.forEach((chain,i)=>chain.forEach((o,j)=>keys.set(o,'Scarf.'+i+'.'+String(j).padStart(2,'0'))));
 const bones=[],meshes=[],indices=new Map();
 animateCreature(root,0,{loop:true});
 // Bind the flexible sections at zero curvature, before animation deforms them.
 for(const {nodes,g,P,N,kind} of rig.flex){
  nodes.slice(1).forEach(j=>{
   j.quaternion.identity();
   if(['UpperLid','LowerLid','Lip'].includes(kind))j.position.set(0,0,0);
  });
  g.attributes.position.array.set(P);g.attributes.normal.array.set(N);
 }
 root.updateMatrixWorld(true);
 root.traverse(o=>{
  if(o.name==='cel')meshes.push(o);
  if(!o.isGroup)return;
  indices.set(o,bones.length);bones.push(o);
 });
 for(const o of bones){
  if(o===root)json.nodes.push({name:hero,mesh:0,skin:0});
  let children=o.children.filter(c=>indices.has(c)).map(c=>indices.get(c)+1);
  json.nodes.push({name:keys.get(o)||'Detail.'+indices.get(o),translation:o.position.toArray(),
   rotation:o.quaternion.toArray(),scale:o.scale.toArray(),children:children.length?children:undefined});
 }
 const inverse=Float32Array.from(bones.flatMap(o=>o.matrixWorld.clone().invert().toArray()));
 json.skins.push({name:hero+'.Armature',skeleton:1,joints:bones.map((_,i)=>i+1),inverseBindMatrices:attr(inverse,'MAT4')});
 const verts=[],colors=[],normals=[],weights=[],joints=[],uv=[],faces=Array.from({length:8},()=>[]),v=new T.Vector3(),m=new T.Matrix3();
 for(const mesh of meshes){
  const {attributes:a,index}=mesh.geometry;
  const base=verts.length/3,skin=indices.get(mesh.parent);
  m.getNormalMatrix(mesh.matrixWorld);
  for(let i=0;i<a.position.count;i++){
   verts.push(...v.fromBufferAttribute(a.position,i).applyMatrix4(mesh.matrixWorld).toArray());
   v.fromBufferAttribute(a.normal,i).applyMatrix3(m).normalize();
   if(!v.lengthSq())v.set(0,1,0);
   normals.push(...v.toArray());
   colors.push(...v.fromBufferAttribute(a.color,i).toArray().map(srgb));
   uv.push(Math.max(0,a.uv?.getX(i)??0),Math.max(0,a.uv?.getY(i)??0));
   const cage=mesh.geometry.userData.cage;
   if(cage){
    const t=cage.weight[i],k=cage.links[i];
    weights.push(1-t,t,0,0);joints.push(indices.get(cage.nodes[k]),indices.get(cage.nodes[k+1]),0,0);
   }else{weights.push(1,0,0,0);joints.push(skin,0,0,0)}
  }
  const c=a.color.array;
  for(let i=0;i<index.count;i+=3){
   const ia=index.array[i],ib=index.array[i+1],ic=index.array[i+2];
   const p=ia*3;
   const metal=a.uv?.getX(ia)===-2;
   const stone=c[p+1]>.59&&c[p+2]>.39&&c[p]<.43;
   const u=a.uv?.getX(ia);
   const fabric=u>=0?3+(u>.5?1:0)+(a.uv.getY(ia)>.5?2:0):0;
   faces[u===-3?7:fabric||(metal?1:stone?2:0)].push(ia+base,ib+base,ic+base);
  }
 }
 const floats=(a,type,bounds=false)=>attr(Float32Array.from(a),type,bounds,34962);
 const attributes={POSITION:floats(verts,'VEC3',true),NORMAL:floats(normals,'VEC3'),COLOR_0:floats(colors,'VEC3'),
  TEXCOORD_0:floats(uv,'VEC2'),WEIGHTS_0:floats(weights,'VEC4'),JOINTS_0:attr(Uint16Array.from(joints),'VEC4',false,34962)};
 const primitives=[];
 for(const [i,face] of faces.entries())if(face.length)primitives.push({indices:attr(Uint32Array.from(face),'SCALAR',false,34963),attributes,material:i});
 json.meshes.push({name:hero+'.Costume',primitives});
 for(const key of ['idle',0,1,2,3,'guard','burst','hit','victory','defeat','signature']){
  const pose=typeof key==='number'||['guard','burst'].includes(key)?moveFor(b,key):key;
  const duration=key==='signature'?2.16:key==='idle'?periodFor(b.id):key==='hit'?.471:key==='defeat'?.755:key===0?.825:key===3||key==='burst'?1.56:1.04;
  const steps=Math.round(36*duration);
  const timeline=Float32Array.from({length:steps+1},(_,i)=>duration*i/steps);
  const clip={name:hero+'.'+pose,samplers:[],channels:[]};
  const frames=bones.map(()=>({translation:[],rotation:[],scale:[]}));
  for(let i=0;i<=steps;i++){
   const phase=i/steps,t=phase*periodFor(b.id);
   const attack=melee.has(pose)?Math.sin(phase*Math.PI)**2:0;
   animateCreature(root,t,{loop:true,pose,phase,travel:attack});
   for(const [j,o] of bones.entries()){
    const f=frames[j],q=o.quaternion.toArray();
    const last=f.rotation.length-4;
    if(last>=0&&q.reduce((s,n,k)=>s+n*f.rotation[last+k],0)<0)for(let k=0;k<4;k++)q[k]*=-1;
    f.rotation.push(...q);f.translation.push(...o.position.toArray());f.scale.push(...o.scale.toArray());
   }
  }
  const input=attr(timeline,'SCALAR',true);
  for(const [j,f] of frames.entries())for(const [path,data] of Object.entries(f)){
   const size=path==='rotation'?4:3;
   if(!data.some((x,i)=>Math.abs(x-json.nodes[j+1][path][i%size])>1e-6))continue;
   const output=attr(Float32Array.from(data),'VEC'+size);
   const sampler=clip.samplers.push({input,output,interpolation:'LINEAR'})-1;
   clip.channels.push({sampler,target:{node:j+1,path}});
  }
  json.animations.push(clip);
 }
 json.buffers[0].byteLength=offset;
 const text=Buffer.from(JSON.stringify(json)),pad=Buffer.alloc((4-text.length%4)%4,32);
 const header=Buffer.alloc(20),bin=Buffer.alloc(8);
 header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+text.length+pad.length+offset,8);
 header.writeUInt32LE(text.length+pad.length,12);header.write('JSON',16);
 bin.writeUInt32LE(offset);bin.write('BIN\0',4);
 const glb=Buffer.concat([header,text,pad,bin,...chunks]);
 writeFileSync(new URL(hero+'.glb',folder),glb);
 console.log({hero,joints:bones.length,vertices:verts.length/3,triangles:faces.reduce((n,f)=>n+f.length/3,0),clips:json.animations.length,bytes:glb.length});
}
const targets=process.argv.slice(2).map(Number);
for(const b of ROSTER)if(!targets.length||targets.includes(b.id))encode(b);

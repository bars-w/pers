// Dependency-free browser bundles. No platform credentials or server code.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,statSync,rmSync,existsSync} from 'node:fs';
import {dirname,resolve,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
const root=fileURLToPath(new URL('../',import.meta.url));
const dir=resolve(root,'dist'),read=file=>readFileSync(resolve(dir,file),'utf8');
const targets={web:'web',vk:'vk',playgama:'playgama',android:'android/www'};
const selection=process.argv[2]||'web';
if(selection!=='all'&&!Object.hasOwn(targets,selection))throw new Error('Use web, vk, playgama, android or all');
const worker=read('sw.js');
const list=JSON.parse(worker.match(/const FILES=(\[[\s\S]*?\]);/)[1]);
const shell=JSON.parse(worker.match(/const SHELL=(\[[\s\S]*?\]);/)[1].replaceAll("'",'"'));
const includes=new Set([...list.filter(f=>f!=='./'),'./vendor/THREE-LICENSE','./art/Nunito-OFL.txt']);
for(const f of includes){
 if(!/^\.\/[\w./-]+$/.test(f)||f.includes('..')||!statSync(resolve(dir,f)).isFile())throw Error(f);
}
for(const f of shell)if(!includes.has(f))throw Error('Missing boot file '+f);
for(const [target,folder] of Object.entries(targets)){
 if(selection!=='all'&&selection!==target)continue;
 const out=resolve(root,'out',folder);
 const marker=resolve(out,'beast-release.json');
 if(existsSync(out)){
  if(!existsSync(marker)||JSON.parse(readFileSync(marker)).target!==target)throw Error('Unmanaged output '+out);
  rmSync(out,{recursive:true});
 }
 mkdirSync(out,{recursive:true});
 const files=new Set(includes);
 if(target==='web')files.add('./sw.js');
 let bytes=0,boot=0,compressed=0;
 for(const f of files){
  const dst=resolve(out,f);
  mkdirSync(dirname(dst),{recursive:true});
  if(f==='./index.html'){
   const html=read(f).replace('name="beast-platform" content="web"','name="beast-platform" content="'+target+'"');
   if(!html.includes('name="beast-platform" content="'+target+'"'))throw Error('No platform metadata');
   writeFileSync(dst,html);
  }else copyFileSync(resolve(dir,f),dst);
  const size=statSync(dst).size;
  bytes+=size;
  if(shell.includes(f)||f==='./sw.js'){
   boot+=size;compressed+=/\.(m?js|html|css)$/.test(f)?gzipSync(readFileSync(dst)).length:size;
  }
 }
 if(boot>1000000)throw Error('Initial resources exceed 1 MB');
 const report={target,version:17,offlineCache:target==='web',files:files.size,bytes,boot,estimatedGzip:compressed};
 writeFileSync(marker,JSON.stringify(report,null,2)+'\n');
 console.log(relative(root,out),JSON.stringify(report));
}

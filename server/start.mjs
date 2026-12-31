import {createServer} from 'node:http';
import {readFileSync,createReadStream,mkdirSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {extname} from 'node:path';
import {Matches} from './matches.mjs';
const web=new URL('../dist/',import.meta.url);
const assets=new Set(JSON.parse(readFileSync(new URL('sw.js',web),'utf8').match(/const FILES=(\[[\s\S]*?\]);/)[1]));
assets.add('./sw.js');
const mime={'.html':'text/html; charset=utf-8','.webp':'image/webp','.woff2':'font/woff2','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.mp3':'audio/mpeg'};
export function serve(file,options={}){
 const arena=new Matches(file,options);
 const timer=setInterval(()=>arena.tick(),300);
 const server=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  const path=req.url.split('?')[0];
  if(path==='/api/arena'){
   res.setHeader('Cache-Control','no-store');
   res.setHeader('Content-Type','application/json; charset=utf-8');
   try{
    if(req.method==='GET')return res.end('{"arena":1}');
    if(req.method!=='POST'||req.headers['content-type']!=='application/json'||
       req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)throw Error('Запрос отклонён');
    let body='';
    for await(const part of req){
     body+=part;
     if(body.length>4096)throw Error('Слишком много данных');
    }
    const token=req.headers.authorization?.replace(/^Bearer /,'')||'';
    const result=arena.request(token,JSON.parse(body));
    return res.end(JSON.stringify(result));
   }catch(e){
    res.statusCode=400;
    return res.end(JSON.stringify({error:/^[А-Я]/.test(e.message)?e.message:'Ошибка запроса'}));
   }
  }
  res.setHeader('X-Beast-Arena','1');
  const asset=path==='/'?'./index.html':'.'+path;
  if(req.method!=='GET'||!assets.has(asset)){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',mime[extname(asset)]||'application/octet-stream');
  createReadStream(new URL(asset,web)).on('error',()=>res.destroy()).pipe(res);
 });
 server.on('close',()=>{clearInterval(timer);arena.db.close()});
 return server;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const path=process.env.ARENA_DIR||fileURLToPath(new URL('../.arena/',import.meta.url));
 mkdirSync(path,{recursive:true,mode:0o700});
 const port=Number(process.env.PORT||8080);
 serve(path+'/arena.sqlite',{ranked:process.env.ARENA_PILOT==='1',privateForms:process.env.ARENA_FORMS==='1'})
  .listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Arena HTTP',port));
}

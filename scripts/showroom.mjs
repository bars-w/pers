import baked from '../dist/art/costume-shading.mjs';
// Bundle a self-contained, file://-compatible inspection page from the game code.
// Use an import map to keep Three.js and its shared classes singletons.
import {readFileSync,writeFileSync} from 'node:fs';
const read=(path,enc='utf8')=>readFileSync(new URL('../dist/'+path,import.meta.url),enc);
const modules=['vendor/three.core.min.js','vendor/three.module.min.js','sculpt.mjs','ornaments.mjs','cast.mjs','heraldry.mjs','bestiary.mjs','visage.mjs','insignia.mjs','wild-motion.mjs','drape.mjs','silk.mjs','brocade.mjs','relics.mjs','footwork.mjs','duel.mjs','choreography.mjs','motion.mjs','move-set.mjs','graphics.mjs',
 'art/costume-shading.mjs','portrait-sculpt.mjs','atelier.mjs','creatures.mjs','software.mjs','gpu-rig.mjs','render-runtime.mjs','data.mjs'];
// The file:// showroom already embeds the combined table.
const imports={'bb/lighting.mjs':'data:text/javascript,export%20async%20function%20lightHeroes()%7B%7D'};
for(const module of modules){
 const js=(module==='art/costume-shading.mjs'?'export default '+JSON.stringify(baked):read(module)).replace(/(from\s*["'])\.\//g,'$1bb/'+(module.startsWith('vendor/')?'vendor/':''));
 imports['bb/'+module]='data:text/javascript;base64,'+Buffer.from(js).toString('base64');
}
import {ROSTER} from '../dist/data.mjs';
const faces=Object.fromEntries(ROSTER.map(({id})=>[id,'data:image/webp;base64,'+read('art/faces/'+id+'.webp','base64')]));
const template=read('showroom.html').replace("const faceURL=id=>'./art/faces/'+id+'.webp';",'const faces='+JSON.stringify(faces)+';const faceURL=id=>faces[id];');
const page=template.replace('{"imports":{"bb/":"./","./art/costume-shading.mjs":"./lighting.mjs"}}',JSON.stringify({imports}))
 .replace(/\.\/art\/(faces\/\d|court)\.webp/g,(_,file)=>'data:image/webp;base64,'+read('art/'+file+'.webp','base64'))
 .replace('Three.js license: ./vendor/THREE-LICENSE',read('vendor/THREE-LICENSE'));
writeFileSync(process.argv[2]||new URL('../design/build-v16/showroom.html',import.meta.url),page);

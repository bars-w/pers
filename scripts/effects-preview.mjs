// Render the ten Settings buttons as isolated effects, one per second.
// Run with node scripts/effects-preview.mjs > out/effects.wav
import {ELEMENTS} from '../dist/data.mjs';
import {renderCue} from '../dist/sfx.mjs';

const names=[...ELEMENTS.map(e=>e.id),'wood','metal','crystal'];
const rate=44100,bytes=names.length*rate*2;
const wav=Buffer.alloc(44+bytes);
wav.write('RIFF',0);
wav.writeUInt32LE(36+bytes,4);
wav.write('WAVEfmt ',8);
wav.writeUInt32LE(16,16);
wav.writeUInt16LE(1,20); // PCM
wav.writeUInt16LE(1,22); // mono
wav.writeUInt32LE(rate,24);
wav.writeUInt32LE(rate*2,28);
wav.writeUInt16LE(2,32);
wav.writeUInt16LE(16,34);
wav.write('data',36);
wav.writeUInt32LE(bytes,40);
names.forEach((name,index)=>{
 const pcm=renderCue(name,rate);
 for(let i=0;i<pcm.length;i++)wav.writeInt16LE(Math.round(pcm[i]*32767),44+2*(index*rate+i));
});
process.stdout.write(wav);

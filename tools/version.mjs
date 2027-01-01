// Vor jedem Veröffentlichen: node tools/version.mjs
import {createHash} from 'node:crypto'; import {readFileSync,writeFileSync} from 'node:fs';
const sw=readFileSync('sw.js','utf8'), h=createHash('sha256');
for(const d of sw.match(/DATEIEN=\[(.*?)\]/)[1].split(',').map(x=>x.slice(1,-1))) h.update(readFileSync(d==='./'?'index.html':d));
h.update(sw.replace(/VERSION='.*?'/,''));
const v=h.digest('hex').slice(0,10), neu=sw.replace(/VERSION='.*?'/,`VERSION='${v}'`);
if(process.argv[2]==='--pruefen'){ if(neu!==sw){console.error('Version veraltet: node tools/version.mjs ausführen');process.exit(1)} }
else writeFileSync('sw.js',neu);
console.log(v);

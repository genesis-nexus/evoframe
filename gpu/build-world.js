// Writes a place outdoors as one file that works offline: dist/island-3d.html
//   cd gpu && npm ci && node build-world.js [place]
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { here,script } from './bundle.js';
const [place='island']=process.argv.slice(2),target=join(here,'../dist/'+place+'-3d.html');
const app=await script('world-page.js',{minify:!process.env.DEBUG}),safe=text=>text.replace(/<\/(script)/gi,'<\\/$1');
const note='/*! Three.js r188, MIT License, Copyright 2010-2026 three.js authors */\n';
const page=readFileSync(join(here,'world.html'),'utf8').replace('<body>','<body data-place="'+place+'">').replace('/*PAGE*/',()=>note+safe(app));
mkdirSync(join(here,'../dist'),{recursive:true});writeFileSync(target,page);console.log('Wrote '+target+', '+(page.length/1e6).toFixed(1)+' MB');

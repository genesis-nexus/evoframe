// Writes the preview as one file that works offline: dist/office-3d.html
//   cd gpu && npm ci && node build.js [run.json] [page.html]
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { dirname,join,resolve } from 'node:path';
import { here,script,worker } from './bundle.js';
const [source=join(here,'../examples/three-bosses.json'),target=join(here,'../dist/office-3d.html')]=process.argv.slice(2);
const app=await script('page.js'),engine=worker();
const safe=text=>text.replace(/<\/(script)/gi,'<\\/$1'),data=JSON.stringify(JSON.parse(readFileSync(source,'utf8'))).replaceAll('<','\\u003c');
// Three.js is free to use under the MIT license, which asks for this note.
const note='/*! Three.js r188, MIT License, Copyright 2010-2026 three.js authors */\n';
const parts={RUN:data,ENGINE:safe(engine),PAGE:note+safe(app)},page=readFileSync(join(here,'page.html'),'utf8').replace(/\/\*(RUN|ENGINE|PAGE)\*\//g,(_,name)=>parts[name]);
mkdirSync(dirname(resolve(target)),{recursive:true});writeFileSync(target,page);console.log('Wrote '+target+', '+(page.length/1e6).toFixed(1)+' MB');

// Writes the 3D wallpaper as one file that works offline: dist/wallpaper-3d.html. Its replay
// slot stays empty for the macOS app and bin/wallpaper.js, so it plays the alpine valley's
// demo until a run is put in.
//   cd gpu && npm ci && node build-wallpaper.js
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { here,script } from './bundle.js';
const target=join(here,'../dist/wallpaper-3d.html');
const app=await script('wallpaper-page.js',{minify:!process.env.DEBUG}),safe=text=>text.replace(/<\/(script)/gi,'<\\/$1');
const note='/*! Three.js r188, MIT License, Copyright 2010-2026 three.js authors */\n';
const page=readFileSync(join(here,'wallpaper.html'),'utf8').replace('<body>','<body data-place="wild" data-mode="wallpaper">').replace('/*PAGE*/',()=>note+safe(app));
mkdirSync(join(here,'../dist'),{recursive:true});writeFileSync(target,page);console.log('Wrote '+target+', '+(page.length/1e6).toFixed(1)+' MB');

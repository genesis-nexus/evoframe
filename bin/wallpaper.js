// Turns one saved run into a live wallpaper page: the scene alone, looping, offline.
// node bin/wallpaper.js Replay.json [wallpaper.html]
// The input may also be a saved Watch.html or the name of a built-in world.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { movieHTML } from './assistant.js';
import { root } from './inline.js';
import { packs, parsePrompt, recipe, simulate } from '../src/engine.js';
import { located } from '../src/environment.js';
import { importRun } from '../src/trace.js';

const saved=/<script type="application\/json" id="savedRun">([\s\S]*?)<\/script>/;

// Reads the run out of a replay file or a saved movie, and checks that it replays.
export function savedRunData(text){
  const found=saved.exec(text);
  const json=found?found[1]:text;
  if(!found&&/^\s*</.test(text))throw Error('This page holds no saved run. Save the run from the player first.');
  importRun(json);
  return JSON.parse(json);
}

// The player with wallpaper mode set, for a run or for the default world.
export function wallpaperHTML(data,template){
  if(!template.includes('<body>'))throw Error('The player is out of date. Rebuild the package first.');
  const page=template.replace('<body>','<body data-mode="wallpaper">');
  return data?movieHTML(data,page):page;
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [source,dest='wallpaper.html']=process.argv.slice(2);
  if(!source)throw Error('Usage: node bin/wallpaper.js Replay.json|Watch.html|'+Object.keys(packs).join('|')+' [wallpaper.html]');
  const data=Object.hasOwn(packs,source)?recipe(simulate(located(parsePrompt(packs[source].demo))),true):savedRunData(readFileSync(source,'utf8'));
  writeFileSync(dest,wallpaperHTML(data,readFileSync(join(root,'dist','index.html'),'utf8')),{flag:'wx'});
  console.log('Wrote '+dest+'. Open it full screen, or load it in a wallpaper app.');
}

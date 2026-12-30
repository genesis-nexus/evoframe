// Builds the page of the graphics card preview. Needs the packages in this folder.
//   cd gpu && npm ci && node bundle.js
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { basename,dirname,join,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inline } from '../bin/inline.js';

export const here=dirname(fileURLToPath(import.meta.url)),web=join(here,'../web');
// The scene code is used a second time with a recorder in place of its brushes. Each entry
// lists the imports that change; everything else stays the module of the canvas player.
const staged=['scene.js','workplace.js','scene-assets.js','tidehaven.js','wilds.js'];
const swapped={
  'scene.js':['art.js','fury.js','landscape.js','previews.js','tower.js','evolution.js','sunport.js','colony.js','glowwood.js','metro.js','dystopia.js'],
  'wilds.js':['cityscape.js','landscape.js'],
  'tidehaven.js':['cityscape.js','landscape.js','wilds.js','stage.js'],
  'workplace.js':['cityscape.js','landscape.js','wilds.js','stage.js','district.js','people.js'],
  'scene-assets.js':['cityscape.js']
};
const keep={'workplace.js':{'art.js':true}};
const recorder={name:'recorder',setup(b){
  b.onResolve({filter:/^staged:/},a=>({path:join(web,a.path.slice(7)),namespace:'staged'}));
  b.onResolve({filter:/^\./,namespace:'staged'},a=>{
    const from=basename(a.importer),to=basename(a.path);
    if(staged.includes(to))return {path:join(web,to),namespace:'staged'};
    if(swapped[from]?.includes(to)&&!keep[from]?.[to])return {path:join(here,'record.js'),namespace:'file'};
    return {path:resolve(web,a.path),namespace:'file'};
  });
  b.onLoad({filter:/.*/,namespace:'staged'},a=>({contents:readFileSync(a.path,'utf8'),loader:'js',resolveDir:web}));
}};
export async function script(entry,{minify=true,format='iife'}={}){
  const r=await build({entryPoints:[join(here,entry)],bundle:true,minify,format,write:false,target:'es2022',legalComments:'none',plugins:[recorder],nodePaths:[join(here,'node_modules')],absWorkingDir:here});
  return r.outputFiles[0].text;
}
// The canvas player draws its places in a worker, which it starts from this text.
export const worker=()=>inline({app:'web/scene.js'});

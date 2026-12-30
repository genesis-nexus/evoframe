// Writes the copy of Three.js that the player carries, so that the player builds with no
// install. Run it after changing the version of three in package.json:
//   cd gpu && npm ci && node vendor.js
// `node vendor.js --check` only says whether the copy in the repository is this one.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
import { dirname,join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here=dirname(fileURLToPath(import.meta.url)),out=join(here,'../vendor/three');
const pkg=JSON.parse(readFileSync(join(here,'node_modules/three/package.json'),'utf8'));
// Everything the scene code imports from three: the renderer, its node language and the two
// effects of the post-processing.
const entry=["export * from 'three/webgpu';","export * from 'three/tsl';","export { bloom } from 'three/addons/tsl/display/BloomNode.js';","export { ao } from 'three/addons/tsl/display/GTAONode.js';"].join('\n');
export async function copy(){
  const r=await build({stdin:{contents:entry,resolveDir:here,loader:'js'},bundle:true,format:'esm',minify:true,target:'es2022',legalComments:'none',write:false,logLevel:'error'});
  const text=r.outputFiles[0].text.trimEnd(),cut=text.lastIndexOf('export{');
  // The player's bundler reads only the last statement, which lists the names, and the
  // copy imports nothing.
  if(cut<1||!';}\n'.includes(text[cut-1])||!/^export\{[\w$]+ as [\w$]+(,[\w$]+ as [\w$]+)*\};$/.test(text.slice(cut))||/^\s*import\b/m.test(text))throw new Error('The shape of the three.js build changed');
  return '// three.js '+pkg.version+', https://threejs.org, MIT License (see LICENSE). Made by gpu/vendor.js.\n'+text+'\n';
}
export const hash=text=>createHash('sha256').update(text).digest('hex');
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const text=await copy();
  if(process.argv.includes('--check')){
    const kept=readFileSync(join(out,'three.js'),'utf8');
    if(kept!==text){console.error('vendor/three/three.js is not three.js '+pkg.version+' as gpu/vendor.js makes it');process.exit(1);}
    console.log('vendor/three/three.js is three.js '+pkg.version);
  }else{
    mkdirSync(out,{recursive:true});writeFileSync(join(out,'three.js'),text);writeFileSync(join(out,'LICENSE'),readFileSync(join(here,'node_modules/three/LICENSE')));
    writeFileSync(join(out,'VERSION'),pkg.version+'\n'+hash(text)+'\n');
    console.log('Wrote three.js '+pkg.version+' to vendor/three, '+Math.round(text.length/1024)+' KB');
  }
}

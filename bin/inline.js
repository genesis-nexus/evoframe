// Minimal bundler for this project's named ESM imports. No network or install step.
import { readFileSync } from 'node:fs';
import { resolve,dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
export const root=fileURLToPath(new URL('../',import.meta.url));
// `page` names the entry that needs a document. Everything before the mark also runs in a
// worker, which the player starts from its own script.
export function inline(entries,page) {
  const cache=new Map();
  function mod(path) {
    if(cache.has(path))return cache.get(path).name;
    const name='module'+cache.size;
    const out={name,body:''};
    cache.set(path,out);
    const exported=[];
    let code=readFileSync(path,'utf8')
      .replace(/^import\s*\{([^}]+)\}\s*from\s*'(.+?)';/gm,(_,names,p)=>'const {'+names+'}='+mod(resolve(dirname(path),p))+';')
      .replace(/^export\s*\{([^}]+)\};/gm,(_,names)=>{exported.push(names);return '';})
      .replace(/^export ((?:async )?(?:const|function\*?|class)) (\w+)/gm,(_,kind,id)=>{exported.push(id);return kind+' '+id;});
    out.body='const '+name+'=(()=>{\n'+code+'\nreturn {'+exported.join(',')+'};})();\n';
    cache.delete(path);cache.set(path,out);
    return name;
  }
  const names=Object.entries(entries).map(([key,p])=>key+':'+mod(resolve(root,p))),last=page&&cache.get(resolve(root,entries[page]));
  return [...cache.values()].map(o=>(o===last?'/*PAGE*/':'')+o.body).join('')+(page?'':'/*PAGE*/')+'\nconst modules={'+names.join(',')+'};';
}

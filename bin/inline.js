// Minimal bundler for this project's ES modules. No network or install step.
import { readFileSync } from 'node:fs';
import { resolve,dirname,basename,join,sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { swap } from '../gpu/swaps.js';
export const root=fileURLToPath(new URL('../',import.meta.url));
const web=join(root,'web'),vendor=join(root,'vendor'),three=join(vendor,'three','three.js');
// `a as b` becomes `a:b` in an import and `b:a` in the list a module returns.
const imported=names=>names.replace(/\b([\w$]+)\s+as\s+([\w$]+)/g,'$1:$2');
const listed=names=>names.split(',').map(n=>n.trim()).filter(Boolean).map(n=>{const [a,b]=n.split(/\s+as\s+/);return b?b+':'+a:a;});
// Where an import leads. Three.js comes from the copy in vendor/three, and a scene module
// that the graphics card stages is used a second time with a recorder in place of its brushes.
function locate(spec,from){
  if(spec==='three/webgpu'||spec==='three/tsl'||spec.startsWith('three/addons/'))return {path:three};
  if(spec.startsWith('staged:'))return {path:join(web,spec.slice(7)),staged:true};
  if(spec.startsWith('lazy:'))return {path:resolve(dirname(from.path),spec.slice(5)),lazy:true};
  if(from.staged){
    const way=swap(basename(from.path),basename(spec));
    if(way==='staged')return {path:join(web,basename(spec)),staged:true};
    if(way==='record')return {path:join(root,'gpu','record.js')};
  }
  return {path:resolve(dirname(from.path),spec)};
}
// `page` names the entry that needs a document. Everything before the mark also runs in a
// worker, which the player starts from its own script. A module imported as `lazy:path`
// stands for its `load()`, which runs that module, and everything only it needs, on the first
// call. Those modules come after the mark, so the worker never reads them.
export function inline(entries,page) {
  const cache=new Map(),late=new Map(),roots=new Map(),byName=new Map(),needs=[];let phase=cache;
  // Every name a module imports has to be one that the other module returns.
  const need=(names,target,from)=>{needs.push({names:names.split(',').map(n=>n.trim().split(/\s+as\s+/)[0]).filter(Boolean),target,from});return target;};
  const key=at=>(at.lazy?'lazy:':at.staged?'staged:':'')+at.path;
  function mod(at) {
    const id=key(at),known=cache.get(id)||late.get(id);
    if(known)return known.name;
    const name='module'+(cache.size+late.size);
    const out={name,body:'',path:at.path};
    if(at.lazy){
      roots.set(id,{at,name});out.body='const '+name+'={load:()=>later().'+name+'};\n';out.loader=true;out.exported=['load'];byName.set(name,out);cache.set(id,out);return name;
    }
    phase.set(id,out);byName.set(name,out);
    const exported=out.exported=[],own=phase;
    let code=readFileSync(at.path,'utf8');
    if(at.path.startsWith(vendor+sep)){
      // A vendored file is already one module: only its closing list of names is read.
      const cut=code.lastIndexOf('export{');
      exported.push(...listed(code.slice(cut+7,code.lastIndexOf('}'))));code=code.slice(0,cut);
    }else code=code
      .replace(/^import\s*\*\s*as\s+([\w$]+)\s+from\s*'(.+?)';/gm,(_,local,p)=>'const '+local+'='+mod(locate(p,at))+';')
      .replace(/^import\s*\{([^}]+)\}\s*from\s*'(.+?)';/gm,(_,names,p)=>'const {'+imported(names)+'}='+need(names,mod(locate(p,at)),at.path)+';')
      .replace(/^export\s*\{([^}]+)\}\s*from\s*'(.+?)';/gm,(_,names,p)=>{const m=need(names,mod(locate(p,at)),at.path);exported.push(...listed(names).map(n=>{const [b,a=b]=n.split(':');return b+':'+m+'.'+a;}));return '';})
      .replace(/^export\s*\{([^}]+)\};/gm,(_,names)=>{exported.push(...listed(names));return '';})
      .replace(/^export ((?:async )?(?:const|let|function\*?|class)) ([\w$]+)/gm,(_,kind,id)=>{exported.push(id);return kind+' '+id;});
    out.body='const '+name+'=(()=>{\n'+code+'\nreturn {'+exported.join(',')+'};})();\n';
    own.delete(id);own.set(id,out);
    return name;
  }
  const names=Object.entries(entries).map(([k,p])=>k+':'+mod({path:resolve(root,p)}));
  // The modules that only lazy imports reach are made inside one function.
  phase=late;const made=[...roots.values()].map(({at,name})=>name+':'+mod({path:at.path,staged:at.staged}));
  for(const {names,target,from} of needs){
    const list=new Set(byName.get(target).exported.map(e=>e.split(':')[0]));
    for(const n of names)if(!list.has(n))throw new Error(from.slice(root.length)+' imports '+n+', which '+byName.get(target).path.slice(root.length)+' does not export. Give each export its own line.');
  }
  const last=page&&cache.get(resolve(root,entries[page])),early=[...cache.values()].filter(o=>o!==last&&!o.loader);
  const later=roots.size?'const later=(()=>{let made=null;return ()=>made??=(()=>{\n'+[...late.values()].map(o=>o.body).join('')+'return {'+made.join(',')+'};})();})();\n':'';
  // A lazy import comes first, as it may be read before the mark: its load() is only called
  // on the page, after the modules it makes are defined.
  return [...cache.values()].filter(o=>o.loader).map(o=>o.body).join('')+early.map(o=>o.body).join('')+'/*PAGE*/'+later+'/*APP*/'+(last?last.body:'')+'\nconst modules={'+names.join(',')+'};';
}

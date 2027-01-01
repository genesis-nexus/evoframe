// What check.js looks at of the shared meshes: the poses of every animal and a few trees.
import { model } from '../web/architect.js';
import { KINDS } from './critters.js';
import { together } from './grove.js';
import { stags } from './deer.js';
import { studied } from './herd.js';
import { Painter } from './paint.js';
import { whole } from './slices.js';
import { broadleaf,pine } from './trees.js';

export const animals=()=>({...Object.fromEntries(Object.entries(KINDS).map(([k,p])=>[k,studied(p,1)])),doe:studied(stags(false),6),stag:studied(stags(true),6)});
export function trees(){
  const list=[0,1,2,3].flatMap(row=>{const m=model();(row%2?pine:broadleaf)(m,row*20,0,0,1,'#4f7a2c',row,0);return new Painter({unit:6}).add(m,{corners:true}).filter(g=>g.kind==='leaf').map(g=>({g,row}));});
  return {list,all:whole(together(list))};
}

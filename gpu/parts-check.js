// What check.js looks at of the shared meshes: the poses of every animal, a few trees, and a
// wood of every kind of plant at every distance.
import { vec4 } from 'three/tsl';
import { model } from '../web/architect.js';
import { KINDS } from './critters.js';
import { BLADE,Roots,SEED,meadow,planted } from './forest.js';
import { together } from './grove.js';
import { gait,stags } from './deer.js';
export { gait };
export const poses=stags(false).length;
import * as THREE from 'three/webgpu';
import { Herd,studied } from './herd.js';
import { Painter } from './paint.js';
import { whole } from './slices.js';
import { broadleaf,pine } from './trees.js';

export const animals=()=>({...Object.fromEntries(Object.entries(KINDS).map(([k,p])=>[k,studied(p,1)])),doe:studied(stags(false),6),stag:studied(stags(true),6)});
export function trees(){
  const list=[0,1,2,3].flatMap(row=>{const m=model();(row%2?pine:broadleaf)(m,row*20,0,0,1,'#4f7a2c',row,0);return new Painter({unit:6}).add(m,{corners:true}).filter(g=>g.kind==='leaf').map(g=>({g,row}));});
  return {list,all:whole(together(list))};
}
export function wood(count=900){
  const plants=new Float32Array(count*SEED);for(let i=0;i<count;i++)plants.set([i%3,i*7,i%50*9,0,1,.2,.4,.1,i,(i/3|0)%3,i%90?-1:4],i*SEED);
  const roots=new Roots([4]),soot={colorNode:vec4(0)},grass=new Float32Array(100*BLADE).fill(.5);return {count,trees:planted(plants,roots,{unit:6,dust:vec4(1),soot}),grass:meadow(grass,40)};
}
// How many buffers each mesh binds, of which WebGPU allows eight.
const buffers=m=>new Set(Object.values(m.geometry.attributes).map(a=>a.data||a)).size;
export const bound=()=>[...Object.entries({...KINDS,deer:stags(true)}).map(([k,poses])=>[k,Math.max(...new Herd({add(){}},{poses,unit:1,material:()=>new THREE.MeshStandardNodeMaterial()}).meshes.map(buffers))]),...(({trees,grass})=>[['wood',Math.max(...trees.map(buffers))],['meadow',Math.max(...grass.map(buffers))]])(wood())];

// The poses of the valley's deer (herd.js). They walk with their legs in step with the ground
// they cover. The canvas player keeps 16 poses of a stride; here there are 64, and the
// graphics card finds everything between them. Two more stand and graze.
import { GAIT,deer } from 'staged:wilds.js';

export const STEPS=64;
export const stags=antlers=>[...Array.from({length:STEPS},(_,i)=>deer(i/STEPS*GAIT,{antlers})),deer(null,{antlers}),deer(null,{antlers,grazing:true})];
// The two poses that an animal of a scene stands between, and how far.
export function gait({name='',stride=null}){
  if(stride===null)return [STEPS+(/g1$/.test(name)?1:0)];
  const at=stride*STEPS;return [Math.floor(at)%STEPS,Math.floor(at+1)%STEPS,at%1];
}

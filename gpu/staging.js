// The moment of a run that the graphics card draws: the canvas player's own scene code,
// with a recorder in place of its brushes. Nothing here changes the run.
import { drawFrame } from 'staged:scene.js';
import { record } from './record.js';
export const stageAt=(run,time,settings={})=>record(canvas=>drawFrame({...canvas,getContext:()=>({getTransform:()=>({a:1,e:0,f:0}),setTransform(){},createRadialGradient:()=>({addColorStop(){}})})},run,time,{budget:10,...settings}));

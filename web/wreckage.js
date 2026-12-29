import { surface } from './architect.js';
import { M } from './blocks.js';

// Small models for a flooded place: what floats by, and the boats that come to help.
const rubber=surface('plain','#e2571f',{gloss:.35}),paint=surface('plain','#2f7f86',{gloss:.4}),vest=surface('plain','#f2c52e'),skin=surface('plain','#a8704a');
export const plank=m=>{for(const [y,l,a] of [[-2.2,8,.1],[0,10,-.05],[2.3,7,.16]])m.bar([-l,y,.4+a],[l,y+a*4,.6],.9,M.timber,5);m.bar([-3,-3.4,1.2],[-2.4,3.4,1.2],.6,M.brown,5);};
export const crate=m=>{m.box(0,0,-2,3.4,3.4,5.6,M.timber,{top:M.brown});m.bar([-3.5,-3.5,3.4],[3.5,3.5,3.7],.4,M.brown,4);};
export const barrel=m=>{m.bar([-4,0,.6],[4,0,.6],2.4,paint,14);for(const x of [-3.4,0,3.4])m.bar([x-.3,0,.6],[x+.3,0,.6],2.6,M.dark,14);};
export const raft=m=>{
  for(const s of [-1,1])m.bar([-9,s*3.8,1.4],[6,s*3.8,1.4],1.7,rubber,10);m.bar([6,3.8,1.4],[10.4,0,2.4],1.7,rubber,10);m.bar([6,-3.8,1.4],[10.4,0,2.4],1.7,rubber,10);m.bar([-9,-3.8,1.4],[-9,3.8,1.4],1.5,rubber,10);m.box(-1,0,.4,8,3,.8,M.dark);m.box(-10.6,0,.6,1,1.2,4.4,M.dark);
  for(const [x,y,h] of [[-6,.4,6.6],[-.6,-1.2,5.6],[3.4,1,5.4]]){m.bar([x,y,1.4],[x,y,h-1],1.35,vest,8);m.bar([x,y,h-.6],[x,y,h+1.2],.9,skin,8);m.bar([x-.1,y,h+1],[x-.1,y,h+1.7],1,M.dark,8);}
};

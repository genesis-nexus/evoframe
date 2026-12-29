import { TAU } from './art.js';
import { clamp } from '../src/scenario.js';

// Small helpers that the cities share.
export const alpha=(hex,a)=>hex+Math.round(clamp(a,0,1)*255).toString(16).padStart(2,'0');
export const hash=(a,b=0)=>{const x=Math.sin(a*127.1+b*311.7+17.3)*43758.5453;return x-Math.floor(x);};
// A moving picture on a wall, drawn in the wall's own plane.
export function screen(b,p,u,U,z,Z,t,seed,[c0,c1,c2]){
  const {poly,line,ctx}=b,at=(a,c)=>p(u+(U-u)*a,z+(Z-z)*c),full=[at(0,0),at(1,0),at(1,1),at(0,1)];
  poly([p(u-.03,z-1.4),p(U+.03,z-1.4),p(U+.03,Z+1.4),p(u-.03,Z+1.4)],'#0a1224');
  ctx.save();b.path(full,true);ctx.clip();
  poly(full,b.grad(...at(0,1),...at(1,0),c0,c1));
  const scene=(Math.floor(t/6)+seed)%3;
  if(scene===0)for(let i=0;i<7;i++){const k=.18+.72*Math.abs(Math.sin(t*1.3+i*1.1+seed));poly([at(.06+i*.13,0),at(.15+i*.13,0),at(.15+i*.13,k),at(.06+i*.13,k)],i%2?c2:'#ffffffd0');}
  else if(scene===1)for(let j=0;j<4;j++){const pts=[];for(let i=0;i<=14;i++)pts.push(at(i/14,.22+j*.18+.1*Math.sin(i*.8+t*2+j)));line(pts,j%2?c2:'#ffffffc8',2.2);}
  else{
    const cx=.5+.12*Math.sin(t*.7);
    const ring=(r,color)=>poly(Array.from({length:22},(_,i)=>at(cx+Math.cos(i/22*TAU)*r*.72,.52+Math.sin(i/22*TAU)*r)),color);
    ring(.4,c2);ring(.29,c0);ring(.17,'#fff8e6');
  }
  const sweep=(t*.4+seed*.3)%1.6-.3;poly([at(sweep,0),at(sweep+.1,0),at(sweep+.22,1),at(sweep+.12,1)],'#ffffff30');
  ctx.restore();
}
// People wait at the curb, cross together and wait again. Groups share one pose, so
// a crowd costs little more than a few figures.
export function crossing(groups,t,period=13){
  return groups.map((g,i)=>{
    const u=t/period+hash(i,3)*.06,turn=Math.floor(u),f=clamp(((u-turn)*period-1.2-i%4*.35)/(period*.62),0,1),e=f*f*(3-2*f);
    const back=(turn+i)%2===0,k=back?1-e:e,[x0,y0,x1,y1]=g,moving=f>0&&f<1?Math.min(1,Math.min(f,1-f)*9):0;
    return {x:x0+(x1-x0)*k,y:y0+(y1-y0)*k,dx:(x1-x0)*(back?-1:1),dy:(y1-y0)*(back?-1:1),pace:moving,travel:e*Math.hypot(x1-x0,(y1-y0)/.49)};
  });
}

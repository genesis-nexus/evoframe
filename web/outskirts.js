import { chance,surface } from './architect.js';
import { F,M,block,campanile,curb,drum,rect,sail,slab,terraces,ziggurat } from './blocks.js';

// The rest of a city, from the next street to the horizon. Quarters near the eye use the
// same builders as the center. Those further away become simpler step by step.
export const streets=(from,to,pitch=98,offset=49)=>Array.from({length:to-from+1},(_,i)=>(from+i)*pitch+offset);
const walls=[F.limestone,F.rust,F.sand,F.brick,F.cream,F.graystone,F.ivory,F.clay,F.ash,F.teal,F.smoke,F.azure,F.blush,F.amber],roofs=[M.slate,M.gravel,M.felt,M.slate,M.lawn,M.gravel];
// The two walls that face the viewer, and a roof.
export function mass(m,a,b,z,w,d,h,mat,{top=M.slate,seed=1,size=46,eye=1e9}={}){
  const f=k=>m.face(k?w*2:d*2,h,z,seed+k*17);
  // An eye further along the first axis sees the other side of a building beyond it.
  if(a>eye)m.quad([a-w,b+d,z],[a-w,b-d,z],[a-w,b-d,z+h],[a-w,b+d,z+h],mat,{size,info:f(0),uv:[0,0,d*2,h],n:[-1,0,0]});else m.quad([a+w,b-d,z],[a+w,b+d,z],[a+w,b+d,z+h],[a+w,b-d,z+h],mat,{size,info:f(0),uv:[0,0,d*2,h],n:[1,0,0]});m.quad([a+w,b+d,z],[a-w,b+d,z],[a-w,b+d,z+h],[a+w,b+d,z+h],mat,{size,info:f(1),uv:[0,0,w*2,h],n:[0,1,0]});
  m.quad([a-w,b+d,z+h],[a-w,b-d,z+h],[a+w,b-d,z+h],[a+w,b+d,z+h],top,{size,n:[0,0,1]});
}
const plots=[[[0,0,30,30]],[[-15,0,15,31],[17,-8,14,22]],[[-16,-16,15,15],[16,-14,15,17],[-14,17,17,13],[18,18,13,13]],[[0,-15,32,15],[-15,17,16,13],[17,17,13,14]],[[-17,2,14,30],[15,-17,16,13],[15,15,16,15]]];
// One quarter of `half` units around its middle. `tall` is the height of its highest roof.
export function quarter(m,a,b,tall,seed,{far=0,half=38.6,pave=M.concrete,park=false,eye,walls:faces=walls,roofs:tops=roofs}={}){
  const near=far<1050,mid=far<1750,z=1.3,scale=half/38.6;
  if(near)curb(m,a,b,half,half,pave);else m.quad([a-half,b+half,z],[a-half,b-half,z],[a+half,b-half,z],[a+half,b+half,z],pave,{size:40,n:[0,0,1]});
  if(park)return;
  plots[tall>150?seed%2:Math.floor(chance(seed,1)*plots.length)].forEach(([x,y,w,d],k)=>{
    const A=a+x*scale,B=b+y*scale,W=w*scale-1,D=d*scale-1,n=chance(seed+k*3,2),h=Math.max(12,tall*(k?.34+.5*n:1)),wall=faces[Math.floor(chance(seed+k,3)*faces.length)],roof=tops[Math.floor(chance(k,seed)*tops.length)],kind=Math.floor(chance(seed,k+5)*7);
    if(near){
      const r=Math.min(W,D);
      if(h<48||r<12)block(m,A,B,z,W,D,h,wall,{seed:seed+k,extras:k%2?'tank':'plant',shop:n>.4});
      else if(kind===0)campanile(m,A,B,z,r*.86,h,wall,n>.5?M.copper:M.gold);else if(kind===1)ziggurat(m,A,B,z,r,h,wall,4);else if(kind===2)drum(m,A,B,z,r*.94,h,F.ivory);
      else if(kind===3)sail(m,A,B,z,W*.96,D*.96,h,n>.5?F.teal:F.azure);else if(kind===4)terraces(m,A,B,z,r,h,F.smoke,null,F.azure);else slab(m,A,B,z,W*.96,D*.96,h,wall);
      return;
    }
    if(!mid){mass(m,A,B,z,W,D,h,wall,{top:roof,seed:seed+k,size:90,eye});if(h>120)mass(m,A,B,z+h,W*.6,D*.6,h*.16,wall,{top:roof,seed:seed+k,size:90,eye});return;}
    // Setbacks, a crown and sometimes a spire.
    let at=z,s=1;const steps=h>110?3:h>60?2:1;for(let i=0;i<steps;i++){const part=h*(steps===1?1:steps===2?[.68,.32][i]:[.55,.28,.17][i]);mass(m,A,B,at,W*s,D*s,part,wall,{top:roof,seed:seed+k+i,size:60,eye});at+=part;s*=.76;}
    if(h>150&&n>.35){m.prism(rect(A,B,W*s*.6),at,at+8,M.steel,{inset:.4});m.bar([A,B,at+6],[A,B,at+h*.2],1,M.steel,4);}else if(n>.5)mass(m,A-W*.2,B-D*.2,at,W*s*.4,D*s*.4,6,M.dark,{top:M.dark,eye});
  });
}
// A long bridge held by fans of stays. Its two masts lean apart like open wings. It runs
// along the first axis of its model.
const mastwhite=surface('plain','#e8e6de',{grain:.08}),road=surface('plain','#4d5058'),stay=surface('metal','#dfe6ea',{gloss:.3});
export function causeway(m,length,high=26,tall=150){
  const w=9;m.prism(rect(length/2,0,length/2,w),high-3.4,high,mastwhite,{top:road});
  for(let i=0;i<=8;i++){const x=length*(i+.1)/8.2;if(Math.abs(x/length-.3)>.05&&Math.abs(x/length-.7)>.05)m.prism(rect(x,0,2.6,7),-14,high-3,mastwhite);}
  for(const [x,lean] of [[length*.3,-1],[length*.7,1]]){
    const top=[x+lean*34,0,tall];m.prism(rect(x,0,8,14),-14,4,mastwhite,{inset:.12});
    for(const s of [-1,1]){m.bar([x,s*13,2],[x+lean*9,s*13,high+12],3.4,mastwhite,8);m.bar([x+lean*9,s*13,high+12],top,2.6,mastwhite,8);}
    m.bar(top,[top[0]+lean*3,0,tall+16],1.5,mastwhite,8);m.turned(top[0]+lean*3,0,tall+16,[[1.6,0],[1.6,1.6],[0,2.2]],M.beacon,{sides:8});
    for(let k=1;k<=11;k++)for(const side of [-1,1]){const X=x+side*k*length*.0178+lean*4,q=k/11,from=[x+lean*(14+20*q),0,high+30+(tall-high-34)*q];for(const s of [-1,1])m.bar(from,[X,s*w,high],.42,stay,3);}
  }
  for(let x=12;x<length;x+=34)for(const s of [-1,1]){m.bar([x,s*w,high],[x,s*w,high+9],.3,M.dark,3);m.box(x,s*w,high+9,.9,.9,.8,M.bulb);}
}

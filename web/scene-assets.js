import { clamp,randomFrom } from '../src/scenario.js';
import { surface } from './architect.js';
import { blob } from './landscape.js';
import { black,chrome,foliageplant,matte,oak } from './furniture.js';
import { paces } from './stage.js';
import { place } from './cityscape.js';
import { alpha } from './skyline.js';
import { mix } from './district.js';
import { TAU } from './art.js';
import { tableau } from './tableau.js';

// Stages what the director chose: who moves where, which props stand around and what light
// falls on them. Only names from the director's vocabulary reach this module, and every
// position is a pure function of the recorded turn and the time within it.
const smooth=x=>{const u=clamp(x,0,1);return u*u*(3-2*u);};
const paint=(c,more)=>surface('plain',c,{grain:.05,...more}),foil=c=>surface('metal',c,{gloss:.45}),lit=(c,k=1)=>surface('glow',c,{glow:k});
const bright=['#ff6f59','#ffc145','#2ec4b6','#c77dff','#fff1b8','#5aa9ff'];
export function sceneTime(frame,phase,still){
  if(!frame.scene)return null;
  const p=still?(frame.scene.move==='close'?1:.58):clamp(phase,0,1);
  return {...frame.scene,p,has:key=>frame.scene.props.includes(key)};
}
// ---- Models, in the units of a person 62 tall -----------------------------
const card=paint('#c08a55',{grain:.14}),card2=paint('#d3a26b',{grain:.14}),tape=paint('#eadcb0'),label=paint('#f4f1ea'),sponge=paint('#e8798c'),cream=paint('#fff2dc'),berry=paint('#b3173f'),flame=lit('#ffd27a',1.6),shade=lit('#ff9a3d',.9),band=paint('#7a2d2a'),pole=paint('#e8962e'),plank=paint('#c99a5b',{grain:.16}),amber=lit('#ffb02e',1.4),lens=lit('#ff3b24',1.8);
const enamel=paint('#d9583b'),linen=paint('#f3efe4'),crust=paint('#c98a45',{grain:.2}),wool=paint('#a8432f',{grain:.16}),stripe=paint('#f0c878'),iron=paint('#5a6472'),toolbox=paint('#c7382e'),straw=paint('#c9a25c',{grain:.3}),teal=paint('#1f9c93'),housing=paint('#e0a52c',{grain:.1}),slate=paint('#8d9aa8'),night=paint('#0e2036'),sack=paint('#c2a878',{grain:.22}),tiles=paint('#a34a33',{grain:.18});
const soil=paint('#5b3d28',{grain:.3}),leaf=paint('#5fa045',{grain:.12}),green=lit('#5fe08a',.8),sky=lit('#5ab8ff',.8),bowl=['#f4efe2','#4f8fb0','#e9b44c'].map(c=>paint(c)),produce=['#d8432f','#f0932b','#7fae3a','#f2c94c'].map(c=>paint(c)),pillow=['#2f8a86','#e0a94e','#7d5ba6'].map(c=>paint(c)),sticky=['#ffd84d','#ff8f6b','#7fd1c4','#a9b8ff'].map(c=>paint(c)),skin=['#8d5a3b','#e0b08c','#5d3a28'].map(c=>paint(c)),stone=['#9a968e','#84807a','#b0aa9e'].map(c=>paint(c,{grain:.24}));
// Cloth and roofs are seen from both sides.
const cloth=(m,p,mat,n)=>{m.quad(...p,mat,{n});m.quad(...[...p].reverse(),mat,{n});};
const parcel=(m,a,b,z,w,d,h,i=0)=>{m.box(a,b,z,w,d,h,i%2?card2:card);m.box(a,b,z+h,w*.16,d+.1,.15,tape);m.box(a,b+d+.05,z+h*.45,w*.16,.1,h*.55,tape);m.box(a+w*.45,b+d+.05,z+h*.2,w*.3,.1,h*.26,label);};
export const models={
  parcels:m=>{parcel(m,0,0,0,15,12,19);parcel(m,24,9,0,11,10,14,1);parcel(m,3,-2,19,11,10,13,1);parcel(m,-20,13,0,9,8,10,1);},
  cake:m=>{m.turned(0,0,0,[[17,0],[17,.8],[0,.8]],chrome,{sides:30});m.turned(0,0,.8,[[13.6,0],[13.6,7],[0,7]],sponge,{sides:30});m.turned(0,0,6.6,[[14.2,0],[14.2,1.6],[0,1.8]],cream,{sides:30});m.turned(0,0,8.2,[[8.6,0],[8.6,6],[0,6]],sponge,{sides:26});m.turned(0,0,13.6,[[9.1,0],[9.1,1.5],[0,1.7]],cream,{sides:26});
    for(let i=0;i<10;i++){const q=i/10*TAU;blob(m,Math.cos(q)*11.6,Math.sin(q)*11.6,9.2,1.3,1.3,1.2,berry,[4,7]);}for(let i=0;i<5;i++){const q=i/5*TAU,x=Math.cos(q)*5,y=Math.sin(q)*5;m.turned(x,y,15,[[.6,0],[.6,6.4],[0,6.4]],paint(bright[i]),{sides:7});m.turned(x,y,21.6,[[0,0],[.75,1],[.45,2.4],[0,3.4]],flame,{sides:7});}},
  easel:m=>{for(const x of [-1,1])m.bar([x*15,8,0],[x*5,-2,74],1,oak,7);m.bar([0,-20,0],[0,-3,70],1,oak,7);m.box(0,4.4,25,21,.9,1.6,oak);m.box(0,2.6,26.6,24,1,34,black);m.box(0,3.7,28,22.6,.2,31,matte);
    for(let i=0;i<5;i++)m.box(-15+i*6.6,4,31,2.1,.2,[6,9,8,14,19][i],paint(bright[[2,1,0,2,1][i]]));m.box(-6,4,55,12,.2,1.6,black);m.box(-10,4,52,8,.2,1.1,paint('#8b98a5'));},
  lantern:m=>{m.turned(0,0,0,[[2.6,0],[2.8,1.4],[6.4,3.4],[8.6,8],[8.6,11],[6.4,15.6],[2.8,17.6],[2.6,19]],shade,{sides:18});for(const z of [0,18.4])m.turned(0,0,z,[[3.1,0],[3.1,1.1],[0,1.1]],band,{sides:14});m.bar([0,0,-7],[0,0,0],.35,band,5);},
  scaffold:m=>{for(const x of [-1,1])for(const y of [-1,1])m.bar([x*42,y*17,0],[x*42,y*17,88],1.9,pole,8);for(const z of [30,62]){for(let i=-2;i<=2;i++)m.box(0,i*6.4,z,44,2.8,1.6,plank);for(const y of [-1,1]){m.bar([-42,y*17,z+16],[42,y*17,z+16],1.3,pole,6);}}
    for(const y of [-1,1]){m.bar([-42,y*17,0],[42,y*17,62],1.1,pole,6);m.bar([42,y*17,0],[-42,y*17,62],1.1,pole,6);}for(let i=0;i<9;i++)m.bar([34,19,6+i*9],[42,19,6+i*9],.6,pole,5);m.turned(42,17,88,[[2,0],[2.6,1],[2.2,5],[0,6]],amber,{sides:12});m.box(-20,0,64,7,5,7,card);m.turned(12,2,64,[[4,0],[4.6,7],[4,7]],paint('#5b8aa8'),{sides:14});},
  beacon:m=>{m.box(0,0,0,5.4,3.4,2,black);m.turned(0,0,2,[[4,0],[4.2,2.4],[3,5.4],[0,6.4]],lens,{sides:14});},
  potted:m=>foliageplant(m,1.05,3),
  meal:m=>{m.box(0,0,27,66,17,1.8,plank);for(const x of [-1,1]){for(const y of [-1,1])m.bar([x*50,y*14,0],[x*54,y*3,27],1.5,oak,6);m.box(x*52,0,25,2,14,2,oak);}
    m.box(0,0,28.8,60,8,.3,linen);for(const x of [-36,36]){m.turned(x,0,29,[[7,0],[8.4,1.4],[8.4,9],[7.6,10],[0,10.6]],enamel,{sides:20});m.turned(x,0,39.4,[[1.6,0],[1.6,1.6],[0,2]],black,{sides:10});}
    for(let i=0;i<10;i++){const a=-52+(i%5)*26,q=i<5?-11.5:11.5;m.turned(a,q,28.8,[[2.4,0],[5.4,3.2],[5,3.2],[0,1.8]],bowl[i%3],{sides:14});blob(m,a,q,31,4,4,1.4,produce[i%4],[4,8]);}
    for(let i=0;i<5;i++)blob(m,-9+i*4.6,i%2?2:-2,31,5.4,2.6,2.4,crust,[5,8],.1,i);for(const x of [-18,20])for(let i=0;i<6;i++)blob(m,x+Math.cos(i*2.1)*3.4,Math.sin(i*2.1)*3.4,31+(i%2)*2.4,2.6,2.6,2.5,produce[i%4],[5,8]);},
  rug:m=>{m.box(0,0,0,58,40,.5,wool);for(const x of [-44,-15,15,44])m.box(x,0,.5,5,39,.12,stripe);for(const [i,[a,q]] of [[-34,-22],[32,-24],[38,20]].entries())blob(m,a,q,3.4,10,10,3.8,pillow[i],[7,12],.05,i);
    m.box(0,0,.5,13,9,1,oak);m.turned(-4,0,1.6,[[3.4,0],[5,2],[4.6,5.4],[1.6,7],[0,8]],enamel,{sides:16});m.bar([.4,0,4],[4.4,0,6.8],.8,enamel,6);for(const q of [-5,5])m.turned(7,q,1.6,[[1.5,0],[2,3],[0,1]],linen,{sides:12});},
  tools:m=>{m.box(0,0,25,40,13,2.6,plank);for(const x of [-1,1])for(const y of [-1,1])m.box(x*36,y*10,0,2,2,25,oak);m.box(0,0,8,36,9,1.4,plank);m.box(24,-2,10,9,6,8,toolbox);m.box(-24,2,27.6,6,4,5.6,iron);m.box(-24,2,33.2,2.6,5.4,3,iron);
    for(let i=0;i<4;i++)m.box(-4+i*1.4,-6+i*3.6,27.6+(i%2)*2,22,1.6,2,i%2?plank:oak);m.quad([14,2,28],[31,5,28],[30,10,28],[13,5,28],chrome,{n:[0,0,1]});m.box(33,7,27.8,3.4,1.8,2.6,band);
    for(const x of [-1,1]){m.bar([-62+x*9,12,0],[-60+x*6,0,74],1.3,pole,6);m.bar([-62+x*8,-20,0],[-60+x*6,0,74],1.1,pole,6);}for(let i=1;i<7;i++){const k=i/7;m.bar([-62-9+3*k,12-12*k,74*k],[-62+9-2*k,12-12*k,74*k],1.1,pole,6);}
    for(let i=0;i<7;i++)m.box(58+(i%2)*1.5,-4+(i%3)*8,Math.floor(i/3)*3.4,26,3.4,3,i%2?plank:oak);},
  bed:m=>{m.box(0,0,0,70,8,2.4,soil);for(let i=0;i<9;i++)for(let j=0;j<4;j++){const u=j*1.6+i,x=-62+i*15.5;m.bar([x,0,2],[x+Math.cos(u)*3.6,Math.sin(u)*3.2,8+(i*j)%4],.7,leaf,4);blob(m,x+Math.cos(u)*4,Math.sin(u)*3.6,9+(i*j)%4,2.6,2,1.5,leaf,[4,7]);}},
  baskets:m=>{for(const [i,[a,q,k]] of [[0,0,1],[26,8,.86],[-22,11,.8]].entries()){m.turned(a,q,0,[[8*k,0],[11.5*k,6*k],[12.4*k,12*k],[11.4*k,12*k],[0,9*k]],straw,{sides:20});m.turned(a,q,11.4*k,[[12.8*k,0],[13*k,1.6*k],[11.6*k,1.8*k]],oak,{sides:20});for(let j=0;j<11;j++){const u=j*2.4,r=j?7.6*k*Math.sqrt(j/11):0;blob(m,a+Math.cos(u)*r,q+Math.sin(u)*r,13*k+(1-r/9)*3.4,3.1*k,3.1*k,2.9*k,produce[(i+(j%3?0:1))%4],[5,8]);}}},
  tent:m=>{const h=78,W=62,D=44;for(const x of [-1,1])for(const y of [-1,1])m.bar([x*W,y*D,0],[x*W,y*D,h],1.6,chrome,8);
    for(const x of [-1,1])cloth(m,[[x*W*1.05,-D*1.06,h-2],[x*W*1.05,D*1.06,h-2],[0,D*1.06,h+30],[0,-D*1.06,h+30]],linen,[x*.5,0,.87]);for(const x of [-1,1])for(const y of [-1,1])cloth(m,[[x*W*1.05,y*D*1.06,h-2],[0,y*D*1.06,h-2],[0,y*D*1.06,h+30],[x*W*.525,y*D*1.06,h+14]],cream,[0,y,0]);
    for(let i=0;i<10;i++)m.box(-W+W*.1+i*W*.2,D*1.06,h-10,W*.1,.4,9,i%2?teal:linen);cloth(m,[[-W,-D,0],[W,-D,0],[W,-D,h-2],[-W,-D,h-2]],cream,[0,1,0]);m.box(0,D*1.09,h+6,2.6,.5,13,teal);m.box(0,D*1.09,h+10,6.5,.5,5,teal);
    for(const x of [-34,2]){m.box(x,-20,12,13,20,2,oak);m.box(x,-20,14,12.4,19.4,4,linen);m.box(x,-12,18,12.4,11,1.2,teal);blob(m,x,-34,20,9,4.6,2.4,cream,[5,9]);for(const a of [-1,1])for(const b of [-1,1])m.box(x+a*11,-20+b*18,0,1,1,12,chrome);}m.box(40,-26,0,11,8,30,cream);m.box(40,-17.8,18,2,.4,7,teal);m.box(40,-17.8,20.4,4,.4,2.2,teal);m.turned(0,0,h+4,[[0,0],[5,1],[4,6],[0,7]],shade,{sides:14});},
  engine:m=>{m.box(0,0,3,34,18,30,housing);m.box(0,0,0,38,21,3,iron);m.box(0,0,33,30,15,2,iron);for(let i=0;i<8;i++)m.box(-25+i*4.2,18.2,10,1.3,.5,16,black);m.box(17,18.3,11,11,.5,15,black);m.box(17,18.9,20,8,.3,3.4,green);m.box(13,18.9,14,1.8,.3,2.6,amber);m.box(19,18.9,14,1.8,.3,2.6,lens);
    m.bar([-24,-6,35],[-24,-6,58],3,chrome,12);m.turned(-24,-6,58,[[4,0],[4,3],[0,4]],iron,{sides:14});m.turned(8,0,35,[[11,0],[11,3],[4,8],[0,8.6]],pole,{sides:20});m.bar([34,8,8],[62,16,2],1.5,black,8);m.bar([62,16,2],[84,2,2],1.5,black,8);for(const x of [-1,1])m.bar([x*30,-20,3],[x*30,-20,44],1.2,pole,6);m.bar([-30,-20,44],[30,-20,44],1.2,pole,6);m.turned(30,-20,45,[[2,0],[3,1.4],[2.4,6],[0,7.4]],amber,{sides:12});}
};
// Things that grow while people work on them. `n` counts the finished parts, from 0 to 5.
const board=(m,W,z,h)=>{for(const x of [-1,1]){m.bar([x*W,12,0],[x*W,-12,0],1.5,black,6);m.bar([x*W,0,0],[x*W,0,z+h],1.5,chrome,8);}m.box(0,0,z,W,1.1,h,black);m.box(0,1.2,z+1.6,W-1.8,.3,h-3.2,matte);};
export const stages={
  cards:n=>m=>{const W=46,z=30,h=48;board(m,W,z,h);for(const x of [-15,15])m.box(x,1.7,z+4,.35,.1,h-8,slate);for(let c=0;c<3;c++)m.box(-30+c*30,1.7,z+h-7,9,.2,2.4,[berry,amber,green][c]);
    for(let i=0;i<12;i++){const col=i<n?0:i<n+2?1:2,row=col===2?11-i:col===1?i-n:i;m.box((1-col)*30+(row%2?6:-6),1.8,z+h-16-Math.floor(row/2)*8.6,4.8,.3,6.4,sticky[i%4]);}},
  vacancies:n=>m=>{const W=46,z=30,h=48;board(m,W,z,h);m.box(0,1.7,z+h-8,30,.2,3.4,teal);for(let i=0;i<8;i++){const a=33-(i%4)*22,q=z+h-26-Math.floor(i/4)*17;m.box(a,1.8,q,8.6,.3,14,linen);m.box(a,2.1,q+5.6,3.4,.2,3.4,sticky[i%4]);m.turned(a,2.2,q+9.4,[[0,0],[1.8,.5],[1.8,2.6],[0,3.2]],skin[i%3],{sides:10});m.box(a,2.1,q+1.4,6,.2,1.2,i<n?green:slate);}},
  screen:n=>m=>{const W=52,z=34,h=46;for(const x of [-1,1])m.bar([x*24,14,0],[x*24,-12,0],1.8,black,6);for(const x of [-1,1])m.bar([x*24,0,0],[x*24,0,z+6],1.8,chrome,8);m.box(0,0,z,W,1.8,h,black);m.box(0,1.9,z+2,W-2.4,.2,h-4,night);
    m.box(0,2.2,z+7,44,.2,5,slate);const w=44*(n+.6)/5.6;m.box(44-w,2.5,z+7.6,w,.2,3.8,green);for(let i=0;i<6;i++)m.box(38-i*9,2.2,z+17,3,.2,4+i*2.6+(i%2)*2,i<=n?sky:slate);for(let i=0;i<4;i++){m.box(-28,2.2,z+34-i*5,10,.2,1.6,i<n?linen:slate);m.box(-42,2.2,z+33.4-i*5,2,.2,3,i<n?green:slate);}},
  wall:n=>m=>{const rng=randomFrom(77),rows=2+n;for(let r=0;r<rows;r++){let x=-84+(r%2)*7;for(let i=0;x<80;i++){const w=8+rng()*6;if(r<rows-1||i%4!==3)m.box(x+w,(rng()-.5)*1.6,r*7.4,w-.5,9.5-r*.5,7.1,stone[Math.floor(rng()*3)]);x+=w*2;}}
    for(let i=0;i<9;i++)blob(m,-78+i*19.5,15+(i%2)*5,4.4,10,6.4,4.6,sack,[6,10],.12,i);for(let i=0;i<6;i++)blob(m,-60+i*24,16,11.6,10,6,4.4,sack,[6,10],.12,i+9);for(let i=0;i<5;i++)m.box(96+(i%2)*10,2+(i%3)*8,Math.floor(i/3)*7,7,4.6,6.6,stone[i%3]);},
  frame:n=>m=>{const W=64,D=42,H=52,top=H+34,x=[-W,-W/3,W/3,W];m.box(0,0,0,W+5,D+5,3,stone[1]);if(n>0)for(const a of x)for(const y of [-1,1])m.box(a,y*D,3,2,2,H,plank);
    if(n>1){for(const y of [-1,1])m.box(0,y*D,H+3,W+3,2.2,3.4,oak);for(const a of [-1,1])m.box(a*W,0,H+3,2.2,D,3.4,oak);}if(n>2){for(const a of x)for(const y of [-1,1])m.bar([a,y*(D+5),H+2],[a,0,top],1.8,plank,6);m.bar([-W-3,0,top],[W+3,0,top],2,oak,6);}
    if(n>3)for(let i=0;i<5;i++)m.box(0,-D,6+i*9.4,W-2,1,8.6,i%2?plank:card2);if(n>4)for(const y of [-1,1]){const k=y<0?1:.52;cloth(m,[[-W-6,y*(D+7),H],[W+6,y*(D+7),H],[W+6,y*(D+7)*(1-k),H+(top-H+2)*k],[-W-6,y*(D+7)*(1-k),H+(top-H+2)*k]],tiles,[0,y*.6,.8]);}
    for(let i=0;i<6;i++)m.box(W+34,-14+(i%3)*9,Math.floor(i/3)*4,24,3.6,3.6,i%2?plank:oak);}
};
const balloon=c=>m=>{m.turned(0,0,0,[[0,0],[1.5,.2],[.7,1.6],[3.4,3.6],[7,8.4],[8.6,14.2],[7.7,19],[4.6,22.4],[0,23.6]],surface('plain',c,{gloss:.35}),{sides:20});};
// ---- Drawing helpers. `s` holds the projection and the stage of a place ----
function balloons(b,s,a,q,z,t,n=5,size=1){
  const o=s.P(a,q,z),k=s.actors.zoom(a,q)*size;
  for(let j=0;j<n;j++){
    const A=a+((j*2.4)%3-1.2)*11*size+Math.sin(t*.9+j*1.7)*2.4,B=q+((j*1.7)%2.6-1.2)*10*size+Math.cos(t*.8+j)*2,h=z+(62+(j*13)%31+Math.sin(t*1.3+j)*2)*size,[x,y]=s.P(A,B,h);
    b.line([o,[o[0]+(x-o[0])*.45-3*k,o[1]+(y-o[1])*.5],[x,y]],'#f4ecd6c0',.7*k);s.actors.print('balloon'+j%5,balloon(bright[j%5]),x,y,k,{sun:.8});
  }
}
// Flags on a sagging cord with a warm bulb between them.
function bunting(b,s,from,to,t,n,{drop=15,size=1,glow=1}={}){
  const {night}=s,point=f=>s.P(from[0]+(to[0]-from[0])*f,from[1]+(to[1]-from[1])*f,from[2]+(to[2]-from[2])*f-Math.sin(f*Math.PI)*drop);
  b.line(Array.from({length:25},(_,i)=>point(i/24)),night>.5?'#d9c9a4':'#4a3c44',1.1);
  for(let i=0;i<n;i++){
    const l=point((i+.12)/n),r=point((i+.88)/n),m=point((i+.5)/n),z=s.actors.zoom(from[0]+(to[0]-from[0])*(i+.5)/n,from[1]+(to[1]-from[1])*(i+.5)/n),sway=Math.sin(t*1.7+i*.9)*1.6,tip=[m[0]+sway*z,m[1]+15*size*z],c=bright[i%6];
    b.poly([l,r,tip],mix(c,'#1b2036',.32*night));b.poly([l,m,tip],mix(mix(c,'#ffffff',.22),'#1b2036',.25*night));
    if(i%2){b.ctx.save();b.ctx.globalCompositeOperation='lighter';b.glow(m[0],m[1]+1,9*size*z,8*size*z,alpha('#ffcf7a',(.25+.6*night)*glow));b.ctx.restore();b.oval(m[0],m[1]+1,1.3*size*z,1.5*size*z,'#fff6d8');}
  }
}
function lanterns(b,s,list,t,size=1){
  const {ctx}=b;
  for(const [i,[a,q,z,cord]] of list.entries()){
    const A=a+Math.sin(t*.7+i)*1.3,[x,y]=s.P(A,q,z),k=s.actors.zoom(a,q)*size;if(cord)b.line([s.P(a,q,z+cord),[x,y-17*k]],'#3b2b30',.8);
    ctx.save();ctx.globalCompositeOperation='lighter';b.glow(x,y-9*k,30*k,30*k,alpha('#ff9a3d',.34+.34*s.night));ctx.restore();s.actors.print('lantern',models.lantern,x,y,k,{sun:.5});
  }
}
// Paper in the air. Each piece turns as it falls and lands on the floor.
function confetti(b,s,[a0,q0,a1,q1],top,cue,t,n=150,size=1){
  const rng=randomFrom(cue.seed);
  for(let i=0;i<n;i++){
    const A=a0+(a1-a0)*rng(),B=q0+(q1-q0)*rng(),slow=.55+rng()*.6,start=rng(),spin=rng()*TAU,f=(start+cue.p*slow*1.5)%1,z=top*(1-f),c=bright[Math.floor(rng()*6)],[x,y]=s.P(A+Math.sin(t*1.6+spin)*6*size,B+Math.cos(t*1.3+spin)*6*size,z),k=s.actors.zoom(A,B)*size,u=spin+t*(3+slow*3),w=2.5*k*Math.cos(u*1.3),h=1.5*k;
    const cx=Math.cos(u),sx=Math.sin(u);b.poly([[x-w*cx-h*sx,y-w*sx+h*cx],[x+w*cx-h*sx,y+w*sx+h*cx],[x+w*cx+h*sx,y+w*sx-h*cx],[x-w*cx+h*sx,y-w*sx-h*cx]],mix(c,'#1b2036',.25*s.night));
  }
}
export function litter(b,s,[a0,q0,a1,q1],seed,n=130){
  const rng=randomFrom(seed+7);for(let i=0;i<n;i++){const a=a0+(a1-a0)*rng(),q=q0+(q1-q0)*rng(),r=1.3+rng()*1.3,u=rng()*TAU;b.poly([[-1,-.5],[1,-.5],[1,.5],[-1,.5]].map(([x,y])=>s.P(a+(x*Math.cos(u)-y*Math.sin(u))*r,q+(x*Math.sin(u)+y*Math.cos(u))*r,.4)),bright[i%6]);}
}
function beacons(b,s,list,t){
  const {ctx}=b;for(const [i,[a,q,z]] of list.entries()){const [x,y]=s.P(a,q,z),k=s.actors.zoom(a,q),e=.62+.38*Math.sin(t*3.1+i*1.3);s.actors.print('beacon',models.beacon,x,y,k*1.5,{sun:.4});ctx.save();ctx.globalCompositeOperation='lighter';b.glow(x,y+16*k,150*k,96*k,alpha('#ff2d14',.3*e*(.6+.4*s.night)));b.glow(x,y-3*k,64*k*e,52*k*e,alpha('#ff3a1e',.75*e));b.glow(x,y-3*k,12*k,11*k,'#ffd9a8c0');ctx.restore();}
}
// A walk along floor points. Returns the place, the way ahead and the distance covered.
export function along(points,distance){
  let left=Math.max(0,distance);for(let i=1;i<points.length;i++){const [p,q]=[points[i-1],points[i]],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(left<=l||i===points.length-1){const k=Math.min(1,left/l);return {a:p[0]+(q[0]-p[0])*k,q:p[1]+(q[1]-p[1])*k,da:q[0]-p[0],dq:q[1]-p[1],done:left>=l&&i===points.length-1};}left-=l;}
}
const lengthOf=points=>points.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
// ---- The studio -----------------------------------------------------------
// The corridor between two rows of desks leads out on the right.
const EXIT=[[-84,-40],[-84,106],[560,106]],FROM=[[283,62],[302,106],[560,106]],STACK=[-66,232];
// Scenes that leave the chairs at the meeting table empty.
export const standing=c=>!!c&&(['cheer','debate','gather','pair','sort','share','rest','repair','tend','patrol','shelter'].includes(c.move)||c.move==='meet'&&!c.has('vacancies'));
// The picture of a prop. Some grow through the turn, in steps that a player can keep.
const piece=(c,name)=>{if(!Object.hasOwn(stages,name))return [name,models[name]];const n=Math.min(5,Math.floor(c.p*6));return [name+'#'+n,stages[name](n)];};
export function officeSet(b,v,s){
  const c=v.cue;if(!c)return;
  const {t,state}=v,{show,actors,figure,P,TABLE,members}=s,[X,Y]=TABLE,z=s.F,thing=(name,a,q,more)=>actors.thing(name,models[name],a,q,{turns:24,shade:0,...more});
  const stand=(a,q,id,to,more)=>show(a,q,()=>figure(a,q,id,{heading:actors.facing(to[0]-a,to[1]-q,a,q),...more}),{r:7,z});
  const walker=(points,distance,id,more={},fade=1)=>{const w=along(points,distance);if(!w||fade<=0)return;show(w.a,w.q,()=>{b.ctx.save();b.ctx.globalAlpha=fade;figure(w.a,w.q,id,{action:'walk',carry:'crate',heading:actors.facing(w.da,w.dq,w.a,w.q),phase:paces(distance,62),pace:w.done?0:1,...more});b.ctx.restore();},{r:7,z});};
  if(c.has('crates'))thing('parcels',STACK[0],STACK[1],{angle:.5,r:20});
  if(c.has('easel'))thing('easel',X-62,Y-62,{angle:-.72,r:14});
  if(c.has('plants'))[[-60,208],[-22,216],[330,214]].forEach(([a,q],i)=>thing('potted',a,q,{angle:i*2,r:10}));
  if(c.has('balloons')){show(-104,14,()=>balloons(b,s,-104,14,0,t,5),{r:9,z});show(332,206,()=>balloons(b,s,332,206,0,t+4,5),{r:9,z});}
  if(['cheer','debate','gather'].includes(c.move)){
    // People stand around the table and keep clear of its two chairs.
    const spots=c.move==='debate'?null:[[X-66,Y+38],[X+2,Y-52],[X+58,Y+30],[X+54,Y-50],[X-22,Y+66]],ids=[9,10,11,1,8];
    if(spots)for(let i=0;i<Math.min(members,5);i++){const [a,q]=spots[i],voice=.5+.5*Math.sin(t*.8+i*2.1);stand(a,q,ids[i],TABLE,c.move==='cheer'?{action:'cheer',mood:Math.max(70,state.health)}:{action:'talk',active:smooth(voice*2.4-1.3)});}
    else{const gap=20+26*smooth((c.p-.45)*2.6),C=[X+38,Y+92],turn=smooth(Math.sin(t*1.25)*2.2+.5),pair=[[C[0]-gap,C[1]+gap],[C[0]+gap,C[1]-gap]];for(let i=0;i<Math.min(members,2);i++)stand(...pair[i],[9,10][i],pair[1-i],{action:'debate',active:i?1-turn:turn,mood:Math.min(42,state.health)});}
  }
  if(c.move==='wait')for(let i=0;i<Math.min(members,2);i++){const a=[44,86][i],q=s.B0+[34,30][i];stand(a,q,[9,10][i],[a+[-14,10][i],s.B0-60],{action:'stand'});}
  if(c.move==='carry'||c.move==='build'){const path=[[560,106],[-78,106],[STACK[0]-6,STACK[1]-34]],l=lengthOf(path);for(let i=0;i<Math.min(3,Math.max(1,Math.round(v.start?state.people/v.start*3:1)));i++){const d=150+i*165+c.p*230;if(d<l)walker(path,d,[8,2,6][i]);}}
  if(c.move==='arrive'){const path=[[560,106],[232,106]],d=60+c.p*300;walker(path,d,8);}
  if(c.move==='leave'){const d=c.p*250-26,l=lengthOf(FROM);if(d>0)walker(FROM,d,4,{mood:27},1-smooth((d-190)/46));else stand(...FROM[0],4,[250,-60],{action:'talk',active:0,mood:27});void l;}
  if(c.move==='close'){const l=lengthOf(EXIT),n=Math.min(5,v.run.frames[Math.max(0,v.frame.t-1)].state.people);for(let i=0;i<n;i++){const d=120+i*92+c.p*(l-80);if(d<l-150)walker(EXIT,d,[4,9,10,3,6][i],{mood:22},1-smooth((d-(l-260))/90));}}
  if(c.has('scaffold'))thing('scaffold',...s.NEW,{angle:.05,r:44});
  errands(v,s,stand,walker);
}
const FACE=-Math.PI/4,BOARD=[-214,58],MUG={kind:'mug',hand:1},HAMMER={kind:'hammer',hand:1};
// The open floor in front of the desks. Points on it run to the right and toward the viewer.
const front=(x,y)=>[262+(x+y)*.707,296+(y-x)*.707],MIDDLE=front(0,0);
// What people in the studio do when an action of their own leads the week.
function errands(v,s,stand,walker){
  const c=v.cue,{t}=v,{actors,members:n,TABLE:[X,Y]}=s,voice=i=>smooth(Math.sin(t*.8+i*2.1)*1.4+.1);
  const put=(name,[a,q],{angle=FACE,size=1,r=24}={})=>{if(c.has(name)){const [key,draw]=piece(c,name);actors.thing(key,draw,a,q,{turns:24,angle,size,shade:0,r});}};
  // Each spot holds a place, the point that its person looks at and who that is.
  const crew=(spots,more)=>spots.slice(0,n).forEach(([[a,q],to,id],i)=>stand(a,q,id,to,more(i,id)));
  put('cards',BOARD);put('vacancies',BOARD);put('screen',[-70,238]);put('rug',MIDDLE,{size:1.15,r:4,angle:-.5});put('meal',MIDDLE,{r:12});put('baskets',c.move==='share'?front(-86,10):[-20,232]);
  for(const [name,size] of [['tools',.95],['engine',1.05],['wall',.72],['frame',.72],['tent',.72]])put(name,MIDDLE,{size,r:14});
  if(c.move==='sort')crew([[[-184,64],BOARD,9],[[-212,90],BOARD,1],[[-134,72],BOARD,10],[[-176,150],BOARD,11],[[-122,122],BOARD,8]],i=>i<2?{action:'reach'}:{action:'talk',active:voice(i)});
  if(c.move==='share')crew([[-48,-34,9],[4,-36,10],[-22,36,11],[50,-32,1],[32,37,8]].map(([x,y,id])=>[front(x,y),front(x,0),id]),()=>({action:'dine',prop:MUG}));
  if(c.move==='rest')crew([[-52,8,9],[50,-14,10],[8,-42,2],[34,30,8],[-16,42,11]].map(([x,y,id])=>[front(x,y),MIDDLE,id]),(i,id)=>({action:'lounge',prop:id%3===1?null:MUG}));
  if(c.move==='repair')crew([[-52,34,2],[46,36,8],[-4,42,6]].map(([x,y,id])=>[front(x,y),front(x*.6,-10),id]),i=>i<2?{action:'hammer',prop:HAMMER}:{action:'stoop'});
  if(c.move==='tend')crew([[[-46,238],[-20,232],9],[[352,232],[330,214],1],[[-60,180],[-60,208],10]],()=>({action:'stoop'}));
  if(c.move==='shelter')crew([[-24,-8,9],[4,-18,10],[28,-2,11],[-10,18,1],[16,20,8]].map(([x,y,id])=>[front(x,y),front(x*.2,y*.2+4),id]),()=>({action:'huddle',mood:Math.min(48,v.state.health)}));
  if(c.move==='patrol')for(let i=0;i<Math.min(3,n);i++)walker([[-84,-40],[-84,106],[560,106]],122+c.p*240-i*52,[9,2,10][i],{carry:null});
  // Two sit at the table for an interview while the next ones wait. Otherwise pairs stand apart.
  if(c.move==='meet'&&c.has('vacancies'))for(let i=2;i<Math.min(n,4);i++)stand(-86,70+i*40,[1,8][i-2],[-86,0],{action:'stand',carry:'laptop'});
  else if(c.move==='meet')[[[-200,146],[-172,170]],[[-96,-96],[-66,-112]],[[196,300],[226,282]]].forEach(([p,q],j)=>{if(n<2*j+2)return;const k=voice(j*1.7);stand(...p,[9,11,8][j],q,{action:'talk',active:k});stand(...q,[10,1,2][j],p,{action:'talk',active:1-k});});
}
// Drawn on the walls and the ceiling, behind the people.
export function officeWalls(b,v,s){
  const c=v.cue;if(!c)return;
  const {t}=v,{A0,B0,HEAD,END}=s;
  if(c.has('confetti'))litter(b,s,[-240,-120,420,330],c.seed);
  if(c.has('bunting')){const n=9;for(let i=0;i<3;i++){bunting(b,s,[A0+4,196-i*134+134,HEAD-3],[A0+4,196-i*134,HEAD-3],t,n,{drop:7,size:.8});bunting(b,s,[-116+i*170,B0+4,HEAD-3],[54+i*170,B0+4,HEAD-3],t+i,11,{drop:10});}}
}
// Things that hang from the ceiling or fall through the room, in front of the desks.
export function officeAir(b,v,s){
  const c=v.cue;if(!c)return;
  const {t}=v;
  if(c.has('lanterns'))lanterns(b,s,[[-196,40,92,30],[-150,150,84,38],[-66,-90,96,26],[60,-106,88,34],[186,-100,97,25],[52,40,98,24],[188,44,92,30],[320,60,98,24]],t);
  if(c.has('dispute')){const [x,y]=s.P(s.TABLE[0]+38,s.TABLE[1]+92,84+3*Math.sin(t*4)),k=s.actors.zoom(...s.TABLE);for(const e of [-1,1])b.line([[x+e*5*k,y],[x+e*11*k,y-9*k],[x+e*10*k,y-3*k],[x+e*17*k,y-11*k]],'#ff9d3c',2.4*k);}
  if(c.has('beacons'))beacons(b,s,[[s.A0+6,-40,s.HEAD-10],[-20,s.B0+6,s.HEAD-10],[300,s.B0+6,s.HEAD-10]],t);
  if(c.has('confetti'))confetti(b,s,[-230,-150,430,330],s.HEAD+34,c,t,190);
}
// Colored light over the whole picture. Dark scenes keep what daylight comes through the windows.
export function sceneLight(b,v,w,h,{room}={}){
  const c=v.cue;if(!c)return;
  const {ctx}=b,n=v.night,k=smooth(c.p*5);
  if(c.light==='emergency'||c.light==='dark'){
    // The lights are out in here. The town outside keeps its own.
    ctx.save();ctx.globalCompositeOperation='multiply';
    if(room){const [l,m,r]=room;b.path([l,m,r,[Math.max(w,r[0]),r[1]],[w,h],[-w,h],[-w,l[1]]],true);ctx.clip();}
    ctx.globalAlpha=k*(.5+.22*n);b.rect(-w,-h,2*w,2*h,c.light==='dark'?'#39456b':'#48507c');ctx.restore();return;
  }
  const tones={warm:['#ffab49','#ff8a3c'],cool:['#4f9dff','#58d6ff'],rose:['#ff4fa3','#7d5bff']}[c.light];if(!tones)return;
  ctx.save();ctx.globalCompositeOperation='lighter';[[-150,-40,340],[170,10,330]].forEach(([x,y,r],i)=>{const sway=c.light==='rose'?Math.sin(v.t*.9+i*2)*60:0;b.glow(x+sway,y,r,r*.62,alpha(tones[i%2],k*(c.light==='rose'?.26:.15)*(.55+.6*n)));});ctx.restore();
}
// ---- The open worlds ------------------------------------------------------
// Open ground near the front of each view, the height of a person there and the room to
// either side, in multiples of that height.
const grounds={tower:[-74,296,11.5],island:[-64,203,10.4,3],city:[66,272,9.8,2.7],metro:[280,112,9,2.1],dystopia:[-52,322,11],orbit:[-64,284,11],alien:[74,306,10.6],wild:[262,300,11]};
// Where each member of a group stands, in multiples of a person's height, and what they do.
export function groupPose(c,i,n,t){
  if(['carry','arrive','leave','build'].includes(c.move)){
    const way=c.move==='leave'?1:-1,f=(c.p*.62+i*.171)%1,x=way*(-5.2+10.4*f);
    return {x,y:(i%2?.55:-.5)+.12*Math.sin(i*2.3),face:[way,0],action:'walk',travel:c.p*6.4+i*1.7,carry:c.move==='arrive'&&i%2?null:'crate'};
  }
  if(c.move==='debate'){const side=i%2?1:-1,gap=.62+.7*smooth((c.p-.45)*2.4),row=(i>>1)-(Math.ceil(n/2)-1)/2,turn=smooth(Math.sin(t*1.25+row)*2+.5);return {x:side*gap,y:row*.95,face:[-side,0],action:'debate',active:side>0?turn:1-turn};}
  const say=smooth(Math.sin(t*.8+i*2.1)*1.4+.1),row=i>>1,mid=(Math.ceil(n/2)-1)/2;
  if(c.move==='meet'||c.move==='pair'){const [X,Y]=[[-1.7,.35],[1.35,.2],[-.2,-.75],[1.95,1.2]][row%4],side=i%2?1:-1;return {x:X+side*.42,y:Y+side*.12,face:[-side,-side*.3],action:c.move==='pair'&&i%2?'guide':'talk',active:i%2?1-smooth(Math.sin(t*.8+row*2.1)*1.4+.1):smooth(Math.sin(t*.8+row*2.1)*1.4+.1)};}
  if(c.move==='sort'){const x=i<2?(i?.55:-.5):(i-2-(n-3)/2)*.8,y=i<2?-.8:.45;return {x,y,face:[-x*.4,-1],action:i<2?'reach':'talk',active:say};}
  if(c.move==='share')return {x:(row-mid)*.8,y:i%2?-.72:.72,face:[0,i%2?1:-1],action:'dine',prop:'mug'};
  if(c.move==='repair'){const x=(i-(n-1)/2)*.72;return {x,y:-.2+.3*(i%2),face:[-x*.15,-1],action:i%3===2?'stoop':'hammer',prop:i%3===2?null:'hammer'};}
  if(c.move==='tend')return {x:(row-mid)*1.15+(i%2?.4:0),y:i%2?.95:-.15,face:[i%3?1:-1,-.35],action:'stoop'};
  if(c.move==='patrol'){const u=i/n*TAU*.8-c.p*1.5;return {x:Math.cos(u)*2.5,y:Math.sin(u)*1.15,face:[Math.sin(u),-Math.cos(u)*.46],action:'walk',travel:c.p*2.9,lamp:1,carry:'lamp'};}
  if(c.move==='shelter'){const u=i*2.4,d=i?.36+.1*i:0;return {x:Math.cos(u)*d,y:Math.sin(u)*d*.7,face:i?[-Math.cos(u),-Math.sin(u)]:[0,1],action:'huddle'};}
  if(c.move==='rest'){const u=(i+.4)/n*TAU;return {x:Math.cos(u)*1.1,y:Math.sin(u)*.78,face:[-Math.cos(u),-Math.sin(u)],action:'lounge',prop:'mug'};}
  const q=(i+.25)/n*TAU,r=n<4?.9:1.5,x=Math.cos(q)*r,y=Math.sin(q)*r*.86;
  if(c.move==='present'&&i===0)return {x:-.55,y:-.7,face:[.35,1],action:'present',active:1,point:1};
  return {x,y,face:[-x,-y],action:c.move==='cheer'?'cheer':c.move==='wait'?'stand':'talk',active:say};
}
// Returns the staging of a frame for a world seen from outside, or nothing when no one
// has arranged anything.
export function outdoors(v,view){
  // An event that was described in words or by a model has a scene of its own.
  const own=tableau(v,view);if(own)return own;
  const c=v.cue,lead=v.frame.journal?.[0],spot=grounds[view];
  if(!c||!spot||c.move==='work'||!['agent','schedule'].includes(lead.origin)||!(v.state.people>=.5))return null;
  const {t,night}=v,[A,Q,tall,half=3.6]=spot,k=tall/62,n=c.move==='close'?0:Math.min(8,Math.max(2,Math.round(v.state.people/v.start*6)),Math.ceil(v.state.people));
  return (b,city,show)=>{
    const actors=city.troupe||city.actors,floor=city.troupe?.floor||(view==='tower'?city.landAt:city.floorAt)||(()=>0);if(!actors||actors.wet?.(A,Q))return;
    const [ra,rb]=city.cam?.right||[1,0],[ta,tb]=city.cam?.toward||[0,1],turn=(x,y)=>[x*ra+y*ta,x*rb+y*tb];
    const s={P:(a,q,z=0)=>place(city,a,q,floor(a,q)+z),actors,night},at=(x,y)=>{const [a,q]=turn(x,y);return [A+a*tall,Q+q*tall];},put=(x,y,draw,r=1.4)=>{const [a,q]=at(x,y);show(a,q,()=>draw(a,q),{r,z:floor(a,q)});};
    const thing=(name,x,y,size=1,angle=0)=>{const [a,q]=at(x,y),[key,draw]=piece(c,name);actors.thing(key,draw,a,q,{angle,turns:16,z:floor(a,q),size:k*size,shade:0,r:4});};
    // Larger pieces turn their front to the viewer.
    const front=Math.atan2(rb,ra),wild=v.world==='wild',set=(name,x,y,size=1)=>{if(c.has(name))thing(name,x,y,size,front);};
    // A pool of light keeps the group in view after dark.
    if(night>.2)put(0,-2.6,()=>{const [x,y]=s.P(A,Q),z=actors.zoom(A,Q);b.ctx.save();b.ctx.globalCompositeOperation='lighter';b.glow(x,y,62*z,24*z,alpha({rose:'#ff7ac0',cool:'#7cc0ff'}[c.light]||'#ffc27a',.42*night));b.ctx.restore();});
    for(let i=0;i<n;i++){
      const g=groupPose(c,i,n,t),room=wild&&['stoop','dine','lounge','huddle','talk','guide','reach','hammer'].includes(g.action)?c.move==='shelter'?1.7:2.1:1,[a,q]=at(g.x*room,g.y*room),face=turn(...g.face);
      if(wild)actors.animal(a,q,i,{angle:Math.atan2(face[1],face[0]),walk:g.action==='walk'||g.action==='debate'&&c.p>.45,travel:g.travel,graze:['stoop','dine','lounge'].includes(g.action)&&Math.sin(t*.5+i*1.9)>-.6});
      else actors.person(a,q,i+2,{tall,z:floor(a,q),heading:actors.facing(...face,a,q),action:g.action,active:g.active,point:g.point,carry:g.carry,prop:g.prop?{kind:g.prop,hand:1}:null,phase:g.travel===undefined?0:paces(g.travel*tall,tall),outfit:{orbit:'suit',alien:'suit',dystopia:'worn',metro:'street',city:'street',office:'street'}[v.world],mood:c.move==='cheer'?90:v.state.health});
      // A lantern hangs from the hand of whoever walks a round.
      if(g.lamp&&!wild)put(g.x+g.face[0]*.2-g.face[1]*.1,g.y+g.face[1]*.2+g.face[0]*.1+.02,(A2,Q2)=>{const [x,y]=s.P(A2,Q2,tall*.4),z=actors.zoom(A2,Q2);b.ctx.save();b.ctx.globalCompositeOperation='lighter';b.glow(x,y-4*z*tall/10,6.5*z*tall/10,6*z*tall/10,alpha('#ff9d3d',.2+.22*night));b.ctx.restore();actors.print('lantern',models.lantern,x,y,k*z*.62,{sun:.6});});
    }
    if(!wild){
      set('cards',0,-1.5,1.35);set('vacancies',0,-1.5,1.35);set('screen',0,-1.6,1.4);set('wall',0,-1.15,1.5);set('frame',0,-1.75,1.35);set('tools',0,-1.15,1.15);set('engine',0,-1.25,1.5);set('rug',0,0,1.35);set('tent',.2,-1.65,1.3);
      set('meal',0,0,1.35);if(c.has('baskets'))for(const [x,y] of [[-half*.7,1.1],[half*.66,-.7]])thing('baskets',x,y,1.3,front);
      if(c.move==='tend')for(const [x,y] of [[-1.3,.35],[1.15,.35],[-1.05,1.4],[1.4,1.4]])thing('bed',x,y,1.05,front);
    }
    if(v.world!=='wild'){if(c.has('cake'))thing('cake',0,0,1.5);if(c.has('easel'))thing('easel',.7,-1.2,1.3,.2);if(c.has('crates')){thing('parcels',-half*.75,-.6,1.1,.4);thing('parcels',half*.72,.9,1,2);}if(c.has('scaffold'))thing('scaffold',.4,-3,1.5,.1);if(c.has('balloons')){put(-half*.7,1,(a,q)=>balloons(b,s,a,q,0,t,5,k*1.5));put(half*.75,-.5,(a,q)=>balloons(b,s,a,q,0,t+3,5,k*1.5));}}
    if(c.has('plants')&&!wild&&c.move!=='tend')for(let i=0;i<4;i++)thing('potted',-2+i*1.3,1.9,1.1,i);
    // Cords run between four poles, the far pair behind the group and the near pair in front.
    if(v.world!=='wild'&&(c.has('bunting')||c.has('lanterns')))for(const y of [-2.7,2.6])put(0,y,()=>{
      const l=[...at(-half,y),tall*2.5],r=[...at(half,y),tall*2.5];for(const [a,q,z] of [l,r])b.line([s.P(a,q),s.P(a,q,z)],night>.5?'#57475a':'#6b5a4a',1.5*actors.zoom(a,q));
      if(c.has('bunting'))bunting(b,s,l,r,t,Math.round(half*2.8),{drop:tall*.45,size:k*2});
      if(c.has('lanterns'))lanterns(b,s,Array.from({length:5},(_,i)=>{const f=(i+.5)/5;return [l[0]+(r[0]-l[0])*f,l[1]+(r[1]-l[1])*f,l[2]-Math.sin(f*Math.PI)*tall*.4-2,2];}),t,k*2);
      if(!c.has('bunting'))b.line(Array.from({length:17},(_,i)=>{const f=i/16;return s.P(l[0]+(r[0]-l[0])*f,l[1]+(r[1]-l[1])*f,l[2]-Math.sin(f*Math.PI)*tall*.4);}),'#3b2b30',.9);
    });
    if(c.has('beacons'))put(0,-3,()=>beacons(b,s,[-3,0,3].map(x=>[...at(x,-3),tall*1.6]),t));
    if(c.has('confetti'))put(0,3,()=>confetti(b,s,[A-4*tall,Q-3*tall,A+4*tall,Q+3*tall],tall*4,c,t,110,k*1.7));
  };
}
// Rockets climb over the place and open when people celebrate.
export function fireworks(b,v,w,h){
  const c=v.cue;if(!c||c.move!=='cheer'||!['agent','schedule'].includes(v.frame.journal[0].origin))return;
  const {ctx}=b,show=.5+.5*v.night;ctx.save();ctx.globalCompositeOperation='lighter';
  for(let j=0;j<4;j++){
    const f=(c.p*1.5+j*.29)%1,rng=randomFrom(c.seed+j*31+Math.floor(c.p*1.5+j*.29)*7),X=(j-1.5)*Math.min(190,w*.42)+(rng()-.5)*70,Y=-Math.min(300,h*.66)+(rng()-.5)*60,col=bright[Math.floor(rng()*6)],col2=bright[Math.floor(rng()*6)];
    if(f<.3){const u=f/.3,y=-40+(Y+40)*(1-(1-u)**2);b.line([[X,y+26*(1-u)+4],[X,y]],alpha('#ffe0a0',.8*show),1.4);b.glow(X,y,9,9,alpha('#fff0c0',.7*show));continue;}
    const u=(f-.3)/.7,r=(64+rng()*26)*(1-(1-u)**2.6),fade=(1-u)**1.3*show;if(u<.14)b.glow(X,Y,120,110,alpha('#fff2d8',.5*(1-u/.14)*show));b.glow(X,Y,r*1.5,r*1.4,alpha(col,.3*fade));
    for(let i=0;i<54;i++){const q=rng()*TAU,e=Math.acos(2*rng()-1),d=r*(.55+.45*Math.sin(e)),p=k=>[X+Math.cos(q)*d*k,Y+Math.sin(q)*d*k+u*u*34],tip=p(1);b.line([p(.7-.12*u),tip],alpha(i%3?col:col2,.95*fade),1.9);if(i%2===0)b.oval(tip[0],tip[1],1.9,1.9,alpha('#fffbe8',fade));}
  }
  ctx.restore();
}

import { S,chance,noise,paintS,surface } from './architect.js';
import { M,chamfer,rect,ring,rounded } from './blocks.js';
import { blob } from './landscape.js';

// Furniture for the studio, in floor units. A metre has about 35 of them.
const wood=(tone,more={})=>surface('wood',tone,{paint(u,v,L,H,base,s,o,a,b,z){const n=noise(a*.09+s,b*1.1+z*.7),k=noise(a*.5,b*4.2+z*3);paintS(o.wall,.76+.3*n+.16*(k-.5));S.gloss=more.gloss??.25;}});
const cloth=tone=>surface('cloth',tone,{paint(u,v,L,H,base,s,o,a,b,z){const n=noise(a*2.2,b*2.2+z*2.2),f=noise(a*.16,b*.16+z*.2);paintS(o.wall,.78+.2*n+.2*(f-.5));S.nu=(n-.5)*.24;}});
export const oak=wood('#d9a56c');
export const walnut=wood('#8f5a38');
export const pale=wood('#eccb9a');
export const black=surface('metal','#23272e',{gloss:.35});
export const chrome=surface('metal','#b9c0c6',{gloss:.8});
export const matte=surface('plain','#eceae4',{grain:.05});
export const slate=surface('plain','#3d4650',{grain:.08});
const screen=surface('panel','#10161e',{paint(){paintS([.012,.015,.02]);S.gloss=1;S.glass=.35;S.pane=.5;}});
export const boards=surface('boards','#c9966a',{paint(u,v,L,H,base,s,o,a,b){
  const w=9.5,i=Math.floor(b/w),shift=chance(i,3)*90,j=Math.floor((a+shift)/92),x=(a+shift)-j*92,y=b-i*w,n=chance(i*3+7,j*5),g=noise(a*.06+n*40,b*1.5+n*9),f=noise(a*.3+n*7,b*6.4);
  paintS([.52+.12*n,.29+.075*n,.14+.045*n],.74+.24*g+.12*(f-.5));if(y<.24||x<.3){paintS([.13,.07,.035]);S.occ=.7;}S.gloss=.4;S.nu=(f-.5)*.05;}});
export const carpet=(tone,edge,{cell=0,fringe=5,box}={})=>surface('carpet',tone,{accents:[edge],paint(u,v,L,H,base,s,o,a,b){const n=chance(a*2.4,b*2.4),k=noise(a*.05,b*.05);paintS(o.wall,.72+.26*n+.16*k);if(cell){const x=((a%cell)+cell)%cell,y=((b%cell)+cell)%cell;if(x<.7||y<.7)paintS(o.wall,.56);else if((Math.floor(a/cell)+Math.floor(b/cell))%2)paintS(o.wall,.88+.2*n);}
  if(box){const e=Math.min(a-box[0],b-box[1],box[2]-a,box[3]-b);if(e<fringe&&e>fringe*.45)paintS(o.accents[0],.8+.3*n);}S.nu=(n-.5)*.3;S.nv=(chance(b*2.4,a*2.4)-.5)*.3;}});
const legs=(m,w,d,h,mat=black)=>{for(const x of [-1,1])for(const y of [-1,1])m.box(x*w,y*d,0,.9,.9,h,mat);};
// A desk with its monitor. The person sits on the far side of the first axis.
export function desk(m,seed){
  m.prism(chamfer(-5,0,19,37,2),25,27,pale,{top:pale});legs(m,16,32,25);for(const y of [-32,32])m.box(-5,y,1.2,15,.7,1.4,black);m.box(-20.5,0,16,.6,31,9,slate);
  if(seed%3===0){m.box(-5,-23,2,10,8.6,22,matte);for(let i=0;i<3;i++)m.box(5.2,-23,4+i*7,.25,7.6,6,matte);for(let i=0;i<3;i++)m.box(5.7,-23,8+i*7,.3,2.4,.6,black);}
  m.box(-14,0,27,4.4,7.4,.8,black);m.bar([-15,0,27],[-15,0,41],1,black,8);m.prism([[-16.6,-19],[-14.4,-19],[-14.4,19],[-16.6,19]],33,52.4,black);m.quad([-14.3,-18.2,33.8],[-14.3,18.2,33.8],[-14.3,18.2,51.6],[-14.3,-18.2,51.6],screen,{n:[1,0,0]});
  m.box(-3,1,27,11,18.5,.35,slate);m.box(4,2,27.4,3.6,10,.7,black);for(let i=0;i<4;i++)m.box(1.6+i*1.6,2,28.1,.6,9.2,.35,matte);m.prism(rounded(7,-13,2.5,1.7,1.6,3),27.3,28.6,matte);
  if(seed%4===1){m.turned(-12,29,27,[[2.6,0],[3.1,4.6],[2.8,4.6]],matte,{sides:14});for(let i=0;i<9;i++){const q=i*2.4;blob(m,-12+Math.cos(q)*2.4,29+Math.sin(q)*2.4,32.6+(i%3)*1.6,1.9,1.9,1.5,leafy[i%3],[4,7],.2,i);}}
  else if(seed%4===3){m.bar([-14,31,27],[-14,31,40],.4,black,6);m.bar([-14,31,40],[-6,26,46],.4,black,6);m.turned(-5,25.4,43,[[3.2,0],[1.2,3.4],[0,3.6]],accent[seed%4],{sides:14});}
  else m.box(-9,28,27,6.4,4.6,1.1,accent[(seed+1)%4]);
}
const accent=['#e2703a','#2f7f86','#e2b04a','#c9566a'].map(c=>surface('plain',c,{grain:.06})),leafy=['#3f8a4c','#5aa552','#2f7044'].map(c=>surface('plain',c,{grain:.2}));
export function sofa(m,w,tone='#2f8a86'){
  const c=cloth(tone),d=cloth('#e0a94e');for(const x of [-w+4,w-4])for(const y of [-14,14])m.bar([x,y,0],[x,y,6],.9,walnut,6);
  m.prism(rounded(0,0,w,18,5,4),5,13,c,{smooth:true});m.prism(rounded(0,-14,w,5,4,4),12,33,c,{smooth:true});for(const x of [-1,1])m.prism(rounded(x*(w-4),0,4.4,18,4,4),12,23,c,{smooth:true});
  const n=w>30?2:1;for(let i=0;i<n;i++){const W=(w-9)/n;m.prism(rounded(-w+9+W*(2*i+1),3,W-.6,13.4,3,4),13,18.5,c,{smooth:true});}m.prism([[w-22,-9],[w-10,-9],[w-9,-5],[w-21,-5]],18,29,d,{lean:[1,-3]});
}
export function lowtable(m,r=17){m.prism(rounded(0,0,r*1.5,r*.86,r*.5,6),12,13.8,walnut,{smooth:true});for(const x of [-1,1])for(const y of [-1,1])m.bar([x*r*.9,y*r*.5,12],[x*r*1.1,y*r*.62,0],.7,black,5);m.box(-6,1,13.8,6,4.4,.9,accent[0]);m.box(-5.6,.6,14.7,5.4,4,.8,accent[1]);m.turned(9,-2,13.8,[[2,0],[2.4,3],[2,3]],matte,{sides:14});}
export function roundtable(m,r=33){m.turned(0,0,0,[[13,0],[12,1],[2.4,2]],black,{sides:26});m.turned(0,0,1,[[2.2,0],[2.2,24]],chrome,{sides:14});m.turned(0,0,24,[[r-2,0],[r,.8],[r,1.8],[r-.6,2.2],[0,2.2]],oak,{sides:48});m.prism(rect(-6,-7,5,7.4),26.2,26.7,slate);for(const [x,y] of [[12,8],[-4,15],[15,-9]])mug(m,x,y,26.2,x>13?1:0);}
export const mug=(m,x,y,z,i=0)=>{m.turned(x,y,z,[[1.4,0],[1.5,3.4],[1.25,3.4],[1.2,2.8]],i%2?accent[0]:matte,{sides:12});m.cap(ring(x,y,1.2,10),z+2.9,walnut);};
// Broad leaves on arching stems, in a round pot.
export function foliageplant(m,s=1,seed=1,pot=matte){
  m.turned(0,0,0,[[6*s,0],[7.6*s,13*s],[7.8*s,14*s],[6.8*s,14*s],[6.6*s,12.6*s]],pot,{sides:26});m.cap(ring(0,0,6.7*s,20),12.8*s,walnut);
  for(let i=0;i<22;i++){const q=i*2.4+seed,k=chance(seed,i),r=(i<8?6:12+k*7)*s,h=(i<8?44+k*13:26+k*18)*s,tip=[Math.cos(q)*r,Math.sin(q)*r,h],mid=[tip[0]*.42,tip[1]*.42,h*.62];m.bar([0,0,12*s],mid,.34*s,leafy[2],4);m.bar(mid,tip,.26*s,leafy[2],4);
    const c=Math.cos(q),n=Math.sin(q),w=(3.6+k*1.6)*s,l=(11+k*4)*s,at=(t,e,up)=>[tip[0]-c*l*.35+c*l*t-n*w*e,tip[1]-n*l*.35+n*l*t+c*w*e,tip[2]+up*s],mat={...leafy[i%3],two:true},N=[c*.35,n*.35,.86];
    for(const e of [-1,1]){m.quad(at(0,0,0),at(.45,0,2.2),at(.5,e,.9),at(.16,e*.8,0),mat,{size:30,n:[N[0]-n*e*.3,N[1]+c*e*.3,.8]});m.quad(at(.45,0,2.2),at(1.05,0,-3.4),at(.86,e*.55,-1.6),at(.5,e,.9),mat,{size:30,n:[N[0]+c*.25-n*e*.3,N[1]+n*.25+c*e*.3,.7]});}}
}
export function counter(m){
  m.box(0,0,0,56,14,26,walnut);for(let i=0;i<5;i++){m.box(-44+i*22,14.2,2,10.2,.4,22,oak);m.box(-44+i*22,14.9,21,4,.4,.6,black);}m.prism(rect(0,0,58,15.6),26,28.4,surface('stone2','#ece6da',{paint(u,v,L,H,b,s,o,x,y){const n=noise(x*.12,y*.5);paintS(o.wall,.86+.2*(n-.3));if(Math.abs(n-.5)<.014)paintS([.45,.42,.4]);S.gloss=.8;}}));
  m.box(-30,-2,28.4,10,7.4,14,chrome);m.box(-30,5.6,31,7.6,.4,8,black);m.box(-30,-2,42.4,9,6.6,2,black);for(const x of [-33,-27])m.bar([x,7,36],[x,7,33],.8,chrome,6);for(let i=0;i<4;i++)mug(m,-10+i*6,4+(i%2)*3,28.4,i);m.turned(20,0,28.4,[[4,0],[6,3],[6.4,4.6],[5.6,4.6]],matte,{sides:20});for(let i=0;i<6;i++)blob(m,20+Math.cos(i*2.4)*3,Math.sin(i*2.4)*3,33+(i===5?2:0),2,2,2,accent[i%2?0:2],[5,8]);
}
export function shelf(m,w=44,seed=1){
  for(const x of [-w,-w/3,w/3,w])m.box(x,0,0,1,9,74,walnut);for(let k=0;k<5;k++)m.box(0,0,2+k*17.4,w,9,1.4,walnut);m.box(0,-8.6,0,w,.5,74,oak);
  for(let k=0;k<4;k++)for(let c=0;c<3;c++){const x0=-w+2+c*w*2/3,W=w*2/3-4,z=3.4+k*17.4,kind=Math.floor(chance(seed+k,c)*4);if(kind===3){m.turned(x0+W/2,0,z,[[3,0],[4,6],[2,9],[2.6,10.4]],accent[(k+c)%4],{sides:16});continue;}let x=x0+1;while(x<x0+W*(kind===2?.62:.95)){const t=1+chance(x,k)*1.6,h=9+chance(k,x)*5;m.box(x+t/2,1,z,t/2-.1,6,h,[accent[0],accent[1],matte,accent[2],slate,accent[3]][Math.floor(chance(x*3,k+c)*6)]);x+=t;}}
}
export function printer(m){m.box(0,0,0,46,17,21,slate);for(let i=0;i<4;i++)m.box(-34.5+i*23,17.2,2,10.6,.4,17,matte);m.prism(rect(0,0,48,18.4),21,23,oak);m.prism(chamfer(16,-1,15,11,2),23,35,matte);m.box(16,-1,35,14,10,2.6,slate);m.box(16,10.4,27,9,.6,3,black);m.box(16,13,26,7,3,.5,matte);m.box(25,9.2,37.6,3,1.4,.4,M.bulb);}
export function pingpong(m){const top=surface('pp','#1f6f86',{paint(u,v,L,H,b,s,o,x,y){const e=Math.min(48-Math.abs(x),27-Math.abs(y));paintS(e<1||Math.abs(y)<.4?[.85,.85,.82]:o.wall,.9+.1*noise(x,y));S.gloss=.3;}});m.box(0,0,25,48,27,1.4,slate,{top});legs(m,40,22,25);m.box(0,0,26.4,.3,28,5,matte);for(const [x,y] of [[-30,10],[26,-8]]){m.turned(x,y,26.4,[[3,0],[3,.7],[0,.7]],accent[0],{sides:14});m.box(x+4,y,26.4,2.4,.7,.7,oak);}}
export function beanbag(m,tone){blob(m,0,0,7,13,13,8.4,cloth(tone),[8,16],.05);blob(m,-4,-4,15,9,9,8,cloth(tone),[7,14],.06);}

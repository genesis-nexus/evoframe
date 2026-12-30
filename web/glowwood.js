import { S,chance,noise,paintS,panorama,rgb,surface } from './architect.js';
import { M,chamfer } from './blocks.js';
import { graft } from './ruins.js';
import { climateOf,lightOf } from './climate.js';
import { bloom,compose,draughtsman,place,plan,raise } from './cityscape.js';
import { blob,boulder,fbm,heavens,peaks,ridge,sheet,smooth,soil,water } from './landscape.js';
import { biosphere } from './habitat.js';
import { firmament } from './wilds.js';
import { stage } from './stage.js';
import { TAU } from './art.js';
import { alpha,hash } from './skyline.js';
import { clamp } from '../src/scenario.js';

// Glowwood, an outpost on Oria. Light gathers in caps, crystals and pools. Biolight sets
// how bright they shine, and harmony decides how many creatures come near.
const cam=panorama([0,700,190],940,-216);
const glade=(a,b)=>smooth(.9,1.6,Math.hypot((a-10)/320,(b-110)/170));
const summits=peaks([[-860,-1300,470,640],[-260,-1750,620,760],[560,-1500,560,700],[1350,-1500,520,820],[-1900,-1900,760,1100],[2300,-2300,820,1200],[60,-2700,900,1100]],5);
// Stone arches and pillars stand in the valley.
const needles=(a,b)=>{let h=0;for(const [x,y,r,t] of [[-430,-520,54,190],[-520,-600,40,120],[380,-640,60,240],[470,-560,34,130],[700,-380,58,170],[-760,-300,60,150],[60,-900,70,260]]){const d=(Math.hypot(a-x,b-y)+(noise(a*.05,b*.05)-.5)*r*.7)/r;if(d<2)h=Math.max(h,t*(smooth(1.05,.62,d)*.86+.14*smooth(2,.9,d)));}return h;};
const ponds=[[-168,62,74,34],[92,120,62,30],[-20,232,58,26],[250,-10,66,30],[-330,-60,90,40]];
const course=[[-330,-60],[-250,10],[-168,62],[-90,150],[-20,232],[-40,330],[-70,470]],course2=[[250,-10],[180,50],[92,120],[60,190],[-20,232]];
const off=(a,b,pts)=>{let best=1e9;for(let i=1;i<pts.length;i++){const [x,y]=pts[i-1],[u,w]=pts[i],k=clamp(((a-x)*(u-x)+(b-y)*(w-y))/((u-x)**2+(w-y)**2),0,1);best=Math.min(best,Math.hypot(a-x-(u-x)*k,b-y-(w-y)*k));}return best;};
const wet=(a,b)=>Math.min(...ponds.map(([x,y,r,q])=>(Math.hypot((a-x)/r,(b-y)/q)-1)*Math.min(r,q)),off(a,b,course)-9,off(a,b,course2)-7)+(noise(a*.06,b*.06)-.5)*7;
export function terrain(a,b){
  const w=wet(a,b),far=glade(a,b);
  return (w<0?Math.max(-9,w*.8):Math.min(1,w/16)*(3.4+3*noise(a*.03,b*.03)))+far*smooth(0,60,w)*(4+34*fbm(a*.006+4,b*.006)+10*ridge(a*.008,b*.012,3))+summits(a,b)+needles(a,b);
}
// ---- Growth ----------------------------------------------------------------
const hues=[['#5ff5e0','#1c8f98','#123f5c'],['#c79bff','#6a48b4','#2f2068'],['#ff93cf','#9a4390','#46205f'],['#86b8ff','#3f5cb4','#232c6c']];
const ice=['#b8f4ff','#7fb8e0','#2f4f80'];
const kit=(set,k)=>{
  const [bright,mid,deep]=set.map(rgb);
  return {
    // The cap: darker on top with pale spots, and full of light at the rim.
    cap:surface('cap',set[1],{bare:true,paint(u,v,L,H,base,s,o,a,b,z){const e=Math.min(1,Math.max(0,v/H)),n=noise(a*.3+z*.2,b*.3),g0=r=>{const x=a/r+s*.37,y=b/r+s*.71,i=Math.floor(x),j=Math.floor(y),q=chance(i+7,j+3);return Math.hypot(x-i-.35-.3*q,y-j-.35-.3*chance(j,i))<.1+.2*q;},spot=g0(2.6)||g0(5.2);paintS([mid[0]+(deep[0]-mid[0])*e*.5,mid[1]+(deep[1]-mid[1])*e*.5,mid[2]+(deep[2]-mid[2])*e*.5],.7+.6*n);if(spot)paintS(bright,.62);const r=(1-e)**2.6,g=r*.95+(spot?.6:.05);S.er=bright[0]*g;S.eg=bright[1]*g;S.eb=bright[2]*g;S.gloss=.3;}}),
    gill:surface('gill',set[0],{paint(u,v,L,H,base,s,o,a,b){const f=Math.abs(((u*1.3)%1)-.5)*2;paintS(bright,.32+.3*f);const g=.7+.9*f;S.er=bright[0]*g;S.eg=bright[1]*g;S.eb=bright[2]*g;}}),
    stem:surface('stem',set[2],{paint(u,v,L,H,base,s,o,a,b,z){const n=noise(u*1.6+s,z*.12);paintS([deep[0]*1.6+.05,deep[1]*1.6+.05,deep[2]*1.6+.07],.6+.7*n);const vein=Math.abs(Math.sin(u*1.9+Math.sin(z*.22+s)*1.4));const g=vein>.94?.9:0;S.er=bright[0]*g;S.eg=bright[1]*g;S.eb=bright[2]*g;S.nu=(n-.5)*.7;}}),
    gem:surface('gem',set[0],{bare:true,paint(u,v,L,H,base,s,o,a,b,z){const n=noise(u*.4+s,v*.16);paintS([mid[0]*.7+bright[0]*.3,mid[1]*.7+bright[1]*.3,mid[2]*.7+bright[2]*.3],.6+.7*n);S.gloss=1;S.glass=.5;S.pane=n;const g=.25+.8*n*n;S.er=bright[0]*g;S.eg=bright[1]*g;S.eb=bright[2]*g;}}),
    tip:surface('glow',set[0],{glow:1.7}),k
  };
};
const kits=[...hues,ice].map(kit);
function cap(m,a,b,z,r,h,k,seed,sides=26){
  const p=[[r*.98,-h*.06],[r,0],[r*.96,h*.22],[r*.82,h*.5],[r*.56,h*.78],[r*.28,h*.95],[0,h]];
  m.turned(a,b,z,[[r*.14,-h*.02],[r*.5,-h*.16],[r*.98,-h*.06]].reverse().map(([x,y])=>[x,y]),k.gill,{sides});m.turned(a,b,z,p,k.cap,{sides});
}
// Threads hang from the rim and end in a drop of light.
const threads=(m,a,b,z,r,k,seed,n=9)=>{for(let i=0;i<n;i++){const q=(i+chance(seed,i)*.6)/n*TAU,x=a+Math.cos(q)*r*.86,y=b+Math.sin(q)*r*.86,l=r*(.35+.6*chance(i,seed));m.bar([x,y,z],[x,y,z-l],.13+r*.004,k.stem,3);blob(m,x,y,z-l,.32+r*.012,.32+r*.012,.5+r*.016,k.tip,[4,5]);}};
export function glowtree(m,a,b,z,s,k,seed=1,lod=0){
  const sway=(chance(seed,1)-.5)*9*s,tall=(34+chance(seed,2)*14)*s,mid=[a+sway*.4,b,z+tall*.55],top=[a+sway,b,z+tall],sides=lod?12:26;
  m.bar([a,b,z-2],mid,1.9*s,k.stem,lod?5:9);m.bar(mid,top,1.3*s,k.stem,lod?5:9);if(!lod){m.turned(a,b,z-1,[[4.2*s,0],[2.4*s,3*s],[1.7*s,7*s]],k.stem,{sides:12});}
  cap(m,top[0],top[1],top[2],(13+chance(seed,4)*5)*s,(9+chance(4,seed)*3)*s,k,seed,sides);if(!lod)threads(m,top[0],top[1],top[2],13*s,k,seed,11);
  for(let i=0;i<(lod?1:2);i++){const q=chance(seed,i+7)*TAU,r=(8+i*3)*s,x=mid[0]+Math.cos(q)*r,y=mid[1]+Math.sin(q)*r*.8,h=mid[2]+(i?6:-2)*s;m.bar([mid[0],mid[1],mid[2]-5*s],[x,y,h],.8*s,k.stem,lod?4:7);cap(m,x,y,h,(6.6-i)*s,5*s,k,seed+i,lod?9:18);if(!lod)threads(m,x,y,h,6*s,k,seed+i,6);}
}
export function crystals(m,a,b,z,s,k,seed=1){
  for(let i=0;i<8;i++){const q=i*2.4+seed,d=(i?2.4+i*1.05:0)*s,h=(i?20-i*1.7+chance(seed,i)*6:27)*s,r=(i?2.2-i*.1:3.1)*s,x=a+Math.cos(q)*d,y=b+Math.sin(q)*d,lean=[Math.cos(q)*h*.26*(i?1:0),Math.sin(q)*h*.26*(i?1:0)],p=Array.from({length:6},(_,j)=>[x+Math.cos((j+.3)/6*TAU)*r,y+Math.sin((j+.3)/6*TAU)*r]);
    const up=m.prism(p,z-1.5,z+h*.78,k.gem,{lean,seed:seed+i,cap:false});const tip=[x+lean[0]*1.22,y+lean[1]*1.22,z+h];up.forEach((e,j)=>{const g=up[(j+1)%6],n=[(e[0]+g[0])/2-tip[0],(e[1]+g[1])/2-tip[1],r*.7],l=Math.hypot(...n),f=m.face(r,h*.2,z,seed+j);n[0]/=l;n[1]/=l;n[2]/=l;m.tri(m.vertex([...e,z+h*.78],n,0,0),m.vertex([...g,z+h*.78],n,r,0),m.vertex(tip,n,r/2,h*.2),k.gem,f);});}
}
function fern(m,a,b,z,s,k,seed){
  for(let i=0;i<5;i++){let p=[a,b,z-.5];const q=i/5*TAU+seed;for(let j=1;j<=6;j++){const u=j/6,r=6.4*u*s,h=(9*Math.sin(u*2.3)-1.5*u*u)*s,n=[a+Math.cos(q)*r,b+Math.sin(q)*r,z+h];m.bar(p,n,(.42-.05*j)*s,k.stem,4);p=n;}blob(m,...p,.8*s,.8*s,.8*s,k.tip,[4,6]);}
}
// The mother tree carries five caps on roots as wide as a house.
function mother(m,a,b,z){
  const k=kits[0];for(let i=0;i<9;i++){const q=i/9*TAU+.2,l=30+chance(i,2)*20;m.bar([a+Math.cos(q)*6,b+Math.sin(q)*6,z+17],[a+Math.cos(q)*l*.5,b+Math.sin(q)*l*.42,z+3],3.4,k.stem,8);m.bar([a+Math.cos(q)*l*.5,b+Math.sin(q)*l*.42,z+3],[a+Math.cos(q)*l,b+Math.sin(q)*l*.8,z-4],2.4,k.stem,7);}
  m.turned(a,b,z-3,[[16,0],[11.6,9],[9,24],[8,52],[7.4,84],[9.6,96]],k.stem,{sides:22});
  for(const [x,y,h,r,i] of [[-46,8,94,34,1],[44,14,102,37,3],[-22,-26,126,38,0],[28,-20,138,40,1],[0,4,164,48,0]]){m.bar([a+x*.1,b+y*.1,z+66+h*.12],[a+x*.72,b+y*.72,z+h-14],4.2,k.stem,10);m.bar([a+x*.72,b+y*.72,z+h-14],[a+x,b+y,z+h],3.4,k.stem,10);cap(m,a+x,b+y,z+h,r,r*.52,kits[i],i,40);threads(m,a+x,b+y,z+h,r,kits[i],i+3,22);}
}
function pod(m,seed=1){
  for(let i=0;i<4;i++){const q=(i+.5)/4*TAU;m.bar([Math.cos(q)*19,Math.sin(q)*19,-3],[Math.cos(q)*15,Math.sin(q)*15,8],1.1,M.steel,7);}
  m.turned(0,0,5,[[15,0],[20,2],[20,3.4],[18,4]],M.white,{sides:32});graft(m,p=>biosphere(p,0,0,0,16,{fine:3,seed,kind:seed%2?'living':'garden'}),{z:5,lift:true});
  for(let i=0;i<5;i++){const q=Math.PI*.95+i*.55,c=Math.cos(q),s=Math.sin(q),at=(r,w,h)=>[c*r-s*w,s*r+c*w,h];m.bar(at(17,0,9),at(24,0,15),.5,M.steel,5);m.quad(at(22,-4.6,13),at(36,-3.6,19),at(36,3.6,19),at(22,4.6,13),{...cell,two:true},{size:20,n:[c*-.3,s*-.3,.9]});}
}
const cell=surface('solar','#1c3f7a');
const collector=(m,a,b,z)=>{for(let i=0;i<3;i++){const q=i/3*TAU+.5;m.bar([a+Math.cos(q)*5,b+Math.sin(q)*5,z],[a,b,z+14],.5,M.steel,5);}m.turned(a,b,z+13,[[2.4,0],[4,2],[4,2.8]],M.white,{sides:16});m.turned(a,b,z+15.4,[[2.6,0],[4.8,3],[5.4,6.4],[4.4,10],[2,12],[0,12.4]],orb,{sides:18});};
const orb=surface('orb','#163a5a',{paint(){paintS([.03,.1,.16]);S.glass=.7;S.gloss=1;S.pane=.4;}});
const sites=[[4,96,1.05],[-262,120,.9],[196,60,.94],[176,188,.92],[-92,20,.8],[292,132,.8],[-206,212,.86],[92,-40,.76],[-300,40,.7]];
const ways=[[[24,100],[172,66]],[[-240,122],[-18,98]],[[22,108],[160,180]],[[-14,84],[-78,30]],[[196,182],[276,140]],[[-240,134],[-206,196]],[[176,48],[104,-28]],[[-268,102],[-296,54]]];
const deck=(m,p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]),d=[(q[0]-p[0])/l,(q[1]-p[1])/l],s=[-d[1],d[0]],n=Math.round(l/5),z=6.4,at=(k,o,h=0)=>[p[0]+d[0]*l*k/n+s[0]*o,p[1]+d[1]*l*k/n+s[1]*o,z+h];
  for(let i=0;i<n;i++){const r=[at(i+.06,-4.4),at(i+.94,-4.4),at(i+.94,4.4),at(i+.06,4.4)],c=(r[1][0]-r[0][0])*(r[2][1]-r[1][1])-(r[1][1]-r[0][1])*(r[2][0]-r[1][0]);if(c<0)r.reverse();m.quad(...r,plank,{size:30,n:[0,0,1]});}
  for(const o of [-4.4,4.4]){m.bar(at(0,o,-.7),at(n,o,-.7),.5,M.steel,5);m.bar(at(0,o,4),at(n,o,4),.22,M.white,4);for(let i=0;i<=n;i+=3)m.bar(at(i,o,-9),at(i,o,4),.32,M.steel,5);for(let i=1;i<n;i+=6)blob(m,...at(i,o,4.9),.7,.7,.7,M.bulb,[4,6]);}};
const plank=surface('plain','#b7a6cc',{grain:.35});
function strider(phase,graze){
  const skin=surface('hide','#8f97e2',{paint(u,v,L,H,b,s,o,x,y,z){const n=noise(x*.35,z*.35+y*.2),k=Math.floor(x/4.4),d=Math.hypot(x/4.4-k-.5,(z-47-2.5*Math.cos(x*.12))/4.4);paintS(o.wall,.5+.42*n+.008*z);const spot=y>2&&z>38&&z<56&&d<.3?1:0;S.er=.25*spot;S.eg=1.1*spot;S.eb=.95*spot;}}),dark=surface('plain','#333a7c'),light=kits[0].tip;
  return m=>{
    blob(m,0,0,45,17,8,8.4,skin,[9,14]);blob(m,11,0,48,9,6.4,6.6,skin,[8,12]);const h=graze?[37,0,12]:[33,0,67];m.bar([14,0,50],[25,0,graze?38:56],3.6,skin,9);blob(m,25,0,graze?38:56,3.2,3.2,3.2,skin,[6,9]);m.bar([25,0,graze?38:56],h,2.5,skin,9);
    for(let i=0;i<7;i++){const x=-13+i*4.4,z=52.5+2.4*Math.sin(i*.52);m.turned(x,0,z,[[1.5,0],[1.2,3+2.6*Math.sin((i+.6)*.44)],[0,5.4+3.4*Math.sin((i+.6)*.44)]],light,{sides:5});}blob(m,h[0]+3,0,h[2],5.4,2.4,2.5,skin,[6,10]);blob(m,h[0]+7,0,h[2]-.4,2,1.5,1.4,dark,[4,7]);
    for(const s of [-1,1]){m.bar([h[0]-1,s*1.4,h[2]+2],[h[0]-6,s*4.6,h[2]+12],.5,skin,5);blob(m,h[0]-6,s*4.6,h[2]+12.6,1.2,1.2,1.2,light,[5,7]);blob(m,h[0]+4,s*2.2,h[2]+.8,.6,.4,.6,dark,[4,5]);}
    m.bar([-15,0,46],[-27,0,36],1.4,skin,6);m.bar([-27,0,36],[-31,0,26],.8,skin,5);blob(m,-31,0,25,1.3,1.3,1.6,light,[5,7]);
    for(const [x,s,o] of [[11,5,0],[11,-5,.5],[-11,5,.75],[-11,-5,.25]]){const q=phase===null?0:Math.sin((phase+o)*TAU),lift=phase===null?0:Math.max(0,Math.cos((phase+o)*TAU))*7,k=[x+q*5-3,s*1.3,23+lift*.5],f=[x+q*10,s*1.2,lift+1];m.bar([x,s,43],k,2.1,skin,8);blob(m,...k,2.1,2.1,2.1,skin,[5,7]);m.bar(k,f,1.3,skin,7);blob(m,...f,2.5,2,1.3,dark,[4,7]);}
  };
}
const floater=(k,beat)=>m=>{const K=kits[k],r=12+beat*1.2;m.turned(0,0,30-beat,[[r*.96,-1.6],[r,0],[r*.94,4],[r*.74,9],[r*.4,12.6],[0,14]],K.cap,{sides:26});m.turned(0,0,30-beat,[[r*.96,-1.6],[r*.5,-3],[0,-2]],K.gill,{sides:26});for(let i=0;i<12;i++){const q=i/12*TAU;let p=[Math.cos(q)*r*.8,Math.sin(q)*r*.8,28-beat];for(let j=1;j<5;j++){const n=[p[0]+Math.sin(j*1.4+i+beat)*1.3-.3*p[0]*.1,p[1]+Math.cos(j+i)*1,p[2]-4.4-(i%3)];m.bar(p,n,.24,K.stem,3);p=n;}blob(m,...p,.6,.6,.8,K.tip,[4,5]);}};
const drone=m=>{m.prism(chamfer(0,0,7,4,1.6),6,10,M.white);m.box(0,0,1.4,4,3,4.4,M.red,{top:M.white});for(const x of [-1,1])for(const y of [-1,1]){m.bar([x*5,y*3,9],[x*11,y*8,10],.6,M.steel,5);m.turned(x*11,y*8,10,[[5.4,0],[5.4,.3],[0,.4]],M.dark,{sides:16});m.box(x*11,y*8,8.6,.9,.9,.8,M.bulb);}};
// ---- Scene -----------------------------------------------------------------
const design=plan('glowwood',(c)=>{
  const d=draughtsman(),cold=c.name==='oriaice'||c.oria&&c.light.snow,set=i=>cold?kits[[4,3,0,4][i%4]]:kits[[0,0,1,3,1,0,2][i%7]],light={...lightOf(c,cam),lamp:[.02,.1,.12],spill:[[.01,.16,.15],[.16,.03,.12],[.03,.07,.2]]};
  const at=(a,b)=>terrain(a,b)-.4,moss=[rgb(cold?'#7fc0e0':'#3fd0b0'),rgb(cold?'#9fb0ff':'#c060b8')],dry=!c.oria;
  const own=soil(c,{tall:760,seed:12}),base=own.paint;
  own.paint=(...p)=>{base(...p);const [,,,,,,,a,b]=p,near=Math.max(0,1.2-Math.hypot(a,b-700)/1300);if(near<=0)return;const n=noise(a*.034+4,b*.034),f=near>.7?chance(a*1.3,b*1.3):0,q=noise(a*.11,b*.11),k=smooth(.5,.72,n+(q-.5)*.4),t=moss[noise(a*.012,b*.012+7)>.5?1:0];if(!dry){S.r+=(t[0]*.5-S.r)*k*.5;S.g+=(t[1]*.5-S.g)*k*.5;S.b+=(t[2]*.5-S.b)*k*.5;}const g=(f>.9935?1.3:0)+k*.14*q;S.er=t[0]*g*near;S.eg=t[1]*g*near;S.eb=t[2]*g*near;};
  const pool=water(c,(a,b)=>-wet(a,b),{calm:.8,drain:15}),wave=pool.paint;pool.paint=(...p)=>{S.er=S.eg=S.eb=0;wave(...p);if(!S.mirror)return;const [,,,,,,,a,b]=p,q=noise(a*.12,b*.2),k=Math.max(0,1-Math.max(0,-wet(a,b))/16);S.er=.02+.05*q*k;S.eg=.32*(.4+.9*q)*(.35+k);S.eb=.36*(.4+.9*q)*(.35+k);};
  const blocked=(a,b,r=0)=>wet(a,b)<5+r||sites.some(([x,y,s])=>Math.hypot(a-x,b-y)<34*s+r)||ways.some(w=>off(a,b,w)<9+r)||Math.hypot(a+34,(b+58)*1.1)<54+r;
  const ground=draughtsman().put([-9000,-9000,9000,640],m=>{
    sheet(m,cam,terrain,own,{wide:.94,cols:140,peaks:true});sheet(m,cam,()=>0,pool,{near:150,far:1100,wide:.94,cols:130,skip:q=>q.every(p=>terrain(p[0],p[1])>1.4)});
    for(let i=0;i<900;i++){const q=560*(2100/560)**(((i+.5)/900)**.8),[a,b]=cam.floor((chance(i,21)-.5)*2*(q*.84+20),q);if(blocked(a,b,6)||chance(i,22)>smooth(.34,.56,fbm(a*.006+2,b*.006))*.95+.05)continue;const z=terrain(a,b);if(z>200)continue;glowtree(m,a,b,z-.5,.75+chance(i,23)*.7,set(Math.floor(noise(a*.007,b*.007+3)*6)+(i%9===0?6:0)),i,1);}
    for(let i=0;i<150;i++){const q=230*(900/230)**chance(i,31),[a,b]=cam.floor((chance(31,i)-.5)*2*(q*.74+20),q),w=wet(a,b);if(w<-2||w>13||blocked(a,b)&&w>5)continue;boulder(m,a,b,at(a,b),1+chance(i,5)**2*5,c.rock,i);}

  });
  d.put([-74,-86,6,-30],m=>mother(m,-34,-58,at(-34,-58)),{});
  sites.forEach(([a,b,s],i)=>{const r=24*s;d.put([a-r,b-r,a+r,b+r],m=>graft(m,p=>pod(p,i+1),{a,b,z:4.4,size:s*1.3,lift:true}),i<3?{pod:i}:{grow:i-2,tall:32,pod:i,round:true,base:4.4});});
  // Boardwalks, in short pieces, so that people and creatures can pass behind them.
  ways.forEach((w,i)=>{const [p,q]=w,l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.ceil(l/26);for(let k=0;k<n;k++){const u=[0,1].map(j=>p[j]+(q[j]-p[j])*k/n),e=[0,1].map(j=>p[j]+(q[j]-p[j])*(k+1)/n);d.put([Math.min(u[0],e[0])-1,Math.min(u[1],e[1])-4.4,Math.max(u[0],e[0])+1,Math.max(u[1],e[1])+4.4,3],m=>deck(m,u,e),i<3?{}:{soft:true,from:[2,4,3,5,6][i-3],part:k/n,tall:0});}});
  [[-120,102],[52,60],[150,130],[-196,150]].forEach(([a,b],i)=>d.put([a-6,b-6,a+6,b+6],m=>collector(m,a,b,at(a,b)),{orb:i}));
  // The grove. Trees near the eye stand alone, with crystals and ferns between them.
  const put=[];for(let i=0;i<2600&&put.length<104;i++){const q=250*(860/250)**chance(i,41),[a,b]=cam.floor((chance(41,i)-.5)*2*(q*.72+16),q),s=(.62+chance(i,42)*.5)*(q<420?.86:1.1),wide=Math.abs(a)/(q*.64);if(blocked(a,b,9)||put.some(p=>Math.hypot(a-p[0],b-p[1])<17+9*s)||wide<(b>230?.8:b>40?.66:b>-60?.4:0))continue;put.push([a,b]);const n=put.length,k=set(Math.floor(noise(a*.011,b*.011+3)*6)+(n%6===0?6:0)),r=n%5===2?8*s:6*s;
    d.put([a-r,b-r,a+r,b+r],m=>n%5===2?crystals(m,a,b,at(a,b),.8+s*.4,k,n):glowtree(m,a,b,at(a,b),s,k,n),n%6===5?{soft:true,when:.25+(n%9)*.07,tall:0,tree:n%5!==2}:{tree:n%5!==2});}
  for(let i=0,n=0;i<700&&n<70;i++){const q=240*(540/240)**chance(i,51),[a,b]=cam.floor((chance(51,i)-.5)*2*(q*.7+10),q);if(blocked(a,b,1)||put.some(p=>Math.hypot(a-p[0],b-p[1])<11))continue;put.push([a,b]);n++;d.put([a-4,b-4,a+4,b+4],m=>fern(m,a,b,at(a,b),.7+chance(i,3)*.6,set(n),n),{soft:true,when:n*.012,tall:0});}
  return {ground,objects:d.objects,half:760,y:0,cam,light,survey:{sun:light.dir,cell:8,fine:1500,close:[0,130,380]}};
});
export function glowwood(b,v,w,h){
  const {t,state,night,storm}=v,{glow,oval,poly,ctx}=b,c=climateOf(v.pal,v.env),light=clamp(state.stock/100,0,1),calm=clamp(state.health/100,0,1);
  const life=clamp(.2+.35*calm+.5*light,0,1),city=raise(b,v,'alien|'+c.key,design(c)),dim=Math.max(night,c.oria?.42*life:0),grown=o=>clamp(state.structures-o.grow+1,0,1);
  // The ground's height, for views that model the high ground in detail.
  city.heightAt=terrain;
  heavens(b,v,w,h,c,cam,night,()=>firmament(b,v,cam,c,night));
  const breath=.86+.14*Math.sin(t*.8),{show,sunAt,...scene}=compose(b,v,city,{night,ember:c.oria?(1-night)*.4*life*breath:0,power:o=>o.pod!==undefined?(state.people?.3+.7*light:.1):life*breath,growth:grown,
    keep:o=>o.from?clamp((state.structures-o.from+1)*1.6-o.part,0,1):clamp((life*1.1-o.when)*8,0,1),
    after:o=>{if(o.orb===undefined)return;const [a,q]=[[-120,102],[52,60],[150,130],[-196,150]][o.orb],[x,y]=place(city,a,q,terrain(a,q)+21),k=cam.focal/cam.away(a,q),f=clamp(light*4-o.orb,0,1);ctx.save();ctx.beginPath();ctx.ellipse(x,y,5*k,6*k,0,0,TAU);ctx.clip();b.rect(x-6*k,y+6*k-12*k*f,12*k,12*k,'#7ffcf0');ctx.restore();ctx.globalCompositeOperation='lighter';glow(x,y,20*k*f+1,20*k*f+1,alpha('#6ffff2',.5));ctx.globalCompositeOperation='source-over';}}),actors=stage(b,v,city,c,{show,sunAt},terrain);
  scene.ground();
  // Rings spread over the pools.
  ctx.save();ctx.globalCompositeOperation='lighter';ponds.forEach(([a,q,r,e],i)=>{for(let j=0;j<4;j++){const f=(j/4+t*.09+i*.13)%1,A=a+Math.sin(j*4+i)*r*.45,B=q+Math.cos(j*3+i)*e*.4,[x,y]=place(city,A,B,0),k=actors.zoom(A,B);if(wet(A,B)>-4)continue;ctx.beginPath();ctx.ellipse(x,y,r*.3*f*k,r*.075*f*k,0,0,TAU);ctx.strokeStyle=alpha('#bffff6',(1-f)*(.15+.4*light));ctx.lineWidth=1.1;ctx.stroke();}});ctx.restore();
  // Creatures keep their distance when the grove is unsettled.
  const herd=clamp(Math.round(calm*6.4-1),0,6),shy=(1-calm)*70;
  for(let i=0;i<herd;i++){const [x,y]=[[-216,-34],[150,-20],[-30,176],[250,206],[-130,-130],[30,-150]][i],swing=t*(.07+.012*(i%3))+i*1.7,k=Math.sin(swing),speed=Math.cos(swing),rest=Math.abs(speed)<.42,a=x+k*34+(x<0?-shy:shy),q=y+Math.sin(swing*.5+i)*9,phase=rest?null:Math.floor((((Math.abs(k)*34/22)%1+1)%1)*8),graze=rest&&Math.sin(t*.4+i)>-.2;
    if(wet(a,q)<1)continue;actors.thing('strider'+(phase??'r')+(graze?'g':''),strider(phase,graze),a,q,{angle:speed<0?Math.PI:0,turns:12,size:[.66,.6,.58,.7,.6,.56][i],shade:24,r:11,power:life});}
  for(let i=0;i<clamp(Math.round(2+calm*7),1,9);i++){const f=t*.045+i*1.9,a=270*Math.sin(f+i),q=60+170*Math.cos(f*1.3+i*2),beat=Math.round((Math.sin(t*1.6+i*2)*.5+.5)*3)/3;actors.thing('floater'+(i%4)+beat,floater(i%4,beat),a,q,{z:34+18*Math.sin(t*.3+i),turns:4,r:9,size:.72+(i%3)*.16,sun:1,power:life});}
  // Everyone keeps to the boardwalks that stand.
  const open=ways.slice(0,3).concat(ways.slice(3).filter((_,i)=>state.structures>=[2,4,3,5,6][i])),crew=clamp(Math.ceil(9*state.people/v.start),state.people>0?1:0,26);
  for(let i=0;i<crew;i++){const [p,q]=open[i%open.length],o=(i%3-1)*1.7,len=Math.hypot(q[0]-p[0],q[1]-p[1]);actors.walk([p[0]+o,p[1]+o],[q[0]+o,q[1]+o],i,i*2.4+t*13/len,{z:6.6,tall:10.6,outfit:'suit',carry:i%5===2?'crate':null,wave:i%4===1&&calm>.4?clamp(Math.sin(t*.6+i)*4-3,0,1):0,mood:state.health});}
  if(v.frame.events.some(e=>e.effect==='aid')){const k=(1-v.phase)**2;actors.thing('drone',drone,40+k*330,150-k*80,{z:26+k*150+Math.sin(t*2)*2,turns:24,angle:Math.PI,r:8,size:1.5,sun:1});}
  scene.finish();
  // Skimmers wheel over the canopy, and motes rise from the grove.
  ctx.save();if(calm>.3)for(let i=0;i<8;i++){const f=t*.2+i*.35,x=-30+300*Math.cos(f),y=-170+38*Math.sin(f*1.4)+i*4,e=Math.sin(t*3+i)*3.4,s=.62;poly([[x-15*s,y-e*.4],[x-4*s,y-4*s],[x+8*s,y],[x-4*s,y+3*s]],night>.5?'#6f7fd0':'#dfe4ff');poly([[x-13*s,y+e],[x-3*s,y-2*s],[x+3*s,y+s]],night>.5?'#4a57a0':'#a8b2f0');}
  ctx.globalCompositeOperation='lighter';for(let i=0;i<90;i++){const f=(i/90+t*(.016+i%5*.003))%1,a=(hash(i,1)-.5)*620,q=-60+hash(1,i)*430,[x,y]=place(city,a+Math.sin(t*.7+i)*8,q,f*96),g=Math.sin(f*Math.PI)*life*(.55+.45*dim);if(g<.05||Math.abs(x)>w)continue;const col=hues[i%4][0];oval(x,y,1.15,1.15,alpha(col,g));if(i%4===0)glow(x,y,8,8,alpha(col,g*.6));}
  ctx.globalCompositeOperation='source-over';if(storm)for(let i=0;i<220;i++){const x=((i*83.7+t*(150+i%7*22))%1300)-650,y=((i*47.3+t*(18+i%4*9))%640)-320+Math.sin(t*2+i)*14,r=1+i%4*.8;oval(x,y,r*1.2,r,i%3?'#ffd1f27d':'#d6ffb288');}
  ctx.restore();bloom(b,(c.light.snow?.03:.09)*(1-night)+night*.42);
}

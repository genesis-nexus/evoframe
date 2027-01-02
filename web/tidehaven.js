import { chance,noise,panorama,rgb,surface,S,paintS } from './architect.js';
import { M,boat,crane,rect,yacht } from './blocks.js';
import { graft } from './ruins.js';
import { climateOf,lightOf } from './climate.js';
import { bloom,compose,draughtsman,place,plan,raise } from './cityscape.js';
import { blob,boulder,broadleaf,fbm,glitter,heavens,openWater,peaks,pine,sheet,smooth,soil,water,woods } from './landscape.js';
import { firmament } from './wilds.js';
import { stage } from './stage.js';
import { TAU } from './art.js';
import { alpha,hash } from './skyline.js';
import { clamp } from '../src/scenario.js';

// Tidehaven. A village on a bay, between the beach and the river. Food stands in the
// fields and on the pier. Resilience builds the sea wall. New houses rise with time.
const cam=panorama([0,760,226],900,-228);
const away=(a,b,pts)=>{let best=1e18;for(let i=1;i<pts.length;i++){const [x,y]=pts[i-1],[u,w]=pts[i],k=clamp(((a-x)*(u-x)+(b-y)*(w-y))/((u-x)**2+(w-y)**2),0,1),dx=a-x-(u-x)*k,dy=b-y-(w-y)*k,d=dx*dx+dy*dy;if(d<best)best=d;}return Math.sqrt(best);};
const shoreA=b=>-92-46*Math.sin(b*.0092+.5)+(b>250?(b-250)*.34:0)-(b<-380?(-380-b)*.36:0);
const stream=[[250,-560],[214,-420],[262,-300],[226,-190],[262,-90],[238,10],[196,90],[210,170],[150,236],[60,268],[-40,300]];
const land=(a,b)=>{const cape=1-Math.hypot((a+286)/190,(b+372)/64);return Math.max((a-shoreA(b)-(noise(b*.03,3)-.5)*26)/30,cape*2.6);};
const flow=(a,b)=>away(a,b,stream)-(11+smooth(100,300,b)*5);
const summits=peaks([[420,-1360,560,820],[-60,-1640,640,880],[960,-1240,470,700],[1700,-1700,600,980],[-560,-2100,420,760],[-1700,-2700,190,520],[-2300,-2300,150,420],[250,-820,190,330],[720,-760,210,420]],11);
const plots=[[300,60,70,46],[404,44,52,60],[330,176,74,50],[438,196,44,62],[318,296,64,46]],square=[96,64];
export function terrain(a,b){
  const s=land(a,b),r=flow(a,b);if(s<0)return Math.max(-14,s*7);
  const shore=smooth(.1,3,s),bank=smooth(-1,14,r),calm=Math.min(1,smooth(70,170,Math.hypot((a-96)*.9,b-90)))*Math.min(...plots.map(([x,y,w,d])=>smooth(0,40,Math.max(Math.abs(a-x)-w,Math.abs(b-y)-d))));
  const swell=(5+17*fbm(a*.008+3,b*.008+1))*(.3+.7*calm)+calm*noise(a*.05,b*.05)*1.4,knoll=30*Math.exp(-(((a-360)/70)**2+((b+96)/56)**2)),cape=smooth(.05,.6,1-Math.hypot((a+286)/190,(b+372)/64))*26,hills=smooth(-180,-760,b)*smooth(-160,260,a)*(60+110*fbm(a*.004,b*.004+9));
  return shore*(1.2+(swell+knoll+hills+summits(a,b))*bank+cape)-(1-bank)*shore*(r<0?6:3)*smooth(-300,-360,b*-1-600);
}
const lanes=[[[-60,206],[10,176],[96,120],[96,64],[150,30],[226,14],[290,4],[352,-60]],[[96,64],[40,20],[20,-60],[-10,-150]],[[96,120],[150,150],[204,150],[262,190],[300,240]],[[290,4],[372,110],[378,240]],[[10,176],[24,250],[96,330],[170,350]],[[-10,-150],[-120,-300],[-280,-370]]];
const lane=(a,b)=>Math.min(...lanes.map(p=>away(a,b,p)));
// ---- Buildings -------------------------------------------------------------
const plaster=['#efe4cd','#e8d3ac','#dfc7b4','#d9dfd6','#f2e9da'].map((c,i)=>surface('cottage',c,{accents:['#6b4630',['#3f7f86','#b5523a','#4f6f4a','#c99a3a','#5b6f9a'][i]],paint:cottage}));
const shingles=['#b8502f','#a8452c','#c4683a','#5f7f8a','#8a5a3a'].map(c=>surface('tiles',c));
function cottage(u,v,L,H,base,seed,o){
  const grain=noise(u*1.3+seed,v*1.3);paintS(o.wall,.9+.16*noise(u*.4+seed,v*.5)+.06*(grain-.5));
  if(v<1.5){const k=chance(u*.8+Math.floor(v*1.4)*.5,v*1.4);paintS([.26,.24,.21],.8+.5*k);return;}
  const beam=(d,w)=>Math.abs(d)<w,cells=Math.max(1,Math.round(L/6.2)),w=L/cells,i=Math.min(cells-1,Math.floor(u/w)),x=u-(i+.5)*w;
  if(beam(u-.4,.42)||beam(L-u-.4,.42)||beam(v-H+.4,.45)||beam((v-1.9),.35)||H>12&&beam(v-9.4,.4)){paintS(o.accents[0],.8+.4*grain);S.nv=.2;return;}
  const f=v<9.4?v-2:v-10,door=v<9.4&&i===(seed+cells>>1)%cells&&seed%3!==1;
  if(door&&Math.abs(x)<1.7&&f<5.6){paintS(o.accents[1],.55+.3*(Math.abs((x*1.6)%1)>.12?1:0));S.occ=.8;if(f>4.3&&Math.abs(x)<.9){S.er=.9;S.eg=.5;S.eb=.16;}return;}
  if(Math.abs(x)<1.5&&f>1.6&&f<5.4){
    if(Math.abs(x)<.14||Math.abs(f-3.5)<.13||Math.abs(x)>1.34||f<1.84||f>5.16){paintS([.8,.77,.7]);return;}
    paintS([.05,.07,.09]);S.glass=1;S.gloss=1;S.pane=chance(i+seed,seed);if(chance(i*3+seed*7,Math.floor(v/9)+seed)<.8){S.er=1;S.eg=.52;S.eb=.17;}return;
  }
  if(Math.abs(x)<2.7&&f>1.4&&f<5.6){paintS(o.accents[1],.7+.3*(Math.abs((f*1.5)%1)>.2?1:.4));S.nu=x>0?.2:-.2;return;}
  if(Math.abs(x)<2&&f>.9&&f<=1.4){paintS([.2,.36,.1],.8+.6*chance(u*3,seed));if(chance(u*4,v*3)>.6)paintS([.8,.2,.18]);S.nv=.4;}
}
// A gabled house in its own frame, with the ridge along the longer side.
export const house=({w=11,d=8,h=11,seed=1,wing=false}={})=>m=>{
  const wall=plaster[seed%5],roof=shingles[(seed*3)%5],gable=(x,y,W,D,H,rise)=>{
    m.prism(rect(x,y,W,D),0,H,wall,{seed,cap:false});const e=1.5,t=H-.5;
    for(const s of [-1,1]){const p=[x-s*(W+e),y+s*(D+e),t-e*.7],q=[x+s*(W+e),y+s*(D+e),t-e*.7],r=[x+s*(W+e),y,t+rise],k=[x-s*(W+e),y,t+rise],l=Math.hypot(D+e,rise),n=[0,s*rise/l,(D+e)/l];m.quad(q,p,k,r,roof,{size:6,n});m.quad([q[0],q[1],q[2]-.8],[p[0],p[1],p[2]-.8],p,q,M.timber,{size:20});}
    for(const s of [-1,1]){const n=[s,0,0],f=m.face(D*2,rise,H,seed),X=x+s*W;const a=m.vertex([X,y-D,H-.4],n,0,H),b=m.vertex([X,y+D,H-.4],n,D*2,H),c=m.vertex([X,y,H+rise-1],n,D,H+rise);s>0?m.tri(a,b,c,plain,f):m.tri(b,a,c,plain,f);
      for(const q of [-1,1])m.bar([x+s*(W+e),y+q*(D+e),t-e*.7-.3],[x+s*(W+e),y,t+rise-.2],.42,M.timber,4);}
  };
  gable(0,0,w,d,h,d*.92);if(wing)gable(w*.35,d*.9,d*.62,d*.7,h*.8,d*.62);
  m.box(-w*.5,-d*.3,h,1.3,1.3,d*.92+3.4,M.red,{top:M.dark});m.box(-w*.5,-d*.3,h+d*.92+3.4,1.6,1.6,.7,M.concrete);
};
const plain=surface('plain','#e6d9be',{grain:.2}),wallstone=surface('stoneface','#a39b8c',{paint:(u,v,L,H,b,s,o)=>paintS(o.wall,.68+.5*chance(u*.42+Math.floor(v*.6)*.5,v*.6))});
function hall(m,seed=2){
  house({w:17,d:10,h:15,seed,wing:false})(m);m.prism(rect(12,0,5.4),0,34,plaster[0],{seed:3,cap:false});m.prism(rect(12,0,6.4),34,36,M.white);
  for(const [x,y] of [[-4,-4],[4,-4],[4,4],[-4,4]])m.box(12+x,y,36,.9,.9,8,M.white);m.turned(12,0,38,[[2.4,0],[2.2,3],[1.1,4.6],[0,5]],M.gold,{sides:12});m.prism(rect(12,0,6.6),44,45.4,M.white);m.prism(rect(12,0,6.4),45.4,60,shingles[0],{inset:.96});m.turned(12,0,59,[[.9,0],[.3,3],[0,7]],M.gold,{sides:8});
  for(const [x,y,axis] of [[17.5,0,0],[12,5.5,1]]){const f=m.face(6,6,1,1),n=axis?[0,1,0]:[1,0,0],mid=m.vertex([x,y,28],n,0,0),e=Array.from({length:17},(_,i)=>m.vertex(axis?[x-Math.cos(i/16*TAU)*3.2,y,28+Math.sin(i/16*TAU)*3.2]:[x,y+Math.cos(i/16*TAU)*3.2,28+Math.sin(i/16*TAU)*3.2],n,0,0));for(let i=0;i<16;i++)m.tri(mid,e[i],e[i+1],M.clock,f);}
}
function lighthouse(m){
  m.turned(0,0,-3,[[16,0],[15,4],[13,5]],surface('stoneface','#8f887c',{paint:(u,v,L,H,b,s,o)=>paintS(o.wall,.7+.5*chance(u*.35+Math.floor(v*.5)*.5,v*.5))}),{sides:26});
  for(let i=0;i<6;i++)m.turned(0,0,2+i*11,[[8.4-i*.72,0],[8.4-(i+1)*.72,11]],i%2?M.white:M.red,{sides:28});
  m.turned(0,0,68,[[4.2,0],[6.6,1.2],[6.6,2.4],[4,2.6]],M.dark,{sides:24});for(let i=0;i<12;i++){const q=i/12*TAU;m.bar([Math.cos(q)*6.3,Math.sin(q)*6.3,70],[Math.cos(q)*6.3,Math.sin(q)*6.3,73.4],.2,M.dark,4);}m.turned(0,0,73.2,[[6.3,0],[6.3,.3]],M.dark,{sides:24});
  m.turned(0,0,70.4,[[3.3,0],[3.3,7]],M.glassroof,{sides:12,flat:true});m.turned(0,0,72,[[0,0],[1.6,1],[1.6,3],[0,4]],M.bulb,{sides:12});m.turned(0,0,77.4,[[4.4,0],[4,1],[1.4,4],[0,6.4]],M.red,{sides:20});
  graft(m,house({w:9,d:6.4,h:9,seed:4}),{a:19,b:5,z:-1,yaw:.4});
}
function mill(m){
  m.turned(0,0,-2,[[12,0],[11,5],[10.4,5.4]],surface('stoneface','#9a9184',{paint:(u,v,L,H,b,s,o)=>paintS(o.wall,.7+.5*chance(u*.35+Math.floor(v*.5)*.5,v*.5))}),{sides:20});
  m.turned(0,0,3,[[9.6,0],[7,30]],plaster[0],{sides:16,flat:true});m.turned(0,0,9,[[13,0],[13,.9],[9,1]],M.timber,{sides:20});for(let i=0;i<12;i++){const q=i/12*TAU;m.bar([Math.cos(q)*12.6,Math.sin(q)*12.6,10],[Math.cos(q)*12.6,Math.sin(q)*12.6,13],.25,M.timber,4);}
  m.turned(0,0,33,[[8,0],[7.6,2.4],[5,6.8],[1,9.6],[0,10]],shingles[4],{sides:20});m.bar([0,0,36],[3.4,9.6,36.6],1.1,M.timber,8);
}
export const sails=phase=>m=>{for(let i=0;i<4;i++){const q=(phase/4+i/4)*TAU,c=Math.cos(q),s=Math.sin(q),at=(r,w,y=0)=>[c*r-s*w,y,s*r+c*w];m.bar(at(0,0),at(25,0),.5,M.timber,5);for(let k=0;k<6;k++)m.bar(at(6+k*3.6,0),at(6+k*3.6,5),.16,M.timber,4);m.bar(at(6,5),at(24,5),.16,M.timber,4);m.quad(at(6,.4,.2),at(24,.4,.2),at(24,4.8,.2),at(6,4.8,.2),cloth,{size:8,n:[.2,.86,.46]});}m.bar([0,-1.4,0],[0,1.4,0],1.6,M.dark,10);};
const cloth={...surface('plain','#f1e6cd',{grain:.2}),two:true};
const wheat=[['#d9ab3f','#c79433'],['#e0b84c','#cf9f3a']].map(([c,e])=>surface('wheat',c,{accents:[e],paint(u,v,L,H,base,s,o,a,b,z){const r=Math.abs(((a*.42+99)%1)-.5)*2,n=noise(a*2.4,b*2.4),k=chance(a*3.1,b*3.1);paintS(o.wall,.46+.34*n+.34*k+.2*r);S.nu=(n-.5)*1.2+(r-.5)*.5;S.nv=(k-.5)*1.1;S.occ=.6+.4*r;}}));
function crop(m,a,b,w,d,k){
  // The 3D view grows every stalk (gpu/forest.js), over a low bed in which they stand.
  const bed=m.planted?.22:1;
  if(m.planted)for(let y=-d+1,j=0;y<d;y+=2.7,j++)for(let x=-w+1,i=0;x<w;x+=2.7,i++){const u=a+x+chance(i+j*7,k)*1.5,v=b+y+chance(k+j,i)*1.5;m.planted.push([4,u,v,terrain(u,v)-.2,1,['#c99a45','#d4ab5c','#b98a38'][Math.floor(chance(i,j+k)*3)],i*31+j+k*977,cam.away(u,v)<430?0:1]);}
  const n=8,q=Math.max(3,Math.round(d/4)),f=m.face(1,1,1,1),mat=wheat[k%2],g=[];
  for(let j=0;j<=q;j++){const r=[];for(let i=0;i<=n;i++){const x=a-w+i*2*w/n,y=b-d+j*2*d/q,rim=i===0||j===0||i===n||j===q,z=terrain(x,y)+((rim?3.4:5)+noise(x*.5,y*.5)*1.4)*bed;r.push(m.vertex([x,y,z],[(noise(x*.4,y*.4)-.5)*.6,(noise(y*.4,x*.4)-.5)*.6,1],x,y));}g.push(r);}
  for(let j=0;j<q;j++)for(let i=0;i<n;i++){m.tri(g[j][i],g[j][i+1],g[j+1][i+1],mat,f);m.tri(g[j][i],g[j+1][i+1],g[j+1][i],mat,f);}
  const z=terrain(a,b);m.quad([a+w,b+d,z],[a-w,b+d,z],[a-w,b+d,z+4*bed],[a+w,b+d,z+4*bed],mat,{size:9});for(const s of [-1,1])m.quad(s>0?[a+w,b-d,z]:[a-w,b+d,z],s>0?[a+w,b+d,z]:[a-w,b-d,z],s>0?[a+w,b+d,z+4*bed]:[a-w,b-d,z+4*bed],s>0?[a+w,b-d,z+4*bed]:[a-w,b+d,z+4*bed],mat,{size:9});
}
const FIRST=8,homes=[[34,142,.35,1],[146,92,-.5,3],[52,-14,.7,2],[150,-30,.2,5],[-8,58,1.2,4],
  [8,226,-.35,6],[118,196,.15,7],[182,54,.9,8],[-2,-90,.4,9],[96,-84,-.4,10],[60,300,.5,11],[160,300,-.3,12],[-22,140,1.4,13],[300,-20,.6,14],[176,-120,.9,15],[136,376,.2,16],[40,-190,-.2,17]];
const design=plan('tidehaven',(c)=>{
  const d=draughtsman(),light=lightOf(c,cam,8.4),track=rgb(c.barren?c.sand:'#c9ab78'),tilled=rgb(c.barren?c.soil:'#7d5a38'),paving=rgb('#b7a890');
  const ground=draughtsman().put([-9000,-9000,9000,700],m=>{
    sheet(m,cam,terrain,soil(c,{tall:430,seed:6,mark(a,b,z,near,to){
      if(near<=0||b<-420)return;const l=lane(a,b),n=noise(a*.6,b*.6);if(l<7)to(track,smooth(5.4+n*2.4,3.2,l)*.92);
      const q=Math.hypot(a-square[0],b-square[1]);if(q<34){const e=chance(Math.atan2(b-square[1],a-square[0])*6+Math.floor(q/3.2)*.5,q/3.2);to([paving[0]*(.75+.5*e),paving[1]*(.75+.5*e),paving[2]*(.75+.5*e)],smooth(34,31,q));}
      for(const [x,y,w,e] of plots)if(Math.abs(a-x)<w&&Math.abs(b-y)<e){const r=Math.abs(((a*.42+99)%1)-.5)*2;to([tilled[0]*(.6+.6*r),tilled[1]*(.6+.6*r),tilled[2]*(.6+.6*r)],.94);S.nu+=(r-.5)*.7;}
    }}),{wide:.94,cols:144,peaks:true});
    sheet(m,cam,()=>0,water(c,(a,b)=>-terrain(a,b),{calm:.35,drain:(a,b)=>flow(a,b)<8&&land(a,b)>-.4?9:0}),{wide:.94,cols:120,skip:q=>q.every(p=>terrain(p[0],p[1])>1.6)});
    woods(m,cam,c,terrain,(a,b,q)=>{if(land(a,b)<2||flow(a,b)<22||q<520||lane(a,b)<16||plots.some(([x,y,w,e])=>Math.abs(a-x)<w+12&&Math.abs(b-y)<e+12)||Math.hypot(a-90,b-60)<190)return 0;const z=terrain(a,b);return z>250?0:smooth(.38,.54,fbm(a*.007+5,b*.007+2))*.95+.05;},{count:3000,seed:14,near:520,far:2300,size:1.15,mixed:c.palms?.7:.42});
    for(let i=0;i<210;i++){const b=-420+chance(3,i)*900,a=shoreA(b)+(chance(i,3)-.45)*26;if(Math.abs(b-206)<34)continue;const z=terrain(a,b);if(z>5)continue;boulder(m,a,b,z,1+chance(i,8)**2*(b<-280?11:6),c.rock,i);}
    for(let i=0;i<60;i++){const q=chance(i,5)*TAU,a=-286+Math.cos(q)*186,b=-372+Math.sin(q)*62;boulder(m,a,b,terrain(a,b),5+chance(i,9)*9,c.rock,i+300);}
  });
  const stand=(a,b,w,dd,draw,yaw,more)=>{const base=Math.min(terrain(a,b),terrain(a+w*.7,b+dd*.7),terrain(a-w*.7,b+dd*.7))-.4,e=Math.abs(Math.cos(yaw))*w+Math.abs(Math.sin(yaw))*dd,f=Math.abs(Math.sin(yaw))*w+Math.abs(Math.cos(yaw))*dd;return d.put([a-e,b-f,a+e,b+f],m=>graft(m,draw,{a,b,z:base,yaw}),{...more,base});};
  stand(96,14,18,11,m=>hall(m),.16,{home:0});stand(-318,-376,20,16,lighthouse,0,{});stand(360,-96,13,13,mill,0,{live:true,mill:true});
  homes.forEach(([a,b,yaw,s],i)=>{
    const w=11.4+s%3*1.6,dd=8.8+s%2*1.2,h=s%4===0?17.4:11.4,tall=h+dd*.92,C=Math.cos(yaw),N=Math.sin(yaw),at=(x,y,...z)=>[a+x*C-y*N,b+x*N+y*C,...z];
    // The shade of a new house follows its walls, eaves and ridge.
    const foot=[[-w,-dd],[w,-dd],[w,dd],[-w,dd]],shade={foot:foot.map(q=>at(...q)),roof:[...foot.map(q=>at(...q,h/tall)),at(-w,0,1),at(w,0,1)]};
    stand(a,b,14,12,house({w,d:dd,h,seed:s,wing:s%3===0}),yaw,i<FIRST?{home:i+1}:{grow:i-FIRST+1,tall:tall+4,home:i+1,...shade});
  });
  // The pier, its crates and the well on the square.
  d.put([-196,196,-60,216],m=>{for(let i=0;i<34;i++)m.box(-62-i*3.9,206,3.4,1.8,7.4,.7,M.timber);for(let i=0;i<9;i++)for(const s of [-1,1])m.bar([-70-i*15.4,206+s*7,-9],[-70-i*15.4,206+s*7,6.4],.9,M.timber,7);for(const s of [-1,1])m.bar([-60,206+s*7.4,3.2],[-196,206+s*7.4,3.2],.5,M.timber,5);m.box(-190,206,4,3.4,3.4,.6,M.timber);});
  d.put([-190,160,-164,196],m=>{for(let i=0;i<8;i++)m.box(-177,164+i*4.2,3.3,6,1.9,.7,M.timber);for(const s of [-1,1])m.bar([-177+s*5.6,163,-9],[-177+s*5.6,163,6.2],.8,M.timber,7);});
  for(let j=0;j<14;j++){const a=-92-(j%7)*7.4,b=j<7?210.6:201.6;d.put([a-2.6,b-2.6,a+2.6,b+2.6,4],m=>{j%3===2?m.turned(a,b,4.1,[[1.7,0],[2.1,1.6],[2.1,2.8],[1.7,4.2],[0,4.2]],M.timber,{sides:12}):m.box(a,b,4.1,2.2,2.2,3.8,M.timber,{top:j%2?M.brown:wheat[0]});},{soft:true,when:j*.066+.04,feed:true,tall:0});}
  d.put([square[0]-5,square[1]+9,square[0]+5,square[1]+19],m=>{const [a,b]=[square[0],square[1]+14],z=terrain(a,b);m.turned(a,b,z,[[3.6,0],[3.6,2.8],[2.8,2.9],[2.8,1]],M.concrete,{sides:18});for(const s of [-1,1])m.bar([a+s*3,b,z+2],[a+s*3,b,z+9],.35,M.timber,5);m.prism(rect(a,b,4.4,3.4),z+8.6,z+12,shingles[0],{inset:.8});});
  // The bridge, with a rail on each side.
  d.put([206,2,262,26,2],m=>{const n=12,z0=5,at=(k,y,q=0)=>{const x=208+k/n*52;return [x,y+(k/n-.5)*-6,z0+Math.sin(k/n*Math.PI)*7+q];};for(let k=0;k<n;k++){m.quad(at(k,20),at(k+1,20),at(k+1,8),at(k,8),M.timber,{size:4,n:[0,0,1]});m.quad(at(k+1,20,-2.4),at(k,20,-2.4),at(k,20),at(k+1,20),M.brown,{size:9});m.quad(at(k,8,0),at(k+1,8,0),at(k+1,20,0),at(k,20,0),M.timber,{size:9,n:[0,0,1]});}for(const y of [8,20]){for(let k=0;k<=n;k+=2)m.bar(at(k,y),at(k,y,4),.4,M.timber,5);for(let k=0;k<n;k++)m.bar(at(k,y,4),at(k+1,y,4),.36,M.timber,5);}for(const k of [3,9])for(const y of [9,19])m.bar(at(k,y,-12),at(k,y),.9,M.concrete,7);},{});
  // Wheat, strip by strip, and scarecrows, carts and hay.
  plots.forEach(([a,b,w,e],i)=>{for(let k=0;k<5;k++)d.put([a-w+k*w*.4,b-e,a-w+(k+1)*w*.4,b+e],m=>crop(m,a-w+(k+.5)*w*.4,b,w*.2-1.4,e-3,k+i),{soft:true,when:.06+((k*5+i*3)%25)*.036,feed:true,tall:0});});
  for(const [a,b] of [[258,128],[388,126],[270,250]])d.put([a-5,b-5,a+5,b+5],m=>{const z=terrain(a,b);m.turned(a,b,z,[[4.6,0],[4.8,2.4],[3.4,5.6],[0,7.4]],wheat[1],{sides:16});m.bar([a,b,z+6],[a,b,z+10],.3,M.timber,4);});
  // The sea wall grows with resilience.
  for(let i=0;i<18;i++){const b=268+i*11.4,a=shoreA(b)+13;d.put([a-6,b-5.7,a+6,b+5.7],m=>graft(m,p=>{p.prism([[-3.6,-6.2],[3.6,-6.2],[3.6,6.2],[-3.6,6.2]],0,6.4,wallstone,{inset:.24,top:wallstone});p.box(0,0,6.4,2.9,6.2,1,M.concrete);},{a,b,z:terrain(a,b)-1.2,yaw:-Math.atan2(shoreA(b+6)-shoreA(b-6),12)}),{soft:true,when:.05+i*.052,tall:0});}
  for(let i=0;i<15;i++){const b=96-i*11.4,a=shoreA(b)+12;d.put([a-6,b-5.7,a+6,b+5.7],m=>graft(m,p=>{p.prism([[-3.6,-6.2],[3.6,-6.2],[3.6,6.2],[-3.6,6.2]],0,6.4,wallstone,{inset:.24,top:wallstone});p.box(0,0,6.4,2.9,6.2,1,M.concrete);},{a,b,z:terrain(a,b)-1.2,yaw:-Math.atan2(shoreA(b+6)-shoreA(b-6),12)}),{soft:true,when:.4+i*.04,tall:0});}
  // Lamps, trees and gardens.
  for(const [a,b] of [[62,96],[126,104],[64,40],[128,42],[14,190],[-40,214],[200,22],[270,0],[168,152],[30,262]])d.put([a-1,b-1,a+1,b+1],m=>{const z=terrain(a,b);m.bar([a,b,z],[a,b,z+11],.36,M.dark,6);m.box(a,b,z+11,1,1,1.9,M.bulb);m.prism(rect(a,b,1.5),z+12.9,z+14.4,M.dark,{inset:.8});},{lamp:true});
  const trees=[];for(let i=0;i<420&&trees.length<92;i++){const q=200*(620/200)**chance(i,61),[a,b]=cam.floor((chance(61,i)-.5)*2*(q*.76+16),q);if(land(a,b)<1.4||flow(a,b)<14||lane(a,b)<10||homes.some(([x,y])=>Math.hypot(a-x,b-y)<21)||Math.hypot(a-96,b-14)<30||Math.hypot(a-square[0],b-square[1])<42||Math.hypot(a-360,b+96)<24||plots.some(([x,y,w,e])=>Math.abs(a-x)<w+9&&Math.abs(b-y)<e+9)||trees.some(p=>Math.hypot(a-p[0],b-p[1])<11))continue;trees.push([a,b]);}
  trees.forEach(([a,b],i)=>d.put([a-6,b-6,a+6,b+6],m=>i%3===0&&!c.palms?pine(m,a,b,terrain(a,b)-.5,.95+chance(i,2)*.4,c.needles[i%3],i,0):broadleaf(m,a,b,terrain(a,b)-.5,.82+chance(i,2)*.34,c.leaves[i%3],i,0),i%4===3?{soft:true,when:.3+(i%9)*.06,tall:0,tree:true}:{tree:true}));
  if(!c.barren&&!c.light.snow)for(let i=0;i<30;i++){const a=-10+chance(i,71)*230,b=-60+chance(71,i)*400;if(lane(a,b)<8||flow(a,b)<9||land(a,b)<1)continue;d.put([a-4,b-4,a+4,b+4],m=>{for(let k=0;k<9;k++){const x=a+(chance(i,k)-.5)*8,y=b+(chance(k,i)-.5)*8,z=terrain(x,y);m.bar([x,y,z],[x,y,z+2],.12,surface('plain','#4f7a30'),3);blob(m,x,y,z+2.3,.7,.7,.5,petals[(i+k)%4],[4,6]);}},{soft:true,when:.62+i*.012,tall:0});}
  return {ground,objects:d.objects,half:840,y:0,cam,light,survey:{sun:light.dir,cell:8,fine:1500,close:[60,130,420]}};
});
const petals=['#e8536a','#f4ead8','#f2c53d','#9a6fd0'].map(c=>surface('plain',c));
const models={fishing:boat('#f0e9dc','#3f7f86'),red:boat('#f0e9dc','#b5402f'),sail:yacht(),amber:yacht('#e8b45a'),supply:boat('#e8ecec','#2f5f8a'),crane:crane('#c98a3a')};
let ripples=null,surf=null;
export function tidehaven(b,v,w,h){
  const {t,state,night,storm,frame,phase}=v,{glow,line,poly,oval,ctx,grad}=b,c=climateOf(v.pal,v.env);
  const city=raise(b,v,'island|'+c.key,design(c)),food=clamp(state.stock/100,0,1),safe=clamp(state.health/100,0,1),extra=v.env?clamp((state.people/v.start-1)*4,0,6):0;
  // The ground's height, for views that model the high ground in detail.
  city.heightAt=terrain;
  heavens(b,v,w,h,c,cam,night,()=>firmament(b,v,cam,c,night));
  const lights=o=>o.home===undefined?1:state.people===0||state.health<34&&o.home%2===1?0:1;
  const {show,sunAt,...scene}=compose(b,v,city,{night,power:lights,growth:o=>clamp(state.structures+extra-o.grow+1,0,1),keep:o=>clamp(((o.feed?food:safe)*1.05-o.when)*10,0,1),after:o=>{
    if(!o.mill)return;const [x,y]=place(city,363.4,-86.4,terrain(360,-96)+36.6),f=Math.floor(((t*(storm?.22:.09))%1)*16);actors.print('sails'+f,sails(f/16),x,y,actors.zoom(363,-86));
  }}),actors=stage(b,v,city,c,{show,sunAt},terrain);
  scene.ground();
  glitter(b,cam,ripples??=openWater(cam,terrain,{count:300,near:240,far:3400,wide:.62,seed:4}),t,night,{power:storm?1.6:1.1});
  // Waves run up the beach.
  surf??=Array.from({length:86},(_,i)=>{const q=480-i*11.6;let a=-420;for(let k=0;k<90&&terrain(a,q)<-.3;k++)a+=5;return [a,q];}).filter(([a,q])=>a>-400&&Math.abs(q-206)>10);
  if(!c.light.snow&&!city.light.flood)for(let k=0;k<3;k++){const f=(t*.09+k/3)%1,off=(1-f)*26-3;let run=[];const flush=()=>{if(run.length>2){const q=Math.sin(f*Math.PI)*(1-night*.55);line(run,alpha('#eafcff',.2*q),6+f*5);line(run,alpha('#ffffff',.5*q),1+f*1.6);}run=[];};surf.forEach(([a,q],i)=>{const n=Math.sin(q*.035+k*2)*2.6,[x,y]=place(city,a-off+n,q,0);if(hash(i>>3,k)<.2||i&&Math.abs(surf[i-1][0]-a)>30)flush();run.push([x,y]);});flush();}
  // Boats ride at the pier, and others cross the bay.
  const sway=(i,k=1)=>Math.sin(t*1.1+i*2)*.5*k*(storm?3:1);
  [['fishing',-150,226,.2],['red',-196,178,1.7],['sail',-120,186,3.1],['fishing',-214,214,1.5]].forEach(([n,a,q,s],i)=>actors.thing(n,models[n],a,q,{angle:s,z:0,lift:sway(i),r:9,shade:15,size:.92}));
  [['sail',-420,40,.05],['amber',-560,-300,-.035],['red',-330,-120,.045],['sail',-900,-700,.02],['amber',-300,330,.06],['fishing',-700,-60,-.03]].forEach(([n,a,q,s],i)=>{const k=Math.sin(t*s*.8+i*2),dir=Math.cos(t*s*.8+i*2)*s>0?0:Math.PI,x=a+k*110;if(terrain(x,q)<-4){const [X,Y]=place(city,x,q,0),z=actors.zoom(x,q);show(x,q,()=>{for(let j=1;j<8;j++)oval(X-(dir?-1:1)*j*5*z,Y+j*.5*z,(3+j*1.4)*z,(.6+j*.22)*z,alpha('#f2ffff',.24*(1-j/8)*(1-night*.5)));},{r:5});actors.thing(n,models[n],x,q,{angle:dir,z:0,lift:sway(i),r:6,size:1.05});}});
  if(frame.events.some(e=>e.effect==='aid')){const k=(1-phase)**3;actors.thing('supply',models.supply,-226-k*420,196-k*160,{angle:.35,z:0,lift:sway(3),r:10,size:1.6,shade:24});}
  // Villagers follow the lanes between home, field and pier.
  const routes=[[[-60,206],[10,176]],[[-180,206],[-74,206],4.1],[[10,176],[96,122]],[[96,120],[96,74]],[[150,30],[208,18]],[[262,8],[340,-44]],[[40,20],[18,-66]],[[96,120],[150,150]],[[204,150],[298,236]],[[290,4],[368,104]],[[374,118],[378,236]],[[24,250],[96,330]],[[72,86],[124,52]],[[96,330],[166,350]],[[14,-70],[-10,-146]]];
  const count=clamp(Math.round(21*state.people/v.start*(1-night*.55)*(storm?.5:1)),state.people>0?1:0,60);
  for(let i=0;i<count;i++){
    const [p,q,z]=routes[(i*4+Math.floor(i/15))%15],off=(i%4-1.5)*1.7,len=Math.hypot(q[0]-p[0],q[1]-p[1]),n=(i*4)%15,carry=n===8||n===9||n===10?'tool':[null,'basket',null,'crate',null][i%5],hello=carry?0:clamp(Math.sin(t*.6+i*2.3)*5-4,0,1);
    actors.walk([p[0]+off,p[1]+off],[q[0]+off,q[1]+off],i,i*4.1+t*15/len,{z,coat:['#b5523a','#4d7896','#c9a24f','#d9cfae','#6d8a5c'][i%5],hat:i%3===1,carry,wave:hello,mood:state.health});
  }
  scene.finish();
  ctx.save();
  // Smoke rises from the chimneys of lit homes.
  if(state.people>0)for(const [i,[a,q]] of homes.slice(0,5).entries())for(let k=0;k<5;k++){const f=(k/5+t*.09+i*.21)%1,[x,y]=place(city,a-4,q-2,terrain(a,q)+24+f*26),z=actors.zoom(a,q);glow(x+f*13*z+Math.sin(t+k+i)*2,y,(2.4+f*8)*z,(2+f*6)*z,alpha(night>.5?'#8a92a8':'#f1f3f4',.34*(1-f)*Math.min(1,f*6)));}
  // The lamp of the lighthouse turns.
  if(night>.08){const [x,y]=place(city,-318,-376,terrain(-318,-376)+74),q=t*.55,cs=Math.cos(q),wide=.09+.05*Math.abs(cs);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=night;glow(x,y,34,30,'#ffe9b0e0');for(const s of [1,-1]){const l=880,u=cs*s,k=.25*Math.sin(q)*s;poly([[x,y-1],[x+u*l,y+k*l*.35-l*wide*.42],[x+u*l,y+k*l*.35+l*wide*.42],[x,y+1]],grad(x,y,x+u*l+.01,y+k*l*.35,'#fff1c48c','#fff1c400'));}ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    const [X,Y]=place(city,-318,-300,0);glow(X,Y+16,90,16,alpha('#ffd98a',.25*night));}
  if(night<.75)for(let i=0;i<8;i++){const f=t*.16+i*.7,x=-190+300*Math.sin(f+i*.3),y=-110+46*Math.cos(f*1.3+i),s=2.8+hash(i,4)*2,q=Math.sin(t*4.4+i)*s*.7;line([[x-s*1.7,y-q],[x-s*.5,y-.3],[x,y+s*.24],[x+s*.5,y-.3],[x+s*1.7,y-q]],alpha('#ffffff',.92*(1-night)),1.2);}
  ctx.restore();
  if(state.health<38||v.dry)b.rect(-w,-h,2*w,2*h,alpha('#a8743a',.1));
  if(night>.02)bloom(b,night*.55);
}

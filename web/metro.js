import { mix } from './district.js';
import { carLength,carWidth,traffic } from './traffic.js';
import { S,noise,panorama,surface } from './architect.js';
import { F,M,asphalt,awnings,bench,beacon,blade,block,boat,bus,campanile,car,coach,crane,curb,earth,drum,foliage,grass,hall,hoarding,lamppost,market,materials,paving,pier,rect,sail,slab,terraces,van,viaduct,yacht,ziggurat } from './blocks.js';
import { graft } from './ruins.js';
import { bloom,compose,draughtsman,place,plan,raise,route } from './cityscape.js';
import { climateOf,lightOf } from './climate.js';
import { broadleaf,glitter,heavens,openWater,peaks,sheet,smooth,soil,water } from './landscape.js';
import { causeway,quarter,streets } from './outskirts.js';
import { firmament } from './wilds.js';
import { paces,stage } from './stage.js';
import { alpha,crossing,hash,screen } from './skyline.js';
import { clamp } from '../src/scenario.js';

// Meridian City fills its peninsula to the horizon. Transit sets the number and the
// length of the trains and how freely traffic flows. Livability brings trees and people
// outside. Construction adds towers.
const PITCH=98,EDGE=266,DECK=25,cam=panorama([452,452,218],880,-232,Math.PI/4);
const loop=route([[-147,-147],[147,-147],[147,147],[-147,147]],17);
const c=i=>(i-2)*PITCH;
// The bay lies to the right. Its shore runs along the promenade and then turns inland.
const coast=[[600,284],[-292,284],[-420,196],[-560,-40],[-900,-400],[-1500,-880],[-2600,-1880],[-6000,-5200],[-20000,-19000]];
const shoreAt=b=>{for(let i=1;i<coast.length;i++)if(b>=coast[i][0]){const [q,x]=coast[i-1],[p,y]=coast[i];return y+(x-y)*clamp((b-p)/(q-p),0,1);}return coast.at(-1)[1];};
const inland=(a,b)=>shoreAt(b)-a+(b<-300?(noise(a*.02,b*.02)-.5)*26:0);
const hills=peaks([[-141,-2263,330,760],[60,-3700,470,1000],[-1500,-3300,360,900],[-3700,-1100,520,1300],[-3000,-2500,430,1100],[-4400,-2600,640,1500],[900,-1700,190,430]],4);
const terrain=(a,b)=>{const s=inland(a,b);return hills(a,b)+(s<0?Math.max(-16,s*(b<-300?.5:4)):b<-300?Math.min(0,(s-18)*.4):0);};
const urban=(a,b)=>inland(a,b)>(b<-300?20:0)&&hills(a,b)<4&&(a+b)*.7071>-2350+300*noise(a*.003,b*.003);
const design=plan('metro',(k,season)=>{
  const d=draughtsman(),trees=[],leaf=foliage[season],pave=paving('#c2b9aa',{accent:'#a8775c'}),stone=paving('#a9a7a4',{size:5,seed:4}),dirt=earth(k.barren?k.soil:'#9a7d5c'),lawn=grass(k.grass);
  const street=asphalt(streets(-34,6),{scramble:39}),wild=soil(k,{tall:900,seed:5}),floor=surface('street','#4a4e57',{bare:k.light.snow,land:true,paint(...p){const a=p[7],b=p[8];if(urban(a,b)){street.paint(...p.slice(0,6),street,a,b);if(k.light.snow){const n=.35+.4*smooth(.4,.7,noise(a*.2,b*.2));S.r+=(.62-S.r)*n;S.g+=(.67-S.g)*n;S.b+=(.74-S.b)*n;}}else wild.paint(...p);}});floor.tone=wild.tone;
  const light={...lightOf(k,cam),lamp:[.2,.115,.055],spill:[[.34,.08,.2],[.06,.2,.32],[.34,.2,.07]]};
  // How high the city grows at a floor point. The old center and a second one rise most.
  const growth=(a,b)=>{const g=(x,y,r)=>Math.exp(-((a-x)**2+(b-y)**2)/(r*r));return 34+250*g(-520,-250,240)+210*g(-300,-620,190)+190*g(-760,120,250)+150*g(-1150,-620,330)+40*g(-300,200,260);};
  const front=[],rear=[];for(let i=-34;i<=4;i++)for(let j=-34;j<=9;j++){
    if(i>=0&&i<5&&j>=0&&j<5)continue;const a=c(i),b=c(j),far=cam.away(a,b),x=cam.x(a,b);if(far<215||Math.abs(x)>760+30000/far)continue;
    if(![[-40,-40],[40,-40],[40,40],[-40,40],[0,0]].every(([p,q])=>urban(a+p,b+q)))continue;
    const seed=Math.floor(hash(i,j)*9000);(i>=0&&j>=0?front:rear).push([a,b,far,seed,Math.min(330,growth(a,b)*(.62+.72*hash(seed,2))),hash(j,i)<.07,(i+j)%3?pave:stone]);
  }
  const ground=draughtsman().put([-9000,-9000,EDGE,EDGE],m=>{
    sheet(m,cam,terrain,floor,{near:210,wide:.92,cols:120,peaks:true});sheet(m,cam,()=>-9,water(k,(a,b)=>-9-terrain(a,b),{calm:.45,tint:k.name==='summer'||k.name==='spring'||k.name==='blossom'||k.name==='autumn'?['#0d4a68','#2f8fa4']:undefined}),{near:210,wide:.92,cols:110,skip:q=>q.every(p=>terrain(p[0],p[1])>-6)});
    for(let i=0;i<5;i++)for(let j=0;j<5;j++)if(i!==2||j!==2)curb(m,c(i),c(j),38.6,38.6,i===3&&j===3||i===4&&j===4?lawn:i===1&&j===4||i===3&&j===4?dirt:(i+j)%3?pave:stone);
    for(const [a,b,far,seed,tall,park,top] of rear){
      quarter(m,a,b,tall,seed,{far,park,pave:park?lawn:top});
      if(park&&far<1300)for(let n=0;n<14;n++)broadleaf(m,a+(hash(n,seed)-.5)*66,b+(hash(seed,n)-.5)*66,1.3,.6+hash(n,3)*.3,leaf[n%3],n,far>620?1:0);
    }
    // A stone quay carries the promenade.
    for(let b=-290;b<470;b+=19){m.quad([257,b,1.1],[288,b,1.1],[288,b+19,1.1],[257,b+19,1.1],pave,{size:16,n:[0,0,1],uv:[257,b,288,b+19]});m.quad([292,b,-14],[292,b+19,-14],[291,b+19,2.4],[291,b,2.4],M.concrete,{size:19});m.quad([288,b,2.4],[291,b,2.4],[291,b+19,2.4],[288,b+19,2.4],M.white,{size:19,n:[0,0,1]});m.quad([288,b+19,1.1],[288,b,1.1],[288,b,2.4],[288,b+19,2.4],M.concrete,{size:19});}
    graft(m,p=>causeway(p,1250,34,176),{a:-96,b:-556,z:-6,yaw:-1.13});
  });
  for(const [a,b,far,seed,tall,park] of front)d.put([a-38.7,b-38.7,a+38.7,b+38.7],m=>{const low=park||b+a>330;quarter(m,a,b,Math.min(tall,a+b>220?20:58),seed,{far,park:low,pave:low?lawn:pave});if(low)for(let n=0;n<13;n++)broadleaf(m,a+(hash(n,seed)-.5)*62,b+(hash(seed,n)-.5)*62,1.3,.56+hash(n,3)*.26,leaf[n%3],n);});
  // `put` takes the lot, the half width and depth of the footprint and a builder.
  const put=(i,j,a,b,w,dd,draw,more)=>d.put([c(i)+a-w,c(j)+b-dd,c(i)+a+w,c(j)+b+dd],m=>draw(m,c(i)+a,c(j)+b,1.3),more);
  const green=(i,j,list,when=0)=>list.forEach(([a,b,s=1],k)=>trees.push([c(i)+a,c(j)+b,1.3,s,when+k*.045]));
  // The back rows hold the tall towers.
  put(0,0,-13,-6,20,24,(m,a,b,z)=>sail(m,a,b,z,20,24,128,F.smoke));put(0,0,23,4,13,26,(m,a,b,z)=>block(m,a,b,z,13,26,74,F.graystone,{seed:3,extras:'tank'}));
  const high=[];put(1,0,0,0,32,32,(m,a,b,z)=>terraces(m,a,b,z,31,176,F.smoke,high,F.azure));
  put(2,0,-14,-4,20,20,(m,a,b,z)=>campanile(m,a,b,z,19,176,F.rust));put(2,0,21,8,14,26,(m,a,b,z)=>block(m,a,b,z,14,26,62,F.blush,{seed:4}));
  put(3,0,0,0,33,33,(m,a,b,z)=>ziggurat(m,a,b,z,32,150,F.sand,5));
  put(4,0,-10,-8,24,24,(m,a,b,z)=>slab(m,a,b,z,23,23,92,F.ivory,M.copper));put(4,0,25,14,9,20,(m,a,b,z)=>block(m,a,b,z,9,20,34,F.brick,{seed:5,extras:'tank'}));
  put(0,1,0,-6,27,27,(m,a,b,z)=>slab(m,a,b,z,25,26,150,F.clay));put(0,1,0,30,30,6,(m,a,b,z)=>block(m,a,b,z,30,6,22,F.cream,{seed:16,extras:''}));
  put(1,1,0,0,36,36,(m,a,b,z)=>beacon(m,a,b,z,1.05,146));
  put(2,1,0,-2,31,31,(m,a,b,z)=>{sail(m,a,b,z,30,30,158,F.teal);});
  put(3,1,-3,0,31,31,(m,a,b,z)=>drum(m,a,b,z,30,122,F.ivory));
  put(4,1,-14,-10,20,24,(m,a,b,z)=>block(m,a,b,z,20,24,78,F.cream,{seed:6,extras:'tank'}));put(4,1,21,6,13,28,(m,a,b,z)=>{block(m,a,b,z,13,28,46,F.clay,{seed:7});});put(4,1,-14,26,20,9,(m,a,b,z)=>block(m,a,b,z,20,9,26,F.brick,{seed:8,extras:''}));
  put(0,2,-6,-6,24,24,(m,a,b,z)=>campanile(m,a,b,z,23,158,F.umber,M.gold));put(0,2,28,-2,8,30,(m,a,b,z)=>block(m,a,b,z,8,30,40,F.sand,{seed:9}));put(0,2,-8,28,26,8,(m,a,b,z)=>block(m,a,b,z,26,8,30,F.blush,{seed:19}));
  put(1,2,0,0,32,32,(m,a,b,z)=>{block(m,a,b,z,32,32,62,F.umber,{seed:10,extras:''});sail(m,a-3,b-3,z+66,20,20,70,F.amber,M.gold);});
  put(3,2,0,-4,33,29,(m,a,b,z)=>market(m,a,b,z,32,28,21));
  put(4,2,-15,-14,19,20,(m,a,b,z)=>block(m,a,b,z,19,20,58,F.teal,{seed:11}));
  put(0,3,-14,-12,20,22,(m,a,b,z)=>block(m,a,b,z,20,22,92,F.ash,{seed:12,extras:'solar'}));put(0,3,20,-8,13,26,(m,a,b,z)=>block(m,a,b,z,13,26,54,F.rust,{seed:13,extras:'tank'}));put(0,3,-8,25,26,10,(m,a,b,z)=>block(m,a,b,z,26,10,25,F.cream,{seed:14}));
  put(1,3,-3,-5,29,29,(m,a,b,z)=>ziggurat(m,a,b,z,28,88,F.blush,4,M.copper));
  put(2,3,-4,-4,31,31,(m,a,b,z)=>hall(m,a,b,z,24,27,20));
  put(0,4,-18,-14,16,20,(m,a,b,z)=>block(m,a,b,z,16,20,50,F.brick,{seed:17,extras:'tank'}));put(0,4,17,-12,16,22,(m,a,b,z)=>block(m,a,b,z,16,22,34,F.graystone,{seed:18}));put(0,4,-4,24,30,10,(m,a,b,z)=>block(m,a,b,z,30,10,19,F.sand,{seed:20,extras:''}));
  for(let k=0;k<3;k++){put(4,3,-24+k*24,-16,11,18,(m,a,b,z)=>row(m,a,b,z,11,18,24+k%2*7,[F.brick,F.cream,F.rust][k],k));put(2,4,-24+k*24,-14,11,20,(m,a,b,z)=>row(m,a,b,z,11,20,20+(k+1)%2*8,[F.sand,F.brick,F.blush][k],k+5));}
  put(4,3,-13,20,21,12,(m,a,b,z)=>block(m,a,b,z,21,12,20,F.ash,{seed:22,extras:'solar'}));
  // New districts wait for construction.
  for(const i of [1,3])d.put([c(i)-37,c(4)-37,c(i)+37,c(4)-36.4],m=>hoarding(m,c(i),c(4),36.6,36.6,1.3),{soft:true,until:i===1?5:6,tall:0});for(const i of [1,3])d.put([c(i)-36,c(4)-36,c(i)+36,c(4)+36,1.31],m=>m.cap(rect(c(i),c(4),36.4),1.36,pave),{soft:true,from:i===1?5:6,tall:0});
  [[1,-14,24],[1,-26,6],[3,-6,26],[3,-24,24],[3,8,12],[1,10,-26],[3,27,-27],[1,-4,10]].forEach(([i,a,b],k)=>put(i,4,a,b,6,4,(m,x,y,z)=>materials(m,x,y,z,k),{soft:true,until:i===1?2:3,tall:3}));
  const rise=(i,j,a,b,w,dd,tall,step,draw)=>put(i,j,a,b,w,dd,draw,{grow:step,tall});
  rise(4,2,19,14,14,20,72,1,(m,a,b,z)=>slab(m,a,b,z,13,19,60,F.clay));rise(1,4,-12,-8,22,24,104,2,(m,a,b,z)=>sail(m,a,b,z,21,23,80,F.azure));
  rise(3,4,-14,-12,20,20,88,3,(m,a,b,z)=>drum(m,a,b,z,19,66,F.ivory,M.gold));rise(4,2,-16,22,18,12,34,4,(m,a,b,z)=>block(m,a,b,z,18,12,28,F.cream,{seed:41}));
  rise(1,4,24,4,10,28,46,5,(m,a,b,z)=>block(m,a,b,z,10,28,40,F.brick,{seed:42}));rise(3,4,20,4,12,26,56,6,(m,a,b,z)=>block(m,a,b,z,12,26,48,F.teal,{seed:43}));rise(4,4,-20,-20,14,14,64,7,(m,a,b,z)=>ziggurat(m,a,b,z,14,44,F.sand,3));
  // Signs, screens and street life.
  put(1,2,36.6,24,1,4,(m,a,b,z)=>blade(m,a,b,z+13,44,'#ff4f8b',3));put(2,1,-18,36,4,1,(m,a,b,z)=>blade(m,a,b,z+13,46,'#35d6ff',5,1));put(3,1,-28,34,4,1,(m,a,b,z)=>blade(m,a,b,z+11,30,'#ffb437',8,1));
  put(0,3,36,14,1,4,(m,a,b,z)=>blade(m,a,b,z+13,26,'#49e6a0',11));put(4,1,-34,20,1,3,(m,a,b,z)=>blade(m,a,b,z+11,18,'#ff8142',14,1));put(1,4,37,34,1,3,(m,a,b,z)=>blade(m,a,b,z+10,16,'#8f7bff',17));
  const wide=(axis,a,b,z,W,H,seed,colors)=>d.put(axis?[a-.6,b-W,a+.6,b+W,z]:[a-W,b-.6,a+W,b+.6,z],m=>m.box(a,b,z,axis?.6:W,axis?W:.6,H,M.dark),{live:true,face:(u,q)=>axis?[a+.65,b+W-u*2*W,z+q]:[a-W+u*2*W,b+.65,z+q],seed,colors,rise:H});
  wide(0,c(2)-1,c(1)+29.4,42,14.4,40,1,['#2b1a66','#e0467f','#ffd24a']);wide(1,c(1)+33.4,c(2)-1,17,22,30,2,['#0b3f6b','#1fb6c9','#c9ff6a']);wide(0,c(1),c(2)+33.4,18,20,26,0,['#5a1a4a','#ff7a3d','#fff0b8']);
  green(0,1,[[-34,36,.75],[34,36,.7]],.2);green(0,2,[[-34,36,.8],[14,37,.7]],.3);green(0,3,[[-34,36,.8],[34,34,.8],[34,22,.7]],.15);green(4,0,[[34,-34,.8],[34,36,.8],[-34,36,.7]],.2);green(4,2,[[34,-8,.75],[34,33,.8]],.3);green(3,1,[[33,33,.8],[33,-33,.7]],.35);
  green(3,3,[[-28,-26,1.1],[-10,-30],[12,-28,1.15],[29,-22],[30,2,1.1],[28,26],[8,30,1.05],[-14,28,1.1],[-31,18],[-30,-4,1.15],[2,-12,.8],[-16,6,.85]]);
  put(3,3,4,6,13,11,(m,a,b,z)=>{m.turned(a,b,z,[[14,0],[14,1.4],[12.6,1.4],[12.6,.7]],M.white,{sides:36});m.cap(Array.from({length:30},(_,i)=>[a+Math.cos(i/30*6.2832)*12.6,b+Math.sin(i/30*6.2832)*12.6]),z+.9,M.pool);m.turned(a,b,z+.9,[[3.4,0],[2,1.4],[1,1.8],[1,5],[4,6],[4.2,6.8],[0,6.2]],M.white,{sides:22});});
  green(4,4,[[24,-26,1.1],[8,-26],[30,-6,1.15],[28,14],[12,26,1.1],[-8,28],[-26,26,1.1],[-30,6],[2,6,1.2],[14,-4,.9]]);green(2,3,[[32,-24,.9],[32,-8,.85],[32,12,.9],[30,30,.95],[12,33,.8],[-10,33,.85],[-32,32,.9]],.12);
  green(4,3,[[33,20,.9],[33,33,.8],[16,33,.85]],.25);green(2,4,[[-30,22,.95],[-14,26,.85],[4,22,1],[20,27,.9],[33,20,.9]],.2);green(1,3,[[33,-28,.8],[33,-4,.85],[33,20,.8],[14,33,.8],[-14,33,.85]],.3);green(0,4,[[34,20,.8],[34,-34,.75]],.35);
  green(3,2,[[-30,32,.75],[-10,32,.8],[12,32,.75],[32,32,.8]],.35);green(4,1,[[33,-32,.7]],.4);
  trees.forEach(([a,b,z,s,when],k)=>d.put([a-7*s,b-7*s,a+7*s,b+7*s,z],m=>broadleaf(m,a,b,z,s*.56,leaf[k%3],k),{soft:true,when,tall:20*s,tree:true}));
  const posts=[];for(const i of [0,1,2,3])for(const j of [0,1,2,3,4])if((i+j)%2===0)posts.push([c(i)+36.4,c(j)-20+(i%2)*40,[1,0]],[c(j)-20+(i%2)*40,c(i)+36.4,[0,1]]);
  posts.forEach(([a,b,q])=>d.put([a-1,b-1,a+1,b+1,1.3],m=>lamppost(m,a,b,1.3,q),{soft:true,when:-1,tall:10}));
  for(const [i,j,a,b] of [[3,3,-20,-14],[3,3,20,14],[2,3,20,33],[4,4,-10,14]])put(i,j,a,b,3.6,1.2,bench,{soft:true,when:-1,tall:2});
  // Trees and lamps on the promenade, a ferry pier and boats at their moorings.
  for(let i=0;i<13;i++){const b=-270+i*41;d.put([268,b-5,278,b+5,1.1],m=>broadleaf(m,273,b,1.1,.54,leaf[i%3],i));if(i%2)d.put([283,b+19,286,b+22,1.1],m=>lamppost(m,284,b+20,1.1,[-1,0]));}
  d.put([293,18,372,58,-9],m=>{for(let i=0;i<20;i++)m.box(295+i*3.95,38,1,1.7,19,.8,M.timber);for(let i=0;i<5;i++)for(const s of [-1,1])m.bar([300+i*17,38+s*17,-14],[300+i*17,38+s*17,1],1.1,M.timber,6);block(m,322,32,1.8,17,9,13,F.cream,{seed:71,extras:'',shop:false,roof:M.copper});m.prism(rect(352,34,12,8),14,15,M.white,{top:M.glassroof});for(const x of [-10,10])for(const y of [-7,7])m.bar([352+x,34+y,2],[352+x,34+y,14],.5,M.red,5);});
  // The loop line. Decks are raised, so traffic passes beneath them.
  const part=(from,to,n)=>Array.from({length:n+1},(_,i)=>loop(from+(to-from)*i/n)),L=loop.total/4,arc=17*1.571,run=L-arc;
  for(let q=0;q<4;q++){
    const straight=part(q*L+.01,q*L+run-.01,8),bend=part(q*L+run-.01,(q+1)*L+.01,8),box=p=>{const A=p.map(x=>x[0]),B=p.map(x=>x[1]);return [Math.min(...A),Math.min(...B),Math.max(...A),Math.max(...B)];},s=box(straight),along=s[2]-s[0]>s[3]-s[1];
    d.put(along?[-136,s[1]-6,136,s[3]+6,DECK-4]:[s[0]-6,-136,s[2]+6,136,DECK-4],m=>viaduct(m,straight,DECK),{deck:true});
    const e=box(bend);const cut=(x,y)=>x<0?[x-6,-136]:[136,y+6],A=cut(e[0],e[2]),B=cut(e[1],e[3]);d.put([A[0],B[0],A[1],B[1],DECK-4],m=>viaduct(m,bend,DECK),{deck:true});
    for(let k=0;k<5;k++){const [a,b]=loop(q*L+run*(k+.5)/5);d.put([a-1.9,b-1.9,a+1.9,b+1.9],m=>pier(m,a,b,DECK,along?1:0));}
  }
  // The station straddles the front of the loop.
  for(const [a,b,w,dd] of [[0,147,34,9],[147,0,9,34]])d.put([a-w,b-dd,a+w,b+dd,DECK+15],m=>{m.prism(rect(a,b,w,dd),DECK+15,DECK+16.4,M.white,{top:M.glassroof});for(let k=-3;k<=3;k++)for(const s of [-1,1])m.bar(w>dd?[a+k*w*.31,b+s*dd*.9,DECK]:[a+s*dd*.9*(w/dd),b+k*dd*.31,DECK],w>dd?[a+k*w*.31,b+s*dd*.9,DECK+15]:[a+s*w*.9,b+k*dd*.31,DECK+15],.4,M.red,5);});
  return {ground,objects:d.objects,half:640,y:0,cam,light,survey:{sun:light.dir,cell:5,fine:1500,close:[0,0,440]}};
});
function row(m,a,b,z,w,d,h,f,seed){
  block(m,a,b,z,w-.4,d,h,f,{seed,extras:'',shop:false,roof:M.felt});m.box(a-w*.4,b+d*.3,z+h+1,1.6,1.6,6,M.brown);m.quad([a-3,b+d+3,z],[a+3,b+d+3,z],[a+3,b+d,z+3],[a-3,b+d,z+3],M.white,{size:20});awnings(m,a,b,w-.4,d,z+9.6,seed+2);
}
const models={taxi:car('#f0b429',{taxi:true}),white:car('#e6e8ea'),red:car('#c03a2b'),blue:car('#2f6f9f'),black:car('#23272e'),mint:car('#7fc4b2'),van:van('#eceae4'),bus:bus('#d9482f'),
  coach:coach('#2f9d6a'),front:coach('#2f9d6a',{front:true}),back:coach('#2f9d6a',{back:true}),boat:boat(),ferry:boat('#f3f0e6','#2c6f8f'),yacht:yacht(),crane:crane('#e2a52c')};
const roads=[[49,5,1],[49,-5,-1],[147,5,1],[147,-5,-1],[247,5,1],[247,-5,-1]].map(([r,o,dir])=>{const p=r+o,q=[[-p,-p],[p,-p],[p,p],[-p,p]];return route(dir>0?q:q.reverse(),dir>0?13:6);})
  .concat([[[54,54],[242,54],[242,142],[54,142]],[[-142,54],[-54,54],[-54,242],[-142,242]],[[54,-242],[142,-242],[142,-54],[54,-54]],[[-242,-54],[-152,-54],[-152,142],[-242,142]]].map(p=>route(p,8)));
const bay=[['ferry',334,78,Math.PI/2,1.5],['yacht',318,-64,.4,1.1],['yacht',330,-104,2.2,1.1],['boat',322,-150,1.7,1.2]];
let ripples=null;
export function metro(b,v,w,h){
  const {t,state,night,storm}=v,{glow,rect:fill,ctx}=b,pal=v.pal,k=climateOf(pal,v.env);
  const transit=clamp(state.stock/100,0,1),calm=clamp(state.health/100,0,1),power=v.dry?.12:1;
  const season=k.light.snow?'bare':k.leafy||(pal.autumn?'autumn':k.name==='blossom'?'blossom':k.oria?'night':'green'),city=raise(b,v,'metro|'+k.key,design(k,season));
  // The ground's height, for views that model the high ground in detail.
  city.heightAt=terrain;
  heavens(b,v,w,h,k,cam,night,()=>firmament(b,v,cam,k,night));
  const life={night,power:power*(.82+.18*calm),keep:o=>o.until?clamp((o.until-.7-state.structures)*4,0,1):o.from?clamp((state.structures-o.from+.7)*4,0,1):o.when<0?1:clamp((calm*1.05-o.when)*9,0,1),growth:o=>clamp(state.structures-o.grow+1,0,1),
    after:(o,k)=>{if(o.grow&&k<1){const a=o.area[2]-5,q=o.area[1]+5,[x,y]=place(city,a,q,1.3+o.tall*k*.62);actors.print('crane',models.crane,x,y,actors.zoom(a,q),{angle:Math.sin(t*.14+o.grow)*1.3+2.4,turns:48});}
      if(o.face&&power>.2){screen(b,(u,q)=>place(city,...o.face(u,q)),.03,.97,1.4,o.rise-1.4,t,o.seed,o.colors);}}};
  const scene=compose(b,v,city,life),{show,sunAt}=scene,actors=stage(b,v,city,k,{show,sunAt},()=>1.3);
  city.landAt=terrain;scene.ground();
  glitter(b,cam,ripples??=openWater(cam,(a,q)=>terrain(a,q)+9,{count:260,near:260,far:4200,wide:.7,seed:8}),t,night,{power:storm?1.6:1.1});
  // Ferries and yachts ride in the bay.
  const sway=i=>Math.sin(t*1.1+i*2)*.5*(storm?3:1);
  bay.forEach(([n,a,q,dir,size],i)=>actors.thing(n,models[n],a,q,{angle:dir,z:-9,lift:sway(i),r:9,size,shade:14}));
  for(let i=0;i<7;i++){const n=['ferry','yacht','boat'][i%3],s=.02+.008*(i%4),f=t*s+i*2.2,q=[-420,-640,-900,-240,-1300,-520,-1900][i],a=shoreAt(q)+[130,230,330,120,420,420,640][i]+Math.sin(f)*110,dir=Math.cos(f)>0?0:Math.PI;if(inland(a,q)>-24)continue;const z=actors.zoom(a,q);show(a,q,()=>{for(let j=1;j<9;j++){const [X,Y]=place(city,a-(dir?-1:1)*j*6,q,-9);b.oval(X,Y,(4+j*1.6)*z,(.8+j*.3)*z,alpha('#eafcff',.24*(1-j/9)*(1-night*.6)));}},{r:5,z:-9});actors.thing(n,models[n],a,q,{angle:dir,z:-9,lift:sway(i),r:6,size:1.5});}
  // Trains pull in, wait and move on. More transit brings longer and more frequent trains.
  const trains=v.dry||transit<.06?0:1+Math.round(transit*2),length=2+Math.round(transit*3),stops=4,leg=loop.total/stops;
  for(let n=0;n<trains;n++){
    const u=t/13+n*stops/Math.max(1,trains),f=clamp((u%1)/.76,0,1),head=(Math.floor(u)+f*f*(3-2*f))*leg+leg*.43;
    for(let q=0;q<length;q++){
      const [a,c0,dir]=loop(head-q*30.4),kind=q===0?'front':q===length-1?'back':'coach';
      actors.thing(kind,models[kind],a,c0,{angle:dir,turns:64,z:DECK+.4,r:2});
    }
  }
  // Traffic thickens and slows down when transit fails.
  const kinds=['taxi','white','black','taxi','blue','van','red','white','mint','taxi','black','bus'],flow=(.3+.7*transit)*(storm?.6:1),count=city.light.flood?0:Math.round(64-24*transit);
  const fleet=Array.from({length:count},(_,i)=>{const path=roads[i%roads.length],n=Math.floor(i/roads.length),per=Math.ceil(count/roads.length),kind=kinds[(i*5+n)%12];return {path,kind,at:path.total*(n/per+hash(i,4)*.6/per),speed:(15+i%roads.length%3*3)*flow,len:carLength(kind),width:carWidth(kind)};}),moving=traffic('metro|'+count+'|'+flow.toFixed(3),fleet,t);
  for(let i=0;i<count;i++){
    const {a,b:q,heading:dir}=moving[i],kind=fleet[i].kind;
    if(cam.away(a,q)<215)continue;actors.thing(kind,models[kind],a,q,{angle:dir,turns:48,z:0,shade:9,r:3});if(night>.3){const A=a+Math.cos(dir)*13,B=q+Math.sin(dir)*13,z=actors.zoom(A,B),[X,Z]=place(city,A,B);show(a,q,()=>{ctx.save();ctx.globalCompositeOperation='lighter';glow(X,Z,13*z,5*z,alpha('#ffdf9a',.3*night));ctx.restore();},{r:2.9});}
  }
  // The scramble crossing. Twelve groups set off together from each corner.
  const TALL=9.6,lively=clamp(state.people/v.start,0,1.8)*(1-.35*night)*(storm?.35:1),routes=[];
  for(let g=0;g<12;g++){const l=[[-30,-30,30,30],[30,-30,-30,30],[-31,24,31,24],[24,-31,24,31]][g%4],o=(Math.floor(g/4)-1)*10;routes.push([l[0]+(g%4===3?o:0),l[1]+(g%4===2?o:0),l[2]+(g%4===3?o:0),l[3]+(g%4===2?o:0)]);}
  crossing(routes,t).forEach((g,i)=>{
    const members=Math.round(lively*(i%3?4:5)),[x0,y0,x1,y1]=routes[i],long=Math.hypot(x1-x0,(y1-y0)/.49)/Math.hypot(x1-x0,y1-y0);
    for(let m=0;m<members;m++)actors.person(g.x+(hash(i,m*3.7)-.5)*18,g.y+(hash(m*5.3,i+5)-.5)*18,i,{tall:TALL,z:.1,outfit:'street',mood:state.health,coat:['#3b4a63','#b9524a','#d8c7a4','#4c7d78','#e7e3da','#6b5a8c'][i%6],heading:actors.facing(g.dx,g.dy),phase:paces(g.travel/long,TALL)+i*.13,pace:g.pace,carry:[null,null,'phone',null,'laptop','mug'][i%6],share:'cross'+i});
  });
  for(let i=0;i<clamp(Math.round(17*lively),0,30);i++){
    const [I,J]=[[2,3],[3,3],[3,2],[1,3],[4,4],[2,4],[3,4],[4,3],[1,4],[2,1],[1,2]][i%11],e=36.6,front=i%2,x=c(I),y=c(J),quay=i%6===5;
    actors.walk(quay?[280,-220+i*9]:front?[x-e,y+e]:[x+e,y-e],quay?[280,-140+i*9]:front?[x+e*.9,y+e]:[x+e,y+e*.9],i+3,t*(.15+.02*(i%3))+i*1.7,{tall:TALL,z:1.3,outfit:'street',mood:state.health,carry:[null,'phone','mug',null][i%4]});
  }
  scene.finish();
  if(night>.02)bloom(b,night*.55*life.power);
  if(calm<.42)fill(-w,-h,2*w,2*h,alpha(mix('#8d7f74','#2a2433',night),.34*(1-calm/.42)));
}

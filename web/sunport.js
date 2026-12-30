import { mix } from './district.js';
import { carLength,carWidth,traffic } from './traffic.js';
import { TAU } from './art.js';
import { chance,noise,panorama,surface } from './architect.js';
import { F,M,array,asphalt,bench,biodome,block,boat,bus,car,chimney,containers,crane,curb,dish,drum,foliage,grass,hoarding,lamppost,mast,materials,palm,paving,rotor,sail,sawtooth,silo,slab,terraces,van,vault,villa,yacht } from './blocks.js';
import { bloom,compose,draughtsman,place,plan,raise,route } from './cityscape.js';
import { climateOf,lightOf } from './climate.js';
import { boulder,broadleaf,fbm,glitter,heavens,openWater,peaks,sheet,smooth,soil,water } from './landscape.js';
import { quarter,streets } from './outskirts.js';
import { firmament } from './wilds.js';
import { stage } from './stage.js';
import { alpha,hash } from './skyline.js';
import { clamp } from '../src/scenario.js';

// Sunport is laid out in nine districts, and a scenario chooses what each one is for.
// It lies between a beach and green hills, where villas and wind turbines stand.
const PITCH=144,HALF=60,c=i=>(i%3-1)*PITCH,r=i=>(Math.floor(i/3)-1)*PITCH,cam=panorama([446,446,214],880,-228,Math.PI/4);
const coast=[[3000,292],[-300,292],[-520,196],[-900,-120],[-1700,-780],[-3000,-2100],[-20000,-18600]];
const shoreAt=a=>{for(let i=1;i<coast.length;i++)if(a>=coast[i][0]){const [q,x]=coast[i-1],[p,y]=coast[i];return y+(x-y)*clamp((a-p)/(q-p),0,1);}return coast.at(-1)[1];};
const inland=(a,b)=>shoreAt(a)-b+Math.sin(a*.021)*7+(noise(a*.02,b*.02)-.5)*(a<-300?34:12);
const heights=peaks([[-1500,-2400,470,900],[-500,-3000,560,1000],[400,-1500,300,560],[900,-2600,520,900],[-3400,-2900,520,1200],[-620,-1500,260,520],[1200,-900,260,460],[-2600,-900,330,620]],9),built=(a,b)=>Math.max(-a-520,a-360,-b-520,b-262);
const terrain=(a,b)=>{const s=inland(a,b),out=smooth(0,260,built(a,b));return (s<34?(s-34)*.19:0)+Math.max(-12,Math.min(0,s*.4))+(s>34?smooth(34,240,s)*out*(18+80*fbm(a*.0042+3,b*.0042))+heights(a,b)*smooth(20,300,s):0);};
const white=surface('stone','#efe6d6',{trim:'#ffffff',lit:.45,arched:true}),warmth=[F.cream,white,F.sand,F.blush],shedding=surface('shed','#d3d0c6',{windows:false}),teal=surface('shed','#3f8a8c',{windows:false}),cross=surface('glow','#2fd6a0',{glow:1.2}),pad=surface('plain','#5d6670'),mark=surface('plain','#f3efe4');
// Every district draws into a lot of 120 floor units. `put` takes an offset, the half
// width and depth of a footprint and a builder. `green` plants trees.
const districts={
  tower(put,green,k){
    put(-26,-22,26,28,(m,a,b,z)=>sail(m,a,b,z,24,26,134,k%2?F.azure:F.teal));put(28,-30,18,20,(m,a,b,z)=>terraces(m,a,b,z,17,96,F.amber,null,F.teal));
    put(-30,34,22,16,(m,a,b,z)=>drum(m,a,b,z,15,44,F.ivory));green([[4,44,1],[52,8,.9,1],[52,-2,.8],[-54,14,.8,1],[2,18,.9,1],[14,52,.8]]);
  },
  solar(put,green){
    for(let i=0;i<6;i++)put(-32+(i%3)*28,-34+Math.floor(i/3)*30,12.4,10,(m,a,b,z)=>array(m,a,b,z,12,9,8));
    put(47,-26,7,22,(m,a,b,z)=>{for(let i=0;i<4;i++){m.box(a,b-16+i*10.6,z,5,3.8,9,M.white);m.box(a+5.1,b-16+i*10.6,z+2,.15,2.4,5,surface('glow','#59ffc1',{glow:1.1}));}});
    put(-34,36,16,12,(m,a,b,z)=>{block(m,a,b,z,16,11,17,white,{seed:3,extras:'solar',shop:false});});
    for(const [a,b] of [[-2,34],[50,20]])put(a,b,4,4,(m,x,y,z)=>mast(m,x,y,z),{mill:[a,b],live:true});green([[12,50,.8],[-54,52,.8,1],[-8,52,.8,1]]);
  },
  park(put,green){
    put(4,2,24,18,(m,a,b,z)=>{const p=Array.from({length:40},(_,i)=>{const q=i/40*TAU,k=1+.13*Math.sin(q*3)+.07*Math.cos(q*5);return [a+Math.cos(q)*22*k,b+Math.sin(q)*15*k];});m.ledge(p,z-.6,[[1.8,0],[1.8,1.1],[0,1.3],[0,.8]],M.white);m.cap(p,z+.1,M.pool);});
    put(-38,-36,12,12,(m,a,b,z)=>{m.turned(a,b,z,[[12,0],[12,1.4],[11,1.8]],M.white,{sides:8});for(let i=0;i<8;i++){const q=(i+.5)/8*TAU;m.bar([a+Math.cos(q)*9.4,b+Math.sin(q)*9.4,z+1.4],[a+Math.cos(q)*9.4,b+Math.sin(q)*9.4,z+12],.55,M.white,6);}m.turned(a,b,z+12,[[11.6,0],[11.6,1],[6,5.4],[2,8],[0,11]],M.copper,{sides:16});});
    green([[-10,-42,1.15],[14,-44,1.1],[36,-40,1.2],[48,-18,1.1],[50,8,1],[44,34,1.15],[22,46,1.1],[-4,48,1],[-30,44,1.15],[-48,22,1.1],[-50,-6,1],[-30,2,.9],[-32,24,.95],[34,-22,.9],[34,20,.85],[8,28,.8],[-14,-22,.85],[52,50,.9,1],[-52,50,.9,1]],-.4);
    for(const [a,b] of [[-26,-14],[30,2],[2,24]])put(a,b,3.6,1.2,bench,{soft:true,when:-1,tall:2});
  },
  factory(put,green){
    put(-14,-24,36,26,(m,a,b,z)=>sawtooth(m,a,b,z,35,25,24));for(const a of [-36,-18])put(a,20,6,6,(m,x,y,z)=>chimney(m,x,y,z,5,66),{smoke:[a,20],live:true});
    for(let i=0;i<3;i++)put(38,-40+i*17,7.6,7.6,(m,a,b,z)=>silo(m,a,b,z,7,26+i%2*7,i%2?M.steel:M.white));put(-44,44,12,9,(m,a,b,z)=>containers(m,a,b-5,z,5));put(-6,40,14,10,(m,a,b,z)=>block(m,a,b,z,14,10,16,F.ash,{seed:9,shop:false}));green([[52,16,.8,1],[18,52,.8]]);
  },
  depot(put,green,k){
    put(-26,-32,28,15,(m,a,b,z)=>vault(m,a,b,z,28,15,22,shedding));put(-26,2,28,15,(m,a,b,z)=>vault(m,a,b,z,28,15,22,teal));
    for(let i=0;i<3;i++)put(28,-42+i*22,8,10,(m,a,b,z)=>containers(m,a,b-5.6,z,i*3+k+1),{store:i*.22});for(let i=0;i<2;i++)put(-38+i*24,40,9,10,(m,a,b,z)=>containers(m,a,b-5.6,z,i*5+11),{store:.35+i*.3});green([[52,-44,.8,1],[52,-8,.75]]);
  },
  housing(put,green,k){
    const list=[[-40,-40,13,12,24],[-10,-42,12,11,19],[20,-40,13,12,28],[46,-38,9,12,18],[-42,-8,11,13,18],[-14,-6,12,12,34],[18,-8,12,11,20],[46,-6,10,12,24],[-40,26,13,11,28],[-10,28,11,12,18]];
    list.forEach(([a,b,w,d,h],i)=>put(a,b,w+2,d+3,(m,x,y,z)=>villa(m,x,y,z,w-.6,d-.6,h,warmth[(i+k)%4],i+k)));
    green([[-26,-22,.75],[4,-22,.7],[34,-22,.8],[-26,44,.95],[0,48,.9],[-52,48,.9,1],[54,14,.8,1],[2,10,.7],[34,8,.7]]);
  },
  lab(put,green){
    put(-22,-24,26,26,(m,a,b,z)=>biodome(m,a,b,z,24));put(30,-36,18,14,(m,a,b,z)=>{block(m,a,b,z,18,14,30,F.ivory,{seed:14,extras:''});dish(m,a-5,b,z+34,7);});put(-36,30,15,15,(m,a,b,z)=>biodome(m,a,b,z,13));put(2,34,14,12,(m,a,b,z)=>block(m,a,b,z,14,12,22,F.teal,{seed:15}));
    green([[24,-10,.8],[40,-12,.75],[52,-52,.8,1],[-54,8,.8,1],[-14,52,.85],[52,10,.7]]);
  },
  clinic(put,green){
    put(-22,-26,28,20,(m,a,b,z)=>{block(m,a,b,z,28,20,52,F.ivory,{seed:16,extras:''});m.turned(a,b,z+53,[[13,0],[13,1.2],[0,1.2]],pad,{sides:28});for(const y of [-3.6,3.6])m.box(a+0,b+y,z+54.2,4.6,.9,.12,mark);m.box(a,b,z+54.2,.9,3,.12,mark);
      for(const [x,y,s] of [[a+28.5,b,0],[a+8,b+20.5,1]]){const g=(p,q,P,Q)=>m.box(x+(s?p:0),y+(s?0:p),z+38+q,s?P:.5,s?.5:P,Q,cross);g(0,-6,1.9,12);g(0,-1.9,6,3.8);}});
    put(28,-20,18,26,(m,a,b,z)=>block(m,a,b,z,18,26,26,white,{seed:17,extras:'solar'}));put(-34,26,16,14,(m,a,b,z)=>block(m,a,b,z,16,14,20,white,{seed:18,extras:'solar'}));green([[-6,14,.9],[8,22,.85],[-6,46,1],[-50,50,.9,1],[52,18,.85,1],[8,48,.9]]);
  }
};
const additions=[(m,a,b,z)=>slab(m,a,b,z,13,15,52,F.clay),(m,a,b,z)=>terraces(m,a,b,z,15,74,F.smoke,null,F.azure),(m,a,b,z)=>drum(m,a,b,z,14,56,F.ivory,M.gold),(m,a,b,z)=>block(m,a,b,z,15,15,44,F.blush,{seed:31}),(m,a,b,z)=>sail(m,a,b,z,14,16,62,F.teal,M.gold),(m,a,b,z)=>block(m,a,b,z,15,15,36,F.brick,{seed:33,extras:'tank'})];
const design=plan('sunport',(zones,k,season)=>{
  const d=draughtsman(),leaf=foliage[season],pave=paving('#d3c6ae',{accent:'#c08a63'}),lawn=grass(k.grass),street=asphalt(streets(-4,1,144,72),{width:11,tone:'#565a62',lampEvery:36}),light={...lightOf(k,cam),lamp:[.18,.1,.05],spill:[[.2,.09,.05],[.05,.16,.16],[.2,.12,.05]]};
  const beach=surface('plain',k.sand),wild=soil(k,{tall:900,seed:3,mark(a,b,z,near,to){const s=inland(a,b);if(s<46&&z<9)to(beach.wall,smooth(46,34,s+(noise(a*.12,b*.12)-.5)*9));}}),floor=surface('street','#565a62',{bare:k.light.snow,land:true,paint(...p){const a=p[7],b=p[8];built(a,b)<0&&b<234?street.paint(...p.slice(0,6),street,a,b):wild.paint(...p);}});floor.tone=wild.tone;
  const soft=['park','housing','clinic','lab'],front=[],rear=[];
  for(let i=-3;i<=2;i++)for(let j=-3;j<=1;j++)if(Math.abs(i)>1||Math.abs(j)>1){const a=i*PITCH,b=j*PITCH,far=cam.away(a,b);if(far<235||Math.abs(cam.x(a,b))>820)continue;(i>=-1&&j>=-1?front:rear).push([a,b,far,Math.floor(hash(i+5,j+9)*900),i>1?22:j===1&&i<-1?74:[34,52,28,60][Math.floor(hash(j+3,i+4)*4)],hash(i,j)<.22]);}
  const garden=(m,a,b,seed,n=16,far=0)=>{for(let q=0;q<n;q++){const x=a+(hash(q,seed)-.5)*104,y=b+(hash(seed,q)-.5)*104;q%3===0&&k.palms?palm(m,x,y,1.3,1.05+hash(q,1)*.3,q+seed):broadleaf(m,x,y,1.3,.62+hash(q,3)*.3,leaf[q%3],q+seed,far>620?1:0);}};
  const ground=draughtsman().put([-9000,-9000,236,236],m=>{
    sheet(m,cam,terrain,floor,{near:210,wide:.92,cols:128,peaks:true});sheet(m,cam,()=>-5.4,water(k,(a,b)=>-5.4-terrain(a,b),{calm:.5}),{near:210,wide:.92,cols:120,skip:q=>q.every(p=>terrain(p[0],p[1])>-3.4)});
    for(const [a,b,far,seed,tall,park] of rear){quarter(m,a,b,tall,seed,{far,half:60,park,pave:park?lawn:pave,walls:sunny,roofs:tops});if(park)garden(m,a,b,seed,22,far);}
    // Villas climb the hills, and turbines and solar fields use the open slopes.
    let homes=0;for(let i=0;i<2600&&homes<150;i++){const q=760*(2500/760)**chance(i,61),[a,b]=cam.floor((chance(61,i)-.5)*2*(q*.76+20),q),z=terrain(a,b);if(inland(a,b)<60||built(a,b)<30||z<6||z>170||fbm(a*.006,b*.006+3)<.45)continue;const w=9+chance(i,2)*6;m.prism([[a-w-2,b-w-2],[a+w+2,b-w-2],[a+w+2,b+w+2],[a-w-2,b+w+2]],z-14,z+1,M.white);villa(m,a,b,z+1,w,w*.8,12+chance(2,i)*9,warmth[i%4],i);homes++;}
    for(let i=0,n=0;i<3000&&n<620;i++){const q=720*(2300/720)**chance(i,71),[a,b]=cam.floor((chance(71,i)-.5)*2*(q*.8+20),q),z=terrain(a,b);if(inland(a,b)<52||built(a,b)<18||z>230||fbm(a*.007+9,b*.007)<.44)continue;n++;q<1000&&k.palms&&i%4===0?palm(m,a,b,z-.5,1.3,i):broadleaf(m,a,b,z-.5,q<1000?.9:1.2,leaf[i%3],i,q<1150?1:2);}
    for(let i=0;i<54;i++){const a=-880+(i%9)*34+Math.floor(i/9)*12,b=-690+Math.floor(i/9)*40,z=terrain(a,b);if(built(a,b)>10&&inland(a,b)>60)array(m,a,b,z+1,15,11,10);}
    for(const [a,b] of mills)mast(m,a,b,terrain(a,b)-3,105);for(const [a,b] of shoals)mast(m,a,b,-12,100);
    for(let i=0;i<60;i++){const a=-300-chance(i,3)*700,b=shoreAt(a)+(chance(3,i)-.6)*30;boulder(m,a,b,terrain(a,b),1.4+chance(i,4)**2*7,k.rock,i);}
    zones.forEach((zone,i)=>curb(m,c(i),r(i),HALF,HALF,soft.includes(zone)?lawn:pave));
    // Paths cross the lawns.
    zones.forEach((zone,i)=>{if(!soft.includes(zone))return;for(const o of [-1,1]){m.quad([c(i)-55,r(i)+o*8+4,1.36],[c(i)+55,r(i)+o*8+4,1.36],[c(i)+55,r(i)+o*8,1.36],[c(i)-55,r(i)+o*8,1.36],pave,{size:14,n:[0,0,1]});}});});
  for(const [a,b,far,seed,tall] of front)d.put([a-60.2,b-60.2,a+60.2,b+60.2],m=>{const low=a+b>150;quarter(m,a,b,low?16:tall,seed,{far,half:60,park:low,pave:low?lawn:pave,walls:sunny,roofs:tops});if(low)garden(m,a,b,seed,20);});
  // The beach: palms, parasols, a boardwalk and the marina.
  d.put([-330,234,430,242,0],m=>{for(let a=-330;a<430;a+=20)m.quad([a,242,1],[a,234,1],[a+20,234,1],[a+20,242,1],planks,{size:12,n:[0,0,1],uv:[a,0,a+20,8]});});
  for(let i=0;i<17;i++){const a=-300+i*41+hash(i,1)*14,b=249+hash(i,2)*7;d.put([a-6,b-6,a+6,b+6],m=>k.palms||k.name==='arid'||season==='green'?palm(m,a,b,terrain(a,b)-.3,1.15+hash(i,3)*.35,i):broadleaf(m,a,b,terrain(a,b)-.3,.62,leaf[i%3],i),{tree:true});}
  if(!k.barren&&!k.light.snow)for(let i=0;i<30;i++){const a=-290+chance(i,81)*600,b=258+chance(81,i)*13;if(Math.abs(a-40)<16||Math.abs(a+120)<16)continue;d.put([a-3,b-3,a+3,b+3],m=>{const z=terrain(a,b),t=gay[i%5];m.bar([a,b,z],[a,b,z+6.4],.18,M.white,4);m.turned(a,b,z+5.2,[[3.5,0],[2,1.1],[0,1.7]],t,{sides:10,flat:true});m.quad([a+3.6,b+3.4,z+.2],[a+1.8,b+3.4,z+.2],[a+1.8,b-.6,z+.3],[a+3.6,b-.6,z+.3],gay[(i+2)%5],{n:[0,0,1]});},{soft:true,when:.1+i*.02,tall:0});}
  for(const a of [40,-120])d.put([a-24,258,a+24,372,-6],m=>{for(let i=0;i<28;i++)m.box(a,262+i*3.95,1,4,1.75,.7,M.timber);for(let q=0;q<4;q++)for(const s of [-1,1]){m.box(a+s*13,292+q*22,.4,9.4,1.5,.7,M.timber);}for(let i=0;i<9;i++)for(const s of [-1,1])m.bar([a+s*3.4,264+i*13,-12],[a+s*3.4,264+i*13,2.4],.6,M.white,6);});
  zones.forEach((zone,i)=>{
    const put=(a,b,w,dd,draw,more)=>d.put([c(i)+a-w,r(i)+b-dd,c(i)+a+w,r(i)+b+dd,1.3],m=>draw(m,c(i)+a,r(i)+b,1.3),{zone:i,...more});
    const green=(list,from=0)=>list.forEach(([a,b,s,tall],k)=>{
      if(zone!=='park'&&Math.abs(a-34)<22&&Math.abs(b-34)<22)return;
      const t=tall&&season!=='bare';put(a,b,6*s,6*s,(m,x,y,z)=>t?palm(m,x,y,z,s*1.15,k+i):broadleaf(m,x,y,z,s*.6,leaf[(k+i)%3],k+i),{soft:true,when:from+k*.05,tall:18*s,tree:true});
    });
    districts[zone](put,green,i);
    if(i>0&&zone!=='park'){
      put(36,36,17,17,additions[i%6],{grow:i,tall:[66,78,70,50,84,42][i%6]});
      put(36,36,19,19,(m,a,b,z)=>hoarding(m,a,b,18.6,18.6,z),{soft:true,until:i,tall:0});put(28,40,7,4,(m,a,b,z)=>materials(m,a,b,z,i),{soft:true,until:i,tall:0});
    }
    if(i%2===0)for(const [a,b,q] of [[HALF-2.4,-30,[1,0]],[-24,HALF-2.4,[0,1]]])put(a,b,1,1,(m,x,y,z)=>lamppost(m,x,y,z,q),{soft:true,when:-1,tall:9});
  });
  return {ground,objects:d.objects,half:640,y:0,cam,light,survey:{sun:light.dir,cell:5,fine:1500,close:[0,0,440]}};
});
const sunny=[F.cream,white,F.blush,F.sand,F.ivory,white],tops=[M.white,M.terracotta,M.gravel,M.lawn],planks=surface('plain','#b98f62',{grain:.35}),gay=['#e8503f','#f3ead6','#f2b632','#2f9a94','#e88aa0'].map(q=>surface('plain',q));
const mills=[[-420,-900],[-180,-980],[80,-900],[330,-820],[-760,-760],[560,-560]],shoals=[[-900,260],[-1180,120],[-1460,-60],[-1500,420],[-1900,150]];
const models={white:car('#eef0ef'),sun:car('#f2b632'),coral:car('#e8694a'),sea:car('#4fa9a6'),sand:car('#d8c39a'),van:van('#f3efe6'),bus:bus('#2f9a94'),yacht:yacht(),coral2:yacht('#f3a27d'),ferry:boat('#f6f3ea','#e07a4a'),crane:crane('#e2a52c')};
const roads=[[72,5.4,1],[72,-5.4,-1],[216,5.4,1],[216,-5.4,-1]].map(([q,o,dir])=>{const p=q+o,l=[[-p,-p],[p,-p],[p,p],[-p,p]];return route(dir>0?l:l.reverse(),dir>0?13:7);}).concat([[[77,-66],[210,-66],[210,66],[77,66]],[[-66,77],[66,77],[66,210],[-66,210]]].map(p=>route(p.reverse(),8)));
let ripples=null;
export function sunport(b,v,w,h){
  const {t,state,night,run,pal}=v,{oval,glow,line,ctx}=b,zones=run.spec.design.zones;
  const supplied=state.stock>28&&!v.dry,power=supplied?1:.14,health=clamp(state.health/100,0,1);
  const k=climateOf(pal,v.env),season=k.light.snow?'bare':k.leafy||(pal.autumn?'autumn':k.name==='blossom'?'blossom':k.oria?'night':'green'),city=raise(b,v,'city|'+k.key+'|'+zones.join(),design(zones,k,season));
  // The ground's height, for views that model the high ground in detail.
  city.heightAt=terrain;
  heavens(b,v,w,h,k,cam,night,()=>firmament(b,v,cam,k,night));
  const {show,sunAt,...scene}=compose(b,v,city,{night,power,growth:o=>clamp(state.structures-o.grow+1,0,1),
    keep:o=>o.until?clamp((o.until-.5-state.structures)*4,0,1):o.when<0?1:clamp((health*1.1-o.when*.8)*8,0,1),
    after:(o,k)=>{
      if(o.zone===undefined)return;const [a,q]=[c(o.zone),r(o.zone)];
      if(o.grow&&k<1){const [x,y]=place(city,a+50,q+22,1.3+o.tall*k*.62);actors.print('crane',models.crane,x,y,actors.zoom(a+50,q+22),{angle:Math.sin(t*.14+o.grow)*1.3+2.4,turns:48});}
      if(o.mill)spin(a+o.mill[0]+5.6,q+o.mill[1],64,1,o.zone);
      if(o.smoke&&supplied)for(let n=0;n<7;n++){const f=(n/7+t*.11)%1,[x,y]=place(city,a+o.smoke[0],q+o.smoke[1],69),z=actors.zoom(a,q);glow(x+(f*40+Math.sin(t+n)*3)*z,y-f*52*z,(7+f*18)*z,(6+f*13)*z,alpha(mix('#ffffff','#5a648c',night),.62*(1-f)*Math.min(1,f*7)));}
    }});
  const actors=stage(b,v,city,k,{show,sunAt},terrain),spin=(a,q,z,size,n)=>{const [x,y]=place(city,a,q,z),f=Math.floor((((t*(v.storm?.5:.22)+n*.3)*3)%1)*16);if(Math.abs(cam.x(a,q))<w+60)actors.print('rotor'+f,rotor(f/16),x,y,actors.zoom(a,q)*size);};
  scene.ground();
  mills.forEach(([a,q],i)=>spin(a+5.6,q,terrain(a,q)+103,1.5,i));shoals.forEach(([a,q],i)=>spin(a+5.6,q,89,1.5,i+3));
  glitter(b,cam,ripples??=openWater(cam,(a,q)=>terrain(a,q)+5.4,{count:260,near:260,far:4200,wide:.7,seed:5}),t,night,{power:v.storm?1.6:1.2});
  // Waves run up the beach, and boats lie in the marina or cross the bay.
  if(!k.light.snow&&!city.light.flood)for(let j=0;j<3;j++){const f=(t*.09+j/3)%1,run=[];for(let a=-320;a<440;a+=15){let q=278;while(terrain(a,q)>-5.4&&q<330)q+=2;const [x,y]=place(city,a,q+(1-f)*24-3+Math.sin(a*.05+j*2)*2,-5.2);if(cam.away(a,q)>200)run.push([x,y]);}const p=Math.sin(f*Math.PI)*(1-night*.55);line(run,alpha('#eafcff',.2*p),6+f*5);line(run,alpha('#ffffff',.5*p),1+f*1.6);}
  const sway=i=>Math.sin(t*1.1+i*2)*.5*(v.storm?3:1);
  for(let i=0;i<14;i++){const p=[40,-120][i%2],side=i%4<2?1:-1,q=303+Math.floor(i/4)*22;if(q>372)continue;actors.thing(['yacht','coral2','ferry'][i%3],models[['yacht','coral2','ferry'][i%3]],p+side*13,q,{angle:side>0?Math.PI:0,turns:16,z:-5.4,lift:sway(i),r:3,size:.92,shade:11});}
  for(let i=0;i<8;i++){const n=['yacht','ferry','coral2'][i%3],f=t*(.02+.008*(i%4))+i*2.2,a=[-420,-640,-900,-240,-1300,60,-1900,-1100][i]+Math.sin(f)*120,q=shoreAt(a)+[110,190,300,150,420,170,640,120][i],dir=Math.cos(f)>0?0:Math.PI;if(inland(a,q)>-34||cam.away(a,q)<230)continue;show(a,q,()=>{for(let j=1;j<9;j++){const [X,Y]=place(city,a-(dir?-1:1)*j*6,q,-5.4),z=actors.zoom(a,q);oval(X,Y,(4+j*1.6)*z,(.8+j*.3)*z,alpha('#eafcff',.26*(1-j/9)*(1-night*.6)));}},{r:5,z:-5.4});actors.thing(n,models[n],a,q,{angle:dir,z:-5.4,lift:sway(i),r:6,size:1.5});}
  const kinds=['white','sun','coral','sea','van','sand','white','bus'],count=city.light.flood?0:clamp(Math.round(22*state.people/v.start),0,44);
  // Cars keep their distance: they queue behind slower ones and give way where roads meet.
  const fleet=Array.from({length:count},(_,i)=>{const path=roads[i%6],n=Math.floor(i/6),per=Math.ceil(count/6),kind=kinds[(i*3+n)%8];return {path,kind,at:path.total*(n/per+hash(i,4)*.6/per),speed:(13+i%3*3)*(v.storm?.6:1),len:carLength(kind),width:carWidth(kind)};}),moving=traffic('sunport|'+count+'|'+!!v.storm,fleet,t);
  for(let i=0;i<count;i++){
    const {a,b:q,heading:dir}=moving[i],kind=fleet[i].kind;if(cam.away(a,q)<215)continue;
    actors.thing(kind,models[kind],a,q,{angle:dir,turns:48,z:0,shade:9,r:3});if(night>.3){const A=a+Math.cos(dir)*13,B=q+Math.sin(dir)*13,z=actors.zoom(A,B),[X,Z]=place(city,A,B);show(a,q,()=>{ctx.save();ctx.globalCompositeOperation='lighter';glow(X,Z,13*z,5*z,alpha('#ffdf9a',.3*night));ctx.restore();},{r:2.9});}
  }
  // Pedestrians follow the sidewalks and paths.
  const walkers=clamp(Math.round(30*state.people/v.start*(1-night*.5)*(v.storm?.4:1)),0,48);
  for(let i=0;i<walkers;i++){
    const z=i*4%9,e=HALF-3.4,X=c(z),R=r(z),o=[[[-e,e],[e,e]],[[e,-e],[e,e]],[[-52,10],[52,10]],[[-52,-6],[52,-6]]][i%4],sand=i%5===4;if(i%4>1&&zones[z]!=='park')o.splice(0,2,[-e,e],[e*.96,e]);
    actors.walk(sand?[-250+i*11,238]:[X+o[0][0],R+o[0][1]],sand?[-150+i*11,238]:[X+o[1][0],R+o[1][1]],i,i*1.91+t*(.12+.02*(i%3)),{tall:9.8,z:sand?1:1.3,coat:['#c4704c','#4f97a0','#d5c07c','#b9bdc6',null][i%5],outfit:'street',mood:state.health,carry:[null,'phone',null,'mug',null,'laptop'][i%6]});
  }
  scene.finish();
  if(night<.6)for(let i=0;i<9;i++){const a=t*.13+i*1.71,x=360*Math.sin(a)+(i%3-1)*52,y=-150+63*Math.cos(a)+Math.sin(i*44)*61,f=Math.sin(t*6+i)*3.4-1;line([[x-7,y+f],[x-3,y-1.6],[x,y+1],[x+3,y-1.6],[x+7,y+f]],alpha('#ffffff',.9*(1-night)),1.5);}
  if(night>.02)bloom(b,night*.55*power);
}

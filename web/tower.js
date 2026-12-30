import { chance,noise,panorama,rgb,surface } from './architect.js';
import { carLength,carWidth,traffic } from './traffic.js';
import { F,M,bench,car,bus,chamfer,dish,foliage,lamppost,paving,rect,rounded,van } from './blocks.js';
import { graft } from './ruins.js';
import { bloom,compose,draughtsman,place,plan,raise } from './cityscape.js';
import { climateOf,lightOf } from './climate.js';
import { blob,broadleaf,glitter,heavens,openWater,smooth } from './landscape.js';
import { inland,terrain,town } from './harbor.js';
import { black,foliageplant,matte,oak,pale,slate,sofa,walnut } from './furniture.js';
import { firmament } from './wilds.js';
import { stage } from './stage.js';
import { beam,insignia,schemes } from './district.js';
import { coworker } from './people.js';
import { alpha } from './skyline.js';
import { clamp } from '../src/scenario.js';

// The studio tower on its square in the harbor town. There are four bays on each of its
// seven floors. A fraction softly fades a workplace on or off as the common,
// interpolated population moves.
export function occupiedBays(people,start){
  return start>0?clamp(people/start*15,0,28):0;
}
const YAW=.4,cam=panorama([1100*Math.sin(YAW),1100*Math.cos(YAW),236],1100,-4,YAW),W=112,D=69,LEVEL=57,BASE=60,TOP=BASE+7*LEVEL;
const bayAt=n=>[(n%4-1.5)*53,BASE+6+Math.floor(n/4)*LEVEL];
const dull=(tone,k=.05)=>surface('plain',tone,{grain:k,dull:true}),shut=dull('#2b323c'),stone=surface('plain','#d9d4c8',{grain:.12}),steel=surface('metal','#8f9aa4',{gloss:.6}),bronze=surface('metal','#5b4a3e',{gloss:.5}),glow=surface('glow','#ffe2b0',{glow:1.1}),wallcolor=['#e9e2d4','#d8c7ae','#c9d4d2','#e2d3c4'].map(c=>surface('plain',c,{grain:.06})),art=['#e2703a','#2f7f86','#e2b04a','#c9566a'].map(c=>surface('plain',c));
function bay(m,n){
  const [x,z]=bayAt(n),k=n*7%4,X=x-10,room=(a,b,c,d,mat,nn)=>m.quad(a,b,c,d,mat,{n:nn,size:14});
  room([x-26,-30,z],[x+26,-30,z],[x+26,64,z],[x-26,64,z],n%3?oak:slate,[0,0,1]);room([x+26,-30,z],[x-26,-30,z],[x-26,-30,z+51],[x+26,-30,z+51],wallcolor[k],[0,1,0]);if(n%4===0)room([x-26,-30,z],[x-26,64,z],[x-26,64,z+51],[x-26,-30,z+51],wallcolor[(k+1)%4],[1,0,0]);else m.box(x-26,-14,z,.7,16,51,wallcolor[(k+1)%4]);room([x-26,64,z+50.6],[x+26,64,z+50.6],[x+26,-30,z+50.6],[x-26,-30,z+50.6],matte,[0,0,-1]);
  m.box(x,20,z+48.6,15,1.4,1.6,glow);m.box(x,-8,z+48.6,15,1.4,1.6,glow);
  // A desk with its screen, and something of their own in every room.
  m.box(X,36,z+14,15,10,1.4,pale);for(const s of [-1,1])m.box(X+s*13,36,z,.8,8,14,black);m.box(X-7,34,z+15.4,3,4,.5,black);m.box(X-8,34,z+16,.7,.9,4,black);m.box(X-8.6,34,z+19.4,.6,8.6,10.4,black);m.box(X-1,34,z+15.4,3,6,.4,slate);
  if(k===0){m.box(x+4,-27,z,16,3,34,walnut);for(let r=0;r<3;r++)for(let q=0;q<9;q++)m.box(x-9+q*3.2,-24.4,z+3+r*10.6,1.2,1,5+((q*7+r+n)%4),art[(q*3+r+n)%4]);}
  else if(k===1){m.box(x+6,-29,z+22,11,.6,15,art[n%4]);m.box(x-13,-29,z+26,5,.6,9,art[(n+1)%4]);graft(m,p=>sofa(p,24,'#4a7f8a'),{a:x+4,b:-14,z,size:.55});}
  else if(k===2){m.box(x+2,-29,z+16,18,.6,22,matte);for(let i=0;i<4;i++)m.box(x-9+i*7,-28.2,z+22+i%2*7,2.4,.3,3.4,art[i]);graft(m,p=>foliageplant(p,.62,n),{a:x+18,b:-16,z});}
  else{graft(m,p=>foliageplant(p,.7,n+2),{a:x-17,b:-14,z});m.turned(x+12,-14,z,[[1,0],[1,20],[5,20],[3,27],[0,27]],art[n%4],{sides:16});}
}
function frame(m){
  // Steps, a stone foot and the lobby.
  for(let i=0;i<4;i++)m.prism(rect(0,96-i*6,62,9),0,1.6+i*1.7,stone);m.prism(chamfer(0,0,W+16,D+14,5),0,8,stone);
  m.box(0,-20,8,W-6,D-24,BASE-8,walnut);m.quad([-W+4,60,8.2],[W-4,60,8.2],[W-4,-20,8.2],[-W+4,-20,8.2],oak,{n:[0,0,1]});m.box(0,30,8,30,6,11,walnut,{top:matte});m.box(0,30.4,19,31,7,1.2,matte);for(const x of [-70,70])graft(m,p=>sofa(p,22,'#c96a3f'),{a:x,b:38,z:8,size:.7});for(const x of [-44,44])graft(m,p=>foliageplant(p,.95,x),{a:x,b:46,z:8});
  for(let i=-3;i<=3;i++)m.box(i*30,30,BASE-5,6,1.2,1.6,glow);
  // Seven floors of slabs with dark rooms behind the glass. People bring them to light.
  for(let i=0;i<7;i++){const z=BASE+i*LEVEL;m.prism(rounded(0,0,W+4,D+4,6,4),z,z+6,stone,{smooth:true});m.box(0,-34,z+6,W-4,3,LEVEL-6,shut);m.quad([-W+3,-31,z+6.2],[W-3,-31,z+6.2],[W-3,64,z+6.2],[-W+3,64,z+6.2],shut,{n:[0,0,1]});for(let j=0;j<4;j++){const x=(j-1.5)*53-10;m.box(x,36,z+20,15,10,1.4,shut);m.box(x-8.6,34,z+25.4,.6,8.6,10.4,shut);}
    // The side wall has windows between bronze fins and a green balcony.
    m.quad([W,64,z+6],[W,-62,z+6],[W,-62,z+LEVEL],[W,64,z+LEVEL],side,{n:[1,0,0],size:14,info:m.face(126,LEVEL-6,20,i*7+3),uv:[0,0,126,LEVEL-6]});for(let k=0;k<=6;k++)m.box(W+1.6,-62+k*21,z+6,1.8,1,LEVEL-6,bronze);
    if(i%2===1){m.box(W+9,0,z+1,6,30,5,stone);for(let k=0;k<9;k++)m.turned(W+10,-26+k*6.5,z+5.6,[[0,0],[3.4,2],[3,5],[0,7.4]],ivy[k%3],{sides:7,flat:true});}
  }
  m.box(0,-66,BASE,W-2,2,TOP-BASE,F.ash);m.box(-W+1,-1,BASE,1.6,64,TOP-BASE,shut);
  // The roof: a terrace, machinery behind screens, and masts.
  m.prism(rounded(0,0,W+8,D+8,7,4),TOP,TOP+7,stone,{smooth:true});m.prism(rounded(0,0,W+2,D+2,6,4),TOP+7,TOP+11,stone,{smooth:true,top:M.gravel});m.box(0,-12,TOP+11,70,40,30,bronze,{top:M.slate});for(let i=0;i<24;i++)m.box(-69+i*6,29,TOP+13,.8,1,26,steel);m.box(0,30.6,TOP+14,24,1.4,27,slate);
  for(let j=0;j<3;j++){m.turned(-40+j*30,-14,TOP+41,[[10,0],[10,5],[8,6]],matte,{sides:22});m.turned(-40+j*30,-14,TOP+46,[[7.4,0],[0,.4]],black,{sides:22});}graft(m,p=>dish(p,0,0,0,7),{a:56,b:-20,z:TOP+41});
  for(const [x,h] of [[-88,62],[92,44]]){m.bar([x,-30,TOP+11],[x,-30,TOP+11+h],1,steel,6);m.turned(x,-30,TOP+11+h,[[1.6,0],[1.6,1.6],[0,2.4]],M.beacon,{sides:8});}for(let i=0;i<10;i++)m.turned(-96+i*21.4,58,TOP+11,[[0,0],[5,2],[4.4,7],[0,10]],ivy[i%3],{sides:8,flat:true});
}
const pane=surface('curtain','#9fb2bc',{tint:'#8aa9ba',metal:'#8f9aa4',floor:51,bay:27,signs:false,lit:0}),side=surface('ribbon','#7d868e',{tint:'#2c4a58',lit:.35,floor:51,dull:true}),ivy=['#3f8a4c','#5aa552','#2f7044'].map(c=>surface('plain',c,{grain:.4}));
// Posts, handrails and corner columns in front of the rooms.
function face(m){
  for(const x of [-W+2,-53,0,53,W-2])for(let i=0;i<7;i++){const z=BASE+i*LEVEL;m.box(x,66,z+6,1.6,1.6,LEVEL-6,steel);}
  for(let i=0;i<7;i++){const z=BASE+i*LEVEL;m.box(0,67,z+13,W-3,.5,.8,steel);m.box(0,67,z+45,W-3,.6,.8,steel);for(let j=0;j<4;j++)m.box((j-1.5)*53,66.4,z+6,.5,.5,LEVEL-6,steel);}
  for(const x of [-W-2,W+2])m.prism(chamfer(x,D-1,4.4,4.4,1.4),8,TOP,stone);for(let i=-5;i<=5;i++)m.box(i*19,63,8,.8,.9,BASE-8,steel);m.prism(rounded(0,84,56,16,6,4),44,47.6,matte,{smooth:true,top:M.glassroof});for(const x of [-48,48])m.bar([x,94,8],[x,94,44],1,steel,8);m.box(0,99.4,44.6,52,.5,2,glow);
}
const POND=[62,256,66,30],pondAt=(a,b)=>Math.hypot((a-POND[0])/POND[2],(b-POND[1])/POND[3]),lawnAt=(a,b)=>b>158&&Math.abs(a)<900;
const trails=[[[-600,214],[-300,204],[-108,214],[-20,206],[60,206],[170,222],[340,206],[640,220]],[[0,160],[-20,206],[-40,290],[-10,360],[60,420]],[[-108,214],[-150,300],[-220,420]],[[170,222],[180,300],[120,340],[-10,360]]];
const ways=(a,b)=>{let best=1e9;for(const p of trails)for(let i=1;i<p.length;i++){const [x,y]=p[i-1],[u,w]=p[i],k=clamp(((a-x)*(u-x)+(b-y)*(w-y))/((u-x)**2+(w-y)**2),0,1);best=Math.min(best,Math.hypot(a-x-(u-x)*k,b-y-(w-y)*k));}return best;};
const petals=['#e8536a','#f4ead8','#f2c53d','#9a6fd0'].map(q=>surface('plain',q));
const design=plan('tower',(c,season)=>{
  const d=draughtsman(),leaf=foliage[season],light={...lightOf(c,cam),lamp:[.2,.115,.055],spill:[[.3,.16,.07],[.1,.16,.2],[.3,.18,.07]],hall:[-W+1,-32,W-1,64.4,8,TOP],lamps:Array.from({length:28},(_,n)=>{const [x,z]=bayAt(n);return {at:[x,14,z+44],rgb:[1.25,.92,.56]};}).concat([-60,0,60].map(x=>({at:[x,34,52],rgb:[1.6,1.1,.6]})))};
  light.fog={...light.fog,near:light.fog.near*1.8,length:light.fog.length*1.5};
  const pave=paving('#cfc6b6',{size:6,accent:'#b58a6a'}),gravel=rgb(c.barren?c.sand:'#cdbb98'),near=(a,b)=>Math.abs(a)<147&&Math.abs(b)<147;
  const ground=draughtsman().put([-9000,-9000,-W-20,-D-20],m=>{
    town(m,cam,c,leaf,{near:200,park:lawnAt,mark:(a,b,z,close,to)=>{if(!lawnAt(a,b))return;const n=noise(a*.4,b*.4);to(gravel,smooth(6.4,4.4,ways(a,b)+n*1.4)*.9);if(b<162)to(gravel,.9);},free:(a,b)=>near(a,b)||b>140&&Math.abs(a)<700,low:(a,b)=>70+.42*Math.hypot(a,b)});
    m.prism(chamfer(0,0,137,137,6),0,1.4,M.concrete,{cap:false});m.quad([-136,-136,1.4],[136,-136,1.4],[136,136,1.4],[-136,136,1.4],pave,{size:13,n:[0,0,1],uv:[-136,-136,136,136]});
    m.ledge(Array.from({length:44},(_,i)=>{const q=i/44*6.2832;return [POND[0]+Math.cos(q)*POND[2],POND[1]+Math.sin(q)*POND[3]];}),-1,[[2.6,0],[2.4,2.2],[0,2.4],[0,.6]],stone);m.cap(Array.from({length:44},(_,i)=>{const q=i/44*6.2832;return [POND[0]+Math.cos(q)*POND[2],POND[1]+Math.sin(q)*POND[3]];}),.5,M.pool);
  });
  d.put([-W-19,-D-17,W+19,64,0],frame,{frame:true});for(let n=0;n<28;n++){const [x,z]=bayAt(n);d.put([x-26,-30,x+26,64,z],m=>bay(m,n),{soft:true,bay:n,tall:0});}
  d.put([-W-8,64.2,W+8,D+40,1],face,{});
  // An empty floor shows its glass to the street, reflecting the sky; the glass gives way to the
  // lit room once people move in.
  for(let i=0;i<7;i++){const z=BASE+i*LEVEL;d.put([-W+3,64.6,W-3,65.4,z+6],m=>m.quad([-W+3,65,z+6],[W-3,65,z+6],[W-3,65,z+LEVEL],[-W+3,65,z+LEVEL],pane,{n:[0,1,0],uv:[0,0,2*W-6,LEVEL-6]}),{soft:true,empty:i,tall:0});}
  // The park across the boulevard: a pond, groups of trees, benches and flower beds.
  const taken=[];for(let i=0;i<1400&&taken.length<150;i++){const q=430*(1000/430)**chance(i,3),[a,b]=cam.floor((chance(3,i)-.5)*2*(q*.62+20),q);if(!lawnAt(a,b)||b<176||ways(a,b)<9||pondAt(a,b)<1.16||taken.some(p=>Math.hypot(a-p[0],b-p[1])<15)||noise(a*.012+4,b*.012)<.3)continue;taken.push([a,b]);const n=taken.length;d.put([a-7,b-7,a+7,b+7],m=>broadleaf(m,a,b,terrain(a,b)-.3,.66+chance(n,2)*.34,leaf[n%3],n),{tree:true});}
  for(let i=0;i<16;i++){const a=-300+i*41,b=176+chance(i,8)*150;if(ways(a,b)<10||pondAt(a,b)<1.3||taken.some(p=>Math.hypot(a-p[0],b-p[1])<14))continue;d.put([a-6,b-4,a+6,b+4],m=>{const z=terrain(a,b);m.prism(rounded(a,b,6,4,3,3),z-.5,z+1,stone,{smooth:true});for(let k=0;k<16;k++)blob(m,a+(chance(k,i)-.5)*9,b+(chance(i,k)-.5)*5,z+1.8,1.1,1.1,1,petals[(k+i)%4],[4,6]);});}
  for(const [a,b] of [[-60,196],[74,190],[150,232],[-170,226]])d.put([a-4,b-2,a+4,b+2],m=>bench(m,a,b,terrain(a,b)));
  d.put([-128,218,-88,258],m=>{const [a,b]=[-108,238],z=terrain(a,b);m.turned(a,b,z,[[18,0],[18,1.6],[16,2]],stone,{sides:24});for(let k=0;k<8;k++){const q=k/8*6.2832;m.bar([a+Math.cos(q)*14,b+Math.sin(q)*14,z+2],[a+Math.cos(q)*14,b+Math.sin(q)*14,z+15],.6,M.white,6);}m.turned(a,b,z+15,[[17,0],[17,1],[8,6],[2,9],[0,13]],M.copper,{sides:24});});
  for(const [a,b] of [[-122,60],[-122,112],[122,112],[122,60],[-84,120],[84,120],[126,-20],[126,-80]])d.put([a-6,b-6,a+6,b+6,1.5],m=>{m.turned(a,b,1.4,[[6,0],[6.4,4],[5.4,4],[5.2,3]],stone,{sides:20});broadleaf(m,a,b,3,.56,leaf[Math.abs(a+b)%3|0],a+b);});
  for(let i=-6;i<=6;i++)if(i)d.put([i*66-2,133,i*66+2,137,1.5],m=>lamppost(m,i*66,134,1.4,[0,1]));
  return {ground,objects:d.objects,half:520,y:0,cam,light,survey:{sun:light.dir,cell:5,fine:1300,close:[20,60,330]}};
});
const models={white:car('#e6e8ea'),amber:car('#f0b429',{taxi:true}),blue:car('#2f6f9f'),red:car('#c03a2b'),van:van('#eceae4'),bus:bus('#2f8f86')},kinds=['white','amber','blue','bus','red','white','van','amber'];
// The boulevard's two lanes, each a straight run that starts again at the far end.
const east=s=>[((s%1300)+1300)%1300-650,142,0],west=s=>[650-((s%1300)+1300)%1300,152,Math.PI];
let ripples=null;
export function tower(b,v,w,h){
  const {rect:fill,line,poly,glow:shine,ctx}=b,{lane,state,t,night}=v,[key,pale]=schemes[lane],c=climateOf(v.pal,v.env);
  const season=c.light.snow?'bare':c.leafy||(v.pal.autumn?'autumn':c.name==='blossom'?'blossom':c.oria?'night':'green'),city=raise(b,v,'tower|'+c.key,design(c,season)),count=occupiedBays(state.people,v.start),power=['emergency','dark'].includes(v.cue?.light)?0:clamp(state.stock/38,.45,1)*(count?1:.07);
  // The ground's height, for views that model the high ground in detail.
  city.heightAt=terrain;
  heavens(b,v,w,h,c,cam,night,()=>firmament(b,v,cam,c,night));
  const P=(a,q,z)=>place(city,a,q,z),{show,sunAt,...scene}=compose(b,v,city,{night,ember:.46*(1-night),keep:o=>o.empty!==undefined?clamp(o.empty*4+1-count,0,1):o.bay===undefined?1:clamp(count-o.bay,0,1),power:o=>o.bay!==undefined?power:o.frame?power*(.7+.3*night):night,after:(o,k)=>{
    if(o.bay===undefined)return;
    // One figure stands in for the same desk on several floors.
    const [x,z]=bayAt(o.bay),i=o.bay>>2,j=o.bay%4,kind=(i*3+j*5+lane)%7,a=x+7,q=36,zoom=actors.zoom(a,q),X=x-10,screen=[P(X-7.9,26.4,z+20),P(X-7.9,41.6,z+20),P(X-7.9,41.6,z+29),P(X-7.9,26.4,z+29)];
    ctx.save();ctx.globalAlpha=k;poly(screen,mixed(key,power));const at=P(X-6,34,z+25);ctx.globalCompositeOperation='lighter';shine(...at,24*zoom,18*zoom,alpha(key,.16+.2*night));ctx.globalCompositeOperation='source-over';
    coworker(b,...P(a,q,z),kind,t*.9+kind*4.7,{action:'desk',seat:true,share:'bay'+kind+'|'+i,heading:actors.facing(-1,.12,a,q),sight:actors.sight(a,q,z+16),size:.5*zoom,mood:state.health,shadow:0,light:indoor});ctx.restore();
  }}),actors=stage(b,v,city,c,{show,sunAt},()=>1.4);
  city.landAt=terrain;scene.ground();
  glitter(b,cam,ripples??=openWater(cam,(a,q)=>inland(a,q)>-20?9:terrain(a,q)+9,{count:110,near:1500,far:6200,wide:.5,seed:8}),t,night);
  // Traffic on the boulevard and the streets beside the square.
  const fleet=Array.from({length:14},(_,i)=>({path:i%2?east:west,at:(i%2?1:-1)*i*127,speed:17+i%3*3,len:carLength(kinds[i%8]),width:carWidth(kinds[i%8])})),moving=city.light.flood?[]:traffic('tower',fleet,t);
  if(!city.light.flood)for(let i=0;i<14;i++){const way=i%2?1:-1,q=147-way*5,{a}=moving[i],kind=kinds[i%8];actors.thing(kind,models[kind],a,q,{angle:way>0?0:Math.PI,turns:4,z:0,shade:9,r:3});if(night>.3){const [x,y]=P(a+way*12,q,0);show(a,q,()=>{ctx.save();ctx.globalCompositeOperation='lighter';shine(x,y,14,4,alpha('#ffdf9a',.35*night));ctx.restore();},{r:2.8});}}
  // Colleagues come and go, and neighbors cross the square.
  if(count>0)for(let i=0;i<9;i++){const s=i%2?1:-1,q=112+(i%4)*5,from=s*(6+i*7),to=s*(52+i*9);actors.walk([from,q],[to,q+(i%3)*3],4+i,t*.3+i*1.9,{tall:11.5,outfit:'street',mood:state.health,carry:[null,'laptop','phone','mug'][(i*2+lane)%4]});}
  for(let i=0;i<12;i++){const p=trails[i%4],k=(i>>2)%(p.length-1),len=Math.hypot(p[k+1][0]-p[k][0],p[k+1][1]-p[k][1]);actors.walk(p[k],p[k+1],i+9,t*16/len+i*2.1,{tall:11.5,z:terrain(...p[k]),outfit:'street',carry:[null,'phone',null,'mug'][i%4]});}
  scene.finish();
  // Glass, reflections and light in the color of the plan.
  const pane=(x,X,z,Z,col)=>poly([P(x,65,z),P(X,65,z),P(X,65,Z),P(x,65,Z)],col);
  for(let i=0;i<7;i++){const z=BASE+i*LEVEL;pane(-W+3,W-3,z+6,z+LEVEL,alpha(night>.5?'#27426a':'#bfe2f2',.1));for(let j=0;j<4;j++){const x=(j-1.5)*53-20+i*3;poly([P(x,65,z+6),P(x+7,65,z+6),P(x+25,65,z+LEVEL),P(x+18,65,z+LEVEL)],alpha('#ffffff',.09*(1-night*.7)));}
    beam(b,[P(-W-3,D+4,z+3),P(W+3,D+4,z+3)],key,1.1,power*(.35+.65*night));}
  for(const x of [-W-2,W+2])beam(b,[P(x,D+3.6,12),P(x,D+3.6,TOP)],key,1.3,power*(.4+.6*night));beam(b,[P(-W-7,D+8,TOP+4),P(W+7,D+8,TOP+4),P(W+7,-D,TOP+4)],pale,1.5,power*(.45+.55*night));
  if(count){const o=P(0,32.4,TOP+27.5),x=P(1,32.4,TOP+27.5),z=P(0,32.4,TOP+28.5);ctx.save();ctx.transform(x[0]-o[0],x[1]-o[1],o[0]-z[0],o[1]-z[1],o[0],o[1]);insignia(b,0,0,.92,lane);ctx.restore();}
  for(const [x,q] of [[-88,73],[92,55]]){const p=P(x,-30,TOP+q+1),k=.5+.5*Math.cos(t*4+x);shine(...p,5+k*(2+7*night),5+k*(2+5*night),alpha('#ff584c',(.35+.4*k)*(.35+.65*night)));}
  bloom(b,.04*(1-night)+night*.42);
  if(!count){
    fill(-124,-7,248,49,'#07101ef3');for(const y of [-7,42])line([[-124,y],[124,y]],'#fc8266',1.3);
    ctx.save();ctx.fillStyle='#ffa582';ctx.textAlign='center';ctx.font='bold 21px monospace';ctx.fillText('NO STAFF',0,25);ctx.restore();
  }
}
const mixed=(color,k)=>alpha(color,.35+.6*k),indoor={dir:[-.3,-.5,.81],key:[1.15,.98,.78],sky:[.5,.46,.42],ground:[.3,.24,.18],rim:[.5,.5,.5],shadow:0};

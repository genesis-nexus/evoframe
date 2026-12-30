import { mix } from './district.js';
import { strides,toward } from './people.js';
import { TAU } from './art.js';
import { chance,level,noise,panorama,rgb,surface,tone } from './architect.js';
import { F,M,array,car,crane,foliage,hoarding,mast,materials,rotor,tank,terraces,tree,van,chamfer } from './blocks.js';
import { R,bastion,chunk,graft,heap,overpass,ruin } from './ruins.js';
import { bloom,compose,draughtsman,drawProp,place,picturePaper,plan,prop,raise } from './cityscape.js';
import { alpha,hash } from './skyline.js';
import { clamp } from '../src/scenario.js';

// Ashport in 2149, seen from a rise above the old main avenue. Energy decides how many
// windows glow. Hope decides whether people tend gardens and lanterns, or fires burn
// and drones multiply. Construction raises new homes among the ruins.
const EYE=[0,700,120],FOCAL=900,HORIZON=-64,cam=panorama(EYE,FOCAL,HORIZON),side=level(.24);
const SUN=(([x,y,z])=>{const l=Math.hypot(x,y,z);return [x/l,y/l,z/l];})([-.34,-.92,.24]),SUNWARD=SUN[0]/-SUN[1];
const dusk={dir:SUN,sun:[3.9,1.75,.74],sky:[.27,.23,.29],bounce:[.2,.115,.085],zenith:[.2,.15,.2],horizon:[.82,.38,.2],moon:[.055,.066,.125],lamp:[.03,.016,.01],spill:[[.05,.01,.02],[.01,.03,.04],[.05,.025,.01]],
  fog:{near:300,length:1050,height:150,sun:SUNWARD,day:[.27,.118,.088],high:[.15,.088,.098],glow:[.66,.3,.115],night:[.024,.03,.07]}};
// The same evening during a disaster: how much light is left, its tint, and how thick the air is.
const moods={flood:[.5,[.8,1,1.1],.8,'#26323a'],tornado:[.42,[.85,1,.85],.7,'#232a22'],hurricane:[.3,[.8,1,1.2],.5,'#1f2a33'],wind:[.75,[1,.95,.85],.6,'#4a3626'],blizzard:[.5,[.9,1.35,1.9],.5,'#4a5768'],
  drought:[1.05,[1.05,1,.85],.9,null],heatwave:[1.15,[1.1,1,.8],.75,'#7a3a18'],wildfire:[.9,[1.25,.75,.4],.6,'#6a1f08'],earthquake:[.85,[1,.95,.9],.62,'#4a3a30'],meteor:[.8,[1.15,.8,.75],.9,'#3a1418']};
function duskOf(h){
  if(!h)return dusk;const [k,hue,air]=moods[h.id],cast=c=>c.map((x,i)=>x*k*hue[i]),{fog}=dusk,cold=h.id==='blizzard';
  return {...dusk,sun:cast(dusk.sun),sky:dusk.sky.map((x,i)=>x*(.5+.5*k)*hue[i]*(cold?1.6:1.1)),horizon:cast(dusk.horizon),snow:cold,loose:['tornado','hurricane','wind','blizzard','earthquake'].includes(h.id),...(h.flood?{flood:{z:8*h.flood,deep:rgb('#2b2822'),shallow:rgb('#57503f')}}:{}),fog:{...fog,length:fog.length*air,near:fog.near*(.4+.6*air),day:cast(fog.day).map(x=>x*(cold?1.5:1.1)),high:cast(fog.high).map(x=>x*1.1),glow:cast(fog.glow)}};
}
const near={...dusk,fog:null,lamp:[.04,.022,.014]};
const wasteland=surface('waste','#6e5a4a',{accents:['#48454a']});
const zoomAt=b=>FOCAL/(EYE[1]-b);
// The ground rolls gently and rises into drifts of rubble away from the road.
const flat=(a,b)=>clamp(Math.min(Math.abs(a)-46,Math.abs(b-216)-26,Math.max(Math.abs(a)-150,Math.abs(b-330)-92))/60,0,1);
const terrain=(a,b)=>flat(a,b)*(noise(a*.019+7,b*.019+2)**2*34+noise(a*.07,b*.07)*5-3)+noise(a*.12,b*.12)*.6;
function land(m){
  const cols=120,rows=[];for(let b=566,s=5;b>-4200;b-=s,s*=b>200?1.012:b>-200?1.03:1.075)rows.push(b);
  const f=m.face(1,1,0,1),grid=rows.map(b=>Array.from({length:cols+1},(_,i)=>{const a=(i/cols-.5)*2*((EYE[1]-b)*1.32+40),e=1.5,z=b<-900?0:terrain(a,b),gx=b<-900?0:(terrain(a+e,b)-terrain(a-e,b))/(2*e),gy=b<-900?0:(terrain(a,b+e)-terrain(a,b-e))/(2*e),l=Math.hypot(gx,gy,1);return m.vertex([a,b,z],[-gx/l,-gy/l,1/l],a,b);}));
  for(let j=1;j<rows.length;j++)for(let i=0;i<cols;i++){m.tri(grid[j][i],grid[j][i+1],grid[j-1][i+1],wasteland,f);m.tri(grid[j][i],grid[j-1][i+1],grid[j-1][i],wasteland,f);}
  // Debris thins out toward the road.
  for(let i=0;i<420;i++){const b=520-chance(i,2)**1.4*900,reach=(EYE[1]-b)*.8,a=(chance(2,i)-.5)*2*reach,s=.8+chance(i,5)**3*6.5;if(Math.abs(a)<24+s*3&&chance(i,9)<.86||flat(a,b)<.05&&s>1.8)continue;chunk(m,a,b,terrain(a,b),s,i+100,i%6?R.rubble:R.slabs);}
  for(const [a,b,r,h,s] of [[-196,378,52,24,1],[214,390,60,30,2],[-300,190,70,34,3],[262,150,66,30,4],[-128,60,40,14,5],[150,-60,56,22,6],[-60,-150,38,12,7],[330,20,70,26,8],[-400,-40,90,34,9],[96,464,30,9,10],[-104,476,34,11,11]])heap(m,a,b,terrain(a,b)-2,r,h,s);
  // Wrecks still stand where the traffic stopped.
  const hulks=['#6d4030','#4a4e52','#7a5a3a','#3f4a4c','#5e2f28'];
  [[-15,150,.3],[13,92,-.2],[-9,20,2.8],[17,-60,.1],[-18,-140,.5],[38,246,1.9],[-52,204,.2],[92,220,-.1],[-120,226,3],[8,-230,.4],[-14,-330,.2]].forEach(([a,b,q],i)=>graft(m,p=>(i%3===2?van:car)(hulks[i%5])(p),{a,b,z:terrain(a,b)-.4,yaw:q+(i%2?0:Math.PI/2),tilt:(hash(i,2)-.5)*.16,roll:(hash(2,i)-.5)*.2}));
  for(let i=0;i<14;i++){const a=(i%2?1:-1)*(31+hash(i,1)*3),b=400-i*52,lean=(hash(i,4)-.5)*.5;if(hash(i,7)<.2)continue;graft(m,p=>{p.bar([0,0,0],[0,0,27],.42,R.iron,6);p.bar([0,0,26],[i%2?-7:7,0,28.4],.3,R.iron,5);p.box(i%2?-7:7,0,27.6,1.7,.8,.6,R.iron);},{a,b,z:terrain(a,b),tilt:lean,roll:(hash(4,i)-.5)*.3});}
}
const tin=['#8a4b3c','#4e6b74','#a3843f','#5d5a7a','#6f6a62','#3f6660'].map(c=>surface('shed',c,{lit:.85,glow:1.5,tint:'#20262a'}));
// Homes made of containers, tarps and scaffolding, with porches that face the street.
function shelter(m,a,b,z,w,d,floors,seed){
  let t=z,x=a,y=b;
  for(let f=0;f<floors;f++){
    const mat=tin[Math.floor(chance(seed,f+3)*6)],H=10.4;if(f){x+=(chance(f,seed)-.5)*5;y-=1.5;}
    m.box(x,y,t,w,d,H,mat,{seed:seed+f,top:R.rust});m.box(x,y,t+H,w+.8,d+.8,.8,R.rust);
    m.quad([x+w*.96,y+d+5.4,t+H-3.4],[x-w*.96,y+d+5.4,t+H-3.4],[x-w*.96,y+d,t+H-.4],[x+w*.96,y+d,t+H-.4],tin[(seed+f+2)%6],{size:30,n:[0,.5,.86]});for(const s of [-.9,.9])m.bar([x+s*w,y+d+5,t],[x+s*w,y+d+5,t+H-3.4],.24,R.iron,4);
    if(f){m.box(x,y+d+2.7,t-.4,w,2.7,.6,M.timber);for(let k=0;k<=6;k++)m.bar([x-w+k*w/3,y+d+5.2,t],[x-w+k*w/3,y+d+5.2,t+3.4],.16,R.iron,4);m.bar([x-w,y+d+5.2,t+3.4],[x+w,y+d+5.2,t+3.4],.18,R.iron,4);}
    m.box(x+w*.2,y+d+5.1,t+H-4.6,.7,.4,1,M.bulb);t+=H+.8;
  }
  if(seed%3===0)tank(m,x-w*.3,y,t,.62);else if(seed%3===1){m.bar([x+w*.5,y,t],[x+w*.5,y,t+17],.24,R.iron,4);for(let k=0;k<3;k++)m.bar([x+w*.5-3+k*.6,y,t+11+k*2],[x+w*.5+3-k*.6,y,t+11+k*2],.16,R.iron,4);m.turned(x-w*.4,y,t,[[0,0],[.8,.2],[.5,1.6],[2.8,3.4],[3,3.6],[0,2.4]],M.steel,{sides:16});}
  else array(m,x,y,t-1,w*.7,d*.6,4);return t;
}
// New homes rise with planted terraces, clean glass and power of their own.
function haven(m,a,b,z,w,h,seed){
  terraces(m,a,b,z,w,h,seed%2?F.ivory:F.clay,null,F.teal);
  for(let i=0;i<7;i++)tree(m,a-w*.7+i*w*.24,b+w*.88,z+h*.36,.3+chance(i,seed)*.1,foliage.green[i%3],i);for(let i=0;i<4;i++)tree(m,a-w*.6+i*w*.3,b+w*.72,z+h*.66,.3,foliage.green[(i+1)%3],i+9);
  m.box(a,b+w+.6,z,w*.8,.5,8,surface('glow','#ffb765',{glow:1.2}));mast(m,a+w*.5,b-w*.5,z+h,34);
}
const homes=[[-86,372,15,9,2,1],[-124,338,14,10,3,2],[-96,296,13,9,1,3],[-150,284,15,10,2,4],[-132,398,14,9,1,6],[92,362,14,10,3,5],[130,326,15,10,2,7],[96,292,13,9,2,8],[146,276,14,9,1,9],[136,392,14,9,1,10],[-196,258,14,10,2,11],[190,254,15,10,3,12]];
const havens=[[-112,120,22,74,1],[104,110,21,92,2],[-86,10,21,104,3],[92,-20,24,84,4],[-176,30,24,126,5],[196,70,24,110,6],[-60,-130,22,120,7]];
const plots=[[-66,406],[-44,392],[62,398],[74,414],[-70,318],[70,322]];
const design=plan('dystopia',(hazard=null)=>{
  const d=draughtsman(),put=(a,b,w,dd,draw,more)=>d.put([a-w,b-dd,a+w,b+dd],m=>draw(m,a,b,-2),more);
  const ground=draughtsman().put([-9000,-9000,9000,560],land);
  // The city runs on to the horizon.
  d.put([-9000,-9000,9000,-760],m=>{
    for(let i=0;i<112;i++){const D=1520+(i/112)**1.5*4200,a=(chance(i,3)-.5)*2.5*D,b=EYE[1]-D,h=(110+chance(3,i)**1.5*470)*(1+D/5200),w=22+chance(i,8)*34;if(Math.abs(a)<30)continue;const x=a/D,open=Math.exp(-(((x-SUNWARD*.55)*3.4)**2));ruin(m,a,b,-4,w,w*(.7+chance(8,i)*.5),h*(1-.62*open),{seed:i+20,cell:w*(D>2600?.95:.62),wreck:.2+chance(i,6)*.3,mat:R.far,frames:D<2300,masts:i%3?0:1});}
  },{distant:true});
  d.put([-3000,-740,3000,-420],m=>{
    for(const [a,b,w,dd,h,s,wreck] of [[-560,-560,48,40,330,1,.3],[-330,-640,36,34,250,2,.4],[-60,-690,34,30,214,3,.42],[86,-620,42,34,330,4,.22],[318,-660,40,36,280,5,.35],[520,-540,54,40,410,6,.28],[820,-600,60,44,350,7,.4],[-840,-610,56,44,390,8,.3],[-1100,-560,60,50,300,9,.4],[1120,-560,60,50,420,10,.3],[190,-470,40,26,92,11,.5],[-190,-500,46,24,70,12,.55],[430,-450,52,28,110,13,.5],[-700,-450,60,30,130,14,.5]])ruin(m,a,b,-4,w,dd,h,{seed:s*3+90,cell:14,wreck,mat:[R.umber,R.ash,R.clay][s%3]});
  });
  put(-250,-330,140,86,(m,a,b,z)=>bastion(m,a,b,z,418));
  put(248,-330,58,46,(m,a,b,z)=>ruin(m,a,b,z,56,44,396,{seed:41,cell:11,wreck:.24,mat:R.slate,masts:3}));
  put(372,-120,64,52,(m,a,b,z)=>ruin(m,a,b,z,62,50,418,{seed:43,cell:12,wreck:.2,mat:R.umber,masts:4}));
  put(-560,-180,60,48,(m,a,b,z)=>ruin(m,a,b,z,58,46,300,{seed:45,cell:12,wreck:.45,mat:R.clay,masts:1}));
  put(620,-60,64,50,(m,a,b,z)=>ruin(m,a,b,z,62,48,350,{seed:47,cell:13,wreck:.4,mat:R.ash}));put(-820,-120,66,50,(m,a,b,z)=>ruin(m,a,b,z,64,48,380,{seed:49,cell:13,wreck:.35,mat:R.slate}));
  // Low blocks line the avenue. Their fronts have come down.
  for(const [a,b,w,dd,h,s,mat] of [[-212,150,40,30,72,51,R.clay],[238,40,54,34,118,53,R.ash],[-372,96,44,34,88,55,R.umber],[-196,-70,30,26,52,57,R.ash],[186,-160,40,30,86,59,R.clay],[360,190,56,40,150,61,R.umber],[-440,40,50,40,176,63,R.slate],[-120,-250,40,28,70,65,R.umber],[110,-300,34,26,64,67,R.ash],[500,60,54,40,190,69,R.clay]])
    put(a,b,w+2,dd+2,(m,x,y,z)=>ruin(m,x,y,z,w,dd,h,{seed:s,cell:9,wreck:.62,mat,masts:s%4===1?1:0,ledges:true}));
  // Two wrecked towers frame the view.
  put(-300,310,56,44,(m,a,b,z)=>ruin(m,a,b,z,54,42,430,{seed:71,cell:9,wreck:.3,mat:R.soot,masts:0,ledges:true}));put(322,322,58,42,(m,a,b,z)=>ruin(m,a,b,z,56,40,460,{seed:76,cell:9,wreck:.26,mat:R.soot,masts:0,ledges:true}));
  put(-520,250,60,44,(m,a,b,z)=>ruin(m,a,b,z,58,42,330,{seed:79,cell:12,wreck:.5,mat:R.soot}));put(560,250,60,44,(m,a,b,z)=>ruin(m,a,b,z,58,42,360,{seed:81,cell:12,wreck:.5,mat:R.soot}));
  // A highway once crossed here.
  d.put([-420,-14,-36,18],m=>overpass(m,-420,-40,2,62,{drop:26,seed:3}),{});d.put([300,-14,560,18],m=>graft(m,p=>overpass(p,-560,-318,2,62,{drop:0,seed:5}),{yaw:Math.PI,a:0,b:4}),{});
  homes.forEach(([a,b,w,dd,f,s])=>put(a,b,w+1,dd+6,(m,x,y)=>shelter(m,x,y,terrain(a,b),w,dd,f,s),{sector:s%5}));
  havens.forEach(([a,b,w,h,s],i)=>{put(a,b,w+2,w+2,(m,x,y,z)=>haven(m,x,y,z,w,h,s),{grow:i+1,tall:h+20,sector:0,base:terrain(a,b)});put(a,b,w+6,w+6,(m,x,y)=>{hoarding(m,x,y,w+5,w+5,terrain(a,b),5);materials(m,x-w*.5,y+w*.4,terrain(a,b),i);materials(m,x+w*.4,y+w*.5,terrain(a,b),i+1);},{soft:true,until:i+1,tall:0});});
  // Gardens and trees come back with hope.
  plots.forEach(([a,b],i)=>put(a,b,11,6,(m,x,y)=>{const z=terrain(a,b);for(let k=0;k<3;k++){m.box(x-7+k*7,y,z,2.8,4.6,1.8,M.timber,{top:M.brown});for(let q=0;q<6;q++)tree(m,x-8+k*7+q%2*2,y-3.4+Math.floor(q/2)*3,z+1.4,.17+chance(q,i+k)*.07,['#5f8c35','#7fa03a','#c96a3a','#4f7d2c'][(q+k+i)%4],q+i);}},{soft:true,when:.42+i*.05,tall:0}));
  [[-54,446,1],[48,452,.9],[-160,352,1.1],[164,356,1.05],[-58,262,.9],[60,256,.95],[-112,248,1],[116,246,1.05],[-34,170,.9],[36,160,.9],[-170,214,1.2],[168,206,1.1]].forEach(([a,b,s],i)=>put(a,b,7,7,(m,x,y)=>tree(m,x,y,terrain(a,b),s,foliage.green[i%3],i+3),{soft:true,when:.46+i*.035,tall:0,tree:true}));
  return {ground,objects:d.objects,half:760,y:0,cam,light:duskOf(hazard),survey:{sun:SUN,cell:8,fine:1700}};
});
// The sunset is painted once: a bank of dust along the horizon, and clouds lit from below.
const skies=new Map();
function* paint(ctx){
  const W=300,H=130,base=[0,1].map(()=>new Uint8ClampedArray(W*H*4)),{fog}=dusk,X=i=>(i/W-.5)*3000,E=j=>(1-j/H)*1.05;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const x=X(i)/FOCAL,e=E(j),q=(j*W+i)*4,g=Math.exp(-(((x-SUNWARD)*1.7)**2)),low=Math.exp(-e*5.2),r=Math.hypot(x-SUNWARD,(e-.1)*1.5);
    [[fog.day[0],.085,.06],[fog.day[1],.066,.045],[fog.day[2],.105,.05]].forEach(([haze,top,up],c)=>{base[0][q+c]=tone(haze*low+(top+up*g)*(1-low)+fog.glow[c]*g*Math.exp(-e*4.4)+[1.5,.8,.34][c]*Math.exp(-r*r*70)+[.5,.2,.06][c]*Math.exp(-r*r*9));base[1][q+c]=tone([.02,.026,.06][c]*low+[.008,.011,.03][c]*(1-low)+[.05,.018,.03][c]*Math.exp(-e*9)*(.4+.6*g));});base[0][q+3]=base[1][q+3]=255;
  }
  yield;
  const w=1000,h=290,cloud=[0,1].map(()=>new Uint8ClampedArray(w*h*4)),fbm=(x,y)=>{let s=0,a=.5;for(let k=0;k<5;k++){s+=a*noise(x+k*17,y+k*9);x*=2.07;y*=2.07;a*=.5;}return s;};
  for(let j=0;j<h;j++){
    if(j%14===13)yield;
    for(let i=0;i<w;i++){
      const x=(i/w-.5)*3000/FOCAL,e=(1-j/h)*1.05,t=1/(e+.085),u=x*t*.62+3,v=t*1.35,n=fbm(u,v),k=clamp((n-.42)/.2,0,1),d=k*k*(3-2*k)*clamp((e-.015)*11,0,1)*.93;if(d<.01)continue;
      const lit=clamp((n-fbm(u+(SUNWARD-x)*.13,v+.12))*5+.42,0,1),g=Math.exp(-(((x-SUNWARD)*1.15)**2)),f=Math.exp(-e*1.7),q=(j*w+i)*4;
      [[.085,.95,.27],[.058,.33,.1],[.085,.19,.085]].forEach(([shade,fire,all],c)=>{cloud[0][q+c]=tone(shade+(fire*g*f+all*f*.55)*lit);cloud[1][q+c]=tone([.012,.014,.034][c]+[.05,.014,.022][c]*f*lit*f);});cloud[0][q+3]=cloud[1][q+3]=d*255;
    }
  }
  yield;skies.set('dusk',{base:base.map(p=>picturePaper(ctx,W,H,p)),clouds:cloud.map(p=>picturePaper(ctx,w,h,p))});
}
let easel=null;
function heavens(b,v,w,h,night){
  const {ctx,rect:fill,grad}=b,t=v.t,start=performance.now();
  if(!skies.has('dusk')){easel??=paint(ctx);while(!skies.has('dusk')){if(easel.next().done)easel=null;if(v.budget!==undefined&&performance.now()-start>v.budget){v.pending=true;break;}}}
  fill(-w,-h,2*w,2*h,mix('#2a2024','#07070d',night));const s=skies.get('dusk'),top=HORIZON-1.05*FOCAL;
  if(!s){fill(-w,-h,2*w,h+HORIZON,grad(0,-h,0,HORIZON,mix('#5a4a55','#0b0c18',night),mix('#f0a070','#1a1a2e',night)));return;}
  ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  for(const [layer,x] of [[s.base,0],[s.clouds,26*Math.sin(t*.011)]]){ctx.globalAlpha=1;if(night<.995)ctx.drawImage(layer[0],-1500+x,top,3000,HORIZON-top+2);if(night>.005){ctx.globalAlpha=night;ctx.drawImage(layer[1],-1500+x,top,3000,HORIZON-top+2);}}
  // The last row of the sky covers the gap up to the farthest ground.
  const {width:W,height:H}=s.base[0];for(const [k,p] of [[1,s.base[0]],[night,s.base[1]]]){ctx.globalAlpha=k;ctx.drawImage(p,0,H-1,W,1,-1500,HORIZON-1,3000,60);}
  ctx.restore();
}
const models={
  hover:m=>{m.prism(chamfer(0,0,6.4,2.4,1),0,2.2,R.dark,{});m.prism(chamfer(-.6,0,3.6,1.8,.7),2.2,3.9,surface('plain','#10161c',{gloss:1.4}),{inset:.25});for(const y of [-1.5,1.5]){m.box(6.4,y,.7,.25,.55,.7,surface('glow','#e8f6ff',{glow:3}));m.box(-6.4,y,.7,.25,.7,.7,surface('glow','#ff2b2f',{glow:3}));}m.box(0,0,-.5,4.6,1.6,.5,surface('glow','#5fd8ff',{glow:1.6}));},
  drone:m=>{m.prism(chamfer(0,0,3,2.2,.8),0,2.2,R.dark,{inset:.2});for(const [x,y] of [[1,1],[1,-1],[-1,1],[-1,-1]]){m.bar([0,0,1.4],[x*5,y*4.4,2],.4,R.iron,5);m.turned(x*5,y*4.4,2,[[2.7,0],[2.7,.35],[0,.4]],R.iron,{sides:14});}m.turned(1.8,0,-1,[[0,0],[1,.4],[1,1.2]],surface('glow','#ff2b2f',{glow:3}),{sides:10});},
  hauler:van('#565a5e'),barrel:m=>m.turned(0,0,0,[[2.6,0],[2.6,6],[2.2,6],[2.2,4]],R.rust,{sides:14}),crane:crane('#a9532f')
};
export function dystopia(b,v,w,h){
  const {t,state,night}=v,{line,oval,poly,rect:fill,glow,grad,ctx}=b;
  const power=v.dry?0:clamp(state.stock/100,0,1),hope=clamp(state.health/100,0,1);
  const lights=o=>o.sector===undefined?.12+.88*power:clamp((power+hope*.25-o.sector*.12)*6,0,1)*(Math.sin(t*9+o.sector*7)>-.97||power>.6?1:.4);
  const danger=v.env?.hazard,hazard=danger?{id:danger.id,...(danger.id==='flood'?{flood:danger.force<.85?.72:danger.force<1.25?1:1.32}:{})}:null;
  const dark=.1+.9*night,city=raise(b,v,'ashport|smog'+(hazard?'~'+hazard.id+(hazard.flood||''):''),design(hazard)),air=mix('#e39a6c','#1c1d38',night);heavens(b,v,w,h,night);
  if(hazard&&moods[hazard.id][3])fill(-w,-h,2*w,h+HORIZON+62,alpha(moods[hazard.id][3],.62*(1-night*.5)));v.fury?.sky(b,cam,w,h);
  const smoke=(a,q,z,s,n,color='#3a2f30')=>{const k=zoomAt(q)*s,haze=1-Math.exp(-(EYE[1]-q)/1300);for(let i=0;i<n;i++){const f=(i/n+t*.022)%1,[x,y]=place(city,a,q,z);glow(x+(f*70+Math.sin(t*.3+i*2)*6*f)*k,y-f*190*k,(9+f*46)*k,(9+f*34)*k,alpha(mix(mix(color,'#0b0b12',night*.6),air,haze*.8),.42*(1-f)*Math.min(1,f*8)));}};
  const {show,...scene}=compose(b,v,city,{night:dark,power:lights,growth:o=>clamp(state.structures-o.grow+1,0,1),keep:o=>o.until?clamp((o.until-.5-state.structures)*4,0,1):clamp((hope*1.05-o.when)*8,0,1),after:(o,k)=>{
    if(!o.grow)return;const a=(o.area[0]+o.area[2])/2,q=(o.area[1]+o.area[3])/2,z=zoomAt(q);
    if(k<1){const [x,y]=place(city,a+16,q,o.tall*k*.7);drawProp(b,prop(b,'lens-crane',models.crane,Math.sin(t*.14+o.grow)*1.1+Math.PI,48,{cam:side,size:z,light:near}),x,y,{night:dark,size:z});}
    else{const [x,y]=place(city,a+(o.area[2]-o.area[0])*.23,q,o.tall-20+33),f=Math.floor(((t*.5+o.grow*.3)%1)*16);drawProp(b,prop(b,'lens-rotor'+f,m=>graft(m,rotor(f/16),{yaw:Math.PI/2,size:.7}),0,1,{cam:side,size:z,light:near}),x,y,{night:dark,size:z});}
  }});
  scene.ground();
  // Lights lie on wet ground after dark.
  if(dark>.3){ctx.save();ctx.globalCompositeOperation='lighter';homes.forEach(([a,q,W],i)=>{const [x,y]=place(city,a*.86,q+16),z=zoomAt(q);glow(x,y,W*2.4*z,8*z,alpha(['#ff9a4a','#ff5a5a','#5fd0d6'][i%3],.3*dark*lights({sector:i%5})));});ctx.restore();}
  const person=(a,q,id,more,tall=11)=>{const z=zoomAt(q),s=tall*z/17/.98,[x,y]=place(city,a,q,terrain(a,q));if(Math.abs(x)>w+40)return;show(a,q,()=>{b.sun=glare;b.person(x,y,s,t+id,more.coat,false,1,id,more);},{r:1.4});};
  city.troupe={floor:terrain,zoom:(a,q)=>zoomAt(q),facing:(da,db)=>Math.atan2(-db,da),person:(a,q,id,{tall,...more})=>person(a,q,id,{coat:['#5b5f58','#6d4a43','#4a5a68','#7a6a4c'][id%4],...more},tall),
    print:(name,draw,x,y,k,{sun=.5}={})=>drawProp(b,prop(b,'lens-'+name,draw,0,1,{cam:side,size:k,light:near}),x,y,{night:dark,size:k,sun}),
    thing:(name,draw,a,q,{angle=0,turns=16,size=1}={})=>show(a,q,()=>{const [x,y]=place(city,a,q,terrain(a,q)),k=zoomAt(q)*size;drawProp(b,prop(b,'lens-'+name,draw,angle,turns,{cam:side,size:k,light:near}),x,y,{night:dark,size:k,sun:.5});},{r:4})};
  const d=1-dark,glare={dir:[-.4,.76,.5],key:[2*d+.18*night,1.12*d+.2*night,.6*d+.34*night],sky:[.34*d+.16*night,.28*d+.18*night,.3*d+.32*night],ground:[.24*d+.4*night,.15*d+.2*night,.11*d+.12*night],rim:[1.5*d+.8*night,.8*d+.45*night,.4*d+.3*night],shadow:.34};
  // Citizens cross the square, trade, and gather around the fire.
  const walks=[[[-150,238],[150,238]],[[-20,466],[-20,250]],[[118,414],[-116,420]],[[21,470],[21,120]],[[-66,350],[58,344]],[[-172,226],[-30,120]],[[60,280],[-64,276]],[[150,232],[24,40]]],crowd=clamp(Math.round(20*state.people/v.start*(.5+.6*hope)*(v.storm?.5:1)),state.people>0?3:0,38);
  for(let i=0;i<crowd;i++){
    const [p,r]=walks[i%8],off=(hash(i,60)-.5)*11,len=Math.hypot(r[0]-p[0],r[1]-p[1]),swing=t*13/len+i*1.9,k=.5+.5*Math.sin(swing),speed=Math.cos(swing),a=p[0]+(r[0]-p[0])*k+off*.5,q=p[1]+(r[1]-p[1])*k+off,e=clamp((speed+.2)/.4,0,1),turn=e*e*(3-2*e);
    person(a,q,i,{heading:toward(r[0]-p[0],(r[1]-p[1])*.49)+Math.PI*(1-turn),phase:(speed>=0?k:2-k)*strides(len*17/11,1),pace:Math.min(1,Math.abs(speed)*2.4),outfit:'worn',coat:['#5b5f58','#6d4a43','#4a5a68','#7a6a4c','#534a63'][i%5],mood:state.health,carry:i%5===1?'crate':null,wave:hope>.65&&i%4===0?Math.max(0,Math.sin(t*.6+i)*4-3):0});
  }
  const fires=[[-4,384,1],...(hope<.45?[[-64,300,1],[66,410,1],[40,236,1.1],[-92,236,1]]:[[74,276,.8]])];
  const circle=hope>.6?8:hope>.35?5:2;for(let i=0;i<circle&&state.people>0;i++){const f=(i+.35)/circle*TAU,a=-4+Math.cos(f)*15,q=384+Math.sin(f)*13;person(a,q,i+6,{action:i%3===1?'present':'stand',active:i===1?1:.3,heading:Math.atan2(Math.sin(f),-Math.cos(f)),outfit:'worn',coat:['#7a6a4c','#6d4a43','#4a6a68'][i%3],mood:state.health});}
  const guards=power>.02?Math.round(7*(1.15-hope)):0;for(let i=0;i<guards;i++){const s=t*.11+(i>>1)*2.1,k=Math.sin(s),dir=Math.cos(s)>0?1:-1;person(k*118+i%2*9,206-i%2*9,i+2,{heading:dir>0?0:Math.PI,phase:Math.abs(k)*8+t*.4,pace:Math.min(1,Math.abs(Math.cos(s))*2.4),outfit:'guard',mood:60},12);}
  const blaze=(a,q,s)=>show(a,q,()=>{const z=zoomAt(q)*s,[x,y]=place(city,a,q,terrain(a,q));ctx.save();ctx.globalCompositeOperation='lighter';glow(x,y-7*z,(46+3*Math.sin(t*9+a))*z,24*z,alpha('#ff7a24',.3+.2*dark));ctx.restore();drawProp(b,prop(b,'lens-barrel',models.barrel,0,1,{cam:side,size:z,light:near}),x,y,{night:dark,size:z,sun:.5});for(let k=0;k<5;k++){const H=(9+Math.sin(t*9+k*2+a)*3.4)*z,o=(k-2)*1.1*z,X=x+Math.sin(t*7+k)*1.6*z;poly([[x+o-1.8*z,y-6*z],[x+o-1.2*z,y-6*z-H*.5],[X+o*.4,y-6*z-H],[x+o+1.4*z,y-6*z-H*.45],[x+o+1.8*z,y-6*z]],['#ff5a1a','#ff8d2b','#ffd36a','#ffb53a','#ff6a1f'][k]);}
    for(let k=0;k<7;k++){const f=(k/7+t*.3)%1;oval(x+Math.sin(t*2+k*3)*6*z*f,y-(8+f*46)*z,.35*z,.35*z,alpha('#ffb45a',1-f));}});
  fires.forEach(f=>blaze(...f));
  // Hover traffic follows the avenue in lanes and levels; two that share both fly half the
  // avenue apart, so none passes through another. Haulers bring supplies.
  if(!v.dry)for(let i=0;i<Math.round(5+17*power);i++){
    const out=i%2,s=((hash(i%12,3)+Math.floor(i/12)*.5)*1150+t*(46+i%4*9))%1150,q=out?430-s:-720+s,a=(out?18:-18)+(i%3-1)*9,z=58+(i%4)*17+Math.sin(t*.7+i)*2,[x,y]=place(city,a,q,z),k=zoomAt(q),far=Math.exp(-Math.max(0,EYE[1]-q-300)/1100);
    show(a,q,()=>{const X=x-(out?1:-1)*0,c=out?'#ff4238':'#dff2ff';if(k>.75)drawProp(b,prop(b,'lens-hover',models.hover,out?-Math.PI/2:Math.PI/2,8,{cam:side,size:k,light:near}),X,y,{night:dark,size:k,fade:Math.min(1,far*1.4),sun:.5});ctx.save();ctx.globalCompositeOperation='lighter';for(const e of [-1.5,1.5])glow(X+e*k,y-k,5.4*k+.8,3.4*k+.8,alpha(c,(.45+.5*dark)*far));ctx.restore();},{z});
  }
  for(let i=0;i<4;i++){const out=i%2,s=(hash(i,9)*760+t*9*(.3+.7*power))%760,q=out?470-s:-290+s,a=out?11:-10,k=zoomAt(q),[x,y]=place(city,a,q,terrain(a,q));show(a,q,()=>drawProp(b,prop(b,'lens-hauler',models.hauler,out?-Math.PI/2:Math.PI/2,8,{cam:side,size:k,light:near}),x,y,{night:dark,size:k,sun:.35}));}
  scene.finish();
  ctx.save();
  for(const [a,q,z,s,n] of [[-318,-620,150,1.5,8],[540,-520,120,1.6,8],[70,-900,130,1.7,8],...(hope<.5?[[-212,150,66,.8,9],[190,-150,70,.9,9]]:[])])smoke(a,q,z,s,n);
  // Lanterns return with hope.
  if(hope>.45){const k=clamp((hope-.45)*3,0,1);for(const [p,r] of [[[-86,374,26],[92,364,28]],[[-96,300,20],[96,296,26]],[[-130,340,34],[-6,420,24]],[[128,330,30],[2,424,24]]]){
    const pts=Array.from({length:17},(_,i)=>{const f=i/16,[x,y]=place(city,p[0]+(r[0]-p[0])*f,p[1]+(r[1]-p[1])*f,p[2]+(r[2]-p[2])*f-Math.sin(f*Math.PI)*8);return [x,y+Math.sin(t*.9+i)*.6];});ctx.globalAlpha=k;line(pts,alpha('#2a1d18',.8),.9);
    pts.forEach(([x,y],i)=>{if(i%2===0)return;const c=['#ffb14d','#ff7d5a','#ffe08a'][(i>>1)%3];ctx.globalCompositeOperation='lighter';glow(x,y+4,19,18,alpha(c,.3+.35*dark));ctx.globalCompositeOperation='source-over';oval(x,y+4,2.7,3.5,c);});}ctx.globalAlpha=1;}
  // Searchlights sweep down from the Bastion.
  if(power>.03){ctx.globalCompositeOperation='lighter';for(const k of hope>.72?[0]:[0,1]){const [x,y]=place(city,-250+(k?26:-26),-296,292),s=Math.sin(t*.24+k*2.2),[X,Z]=place(city,k?60+s*210:-190+s*230,k?120:-10,0),r=30*zoomAt(k?120:-10),c=hope>.72?'#9ff5e2':'#ff5a44';glow(x,y,24,20,alpha(c,.5+.3*dark));poly([[x-1.5,y],[x+1.5,y],[X+r,Z],[X-r,Z]],grad(x,y,X,Z,alpha(c,.14+.16*dark),alpha(c,.02)));oval(X,Z,r,r*.24,alpha(c,.12));}ctx.globalCompositeOperation='source-over';}
  const flock=Math.round((power>.02?2:0)+7*(1-hope));
  for(let i=0;i<flock;i++){
    const f=t*(.13+i%3*.03)+i*1.3,a=190*Math.sin(f+i),q=190+150*Math.cos(f*1.3+i*2),z=74+(i%3)*22,k=zoomAt(q),[x,y]=place(city,a,q,z),[X,Z]=place(city,a+Math.sin(t*.8+i)*14,q,0),c=hope<.4?'#ff6a5a':'#c9f4ff';
    ctx.globalCompositeOperation='lighter';poly([[x-1,y],[x+1,y],[X+13*k,Z],[X-13*k,Z]],grad(0,y,0,Z,alpha(c,.12+.14*dark),alpha(c,.01)));glow(x,y,9*k,7*k,alpha(hope<.4?'#ff3d3d':'#6ff2ff',.55));ctx.globalCompositeOperation='source-over';drawProp(b,prop(b,'lens-drone',models.drone,f*2,24,{cam:side,size:k,light:near}),x,y,{night:dark,size:k,sun:.4});
  }
  // Dust drifts through in bands, and ash falls.
  for(let i=0;i<9;i++){const x=((i*331+t*(3+i%4*2))%2900)-1450,y=HORIZON+14+i*i*3.1;glow(x,y,420,20+i*6,alpha(mix(air,'#ffb070',.3*(1-night)),(.13-i*.009)*(1.2-hope*.5)*(1-night*.35)));}
  for(let i=0;i<70;i++){const k=.4+hash(i,1)*1.6,x=((hash(i,2)*2400+t*(16+k*14))%2400)-1200,y=((hash(i,3)*1300+t*(7+k*9))%1300)-650;if(Math.abs(x)<w&&Math.abs(y)<h)oval(x+Math.sin(t+i)*7,y,k,k*.7,i%6===0?alpha('#ff9a4a',.75):alpha(mix('#5a4840','#8a90a8',night),.4),t+i);}
  for(let i=0;i<12;i++){const f=t*.05+i*.12,x=((f*320+i*37)%2200)-1100,y=-250+Math.sin(f*2+i)*26+i%4*13,s=2.6+hash(i,2)*2,q=Math.sin(t*5+i)*s*.6;line([[x-s*1.6,y-q],[x-s*.5,y-.4],[x,y+s*.2],[x+s*.5,y-.4],[x+s*1.6,y-q]],alpha(mix('#2b1f24','#0a0a14',night),.75),.9);}
  ctx.restore();
  bloom(b,.07+.6*dark*(.4+.6*power));
  if(hope<.3)fill(-w,-h,2*w,2*h,alpha('#4a1216',.16*(1-hope/.3)));
}

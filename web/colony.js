import { S,chance,noise,paintS,panorama,rgb,surface } from './architect.js';
import { carLength,carWidth,traffic } from './traffic.js';
import { M,containers } from './blocks.js';
import { graft } from './ruins.js';
import { climateOf,lightOf } from './climate.js';
import { bloom,compose,draughtsman,place,plan,raise,route } from './cityscape.js';
import { boulder,fbm,heavens,peaks,ridge,sheet,smooth,soil } from './landscape.js';
import { airship,array,biosphere,capsule,control,gantry,greenhouse,hull,lander,landing,radio,rocket,rover,tunnel,vessel } from './habitat.js';
import { firmament } from './wilds.js';
import { stage } from './stage.js';
import { alpha,hash } from './skyline.js';
import { clamp } from '../src/scenario.js';

// The colony. On Mars it lies between tablelands, on the Moon among craters, and on
// Venus on a plateau above the clouds. New domes rise as the settlement grows.
const cam=panorama([0,690,196],960,-216);
const calm=(a,b)=>smooth(1.02,1.7,Math.hypot((a-10)/372,(b-70)/200));
// Tablelands as [a, b, radius, height]: loose slopes below, a cliff and a flat top.
const tables=list=>(a,b)=>{let h=0;for(const [x,y,r,tall] of list){if(Math.abs(a-x)>r*1.9||Math.abs(b-y)>r*1.9)continue;const d=(Math.hypot(a-x,(b-y)*1.08)+(fbm(a/r*2.2+x,b/r*2.2)-.5)*r*1.1)/r,k=.34*smooth(1.42,.96,d)+.5*smooth(1,.9,d)+.16*smooth(.7,.62,d);h=Math.max(h,tall*k);}return h;};
const pits=list=>(a,b)=>{let h=0;for(const [x,y,r,deep] of list){const d=Math.hypot(a-x,b-y)/r;if(d<1.9)h+=d<1?-deep*(1-d*d)**.8+deep*.34*d**6:deep*.34*Math.exp(-(((d-1)/.26)**2));}return h;};
const mesas=tables([[-560,-420,170,120],[-250,-860,230,190],[300,-700,150,130],[700,-560,200,170],[1080,-1080,330,300],[-1180,-900,330,280],[110,-1500,330,330],[-760,-1900,420,430],[1900,-2000,560,480],[820,-2300,430,460],[-2300,-2300,640,520]]),bowls=pits([[-392,-190,92,30],[470,-330,70,22],[130,-330,44,13],[-70,-420,60,17]]);
const craters=pits([[-396,-150,104,34],[446,-300,88,28],[120,-300,58,17],[-120,-420,92,26],[330,330,40,10],[-292,330,44,11],[760,-640,170,48],[-700,-620,190,54],[180,-820,150,40],[-1300,-1200,300,80],[1500,-1300,320,80],...Array.from({length:46},(_,i)=>{const q=300*(3000/300)**chance(i,3),x=(chance(3,i)-.5)*q*1.7,y=690-q;return [x,y,8+chance(i,7)**2*q*.05,2+chance(i,7)**2*q*.013];}).filter(([x,y,r])=>Math.hypot((x-10)/372,(y-70)/200)>1.1+r/300)]);
const swells=(a,b)=>{let h=0;for(const [x,y,r,t] of [[-900,-1500,900,330],[300,-2300,1300,470],[1400,-1700,900,360],[-2500,-2300,1300,560],[2900,-2500,1300,600],[-380,-1000,360,90],[800,-1080,460,130],[-1500,-1100,560,190]]){const d=Math.hypot(a-x,b-y)/r;if(d<1)h=Math.max(h,t*(1-d*d)**1.7*(.55+.9*fbm(a*.0034+x,b*.0034+y)));}return h;};
const islands=tables([[-760,-560,190,330],[560,-900,230,380],[-200,-1500,300,470],[1500,-1300,360,520],[-1700,-1700,480,620],[900,-2700,620,760],[-900,-3300,700,760]]);
const brink=(a,b)=>Math.hypot((a-6)/452,(b-190)/440)+(fbm(a*.012+3,b*.012)-.5)*.34;
const far=peaks([[-1700,-2900,520,1000],[600,-3400,560,1200],[2600,-3000,600,1200]],7);
const lands={
  mars:(a,b)=>calm(a,b)*(4+24*fbm(a*.006+2,b*.007)+7*ridge(a*.006,b*.019,3))+noise(a*.05,b*.05)*1.2+mesas(a,b)+bowls(a,b)+far(a,b),
  moon:(a,b)=>calm(a,b)*(3+20*fbm(a*.005+2,b*.005))+noise(a*.06,b*.06)*1.1+craters(a,b)+swells(a,b),
  venus:(a,b)=>calm(a,b)*(2+15*fbm(a*.007+2,b*.007))+noise(a*.05,b*.05)*1.1-190*smooth(.98,1.16,brink(a,b))+(brink(a,b)>1?islands(a,b):0)
};
const billow=(a,b)=>-46+30*fbm(a*.0052,b*.0052+4)+26*(1-Math.abs(2*noise(a*.016,b*.016)-1))*fbm(a*.004+9,b*.004)-smooth(400,900,b)*20;
const lots=[[34,198,25],[-126,206,24],[-214,2,21],[152,204,23],[176,-150,24],[-20,-128,26],[-262,96,20],[-176,-148,22],[-26,306,24]];
const rows=[[-246,182,42,9],[-238,216,40,9],[-226,250,38,9]];
const design=plan('colony',(c,kind)=>{
  const height=lands[kind],d=draughtsman(),light={...lightOf(c,cam,5.4),lamp:[.05,.03,.016],spill:[[0,0,0],[0,0,0],[0,0,0]]},dust=rgb(c.soil),floor=(a,b)=>height(a,b),at=(a,b)=>floor(a,b)-.3;
  const rut=(a,b)=>Math.min(Math.abs(b-132)+Math.max(0,Math.abs(a-12)-232),Math.abs(b-148)+Math.max(0,Math.abs(a-12)-232),Math.hypot(a-244,b-140)<14?0:99);
  const cloud=surface('cloud','#ffffff',{paint(u,v,L,H,base,s,o,a,b){const n=fbm(a*.02,b*.02,3),lit=[c.fire[0]*.62,c.fire[1]*.58,c.fire[2]*.6];paintS(lit,.6+.5*n);S.nu=(noise(a*.05,b*.05)-.5)*.7;S.nv=(noise(b*.05+5,a*.05)-.5)*.7;}});cloud.even=true;
  const ground=draughtsman().put([-9000,-9000,9000,700],m=>{
    sheet(m,cam,height,soil(c,{tall:460,seed:9,mark(a,b,z,near,to){
      if(near<=0||b<-260||b>420)return;const q=rut(a,b),n=noise(a*.5,b*.5);
      if(q<11){const tread=Math.min(Math.abs(q-3.4),Math.abs(q-5.6));to([dust[0]*.72,dust[1]*.72,dust[2]*.72],smooth(11,7,q+n*3)*.55);if(tread<1.1){to([dust[0]*.45,dust[1]*.45,dust[2]*.45],.6);S.nv+=((a*1.4)%1-.5)*.6;}}
      const camp=Math.hypot((a-0)/210,(b-60)/130);if(camp<1.2)to([dust[0]*.9,dust[1]*.9,dust[2]*.9],smooth(1.2,.7,camp+n*.2)*.35);
    }}),{wide:.94,cols:140,peaks:true});
    if(kind==='venus')sheet(m,cam,billow,cloud,{near:240,wide:.94,cols:110,skip:q=>q.every(p=>brink(p[0],p[1])<1&&height(p[0],p[1])>p[2]+3)});
    for(let i=0;i<230;i++){const q=230*(1500/230)**chance(i,11),[a,b]=cam.floor((chance(11,i)-.5)*2*(q*.74+20),q),e=Math.hypot((a-10)/300,(b-80)/150);if(e<1.05&&chance(i,2)<.93||rut(a,b)<14||lots.some(([x,y,r])=>Math.hypot(a-x,b-y)<r+17)||rows.some(([x,y,w])=>Math.abs(a-x)<w+12&&Math.abs(b-y)<17))continue;boulder(m,a,b,height(a,b),.8+chance(i,5)**3*(e<1.05?2:9),c.rock,i);}
    // Tunnels join the first domes.
    for(const [p,q] of [[[-22,40],[-150,82]],[[-22,40],[98,92]],[[-22,40],[-98,-62]],[[-22,40],[74,-46]],[[98,92],[176,36]]])tunnel(m,p,q,at((p[0]+q[0])/2,(p[1]+q[1])/2));
    landing(m,306,-28,at(306,-28),50);
  });
  const dome=(a,b,r,more,o={})=>d.put([a-r-3,b-r-3,a+r+3,b+r+3],m=>biosphere(m,a,b,at(a,b),r,o),more);
  dome(-22,40,46,{home:0},{seed:1});dome(-150,82,29,{home:1},{seed:2,kind:'living'});dome(98,92,27,{home:2},{seed:3,kind:'living'});dome(-98,-62,27,{home:3},{seed:4});
  d.put([60,-60,88,-32],m=>control(m,74,-46,at(74,-46)),{home:0});d.put([146,24,206,54],m=>capsule(m,176,36,at(176,36),24,8.4),{home:2});d.put([-300,-8,-248,16],m=>capsule(m,-274,2,at(-274,2),20,7.6),{home:3});
  lots.forEach(([a,b,r],i)=>dome(a,b,r,{grow:i+1,tall:6+r*.84,home:i+4,round:true,base:at(a,b)},{seed:i+7,kind:i%2?'garden':'living'}));
  rows.forEach(([a,b,w,e],i)=>d.put([a-w-2,b-e-2,a+w+7,b+e+2],m=>greenhouse(m,a,b,at(a,b),w,e),{farm:i+1}));
  for(let j=0;j<3;j++)for(let i=0;i<4;i++){const a=-420+i*34+j*8,b=-70+j*30;d.put([a-15,b-9,a+15,b+9],m=>array(m,a,b,at(a,b),13.6,7,8));}
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){const a=206+i*30,b=188+j*30;d.put([a-14,b-9,a+14,b+9],m=>array(m,a,b,at(a,b),13,7,8));}
  d.put([284,-50,328,-6,2],m=>rocket(m,306,-28,at(306,-28)+1.6,1.12),{ship:true});d.put([330,-34,342,-22,2],m=>gantry(m,336,-28,at(336,-28)+1,96));
  for(let i=0;i<4;i++)d.put([196+i*19-8,-84,196+i*19+8,-68],m=>vessel(m,196+i*19,-76,at(196,-76),6.6,25),{tank:i});
  for(const [a,b,r] of [[-226,-104,17],[-270,-60,9]])d.put([a-r,b-r,a+r,b+r],m=>graft(m,p=>radio(p,r),{a,b,z:at(a,b)}));
  for(let i=0;i<7;i++){const a=[236,254,272,238,-232,-216,228][i],b=[58,70,54,84,150,168,30][i];d.put([a-8,b-3,a+8,b+14],m=>graft(m,p=>containers(p,0,0,0,i+3),{a,b,z:at(a,b),size:.9}),{soft:true,when:.1+i*.12,feed:true,tall:0});}
  for(const [a,b] of [[-96,122],[40,122],[150,122],[-214,122],[228,122],[-40,162],[90,162],[-190,162],[262,8],[256,-66]])d.put([a-1,b-1,a+1,b+1],m=>{const z=at(a,b);m.bar([a,b,z],[a,b,z+9],.34,M.steel,6);m.box(a,b,z+9,1.2,1.2,1.6,M.bulb);m.box(a,b,z+10.6,1.5,1.5,.4,hull);},{lamp:true});
  return {ground,objects:d.objects,half:760,y:0,cam,light,survey:{sun:light.dir,cell:8,fine:1500,close:[0,90,420]}};
});
const loop=route([[-212,132],[236,132],[236,148],[-212,148]],7.8);
const cars={rover:rover('#e9e4d8'),hauler:rover('#d9d2c4',{cargo:true}),airship:airship(),amber:airship('#2f7f86'),lander};
export function colony(b,v,w,h){
  const {t,state,night,storm,frame,phase}=v,{glow,line,ctx,rect}=b,c=climateOf(v.pal,v.env),kind=c.name==='moon'?'moon':c.name==='venus'?'venus':'mars',height=lands[kind];
  const city=raise(b,v,'orbit|'+kind+c.key,design(c,kind)),air=clamp(state.stock/100,0,1),extra=v.env?Math.max(0,state.people/v.start-1)*2:0;
  // The ground's height, for views that model the high ground in detail.
  city.heightAt=lands[kind];
  heavens(b,v,w,h,c,cam,night,()=>firmament(b,v,cam,c,night));
  const {show,sunAt,...scene}=compose(b,v,city,{night,growth:o=>clamp(state.structures+extra-o.grow+1,0,1),keep:o=>clamp((air*1.05-o.when)*10,0,1),
    power:o=>state.people===0?0:o.home===undefined?1:air<.12||state.health<34&&o.home%2===1?.12:1,
    after:o=>{if(o.tank===undefined)return;const a=196+o.tank*19,z=height(196,-76)-.3,p=q=>place(city,a,-68.6,z+9.6+q*18),level=clamp(air*4-o.tank,0,1);if(level>.02){line([p(0),p(level)],level<.3&&o.tank===0?'#ff7a4a':'#6df5dc',2.1);const [x,y]=p(level*.5);glow(x,y,9,16,alpha('#6df5dc',.2+.35*night));}}
  }),actors=stage(b,v,city,c,{show,sunAt},height);
  scene.ground();
  // Rovers follow the road and leave dust behind.
  const rovers=[0,1,2].map(i=>({path:loop,at:i*310,speed:15-i*2,len:carLength('rover'),width:carWidth('rover')})),moving=traffic('colony|'+kind,rovers,t);
  for(let i=0;i<3;i++){const {s}=moving[i],[a,q,dir]=loop(s),name=i===1?'hauler':'rover';actors.thing(name,cars[name],a,q,{angle:dir,turns:32,shade:15,r:7});if(kind!=='moon')show(a,q-1,()=>{for(let k=1;k<9;k++){const [x,y]=place(city,...loop(s-k*7-6).slice(0,2),height(a,q)+1+k*.6),z=actors.zoom(a,q);glow(x,y,(4+k*2.4)*z,(2+k*1.2)*z,alpha(c.sand,.3*(1-k/9)*(1-night*.6)));}},{r:5});}
  // Crews walk between the domes, the farms and the ship.
  const paths=[[[-196,121],[-60,121]],[[-30,121],[110,121]],[[120,121],[226,117]],[[-180,158],[-60,158]],[[-20,158],[118,158]],[[196,100],[256,20]],[[-236,190],[-196,160]],[[-240,60],[-196,120]],[[40,104],[44,60]],[[-90,112],[-88,20]],[[210,160],[330,176]],[[232,-52],[262,-14]],[[-70,250],[70,250]]];
  const crew=clamp(Math.ceil(9*state.people/v.start),state.people>0?1:0,30);
  for(let i=0;i<crew;i++){const [p,q]=paths[(i*5)%13],off=(i%3-1)*2.4,len=Math.hypot(q[0]-p[0],q[1]-p[1]);actors.walk([p[0]+off,p[1]+off],[q[0]+off,q[1]+off],i,i*2.26+t*(kind==='moon'?9:13)/len,{tall:11,outfit:'suit',carry:i%4===2?'crate':null,wave:i%4===1?clamp(Math.sin(t*.7+i)*4-3,0,1):0,mood:state.health});}
  // A supply craft comes down on its jet.
  if(frame.events.some(e=>e.effect==='aid')){const z=clamp(1-phase*1.2,0,1)**2*230,[x,y]=place(city,236,86,height(236,86)+z+3),k=actors.zoom(236,86);actors.thing('lander',cars.lander,236,86,{lift:z,shade:z<8?16:0,r:10,size:1.1,sun:1});if(z>.4)show(236,86,()=>{ctx.save();ctx.globalCompositeOperation='lighter';glow(x,y+12*k,8*k,22*k,'#ffe7b0d0');glow(x,y+8*k,4*k,12*k,'#ffffffd0');ctx.restore();if(z<60&&kind!=='venus')for(let i=0;i<10;i++){const [X,Y]=place(city,236,86,height(236,86));glow(X+Math.cos(i)*26*k*(1-z/70),Y+Math.sin(i)*7*k,18*k,8*k,alpha(c.sand,.22*(1-z/60)));}},{r:10.5});}
  if(kind==='venus')[['airship',-300,-560,150,.05],['amber',250,-420,120,-.04],['airship',560,-1100,260,.03]].forEach(([n,a,q,z,s],i)=>{const x=a+Math.sin(t*s+i*2)*160,dir=Math.cos(t*s+i*2)*s>0?0:Math.PI;actors.thing(n,cars[n],x,q,{angle:dir,z,lift:Math.sin(t*.4+i)*4,r:30,sun:1});});
  // The flag of the colony.
  {const a=-60,q=112,z=height(a,q),k=actors.zoom(a,q),p=place(city,a,q,z),wind=kind==='moon'?0:1;show(a,q,()=>{line([p,[p[0],p[1]-26*k]],night>.5?'#8d93a6':'#e6e6e2',1.2*k);const f=[];for(let i=0;i<=6;i++)f.push([p[0]+i*2.4*k,p[1]-26*k+Math.sin(t*4*wind+i*.8)*i*.24*k]);for(let i=6;i>=0;i--)f.push([f[i][0],f[i][1]+8.4*k]);b.poly(f,night>.5?'#6f3a2a':'#e2703a');},{r:1});}
  scene.finish();
  // Loose dust drifts over the plain, and vapour leaves the ship.
  if(kind==='mars')for(let i=0;i<16;i++){const f=(t*(.018+hash(i,1)*.02)+hash(i,2))%1,x=(f-.5)*2*w*1.2,y=-150+hash(2,i)*330;glow(x,y,120+y*.2,5+y*.03+hash(i,5)*6,alpha(c.sand,(storm?.3:.1)*Math.sin(f*Math.PI)*(1-night*.7)));}
  if(kind==='venus')for(let i=0;i<12;i++){const f=(t*(.012+hash(i,1)*.012)+hash(i,2))%1,x=(f-.5)*2.4*w,y=-190+hash(2,i)*70;glow(x,y,190,12+hash(i,5)*14,alpha('#ffeac4',(storm?.4:.22)*Math.sin(f*Math.PI)*(1-night*.75)));}
  if(kind!=='moon'&&state.people>0){const [x,y]=place(city,296,-20,height(306,-28)+24),k=actors.zoom(300,-20);for(let i=0;i<6;i++){const f=(t*.16+i/6)%1;glow(x-f*26*k,y+f*8*k,(3+f*10)*k,(2+f*6)*k,alpha(night>.5?'#8a90a8':'#ffffff',.3*(1-f)));}}
  if(state.health<34)rect(-w,-h,2*w,2*h,alpha('#a8431f',.08));
  if(night>.02)bloom(b,night*.55);
}

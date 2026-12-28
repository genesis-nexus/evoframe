// Composable props in world coordinates. Only vocabulary IDs reach this module.
import { clamp, randomFrom } from '../src/scenario.js';
import { iso, TAU } from './art.js';
import { coworker } from './people.js';

const P=(a,d,z=0)=>iso(0,8,a,d,z);
const colors=['#ff795d','#ffc44b','#46e7cf','#e995ff','#fff0ad','#74b6ff'];
const smooth=x=>{const u=clamp(x,0,1);return u*u*(3-2*u);};
export function sceneTime(frame,phase,still){
  if(!frame.scene)return null;
  const p=still?(frame.scene.move==='close'?1:.58):clamp(phase,0,1);
  return {...frame.scene,p,has:key=>frame.scene.props.includes(key)};
}
function bunting(b,a,z,t,n){
  const point=f=>[a[0]+(z[0]-a[0])*f,a[1]+(z[1]-a[1])*f+20*Math.sin(f*Math.PI)];
  b.line(Array.from({length:35},(_,i)=>point(i/34)),'#352e47',1.9);
  for(let i=0;i<n;i++){
    const [x,y]=point((i+.5)/n),col=colors[i%colors.length];
    const tip=[x+2*Math.sin(i+t*2),y+18];
    b.poly([point((i+.1)/n),point((i+.9)/n),tip],col);
    b.poly([point((i+.1)/n),[x,y],tip],'#361a4827');
    b.glow(x,y,16,14,col+'bc');b.oval(x,y,2.3,2.3,'#fffdda');
  }
}
function balloons(b,x,y,t){
  for(let j=0;j<5;j++){
    const dx=(j-2)*13+3*Math.sin(t*1.4+j),dy=-95-24*(j%2)-12*(j===2)+4*Math.cos(t+j);
    const u=x+dx,v=y+dy,c=colors[j];
    b.line([[x,y],[x+dx*.5-4,y+dy*.52],[u,v+14]],'#fef2d2bb',.95);
    b.poly([[u,v+11],[u-3,v+18],[u+3,v+18]],c);
    b.oval(u,v,12,15,b.grad(u-10,v-13,u+9,v+15,'#fff8eb',c,c,'#753354'),dx*.009);
    b.oval(u-4,v-6,2.8,4.6,'#ffffffbb',.55);
  }
  b.box(x,y,5,5,4,'#ffce6a');
}
function cake(b,x,y,t){
  b.oval(x,y,25,12,'#f8f5ec');
  for(let i=0;i<2;i++){
    const r=21-i*5;
    b.oval(x,y,r,r*.45,'#ac4760');
    b.rect(x-r,y-10,r*2,10,'#eb7c8d');
    b.oval(x,y-8,r,r*.45,'#ffc2af');
    b.oval(x,y-11,r,r*.45,'#fff1d8');
    for(let k=0;k<5;k++)b.oval(x+Math.sin(k*1.3)*r*.8,y-13+Math.cos(k*1.3)*r*.34,2.3,2.4,'#b91455');
    y-=11;
  }
  for(let i=-1;i<=1;i++){
    const a=x+i*7,d=y+Math.abs(i)*3;
    b.line([[a,d],[a,d-11]],'#54cbcc',2.8);
    b.glow(a,d-14,12,17,'#ffcd45e0');b.oval(a,d-14,1.8,3+Math.sin(t*6+i)*.74,'#fffbbd');
  }
}
export function parcel(b,x,y,r=12){
  b.box(x,y,r,r*.8,r*1.4,'#eab77f','#ce8a50','#9b5a30');
  b.line([[x-r*1.1,y-r*1.65],[x+r*.42,y-r*.98],[x+r*.42,y+r*.33]],'#fff3b3',3.2);
  b.rect(x-r*1.4,y-r*1.1,7,4,'#fcf1dc');
}
function easel(b,x,y){
  for(const k of [-1,1])b.line([[x+k*24,y],[x+k*6,y-77]],'#ad7548',4);
  b.rect(x-28,y-69,56,40,'#173246');b.rect(x-26,y-68,52,36,'#d8ebe6');
  b.line([[x-19,y-51],[x-7,y-56],[x+3,y-49],[x+17,y-61]],'#1a8278',3);
  for(let j=0;j<4;j++)b.rect(x-19+j*10,y-41-j*2,6,6+j*2,j===2?'#d86646':'#2f9daa');
}
function lantern(b,x,y,t){
  b.glow(x,y,35,35,'#ff8e3e99');
  b.oval(x,y,10,14,b.grad(x-10,y,x+10,y,'#eb5741','#ffe18a','#ffb647','#a33934'));
  for(let j=-2;j<=2;j++)b.line([[x-9,y+j*4],[x+9,y+j*4]],'#b2352039',1);
  b.rect(x-4,y-15,8,3,'#622d3a');b.rect(x-4,y+12,8,3,'#622d3a');
  b.line([[x,y+15],[x+2*Math.sin(t),y+23]],'#fcaa47',2);
}
function beacon(b,x,y,t){
  const pulse=.8+.15*Math.cos(t*3);
  b.glow(x,y,77*pulse,50,'#ff321ebf');
  b.rect(x-9,y-3,18,6,'#ff6640');b.rect(x-7,y-2,14,3,'#fff6a9');
}
function streamers(b,v,width,height){
  const random=randomFrom(v.cue.seed);
  for(let i=0;i<145;i++){
    const cycle=(random()+v.cue.p*(.8+random()*.45))%1;
    const x=(random()-.5)*width+19*Math.sin(i+v.t*2),y=height*(cycle-.74);
    const a=TAU*cycle*3+random()*TAU;
    const len=2+random()*5;
    b.line([[x,y],[x+len*Math.cos(a),y+len*Math.sin(a)]],colors[i%colors.length],1+2*random());
  }
}
function spark(b,x,y,p,seed){
  const rng=randomFrom(seed);
  for(let i=0;i<46;i++){
    const a=rng()*TAU,r=(.35+.65*rng())*74*p;
    const pt=s=>[x+s*r*Math.cos(a),y+s*r*Math.sin(a)+p*p*31];
    b.line([pt(.81),pt(1)],colors[i%colors.length],2*(1-p)+.3);
  }
}
function scaffolding(b,x,y,t){
  for(const k of [-1,1]){
    b.line([[x+k*31,y],[x+k*31,y-110]],'#34465b',4.8);
    b.line([[x+k*31,y],[x+k*31,y-108]],'#ffcb64',2.5);
    for(let j=0;j<2;j++)b.line([[x+k*31,y-j*47],[x-k*31,y-j*47-47]],'#ffc272',2.4);
  }
  for(let j=0;j<3;j++){
    const g=y-j*47;b.line([[x-36,g],[x+36,g]],'#37394a',7);
    for(let i=-4;i<5;i+=2)b.line([[x+i*8,g+1.5],[x+i*8+5,g-2]],'#ffbf43',3.5);
  }
  beacon(b,x+30,y-110,t);
}
function exitDoor(b,v){
  const p=(a,z)=>P(a,185,z),{poly,line}=b;
  // A gate on the open side of the section.
  for(const j of [-1,1])line([p(-86+j*25,0),p(-86+j*25,85)],'#4a5c69',4);
  poly([p(-111,83),p(-61,83),p(-61,100),p(-111,100)],'#137362');
  const [x,y]=p(-86,91);
  b.glow(x,y,40,22,'#1af5bb51');
  line([[x+10,y+4],[x-8,y-4]],'#b8ffeb',2.6);
  line([[x-3,y+3],[x-9,y-5],[x,y-7]],'#b8ffeb',2.6);
}
export function officeSet(b,v,add,plant){
  const c=v.cue;
  if(!c)return;
  const {t}=v;
  if(c.has('bunting')){
    bunting(b,P(-235,173,132),P(-236,-177,144),t,15);
    bunting(b,P(-236,-177,144),P(221,-179,137),t,18);
  }
  if(c.has('lanterns'))for(let i=0;i<7;i++){
    const x=-183+59*i,d=-143+(i%2)*32,u=110+8*Math.sin(i+t);
    b.line([P(x,d,146),P(x,d,u)],'#ffcb8c',1);
    lantern(b,...P(x,d,u),t+i);
  }
  if(c.has('balloons')){
    add(-115,()=>balloons(b,...P(-211,48),t));
    add(245,()=>balloons(b,...P(218,67),t+4));
  }
  if(c.has('easel'))add(-178,()=>easel(b,...P(-129,24)));
  if(c.has('plants'))for(let i=0;i<7;i++)add(i*29-60,()=>plant(b,...P(-55+i*43,133),.55+.21*(i%3),t));
  if(c.has('crates'))for(let j=0;j<3;j++)add(132+j*20,()=>parcel(b,...P(3+31*j,149),10+j));
  if(c.has('scaffold'))add(280,()=>scaffolding(b,...P(215,61),t));
  if(['leave','close','arrive'].includes(c.move))add(105,()=>exitDoor(b,v));
  if(c.move==='leave'||c.move==='close'){
    const count=c.move==='close'?Math.min(4,v.run.frames[v.frame.t-1].state.people):1;
    for(let i=0;i<count;i++){
      const p=clamp((c.p-i*.081)/.73,0,1);
      if(p>=1)continue;
      const d=-78+267*smooth((p-.19)/.81),a=-44-41*smooth(p/.32)+(i%2)*12;
      add(a+d,()=>{
        b.ctx.save();b.ctx.globalAlpha=1-smooth((p-.89)*10);
        coworker(b,...P(a,d),[4,9,10,3][i],t,{action:p<.16?'present':'carry',phase:(d-a)*.19,mood:27});
        b.ctx.restore();
      });
    }
  }
}
export function meetingSet(b,v,count,normal){
  const c=v.cue;
  if(!c||!['cheer','debate','gather','present'].includes(c.move)&&!c.has('cake'))return normal(count);
  const {t}=v;
  const push=c.move==='debate'?smooth((c.p-.47)*2.3):0;
  const actor=(i,x,d,face)=>{
    if(i>=count)return;
    const start=[[-205,81],[-117,71],[-153,28],[-91,71],[-92,125]][i];
    const a0=smooth((c.p-i*.024)*4);
    x=start[0]+(x-start[0])*a0;d=start[1]+(d-start[1])*a0;
    const a=a0<.95||c.move==='debate'&&push>.08?'walk':c.move==='gather'?'talk':c.move;
    coworker(b,...P(x,d),[9,10,11,8,5,6][i],t,{action:a,phase:push*8+a0*7,facing:face,mood:v.state.health});
  };
  // Park the round table beside the wall, open up the centre for a group.
  const slide=smooth(c.p*4);
  const centre=P(-159-27*slide,94-56*slide);
  b.oval(...centre,36,15,'#142c4a5c');
  b.box(...centre,5,5,26,'#526576');b.oval(centre[0],centre[1]-27,40,19,'#d89965');
  b.oval(centre[0],centre[1]-30,40,18,'#ffddae');
  if(c.has('cake'))cake(b,centre[0],centre[1]-31,t);
  actor(2,-139,51,1);actor(0,-194,114+push*30,push>.13?1:-1);
  actor(1,-133+push*37,97-push*35,push>.13?-1:1);
  actor(3,-128,150,1);actor(4,-88,139,1);
  if(c.has('dispute')){
    const [x,y]=P(-161,103,101);
    for(const k of [-1,1]){
      b.line([[x+k*11,y+4],[x+k*24,y-12],[x+k*19,y-1],[x+k*33,y-7]],'#ffb54e',3.5);
    }
  }
}
export function sceneFinish(b,v,w,h,tower=false){
  const c=v.cue;
  if(!c)return;
  const {t}=v,office=v.world==='office',scale=tower?.45:1;
  if(c.light==='emergency'||c.light==='dark'){
    b.rect(-w,-h,2*w,2*h,c.light==='emergency'?'#020821af':'#050b1b80');
    if(c.has('beacons')){
      if(tower)for(let j=0;j<7;j++)beacon(b,-7,134-j*54,t+j);
      else for(let j=-1;j<=1;j++)beacon(b,j*249,-104+Math.abs(j)*46,t+j);
      b.glow(0,32,300,98,'#ff3a222a');
    }
    return;
  }
  if(c.light!=='daylight'){
    const light={warm:'#ffab49',cool:'#5ea7ff',rose:'#ff50ae'}[c.light];
    b.glow(-142*scale,-47,375*scale,252,light+'51');
    b.glow(160*scale,0,343*scale,239,c.light==='rose'?'#774bfe59':light+'2b');
  }
  if(!office&&v.frame.journal[0].origin==='outcome')return;
  if(tower||!office){
    if(c.has('balloons'))balloons(b,147*scale,45,t);
    if(c.has('bunting'))bunting(b,[-206*scale,-139],[201*scale,-143],t,15);
    if(c.has('scaffold')&&v.world!=='wild')scaffolding(b,tower?96:220,tower?-104:111,t);
    if(c.has('lanterns'))for(let i=0;i<9;i++)lantern(b,scale*(i-4)*51,-186+36*Math.cos(i+t*.8),t+i);
    if(c.has('crates')&&v.world!=='wild')for(let i=0;i<3;i++)parcel(b,(44+31*i)*scale,tower?249:148+4*i,tower?7:11);
    if(c.has('cake')&&v.world!=='wild')cake(b,48*scale,117,t);
    if(c.has('plants')&&!tower)for(let i=0;i<4;i++)b.pine(-212+25*i,81+12*i,.65,i);
    if(c.has('easel')&&!tower&&v.world!=='wild')easel(b,-101,110);
    if(c.move==='cheer')for(let j=0;j<3;j++)spark(b,(j-1)*184*scale,-173+26*Math.cos(3*j),(c.p+j*.24)%1,c.seed+j);
  }
  if(c.has('confetti'))streamers(b,v,760*scale,tower?530:360);
}

// Reposition existing passers-by (or animals) instead of inventing a crowd.
// Idle citizens stay on their usual routes. The same time yields the same pose.
export function groupPose(v,i,x,y,facing=1){
  const c=v.cue,e=v.frame.journal?.[0],normal={x,y,facing,action:'walk'};
  if(!c||!['agent','schedule'].includes(e.origin)||c.move==='work'||i>=8)return normal;
  const [u,d]=({city:[0,110],orbit:[53,79],island:[-173,91],wild:[166,78]})[v.world];
  const spread=c.move==='debate'?(1+smooth((c.p-.46)*2.5)):1;
  const angle=i*2.4;
  const a=smooth(c.p*3)*smooth((1-c.p)*4);
  const walking=['carry','arrive','leave','build'].includes(c.move);
  const px=walking?u-80+160*((c.p+i*.21)%1):u+spread*47*Math.cos(angle);
  const py=walking?d+6*(i%4):d+20*Math.sin(angle);
  const action=walking?(c.move==='carry'?'carry':'walk'):a<.9?'walk':c.move==='gather'?'talk':c.move;
  const rise=c.move==='cheer'?Math.max(0,Math.sin(5*v.t+i))*5:0;
  return {x:x+(px-x)*a,y:y+(py-y-rise)*a,facing:walking||px<u?-1:1,action};
}

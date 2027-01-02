import { chance,level,noise,panorama,rgb,small,surface } from './architect.js';
import { herd } from './traffic.js';
import { climateOf,lightOf } from './climate.js';
import { bloom,compose,draughtsman,drawProp,place,plan,prop,raise } from './cityscape.js';
import { blob,boulder,broadleaf,fbm,glitter,globe,heavens,openWater,peaks,pine,sheet,smooth,soil,water,woods } from './landscape.js';
import { TAU } from './art.js';
import { alpha,hash } from './skyline.js';
import { clamp } from '../src/scenario.js';

// Pine valley. A lake lies under high peaks. Forage grows as shrubs and flowers, and a
// healthy habitat keeps the forest dense. The herd grazes on the near meadow.
export const EYE=[0,760,212],cam=panorama(EYE,900,-222),side=level(.28);
const zoomAt=b=>cam.focal/(EYE[1]-b);
const summits=peaks([[-760,-1380,560,820],[-120,-1760,700,900],[520,-1420,520,760],[1240,-1700,640,980],[-1560,-1500,600,900],[-1240,-760,300,560],[1180,-720,280,600],[2300,-1900,620,1100],[-2600,-1900,640,1200]],3);
const lake=(a,b)=>Math.hypot((a+70+34*Math.sin(b*.012))/(238+44*Math.sin(b*.02+1)),(b+118)/172)-1-(noise(a*.02,b*.02)-.5)*.22;
const riverAt=b=>-176-78*Math.sin((b-30)*.0085)-(b-30)*.42;
const river=(a,b)=>b<-10?9:(Math.abs(a-riverAt(b))-(17+(b>300?6:0)))/46;
export function terrain(a,b){
  const lk=lake(a,b),rv=river(a,b),wet=Math.min(lk,rv),rise=smooth(250,900,Math.abs(a+20)-Math.max(0,-b)*.06),back=smooth(-260,-760,b),hills=rise*(74+90*fbm(a*.004+4,b*.004))+back*(30+80*fbm(a*.003,b*.003+7));
  const roll=4.5+11*fbm(a*.009+2,b*.009)+noise(a*.05,b*.05)*1.6,shore=Math.min(smooth(-.02,.36,lk),smooth(-.02,.85,rv));
  // The river's banks slope gently for about 40 units, so they never stand as a wall.
  return (wet<0?Math.max(-9,wet*26):0)+shore*(roll+hills)+summits(a,b);
}
// Boulders along the lake and the river. The 3D view keeps its foxes off them.
let rocks=null;
function stones(){
  if(rocks)return rocks;rocks=[];
  for(let i=0;i<150;i++){const a=(chance(i,2)-.5)*900,b=-300+chance(2,i)*820,w=Math.min(lake(a,b),river(a,b));if(w>.24||w<-.05)continue;rocks.push({a,b,r:1.4+chance(i,7)**2*7,i});}
  return rocks;
}
// Where the trees near the eye stand, and the new growth and forage on the meadow. The
// scene draws them there, and the herd keeps its walks clear of them.
let standing=null;
function loners(){
  if(standing)return standing;standing=[];
  for(let i=0;i<760&&standing.length<150;i++){
    const q=190*(700/190)**chance(i,41),[a,b]=cam.floor((chance(41,i)-.5)*2*(q*.74+20),q);if(!free(a,b,.14)||meadow(a,b)>.12||q<205&&Math.abs(a)<92)continue;if(fbm(a*.01+8,b*.01)<.36+.1*chance(i,3))continue;
    standing.push({a,b,s:1.05+chance(i,9)*.6,i,n:standing.length});
  }
  return standing;
}
const GROWTH=[[330,80],[392,190],[300,330],[120,96],[196,60],[428,300],[70,392],[368,410],[250,30]];
const FORAGE=Array.from({length:26},(_,i)=>[56+chance(i,51)*380,44+chance(51,i)*390]);
const clearOf=(a,b,room)=>loners().every(t=>Math.hypot(a-t.a,b-t.b)>7*t.s+room)&&GROWTH.every(([x,y])=>Math.hypot(a-x,b-y)>15+room)&&FORAGE.every(([x,y])=>Math.hypot(a-x,b-y)>9+room);
const meadow=(a,b)=>smooth(24,70,a)*smooth(470,400,a)*smooth(20,70,b)*smooth(470,400,b);
const free=(a,b,q=0)=>Math.min(lake(a,b),river(a,b))>.1+q;
// A deer in one of 16 poses of a walk, or standing (phase null). In the walk each leg
// pushes back along the ground for most of its beat and swings forward lifted, left hind,
// left fore, right hind and right fore in turn. Hind legs bend at the hock, forelegs at
// the knee, so the hooves rise and fold under as they would.
export const GAIT=16;
export function deer(phase,{grazing=0,antlers=false}={}){
  const coat=surface('plain','#96613a',{grain:.3}),pale=surface('plain','#d9bc94',{grain:.2}),dark=surface('plain','#3a2a22'),bone=surface('plain','#cdb691');
  const p=phase===null?null:phase/GAIT,bob=p===null?0:Math.sin(p*TAU*2)*.22;
  return m=>{
    blob(m,-.6,0,10.4+bob,6.2,2.7,3.1,coat,[7,11]);blob(m,3.4,0,10.9+bob,3.4,2.5,3.1,coat,[6,10]);blob(m,-1,0,9.1+bob,5,2.2,2.2,pale,[5,9]);
    const nx=grazing?9.6:8.2,nz=grazing?5.4:15.4+bob*1.4,hx=nx+(grazing?2.4:2.4),hz=nz-(grazing?2.6:.3);
    m.bar([4.6,0,11.4+bob],[nx,0,nz],1.45,coat,8);blob(m,hx,0,hz,2.4,1.05,1.15,coat,[5,8]);blob(m,hx+1.9,0,hz-.3,.7,.6,.6,dark,[4,6]);
    for(const s of [-1,1]){m.bar([hx-1.3,s*.7,hz+.7],[hx-2.2,s*2,hz+1.9],.42,coat,5);if(antlers){m.bar([hx-.8,s*.5,hz+1],[hx-2,s*2.2,hz+4.6],.24,bone,4);m.bar([hx-2,s*2.2,hz+4.6],[hx-.8,s*3.1,hz+7.4],.2,bone,4);m.bar([hx-1.6,s*1.6,hz+3.2],[hx+.4,s*1.9,hz+5],.17,bone,4);m.bar([hx-2,s*2.2,hz+4.6],[hx-3.2,s*2.9,hz+6.4],.17,bone,4);}}
    for(const [x,s,o,hind] of [[-4.6,1.3,0,true],[4.2,1.3,.25,false],[-4.6,-1.3,.5,true],[4.2,-1.3,.75,false]]){
      // Where the hoof is in its beat: on the ground moving back, or lifted moving forward.
      let fx=0,lift=0;
      if(p!==null){const u=((p+o)%1+1)%1;if(u<.62){fx=1.9-3.8*u/.62;}else{const w=(u-.62)/.38;fx=-1.9+3.8*(w*w*(3-2*w));lift=Math.sin(w*Math.PI)*(hind?1.5:1.9);}}
      const top=[x,s,9.3+bob],foot=[x+fx,s,lift+.35],up=hind?4.9:4.5,low=hind?5.1:5.0;
      const dx=foot[0]-top[0],dz=foot[2]-top[2],d=Math.min(Math.hypot(dx,dz),up+low-.05),k=(up*up-low*low+d*d)/(2*d),h=Math.sqrt(Math.max(0,up*up-k*k)),ux=dx/Math.hypot(dx,dz),uz=dz/Math.hypot(dx,dz),bend=hind?-1:1;
      const joint=[top[0]+ux*k-uz*h*bend,s,top[2]+uz*k+ux*h*bend];
      m.bar(top,joint,hind?.9:.72,coat,6);m.bar(joint,foot,.4,coat,5);m.bar(foot,[foot[0]+.55,s,foot[2]-.35],.48,dark,5);
    }
    blob(m,-6.7,0,11.4+bob,1,.7,1.4,pale,[4,6]);
  };
}
// Each deer walks a loop around its part of the meadow, stopping to graze or look up.
// Its hooves keep time with the ground it covers, so a walking deer never slides.
const STRIDE=7.4,PACE=4.4,loops=new Map();
function roam(i,home,spread){
  if(!loops.has(i)){
    // Small loops spread around the herd's home, so that deer rarely walk through each other.
    const q=i*2.4,ok=(a,b)=>a>40&&a<452&&b>34&&b<462&&free(a,b,.12)&&clearOf(a,b,11);
    let cx=home[0]+Math.cos(q)*spread,cy=home[1]+Math.sin(q)*spread*.8;
    for(let k=0;k<12&&!ok(cx,cy);k++){cx+=(home[0]-cx)*.25;cy+=(home[1]-cy)*.25;}
    let r=11+hash(i,12)*15;const safe=r=>Array.from({length:28},(_,k)=>k/28*TAU).every(q=>ok(cx+Math.cos(q)*r,cy+Math.sin(q)*r*.8));
    while(r>4&&!safe(r))r*=.86;
    loops.set(i,{cx,cy,r:Math.max(r,4),turn:i%2?1:-1,start:hash(i,11)*TAU,period:26+hash(i,5)*18,walk:.3+hash(i,6)*.22,offset:hash(i,7)*40});
  }
  return loops.get(i);
}
export function herdAt(i,home,spread,t){
  const L=roam(i,home,spread),walk=L.period*L.walk,clock=t+L.offset,lap=Math.floor(clock/L.period),u=clock-lap*L.period;
  // Each walk eases in and out, and covers PACE × walk.
  const x=Math.min(u/walk,1),gone=PACE*walk*(lap+x-Math.sin(x*TAU)/TAU),moving=u<walk;
  const q=L.start+L.turn*gone/L.r,a=L.cx+Math.cos(q)*L.r,b=L.cy+Math.sin(q)*L.r*.8;
  const angle=Math.atan2(Math.cos(q)*.8*L.turn,-Math.sin(q)*L.turn);
  // It lowers its head to graze and lifts it again over a second or two, and at times looks
  // aside: 1 is down in the grass, 0 up, and below that turned. Only the 3D view shows it.
  const mood=Math.sin(clock*.23+i*1.7),rest=moving?0:smooth(0,1.4,u-walk)*smooth(0,1.4,L.period-u),head=rest*(mood>-.5?smooth(-.5,-.12,mood)*(.95+.05*Math.sin(clock*1.9+i)):-smooth(-.5,-.72,mood)*(.5-.5*Math.cos(clock*.8+i)));
  return {a,b,angle,head,phase:moving&&x>.02&&x<.98?Math.floor(((gone/STRIDE)%1+1)%1*GAIT)%GAIT:null,stride:((gone/STRIDE)%1+1)%1,graze:!moving&&Math.sin(clock*.23+i*1.7)>-.35};
}
const design=plan('wilds',(c)=>{
  const d=draughtsman(),light={...lightOf(c,cam,9.6),lamp:[0,0,0],spill:[[0,0,0],[0,0,0],[0,0,0]]};
  const ground=draughtsman().put([-9000,-9000,9000,700],m=>{
    sheet(m,cam,terrain,soil(c,{tall:420,seed:2,mark(a,b,z,near,to){const g=meadow(a,b);if(g>0&&near>.1&&!c.barren){const k=noise(a*.18,b*.5);if(k>.62)to(rgb(c.meadow),g*.5);}}}),{wide:.92,cols:136,peaks:true});
    sheet(m,cam,()=>0,water(c,(a,b)=>-terrain(a,b),{calm:.9,drain:7.4}),{wide:.92,cols:110,far:1400,skip:q=>q.every(p=>terrain(p[0],p[1])>1.6)});
    // Woods climb the slopes, and stones line the shore.
    woods(m,cam,c,terrain,(a,b,q)=>{if(!free(a,b,.12)||q<640)return 0;const z=terrain(a,b);return z>270?0:smooth(.36,.5,fbm(a*.007+8,b*.007))*(z>190?.55:1)*.97+.05;},{count:3600,seed:4,near:640,far:2100,size:1.25,mixed:c.palms?.6:.24});
    for(const {a,b,r,i} of stones())boulder(m,a,b,terrain(a,b),r,c.rock,i);
  });
  const tree=(a,b,s,i,when)=>d.put([a-6*s,b-6*s,a+6*s,b+6*s],m=>(chance(i,31)<(c.palms?.5:.24)?broadleaf(m,a,b,terrain(a,b)-.6,s*1.05,c.leaves[i%3],i):pine(m,a,b,terrain(a,b)-.6,s,c.needles[i%3],i,0)),when===undefined?{tree:true}:{soft:true,when,tall:0,tree:true});
  // Trees near the eye stand alone, so that the herd can walk between them.
  for(const {a,b,s,i,n} of loners())tree(a,b,s,i,n%3?undefined:.12+(n%11)*.075);
  // New growth and forage spread over the meadow.
  for(let i=0;i<9;i++){const a=[330,392,300,120,196,428,70,368,250][i],b=[80,190,330,96,60,300,392,410,30][i];d.put([a-14,b-14,a+14,b+14],m=>{for(let k=0;k<4;k++)pine(m,a+Math.cos(k*1.7+i)*9,b+Math.sin(k*1.7+i)*9,terrain(a,b)-.5,.42+chance(i,k)*.22,c.needles[k%3],i*5+k,0);},{soft:true,from:i+1,tall:0});}
  for(let i=0;i<26;i++){const a=56+chance(i,51)*380,b=44+chance(51,i)*390;d.put([a-7,b-7,a+7,b+7],m=>{for(let k=0;k<6;k++){const x=a+(chance(i,k+3)-.5)*13,y=b+(chance(k+3,i)-.5)*13,z=terrain(x,y);const wide=1.6+chance(k,i)*1.4;if(m.planted)m.planted.push([2,x,y,z-.2,wide*1.15,c.leaves[(i+k)%3],i*7+k,0]);else blob(m,x,y,z+.8,wide,1.6,1.3+chance(i+1,k),surface('leaf',c.leaves[(i+k)%3]),[5,8],.2,i+k);if(!c.light.snow)for(let q=0;q<3;q++)m.turned(x+(chance(q,k)-.5)*5,y+(chance(k,q+i)-.5)*5,terrain(x,y),[[.12,0],[.12,2.2],[.75,2.4],[0,3]],flower[(i+q)%4],{sides:6});}},{soft:true,when:.08+i*.034,feed:true,tall:0});}
  return {ground,objects:d.objects,half:820,y:0,cam,light,survey:{sun:light.dir,cell:8,fine:1500,close:[60,250,400]}};
});
const flower=['#f2c230','#e8693c','#f3ead6','#c56ab8'].map(c=>surface('plain',c));
const shine=light=>({...small,dir:light.dir,sun:light.sun,sky:light.sky,bounce:light.bounce,moon:light.moon,lamp:[.03,.018,.01],spill:[[0,0,0],[0,0,0],[0,0,0]]});
let ripples=null;
export function wilds(b,v,w,h){
  const {t,state,night,storm}=v,{glow,line,ctx}=b,c=climateOf(v.pal,v.env);
  const city=raise(b,v,'wild|'+c.key,design(c)),feed=clamp(state.stock/100,0,1),life=clamp(state.health/100,0,1),props=city.props??=shine(city.light);
  heavens(b,v,w,h,c,cam,night,()=>firmament(b,v,cam,c,night));
  city.floorAt=city.heightAt=terrain;city.stones=stones;const {show,sunAt,...scene}=compose(b,v,city,{night,keep:o=>o.from?clamp(state.structures-o.from+1,0,1):clamp(((o.feed?feed:life)*1.06-o.when)*9,0,1)});
  scene.ground();
  glitter(b,cam,ripples??=openWater(cam,terrain,{count:170,near:260,far:1000,wide:.5}),t,night);
  // The outflow keeps moving: small soft highlights drift downstream and catch the light
  // as the surface turns, as on real running water.
  if(!c.light.snow){ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<120;i++){const q=(hash(i,9)+t*(.016+.006*hash(i,4)))%1,y=30+q*430,a=riverAt(y)+(hash(i,3)-.5)*26,[X,Y]=place(city,a,y,0),k=zoomAt(y),sheen=Math.max(0,Math.sin(t*(1.1+hash(i,5))+i*2.3));if(Math.abs(X)<w+20&&sheen>.15)glow(X,Y,(2.2+3*hash(i,6))*k,.55*k,alpha('#eafcff',.16*sheen*Math.sin(q*Math.PI)*(1-night*.6)));}ctx.restore();}
  // The herd. Some graze, some wander, and all of them face the way they go.
  const count=clamp(Math.ceil(state.people/v.start*15),state.people>0?1:0,52);
  // Each deer keeps its own room: one that comes close steps aside, then goes back to its walk.
  const walks=herd('wild|'+count,count,(i,time)=>herdAt(i,[[150,250],[270,190],[330,330],[196,380],[110,140]][i%5],26+Math.floor(i/5)*17,time),t,{room:9});
  for(let i=0;i<count;i++){
    const {a,b:y,angle,phase,stride,graze,head}=walks[i];
    if(terrain(a,y)<(city.light.flood?.z??-99))continue;
    const stag=i%6===1,z=zoomAt(y),[X,Y]=place(city,a,y,terrain(a,y)),size=z*(.86+hash(i,8)*.26)*(i%7===4?.68:1);
    // Off the sides of the view, judged from the floor point.
    if(Math.abs(cam.x(a,y))>w+40)continue;
    show(a,y,()=>{const sun=sunAt(a,y,terrain(a,y)+6);glow(X-1.5*size,Y+.4*size,10*size,4*size,alpha('#0c1420',.42*(1-night*.5)));drawProp(b,prop(b,'deer'+(stag?'s':'')+(phase??'g'+(graze?1:0)),deer(phase,{grazing:phase===null&&graze,antlers:stag}),angle,16,{cam:side,size,light:props,stride:phase===null?null:stride,head}),X,Y,{night,size,sun});},{r:4});
  }
  city.troupe={zoom:(a,q)=>zoomAt(q),print:(name,draw,x,y,k,{sun=1}={})=>drawProp(b,prop(b,name,draw,0,1,{cam:side,size:k,light:props}),x,y,{night,size:k,sun}),
    animal:(a,q,i,{angle,walk,travel=t,graze=false})=>show(a,q,()=>{const [X,Y]=place(city,a,q,terrain(a,q)),z=zoomAt(q),size=z*(.9+hash(i,8)*.24),phase=walk?Math.floor(((travel*1.4%1)+1)%1*GAIT):null;glow(X-1.5*size,Y+.4*size,10*size,4*size,alpha('#0c1420',.42*(1-night*.5)));drawProp(b,prop(b,'deer'+(i%3===1?'s':'')+(phase??'g'+Number(graze)),deer(phase,{grazing:graze&&phase===null,antlers:i%3===1}),angle,16,{cam:side,size,light:props}),X,Y,{night,size,sun:sunAt(a,q,terrain(a,q)+6)});},{r:4})};
  scene.finish();
  // Birds circle over the lake, and mist lies on it in the morning.
  if(night<.75)for(let i=0;i<9;i++){const f=t*.12+i*.5,X=-90+330*Math.sin(f+i*.2),Y=-150+34*Math.cos(f*1.4+i),s=2.4+hash(i,4)*1.6,q=Math.sin(t*5+i)*s*.7;line([[X-s*1.7,Y-q],[X-s*.5,Y-.3],[X,Y+s*.24],[X+s*.5,Y-.3],[X+s*1.7,Y-q]],alpha(c.stars?'#e8eef5':'#26323c',.75*(1-night)),.9);}
  const mist=(v.env?.dusk||0)*.5+(storm?.5:0)+.12+(1-life)*.2;ctx.save();for(let i=0;i<7;i++){const X=((i*271+t*4)%1700)-850,Y=-26+i*7;glow(X,Y,300,16+i*3,alpha(c.stars===1?'#8a8f9c':'#eef4f6',.13*mist*2*(1-night*.5)));}ctx.restore();
  if(night>.05&&!c.stars&&!c.light.snow){ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<46;i++){const a=(hash(i,1)-.4)*560,q=60+hash(1,i)*400,[X,Y]=place(city,a+Math.sin(t*.6+i)*9,q,terrain(a,q)+5+4*Math.sin(t+i));glow(X,Y,7,7,alpha('#d6ff6a',night*(.35+.35*Math.sin(t*2+i*3))));}ctx.restore();}
  if(night>.02)bloom(b,night*.3);
}
// Suns, moons and neighboring planets, depending on the climate.
export function firmament(b,v,cam,c,night){
  const {glow,oval,ctx}=b,{t}=v,Y=y=>cam.horizon-y;
  if(c.name==='moon'){earth(b,cam,-178,104,38);return;}
  if(c.oria){
    ctx.save();ctx.globalAlpha=1-night*.55;ctx.globalCompositeOperation='lighter';glow(-330,Y(96),210,170,alpha('#ff9a70',.32));glow(-330,Y(96),60,58,alpha('#ffe0b0',.6));oval(-330,Y(96),25,25,'#fff0d0');glow(-250,Y(148),70,66,alpha('#a8d4ff',.6));oval(-250,Y(148),9,9,'#f2faff');ctx.restore();
    giant(b,300,Y(112),86,t,night);return;
  }
  if(night>.3&&!c.light.snow||night>.3&&c.light.snow){
    ctx.save();ctx.globalAlpha=clamp((night-.3)*1.6,0,1);const x=262,y=Y(c.name.startsWith('mars')?120:108),r=c.name.startsWith('mars')?8:15;glow(x,y,r*7,r*7,alpha('#cfe4ff',.4));if(c.name.startsWith('mars'))oval(x,y,r,r,'#e8ded4');else ctx.drawImage(globe(ctx,'moon'),x-r,y-r,2*r,2*r);
    if(c.name.startsWith('mars'))oval(x-120,y+34,3.6,3,'#d9cfc6');ctx.restore();
  }
}
function earth(b,cam,x,y,r){const {ctx,glow}=b,Y=cam.horizon-y;glow(x-r*.3,Y-r*.2,r*2,r*1.9,alpha('#6fb4ff',.3));ctx.drawImage(globe(ctx,'earth'),x-r,Y-r,2*r,2*r);}
export function giant(b,x,y,r,t,night){
  const {ctx,glow,grad,line}=b;ctx.save();ctx.translate(x,y);ctx.rotate(-.26);glow(0,0,r*1.9,r*1.7,alpha('#8f7bff',.3));
  const ring=(from,to)=>{for(const [k,w,c] of [[1.5,.12,'#d9ccff70'],[1.72,.04,'#ffe2f25c'],[1.86,.09,'#9fb8ff52']]){ctx.beginPath();ctx.ellipse(0,0,r*k,r*k*.2,0,from,to);ctx.lineWidth=r*w;ctx.strokeStyle=c;ctx.stroke();}};
  ring(Math.PI,TAU);ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.clip();ctx.fillStyle=grad(-r*.8,-r*.7,r*.7,r*.9,'#ffdcea','#cf92dc','#6d58bf','#241f60');ctx.fillRect(-r,-r,2*r,2*r);
  for(let i=0;i<17;i++){const Y=-r+i*r*.125;line([[-r,Y],[-r*.4,Y+r*.05+Math.sin(i+t*.03)*2],[r*.4,Y+r*.05],[r,Y-r*.02]],i%2?'#fff0fb2c':'#2f257a33',r*(.03+(i%4)*.02));}
  ctx.restore();ring(0,Math.PI);ctx.restore();
}

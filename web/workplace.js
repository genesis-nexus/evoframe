import { panorama,small,surface } from './architect.js';
import { foliage } from './blocks.js';
import { graft } from './ruins.js';
import { bloom,compose,draughtsman,place,plan,raise } from './cityscape.js';
import { climateOf,lightOf } from './climate.js';
import { glitter,heavens,openWater } from './landscape.js';
import { inland,terrain,town } from './harbor.js';
import { beanbag,black,boards,carpet,chrome,counter,desk,foliageplant,lowtable,matte,oak,pingpong,printer,roundtable,shelf,slate,sofa,walnut } from './furniture.js';
import { firmament } from './wilds.js';
import { paces,stage } from './stage.js';
import { models,officeAir,officeSet,officeWalls,sceneLight,standing } from './scene-assets.js';
import { alpha } from './skyline.js';
import { beam,insignia,mix,schemes } from './district.js';
import { linear } from './raster.js';
import { deskMoment,floorTime } from './motion.js';
import { chair,coworker } from './people.js';
import { TAU } from './art.js';
import { clamp } from '../src/scenario.js';

// The studio: one floor high above the harbor. Two walls of glass meet at the far corner,
// and the town goes on outside. The ceiling is left out, but the sun still minds it.
const F=60,A0=-260,B0=-206,HEAD=122,END=560,cam=panorama([636,636,320],1273,-308,Math.PI/4);
const DESK=[-10,120,250],ROW=[-92,40,172],TABLE=[-162,106],AISLE=-92;
// A ninth desk stands in front once the office has grown.
const NEW=[126,304],team=[4,2,6,0,1,5,7,3,2];
const seatAt=i=>i===8?NEW:[DESK[i%3],ROW[Math.floor(i/3)]];
const at=(m,draw,a,b,yaw=0,size=1,z=F)=>graft(m,draw,{a,b,z,yaw,size});
const lamps=[[55,-92],[190,-92],[55,40],[190,40],[55,172],[190,172],[-162,106],[-196,-70],[-190,-160],[-215,270],[-90,330],[340,-60],[340,250],[120,340]].map(([a,b],i)=>({at:[a,b,F+(i<6?94:88)],rgb:[1.5,1.06,.6].map(k=>k*(i<6?.62:.74))}));
function shell(m){
  const rows=60,span=(END-B0)/rows,wide=(END-A0)/rows;for(let i=0;i<rows;i++)for(let j=0;j<rows;j++){const a=A0+i*wide,b=B0+j*span;m.quad([a,b,F],[a+wide,b,F],[a+wide,b+span,F],[a,b+span,F],boards,{size:40,n:[0,0,1]});}
  const rug=(box,mat)=>m.quad([box[0],box[1],F+.5],[box[2],box[1],F+.5],[box[2],box[3],F+.5],[box[0],box[3],F+.5],mat,{size:14,n:[0,0,1]});
  rug([-66,-152,312,232],carpet('#5d6f7c','#8fa3ad',{cell:19,box:[-66,-152,312,232]}));rug([-242,-132,-124,6],carpet('#b9593c','#f0d9b0',{box:[-242,-132,-124,6],fringe:9}));rug([-240,36,-98,190],carpet('#2f6470','#e2b04a',{box:[-240,36,-98,190],fringe:7}));rug([-160,268,-14,400],carpet('#6b7f58','#e8e2d2',{box:[-160,268,-14,400],fringe:8}));
  // Glass walls: sill, posts, transom and head beam.
  for(const side of [0,1]){const from=side?A0:B0,wall=(u0,u1,z,h,t,mat,o=0)=>side?m.box((u0+u1)/2,B0-t+o,F+z,(u1-u0)/2,t,h,mat):m.box(A0-t+o,(u0+u1)/2,F+z,t,(u1-u0)/2,h,mat);
    wall(from-7,END,0,8,3.4,slate,1);wall(from-7,END,8,1.4,4.4,oak,2);wall(from-7,END,HEAD-11,8,3.6,black,1);wall(from-7,END,HEAD-3,3.4,5,matte,2);wall(from,END,82,1.5,1.2,black);
    for(let u=from;u<END;u+=57){wall(u-1.5,u+1.5,8,HEAD-18,2,black);wall(u-.5,u+.5,8,HEAD-18,.5,chrome,.6);}
    for(let u=from+20;u<END;u+=114)wall(u,u+74,1.2,5,1.4,matte,3.4);
  }
  m.box(A0-3,B0-3,F,5,5,HEAD+.4,matte);
  // The slatted wall behind the coffee counter, and the board where work is planned.
  m.box(-190,B0+2.4,F,70,1,HEAD,slate);for(let i=0;i<20;i++)m.box(-257+i*7.05,B0+4.6,F,2.7,1.6,HEAD-.5,i%2?walnut:oak);m.box(-190,B0+7,F+50,31,1.4,52,slate);
  m.box(A0+2,100,F+32,1.4,80,74,black);m.quad([A0+3.6,22,F+34],[A0+3.6,178,F+34],[A0+3.6,178,F+104],[A0+3.6,22,F+104],matte,{n:[1,0,0]});m.box(A0+5,100,F+31,2,60,1,chrome);
}
// People, charts and paper are drawn over the pieces marked `live`, so those never join the
// flat backdrop that a player keeps of everything behind the first person.
const design=plan('workplace',(c,season)=>{
  const d=draughtsman(),leaf=foliage[season],light={...lightOf(c,cam),lamp:[.2,.115,.055],lamps,hall:[A0-3,B0-3,END+9,END+9,F-1,F+HEAD+20]};
  light.fog={...light.fog,near:light.fog.near*1.6,length:light.fog.length*1.4};light.sky=light.sky.map((x,i)=>x*[1.12,1.06,1][i]);
  const ground=draughtsman().put([-9000,-9000,A0-8,B0-8,-50],m=>town(m,cam,c,leaf,{near:260,reach:.69,free:(a,b)=>a>-330&&b>-276,low:(a,b)=>34+.62*Math.max(Math.max(0,-a-300),Math.max(0,-b-240))}));
  d.put([A0-8,B0-8,END,END,F-40],shell,{shell:true,live:true});
  const put=(a,b,w,h,draw,more)=>d.put([a-w,b-h,a+w,b+h,F],draw,more),plants=[[-236,-150,1.25],[-238,206,1.35],[-104,-186,1.5],[96,-184,1.2],[322,-178,1.45],[66,396,1.4],[396,204,1.2],[388,24,1.2],[-238,14,1.05]];
  put(-190,-186,59,16.4,m=>at(m,counter,-190,-186));put(-222,-64,19.5,41,m=>at(m,p=>sofa(p,40),-222,-64,-Math.PI/2));put(-160,-66,16,27,m=>at(m,lowtable,-160,-66,Math.PI/2));put(-128,-116,15,15,m=>at(m,p=>beanbag(p,'#e0a94e'),-128,-116,.6));
  put(...TABLE,58,52,m=>at(m,roundtable,...TABLE),{table:true,live:true});
  for(let i=0;i<9;i++)put(...seatAt(i),40,40,m=>at(m,p=>desk(p,i),...seatAt(i),i%3===1?Math.PI:0),{station:i,live:true,...(i===8?{grow:true}:{})});
  put(250,176,49,19,m=>at(m,printer,250,176),{printer:true,live:true});put(A0+13,276,10.5,46,m=>at(m,p=>shelf(p,45,3),A0+13,276,-Math.PI/2));put(-88,334,49,28.5,m=>at(m,pingpong,-88,334));
  put(10,300,15,15,m=>at(m,p=>beanbag(p,'#c9566a'),10,300,1.9));put(44,338,15,15,m=>at(m,p=>beanbag(p,'#2f8a86'),44,338,2.6));put(352,-104,19.5,34,m=>at(m,p=>sofa(p,33,'#c96a3f'),352,-104,Math.PI/2));
  plants.forEach(([a,b,s],i)=>put(a,b,12*s,12*s,m=>at(m,p=>foliageplant(p,s,i*1.7),a,b)));
  return {ground,objects:d.objects,half:600,y:0,cam,light,survey:{sun:light.dir,cell:5,fine:1300,close:[60,40,360]},veils:[m=>{m.quad([A0-9,B0-9,F+HEAD+1],[END+60,B0-9,F+HEAD+1],[END+60,END+60,F+HEAD+1],[A0-9,END+60,F+HEAD+1],matte,{size:60,n:[0,0,1]});}]};
});
const sheets=surface('plain','#f2ead8',{grain:.1}),folder=surface('plain','#e8933f');
const pile=n=>m=>{for(let i=0;i<n;i++)m.box(Math.sin(i*19)*.9,Math.cos(i*7)*.8,i*1.7,6,4.4,1.5,i%3?sheets:folder);};
// Light from the lamps in front, with the windows as a rim behind.
function studio(v,c){
  const n=v.night,mixed=(a,b)=>a.map((x,i)=>x+(b[i]-x)*n);
  return {dir:[-.4,-.36,.843],key:mixed([1.06,1,.9],[1.22,1.02,.8]),sky:mixed([.44,.48,.54],[.34,.36,.44]),ground:mixed([.27,.22,.17],[.26,.2,.15]),rim:mixed(c.low.map(x=>Math.min(1.2,x*.8)),[.42,.52,.8]),shadow:.4};
}
const inch=(da,db,z,yaw)=>{const c=Math.cos(yaw),s=Math.sin(yaw),k=Math.SQRT2/50;return [(da*c-db*s)*k,-(da*s+db*c)*k,z/43.585];};
export function officeActivity(v){
  const fraction=v.start>0?v.state.people/v.start:0;
  const g=v.frame.candidates[0]?.genes||[1,1,1];
  const stressed=v.frame.events.some(e=>e.effect==='stress');
  const emphasis=g[1]>g[0]&&g[1]>g[2];
  const huddle=stressed||emphasis||g[2]>g[0];
  const move=v.cue?.move,total=Math.min(move==='leave'?11:12,Math.max(v.state.people>=.5?1:0,Math.round(fraction*9)));
  if(move==='close')return {total:0,members:0,walker:false,working:0,stressed};
  if(move&&move!=='work'){
    // The scene sets how many people stand, sit or walk. Everyone else stays at a desk.
    const desks=(v.state.build>=2?9:8)-Number(move==='leave'),busy=['arrive','carry','build'].includes(move);
    const walker=total>0&&(busy||total-desks>3&&move!=='cheer'),most=total-Number(walker);
    const target={cheer:5,debate:2,gather:5,present:3,wait:total>3?2:0,meet:4,pair:3,sort:4,share:5,rest:4,repair:3,tend:2,patrol:3,shelter:5}[move]||0,members=Math.min(most,5,Math.max(target,most-desks));
    return {total,members,walker,working:most-members,stressed};
  }
  const members=total>=4&&huddle?Math.min(3,total-2):total>10?3:total>6?2:0;
  const walker=total>5&&(huddle||total>8);
  return {total,members,walker,working:Math.min(8,total-members-Number(walker)),stressed};
}
// The board where work is planned shows up to nine recent weeks of morale and outstanding work.
// Both share one time axis. One scale from 0 to 100 serves both. A week with more work than that is
// pinned to the ceiling and flagged. Shape and stroke tell the two apart without color.
export const BOARD_SPAN=9;
export const BACKLOG_CAP=100;
export function boardSeries(frames,t){
  const now=clamp(Math.floor(t),0,frames.length-1);
  return frames.slice(Math.max(0,now-BOARD_SPAN+1),now+1).map(({t:week,state:s},slot)=>({week,slot,morale:clamp(s.health,0,100),backlog:Math.min(s.backlog??0,BACKLOG_CAP),capped:(s.backlog??0)>BACKLOG_CAP}));
}
function board(b,v,r){
  // A lit room at night shines on the board, so the ink gets darker and the white a little softer.
  const n=v.night,MORALE=mix('#12767f','#053a45',n),WORK=mix('#c8641f','#8a3200',n);
  const {line,poly,ctx}=b,sign=(u,U,z,Z,col)=>poly([r(u,z),r(U,z),r(U,Z),r(u,Z)],col),at=k=>159-k*15.6,y=x=>42+x*.38;
  const dot=(u,z,R=2.7)=>poly(Array.from({length:14},(_,i)=>r(u+R*Math.cos(i*TAU/14),z+R*Math.sin(i*TAU/14))),MORALE);
  const square=(u,z,R=2.4)=>sign(u-R,u+R,z-R,z+R,WORK),flag=(u,z)=>poly([r(u-3.7,z-2),r(u+3.7,z-2),r(u,z+4.6)],WORK);
  const dashed=(pts,col,w,dash)=>{ctx.save();ctx.setLineDash(dash);line(pts,col,w);ctx.restore();};
  // Lettering lies on the board, so it follows the same perspective as the lines.
  const label=(u,z,text,col)=>{const o=r(u,z),x=r(u-1,z),y=r(u,z-1);ctx.save();ctx.transform(x[0]-o[0],x[1]-o[1],y[0]-o[0],y[1]-o[1],o[0],o[1]);ctx.fillStyle=col;ctx.font='700 9.6px system-ui,sans-serif';ctx.textBaseline='middle';ctx.fillText(text,0,0);ctx.restore();};
  if(n>.02)sign(22,178,34,104,'rgba(24,44,66,'+(.15*n).toFixed(3)+')');
  for(let k=0;k<4;k++)line([r(30,42+k*10.5),r(170,42+k*10.5)],mix('#aec5c5','#6f8f97',n),.8);
  dot(170,96.5);label(164.5,96,'Morale',MORALE);square(124,96.5);label(119,96,'Backlog, max 100',WORK);
  dashed([r(30,y(BACKLOG_CAP)),r(170,y(BACKLOG_CAP))],WORK,.9,[2,2]);
  const pts=boardSeries(v.run.frames,v.frame.t);
  if(pts.length>1){dashed(pts.map(p=>r(at(p.slot),y(p.backlog))),WORK,2,[5,3]);line(pts.map(p=>r(at(p.slot),y(p.morale))),MORALE,2.4);}
  for(const p of pts)(p.capped?flag:square)(at(p.slot),y(p.backlog));
  for(const p of pts)dot(at(p.slot),y(p.morale));
}
let ripples=null;
export function workplace(b,v,w,h){
  const {line,glow,ctx,rect,poly,oval}=b,{state,t,lane,night}=v,[key]=schemes[lane],c=climateOf(v.pal,v.env);
  const season=c.light.snow?'bare':c.leafy||(v.pal.autumn?'autumn':c.name==='blossom'?'blossom':c.oria?'night':'green'),city=raise(b,v,'office|'+c.key,design(c,season)),activity=officeActivity(v),{total,walker,working,stressed}=activity,cue=v.cue,blackout=['emergency','dark'].includes(cue?.light),dim=blackout?0:total?1:.08,room=studio(v,c);
  heavens(b,v,w,h,c,cam,night,()=>firmament(b,v,cam,c,night));
  const P=(a,q,z=0)=>place(city,a,q,F+z),order=[3,1,5,0,4,2,6,7,8],expanded=state.build>=2&&!(cue?.move==='build'&&cue.p<.62);
  // The desk that someone leaves is the last to be filled.
  if(cue?.move==='leave'){order.splice(order.indexOf(5),1);order.push(5);}
  const figure=(a,q,id,more)=>{const [x,y]=P(a,q),z=actors.zoom(a,q),sight=actors.sight(a,q,F+30);coworker(b,x,y,id,t,{size:z*Math.SQRT1_2,sight,mood:state.health,light:room,...more});};
  const seat=(a,q,heading,more)=>{const [x,y]=P(a,q);chair(b,x,y,heading,{size:actors.zoom(a,q)*Math.SQRT1_2,sight:actors.sight(a,q,F+20),light:room,...more});};
  function station(i){
    const [x,y]=seatAt(i),s=i%3===1?-1:1,id=team[i],active=order.indexOf(i)<working,moment=active?pause(deskMoment(id,t,state.health,stressed),id):null,n=Math.min(8,Math.max(0,Math.ceil((state.backlog-(i*11)%24)/8))),p=(a,q,z)=>P(x+a*s,y+q*s,z),color=i%4===2?'#8bd8ff':'#77eeed';
    if(active&&!blackout&&s>0){
      const face=(d,D,z,Z,col)=>poly([p(-14,d,z),p(-14,D,z),p(-14,D,Z),p(-14,d,Z)],col);face(-17.6,17.6,34.2,51.2,'#12253b');face(-17.6,17.6,49.2,51.2,i%2?'#3696ad':'#3877b1');face(11.5,17.6,34.2,49.2,'#3e5871');
      for(let k=0;k<5;k++){const z=47.2-k*2.6;face(13.6,15.8,z-.9,z+.6,k%2?'#6bc1e2':'#b8d5dd');if(i%4!==3)face(-(1+Math.cos(t*.61+2.62*k+i))*6-1,7-k%3,z-1,z,['#c2ffbf','#ebb16c','#a6cbff'][k%3]);else face(5-k*4.1,8-k*4.1,35.4,38.6+6.6*Math.abs(Math.sin(k*4.1+t*.52)),k%2?'#89dcd8':'#5cbbff');}
      ctx.save();ctx.globalCompositeOperation='lighter';glow(...p(-8,0,42),40,34,alpha(color,.1+.16*night));ctx.restore();
    }else if(active&&!blackout)beam(b,[p(-16.8,19,52.6),p(-16.8,-19,52.6)],color,.9,.6);
    if(n)actors.print('pile'+n,pile(n),...p(-7,30,27),actors.zoom(x,y),{sun:.2});
    // The figure is lit by its screen and hidden by whatever stands in front.
    const S=active?23:32,near=(a,A,d,D,z,Z)=>[...[(a-S)*s,(A-S)*s].sort((x,y)=>x-y),...[d*s,D*s].sort((x,y)=>x-y),z,Z],block=[near(-24,14,-37,37,30.8,33.4),near(-16.8,-14.2,-19,19,40.6,64.8),near(-18.4,-9.6,-7.4,7.4,33,34.4),near(-16,-14,-1,1,34,43),near(-21.2,-19.8,-31,31,19.6,30.8)];
    if(i%3===0)block.push(near(-15,5.6,-31.6,-14.4,2.4,29.6));if(n)block.push(near(-13,-1,25.6,34.4,33.3,33.3+n*2.1));
    const A=x+S*s,heading=actors.facing(-s,0,A,y),yaw=actors.sight(A,y)[1];
    if(!active){seat(A,y,heading,{swivel:[.7,-.4,1.1,.3][i%4],block});return;}
    figure(A,y,id,{action:'desk',seat:true,heading,stressed,moment,block,prop:moment.name==='sip'&&moment.cup?{kind:'mug',hand:1}:moment.name==='phone'?{kind:'phone',hand:1}:null,light:{...room,near:{at:inch((-12-S)*s,0,52,yaw),rgb:linear(color,blackout?0:.2+1.1*night)}}});
    // A colleague looks over the shoulder and points at the screen.
    if(cue?.move==='pair'&&order.indexOf(i)<activity.members){const a=A+15*s,q=y+25;figure(a,q,[9,10,11][order.indexOf(i)],{action:'guide',heading:actors.facing(-s,-.35,a,q)});}
  }
  // Without power, or with a storm outside, nobody types. People talk, call home or watch.
  function pause(m,id){
    if(cue?.move==='cheer'&&['type','read','rush'].includes(m.name))return {...m,name:'cheer',s:m.s%4};
    return cue?.move==='wait'&&['type','mouse','read','rush','groove'].includes(m.name)?{...m,name:['chat','phone','think','recline'][(id+Math.floor(t/9))%4]}:m;
  }
  function meeting(){
    const up=standing(cue)||cue?.move==='wait'||cue?.move==='close',members=up?0:cue?.move==='meet'?Math.min(2,activity.members):activity.members;
    if(cue?.has('cake')){const [x,y]=P(...TABLE,26.2);actors.print('cake',models.cake,x,y,actors.zoom(...TABLE),{sun:.6});ctx.save();ctx.globalCompositeOperation='lighter';glow(x,y-24*actors.zoom(...TABLE),26,20,alpha('#ffcf6a',.35+.3*night));ctx.restore();}
    const talk=floorTime(t,members),[X,Y]=TABLE,lit={...room,near:{at:[0,0,.9],rgb:linear('#ffd9a0',.12+.5*night)}},l=[X-43,Y+2],r=[X+42,Y-3],third=[X-4,Y-49];
    const block=(a,d)=>[[32.6,9],[30,15],[27,20],[20,27],[15,30],[9,32.6]].map(([p,q])=>[X-p-a,X+p-a,Y-q-d,Y+q-d,29.6,32.4]).concat([[X-3-a,X+3-a,Y-3-d,Y+3-d,0,30]]);
    if(members>=3)figure(...third,11,{action:'present',heading:actors.facing(0,1,...third),active:cue?.move==='present'?1:talk.voice(0),point:cue?.move==='present'?1:talk.point,light:lit,block:block(...third)});
    const chairAt=(p,index,id,dir,views)=>{const heading=actors.facing(dir,0,...p);if(members<index)return seat(...p,heading,{swivel:.5*(index-1.5),block:block(...p),light:lit});
      figure(...p,id,{action:'meeting',seat:true,heading,block:block(...p),light:lit,active:members>1?talk.voice(members>=3?index:index-1):0,look:members>1?talk.view(members>=3?views:views.slice(1)):0});};
    chairAt(l,1,9,1,[.93,0,-.06]);chairAt(r,2,10,-1,[-.78,.06,0]);
  }
  function walls(){
    board(b,v,(u,z)=>P(A0+3.8,u,z));officeWalls(b,v,set);
    // Light catches the glass, and strips in the color of the plan run along the beam.
    ctx.save();ctx.globalAlpha=.5*(1-night*.6);for(let side=0;side<2;side++)for(let u=side?-88:B0+29,i=0;u<END;u+=57,i++){if(side?u<-120:u>0&&u<200)continue;const p=(o,z)=>side?P(u+o,B0,z):P(A0,u+o,z);if(i%2)poly([p(14,108),p(30,108),p(6,12),p(-10,12)],'#ffffff14');else poly([p(-6,108),p(-1,108),p(-22,12),p(-27,12)],'#ffffff1c');}ctx.restore();
    for(const [p,q] of [[[A0+1,B0+4],[A0+1,430]],[[-118,B0+1],[430,B0+1]]])beam(b,Array.from({length:9},(_,i)=>P(p[0]+(q[0]-p[0])*i/8,p[1]+(q[1]-p[1])*i/8,HEAD-12)),key,1.5,(.35+.6*night)*dim);
    const o=P(-190,B0+8.6,76),x=P(-189,B0+8.6,76),z=P(-190,B0+8.6,77);ctx.save();ctx.transform(x[0]-o[0],x[1]-o[1],o[0]-z[0],o[1]-z[1],o[0],o[1]);insignia(b,0,0,1.15,lane,key);ctx.restore();
  }
  // Small things in here are lit by the ceiling at night.
  city.props??={...small,dir:city.light.dir,sun:c.light.sun,sky:c.light.sky,bounce:c.light.bounce,zenith:c.light.zenith,horizon:c.light.horizon,moon:[.42,.33,.24],lamp:[.15,.108,.072],spill:[[0,0,0],[0,0,0],[0,0,0]]};
  const {show,sunAt,...scene}=compose(b,v,city,{night,growth:()=>expanded?1:0,ember:.3*(1-night),power:o=>o===city.ground?night:dim,after:o=>{if(o.station!==undefined)station(o.station);else if(o.table)meeting();else if(o.shell)walls();else if(o.printer){const n=clamp(Math.ceil(state.backlog/6),0,11);if(n)actors.print('pile'+n,pile(n),...P(222,176,23),actors.zoom(222,176),{sun:.2});}}}),actors=stage(b,v,city,c,{show,sunAt},()=>F);
  const set={P,F,A0,B0,HEAD,END,TABLE,NEW,actors,figure,show,night,members:activity.members};
  // Outside the windows lies the town, far below this floor.
  city.landAt=(a,q)=>a>-330&&q>-276?-99:terrain(a,q);scene.ground();
  glitter(b,cam,ripples??=openWater(cam,(a,q)=>a>A0-40&&q>B0-40?200:inland(a,q)>-20?9:terrain(a,q)+9,{count:120,near:900,far:5200,wide:.6,seed:8}),t,night);
  officeSet(b,v,set);
  if(walker&&!['arrive','carry','build'].includes(cue?.move)){
    const lap=t*.048+.09,u=lap%1,q=8-138*Math.cos(u*TAU),speed=Math.sin(u*TAU),turn=clamp((speed+.17)/.34,0,1),k=turn*turn*(3-2*turn),path=u<.5?138*(1-Math.cos(u*TAU)):276+138*(1+Math.cos(u*TAU)),carry=['mug','laptop','phone'][Math.floor(lap)%3],hello=carry==='laptop'&&state.health>52?clamp(Math.min(u-.2,.33-u)*22,0,1):0;
    // Slow down at each end, turn on the spot and keep stepping forward.
    show(AISLE,q,()=>figure(AISLE,q,8,{action:'walk',heading:actors.facing(0,-1,AISLE,q)+Math.PI*k,phase:paces(path,62),pace:Math.min(1,Math.abs(speed)*2.6),carry,wave:hello}),{r:7,z:F});
  }
  scene.finish();sceneLight(b,v,w,h,{room:[P(A0,END,HEAD),P(A0,B0,HEAD),P(END,B0,HEAD)]});officeAir(b,v,set);
  if(!total)rect(-w,-h,w*2,h*2,'#040c2580');
  bloom(b,.05*(1-night)+night*.4*(total?1:.4));
}

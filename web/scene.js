import { atTime } from '../src/environment.js';
import { palette, illumination } from './atmosphere.js';
import { brushes } from './art.js';
import { workplace } from './workplace.js';
import { tower } from './tower.js';
import { evolution } from './evolution.js';
import { fireworks,outdoors,sceneLight,sceneTime } from './scene-assets.js';
import { sunport } from './sunport.js';
import { wilds } from './wilds.js';
import { tidehaven } from './tidehaven.js';
import { colony } from './colony.js';
import { glowwood } from './glowwood.js';
import { metro } from './metro.js';
import { dystopia } from './dystopia.js';
import { hazeOf,softStill,stillArea,stillFor } from './previews.js';
import { randomFrom, clamp } from '../src/scenario.js';
import { isDisaster } from '../src/disasters.js';
import { fury } from './fury.js';
import { READY } from './cityscape.js';
import { roomy } from './crew.js';
import { sheet } from './bakery.js';
import { skyFor } from './landscape.js';

function weather(b,v,w,h){
  const {t,squall:storm,world}=v,{line,rect,oval}=b;
  if(v.dry)rect(-w,-h,w*2,h*2,'#ec9a272c');
  if(!storm)return;
  const rng=randomFrom(144);
  const dust=world==='orbit',snow=world==='wild';
  rect(-w,-h,w*2,h*2,dust?'#fe80374d':snow?'#c6f3f235':'#0b214549');
  for(let j=0;j<340;j++){
    let k=rng(),x=(rng()*2400+t*(dust?800:snow?42:-230))%2400,y=(rng()*1600+t*(snow?57:dust?30:700)*(1+k))%1600-800;
    if(x<0)x+=2400;x-=1200;
    if(snow)oval(x+Math.cos(k*90+t)*8,y,1.9*k+.5,1.9*k+.5,'#ffffffe3');
    else line([[x,y],[x+(dust?34:-5),y+(dust?2:16)]],dust?'#ffe3ac70':'#d5f3ff69',.9);
  }
}
// Where each part of the studio lies in the picture, and how close a film goes.
const focus={table:[-256,14,1.5],aisle:[150,62,1.3],wide:[0,0,1.06],desks:[64,40,1.22],front:[-54,168,1.3]};
export const follow=scene=>scene?{cheer:[-200],gather:[-200],leave:[230],close:[90]}[scene.move]||focus[scene.focus]:[0];
const glide=(target,time,cue)=>{const k=Math.floor(time),a=clamp(cue.p/.34,0,1),e=a*a*(3-2*a),to=target(k);return target(k-1).map((x,i)=>x+(to[i]-x)*e);};
// Two-generation shots share a smooth camera path. A manual pan or zoom takes priority.
function shot(view,time) {
  const {run,world}=view;
  const points={
    island:[[171,13],[-76,-58],[-215,4]],wild:[[-183,36],[17,-38],[184,47]],
    city:[[106,11],[-120,22],[44,-41]],office:[[114,-15],[-180,-32],[-57,-81]],
    orbit:[[175,-16],[-55,-24],[-146,19]],alien:[[-120,-20],[-62,-90],[118,-30]],
    metro:[[0,40],[-90,20],[70,-60]],dystopia:[[150,-60],[-60,60],[20,-80]],trace:[[0,0],[0,0],[0,0]]
  };
  const target=i=>{
    if(i<=0||world==='trace')return [0,0,1];
    const frame=run.frames[Math.min(i,run.frames.length-1)];
    if(world==='office'&&frame.scene)return focus[frame.scene.focus];
    if(i>=run.frames.length-1&&run.frames.length>=run.spec.steps)return [0,0,1];
    const g=frame.candidates[0]?.genes;
    if(!g||frame.events.length)return [0,0,1.08];
    const p=points[world][g.indexOf(Math.max(...g))];
    return [p[0],p[1],1.44];
  };
  if(world==='office'&&view.cue)return glide(target,time,view.cue);
  const k=Math.floor(time/2)*2;
  const from=target(k),to=target(k+2);
  const a=clamp((time-k-.65)/1.35,0,1);
  const e=a*a*(3-2*a);
  return from.map((x,i)=>x+(to[i]-x)*e);
}
// The disaster that sets the look of a frame. Water and wind come before heat.
const order=['flood','hurricane','tornado','blizzard','wildfire','drought','heatwave','earthquake','wind','meteor'];
export function hazardIn(frame){
  const list=(frame?.events||[]).filter(e=>isDisaster(e.effect)).sort((a,b)=>order.indexOf(a.effect)-order.indexOf(b.effect));
  return list.length?{id:list[0].effect,force:list[0].force,event:list[0]}:null;
}
// How strong each disaster is right now. It builds up, holds and fades within its span.
export function dangers(run,frame,time){
  const ease=x=>{const k=clamp(x,0,1);return k*k*(3-2*k);};
  return frame.events.filter(e=>isDisaster(e.effect)).map(e=>{const span=Math.max(1,Math.min(e.duration,run.spec.steps-e.at+1)),age=Math.max(0,time-e.at);return {id:e.effect,force:e.force,age,span,...(e.name==='Nuclear strike'?{blast:true}:{}),k:ease(age/.22)*ease((span-age)/.26)};});
}
// Season, hour and disaster at a moment of a run.
function weatherAt(run,time){
  if(!run.spec.environment)return null;const env=atTime(run.spec.environment,time),hazard=hazardIn(run.frames[clamp(Math.floor(time),0,run.frames.length-1)]);return hazard?{...env,hazard}:env;
}
const lookOf=env=>env?[env.season,env.rain,env.snow,env.hazard?.id,env.hazard?.force].join():'';
// Settings for a caller that draws in real time: `live` lets figures reuse their images,
// and `budget` is the time in milliseconds that a city may spend on sharpening its
// pictures. The result says `pending` while some are left and `waiting` while a still picture
// stands in for the place.
export function drawFrame(canvas,run,time,settings={}) {
  const frame=run.frames[clamp(Math.floor(time),0,run.frames.length-1)];
  const world=run.spec.world,t=settings.clock??time*4.5,phase=Math.min(.999,time-frame.t);
  const last=run.frames[Math.max(0,frame.t-1)];
  const a=settings.reduced||settings.settled&&phase===0?1:clamp(phase*2.2,0,1), f=a*a*(3-2*a);
  const state={...frame.state};
  if(world!=='trace')for(const k of ['build','people','stock','health','backlog'])state[k]=last.state[k]+f*(state[k]-last.state[k]);
  state.structures=Math.floor(last.state.build/2)*(1-f)+Math.floor(frame.state.build/2)*f;
  const squall=frame.events.some(e=>e.effect==='storm'),storm=squall||frame.events.some(e=>['flood','tornado','wind','hurricane','blizzard'].includes(e.effect)),dry=frame.events.some(e=>e.effect==='shortage');
  const env=weatherAt(run,settings.look??time);
  const pal=palette(env);
  const night=env?env.night:world==='trace'?0:Math.pow(.5-.5*Math.cos(t*.205),3);
  const isTower=world==='office'&&settings.officeView==='tower';
  const lane=[0,1,2].includes(settings.lane)?settings.lane:0;
  const v={frame,run,world,env,pal,lane,live:settings.live,budget:settings.budget,state,storm,squall,dry,t,phase,night,start:run.spec.people,seed:run.spec.seed};
  v.cue=sceneTime(frame,phase,settings.reduced||settings.settled&&phase===0);
  const risks=world==='trace'?[]:dangers(run,frame,time);if(risks.length)v.fury=fury(v,risks,{indoors:world==='office'&&!isTower,still:settings.static});
  const ctx=canvas.getContext('2d',{alpha:false}),b=brushes(ctx,v);b.time=t;
  const W=canvas.width,H=canvas.height;
  // The view never reaches past the drawn land, whatever the shape of the screen.
  const fit=Math.min(W/(isTower?410:settings.widthUnit??1090),H/(isTower?Math.max(674,settings.heightUnit??825):settings.heightUnit??825)),scale=Math.max(fit,W/1680,H/1330)*(settings.zoom||1);
  // A steady view, as on a wallpaper, neither drifts nor shakes.
  const drift=settings.static||settings.steady?0:1;
  const [tx,ty,lens]=settings.directed&&!isTower&&!settings.static?shot(v,time):[0,0,1];
  // A narrow screen shows part of the studio, so its view drifts to where the scene plays.
  const [fx]=settings.follow&&v.cue&&world==='office'&&!isTower?glide(i=>follow(i>0&&run.frames[i]?.scene),time,v.cue):[0],room=Math.max(0,560-W/scale/2);
  // Controls cover the front of the floor, so the view sinks when people meet there.
  const [fy]=settings.rise&&v.cue&&world==='office'&&!isTower?glide(i=>[i>0&&run.frames[i]?.scene?.focus==='front'?settings.rise:0],time,v.cue):[0];
  const z=scale*lens*(1+.018*drift*Math.sin(.21*t));
  const [jx,jy]=!settings.steady&&v.fury?.shake||[0,0];
  const cx=W*.5-clamp(fx,-room,room)*scale+jx*scale-tx*scale*(lens-1)*1.75+(settings.panX||0)*scale+drift*8*Math.sin(t*.136)*scale;
  const cy=jy*scale+H*(settings.center??(isTower?.54:world==='office'?.5:.49))-ty*scale*(lens-1)*1.75-fy*scale+(settings.panY||0)*scale+drift*6*Math.cos(t*.186)*scale;
  const w=Math.max(W-cx,cx)/z+2,h=Math.max(H-cy,cy)/z+2;
  // A directed film moves closer and further on its own. Its places are drawn once for the
  // closest lens and the widest view, so the camera never waits for sharper pictures.
  if(settings.directed&&!isTower&&!settings.static){
    const base=scale*(1+.018*drift*Math.sin(.21*t)),bx=cx+tx*scale*(lens-1)*1.75,by=cy+ty*scale*(lens-1)*1.75,at=(s,c,o)=>c+z*(s-o)/base;
    v.sharpen=scale*1.44*1.018/z;v.screen=[Math.min(0,at(0,cx,bx)),Math.min(0,at(0,cy,by)),Math.max(W,at(W,cx,bx)),Math.max(H,at(H,cy,by))];
  }else v.sharpen=1+.018*drift;
  ctx.setTransform(z,0,0,z,cx,cy);ctx.lineJoin='round';ctx.lineCap='round';ctx.imageSmoothingQuality='low';
  if(v.cue&&(world!=='office'||isTower)){v.staging=outdoors(v,isTower?'tower':world);if(v.staging&&!v.staging.plan)v.festive=()=>fireworks(b,v,w,h);}
  const scene=v=>{
  if(world==='orbit')colony(b,v,w,h);
  else if(world==='alien')glowwood(b,v,w,h);
  else if(world==='metro')metro(b,v,w,h);
  else if(world==='dystopia')dystopia(b,v,w,h);
  else if(world==='wild')wilds(b,v,w,h);
  else if(world==='island')tidehaven(b,v,w,h);
  else if(isTower)tower(b,v,w,h);
  else if(world==='office')workplace(b,v,w,h);
  else if(world==='city')sunport(b,v,w,h);
  else if(world==='trace')evolution(b,v,w,h);
  };
  // `cover` asks for the still picture alone, while the graphics card gets the place ready.
  if(settings.cover)v.blank=true;else scene(v);
  if(!settings.cover&&world!=='office'&&world!=='trace'){if(env)illumination(b,v,w,h);else weather(b,v,w,h);}
  // Outdoors only a blackout changes the light of the whole place.
  if(v.staging&&['emergency','dark'].includes(v.cue.light))sceneLight(b,v,w,h);
  v.fury?.over(b,w,h);
  // While a place is being drawn, a still picture of it holds the view and then fades.
  if(v.blank||v.veil){
    const id=stillFor(world,env?.planet,isTower),image=softStill(id),area=stillArea;
    if(image){ctx.save();ctx.globalAlpha=v.blank?1:v.veil;ctx.imageSmoothingQuality='high';if(v.blank){
      // Around it, its own colors go on softly to the edges of a tall or a wide view.
      const c=hazeOf(id),y=area.y,e=y+area.h;ctx.drawImage(c,0,0,c.width,1,-w,-h,2*w,Math.max(0,y+h)+1);ctx.drawImage(c,-w,y,2*w,area.h);ctx.drawImage(c,0,c.height-1,c.width,1,-w,e-1,2*w,Math.max(0,h-e)+1);}
      ctx.drawImage(image,area.x,area.y,area.w,area.h);if(night>.05){ctx.globalAlpha*=night*.62;b.rect(-w,-h,2*w,2*h,'#070d24');}ctx.restore();}
    else if(v.blank)b.rect(-w,-h,2*w,2*h,b.grad(0,-h,0,h,'#17304a','#0a1524'));
  }
  ctx.setTransform(1,0,0,1,0,0);
  // The last look of the place fades over the new one. A player keeps a copy of the view, and
  // a film draws both, so that every frame can be repeated.
  if(v.fade){ctx.globalAlpha=v.fade.k;ctx.drawImage(v.fade.image,0,0);ctx.globalAlpha=1;}
  else if(settings.budget===undefined&&!settings.settled&&settings.look===undefined&&frame.t>0&&phase<.2&&world!=='trace'&&lookOf(env)!==lookOf(weatherAt(run,frame.t-.01))){
    const copy=sheet(ctx,W,H);drawFrame(copy,run,time,{...settings,look:frame.t-.01});const k=1-phase/.2;ctx.globalAlpha=k*k*(3-2*k);ctx.drawImage(copy,0,0);ctx.globalAlpha=1;
  }
  // With time to spare, the next look of the place is prepared.
  if(settings.live&&settings.budget!==undefined&&!v.pending&&world!=='trace'&&v.city){
    const seen=new Set([lookOf(env)]);for(const n of [1,2,3]){
      const to=weatherAt(run,Math.min(run.frames.length-1,frame.t+n)+.01),look=lookOf(to);if(seen.has(look))continue;seen.add(look);
      const next={...v,env:to,pal:palette(to),ahead:v.city,fury:null,staging:null,festive:null};try{scene(next);}catch(e){if(e!==READY)throw e;}if(next.sky)skyFor(ctx,next.sky.c,next.sky.cam,4);if(!next.done||!roomy())break;
    }
  }
  const g=ctx.createRadialGradient(W*.5,H*.46,H*.3,W*.5,H*.46,Math.hypot(W,H)*.59);
  g.addColorStop(0,'#001b2a00');g.addColorStop(1,'#0115303a');b.rect(0,0,W,H,g);
  return {x:cx,y:cy,scale:z,pending:!!v.pending||!!b.late,waiting:!!v.blank};
}
// Draws still pictures one after another without blocking the page.
const queue=[];
export function portrait(canvas,run,time,settings,done) {
  queue.push({canvas,run,time,settings,done});if(queue.length>1)return;
  const work=()=>{
    const job=queue[0];if(!job)return;
    const gone=job.canvas.isConnected===false&&!job.settings.offscreen,end=performance.now()+14;let r;
    if(!gone)do r=drawFrame(job.canvas,job.run,job.time,{...job.settings,budget:8});while(r.pending&&!r.waiting&&performance.now()<end);
    if(gone||!r.pending){queue.shift();if(!gone)job.done?.();}
    if(queue.length)setTimeout(work,r?.pending?60:4);
  };
  setTimeout(work,0);
}

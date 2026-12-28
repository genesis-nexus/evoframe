import { atTime } from '../src/environment.js';
import { palette, celestial, illumination } from './atmosphere.js';
import { brushes, TAU } from './art.js';
import { valley } from './valley.js';
import { sceneTime, sceneFinish } from './scene-assets.js';
import { workplace } from './workplace.js';
import { tower } from './tower.js';
import { orbit, traceCity, city } from './worlds.js';
import { randomFrom, clamp } from '../src/scenario.js';

function waterSky(b,v,w,h){
  const {grad,rect,glow,oval,line,poly}=b,{t,world}=v;
  const wild=world==='wild';
  rect(-w,-h,2*w,2*h,grad(-w*.3,-h*.52,w*.32,h*.78,...(v.pal.sky|| (wild?['#17485e','#397989','#59a6a5','#23546e']:['#123c50','#147d91','#12adac','#095576']))));
  glow(0,45,750,412,v.pal.space?'#ffd0955f':wild?'#92dddb9e':'#38ffe4a6');
  const rng=randomFrom(799);
  for(let i=0;i<1250;i++){
    const x=(rng()-.5)*2250,y=(rng()-.5)*1220;
    const f=rng(),a=(1+Math.sin(f*331+t*(.8+f*.85)))*.5;
    if(Math.abs(x)>w||Math.abs(y)>h)continue;
    const color=i%7===1?'rgba(8,53,75,'+(.06+a*.1)+')':'rgba(204,255,244,'+(a*.35)+')';
    const u=x+Math.cos(t*.43+f*56)*10;
    oval(u,y,(1+f*12)*a+.1,.3+f*.7,color);
    if(i%5===0)oval(u-7,y+4,4*a,.8,color);
  }
  for(let i=0;i<27;i++){
    let x=(rng()-.5)*1780,y=(rng()-.5)*891;
    poly([[x,y],[x+43,y+1],[x+22,y+4],[x-22,y+3]],'#88eeea12');
  }
  for(let i=0;i<12;i++){
    const u=(rng()-.5)*2130, z=rng()*62;
    poly([[u,-h],[u+z,-h],[u-550+z,h],[u-620,h]],grad(u,-h,u-600,h,'#fdffcf13','#ffffff00'));
  }
}
function clouds(b,v,w,h){
  const {t}=v;
  const {oval,at,line,grad}=b;
  for(let i=0;i<6;i++){
    const [x,y,s]=[[-710,-88,1.15],[-557,191,1.32],[531,-207,1.1],[706,70,1.5],[564,240,.87],[-288,-267,.65]][i];
    at(x+Math.sin(i*4+t*.029)*78,y+8*Math.sin(t*.05+i),s,()=>{
      for(const [u,v,z] of [[-54,2,24],[-24,-6,37],[16,-15,47],[62,4,25],[6,16,39]]){
        oval(u,v+34,z*1.37,z*.52,'#163d5120');
      }
      for(const [u,v,z] of [[-54,2,24],[-24,-6,37],[16,-15,47],[62,4,25],[6,16,39]]){
        oval(u,v,z*1.36,z*.68,grad(u,v-z*.66,u,v+z*.8,'#ffffffeb','#d4f5ffdc','#87c6d5a3'));
      }
    });
  }
  if(v.night>.7)return;
  for(let i=0;i<10;i++){
    const a=t*.14+i*1.71, u=378*Math.sin(a)+(i%3-1)*52,y=-131+63*Math.cos(a)+Math.sin(i*44)*71;
    const v=Math.sin(t*6+i)*4-2;
    const pts=[[u-9,y+v],[u-4,y-2],[u,y+1],[u+4,y-2],[u+9,y+v]];
    line(pts,'#2b47694d',3.5);line(pts,'#fffde4',1.9);
  }
}
function weather(b,v,w,h){
  const {night,t,storm,world}=v,{line,rect,oval}=b;
  if(night>0)rect(-w,-h,w*2,h*2,'rgba(32,36,96,'+(night*.38)+')');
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
// Two-generation shots share a smooth camera path. A manual pan or zoom takes priority.
function shot(view,time) {
  const {run,world}=view;
  const points={
    island:[[171,13],[-76,-58],[-215,4]],wild:[[-183,36],[17,-38],[184,47]],
    city:[[106,11],[-120,22],[44,-41]],office:[[114,-15],[-180,-32],[-57,-81]],
    orbit:[[175,-16],[-55,-24],[-146,19]],trace:[[0,0],[0,0],[0,0]]
  };
  const target=i=>{
    if(i<=0||world==='trace')return [0,0,1];
    const frame=run.frames[Math.min(i,run.frames.length-1)];
    if(world==='office'&&frame.scene){
      return {table:[-250,-58,1.57],aisle:[-102,-21,1.36],wide:[0,0,1.08],desks:[98,-12,1.26]}[frame.scene.focus];
    }
    if(i>=run.frames.length-1&&run.frames.length>=run.spec.steps)return [0,0,1];
    const g=frame.candidates[0]?.genes;
    if(!g||frame.events.length)return [0,0,1.08];
    const p=points[world][g.indexOf(Math.max(...g))];
    return [p[0],p[1],1.44];
  };
  if(world==='office'&&view.cue){
    const k=Math.floor(time),a=clamp(view.cue.p/.34,0,1),to=target(k);
    return target(k-1).map((x,i)=>x+(to[i]-x)*a*a*(3-2*a));
  }
  const k=Math.floor(time/2)*2;
  const from=target(k),to=target(k+2);
  const a=clamp((time-k-.65)/1.35,0,1);
  const e=a*a*(3-2*a);
  return from.map((x,i)=>x+(to[i]-x)*e);
}
export function drawFrame(canvas,run,time,settings={}) {
  const frame=run.frames[clamp(Math.floor(time),0,run.frames.length-1)];
  const world=run.spec.world,t=settings.clock??time*4.5,phase=Math.min(.999,time-frame.t);
  const last=run.frames[Math.max(0,frame.t-1)];
  const a=settings.reduced||settings.settled&&phase===0?1:clamp(phase*2.2,0,1), f=a*a*(3-2*a);
  const state={...frame.state};
  if(world!=='trace')for(const k of ['build','people','stock','health','backlog'])state[k]=last.state[k]+f*(state[k]-last.state[k]);
  state.structures=Math.floor(last.state.build/2)*(1-f)+Math.floor(frame.state.build/2)*f;
  const storm=frame.events.some(e=>e.effect==='storm'),dry=frame.events.some(e=>e.effect==='shortage');
  const env=run.spec.environment?atTime(run.spec.environment,time):null;
  const pal=palette(env);
  const night=env?env.night:world==='trace'?0:Math.pow(.5-.5*Math.cos(t*.205),3);
  const isTower=world==='office'&&settings.officeView==='tower';
  const lane=[0,1,2].includes(settings.lane)?settings.lane:0;
  const v={frame,run,world,env,pal,lane,lights:[],state,storm,dry,t,phase,night,start:run.spec.people,seed:run.spec.seed};
  v.cue=sceneTime(frame,phase,settings.reduced||settings.settled&&phase===0);
  const ctx=canvas.getContext('2d',{alpha:false}),b=brushes(ctx,v);
  const W=canvas.width,H=canvas.height;
  const scale=Math.min(W/(isTower?410:settings.widthUnit??1090),H/(isTower?Math.max(674,settings.heightUnit??825):settings.heightUnit??825))*(settings.zoom||1);
  const drift=settings.static?0:1;
  const [tx,ty,lens]=settings.directed&&!isTower&&!settings.static?shot(v,time):[0,0,1];
  const z=scale*lens*(1+.018*drift*Math.sin(.21*t));
  const cx=W*.5-tx*scale*(lens-1)*1.75+(settings.panX||0)*scale+drift*8*Math.sin(t*.136)*scale;
  const cy=H*(settings.center??(world==='office'?.558:.49))-ty*scale*(lens-1)*1.75+(settings.panY||0)*scale+drift*6*Math.cos(t*.186)*scale;
  const w=Math.max(W-cx,cx)/z+2,h=Math.max(H-cy,cy)/z+2;
  ctx.setTransform(z,0,0,z,cx,cy);ctx.lineJoin='round';ctx.lineCap='round';
  if(world==='orbit')orbit(b,v,w,h);
  else if(isTower)tower(b,v,w,h);
  else if(world==='office')workplace(b,v,w,h);
  else if(world==='city')city(b,v,w,h);
  else if(world==='trace')traceCity(b,v,w,h);
  else{waterSky(b,v,w,h);celestial(b,v,w,h);valley(b,v);if(!pal.space)clouds(b,v,w,h);}
  if(world!=='office'){if(env)illumination(b,v,w,h);else weather(b,v,w,h);}
  sceneFinish(b,v,w,h,isTower);
  ctx.setTransform(1,0,0,1,0,0);
  const g=ctx.createRadialGradient(W*.5,H*.46,H*.18,W*.5,H*.46,Math.hypot(W,H)*.59);
  g.addColorStop(0,'#001b2a00');g.addColorStop(1,'#01153070');b.rect(0,0,W,H,g);
  return {x:cx,y:cy,scale:z};
}

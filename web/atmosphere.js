import { clamp, randomFrom } from '../src/scenario.js';
import { iso, TAU } from './art.js';

export function palette(env){
  if(!env)return {};
  const {planet,region,season,snow}=env;
  const autumn=['temperate','blossom'].includes(region)&&season===2;
  const spring=['temperate','blossom'].includes(region)&&season===0;
  const tropical=region==='tropical',sand=region==='arid';
  const lunar=planet==='moon',mars=planet==='mars',venus=planet==='venus';
  const land=lunar?['#737e98','#afb4c4','#cfd2da']:venus?['#88547a','#dc8c65','#ffca78']:
    mars?['#a54938','#d9774b','#eaaa62']:snow?['#96bcc8','#cae6ec','#f4fbff']:
    autumn?['#a27b38','#dbaa44','#edbd53']:sand?['#b07c40','#d7b261','#ecd691']:
    tropical?['#388763','#78c654','#b6db5a']:spring?['#549765','#9fcf52','#c5e765']:['#599348','#7fbe40','#b8d04e'];
  const sky=lunar?['#06081a','#1c2847','#484170','#081326']:mars?['#171834','#653445','#b8604c','#462542']:
    venus?['#321535','#974251','#e99550','#622747']:snow?['#19335a','#5089a6','#6dbcc7','#23597b']:
    tropical?['#0c455d','#108b95','#18cca7','#046a73']:autumn?['#1d3956','#2b7681','#669795','#23465d']:
    ['#123c50','#147d91','#12adac','#095576'];
  return {planet,land,sky,autumn,spring,tropical,sand,lunar,mars,venus,snow,space:planet!=='earth',region};
}
export function celestial(b,v,w,h){
  const {env,pal,t}=v;
  if(!env)return;
  const {glow,oval,poly,line,at,ctx,grad}=b;
  const rng=randomFrom(v.seed+120);
  const alpha=pal.space?1:env.night;
  if(alpha>.025){
    ctx.save();ctx.globalAlpha=alpha;
    for(let i=0;i<280;i++){
      const x=(rng()-.5)*2140,y=-rng()*585-40,r=.6+rng()*1.3;
      oval(x,y,r,r,'rgba(245,255,255,'+(.52+.32*Math.sin(t+i))+')');
    }
    if(pal.region==='polar'||pal.region==='ice'){
      for(let i=0;i<240;i++){
        const x=i*5-600,y=-216+32*Math.sin(x/79+t*.5)+14*Math.sin(x/149+t*.8);
        line([[x,y],[x+25,y-185]],grad(0,y,0,y-180,'#69ffc100','#5bffd948','#5884ff00'),5);
      }
    }
    ctx.restore();
  }
  if(pal.space){
    const body=pal.lunar?['#badfff','#5fbdff','#264fbc','#122352']:pal.venus?['#fff0bb','#f8a575','#b86a62','#752551']:['#bce5f6','#7eaccf','#375b8b','#14214e'];
    at(317,-195,1,()=>{
      glow(0,0,111,111,body[1]+'ab');
      oval(0,0,63,63,grad(-45,-41,42,55,...body));
      ctx.save();ctx.beginPath();ctx.arc(0,0,62,0,TAU);ctx.clip();
      ctx.rotate(-.32);
      if(pal.lunar){
        poly([[-75,-44],[-29,-52],[-18,-38],[-33,-24],[-16,-2],[-25,0],[-46,-21],[-73,-10]],'#57b896');
        poly([[8,-35],[27,-26],[52,-30],[60,-12],[29,-7],[40,0],[18,42],[4,12],[-4,-5],[14,-22]],'#6cc392');
      }
      for(let i=0;i<12;i++){
        const y=i*10-62;
        line([[-72,y],[-40,y+6],[2,y+11],[36,y+7],[71,y]],i%2?'#fff1dd3a':'#ffffff19',i%3+3);
      }
      ctx.restore();
      oval(142,-53,12,12,grad(132,-65,153,-48,...body));
    });
  }else if(env.night>.3){
    ctx.save();ctx.globalAlpha=env.night;
    const x=318+Math.sin(t*.13)*34,y=-205+Math.cos(t*.15)*19;
    glow(x,y,93,93,'#bbf6ff80');oval(x,y,28,28,'#fffde4');
    for(let i=0;i<6;i++)oval(x-15+rng()*30,y-13+rng()*26,3+rng()*3,4,'#afc5c850');
    ctx.restore();
  }
}
export function illumination(b,v,w,h){
  const {t,world,state,env,pal,night}=v;
  if(!env)return;
  const {rect,line,glow,oval,grad,ctx}=b;
  const warm=env.dusk;
  if(warm>.01){
    const dir=env.hour<12?-1:1;
    ctx.save();ctx.globalAlpha=warm;
    rect(-w,-h,2*w,2*h,grad(dir*w,-h,-dir*w,h,'#ff885889','#ffab4436','#65195441'));
    glow(dir*370,-162,542,390,'#ffb65193');ctx.restore();
  }
  if(night>.01){
    ctx.save();ctx.globalAlpha=night;
    rect(-w,-h,2*w,2*h,grad(0,-h,0,h,'#07133286','#0d1d4796','#030e31b0'));
    ctx.restore();
    // Local light sources remain luminous after the ambient light falls.
    ctx.save();ctx.globalAlpha=night;ctx.globalCompositeOperation='screen';
    for(const [x,y,r,type] of v.lights){
      glow(x,y,r,r*.88,type==='cold'?'#4edeffe3':'#ffc545ee');
      oval(x,y,Math.min(3,r*.15),Math.min(4,r*.2),type==='cold'?'#a6fcff':'#ffed9e');
    }
    if(world==='island'){
      const u=442,y=-143;
      b.poly([[u,y],[u-300,y+54+59*Math.cos(t)],[u-282,y+109+59*Math.cos(t)]],grad(u,y,u-307,y,'#fff4bc9c','#fff3c500'));
      glow(u,y,42,42,'#ffdb6b');oval(u,y,6,7,'#fff5ce');
      for(const [x,z] of [[-242,39],[-138,23],[-75,39],[46,72],[136,32],[225,128]]){
        if(state.people>0)glow(x,z,22,12,'#ffad4f93');
      }
    }
    const rng=randomFrom(v.seed);
    if(!pal.snow&&!pal.space&&(world==='wild'||world==='island')){
      for(let j=0;j<39;j++){
        let x=(rng()-.5)*680+Math.sin(j+t)*11,y=rng()*190-72+Math.sin(t*2+j*9)*6;
        glow(x,y,7,7,'#c3ff5580');oval(x,y,1.25,1.25,'#e4ff90');
      }
    }
    ctx.restore();
  }
  const rng=randomFrom(4987);
  const flakes=pal.snow&&!pal.lunar;
  const dust=env.dust||v.storm&&pal.space&&!pal.lunar;
  const rain=env.rain||v.storm&&!pal.space&&!flakes;
  const leaves=pal.autumn||pal.spring&&pal.region==='blossom';
  if(dust||v.storm)rect(-w,-h,2*w,2*h,dust?'#f7864040':'#16346938');
  if(!flakes&&!dust&&!rain&&!leaves)return;
  for(let j=0;j<(v.storm?380:leaves&&!rain?87:230);j++){
    const k=rng();
    let x=((rng()*2200+t*(dust?490:rain?-124:25)*(k+.75))%2200+2200)%2200-1100;
    const y=(rng()*1400+t*(dust?15:rain?400:flakes?55:29)*(k+.6))%1400-700;
    if(Math.abs(x)>w+30||Math.abs(y)>h+30)continue;
    if(flakes)oval(x+Math.sin(t*2+j)*13,y,.8+k*2,.8+k*2,'#f3ffffd8');
    else if(dust||rain)line([[x,y],[x+(dust?32:-5),y+(dust?2:17)]],dust?'#ffce8f9a':'#c3efffa3',.7+k);
    else if(leaves)oval(x+Math.cos(t+j)*18,y,3.2+k,.9+k,pal.autumn?j%2?'#ffd44c':'#ff743a':'#ffd4df',t+j);
  }
}

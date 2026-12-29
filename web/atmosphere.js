import { randomFrom } from '../src/scenario.js';

export function palette(env){
  if(!env)return {};
  const {planet,region,season,snow}=env;
  const autumn=['temperate','blossom'].includes(region)&&season===2;
  const spring=['temperate','blossom'].includes(region)&&season===0;
  const tropical=region==='tropical',sand=region==='arid';
  const lunar=planet==='moon',mars=planet==='mars',venus=planet==='venus',oria=planet==='oria',smog=planet==='future';
  const land=oria?(snow?['#5f86a8','#9ac4d8','#cfeaf0']:['#1f5a68','#2f8a86','#59b89a']):smog?['#4c4a49','#6b665f','#8d8374']:lunar?['#737e98','#afb4c4','#cfd2da']:venus?['#88547a','#dc8c65','#ffca78']:
    mars?['#a54938','#d9774b','#eaaa62']:snow?['#96bcc8','#cae6ec','#f4fbff']:
    autumn?['#a27b38','#dbaa44','#edbd53']:sand?['#b07c40','#d7b261','#ecd691']:
    tropical?['#388763','#78c654','#b6db5a']:spring?['#549765','#9fcf52','#c5e765']:['#599348','#7fbe40','#b8d04e'];
  const sky=oria?(region==='ice'?['#0a1238','#23356e','#3d5a96','#0f1c44']:['#120b34','#3a2168','#7d3a86','#1b2a5e']):smog?['#2a2a33','#5d5350','#a3785a','#2b2f38']:lunar?['#06081a','#1c2847','#484170','#081326']:mars?['#171834','#653445','#b8604c','#462542']:
    venus?['#321535','#974251','#e99550','#622747']:snow?['#19335a','#5089a6','#6dbcc7','#23597b']:
    tropical?['#0c455d','#108b95','#18cca7','#046a73']:autumn?['#1d3956','#2b7681','#669795','#23465d']:
    ['#123c50','#147d91','#12adac','#095576'];
  return {planet,oria,smog,land,sky,autumn,spring,tropical,sand,lunar,mars,venus,snow,space:planet!=='earth'&&!smog,region};
}
export function illumination(b,v,w,h){
  const {t,env,pal}=v;
  if(!env)return;
  const {rect,line,glow,oval,grad,ctx}=b;
  const warm=env.dusk;
  if(warm>.01){
    const dir=env.hour<12?-1:1;
    ctx.save();ctx.globalAlpha=warm;
    rect(-w,-h,2*w,2*h,grad(dir*w,-h,-dir*w,h,'#ff885889','#ffab4436','#65195441'));
    glow(dir*370,-162,542,390,'#ffb65193');ctx.restore();
  }
  const rng=randomFrom(4987);
  const flakes=pal.snow&&!pal.lunar;
  const dust=env.dust||v.squall&&pal.space&&!pal.lunar&&!pal.oria;
  const rain=env.rain||v.squall&&!pal.space&&!flakes;
  const leaves=pal.autumn||pal.spring&&pal.region==='blossom';
  if(dust||v.squall)rect(-w,-h,2*w,2*h,dust?'#f7864034':'#1634691f');
  if(!flakes&&!dust&&!rain&&!leaves)return;
  for(let j=0;j<(v.squall?380:leaves&&!rain?87:230);j++){
    const k=rng();
    let x=((rng()*2200+t*(dust?490:rain?-124:25)*(k+.75))%2200+2200)%2200-1100;
    const y=(rng()*1400+t*(dust?15:rain?400:flakes?55:29)*(k+.6))%1400-700;
    if(Math.abs(x)>w+30||Math.abs(y)>h+30)continue;
    if(flakes)oval(x+Math.sin(t*2+j)*13,y,.8+k*2,.8+k*2,'#f3ffffd8');
    else if(dust||rain)line([[x,y],[x+(dust?32:-5),y+(dust?2:17)]],dust?'#ffce8f9a':'#c3efffa3',.7+k);
    else if(leaves)oval(x+Math.cos(t+j)*18,y,3.2+k,.9+k,pal.autumn?j%2?'#ffd44c':'#ff743a':'#ffd4df',t+j);
  }
}

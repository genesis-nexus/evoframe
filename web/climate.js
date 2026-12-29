import { noise,rgb,tone } from './architect.js';
import { clamp } from '../src/scenario.js';

// Light, air and ground for every place in the catalogue. A scene asks for the climate
// of its site and builds the same landscape under it, whatever planet it stands on.
const day={dir:[.72,-.1,.56],sun:[2.55,2.1,1.6],sky:[.5,.63,.92],bounce:[.32,.31,.22],zenith:[.11,.27,.64],horizon:[.62,.77,.95],moon:[.052,.07,.14],lamp:[.16,.09,.045],spill:[[.12,.06,.03],[.1,.06,.03],[.14,.07,.03]]};
const night=[.016,.024,.062];
const make=(light,more)=>({light:{...day,...light},low:[.62,.77,.95],top:[.1,.27,.68],haze:4200,near:700,thick:420,cloud:'heap',cover:.5,shade:[.42,.5,.66],fire:[1,.96,.9],night,...more});
const greens=['#4c7a2a','#5b8a33','#3f6d2a'],needles=['#2f5a35','#38663a','#284f34'];
const leaf={grass:'#5f8a37',meadow:'#86a244',soil:'#8a6a45',rock:'#7d7a74',sand:'#d9c08c',deep:'#0f4a63',shallow:'#3aa3a0',leaves:greens,needles,snowline:.55};
const climates={
  summer:make({}, {...leaf}),
  spring:make({sun:[2.8,2.3,1.75]},{...leaf,grass:'#7dab45',meadow:'#a3c455',leaves:['#74a03c','#8cb548','#629038'],cover:.42}),
  blossom:make({sun:[2.8,2.28,1.8]},{...leaf,grass:'#7dab45',meadow:'#a6c65c',leaves:['#f0aac4','#f7cbdb','#e58fb0'],petals:true,cover:.4}),
  autumn:make({sun:[2.9,2.05,1.25],sky:[.48,.56,.78]},{...leaf,grass:'#93903f',meadow:'#c0a64c',leaves:['#d2702a','#c4452a','#dfa236'],needles:['#46633a','#3b5836','#55683a'],low:[.8,.76,.74],top:[.16,.3,.6],shade:[.5,.46,.52],cover:.56}),
  winter:make({sun:[2.35,2.12,1.9],sky:[.62,.76,1.05],snow:true},{...leaf,grass:'#8a9a7a',meadow:'#a5ae8c',leaves:['#9aa39c','#b3bab4','#87918b'],bare:true,low:[.78,.86,.95],top:[.24,.42,.72],shade:[.55,.62,.74],cover:.6,deep:'#12465e',shallow:'#5a9fb0',snowline:0}),
  polar:make({sun:[2.2,1.85,1.6],sky:[.6,.76,1.08],snow:true},{...leaf,grass:'#7f9286',meadow:'#9daa94',leaves:['#8b9a94','#a5b1ab','#7a8a85'],bare:true,low:[.8,.8,.92],top:[.2,.38,.72],shade:[.52,.58,.75],cover:.5,deep:'#0e3f5c',shallow:'#4f98b0',snowline:0,aurora:true}),
  tundra:make({sun:[2.5,2.05,1.55],sky:[.55,.7,1]},{...leaf,grass:'#7f8f4a',meadow:'#a59a55',leaves:['#8d8a3a','#a8803a','#6f7d38'],low:[.72,.8,.92],cover:.5,snowline:.34}),
  tropical:make({sun:[2.8,2.35,1.75],sky:[.5,.7,.98]},{...leaf,grass:'#4f9a3a',meadow:'#7fb845',leaves:['#3f8a34','#56a03a','#2f7534'],palms:true,deep:'#075a78',shallow:'#33c4b8',sand:'#ecd9a6',low:[.6,.82,.92],top:[.07,.3,.7],cover:.62,snowline:.95}),
  monsoon:make({sun:[1.7,1.5,1.25],sky:[.62,.72,.84]},{...leaf,grass:'#4a8a38',meadow:'#6fa843',leaves:['#3a7d32','#4c9237','#2b6b30'],palms:true,deep:'#1a5668',shallow:'#4a9c98',low:[.56,.64,.7],top:[.26,.34,.44],shade:[.3,.34,.4],fire:[.7,.72,.74],cover:.9,haze:2600,snowline:.95}),
  arid:make({sun:[3,2.3,1.5],sky:[.5,.6,.82],bounce:[.5,.36,.22]},{...leaf,grass:'#c49a5c',meadow:'#d4b06c',soil:'#b0764a',rock:'#b07a52',sand:'#e2bd80',leaves:['#8a9a4a','#9aa858','#76863f'],needles:['#6f8046','#7c8c4c','#62733e'],dry:true,low:[.92,.8,.66],top:[.14,.34,.7],cover:.22,haze:3400,snowline:.8,deep:'#14606e',shallow:'#4fb0a4'}),
  mars:make({sun:[2.7,1.95,1.35],sky:[.5,.36,.28],bounce:[.42,.22,.13],zenith:[.36,.2,.14],horizon:[.92,.62,.4]},{...leaf,grass:'#a24c2e',meadow:'#b8633c',soil:'#84402a',rock:'#80402e',sand:'#c27f54',leaves:['#7a8f4a','#93a052','#64783f'],needles:['#5a7048','#66804c','#4e6340'],deep:'#3f4a55',shallow:'#8f7a66',dry:true,low:[.86,.55,.34],top:[.34,.17,.11],cloud:'wisp',cover:.25,shade:[.6,.38,.26],fire:[1,.72,.5],haze:2700,near:460,thick:260,snowline:2,night:[.03,.02,.03],barren:true}),
  marsice:make({sun:[2.4,1.95,1.6],sky:[.6,.5,.5],bounce:[.4,.3,.26],zenith:[.4,.3,.28],horizon:[.95,.76,.62],snow:true},{...leaf,grass:'#b56a48',meadow:'#c98a64',soil:'#94543c',rock:'#80503f',sand:'#d8a47c',leaves:['#8a9a7a','#a0ac8a','#76866a'],deep:'#3a5668',shallow:'#7c98a2',bare:true,dry:true,low:[.92,.74,.62],top:[.4,.27,.24],cloud:'wisp',cover:.3,shade:[.6,.46,.4],fire:[1,.86,.74],haze:2400,near:420,snowline:0,night:[.03,.025,.04],barren:true}),
  moon:make({dir:[.8,-.2,.34],sun:[3.3,3.15,2.9],sky:[.05,.055,.07],bounce:[.13,.13,.14],zenith:[.004,.005,.01],horizon:[.012,.014,.022],moon:[.05,.06,.09]},{...leaf,grass:'#8f9097',meadow:'#a3a4aa',soil:'#6f7078',rock:'#7a7b83',sand:'#b4b5ba',leaves:['#8fa09a','#a3b2ac','#7c8f88'],needles:['#6f8580','#7d938d','#62776f'],deep:'#1c2836',shallow:'#55687a',dry:true,low:[.012,.014,.022],top:[.003,.004,.009],cloud:null,haze:1e6,snowline:2,stars:1,night:[.004,.005,.012],barren:true}),
  venus:make({sun:[2.6,1.9,1.05],sky:[.75,.55,.32],bounce:[.55,.36,.18],zenith:[.7,.42,.18],horizon:[1.05,.8,.46]},{...leaf,grass:'#a06a44',meadow:'#ba8456',soil:'#80523a',rock:'#7a4f3e',sand:'#cf9a66',leaves:['#8f9a4c','#a5a858','#7a863f'],deep:'#7a5a34',shallow:'#c09a5c',dry:true,low:[1.02,.7,.4],top:[.58,.28,.13],cloud:'heap',cover:.95,shade:[.72,.42,.22],fire:[1.15,.84,.52],haze:3000,near:420,thick:300,snowline:2,night:[.07,.035,.03],barren:true}),
  oria:make({dir:[-.5,-.52,.6],sun:[2.1,1.6,1.75],sky:[.5,.42,.85],bounce:[.2,.3,.36],zenith:[.13,.07,.34],horizon:[.72,.42,.68],moon:[.05,.06,.16]},{...leaf,grass:'#2a6a62',meadow:'#3f8f7c',soil:'#3a3560',rock:'#4a4378',sand:'#6f8fa0',leaves:['#8a5fd0','#4fb6c4','#d06fb0'],needles:['#3a6a80','#4a5a9a','#2f7a74'],deep:'#0f3f66',shallow:'#36b8c0',low:[.62,.34,.6],top:[.1,.05,.29],cloud:'wisp',cover:.5,shade:[.34,.2,.5],fire:[.95,.6,.85],haze:2600,near:460,snowline:.8,stars:.5,night:[.03,.02,.085],oria:true}),
  oriaice:make({dir:[-.5,-.52,.6],sun:[1.6,1.5,2],sky:[.5,.6,1],bounce:[.25,.3,.42],zenith:[.05,.08,.26],horizon:[.34,.46,.74],moon:[.055,.075,.18],snow:true},{...leaf,grass:'#4a7a90',meadow:'#6a9ab0',soil:'#3f4f78',rock:'#4a5a88',sand:'#9ab4c8',leaves:['#7f9ad8','#8fd0e0','#b09ae0'],deep:'#123a66',shallow:'#5ab4d0',bare:true,low:[.34,.46,.74],top:[.04,.07,.24],cloud:'wisp',cover:.4,shade:[.24,.3,.5],fire:[.7,.8,1],haze:2600,near:460,snowline:0,stars:.7,night:[.018,.03,.09],oria:true}),
  smog:make({dir:[-.42,-.72,.4],sun:[3.1,1.75,.92],sky:[.4,.34,.36],bounce:[.3,.2,.15],zenith:[.26,.19,.2],horizon:[.86,.5,.32]},{...leaf,grass:'#6e6a45',meadow:'#8a7c50',soil:'#6a5240',rock:'#5f5852',sand:'#a08864',leaves:['#6f7a3c','#8a7a3a','#5c6a36'],needles:['#4c5838','#58603a','#434e34'],deep:'#2a3a3c',shallow:'#5f6a58',dry:true,low:[.74,.42,.27],top:[.2,.15,.17],cloud:'sheet',cover:.6,shade:[.2,.14,.16],fire:[1,.48,.22],haze:1700,near:380,snowline:2,night:[.028,.024,.05]})
};
// Earth fades like Mars in a dust storm, but never the shape of the land.
export function climateOf(pal={},env=null){
  if(!env)return {...climates.summer,name:'summer',key:'summer'};
  const {region,season,planet}=env,spring=season===0,autumn=season===2;
  const name=planet==='moon'?'moon':planet==='mars'?(region==='ice'?'marsice':'mars'):planet==='venus'?'venus':planet==='oria'?(region==='ice'?'oriaice':'oria'):planet==='future'?'smog':
    region==='polar'?(season===1?'tundra':'polar'):region==='tropical'?(env.rain?'monsoon':'tropical'):region==='arid'?'arid':pal.snow?'winter':spring?(region==='blossom'?'blossom':'spring'):autumn?'autumn':'summer';
  return under({...climates[name],name,key:name},env.hazard,planet);
}
// ---- Disasters --------------------------------------------------------------
const lean=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k),times=(a,k)=>a.map(x=>x*k);
const blend=(a,b,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
const tinted=(c,list)=>Object.fromEntries(list.map(([key,to,k])=>[key,Array.isArray(to)?c[key].map((x,i)=>blend(x,to[i%to.length],k)):blend(c[key],to,k)]));
// Storm light: a weak sun, a heavy sky and thick air. Other planets keep their own hue.
function gloom(c,k,{hue=[.3,.35,.38],haze=.6,rough=0,cover=1}={}){
  const mean=(c.low[0]+c.low[1]+c.low[2])/3,own=c.barren||c.oria||c.name==='smog'?times(c.low,.42):hue,low=lean(c.low,own,k),top=lean(c.top,times(own,.5),k*.9),grey=x=>{const m=(x[0]+x[1]+x[2])/3;return [m,m,m];};
  const light={...c.light,sun:times(lean(c.light.sun,grey(c.light.sun),k*.6),1-k*.74),sky:lean(c.light.sky,times(low,1.25+mean*.2),k*.85),zenith:lean(c.light.zenith,times(low,.8),k),horizon:lean(c.light.horizon,times(low,1.3),k),moon:times(c.light.moon,1-k*.4)};
  return {...c,light,low,top,cover:c.cloud?Math.max(c.cover,cover*k):c.cover,cloud:c.stars===1?null:c.cloud==='sheet'?'sheet':'heap',shade:lean(c.shade,times(own,.62),k),fire:lean(c.fire,times(own,1.9),k),haze:c.haze>1e5?c.haze:c.haze*(1-(1-haze)*k),near:c.near*(1-.45*k),rough};
}
const step=force=>force<.85?0:force<1.25?1:2;
// The look of a place while a disaster lasts. `key` names it for the picture store.
function under(c,hazard,planet){
  if(!hazard)return c;
  const {id,force=1}=hazard,n=step(force),out=(o,key=id)=>({...o,name:c.name,key:c.name+'~'+key,loose:['tornado','hurricane','wind','blizzard','earthquake'].includes(id)});
  const parched=(o,k)=>c.light.snow||c.barren?o:{...o,...tinted(o,[['grass','#b08a48',k],['meadow','#c9a45c',k],['soil','#a87a4c',k],['leaves',['#a08a45','#86683a','#b49a52'],k*.9],['needles',['#7a7040','#6a6038','#8a7c48'],k*.7]]),dry:true,petals:false,leafy:k>.6?'dry':undefined};
  if(id==='flood'){const o=gloom(c,.55,{hue:[.4,.44,.47],haze:.75,rough:.5});return out({...o,flood:[.72,1,1.32][n],mud:c.oria?['#2a4a7a','#4f7fae']:c.barren?['#7a4128','#a8633c']:c.name==='smog'?['#2c2a24','#4c473a']:['#54452f','#8a7350']},id+n);}
  if(id==='tornado')return out(gloom(c,.72,{hue:[.27,.33,.3],haze:.7,rough:.6}));
  if(id==='hurricane')return out(gloom(c,.92,{hue:[.27,.32,.36],haze:.4,rough:1}));
  if(id==='wind')return out(gloom(c,.46,{hue:[.5,.53,.55],haze:c.barren?.45:.7,rough:.8,cover:.9}));
  if(id==='blizzard'){
    const base=planet==='mars'?climates.marsice:planet==='oria'?climates.oriaice:c.name==='smog'?{...c,light:{...c.light,snow:true}}:c.light.snow?c:climates.winter,o=gloom({...base,name:c.name,palms:c.palms},.62,{hue:[.62,.67,.74],haze:.34,rough:.7});
    return out({...o,light:{...o.light,snow:true,sky:times(o.light.sky,1.15)},near:o.near*.7,snowline:c.barren?base.snowline:0,bare:true,aurora:false});
  }
  if(id==='drought'){const o=parched(c,.82);return out({...o,light:{...o.light,sun:times(o.light.sun,1.08)},low:lean(o.low,[.9,.8,.64],c.barren?0:.55),cover:o.cover*.25,haze:o.haze*.75,drain:[.55,.8,1][n],cracked:true},id+n);}
  if(id==='heatwave'){const o=parched(c,.45);return out({...o,light:{...o.light,sun:[o.light.sun[0]*1.2,o.light.sun[1]*1.12,o.light.sun[2]*.98]},low:lean(o.low,[1.02,.86,.6],c.stars===1?0:.5),top:lean(o.top,[.36,.44,.6],c.stars===1?0:.35),cover:o.cover*.2,haze:o.haze>1e5?o.haze:o.haze*.62,drain:.3});}
  if(id==='wildfire'){const o=parched(gloom(c,.7,{hue:[.62,.36,.2],haze:.5}),.3),own=c.oria?[.3,.34,.62]:[.47,.27,.17];return out({...o,light:{...o.light,sun:c.oria?[.9,1.1,1.9]:[1.5,.86,.46],sky:times(own,.75),horizon:times(own,1.5),zenith:times(own,.6)},low:own,top:times(own,.36),shade:times(own,.42),fire:times(own,1.7)});}
  if(id==='earthquake')return out({...c,low:lean(c.low,times([.72,.64,.54],c.stars===1?0:1),c.stars===1?0:.3),haze:c.haze>1e5?c.haze:c.haze*.62});
  if(id==='meteor')return out(c.stars===1?c:gloom(c,.4,{hue:[.46,.33,.3],haze:.85}));
  return c;
}
// `level` is the height of flood water in this scene when the flood is of usual strength.
export function lightOf(c,cam,level=7){
  const [ra,rb]=cam.right||[1,0],[ta,tb]=cam.toward||[0,1],[x,y,z]=c.light.dir,l=Math.hypot(x,y,z),dir=[(x*ra+y*ta)/l,(x*rb+y*tb)/l,z/l];
  return {...c.light,dir,...(c.loose?{loose:true}:{}),...(c.flood?{flood:{z:level*c.flood,deep:rgb(c.mud[0]),shallow:rgb(c.mud[1]),oria:!!c.oria}}:{}),fog:{near:c.near,length:c.haze,height:c.thick,sun:0,day:c.low,high:c.top.map((v,i)=>v*.6+c.low[i]*.4),glow:null,night:c.night}};
}
// ---- Sky -------------------------------------------------------------------
const fbm=(x,y,n=5)=>{let s=0,a=.5;for(let k=0;k<n;k++){s+=a*noise(x+k*17,y+k*9);x*=2.07;y*=2.07;a*=.5;}return s;},smooth=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};
export const SPAN=3200;
export const REACH=.92;
// Paints the air and its clouds, by day and by night. `focal` sets the scale of the view.
export function* skyPictures(c,focal){
  const W=32,H=150,air=[0,1].map(()=>new Uint8ClampedArray(W*H*4));
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const e=(1-(j+.5)/H)*REACH,q=(j*W+i)*4,low=Math.exp(-e*(c.light.snow?5:6.4));
    for(let k=0;k<3;k++){air[0][q+k]=tone(c.low[k]*low+c.top[k]*(1-low));air[1][q+k]=tone(c.night[k]*(1.5*low+.42*(1-low)));}air[0][q+3]=air[1][q+3]=255;
  }
  yield;
  if(!c.cloud)return {air,clouds:null,W,H};
  const w=1100,h=316,clouds=[0,1].map(()=>new Uint8ClampedArray(w*h*4)),cut=c.cloud==='heap'?.49-c.cover*.2:.62-c.cover*.26;
  for(let j=0;j<h;j++){
    if(j%12===11)yield;
    const e=(1-(j+.5)/h)*REACH;
    for(let i=0;i<w;i++){
      const x=(i/w-.5)*SPAN/focal,q=(j*w+i)*4;let d=0,lit=.5;
      if(c.cloud==='heap'){
        // Heaps rise from a flat base, in two rows. Each row is lit from the upper right.
        for(const [base,tall,size,seed,far] of [[.016,.1,4.6,4,.6],[.05,.2,2.3,37,.85],[.14,.36,1.2,21,1]]){
          const heap=smooth(cut-.02,cut+.24,fbm(x*size*.55+seed,seed*3.1,3))*tall*(.6+c.cover*.6),up=e-base,rough=fbm(x*size*2.6+seed,e*size*3.6+seed);
          const k=smooth(-.006,.014,up+(rough-.47)*.03)*smooth(0,.3*heap+.008,heap*.8-up+(rough-.47)*heap*1.9);if(k<.01||heap<.006)continue;
          const l=clamp((rough-fbm(x*size*2.4+seed+.16,e*size*4.4+seed+.2))*3.4+.34+.62*clamp(up/heap,0,1),0,1);d=d*(1-k*far)+k*far;lit=lit*(1-k)+l*k;
        }
        const veil=smooth(.52,.8,fbm(x*.7+50,e*9+3))*.34*c.cover;d=Math.max(d,veil*smooth(.05,.3,e));
      }else{
        const t=1/(e+(c.cloud==='sheet'?.085:.14)),u=x*t*(c.cloud==='sheet'?.62:.42)+3,v=t*1.35,n=fbm(u,v);d=smooth(cut-.04,cut+.2,n)*smooth(.01,.1,e)*(c.cloud==='wisp'?.6:.94);lit=clamp((n-fbm(u+.1,v+.12))*5+.45,0,1);
      }
      if(d<.01)continue;
      const g=Math.exp(-e*3);
      for(let k=0;k<3;k++){clouds[0][q+k]=tone((c.shade[k]+(c.fire[k]*1.15-c.shade[k])*lit)*(1-g*.35)+c.low[k]*g*.35);clouds[1][q+k]=tone(c.night[k]*(.9+1.7*lit));}clouds[0][q+3]=clouds[1][q+3]=d*250;
    }
  }
  return {air,clouds,W,H,w,h};
}

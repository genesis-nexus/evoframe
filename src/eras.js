// A long run lasts longer than 120 generations. Without anything new to answer, a search
// settles into one split and the world stops changing. So a long run gets a ceiling on its
// population and a series of eras: good years, lean years, hard years and newcomers, drawn
// from the seed. Eras are ordinary scheduled events at a low force, so every strategy in a
// comparison meets the same ones, a recording replays them, and the player shows them on
// the timeline. Nothing here asks a model.
export const LONG_RUN=120;
// The longest run lasts about two and a half hours at normal playback speed.
export const MAX_STEPS=2000;
export const MAX_EVENTS=500;
// The ceiling is this multiple of the starting population.
export const CAPACITY=50;
const kinds=[
  {effect:'aid',force:.35,names:{island:'Bountiful years',office:'Strong market',city:'Good years',orbit:'Supply surplus',wild:'Lush seasons',metro:'Boom years',dystopia:'Clean air years',alien:'Bright bloom'}},
  {effect:'shortage',force:.35,names:{island:'Lean years',office:'Budget squeeze',city:'Power crunch',orbit:'Thin supply lines',wild:'Sparse forage',metro:'Recession',dystopia:'Grid rationing',alien:'Dim seasons'}},
  {effect:'stress',force:.4,names:{island:'Hard years',office:'Crunch season',city:'Strained years',orbit:'Long shifts',wild:'Predator years',metro:'Overcrowded years',dystopia:'Crackdown',alien:'Restless grove'}},
  {effect:'boom',force:.4,names:{island:'Newcomers arrive',office:'Hiring wave',city:'Migration wave',orbit:'New crew rotation',wild:'Herd joins',metro:'Population boom',dystopia:'Refugee wave',alien:'New arrivals'}},
  {effect:'storm',force:.3,names:{island:'Stormy years',office:'Turbulent quarter',city:'Stormy years',orbit:'Radiation season',wild:'Harsh winters',metro:'Typhoon years',dystopia:'Acid rain years',alien:'Spore season'}}
];
// A small seeded generator of its own keeps this module free of imports.
function stream(seed){
  let a=(seed^0x9e3779b9)>>>0;
  return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=t+Math.imul(t^(t>>>7),61|t)^t;return ((t^(t>>>14))>>>0)/4294967296;};
}
// Eras of 30 to 110 generations, storms at most 50, with a calm stretch between most of them.
export function eras(world,steps,seed){
  if(steps<=LONG_RUN)return [];
  const rng=stream(seed),out=[];
  let t=20+Math.floor(rng()*30),last=-1;
  while(t<steps-10){
    let pick=Math.floor(rng()*kinds.length);
    if(pick===last)pick=(pick+1)%kinds.length;
    // Storms are the rarest kind of era.
    if(kinds[pick].effect==='storm'&&rng()<.5)pick=(pick+2)%kinds.length;
    const kind=kinds[pick],length=30+Math.floor(rng()*80),duration=Math.min(steps-t+1,kind.effect==='storm'?Math.min(50,length):length);
    out.push({at:t,effect:kind.effect,name:kind.names[world]??kind.names.island,force:kind.force,duration});
    last=pick;
    t+=duration+(rng()<.7?15+Math.floor(rng()*40):0);
  }
  return out;
}
// Adds eras and a ceiling to a long spec that has neither. Returns raw fields for validateSpec.
export function lengthen(raw){
  if(!(raw.steps>LONG_RUN)||raw.capacity!==undefined)return raw;
  const own=raw.events||[],room=Math.max(0,MAX_EVENTS-own.length);
  const events=[...own,...eras(raw.world,raw.steps,raw.seed??1).slice(0,room)].sort((a,b)=>a.at-b.at);
  return {...raw,capacity:CAPACITY,events};
}

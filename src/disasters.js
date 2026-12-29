// Natural disasters. Each generation of one takes supplies, health, buildings and lives.
// `by` names the preparation that helps, and `helps` how much of the damage it can prevent.
// These are illustrative rules. They make no claim about real hazards or losses.
export const disasters={
  flood:{name:'Flood',lasts:3,stock:10,health:11,people:.018,build:.25,by:'shelter',helps:.8},
  tornado:{name:'Tornado',lasts:2,stock:6,health:19,people:.032,build:.5,by:'shelter',helps:.55},
  wind:{name:'High winds',lasts:2,stock:4,health:12,people:.006,build:.15,by:'shelter',helps:.85},
  hurricane:{name:'Hurricane',lasts:2,stock:12,health:20,people:.032,build:.45,by:'shelter',helps:.75},
  blizzard:{name:'Blizzard',lasts:3,stock:11,health:8,people:.014,build:0,by:'stores',helps:.7},
  drought:{name:'Drought',lasts:4,stock:10,health:3.5,people:.007,build:0,by:'stores',helps:.6},
  heatwave:{name:'Heatwave',lasts:3,stock:7,health:9,people:.012,build:0,by:'stores',helps:.6},
  wildfire:{name:'Wildfire',lasts:2,stock:9,health:18,people:.024,build:.4,by:'shelter',helps:.7},
  earthquake:{name:'Earthquake',lasts:2,stock:9,health:25,people:.036,build:.8,by:'shelter',helps:.5,after:.35},
  meteor:{name:'Meteor shower',lasts:1,stock:8,health:24,people:.028,build:.7,by:'shelter',helps:.35}
};
export const isDisaster=id=>Object.hasOwn(disasters,id);
// Other planets have their own versions. A disaster that cannot happen there gives way to
// one that can.
const names={
  mars:{flood:'Meltwater flood',tornado:'Giant dust devil',wind:'Dust gale',earthquake:'Marsquake',blizzard:'Cold snap',heatwave:'Solar flare'},
  moon:{earthquake:'Moonquake',heatwave:'Solar flare'},
  venus:{tornado:'Cloud vortex',wind:'Acid gale',heatwave:'Heat surge',earthquake:'Venusquake'},
  oria:{earthquake:'Grovequake',wildfire:'Glowfire'},
  future:{flood:'Black tide',hurricane:'Acid hurricane',wildfire:'Firestorm'}
};
const instead={
  mars:{hurricane:'wind',drought:'heatwave',wildfire:'heatwave'},
  moon:{flood:'earthquake',tornado:'meteor',wind:'meteor',hurricane:'meteor',blizzard:'earthquake',drought:'heatwave',wildfire:'heatwave'},
  venus:{flood:'heatwave',hurricane:'wind',blizzard:'wind',drought:'heatwave',wildfire:'heatwave'}
};
export const possible=(id,planet='earth')=>!instead[planet]?.[id];
export const disasterName=(id,planet='earth')=>names[planet]?.[id]??disasters[id].name;
const usual=(id,name)=>name===disasters[id].name||Object.values(names).some(n=>n[id]===name);
export function localize(event,planet){
  if(!isDisaster(event.effect))return event;
  const effect=instead[planet]?.[event.effect]??event.effect;
  if(effect===event.effect&&!usual(effect,event.name))return event;
  const name=disasterName(effect,planet);
  return effect===event.effect&&name===event.name?event:{...event,effect,name};
}
// How exposed each world is. Everything not listed counts as 1.
const exposure={
  island:{flood:1.1,hurricane:1.1,drought:1.15},
  office:{flood:.75,tornado:.8,wind:.7,drought:.4,wildfire:.5,heatwave:.8,blizzard:.8},
  orbit:{meteor:1.25,heatwave:1.2,earthquake:1.1},
  city:{drought:.8,heatwave:1.05},
  wild:{wind:.6,earthquake:.5,flood:.8,drought:1.2,wildfire:1.35},
  metro:{flood:1.1,earthquake:1.1,drought:.7,wildfire:.6},
  dystopia:{flood:1.1,heatwave:1.1},
  alien:{wildfire:1.15}
};
// Adds up what the active disasters take in one generation. Fire spreads faster over dry land.
export function damage(world,list,ready){
  const out={stock:0,health:0,people:0,build:0},dry=list.some(h=>h.id==='drought'||h.id==='heatwave');
  for(const {id,force} of list){
    const d=disasters[id],k=force*(exposure[world]?.[id]??1)*(id==='wildfire'&&dry?1.35:1)*(1-d.helps*ready[d.by]);
    for(const key in out)out[key]+=d[key]*k;
  }
  return out;
}
// What each region has to fear in its four seasons. Quakes and meteors need no season.
const risks={
  temperate:[{flood:3,tornado:3,wind:1},{tornado:2,drought:3,heatwave:3,wildfire:2},{wind:3,flood:2,hurricane:1},{blizzard:4,wind:2}],
  blossom:[{flood:2,wind:1,earthquake:1},{hurricane:2,heatwave:3,flood:2},{hurricane:3,wind:2,earthquake:1},{blizzard:3,earthquake:1}],
  tropical:[{drought:3,heatwave:3,wildfire:1},{flood:5,wind:2},{hurricane:2,tornado:1,drought:1},{flood:3,hurricane:3,wind:1}],
  polar:[{flood:3,wind:2},{wildfire:1,wind:1,heatwave:1},{blizzard:3,wind:2},{blizzard:5,wind:2}],
  arid:[{flood:1,wind:2,earthquake:1},{drought:4,heatwave:4,wildfire:2},{tornado:2,wind:4,drought:2},{wind:2,drought:2,earthquake:1}],
  rust:[{tornado:3,wind:1},{tornado:2,heatwave:2,flood:1},{wind:4,tornado:3},{blizzard:4}],
  ice:[{earthquake:2,wind:1},{heatwave:2,meteor:1},{blizzard:3,wind:2},{blizzard:5}],
  cloud:[{wind:1,earthquake:1},{heatwave:4},{wind:4,tornado:3},{tornado:2,wind:1}],
  sulfur:[{wind:2},{heatwave:4},{wind:4,tornado:3},{tornado:2,earthquake:1}],
  lunar:[{meteor:2},{heatwave:2},{meteor:2,earthquake:1},{earthquake:2}],
  glow:[{flood:3,wind:1},{heatwave:3,wildfire:2,drought:2},{tornado:2,wind:3},{blizzard:2,flood:2}],
  smog:[{flood:3,wind:1},{heatwave:3,wildfire:2,drought:2},{hurricane:3,flood:3},{blizzard:3,earthquake:1}]
};
export const surpriseLevels={rare:.09,often:.24};
// Draws one disaster for a place and season, or nothing. Every call uses four numbers.
export function draw(rng,{region='temperate',season=0,planet='earth'},level){
  const strikes=rng()<surpriseLevels[level],pick=rng(),strength=rng(),length=rng();if(!strikes)return null;
  const table=Object.entries({earthquake:.6,meteor:.25,...risks[region]?.[season]}).filter(([id])=>possible(id,planet)),total=table.reduce((n,[,w])=>n+w,0);
  let at=pick*total,id=table[0][0];for(const [name,w] of table){id=name;at-=w;if(at<0)break;}
  const lasts=disasters[id].lasts;
  return {effect:id,name:disasterName(id,planet),force:Math.round((.6+.9*strength)*20)/20,duration:Math.max(1,lasts+(length<.25&&lasts>1?-1:length>.8?1:0))};
}
const scene={island:'the village',office:'the city',orbit:'the colony',city:'the city',wild:'the valley',metro:'the city',dystopia:'the district',alien:'the grove'};
const lines={
  flood:p=>'Flood water spreads through '+p,tornado:p=>'A tornado tears through '+p,wind:p=>'High winds batter '+p,hurricane:p=>'A hurricane sweeps over '+p,
  blizzard:p=>'A blizzard buries '+p,drought:p=>'The rains fail and '+p+' dries out',heatwave:p=>'A heatwave settles over '+p,wildfire:p=>'A wildfire closes in on '+p,
  earthquake:p=>'An earthquake shakes '+p,meteor:p=>'Meteors fall on '+p
};
const article=name=>(/^[aeiou]/i.test(name)?'An ':'A ')+name[0].toLowerCase()+name.slice(1);
// The first words of a story, such as “A tornado tears through the village”.
export function headline(event,world){
  const {effect:id,name}=event,p=scene[world];
  if(name===disasters[id].name)return lines[id](p);
  return (/s$|winds/i.test(name)?name:article(name))+' hits '+p;
}
export const over=event=>'The '+event.name[0].toLowerCase()+event.name.slice(1)+(/s$/.test(event.name)?' are over':' is over');

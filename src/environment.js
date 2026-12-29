import { localize } from './disasters.js';
// A stylized time-lapse calendar, not an astronomical or meteorological forecast.
// The fourth tuple value is the locality's offset in the four-part annual cycle.
export const planets={
  earth:{name:'Earth',hours:4,cost:0,sites:{
    vancouver:['Vancouver Island','Canada','temperate',0],
    colombo:['Colombo','Sri Lanka','tropical',0],
    kyoto:['Kyoto','Japan','blossom',0],
    tromso:['Tromsø','Norway','polar',0],
    queenstown:['Queenstown','New Zealand','temperate',2],
    atacama:['Atacama','Chile','arid',2],
    tokyo:['Tokyo Bay','Japan','temperate',0]}},
  mars:{name:'Mars',hours:4,cost:2.4,sites:{
    gale:['Gale Crater','Equatorial basin','rust',0],
    valles:['Valles Marineris','Canyon','arid',2],
    boreum:['Planum Boreum','Polar plateau','ice',0]}},
  venus:{name:'Venus',hours:2,cost:3.1,sites:{
    ishtar:['Ishtar Terra','Cloud colony','cloud',0],
    aphrodite:['Aphrodite Terra','High winds','sulfur',0]}},
  moon:{name:'Moon',hours:2,cost:3.5,sites:{
    tranquility:['Sea of Tranquility','Lunar plain','lunar',0],
    shackleton:['Shackleton Crater','Polar outpost','ice',0]}},
  oria:{name:'Oria',hours:3,cost:.8,sites:{
    glassfen:['Glass Fen','Glowing wetland','glow',0],
    twinmesa:['Twin Sun Mesa','High plateau','glow',1],
    umbra:['Umbra Shelf','Frozen night side','ice',0]}},
  future:{name:'Earth 2149',hours:4,cost:1.1,sites:{
    ashport:['Ashport','Drowned coast','smog',0],
    domenine:['Dome Nine','Dead interior','arid',2]}}
};
// Where a world plays when its brief names no place.
const home={orbit:['mars'],alien:['oria'],dystopia:['future'],metro:['earth','tokyo']};
const regions={
  temperate:[['Spring','Summer','Autumn','Winter'],[2,3,0,-5]],
  blossom:[['Spring','Summer','Autumn','Winter'],[3,1,1,-3]],
  tropical:[['Dry season','SW monsoon','Intermonsoon','NE monsoon'],[0,3,-1,1]],
  polar:[['Thaw','Midnight sun','First frost','Polar night'],[0,2,-4,-7]],
  arid:[['Bloom','Heatwave','Dry winds','Cool season'],[1,-4,-3,0]],
  rust:[['Spring','Summer','Dust season','Winter'],[1,2,-4,-3]],
  ice:[['Thaw','Sunlit ice','Refreeze','Deep frost'],[-1,0,-4,-6]],
  cloud:[['Clear skies','Solar high','High winds','Cloudfall'],[1,0,-2,-4]],
  sulfur:[['Haze','Solar high','Turbulence','Acid mist'],[0,-2,-4,-5]],
  lunar:[['First quarter','Full Earth','Last quarter','New Earth'],[-2,1,-2,-4]],
  glow:[['First light','Twin noon','Spore drift','Long dusk'],[2,0,-2,-3]],
  smog:[['Grey spring','Heat dome','Acid season','Black winter'],[1,-2,-3,-3]]
};
export function normalizePlace(raw={}){
  const planet=raw.planet??'earth';
  if(typeof planet!=='string'||!Object.hasOwn(planets,planet))throw Error('Select an available planet.');
  const sites=planets[planet].sites,location=raw.location??Object.keys(sites)[0];
  if(typeof location!=='string'||!Object.hasOwn(sites,location))throw Error('This location is unavailable on '+planets[planet].name+'.');
  const hour=raw.hour??9, season=raw.season??sites[location][3], length=raw.length??4;
  if(!Number.isInteger(hour)||hour<0||hour>23||!Number.isInteger(season)||season<0||season>3||
     !Number.isInteger(length)||length<1||length>30)throw Error('Choose a valid hour, season and season duration.');
  return {planet,location,hour,season,length};
}
export function seasonNames(p){return regions[planets[p.planet].sites[p.location][2]][0];}
export function placeFromPrompt(spec){
  const text=String(spec?.prompt??'').toLowerCase();
  let [planet,location]=home[spec?.world]||['earth'];
  for(const [key,p] of Object.entries(planets))if(new RegExp('\\b'+p.name+'\\b','i').test(text)&&planet!==key){planet=key;location=undefined;}
  for(const [name,p] of Object.entries(planets))for(const [id,[label]] of Object.entries(p.sites)){
    if(text.includes(label.toLowerCase())||id!=='gale'&&new RegExp('\\b'+id+'\\b').test(text)){planet=name;location=id;}
  }
  const place=normalizePlace({planet,location});
  const hour=text.match(/\b([01]?\d|2[0-3]):[0-5]\d\b/);
  if(hour)place.hour=Number(hour[1]);
  else if(/\b(dawn|sunrise)\b/.test(text))place.hour=6;
  else if(/\b(dusk|sunset)\b/.test(text))place.hour=18;
  else if(/\b(night|midnight)\b/.test(text))place.hour=0;
  const which=seasonNames(place).findIndex(label=>new RegExp('\\b(?:start(?:ing|s)? in|begin(?:ning|s)? in|during) '+label.toLowerCase()+'\\b').test(text));
  if(which>=0)place.season=which;
  return place;
}
export function atTime(place,time){
  const p=planets[place.planet], [name,area,region]=p.sites[place.location];
  const [names,effects]=regions[region];
  const minutes=Math.floor((place.hour+time*p.hours)*60+1e-7)%1440;
  const hour=(place.hour+time*p.hours)%24;
  const season=(place.season+Math.floor(time/place.length))%4;
  const day=2*Math.PI*(hour-12)/24;
  let light=Math.cos(day);
  if(region==='polar'&&season===1)light=.68+.32*light;
  if(region==='polar'&&season===3)light=-.55+.3*light;
  const night=Math.min(1,Math.max(0,(.28-light)*1.86));
  const dusk=Math.max(0,1-Math.abs(light)/.56);
  const snow=region==='ice'||region==='polar'&&season!==1||(['blossom','temperate'].includes(region)&&season===3);
  const rain=region==='tropical'&&(season===1||season===3)||region==='smog'&&season===2;
  const dust=(region==='rust'||region==='arid'||region==='sulfur')&&season===2;
  const clock=[Math.floor(minutes/60),minutes%60].map(n=>String(n).padStart(2,'0')).join(':');
  const phase=night>.73?'Night':dusk>.15?(hour<12?'Dawn':'Dusk'):'Day';
  const shift=effects[season]-p.cost-(night>.72?1.25:0);
  return {...place,name,area,region,season,seasonName:names[season],hour,night,dusk,snow,rain,dust,clock,phase,shift};
}
export function located(spec,place){
  const environment=normalizePlace(place??spec.environment??placeFromPrompt(spec));
  return {...spec,...(spec?.events?{events:spec.events.map(e=>localize(e,environment.planet))}:{}),environment};
}

// Takes a still picture of every place for the map, the scenario cards and the first
// moments of a visit. Run it again after a visual change: node bin/previews.js [id ...]
import { createRequire } from 'node:module';
import { mkdirSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './inline.js';
import { drawFrame } from '../web/scene.js';
import { packs,parsePrompt,simulate } from '../src/engine.js';
import { located,planets } from '../src/environment.js';
import { importRun } from '../src/trace.js';
import { sampleTrace } from '../src/sample.js';
import { trials } from '../src/demos.js';
import { isDisaster } from '../src/disasters.js';
const { createCanvas }=createRequire(import.meta.url)('@napi-rs/canvas');
const list={
  tidehaven:['island','earth','kyoto'],pines:['wild','earth','tromso',1],meridian:['metro','earth','tokyo'],studio:['office','earth','colombo'],tower:['office','earth','colombo'],sunport:['city','earth','queenstown'],
  moon:['orbit','moon','tranquility'],mars:['orbit','mars','gale'],venus:['orbit','venus','ishtar'],glowwood:['alien','oria','glassfen'],ashport:['dystopia','future','ashport'],evolution:['trace']
};
const dir=join(root,'web','previews'),wanted=process.argv.slice(2);mkdirSync(dir,{recursive:true});
for(const [id,[world,planet,location,season]] of Object.entries(list)){
  if(wanted.length&&!wanted.includes(id))continue;
  const time=world==='trace'?26:7,run=world==='trace'?importRun(JSON.stringify(sampleTrace())):simulate(located(parsePrompt(packs[world].demo),{planet,location,...(season===undefined?{}:{season}),length:30,hour:((11-time*planets[planet].hours)%24+24)%24}));
  // Pictures are drawn at twice their size and then reduced.
  const big=createCanvas(1440,864),small=createCanvas(720,432),x=small.getContext('2d');
  drawFrame(big,run,time,{clock:11.3,center:.505,heightUnit:864,static:true,settled:true,officeView:id==='tower'?'tower':undefined});
  x.imageSmoothingQuality='high';x.drawImage(big,0,0,720,432);
  const file=await small.encode('webp',76);writeFileSync(join(dir,id+'.webp'),file);console.log(id,Math.round(file.length/1024)+' KB');
}
// The cards of the disaster scenarios show the worst moment of each.
const worst={tornado:[15.9,'tornado'],flood:[8.5,'flood'],hurricane:[7.9,'hurricane'],wildfire:[13.4,'wildfire'],meteor:[14.62,'meteor',16.35],surprise:[7.3,'earthquake']};
for(const {id,prompt} of trials){
  if(wanted.length&&!wanted.includes(id))continue;
  const [time,effect,clock=time*4.5]=worst[id],spec=located(parsePrompt(prompt)),env=spec.environment,run=simulate({...spec,environment:{...env,length:30,hour:((12-Math.floor(time)*planets[env.planet].hours)%24+24)%24}});
  if(!run.frames[Math.floor(time)].events.some(e=>isDisaster(e.effect)&&e.effect===effect))throw Error('No '+effect+' at '+time+' in '+id+'.');
  const big=createCanvas(1080,648),small=createCanvas(540,324),x=small.getContext('2d');drawFrame(big,run,time,{clock,center:.505,heightUnit:735,static:true,settled:true});
  x.imageSmoothingQuality='high';x.drawImage(big,0,0,540,324);const file=await small.encode('webp',72);writeFileSync(join(dir,id+'.webp'),file);console.log(id,Math.round(file.length/1024)+' KB');
}

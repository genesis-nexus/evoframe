// Optional playback probe. Loads a place and plays it the way the browser player does, with
// the same pacing, figures and camera, on the native canvas used by bin/film.js. It reports
// how long loading took, how long frames took and how many were shown before their
// pictures were sharp. No browser is needed, so the numbers are a guide only: a browser
// draws pictures on the graphics card and bakes places in a worker, also the next season
// of a place, so its frames are faster and new seasons arrive sharp. Here everything runs
// on one thread, so a new season or weather shows soft frames while it bakes.
//   node bin/probe.js island 1920 1080 20 film
// World, width, height, seconds of playback and mode (play or film).
import { createRequire } from 'node:module';
import { packs, parsePrompt, simulate } from '../src/engine.js';
import { located } from '../src/environment.js';
import { drawFrame } from '../web/scene.js';
import { pacer, viewSettings } from '../web/pacing.js';
const { createCanvas }=createRequire(import.meta.url)('@napi-rs/canvas');
const [world='island',width='1920',height='1080',seconds='20',mode='play']=process.argv.slice(2);
const film=mode==='film',run=simulate(located(parsePrompt(packs[world].demo)));
const canvas=createCanvas(+width,+height),refresh=1000/60,generationSeconds=4.5;
let clock=0;const pace=pacer({refresh,clock:()=>clock});
const view={...viewSettings({width:+width,height:+height,film}),settled:false};
const draw=time=>drawFrame(canvas,run,time,{...view,clock:time*generationSeconds,live:pace.live(),budget:pace.budget()});
// Loading: the player's clock stands still until the place is sharp.
let loadFrames=0;const loadStart=performance.now();
while(pace.holding(draw(0))&&loadFrames<2000)loadFrames++;
const loadMs=performance.now()-loadStart;
// Playback on a 60 Hz display. A frame that takes longer delays the beats after it.
let time=0,soft=0,painted=0;const costs=[],grades=[],beats=[];
for(let vsync=0;clock<+seconds*1000;vsync++){
  const now=vsync*refresh;if(now<clock)continue;clock=now;
  if(!pace.due(now))continue;
  time=Math.min(run.frames.length-.001,now/1000/generationSeconds);
  const start=performance.now(),camera=draw(time),ms=performance.now()-start;
  pace.measure(ms,camera);painted++;costs.push(ms);grades.push(pace.grade());beats.push(vsync);
  if(camera.pending)soft++;
  clock=now+ms;
}
costs.sort((a,b)=>a-b);
const at=q=>+costs[Math.min(costs.length-1,Math.floor(q*costs.length))].toFixed(1);
console.log(JSON.stringify({world,size:width+'x'+height,mode:film?'film':'play',loadMs:Math.round(loadMs),loadFrames,
  frames:painted,medianMs:at(.5),p95Ms:at(.95),longestMs:at(1),softFrames:soft,
  beatsPerFrame:pace.every(),gradeChanges:grades.filter((g,i)=>i&&g!==grades[i-1]).length,finalGrade:pace.grade(),
  playedGenerations:+time.toFixed(2)}));

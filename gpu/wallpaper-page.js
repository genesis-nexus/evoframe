// A live wallpaper drawn in 3D: one saved run, from one high camera, again and again.
// The run comes from the page's replay slot, or else the place's own demo is simulated
// here. Nothing moves the camera; only the simulation plays. No network, no model.
import { packs,parsePrompt,simulate } from '../src/engine.js';
import { located } from '../src/environment.js';
import { importRun } from '../src/trace.js';
import { sceneCaption } from '../src/director.js';
import { density } from '../web/pacing.js';
import { WorldView } from './world.js';

export const PLACES=['island','wild','alien'];
const $=id=>document.getElementById(id),saved=$('savedRun'),SECONDS=4.5,HOLD=6000,FADE=1400;
const run=saved?importRun(saved.textContent):simulate(located(parsePrompt(packs[document.body.dataset.place||'wild'].demo)));
const last=run.frames.length-1,canvas=$('view');
// A wallpaper draws every pixel of the screen, at a steady 30 frames a second.
const pixels=()=>{const d=density(canvas.clientWidth,canvas.clientHeight,devicePixelRatio);return [Math.round(canvas.clientWidth*d),Math.round(canvas.clientHeight*d)];};
let view=null,ready=false,time=0,paused=false,before=0,painted=0,restingUntil=0;
function caption(){const f=run.frames[Math.min(last,Math.floor(time))],text=sceneCaption(run,f);if($('story').textContent!==text)$('story').textContent=text;}
function tick(now){
  const dt=Math.min(100,now-(before||now));before=now;
  if(ready&&!document.hidden&&!paused){
    if(time<last+.98)time=Math.min(last+.98,time+dt/1000/SECONDS);
    // At the end the last scene holds, fades out, and the run starts again.
    else if(!restingUntil)restingUntil=now+HOLD;
    else if(now>restingUntil&&!document.body.classList.contains('fading')){document.body.classList.add('fading');setTimeout(()=>{time=0;restingUntil=0;document.body.classList.remove('fading');},FADE);}
    if(now-painted>=1000/31){painted=now;view.size(...pixels());view.render(run,time,{clock:time*SECONDS,settled:false});caption();}
  }
  requestAnimationFrame(tick);
}
async function begin(){
  if(run.lanes||!PLACES.includes(run.spec.world))throw Error('The 3D wallpaper draws '+PLACES.join(' and ')+' runs so far. Use the canvas wallpaper for this one.');
  view=new WorldView(canvas,{});await view.start();
  // The fixed camera looks a little above the canvas player's eye, so whole peaks and the sky
  // show. A page may set its own lift, in radians, with data-tilt.
  view.look.tilt=Math.max(-.3,Math.min(.3,+(document.body.dataset.tilt??.12)||0));view.size(...pixels());
  await view.warm(run,0,{clock:0});ready=true;$('wait').hidden=true;document.body.dataset.ready=view.backend;
}
begin().catch(error=>{console.error(error?.stack||error);$('wait').children[0].textContent='This screen could not start the 3D wallpaper';$('wait').children[1].textContent=String(error?.message||error).slice(0,200);document.body.dataset.ready='failed';});
requestAnimationFrame(tick);
// A host app pauses the wallpaper while the screen sleeps or is locked.
window.evoframeWallpaper={pause(on){paused=!!on;before=0;},captions(on){document.body.classList.toggle('captions',!!on);},get triangles(){let n=0;view?.scene.traverseVisible(o=>{if(o.isMesh&&o.geometry.index)n+=o.geometry.index.count/3*(o.count||1);});return n;},seek(gen){time=Math.max(0,Math.min(last+.98,+gen||0));restingUntil=0;painted=0;}};

// Plays one run of a place outdoors in 3D. It needs nothing but this file: the run is
// simulated here from the place's own demo, with the same seed as the canvas player.
import { packs,parsePrompt,simulate } from '../src/engine.js';
import { located } from '../src/environment.js';
import { density } from '../web/pacing.js';
import { WorldView } from './world.js';

const $=id=>document.getElementById(id),hash=new URLSearchParams(location.hash.slice(1)),place=hash.get('place')||document.body.dataset.place||'island';
const run=simulate(located(parsePrompt(packs[place].demo))),SECONDS=4.5,last=run.frames.length-1,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const icons={pause:'<svg viewBox="0 0 16 16"><path d="M3 2h3.6v12H3zM9.4 2H13v12H9.4z"/></svg>',play:'<svg viewBox="0 0 16 16"><path d="M4 1.8 14 8 4 14.2z"/></svg>'};
let time=hash.has('gen')?Math.min(last,+hash.get('gen')||0):0,playing=!still&&!hash.has('still'),view=null,ready=false,before=0,seeking=false;
if(hash.has('clean'))document.body.classList.add('clean');
const canvas=$('view'),pixels=()=>{const d=density(canvas.clientWidth,canvas.clientHeight,devicePixelRatio);return [Math.round(canvas.clientWidth*d),Math.round(canvas.clientHeight*d)];};
function labels(){const f=run.frames[Math.floor(time)],s=f.state;$('story').textContent=(f.events.map(e=>e.name).join(' · ')||run.spec.title)+' · '+Math.round(s.people)+' people, '+Math.round(s.stock)+'% stores, '+Math.round(s.health)+'% resilience';$('gen').textContent='Gen '+Math.floor(time)+' / '+last;if(!seeking)$('seek').value=time;$('play').innerHTML=playing?icons.pause:icons.play;}
function tick(now){
  const dt=Math.min(100,now-(before||now));before=now;
  if(ready&&!document.hidden){if(playing&&!seeking){time+=dt/1000/SECONDS;if(time>last+.98)time=0;}view.size(...pixels());view.render(run,time,{clock:time*SECONDS,settled:!playing});labels();}
  requestAnimationFrame(tick);
}
$('title').textContent=run.spec.title;$('seek').max=last+.98;$('seek').oninput=e=>{time=+e.target.value;};$('seek').onpointerdown=()=>{seeking=true;};addEventListener('pointerup',()=>{seeking=false;});$('play').onclick=()=>{playing=!playing;};
addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();playing=!playing;}});
async function begin(force){
  const phone=matchMedia('(pointer: coarse)').matches&&Math.min(innerWidth,innerHeight)<620;view=new WorldView(canvas,{force,phone});await view.start();view.size(...pixels());
  for(const k of ['yaw','tilt','zoom'])if(hash.has(k))view.look[k]=+hash.get(k);
  await view.warm(run,time,{clock:time*SECONDS});view.steer();ready=true;$('wait').hidden=true;$('backend').textContent=view.backend;document.body.dataset.ready=view.backend;
}
begin(hash.has('webgl')?'webgl':undefined).catch(error=>{console.error(error?.stack||error);$('wait').children[0].textContent='This browser could not start the 3D view';$('wait').children[1].textContent=String(error?.message||error).slice(0,200);document.body.dataset.ready='failed';});
requestAnimationFrame(tick);
window.world={get view(){return view;},get time(){return time;},set time(t){time=t;},set playing(p){playing=p;}};

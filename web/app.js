import { chatPanel } from './chat.js';
import { compare, compareStory, laneFrame, letters } from '../src/comparison.js';
import { atTime, located, planets } from '../src/environment.js';
import { directorPanel, directTurn, prepareDirection, directionStatus, waitingForScene } from './direction.js';
import { sceneCaption } from '../src/director.js';
import { directorDemo, islandComparison, officeComparison } from '../src/demos.js';
import { releasePlace, currentOffice, currentView, mountStudio, skyLabel, withPlace, drawLanes, laneLabels, environmentPanel, comparisonPanel } from './studio.js';
import { sampleTrace } from '../src/sample.js';
import { packs, parsePrompt, simulate, begin, advance, recipe } from '../src/engine.js';
import { clamp, packFor } from '../src/scenario.js';
import { importRun } from '../src/trace.js';
import { compileScenario, endpointURL, rule, suggest, usageSummary } from '../src/model.js';
import { drawFrame } from './scene.js';
import { still,stillFor,stillURL } from './previews.js';
import { mountAtlas,placeTitle,places } from './atlas.js';
import { hazardPanel } from './hazards.js';
import { trials } from '../src/demos.js';
import { isDisaster } from '../src/disasters.js';
import { icon, fillIcons } from './icons.js';
import { density, pacer, viewSettings } from './pacing.js';
import { depth } from './depth.js';
import { mountVerse } from './verse.js';
import { fromLink } from '../src/multiverse.js';
import { helper } from './helper.js';
import { sceneAt } from '../src/scenery.js';
import { sceneLine, sceneNow, scenePanel } from './scenecard.js';
import { furnish, learned } from './library.js';

const $=id=>document.getElementById(id);
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=x=>Number.isInteger(x)?x.toLocaleString('en-US'):String(+x.toPrecision(5));
const pad=x=>String(x).padStart(2,'0');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas=$('world'), panel=$('panel'), content=$('content');
const library=Object.entries(packs).map(([id,p])=>({id,spec:located(parsePrompt(p.demo))}));
const sample=importRun(JSON.stringify(sampleTrace()));
const archive=[], speeds=[.5,1,2,4,8];
const color=['#c4f978','#ffce75','#8fddff'];
let run, time=0, speed=1, playing=!reduced, beforePanel=false, zoom=1, dx=0,dy=0;
let dirty=true, lastUI='',lastPaint=-1, lastClock=0, dragging=false, toastTimer, settings=null;
let filmMode=false, compiling=null, guide=null, autoplayAfterSeek=false;
let generationSeconds=4.5, camera={scale:1};
// Wallpaper mode plays a run full screen with no controls, again and again, for a desktop
// background. It needs no network and no model, like any saved run.
const wallpaper=document.body.dataset.mode==='wallpaper'||/^#wallpaper\b/.test(location.hash);
// It keeps one high camera, like the player's opening view, and draws every figure sharp.
const sharp={cap:260,hold:0};
let restingUntil=0;
// The pacer picks the frame rate and the sharpness of figures while a place loads and then
// keeps them, so playback holds one steady look. A paused view is always drawn in full.
const pace=pacer();
// The graphics card draws the places it can, over the canvas, once it is ready.
const deep=depth(canvas,{ready:()=>{dirty=true;}});
fillIcons(document);
function notify(message,timeout=4700){
  clearTimeout(toastTimer);$('toast').hidden=!message;$('toast').textContent=message;
  if(timeout)toastTimer=setTimeout(()=>$('toast').hidden=true,timeout);
}
function updateModel(){
  $('activeModel').textContent=settings?settings.name||settings.model:'Local engine';
  $('connection').title=settings?'Model · '+settings.model:'Model settings';
  setPlaceholder();
}
function setPlaceholder(){
  $('prompt').placeholder=innerWidth<415?'Describe a scenario…':settings?'Describe a scenario for your model…':'Describe a scenario to simulate…';
}
function size(){
  setPlaceholder();
  // Every pixel of the screen, up to a 4K screen, unless this computer cannot keep up.
  const d=density(canvas.clientWidth,canvas.clientHeight,devicePixelRatio,{scale:pace.scale()});
  const w=Math.round(canvas.clientWidth*d),h=Math.round(canvas.clientHeight*d);
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;pace.reset({hold:4000});}
  dirty=true;
}
let covered='';
function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight, compact=w<=760;
  // A landscape fills the screen. Phones held upright see a narrower part of it.
  const {center,heightUnit,widthUnit}=viewSettings({width:w,height:h,film:filmMode});
  const live=playing&&(wallpaper?sharp:pace.live()),budget=pace.budget();
  skyLabel(run,time);
  if(run.lanes){
    camera=drawLanes(run,time,{clock:time*generationSeconds,static:reduced,reduced,settled:!playing,live,budget,zoom,panX:dx,panY:dy,steady:wallpaper});
    dirty=!!camera?.pending;return;
  }
  const office=run.spec.world==='office';
  const tower=office&&currentView()==='tower',frame={center:tower?(filmMode?.535:compact?.533:.51):center,heightUnit:tower?(filmMode?745:compact?920:1000):heightUnit,widthUnit:tower?410:widthUnit};
  if((!office||tower)&&deep.draw(run,time,{clock:clockAt(time),close:near,leaving:!wanted(),aside:$('stage').classList.contains('docked')&&canvas.clientWidth>760?.12:0,officeView:currentView(),...frame,zoom,panX:dx,panY:dy,settled:!playing,even:pace.every()*1000/60})){
    // The pan and the zoom keep the same reach as on the canvas.
    const W=canvas.width,H=canvas.height;camera={scale:Math.max(Math.min(W/frame.widthUnit,H/frame.heightUnit),W/1680,H/1330)*zoom,deep:true};
    dirty=deep.fresh;return;
  }
  // The still picture covers a place while the graphics card gets ready for it. The canvas
  // rests meanwhile, so that everything else on the page moves freely and 3D is there sooner.
  if(deep.starting&&playing&&pace.holding({waiting:true})){
    const id=stillFor(run.spec.world,run.spec.environment?.planet,tower),key=[id,!!still(id),canvas.width,canvas.height].join();
    if(key!==covered){covered=key;drawFrame(canvas,run,time,{clock:0,officeView:currentView(),...frame,static:reduced,reduced,steady:true,cover:true});}
    pace.wait();camera={waiting:true,pending:true};dirty=true;return;
  }
  covered='';
  camera=drawFrame(canvas,run,time,{clock:clockAt(time),officeView:currentView(),
    center:office&&currentView()==='tower'?(filmMode?.535:compact?.533:.51):center,
    heightUnit:office&&currentView()==='tower'?(filmMode?745:compact?920:1000):heightUnit,widthUnit:office&&compact?760:widthUnit,
    zoom,panX:dx,panY:dy,static:reduced,reduced,follow:!wallpaper&&compact&&zoom===1&&!dx&&!dy,rise:wallpaper||filmMode||zoom!==1||dx||dy?0:136,directed:filmMode&&zoom===1&&!dx&&!dy,settled:!playing,live,budget,steady:wallpaper});
  // A city sharpens over several frames.
  dirty=!!camera.pending;
}
// The camera goes to see what an event looks like. Two in a row would keep it from the world
// itself, so it stays wide in every other round, and in one with a war or a disaster to watch.
const CLOSER=.7,closeUps=new WeakMap();
let follow=true,near=0;try{follow=localStorage.getItem('evoframe.follow')!=='off';}catch{/* the choice lasts for this visit */}
// An event that a person wrote is always worth it.
const described=f=>f.events.some(e=>e.scene&&e.at===f.t);
function worthALook(f){
  const said=sceneAt(f);if(!said||said.by==='rules'&&!f.realm?.news?.some(x=>/falls|Riots/.test(x)))return false;
  return !f.events.some(e=>e.at===f.t&&isDisaster(e.effect));
}
function closeAt(t){
  if(run.lanes||run.trace||run.spec.world==='office'||run.spec.world==='wild'||!run.frames[t])return false;
  let known=closeUps.get(run);if(!known)closeUps.set(run,known=[]);
  for(let i=known.length;i<=t;i++)known[i]=described(run.frames[i])||!known[i-1]&&worthALook(run.frames[i]);
  return known[t];
}
// A round that is seen from close by lasts longer. The clock of everything that moves follows,
// so that nobody walks slower for it.
const roundSeconds=t=>generationSeconds*(follow&&closeAt(t)?1+CLOSER:1);
function clockAt(t){let n=0;const at=Math.floor(t);if(follow)for(let i=0;i<at;i++)if(closeAt(i))n++;return generationSeconds*(t+CLOSER*(n+(follow&&closeAt(at)?t-at:0)));}
const wanted=()=>{const t=Math.floor(time),part=time-t;return follow&&!wallpaper&&zoom===1&&!dx&&!dy&&closeAt(t)&&part>=.05&&(part<.86||!playing)?1:0;};
let glide=0;
function approach(dt){
  const to=wanted();if(glide===to)return;
  glide=reduced||document.hidden?to:to?Math.min(1,glide+dt/1.5):Math.max(0,glide-dt/1.3);near=glide*glide*glide*(glide*(glide*6-15)+10);dirty=true;
}
function current(){return run.frames[Math.min(Math.floor(time),run.frames.length-1)];}
function endTime(){return guide?run.spec.steps:run.frames.length-1;}
function finished(){return !guide&&time>=endTime()+.999;}
function progress(){
  const n=endTime();
  $('rail').style.setProperty('--pc',(n?Math.min(time/n,1):1)*100+'%');
  $('seek').value=Math.min(time,n);
}
function update(){
  const f=current(),directing=waitingForScene(f.t)||waitingForScene(f.t+1)&&time-f.t>=.998,loading=playing&&pace.holding(camera),key=[f.t,playing,directing,currentOffice(),finished(),!!guide?.waiting&&time>=run.frames.length-.015,!!compiling,!!guide,loading].join('/');
  progress();if(lastUI===key)return;lastUI=key;verse?.tick();
  if(run.spec.surprises||run.spec.realm)timeline();
  const s=run.spec,k=packFor(s),count=run.frames.length;
  const status=compiling?'Planning':loading?'Loading':directing?'Directing':guide?.waiting&&time>=count-.015?'Thinking':finished()?'Complete':!playing?'Paused':run.trace?'Replay':'Live';
  $('status').textContent=status;
  $('unit').textContent=run.trace?'Iteration '+f.entry.iteration:(run.spec.environment&&k.unit==='Season'?'Round':k.unit)+' '+pad(f.t);
  const metrics=run.trace?[[run.metric,fmt(f.state.people),'chart'],['Maximum',fmt(f.state.stock),'plus'],['Island',f.state.health,'grid']]:
    [[k.people,fmt(Math.round(f.state.people)),'users'],[k.stock,Math.round(f.state.stock)+'%',({office:'cash',orbit:'air',wild:'leaf',city:'bolt',metro:'train',dystopia:'bolt',alien:'glow'})[s.world]||'wheat'],[k.health,Math.round(f.state.health)+'%',s.world==='office'?'heart':'shield']];
  if(f.realm)metrics.push(['Trust',Math.round(f.realm.trust)+'%','heart'],['Tension',Math.round(f.realm.tension)+'%','hazard']);
  $('metrics').innerHTML=metrics.map(([name,x,id])=>'<div class="stat">'+icon(id)+'<div><strong>'+esc(x)+'</strong><small>'+esc(name.slice(0,17))+'</small></div></div>').join('');
  if(run.lanes)laneLabels(run,f.t);
  let story=run.lanes?compareStory(run,time):sceneCaption(run,f);
  // The words of an event that a person described come first.
  const told=!run.lanes&&f.events.find(e=>e.scene&&e.at===f.t);if(told&&!story.startsWith(told.says))story=told.says.replace(/[.!?]*$/,'. ')+(f.realm||story.includes(told.name)?'':story);
  if(run.lanes&&currentOffice()>=0){
    const branch=run.lanes[currentOffice()],snap=laneFrame(branch,time);
    const event=snap.journal?.find(e=>['agent','schedule'].includes(e.origin))?.name||snap.events.map(e=>e.name).join(' · ');
    story=(event?event+' · ':'')+branch.name+' · '+snap.state.people+' staff · '+Math.round(snap.state.health)+'% morale · '+Math.round(snap.state.backlog)+' backlog';
  }
  if($('story').textContent!==story){
    $('story').textContent=story;
    $('story').classList.remove('fade');void $('story').offsetWidth;$('story').classList.add('fade');
  }
  // What an AI or a person described, and how much of it can be seen.
  const line=sceneLine(sceneNow(run,time));$('drawn').hidden=!line;if($('drawnText').textContent!==line)$('drawnText').textContent=line;
  $('play').innerHTML=icon(playing?'pause':finished()?'history':'play');
  $('play').setAttribute('aria-label',playing?'Pause':finished()?'Replay':'Play');
  $('stage').classList.toggle('stopped',!playing);
  $('moviePlay').innerHTML=icon(finished()?'history':'play');
  $('play').title=$('play').getAttribute('aria-label')+' (Space)';
  $('prev').disabled=f.t===0;$('next').disabled=f.t>=endTime()||f.t>=count-1;
  $('gen').textContent=(run.trace?'Step ':s.world==='office'?'Week ':'Gen ')+pad(f.t+(run.trace?1:0));
  $('total').textContent='/ '+pad(endTime()+(run.trace?1:0));
  $('seek').setAttribute('aria-valuetext',$('gen').textContent+' '+$('total').textContent);
}
function timeline(){
  // What a team decided to do joins the calendar. Several events in a turn share one mark.
  const n=endTime(),events=[...(run.spec.events||[]),...(run.spec.activities||[])];
  for(const lane of run.lanes||[run])for(const frame of lane.frames)if(!frame.realm&&frame.journal?.some(e=>e.origin==='agent'))events.push({at:frame.t});
  const ticks=[];
  for(let i=1;i<=n;i++){
    if(n<=60&&i<n)ticks.push('<span style="left:'+i/n*100+'%"></span>');
  }
  // A surprise joins the timeline when it strikes.
  const met=(run.frames||[]).slice(0,Math.floor(time)+1).flatMap(f=>f.events.filter(e=>(e.surprise||run.spec.realm)&&e.at===f.t));
  const marks=new Map();for(const e of [...events,...met])if(e.at<=n)marks.set(e.at,marks.get(e.at)||isDisaster(e.effect));
  for(const [at,danger] of marks)ticks.push('<span class="event'+(danger?' danger':'')+'" style="left:'+at/n*100+'%"></span>');
  for(const x of run.spec.turns||[])if(!marks.has(x.at))ticks.push('<span class="event turn" style="left:'+x.at/n*100+'%"></span>');
  $('ticks').innerHTML=ticks.join('');$('seek').max=n;$('seek').disabled=!n;
}
let verse=null;
function guideFor(model){return model?{settings:model,limit:run.spec.realm?run.spec.steps:Math.min(model.budget,run.spec.steps),waiting:false,misses:0}:null;}
// Another run of the same world takes the stage in the same round. The camera stays where it is.
function swapRun(next,{line,view,live=false,at=time,play=playing}={}){
  if(filmMode&&line)cinema();
  cancelGuide();run=next;time=clamp(at,0,run.frames.length-.001);playing=play;lastUI='';dirty=true;
  if(live)guide=guideFor(settings);
  prepareDirection(run,true,()=>{dirty=true;lastUI='';update();});
  $('title').textContent=run.spec.title;
  if(line){archive.unshift({run,at:new Date()});if(archive.length>15)archive.pop();}
  if(!reduced){$('stage').classList.remove('leap');void $('stage').offsetWidth;$('stage').classList.add('leap');}
  timeline();verse.shown(run,line||view!==undefined?line||{view}:undefined);update();draw();
}
function showRun(next,{model=null,remember=true,play=!reduced,saved=false,line=null}={}){
  cancelGuide();
  run=next;time=0;playing=play;lastUI='';dirty=true;generationSeconds=run.trace?1.6:4.5;
  if(model)guide=guideFor(model);
  prepareDirection(run,saved,()=>{dirty=true;lastUI='';update();});
  resetCamera();mountStudio(run,resetCamera);size();pace.reset();$('hazards').disabled=!!run.trace;$('scenes').hidden=!!run.trace;
  $('title').textContent=run.spec.title;
  $('compare').title=run.trace?'Open a scenario to compare strategies':run.lanes?'Edit comparison or return to single view':'Compare strategies or models';
  $('title').classList.toggle('longtitle',run.spec.title.length>17);
  if(remember){archive.unshift({run,at:new Date()});if(archive.length>15)archive.pop();}
  timeline();verse?.shown(run,line);update();draw();
}
function cancelGuide(finish=false){
  if(!guide)return;
  guide.ctrl?.abort();guide=null;
  if(finish){let added;while((added=advance(run)))directTurn(run,added);timeline();lastUI='';update();}
}
async function requestStrategy(){
  const g=guide;
  // A ruler decides one round ahead, so that an answer is usually there when its round begins.
  if(!g||g.waiting||!playing||compiling||run.frames.length>Math.floor(time)+(run.spec.realm?2:1))return;
  g.waiting=true;g.ctrl=new AbortController();
  try{
    let weights;
    if(run.spec.realm&&!run.frames.at(-1).realm.vacant)try{weights=await rule(run,g.settings,g.ctrl.signal,learned());furnish(weights.scene);g.misses=0;}
      // One missed answer is no reason to stop: the built-in ruler fills in for that round.
      catch(e){if(guide!==g)return;if(++g.misses>2)throw e;weights=null;notify('No answer from '+(g.settings.name||g.settings.model)+' this round, so the built-in ruler decided. '+e.message,6000);}
    else if(!run.spec.realm)weights=await suggest(run,g.settings,g.ctrl.signal);
    if(guide!==g)return;
    const added=advance(run,weights);g.waiting=false;
    directTurn(run,added);timeline();
    if(!added||added.t>=g.limit||!added.state.people){cancelGuide(true);verse.refresh();}
  }catch(e){
    if(guide!==g)return;
    cancelGuide(true);playing=false;
    notify(e.message+(run.spec.realm?' The built-in ruler takes over. Press play to continue.':' Remaining generations use the local evaluator. Press play to continue.'),8500);verse.refresh();
  }
  lastUI='';update();
}
function tick(now){
  const dt=Math.min(.15,(now-(lastClock||now))/1000);lastClock=now;
  if(atlas.isOpen())return requestAnimationFrame(tick);
  // Every refresh is counted, so that frames keep an even beat.
  const due=pace.due(now);
  if(playing&&!document.hidden&&!compiling){
    if(guide)requestStrategy();
    const turn=Math.floor(time);
    // A place that is still loading holds the clock, so that playback starts sharp.
    if(!waitingForScene(turn)&&!pace.holding(camera)){
      time+=dt*speed/roundSeconds(turn);
      if(waitingForScene(turn+1))time=Math.min(time,turn+.999);
    }
    time=Math.min(time,run.frames.length-.001);
    if(finished()&&!wallpaper)playing=false;
    if(finished()&&wallpaper)rest(now);
    dirty=true;
  }
  approach(dt);
  // A wallpaper is content with 30 frames per second, to leave the computer to its owner.
  if(dirty&&((wallpaper?now-lastPaint>1000/31:due)||!playing)){
    lastPaint=now;update();
    const start=performance.now();draw();
    if(playing)pace.measure(performance.now()-start,camera);
    // A computer that cannot keep up at full resolution gets fewer pixels once, while loading.
    if(pace.take())size();
  }
  requestAnimationFrame(tick);
}
// At the end the last scene holds for a few seconds, fades out and the run starts again.
function rest(now){
  if(!restingUntil){restingUntil=now+6000;return;}
  if(now<restingUntil||$('stage').classList.contains('fading'))return;
  $('stage').classList.add('fading');
  setTimeout(()=>{time=0;restingUntil=0;resetCamera();lastUI='';dirty=true;update();$('stage').classList.remove('fading');},1400);
}
function playPause(){
  if(compiling)return;
  if(finished()){time=0;playing=true;}
  else playing=!playing;
  dirty=true;update();
}
function jump(t,pause=true){
  if(pause)playing=false;
  time=clamp(t,0,run.frames.length-.001);
  dirty=true;update();
}
function step(delta){jump(Math.max(0,Math.min(Math.floor(time)+delta,run.frames.length-1))+.55);}
// The camera stays over land that is drawn, so a closer view may wander further.
function reach(){const w=canvas.width/camera.scale/2,h=canvas.height/camera.scale/2;return {x:Math.max(0,820-w)*zoom,y:Math.max(0,560-h)*zoom};}
function resetCamera(){dx=0;dy=0;zoom=1;dirty=true;}
function scaleBy(n){zoom=clamp(zoom*n,1,3.4);dirty=true;}
// Cinema mode fills the whole screen where the browser allows it. Leaving full screen,
// for example with Escape, leaves cinema mode too.
let screenFilled=false,idleTimer;
function cinema(){
  filmMode=!filmMode;$('stage').classList.toggle('movie',filmMode);dirty=true;
  const root=document.documentElement;
  if(filmMode&&document.fullscreenEnabled&&!document.fullscreenElement&&root.requestFullscreen)root.requestFullscreen({navigationUI:'hide'}).then(()=>{screenFilled=true;},()=>{});
  if(!filmMode&&screenFilled&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  if(!filmMode)screenFilled=false;
  showPointer();
}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&screenFilled){screenFilled=false;if(filmMode)cinema();}});
// In cinema mode the pointer hides after two still seconds.
function showPointer(){clearTimeout(idleTimer);$('stage').classList.remove('idle');if(filmMode)idleTimer=setTimeout(()=>$('stage').classList.add('idle'),2000);}
window.addEventListener('pointermove',showPointer);
function openPanel(title,html){
  if(!panel.open){beforePanel=playing;playing=false;update();}
  $('dialogTitle').textContent=title;content.innerHTML=html;
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
}
function closePanel(resume=beforePanel){panel.close();playing=resume;dirty=true;update();}
function resizeInput(){
  const input=$('prompt');input.style.height='auto';input.style.height=input.scrollHeight+'px';
}
function usePrompt(text){
  $('prompt').value=text;resizeInput();$('prompt').focus();$('prompt').setSelectionRange(text.length,text.length);
}
function scenarios(){
  openPanel('Choose a scenario','<div class="presets">'+
    '<button id="afterHours"><strong>Studio after hours</strong><small>Colombo · 9 scenes · Watch the team react</small></button>'+
    '<button id="threeBosses"><strong>One office, three bosses</strong><small>Colombo · 3 strategies</small></button>'+
    '<button id="fourSeasons"><strong>Four seasons at Tidehaven</strong><small>Kyoto · 2 strategies</small></button></div>'+
    '<p>Play a scenario above or customize a scenario below.</p><div class="cards">'+
    library.map(({id,spec})=>'<button class="card" id="card-'+id+'"><img alt="" src="'+stillURL(stillFor(spec.world,spec.environment?.planet))+'"><span>'+esc(spec.title)+'</span></button>').join('')+
    '<button class="card" id="sample"><img alt="" src="'+stillURL('evolution')+'"><span>OpenEvolve demo</span></button></div><p id="exampleText">The local engine reads starting population, goals, duration and events such as “a storm every 5 seasons”. It maps each prompt to one of these worlds.</p><h3>Natural disasters</h3><div class="cards">'+
    trials.map(p=>'<button class="card" data-trial="'+p.id+'"><img alt="" src="'+stillURL(p.id)+'"><span>'+esc(p.title)+'</span></button>').join('')+'</div>'+
    '<div class="actions"><button class="secondary" id="loadTrace">'+icon('load')+'Open run or OpenEvolve trace</button></div>');
  $('afterHours').onclick=playTour;
  for(const [id,launch] of [['threeBosses',officeComparison],['fourSeasons',islandComparison]]){
    $(id).onclick=()=>{
      closePanel(false);releasePlace();$('prompt').value='';resizeInput();
      showRun(launch(),{play:true});
    };
  }
  for(const {id,spec} of library){
    const el=$('card-'+id);
    el.onclick=()=>{closePanel();usePrompt(spec.prompt);};
    el.onmouseenter=el.onfocus=()=>$('exampleText').textContent=spec.prompt;
  }
  for(const {id,prompt} of trials){const el=content.querySelector('[data-trial='+id+']');el.onclick=()=>{closePanel();usePrompt(prompt);};el.onmouseenter=el.onfocus=()=>$('exampleText').textContent=prompt;}
  $('sample').onmouseenter=$('sample').onfocus=()=>$('exampleText').textContent='Play a synthetic OpenEvolve trace. Each tower records a proposal and each arc links it to its parent.';
  $('sample').onclick=()=>{closePanel(false);showRun(sample,{play:true});notify('Example trace · Synthetic scores from two islands');};
  $('loadTrace').onclick=()=>$('file').click();
}
// Where the decisions come from: a plan on this computer, a person's own key, or nobody but
// the rules. The page never sees a sign-in, and a key stays in this tab's memory.
async function modelSettings(then){
  const after=typeof then==='function'?then:()=>{},old=settings&&!settings.via?settings:{base:'https://api.openai.com/v1',model:'',key:'',budget:0},local=helper.here;
  const choose=next=>{cancelGuide(true);settings=next;updateModel();};
  openPanel('Connect an AI','<div id="planArea">'+(local?'<p>Looking for Claude Code and Codex on this computer…</p>':'<p>To play with your Claude or ChatGPT plan, run Evoframe on your own computer. It finds the Claude Code or Codex that you are signed in to, and there is no key to paste.</p><div class="actions"><a class="primary button" href="https://github.com/genesis-nexus/evoframe#play-with-your-own-ai" target="_blank" rel="noopener">Get Evoframe from GitHub</a></div>')+'</div>'+
    '<details id="keyArea"'+(local?'':' open')+'><summary>Use an API key</summary>'+
    '<form id="config" autocomplete="off"><label>Provider<select id="provider"><option value="https://api.openai.com/v1">OpenAI</option><option value="https://openrouter.ai/api/v1">OpenRouter</option><option value="https://generativelanguage.googleapis.com/v1beta/openai">Google Gemini</option><option value="http://127.0.0.1:11434/v1">Ollama on this computer</option><option value="">Another address</option></select></label>'+
    '<label id="baseRow">API base URL<input type="url" id="base" required spellcheck="false"></label>'+
    '<label>Model ID<input id="model" required placeholder="Your provider’s model ID" maxlength="150" spellcheck="false"></label>'+
    '<label>API key<input type="password" id="key" autocomplete="off" placeholder="Not needed for Ollama"></label>'+
    '<label>Calls in a run without a ruler<select id="budget"><option value="0">One, to plan the scenario</option><option value="4">Plan + up to 4 live proposals</option><option value="12">Plan + up to 12 live proposals</option><option value="120">Plan + one per generation (up to 120)</option></select></label>'+
    '<small>An AI ruler takes one call a round. Your provider receives the scenario, the rule book and the state of the world, and may charge you. The key stays in this tab’s memory and goes only to the address you choose.</small>'+
    '<div id="error" role="alert" class="error"></div><div class="actions"><button class="primary">Use this model</button></div></form></details>'+
    (settings?'<div class="actions"><button class="secondary" id="local" type="button">Disconnect the AI</button></div>':''));
  for(const key of ['base','model','key','budget'])$(key).value=old[key];
  const known=[...$('provider').options].find(o=>o.value===old.base);$('provider').value=known?old.base:'';$('baseRow').hidden=!!known;
  $('provider').onchange=()=>{const v=$('provider').value;$('base').value=v;$('baseRow').hidden=!!v;$('key').value='';};
  $('base').oninput=()=>$('key').value='';
  $('config').onsubmit=e=>{
    e.preventDefault();
    try{
      const base=$('base').value.trim(),model=$('model').value.trim();
      endpointURL(base);if(!model)throw Error('Enter a model ID.');
      choose({base,model,key:$('key').value,budget:+$('budget').value});
      $('key').value='';closePanel();notify(model+' is connected.');after();
    }catch(err){$('error').textContent=err.message;}
  };
  if($('local'))$('local').onclick=()=>{choose(null);$('key').value='';closePanel();notify('Disconnected. The built-in rules decide again.');after();};
  if(!local)return;
  const area=$('planArea');let plans;
  try{plans=await helper.plans();}catch(e){if(area.isConnected)area.innerHTML='<p class="error">'+esc(e.message)+'</p>';return;}
  if(!area.isConnected)return;
  const start={claude:'Install Claude Code, run <code>claude</code> in a terminal and sign in.',codex:'Install Codex, run <code>codex login</code> in a terminal and sign in.'};
  area.innerHTML='<p>Your own plan can make the decisions. Evoframe starts the command that you are already signed in to, and never sees your account.</p><div class="plans">'+plans.map(p=>'<div class="planOption"><div><strong>'+esc(p.name)+'</strong><small>'+(p.signedIn?'Uses your '+esc(p.plan)+' and its limits':start[p.id])+'</small></div>'+
    (p.signedIn?'<div class="controls2">'+(p.models.length>1?'<select aria-label="'+esc(p.name)+' model" data-models="'+p.id+'">'+p.models.map(([v,label])=>'<option value="'+esc(v)+'">'+esc(label)+'</option>').join('')+'</select>':'')+'<button type="button" class="primary" data-plan="'+p.id+'">Use it</button></div>':'')+'</div>').join('')+'</div>'+
    (plans.some(p=>p.signedIn)?'':'<div class="actions"><button type="button" class="secondary" id="lookAgain">Look again</button></div>');
  if($('lookAgain'))$('lookAgain').onclick=()=>modelSettings(then);
  for(const el of area.querySelectorAll('[data-plan]'))el.onclick=()=>{
    const p=plans.find(x=>x.id===el.dataset.plan),model=area.querySelector('[data-models="'+p.id+'"]')?.value||p.models[0][0];
    choose({via:p.id,name:p.name,model,budget:0,transport:helper.transport(p.id)});closePanel();notify(p.name+' is connected and uses your '+p.plan+'.');after();
  };
}
// A shared link opens an exact world, with its branch, its ruler and its moment.
function openShared(){
  try{
    const got=fromLink(location.hash);if(!got)return false;
    releasePlace();showRun(got.run,{play:!reduced,saved:true});if(got.at)jump(got.at,reduced);
    if(got.run.spec.realm)verse.open('ruler');
    return true;
  }catch(e){notify('This link does not hold a world that Evoframe can read.',7000);return false;}
}
function download(){
  if(directionStatus())notify('Saved the current visuals. Pending directions use the offline choice in this file.');
  const blob=new Blob([JSON.stringify(recipe(run,true),null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='evoframe-'+(run.lanes?'comparison-':'')+run.spec.world+'-'+run.spec.seed+'.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function historyPanel(){
  openPanel('Runs and files','<p>Recent runs stay in this tab. Save a run to replay it later. Files include your scenario and any proposed strategies, never the API key.</p>'+
    '<div class="actions"><button class="secondary" id="openFile">'+icon('load')+'Open file</button><button class="primary" id="saveFile">'+icon('save')+'Save run</button></div>'+
    '<small>Accepts Evoframe JSON and OpenEvolve JSON or JSONL traces up to 10 MB.'+(guide?' Unplayed model proposals will use local evolution on replay.':'')+'</small><h3>This session</h3>'+
    archive.map(({run:r,at},i)=>'<button class="item" data-run="'+i+'"><div class="row"><strong>'+esc(r.spec.title)+(r.lanes?' · '+r.lanes.length+' strategies':'')+'</strong><span>'+at.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+'</span></div><small>'+esc(r.spec.prompt.slice(0,100))+'</small></button>').join(''));
  $('openFile').onclick=()=>$('file').click();$('saveFile').onclick=download;
  content.querySelectorAll('[data-run]').forEach(el=>el.onclick=()=>{
    let data=recipe(archive[+el.dataset.run].run,true);
    closePanel(false);showRun(importRun(JSON.stringify(data)),{remember:false,play:true,saved:true});
  });
}
function graph(target=run){
  const frames=target.frames.slice(0,current().t+1),items=run.trace?['people','stock']:['people','stock','health'];
  const k=packFor(run.spec);
  let paths='',legend='';
  const scores=frames.map(f=>f.state.people);
  const lo=run.trace?Math.min(...scores):0,hi=run.trace?Math.max(...scores):Math.max(run.spec.people*1.3,...scores);
  for(const [j,key] of items.entries()){
    const points=frames.map((f,i)=>{
      const v=f.state[key],level=run.trace||j===0?(hi===lo?.5:(v/2-lo/2)/(hi/2-lo/2)):v/100;
      return (2+476*i/Math.max(1,frames.length-1)).toFixed(2)+','+(64-59*level).toFixed(2);
    });
    paths+='<polyline fill="none" stroke-width="2" stroke="'+color[j]+'" points="'+points.join(' ')+'"/>';
    const [cx,cy]=points.at(-1).split(',');
    paths+='<circle cx="'+cx+'" cy="'+cy+'" r="2.5" fill="'+color[j]+'"/>';
    legend+='<span style="border-color:'+color[j]+'">'+esc(run.trace?[run.metric,'Maximum'][j]:k[key])+' '+fmt(frames.at(-1).state[key])+(!run.trace&&j?'%':'')+'</span>';
  }
  return '<svg class="spark" viewBox="0 0 480 70" preserveAspectRatio="none" role="img" aria-label="Trends through the current frame"><path d="M0 65H480M0 35H480M0 5H480" stroke="#ffffff24"/>'+paths+'</svg><div class="legend">'+legend+'</div>';
}
function inspect(which=0){
  const target=run.lanes?.[which]||run;
  const f=laneFrame(target,current().t),s=target.spec,k=packFor(s);
  const site=s.environment?atTime(s.environment,f.t):null;
  let html='<p>'+esc(s.prompt)+'</p>';
  if(site)html+='<small>'+planets[site.planet].name+' · '+esc(site.name)+' · '+esc(site.seasonName)+' · '+site.clock+' at the decision · Climate adjustment '+Number(site.shift.toFixed(2))+'</small>';
  if(run.lanes){
    html+='<h3>'+esc(compareStory(run,time))+'</h3><table><tr><th>Outcome</th>'+run.lanes.map((_,j)=>'<th>'+letters[j]+'</th>').join('')+'</tr>';
    for(const key of ['people','stock','health',...(s.world==='office'?['backlog']:[])]){
      html+='<tr><td>'+esc(k[key]||'Backlog')+'</td>'+run.lanes.map(l=>'<td>'+fmt(laneFrame(l,current().t).state[key])+(key==='health'||key==='stock'?'%':'')+'</td>').join('')+'</tr>';
    }
    html+='</table><div class="actions">'+run.lanes.map((l,i)=>'<button class="'+(i===which?'primary':'secondary')+'" data-lane="'+i+'">'+letters[i]+' · '+esc(l.name)+'</button>').join('')+'</div>';
  }
  if(f.t<current().t)html+='<p>Population reached zero in generation '+f.t+'. This panel shows the last decision.</p>';
  html+='<h3>'+esc(f.story)+'</h3>'+graph(target);
  if(run.trace){
    const entry=f.entry;
    html+='<label>Height metric<select id="metric">'+run.keys.map((key,i)=>'<option value="'+i+'" '+(key===run.metric?'selected':'')+'>'+esc(key)+'</option>').join('')+'</select></label>'+
      '<p>Each tower is a candidate. Height shows the metric relative to the full trace. Arcs connect recorded parents within the latest 35 evaluations. The flag marks the current child.</p>'+
      '<h3>Iteration '+entry.iteration+' · Island '+entry.island_id+'</h3><p>Child '+esc(entry.child_id)+'</p><p>Parent '+esc(entry.parent_id||'Unknown')+'</p>'+
      '<table><tr><th>Metric</th><th>Parent</th><th>Child</th></tr>'+Object.entries(entry.child_metrics).map(([k,x])=>'<tr><td>'+esc(k)+'</td><td>'+(Number.isFinite(entry.parent_metrics[k])?fmt(entry.parent_metrics[k]):'—')+'</td><td>'+fmt(x)+'</td></tr>').join('')+'</table>';
  }else{
    html+='<small>Population uses its own scale. The other lines run from 0 to 100%.</small>'+
      '<h3>'+esc(k.title===s.title?k.title:s.world)+' · '+s.goal+' objective</h3><p>Seed '+s.seed+' · Pressure '+s.pressure+'× · '+s.steps+' generations</p>'+
      (s.world==='city'?'<p>Districts · '+s.design.zones.join(', ')+'</p><p>Policy multipliers · '+s.design.rates.join(' / ')+'</p>':s.world==='office'?'<p>Work backlog '+fmt(f.state.backlog)+' units</p>':'');
    const struck=[...s.events,...target.frames.slice(0,f.t+1).flatMap(x=>x.events.filter(e=>e.surprise&&e.at===x.t))];
    if(s.activities?.length)html+='<p>'+s.activities.map(a=>esc(a.name)+' at '+a.at).join(' · ')+'</p>';
    if(struck.length)html+='<small>'+struck.map(e=>esc(e.name)+' at '+e.at+(e.duration>1?'–'+Math.min(s.steps,e.at+e.duration-1):'')).join(' · ')+'</small>';
    if(f.t>0){
      const win=f.candidates[0];
      html+='<h3>Selected strategy · '+win.kind+'</h3><p>Policy '+win.id+' scored '+win.score+(win.outlook!==undefined?' now and '+win.outlook+' over the next '+s.horizon+' generations':'')+'. '+(win.parents.length?'Parent policies '+win.parents.join(' and ')+'.':'A new proposal entered the population.')+'</p>'+
      '<div class="bars">'+win.genes.map((v,i)=>'<div style="width:'+100*v+'%;background:'+color[i]+'"></div>').join('')+'</div>'+
      '<div class="legend">'+k.actions.map((a,i)=>'<span style="border-color:'+color[i]+'">'+esc(a)+' '+Math.round(win.genes[i]*100)+'%</span>').join('')+'</div>'+
      (f.candidates.length===1?'<p>This strategy directly sets the allocation. The evaluator reports its score. A held allocation repeats the latest model decision.</p>':'<p>All 12 strategies faced the same conditions. The score rewards progress toward the objective and penalizes low reserves and low '+esc(k.health.toLowerCase())+'.'+(win.outlook!==undefined?' The outlook adds the scores each split would earn if held for the next '+s.horizon+' generations of scheduled events, without the weather or surprises, and picks the winner.':'')+'</p>')+
      '<table><tr><th>ID</th><th>Origin</th><th>Parents</th><th>Score</th>'+(win.outlook!==undefined?'<th>Outlook</th>':'')+'</tr>'+f.candidates.map((v,i)=>'<tr><td>'+v.id+'</td><td>'+v.kind+'</td><td>'+(v.parents.join(', ')||'—')+'</td><td>'+(i||v.outlook!==undefined?v.score:'<b>'+v.score+'</b>')+'</td>'+(v.outlook!==undefined?'<td>'+(i?v.outlook:'<b>'+v.outlook+'</b>')+'</td>':'')+'</tr>').join('')+'</table>';
    }else html+='<p>The first strategies compete in generation 1.</p>';
    html+='<small>Illustrative rules and representative characters. These rules illustrate possible outcomes and have no predictive calibration.</small>';
  }
  // What this tab has spent on model calls so far, including reused replies that cost nothing.
  const spent=usageSummary();
  if(spent)html+='<small class="spend">'+esc(spent)+'</small>';
  html+='<div class="actions">'+(!run.trace?'<button class="secondary" id="edit">Edit scenario</button>':'')+
    (guide?'<button class="secondary" id="stopGuide">Stop model calls</button>':'')+'<button class="primary" id="export">'+icon('save')+'Save run</button></div>';
  openPanel((run.trace?'Evaluation '+(f.t+1):'Generation '+current().t),html);
  content.querySelectorAll('[data-lane]').forEach(el=>el.onclick=()=>inspect(+el.dataset.lane));
  $('export').onclick=download;
  if($('edit'))$('edit').onclick=()=>{closePanel(false);usePrompt(s.prompt);};
  if($('stopGuide'))$('stopGuide').onclick=()=>{cancelGuide(true);inspect();};
  if($('metric'))$('metric').onchange=()=>{
    const pos=time,metric=run.keys[+$('metric').value];
    const newRun=importRun(JSON.stringify(recipe(run,true)),metric);
    showRun(newRun,{remember:false,play:false});jump(pos);inspect();
  };
}
async function launch(e){
  e.preventDefault();
  if(compiling){compiling.abort();return;}
  const text=$('prompt').value.trim();
  if(!text){scenarios();return;}
  if(run.lanes){comparisonPanel(studio);return;}
  const wasPlaying=playing;
  cancelGuide(true);playing=false;
  try{
    let spec;
    if(settings){
      compiling=new AbortController();update();
      $('run').innerHTML=icon('x')+'<span>Cancel</span>';$('run').setAttribute('aria-label','Cancel model request');
      $('prompt').disabled=true;
      for(const id of ['compare','hazards','planet','place','clock','browse','history','connection','inspect','scenes','inspire','chat'])$(id).disabled=true;
      spec=await compileScenario(text,settings,compiling.signal);
      compiling=null;
    }else spec=parsePrompt(text);
    spec=withPlace(spec);
    const coach=settings?.budget?settings:null;
    showRun(coach?begin(spec):simulate(spec),{model:coach,play:true});
    $('prompt').value='';$('prompt').blur();resizeInput();
    notify((coach?'Live proposals · ':settings?'Model plan · ':'Local rules · ')+spec.title+' · '+spec.steps+' generations · '+spec.goal,2900);
  }catch(err){playing=wasPlaying;notify(err.message,8000);}
  finally{
    compiling=null;
    for(const id of ['compare','hazards','planet','place','clock','browse','history','connection','inspect','scenes','inspire','chat','prompt'])$(id).disabled=false;
    $('compare').disabled=$('hazards').disabled=!!run.trace;
    $('run').innerHTML=icon('play')+'<span>Simulate</span>';$('run').setAttribute('aria-label','Simulate');update();
  }
}
$('file').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  try{
    if(file.size>10000000)throw Error('Choose a file under 10 MB.');
    const result=importRun(await file.text());
    closePanel(false);releasePlace();showRun(result,{play:true,saved:true});notify(result.trace?'Loaded '+result.frames.length+' evaluations · '+result.metric:'Loaded saved run');
  }catch(e){
    let error=$('fileError');
    if(!error){error=document.createElement('p');error.id='fileError';error.className='error';content.prepend(error);}
    error.textContent=e.message;panel.scrollTop=0;
  }
};
$('run').setAttribute('aria-label','Simulate');$('composer').onsubmit=launch;
$('prompt').oninput=resizeInput;
$('prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('composer').requestSubmit();}};
$('inspire').onclick=$('browse').onclick=scenarios;
$('connection').onclick=()=>modelSettings();$('history').onclick=historyPanel;
$('close').onclick=()=>closePanel();
panel.onclose=()=>{if(!panel.open)content.innerHTML='';};
panel.oncancel=e=>{e.preventDefault();closePanel();};
panel.onclick=e=>{if(e.target===panel){const b=panel.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closePanel();}};
// Puts a changed run in the place of the old one and goes on from the same moment.
function replaceRun(next,at){const view=[zoom,dx,dy],office=currentOffice()<0,joins=!run.lanes&&!run.trace&&!next.lanes&&next.spec.world===run.spec.world&&next.spec.people===run.spec.people;showRun(next,{play:true,line:joins?{name:'Changed world'}:null});if(office)[zoom,dx,dy]=view;time=clamp(at,0,run.frames.length-.001);if(panel.open){beforePanel=true;playing=false;}lastUI='';dirty=true;timeline();update();}
verse=mountVerse({swap:swapRun,time:()=>time,live:()=>!!guide,settings:()=>settings,connect:then=>modelSettings(then),open:openPanel,close:closePanel,notify,moved:()=>{dirty=true;}});
const studio={currentRun:()=>run,time:()=>time,replace:replaceRun,compare:spec=>comparisonPanel(studio,spec),settings:()=>settings,open:openPanel,close:closePanel,show:showRun,resize:resizeInput,notify};
$('chat').onclick=()=>{
  if(compiling)return;
  try{cancelGuide(true);chatPanel(studio);}catch(e){notify(e.message);}
};
$('compare').onclick=()=>comparisonPanel(studio);
$('hazards').onclick=()=>{if(compiling||run.trace)return;cancelGuide(true);hazardPanel(studio);};
for(const id of ['planet','place','clock'])$(id).onclick=()=>environmentPanel(studio,id);
function watchScene(index,lane){
  if(run.lanes&&run.spec.world==='office'&&lane!==currentOffice()){
    const enter=i=>$('split').children[i].querySelector('.enter').click();
    if(currentOffice()>=0)enter(currentOffice());
    enter(lane);
  }
  if(run.spec.world==='office'&&currentView()==='tower')$('perspective').click();
  resetCamera();playing=true;jump(index+.01,false);
}
function playTour(){
  closePanel(false);releasePlace();
  $('prompt').value='';resizeInput();
  showRun(directorDemo(),{play:true});
  jump(1.05,false);
}
$('scenes').onclick=()=>directorPanel({...studio,tour:playTour,save:download,watch:watchScene},current().t,currentOffice(),!!guide);
$('inspect').onclick=()=>inspect();
$('cinema').onclick=$('exit').onclick=cinema;
$('moviePlay').onclick=$('play').onclick=playPause;
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('speed').onclick=()=>{speed=speeds[(speeds.indexOf(speed)+1)%speeds.length];$('speed').textContent=speed+'×';};
$('zoomIn').onclick=()=>scaleBy(1.22);$('zoomOut').onclick=()=>scaleBy(1/1.22);$('fit').onclick=resetCamera;
const showFollow=()=>{$('follow').setAttribute('aria-pressed',String(follow));$('follow').title=follow?'The camera goes to events. Click to stay wide':'The camera stays wide. Click to go to events';};
$('follow').onclick=()=>{follow=!follow;try{localStorage.setItem('evoframe.follow',follow?'on':'off');}catch{/* the choice lasts for this visit */}showFollow();dirty=true;notify(follow?'The camera goes to see what happens.':'The camera stays wide.',2500);};showFollow();
$('drawn').onclick=()=>scenePanel(studio,run,time);
$('seek').oninput=e=>{jump(+e.target.value);};
$('seek').onpointerdown=()=>{autoplayAfterSeek=playing;playing=false;};
$('seek').onpointerup=()=>{playing=autoplayAfterSeek;dirty=true;};
$('seek').onpointermove=e=>{
  const r=$('seek').getBoundingClientRect();
  const n=clamp((e.clientX-r.left)/r.width,0,1),t=Math.round(n*endTime());
  const branch=run.lanes?.[currentOffice()]||run,met=t<=time;
  const event=branch.frames[t]?.journal?.find(e=>e.origin==='schedule'||met&&['agent','condition'].includes(e.origin))||run.spec.events?.find(e=>e.at===t);
  $('tip').textContent=(run.trace?'Record '+(t+1):(run.spec.world==='office'?'Week ':'Gen ')+t)+(event?' · '+event.name:'');
  $('tip').style.left=n*100+'%';$('tip').hidden=false;
};
$('seek').onpointerleave=()=>$('tip').hidden=true;
canvas.onwheel=e=>{e.preventDefault();scaleBy(Math.exp(-e.deltaY*.0011));};
canvas.ondblclick=resetCamera;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);dragging={x:e.clientX,y:e.clientY,dx,dy};};
canvas.onpointerup=e=>{
  if(filmMode&&dragging&&Math.hypot(e.clientX-dragging.x,e.clientY-dragging.y)<4)playPause();
  dragging=false;
};
canvas.onpointercancel=()=>dragging=false;
canvas.onpointermove=e=>{
  if(!dragging)return;
  const scene=run.lanes?$('split').querySelector('.lane:not([hidden]) canvas'):canvas;
  if(!scene.clientWidth||!camera.scale)return;
  const px=scene.width/scene.clientWidth/camera.scale*zoom;
  if(Math.hypot(e.clientX-dragging.x,e.clientY-dragging.y)<4)return;
  dx=clamp(dragging.dx+(e.clientX-dragging.x)*px,-reach().x,reach().x);
  dy=clamp(dragging.dy+(e.clientY-dragging.y)*px,-reach().y,reach().y);dirty=true;
};
window.addEventListener('keydown',e=>{
  if(wallpaper)return;
  if(panel.open||e.target.matches('textarea,input,select')||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='m'||e.key==='M'){if(atlas.isOpen())atlas.close();else openMap();return;}
  if(atlas.isOpen())return;
  if((e.key==='d'||e.key==='D')&&!filmMode){$('hazards').click();return;}
  if(e.key===' '){if(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;e.preventDefault();playPause();}
  if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1);
  if(e.key==='f'||e.key==='F'||(e.key==='Escape'&&filmMode))cinema();
});
$('split').onwheel=canvas.onwheel;
$('split').ondblclick=resetCamera;
$('split').onpointerdown=e=>{if(e.target.closest('button'))return;$('split').setPointerCapture(e.pointerId);dragging={x:e.clientX,y:e.clientY,dx,dy};};
$('split').onpointerup=canvas.onpointerup;$('split').onpointercancel=canvas.onpointercancel;
$('split').onpointermove=canvas.onpointermove;
window.addEventListener('resize',size);
// The world map. A place keeps its run while the visitor is away.
const journal=new Map();let resume=false;
function whereabouts(){
  if(run.trace)return null;
  const same=places.filter(p=>p.world===run.spec.world);
  return (same.find(p=>p.environment.planet===run.spec.environment?.planet)||same.length===1&&same[0]||{}).id||null;
}
const atlas=mountAtlas({
  current:whereabouts,
  view:()=>run.lanes||!camera||camera.waiting?null:camera.deep?deep.picture():canvas,
  journal:id=>id===whereabouts()?{run,time}:journal.get(id),
  travel(p){
    const from=whereabouts();if(from)journal.set(from,{run,time});
    const kept=journal.get(p.id);releasePlace();$('prompt').value='';resizeInput();
    if(kept){showRun(kept.run,{remember:false,play:true});time=kept.time;lastUI='';dirty=true;update();}
    else showRun(simulate(located(parsePrompt(packs[p.world].demo),p.environment)),{play:true});
    resume=playing;notify((kept?'Back in ':'Welcome to ')+placeTitle(p),2600);
  },
  closed(){$('stage').classList.remove('mapped');playing=resume;lastUI='';dirty=true;update();$('openMap').focus({preventScroll:true});}
});
function openMap(){
  if(atlas.isOpen()||compiling||panel.open)return;
  if(filmMode)cinema();
  cancelGuide(true);resume=playing;playing=false;update();$('stage').classList.add('mapped');atlas.show();
}
$('openMap').onclick=openMap;
new ResizeObserver(()=>{dirty=true;}).observe($('split'));
size();
const replay=$('savedRun');
const start=document.body.dataset.start;
showRun(replay?importRun(replay.textContent):start==='office'?officeComparison():start==='director'?directorDemo():simulate(library[0].spec),{saved:!!replay});
if(!replay&&start==='director')jump(1.12,false);
if(replay){
  $('connection').onclick=()=>notify('Offline replay. Open the full player to configure an API connection.');
  $('activeModel').textContent='Offline replay';
}
if(!replay&&!document.body.dataset.site)openShared();
if(wallpaper){
  playing=true;
  $('stage').classList.add('movie','wallpaper');
  $('stage').classList.toggle('captions',/captions/.test(location.hash));
  // A host app pauses the wallpaper while the screen sleeps or is locked.
  window.evoframeWallpaper={
    pause(on){playing=!on;lastClock=0;dirty=true;update();},
    captions(on){$('stage').classList.toggle('captions',!!on);}
  };
}
requestAnimationFrame(tick);

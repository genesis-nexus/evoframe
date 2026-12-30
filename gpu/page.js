// One moment of one run, drawn by Three.js and by the canvas player of today. Both read the
// same recorded weeks. This page only plays them and measures how long a frame takes.
import { importRun } from '../src/trace.js';
import { drawFrame } from '../web/scene.js';
import { density,pacer,viewSettings } from '../web/pacing.js';
import { OfficeView } from './view.js';
import { crowdAt } from './visitors.js';

const $=id=>document.getElementById(id),run=importRun($('run').textContent),lanes=run.lanes||[run],SECONDS=4.5;
const coarse=matchMedia('(pointer: coarse)').matches,small=Math.min(innerWidth,innerHeight)<620,phone=coarse&&small,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let fresh=$('new').querySelector('canvas');const plain=$('old').querySelector('canvas'),last=lanes[0].frames.length-1;
let mode='new',lane=0,time=1.2,playing=!still,view=null,ready=false,before=0,visitors=0,seeking=false,test=null;
const hash=new URLSearchParams(location.hash.slice(1));if(hash.has('week'))time=Math.min(last,Math.max(0,+hash.get('week')||0));if(hash.has('team'))lane=Math.min(lanes.length-1,Math.max(0,(+hash.get('team')||1)-1));

// ---- Drawing ---------------------------------------------------------------
// The resolution of the new view steps down only when frames stay slow for two seconds.
const scales=[1,.85,.7,.55];let grade=0,slow=0,pace=pacer();
const pixels=(canvas,k=1)=>{const d=Math.min(density(canvas.clientWidth,canvas.clientHeight,devicePixelRatio),coarse?1.75:2)*k;return [Math.max(2,Math.round(canvas.clientWidth*d)),Math.max(2,Math.round(canvas.clientHeight*d))];};
function drawNew(){
  view.size(...pixels(fresh,scales[grade]));const extra=visitors?crowdAt(visitors,time*SECONDS):null;
  view.render(lanes[lane],time,{lane,officeView:'floor',clock:time*SECONDS,settled:!playing,extra});
}
let shown={};
function drawOld(){
  const [w,h]=pixels(plain,pace.scale());if(plain.width!==w||plain.height!==h){plain.width=w;plain.height=h;pace.reset({hold:4000});}
  const W=plain.clientWidth,H=plain.clientHeight,compact=W<=760,{center,heightUnit,widthUnit}=viewSettings({width:W,height:H});
  shown=drawFrame(plain,lanes[lane],time,{lane,officeView:'floor',clock:time*SECONDS,center,heightUnit,widthUnit:compact?760:widthUnit,rise:136,follow:compact,settled:!playing,live:playing&&pace.live(),budget:pace.budget()});
}

// ---- Measuring -------------------------------------------------------------
const recent=[],median=l=>[...l].sort((a,b)=>a-b)[l.length>>1]||0,worst=l=>[...l].sort((a,b)=>a-b)[Math.floor(l.length*.95)]||0,results={},load={};
const show=(name,f)=>'<tr><td>'+name+'</td>'+['new','old'].map(k=>'<td>'+(results[k]?f(results[k]):'–')+'</td>').join('')+'</tr>';
function table(){
  $('results').innerHTML=show('Frames per second',r=>r.fps.toFixed(0))+show('Typical frame',r=>r.typical.toFixed(0)+' ms')+show('Slowest 5%',r=>r.slow.toFixed(0)+' ms')+show('Work in the page',r=>r.work.toFixed(1)+' ms')+show('Picture',r=>r.size)+show('First picture',r=>(r.load/1000).toFixed(1)+' s');
  $('copy').hidden=!(results.new&&results.old);
}
// Plays the same four seconds in one version, then in the other.
async function measure(){
  if(test)return;const old={mode,time,playing,visitors};$('measure').disabled=true;
  for(const m of ['new','old']){
    set(m);time=Math.min(last,8);playing=true;$('note').hidden=false;$('live').textContent='playing '+(m==='new'?'Three.js':'today’s version');
    await new Promise(done=>{const from=performance.now(),wait=()=>{if(performance.now()-from>(m==='new'?1500:14000)||performance.now()-from>1500&&!shown.pending&&!shown.waiting)done();else setTimeout(wait,100);};setTimeout(wait,300);});
    time=Math.min(last,8);test={frames:[],work:[]};await new Promise(done=>setTimeout(done,5000));
    const {frames,work}=test,canvas=m==='new'?fresh:plain;test=null;results[m]={fps:1000*frames.length/frames.reduce((a,b)=>a+b,0),typical:median(frames),slow:worst(frames),work:median(work),size:canvas.width+'×'+canvas.height,load:load[m]||0,backend:m==='new'?view.backend:'Canvas 2D'};table();
  }
  $('measure').disabled=false;({time,playing,visitors}=old);set(old.mode);
}
$('copy').onclick=async()=>{const line=k=>{const r=results[k];return r.backend+': '+r.fps.toFixed(0)+' fps, typical '+r.typical.toFixed(0)+' ms, slowest 5% '+r.slow.toFixed(0)+' ms, page work '+r.work.toFixed(1)+' ms, '+r.size+', first picture '+(r.load/1000).toFixed(1)+' s';};
  const text='Three.js on '+line('new')+'\nToday on '+line('old')+'\n'+navigator.userAgent;try{await navigator.clipboard.writeText(text);$('copy').textContent='Copied';}catch{$('text').hidden=false;$('text').value=text;$('text').select();}setTimeout(()=>$('copy').textContent='Copy the result',1600);};

// ---- Time and controls -----------------------------------------------------
const icons={pause:'<svg viewBox="0 0 16 16"><path d="M3 2h3.6v12H3zM9.4 2H13v12H9.4z"/></svg>',play:'<svg viewBox="0 0 16 16"><path d="M4 1.8 14 8 4 14.2z"/></svg>'};
let said='';
function labels(){
  const l=lanes[lane],f=l.frames[Math.min(last,Math.floor(time))],s=f.state,event=f.journal?.find(e=>['agent','schedule'].includes(e.origin))?.name||f.events.map(e=>e.name).join(' · ');
  const text=(event?event+'. ':'')+Math.round(s.people)+' staff, '+Math.round(s.health)+'% morale, '+Math.round(s.backlog??0)+' backlog';
  if(text+playing!==said){said=text+playing;$('story').textContent=text;$('play').innerHTML=playing?icons.pause:icons.play;$('play').setAttribute('aria-label',playing?'Pause':'Play');}
  $('week').textContent='Week '+Math.floor(time);if(!seeking)$('seek').value=time;
}
function set(m){
  mode=m;for(const b of $('modes').children)b.setAttribute('aria-pressed',b.dataset.mode===m);$('new').hidden=m==='old';$('old').hidden=m==='new';$('views').className=m;
  for(const n of document.querySelectorAll('.name'))n.hidden=m!=='both';$('home').hidden=m==='old';recent.length=0;pace.reset();
}
function tick(now){
  const gap=now-(before||now),dt=Math.min(100,gap);before=now;
  if(!document.hidden&&(ready||mode==='old')){
    if(playing&&!seeking&&!(mode!=='new'&&pace.holding(shown))){time+=dt/1000/SECONDS;if(time>last+.98)time=0;}
    const from=performance.now();if(mode!=='old'&&ready)drawNew();
    if(mode!=='new'&&(pace.due(now)||mode==='both')){const start=performance.now();drawOld();if(load.old===undefined&&!shown.pending)load.old=performance.now()-opened;pace.measure(performance.now()-start,shown);pace.take();}
    const work=performance.now()-from;if(test){test.frames.push(gap);test.work.push(work);}
    recent.push(gap);if(recent.length>90)recent.shift();
    if(mode==='new'&&recent.length>=60&&!test){const typical=median(recent);slow=typical>30?slow+1:0;if(slow>90&&grade<scales.length-1){grade++;slow=0;recent.length=0;}}
    if(!$('panel').hidden&&!test&&Math.floor(now/500)!==Math.floor((now-dt)/500))$('live').textContent=(1000/Math.max(1,median(recent))).toFixed(0)+' frames per second'+(mode==='new'?', '+view.backend+', '+fresh.width+'×'+fresh.height:mode==='old'?', Canvas 2D':', both at once');
    labels();
  }
  requestAnimationFrame(tick);
}
$('play').onclick=()=>{playing=!playing;};$('seek').max=last+.98;$('seek').oninput=e=>{time=+e.target.value;};$('seek').onpointerdown=()=>{seeking=true;};addEventListener('pointerup',()=>{seeking=false;});
$('home').onclick=()=>view?.home();$('speed').onclick=()=>{const open=$('panel').hidden;$('panel').hidden=!open;$('speed').setAttribute('aria-expanded',open);};$('measure').onclick=measure;$('crowd').onchange=e=>{visitors=+e.target.value;grade=0;recent.length=0;};
$('modes').onclick=e=>{const b=e.target.closest('button');if(b&&!test){if(b.dataset.mode!=='new'&&load.old===undefined)opened=performance.now();set(b.dataset.mode);if(small)$('panel').hidden=true;}};
if(lanes.length>1)$('teams').innerHTML=lanes.map((l,i)=>'<button data-lane="'+i+'" aria-pressed="'+(i===lane)+'"></button>').join('');else $('teams').hidden=true;
[...$('teams').children].forEach((b,i)=>{b.textContent=small?'ABC'[i]:lanes[i].name;b.title=lanes[i].name;b.setAttribute('aria-label',lanes[i].name);b.onclick=()=>{lane=i;for(const x of $('teams').children)x.setAttribute('aria-pressed',x===b);pace.reset();};});
addEventListener('keydown',e=>{if(e.target.matches('input,select'))return;if(e.key===' '&&!e.target.matches('button')){e.preventDefault();playing=!playing;}else if(e.key==='ArrowRight')time=Math.min(last,Math.floor(time)+1);else if(e.key==='ArrowLeft')time=Math.max(0,Math.ceil(time)-1);});
// ---- Starting --------------------------------------------------------------
let opened=performance.now();const wait=$('new').querySelector('.wait'),message=(title,text)=>{wait.hidden=false;wait.children[0].textContent=title;wait.children[1].textContent=text;};
async function open3D(force){
  ready=false;opened=performance.now();message('Building the room','This takes a few seconds the first time.');await new Promise(done=>setTimeout(done,40));
  // A canvas keeps the kind of graphics it started with, so every start gets a new one.
  if(view){view.renderer.dispose();const c=fresh.cloneNode();fresh.replaceWith(c);fresh=c;}
  view=new OfficeView(fresh,{phone,force});await view.start();view.size(...pixels(fresh));
  await view.warm(lanes[lane],time,{lane,officeView:'floor',clock:time*SECONDS});view.steer();load.new=performance.now()-opened;ready=true;wait.hidden=true;grade=0;recent.length=0;document.body.dataset.ready=view.backend;
}
async function begin(force){
  $('graphics').disabled=true;
  try{await open3D(force);}
  catch(error){
    console.error(error);
    if(force!=='webgl')try{$('graphics').value='webgl';await open3D('webgl');$('graphics').disabled=false;return;}catch(again){error=again;console.error(again);}
    message('This browser could not start the 3D view',String(error?.message||error).slice(0,160)+'. Today’s version still works.');document.body.dataset.ready='failed';
  }
  $('graphics').disabled=false;
}
$('graphics').onchange=e=>{delete results.new;table();begin(e.target.value);};if(hash.has('webgl'))$('graphics').value='webgl';
table();requestAnimationFrame(tick);begin($('graphics').value);
window.office={get view(){return view;},get time(){return time;},set time(t){time=t;},set playing(p){playing=p;}};

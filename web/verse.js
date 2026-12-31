import { drawFan, nearest } from './fan.js';
import { icon } from './icons.js';
import { branch, changeName, fork, future, futures, guessEffect, happenings, leaderName, summarize, toLink } from '../src/multiverse.js';
import { controllerName } from '../src/comparison.js';
import { disasterName, disasters, possible } from '../src/disasters.js';
import { endings, endingOf, governable } from '../src/realm.js';
import { goals, packFor } from '../src/scenario.js';
import { cast, readScene, vocabulary } from '../src/scenery.js';
import { stage } from '../src/model.js';
import { furnish, learned } from './library.js';
import { throneHTML, throneBind, throneUpdate } from './throne.js';

// The multiverse of the world on the stage: a hundred futures, the branches a person made
// and the way between them. Every run here is an ordinary run, so the stage only swaps one
// for another and stays in the same round.
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fmt=n=>Math.round(n).toLocaleString('en-US');
const turnName=spec=>{const {unit}=packFor(spec);return unit==='Season'?'round':unit.toLowerCase();};
export function mountVerse(api){
  let lines=[],active=0,view=null,job=0,digest=null,from=0,done=0,total=0,tab='futures',open=false,hover=null,computed=null;
  const base=()=>lines[active]?.run;
  const usable=run=>run&&!run.trace&&!run.lanes;
  // The futures are worked out in slices of a few milliseconds, so the scene never waits.
  function compute(at=from){
    const run=base();digest=null;done=0;from=at;const id=++job;if(!usable(run))return;
    const work=futures(run,at);computed=run;
    const slice=()=>{
      if(id!==job)return;
      const end=performance.now()+5;let r;
      do{r=work.next();if(r.done){digest=r.value.list.length?r.value:null;done=total=r.value.list.length;paint();return;}done=r.value.done;total=r.value.of;}while(performance.now()<end);
      paintCount();setTimeout(slice,4);
    };
    setTimeout(slice,60);paint();
  }
  // A new world starts a new multiverse. `line` names a run that belongs to the present one.
  function shown(run,line){
    if(!usable(run)){job++;lines=[];digest=null;view=null;setOpen(false);$('strip').hidden=true;return;}
    $('strip').hidden=false;
    if(line?.view){view=line.view;paint();return;}
    view=null;
    if(line&&lines.length){
      const parent=lines[active];
      lines.push({run,name:line.name,from:parent?fork(parent.run,run):0});active=lines.length-1;
      if(lines.length>9){lines.splice(1,1);active--;}
      if(line.again||!digest||digest.at>lines[active].from)compute(0);else paint();
    }else{lines=[{run,name:line?.name||'Your world',from:0}];active=0;compute(0);}
    if(tab==='ruler')drawTab();
  }
  const trackOf=l=>{if(l.run.frames.length!==l.track?.length)l.track=Float64Array.from(l.run.frames,f=>f.state.people);return l.track;};
  const drawable=()=>lines.map((l,i)=>({track:trackOf(l),from:i?l.from:0,active:!view&&i===active,line:i})).sort((a,b)=>a.active-b.active);
  const watching=()=>view?view.name:lines[active]?.name||'';
  function pills(){
    const run=base();if(!run)return;
    // A reign is a game, so its own pill never gives the end away.
    const ruled=!!run.spec.realm,last=ruled?run.frames[Math.min(Math.floor(api.time()),run.frames.length-1)]:run.frames.at(-1),whole=api.live()&&!ruled?null:last.state.people;
    const pill=(key,label,value,end)=>'<button type="button" class="pill '+key+'" data-pill="'+key+'" aria-pressed="'+(key==='own'?!view:view?.key===key)+'"><small>'+label+'</small><strong>'+(value===null?'…':fmt(value))+'</strong>'+(ruled&&end?'<em class="'+endings[end].tone+'">'+esc(endings[end].label)+'</em>':'')+'</button>';
    $('pills').innerHTML=pill('own',ruled?'Now':'Yours',whole,ruled&&last.t<run.spec.steps?null:endingOf(run))+(digest?pill('best','Best',digest.best.people,digest.best.ending)+pill('typical','Typical',digest.typical.people,digest.typical.ending)+pill('worst','Worst',digest.worst.people,digest.worst.ending):
      '<span class="counting" role="status">Running futures <b>'+done+'</b></span>');
    for(const el of $('pills').querySelectorAll('[data-pill]'))el.onclick=()=>go(el.dataset.pill);
    $('allFutures').querySelector('span').textContent=(digest?.list.length||100)+' futures';
    $('which').textContent=view?view.name+' · '+view.leader:lines.length>1?lines[active].name:'';$('which').hidden=!$('which').textContent;
  }
  function paintCount(){const b=$('pills').querySelector('.counting b');if(b)b.textContent=done;const p=$('verseCount');if(p)p.textContent='Running futures, '+done+' of '+total;}
  function paint(){if(!base())return;pills();if(open&&tab==='futures')drawTab();}
  function go(key){
    if(key==='own'){view=null;api.swap(base(),{view:null});paint();return;}
    if(digest?.[key])watch(digest[key],key,{best:'Best',typical:'Typical',worst:'Worst'}[key]+' of '+digest.list.length+' futures');
  }
  function watch(f,key,name){
    if(f.line!==undefined){active=f.line;view=null;api.swap(base(),{view:null});paint();return;}
    const run=future(computed,f);
    api.swap(run,{view:{key:key||'f'+f.id,name:name||'Future '+(f.id+1)+' of '+digest.list.length,leader:leaderName(f.leader,run.spec),run}});
  }
  // ---- the dock
  function setOpen(on,which){
    if(which)tab=which;open=on;$('dock').hidden=!on;$('stage').classList.toggle('docked',on);
    $('allFutures').setAttribute('aria-pressed',String(on&&tab==='futures'));$('throne').setAttribute('aria-pressed',String(on&&tab==='ruler'));
    if(on)drawTab();api.moved();
  }
  function drawTab(){
    const run=base();if(!run)return;
    for(const b of $('dock').querySelectorAll('[data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===tab));
    const body=$('dockBody'),keep=body.scrollTop,same=body.dataset.tab===tab;body.dataset.tab=tab;
    if(tab==='ruler'){body.innerHTML=throneHTML(api,current());throneBind(api,{current,adopt,restart,open:()=>drawTab()});throneUpdate(api,current());}
    else futuresTab(run,body);
    body.scrollTop=same?keep:0;
  }
  const current=()=>view?.run||base();
  function futuresTab(run,body){
    const k=packFor(run.spec),who=run.spec.world==='office'?'staff':run.spec.world==='orbit'?'crew':run.spec.world==='wild'?'deer':k.people.toLowerCase(),unit=turnName(run.spec),now=Math.floor(api.time()),ruled=!!run.spec.realm;
    let html='<canvas id="fan" role="img" aria-label="'+esc(k.people)+' by '+unit+' in every future. Choose a line to watch it."></canvas><p id="fanTip" class="tipline">'+(digest?'Tap a line to watch that future in 3D.':'<span id="verseCount">Running futures</span>')+'</p>';
    html+='<div class="segments two"><button type="button" data-from="0" aria-pressed="'+(from===0)+'">From the start</button><button type="button" data-from="now" aria-pressed="'+(from>0)+'">'+(from>0?'From '+unit+' '+from:'From '+unit+' '+Math.max(1,now))+'</button></div>';
    if(digest){
      const n=digest.list.length;
      if(ruled){
        const ids=Object.keys(endings).filter(e=>digest.ends[e]).reverse();
        html+='<h3>How '+n+' futures end</h3><div class="ends">'+ids.map(e=>'<i class="'+endings[e].tone+'" style="flex:'+digest.ends[e]+'"></i>').join('')+'</div><ul class="endList">'+ids.map(e=>'<li class="'+endings[e].tone+'"><b>'+digest.ends[e]+'</b> '+esc(endings[e].label.toLowerCase())+'</li>').join('')+'</ul>';
      }
      const top=Math.max(1,...digest.groups.map(g=>g.high));
      html+='<h3>'+(ruled?'By ruler':'By who leads')+'</h3><p class="hint">Each one meets the same '+Math.round(n/digest.groups.length)+' turns of luck. The bar runs from the worst to the best result.</p>'+digest.groups.map((g,i)=>'<button type="button" class="leader" data-leader="'+i+'"><span>'+esc(leaderName(g.leader,run.spec))+'</span><strong>'+fmt(g.middle)+' '+who+'</strong><span class="range"><i style="left:'+g.low/top*100+'%;right:'+(100-g.high/top*100)+'%"></i><b style="left:'+g.middle/top*100+'%"></b></span><small>'+(g.alive===g.list.length?'Lasts in all '+g.list.length:'Lasts in '+g.alive+' of '+g.list.length)+'</small></button>').join('');
    }
    if(lines.length>1)html+='<h3>Your timelines</h3>'+lines.map((l,i)=>'<button type="button" class="item timeline" data-line="'+i+'" aria-pressed="'+(!view&&i===active)+'"><span class="row"><strong>'+esc(l.name)+'</strong><span>'+fmt(l.run.frames.at(-1).state.people)+' '+who+'</span></span>'+(i?'<small>Leaves in '+unit+' '+(l.from+1)+'</small>':'')+'</button>').join('');
    body.innerHTML=html;
    const fan=$('fan'),data=()=>({list:digest?.list||[],marks:digest||{},lines:drawable(),steps:run.spec.steps,ruled});
    const redraw=()=>drawFan(fan,{...data(),now:api.time(),hover,unit:unit[0].toUpperCase()+unit.slice(1)});
    fan.redraw=redraw;requestAnimationFrame(redraw);
    const at=e=>{const b=fan.getBoundingClientRect();return nearest(fan,e.clientX-b.left,e.clientY-b.top,data());};
    fan.onpointermove=e=>{const f=at(e);if(f===hover||(hover&&f&&f.track===hover.track))return;hover=f;redraw();fan.style.cursor=f?'pointer':'';
      $('fanTip').textContent=!f?'Tap a line to watch that future in 3D.':f.line!==undefined?lines[f.line].name+' ends with '+fmt(f.track.at(-1))+' '+who+'.':leaderName(f.leader,run.spec)+': '+fmt(f.people)+' '+who+(ruled?', '+endings[f.ending].label.toLowerCase():f.people?'':', gone in '+unit+' '+f.end)+'.';};
    fan.onpointerleave=()=>{if(hover){hover=null;redraw();}};
    fan.onclick=e=>{const f=at(e);hover=null;if(f)watch(f);};
    for(const el of body.querySelectorAll('[data-from]'))el.onclick=()=>compute(el.dataset.from==='now'?Math.max(1,Math.floor(api.time())):0);
    for(const el of body.querySelectorAll('[data-leader]'))el.onclick=()=>{const g=digest.groups[+el.dataset.leader];watch(g.typical,'g'+g.leader,'Typical future');};
    for(const el of body.querySelectorAll('[data-line]'))el.onclick=()=>watch({line:+el.dataset.line});
  }
  // ---- what if
  // A change joins the run on the stage, also when that is one of the futures.
  function adopt(change,name){
    const run=current(),now=Math.min(Math.floor(api.time()),run.frames.length-1),spec=run.spec;
    if(now>=spec.steps)return api.notify('This world has reached its last '+turnName(spec)+'. Go back to an earlier one and change something there.');
    if(!run.frames[now].state.people)return api.notify('Nobody is left here. Go back to an earlier '+turnName(spec)+' first.');
    const live=!!(spec.realm&&api.settings()),next=branch(run,now,change,{live});
    if(view){lines.push({run:view.run,name:view.name,from:fork(base(),view.run)});active=lines.length-1;view=null;}
    api.swap(next,{line:{name:name||changeName(change,spec)},live,play:true});
    api.notify((name||changeName(change,spec))+' · A new timeline starts in '+turnName(spec)+' '+(now+1)+'.');
    return next;
  }
  function restart(run,name,options={}){api.swap(run,{line:{name,again:true},at:0,play:true,...options});}
  let pick={what:'lead',goal:'growth',event:'flood',force:1,split:[40,35,25]};
  function whatIf(){
    const run=current();if(!usable(run))return;
    const spec=run.spec,now=Math.min(Math.floor(api.time()),run.frames.length-1),unit=turnName(spec),k=packFor(spec),planet=spec.environment?.planet||'earth';
    if(now>=spec.steps||!run.frames[now].state.people){api.notify('Go back to an earlier '+unit+' to change something there.');return;}
    const acts=[...happenings.filter(h=>h.effect!=='boom'||spec.world!=='office').map(h=>({...h,label:h.name,art:{aid:'load',boom:'users',shortage:'wheat'}[h.effect]})),...Object.keys(disasters).filter(id=>possible(id,planet)).map(id=>({effect:id,name:disasterName(id,planet),label:disasterName(id,planet),art:id}))];
    api.open('What if…','<p class="hazardLead">Change one thing from '+unit+' '+(now+1)+' on. Everything before it stays, and your present world stays too.</p>'+
      (spec.realm?'':'<h3>Someone else leads</h3><div class="choices">'+goals.map(g=>'<button type="button" data-goal="'+g+'">'+esc(controllerName(g,spec))+'</button>').join('')+'</div>'+
        '<details id="ownPlan"><summary>Set the split yourself</summary>'+k.actions.map((a,i)=>'<label class="share">'+esc(a)+'<input type="range" min="0" max="100" value="'+pick.split[i]+'" data-share="'+i+'"><output>'+pick.split[i]+'%</output></label>').join('')+'<button type="button" class="secondary wide" id="useSplit">Use this split</button></details>')+
      (spec.world==='office'||spec.world==='wild'?'':'<h3>Describe an event</h3><form id="tell" class="line"><input id="tellText" aria-label="What happens?" maxlength="140" autocomplete="off" placeholder="Pirates raid the harbor and burn two boats"><button class="primary" type="submit">Show it</button></form><p class="tipline" id="tellTip">'+(api.settings()?'Your AI turns the words into a scene. It designs what the app can\'t draw yet.':'The app reads the words and draws what it knows. Connect your AI and it can also design new things.')+'</p>')+
      '<h3>Something happens</h3><div class="choices art">'+acts.map((h,i)=>'<button type="button" data-act="'+i+'">'+icon(h.art)+'<span>'+esc(h.label)+'</span></button>').join('')+'</div>'+
      '<div class="segments" role="group" aria-label="Strength">'+[[.6,'Mild'],[1,'Strong'],[1.45,'Extreme']].map(([v,label])=>'<button type="button" data-force="'+v+'" aria-pressed="'+(pick.force===v)+'">'+label+'</button>').join('')+'</div>'+
      '<h3>Same plan, other luck</h3><button type="button" class="secondary wide" id="reroll">Roll the dice again from '+unit+' '+(now+1)+'</button>');
    const content=$('content'),each=(sel,f)=>{for(const el of content.querySelectorAll(sel))f(el);},use=(change,name)=>{api.close(true);adopt(change,name);};
    if($('tell')){
      const tip=$('tellTip'),field=$('tellText'),first=tip.textContent;
      field.oninput=()=>{const scene=readScene(field.value),found=scene&&cast(scene,field.value);tip.textContent=found?'In the picture: '+found.report.filter(r=>r.drawn).map(r=>r.name).join(', ')+(found.report.some(r=>!r.drawn)?'. '+(api.settings()?'For your AI to design: ':'Not drawn yet: ')+found.report.filter(r=>!r.drawn).map(r=>r.name).join(', '):'')+'.':first;};
      $('tell').onsubmit=async e=>{
        e.preventDefault();const words=field.value.trim().replace(/\s+/g,' ');if(words.length<4)return field.focus();
        const mayDo=acts.map(a=>a.effect),button=$('tell').querySelector('button');let told=null;
        if(api.settings()){button.disabled=true;tip.textContent='Your AI is describing the scene…';
          try{told={...await stage(words,{world:packFor(spec).name||spec.world,mayDo,mayDraw:vocabulary(learned())},api.settings()),by:'model'};furnish(told.scene);}
          catch(error){api.notify('No scene from your AI, so the app read the words itself. '+error.message,6000);}}
        if(!field.isConnected)return;
        const scene=told?.scene||readScene(words);
        if(!scene){button.disabled=false;tip.textContent='The app found nothing in these words that it can draw. Name somebody or something, like guards, a boat or a fire.';return;}
        const effect=told?.effect||guessEffect(words,mayDo);
        use({event:{effect,name:words.length>48?words.slice(0,47).replace(/\s+\S*$/,'')+'…':words,says:words,scene:told?scene:furnish(scene),...(told?{by:'model'}:{}),force:Math.min(2,(told?.force||1)*pick.force),duration:1}});
      };
    }
    each('[data-goal]',el=>el.onclick=()=>use({goal:el.dataset.goal}));
    each('[data-force]',el=>el.onclick=()=>{pick.force=+el.dataset.force;each('[data-force]',o=>o.setAttribute('aria-pressed',String(o===el)));});
    each('[data-act]',el=>el.onclick=()=>{const h=acts[+el.dataset.act];use({event:{effect:h.effect,name:h.name,force:Math.min(2,(h.force||1)*pick.force)}});});
    each('[data-share]',el=>el.oninput=()=>{
      // The other two give way in proportion, so the split always adds up to 100.
      const i=+el.dataset.share,v=+el.value,rest=[0,1,2].filter(j=>j!==i),sum=rest.reduce((a,j)=>a+pick.split[j],0);pick.split[i]=v;
      pick.split[rest[0]]=sum?Math.round((100-v)*pick.split[rest[0]]/sum):Math.round((100-v)/2);pick.split[rest[1]]=100-v-pick.split[rest[0]];
      each('[data-share]',o=>{const j=+o.dataset.share;o.value=pick.split[j];o.nextElementSibling.textContent=pick.split[j]+'%';});
    });
    if($('useSplit'))$('useSplit').onclick=()=>use({plan:[...pick.split]},'Your split '+pick.split.join('/'));
    $('reroll').onclick=()=>use({seed:Math.floor(Math.random()*4294967296)});
  }
  // ---- share
  async function share(){
    const run=current(),hash=toLink(run,Math.floor(api.time()));
    if(!hash)return api.notify('This world is too large for a link. Save it as a file from Run history instead.',6000);
    const url=location.href.split('#')[0].split('?')[0]+'#'+hash;
    try{await navigator.clipboard.writeText(url);api.notify('Link copied. It opens this exact world in '+turnName(run.spec)+' '+Math.floor(api.time())+'.');}
    catch{api.open('Share this world','<p>This link opens this exact world in '+turnName(run.spec)+' '+Math.floor(api.time())+'.</p><label>Link<input id="shareLink" readonly></label>');$('shareLink').value=url;$('shareLink').select();}
  }
  $('allFutures').onclick=()=>setOpen(!(open&&tab==='futures'),'futures');
  $('throne').onclick=()=>{if(!governable(current()?.spec.world))return api.notify('A studio and a herd have no ruler. Choose a village, a city or a colony first.');setOpen(!(open&&tab==='ruler'),'ruler');};
  $('whatIf').onclick=whatIf;$('share').onclick=share;$('closeDock').onclick=()=>setOpen(false);
  for(const b of $('dock').querySelectorAll('[data-tab]'))b.onclick=()=>b.dataset.tab==='ruler'?governable(current().spec.world)?setOpen(true,'ruler'):api.notify('A studio and a herd have no ruler. Choose a village, a city or a colony first.'):setOpen(true,'futures');
  let seen='';
  return {shown,open:which=>setOpen(true,which),close:()=>setOpen(false),isOpen:()=>open,current,adopt,restart,share,whatIf,
    // The stage calls this whenever a new round begins, and when a live run grows.
    tick(){
      const run=current();if(!usable(run))return;const key=[Math.floor(api.time()),run.frames.length,!!view,active].join();if(key===seen)return;seen=key;
      if(open&&tab==='futures')$('fan')?.redraw?.();if(open&&tab==='ruler')throneUpdate(api,run);
      if(!view&&run.spec.realm){const el=$('pills').querySelector('[data-pill=own] strong');if(el)el.textContent=fmt(run.frames[Math.min(Math.floor(api.time()),run.frames.length-1)].state.people);if(Math.floor(api.time())>=run.spec.steps)pills();}
      else if(!api.live()&&$('pills').querySelector('[data-pill=own] strong')?.textContent==='…')pills();
    },
    refresh:()=>{pills();if(open)drawTab();},compute};
}

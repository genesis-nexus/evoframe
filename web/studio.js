import { normalizePlace, planets, seasonNames, atTime, located } from '../src/environment.js';
import { compare, planComparison, letters, controllers, controllerName, laneFrame } from '../src/comparison.js';
import { begin, simulate, parsePrompt } from '../src/engine.js';
import { packFor } from '../src/scenario.js';
import { icon } from './icons.js';
import { schemes } from './district.js';
import { drawFrame,portrait } from './scene.js';
import { density } from './pacing.js';
import { endpointURL } from '../src/model.js';

const $=id=>document.getElementById(id);
const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hues=['#c4f978','#81dcff','#ffc582'];
const opt=(value,label)=>'<option value="'+escapeHtml(value)+'">'+escapeHtml(label)+'</option>';
const active=()=>document.querySelector('#content');
let pin=null;
export function releasePlace(){pin=null;}
export function withPlace(spec){return located(spec,pin);}
export function skyLabel(run,time){
  if(!run.spec.environment)return;
  const e=atTime(run.spec.environment,time);
  const h=$('hour');
  if(h.textContent!==e.clock)h.textContent=e.clock;
  const mode=e.night>.7?'moon':e.dusk>.14?'sunset':'sun';
  if($('sun').dataset.mode!==mode){$('sun').dataset.mode=mode;$('sun').innerHTML=icon(mode);}
  if($('season').textContent!==e.seasonName)$('season').textContent=e.seasonName;
}
let view='floor',focused=-1,previousView='tower';
export function currentView(){return view;}
export function currentOffice(){return focused;}
function setView(name){
  view=name;
  const showFloor=view==='tower';
  const button=$('perspective');
  button.innerHTML=icon(showFloor?'office':'tower')+'<span>'+(showFloor?'Floor view':'Tower view')+'</span>';
  button.title=showFloor?'Switch to office floors':'Switch to glass towers';
  button.setAttribute('aria-label',button.title);
}
export function mountStudio(r,onView){
  const office=r.spec.world==='office';
  const stage=$('stage'),button=$('perspective');
  stage.classList.toggle('workplace',office);
  stage.classList.remove('inside');
  button.hidden=!office;focused=-1;
  setView(office&&r.lanes?'tower':'floor');
  button.onclick=()=>{setView(view==='tower'?'floor':'tower');onView();};
  $('stage').classList.toggle('versus',!!r.lanes);
  $('stage').classList.toggle('legacy',!r.spec.environment);
  $('compare').disabled=!!r.trace;
  $('compare').setAttribute('aria-pressed',String(!!r.lanes));
  $('sky').hidden=!!r.trace;
  $('globe').className='planet '+(r.spec.environment?.planet||'earth');
  $('planetName').textContent=r.spec.environment?planets[r.spec.environment.planet].name:'Choose planet';
  $('placeName').textContent=r.spec.environment?atTime(r.spec.environment,0).name:'Set location';
  const grid=$('split');
  grid.innerHTML='';grid.dataset.count=r.lanes?.length||0;
  if(!r.lanes)return;
  r.lanes.forEach((l,i)=>{
    const a=document.createElement('article');
    a.className='lane';a.style.setProperty('--lane',office?schemes[i][0]:hues[i]);
    a.innerHTML='<canvas></canvas><div class="vignette"></div><div class="laneInfo"><h3><b>'+letters[i]+'</b><span>'+escapeHtml(l.name)+'</span></h3><div class="values"></div></div><div class="action"></div>';
    if(office){
      const enter=document.createElement('button');
      enter.className='enter';
      enter.innerHTML=icon('expand')+'<span>Enter</span>';
      enter.setAttribute('aria-label','Enter '+l.name+' office');
      enter.title='View this team up close';
      enter.onclick=()=>{
        const open=focused<0;
        if(open)previousView=view;
        focused=open?i:-1;
        stage.classList.toggle('inside',open);
        [...grid.children].forEach((item,j)=>{item.hidden=open&&j!==i;});
        enter.innerHTML=icon(open?'collapse':'expand')+'<span>'+(open?'All offices':'Enter')+'</span>';
        enter.setAttribute('aria-label',open?'Return to all offices':'Enter '+l.name+' office');
        enter.title=open?'Return to all offices':'View this team up close';
        setView(open?'floor':previousView);
        onView();
      };
      a.querySelector('h3').append(enter);
      a.querySelector('canvas').setAttribute('aria-label',l.name+' office. People and workstations represent groups.');
    }
    grid.append(a);
  });
}
export function drawLanes(run,time,settings){
  const grid=$('split');
  let camera;
  const mobile=innerWidth<=760&&innerHeight>570;
  // Side by side, three places share the memory of one: never below the screen's CSS pixels.
  const d=density(grid.clientWidth,grid.clientHeight,devicePixelRatio,settings.steady?{}:{pixels:4200000});
  run.lanes.forEach((l,i)=>{
    const el=grid.children[i],canvas=el.querySelector('canvas');
    if(el.hidden)return;
    const W=Math.max(2,Math.round(canvas.clientWidth*d)), H=Math.max(2,Math.round(canvas.clientHeight*d));
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
    const office=run.spec.world==='office';
    const sideInfo=mobile&&focused<0;
    // Keep the roof and entrance clear of labels at every aspect ratio.
    const hh=H/d;
    const wide=office&&focused>=0&&!mobile&&W/H>1.8;
    const gutter=sideInfo?4:wide?6:hh<265?43:hh<380?81:112;
    const bottom=sideInfo?7:wide?12:hh<265?22:43;
    const space=Math.max(90,hh-gutter-bottom);
    const scaleH=office?Math.max(697,664*hh/space):mobile?638:hh<280?885:794;
    const middle=office?(gutter+space*.555)/hh:mobile?.535:.573;
    const cam=drawFrame(canvas,l,time,{...settings,lane:i,officeView:view,
      widthUnit:office?953:mobile?1020:1050,heightUnit:scaleH,center:middle,
      rise:settings.steady||settings.zoom!==1||settings.panX||settings.panY?0:78,directed:false,static:settings.static});
    if(camera)camera.pending||=cam.pending;else camera=cam;
  });
  return camera;
}
export function laneLabels(run,t){
  const k=packFor(run.spec);
  run.lanes.forEach((l,i)=>{
    const frame=laneFrame(l,t), f=frame.state,prev=laneFrame(l,Math.max(0,frame.t-1)).state;
    const panel=$('split').children[i];
    const values=panel.querySelector('.values');
    values.innerHTML=['people','stock','health'].map(key=>{
      const diff=Math.round(f[key])-Math.round(prev[key]);
      const delta=diff?'<em class="'+(diff>0?'up':'down')+'">'+(diff>0?'+':'−')+Math.abs(diff)+'</em>':'';
      const pct=key==='people'?f.people/(run.spec.people*2)*100:f[key];
      return '<div style="--level:'+Math.min(100,Math.max(0,pct))+'%"><small>'+escapeHtml(k[key])+'</small><strong>'+Math.round(f[key]).toLocaleString('en-US')+(key==='people'?'':'%')+'</strong>'+delta+'</div>';
    }).join('');
    const win=frame.candidates[0],g=win?.genes;
    const effect=!f.people?'Population lost':l.controller==='fixed'&&g?'Equal allocation':g?k.actions[g.indexOf(Math.max(...g))]+' · '+Math.round(Math.max(...g)*100)+'%':'Starting conditions';
    const hold=win?.kind==='held'?' · held':'';
    const action=panel.querySelector('.action');
    const own=frame.journal?.find(e=>['schedule','agent'].includes(e.origin));
    action.textContent=own?own.name:effect+hold;
    if(run.spec.world==='office'){
      const load=document.createElement('span');load.className='workload';
      load.textContent='Backlog '+Math.round(f.backlog);action.append(load);
    }
    panel.classList.toggle('lost',!f.people);
  });
}
export function environmentPanel(api,focus){
  const r=api.currentRun(),base=r.spec;
  let p=r.spec.environment||located(base).environment;
  const preview='<figure id="geoPreview"><canvas width="700" height="320"></canvas><figcaption></figcaption></figure>';
  const buttons=Object.entries(planets).map(([id,planet])=>'<button type="button" class="planetOption" data-id="'+id+'"><span class="planet '+id+'"></span>'+planet.name+'</button>').join('');
  api.open('World settings','<form id="worldForm"><div class="worldList" aria-label="Planet">'+buttons+'</div>'+preview+
    '<label>Location<select id="locations"></select></label>'+
    '<div class="dual"><label>Starting season<select id="seasonPick"></select></label><label>Local start time<select id="startHour">'+Array.from({length:24},(_,n)=>opt(n,String(n).padStart(2,'0')+':00')).join('')+'</select></label></div>'+
    '<label>Generations per season<select id="seasonLength">'+Array.from({length:30},(_,i)=>i+1).map(n=>opt(n,n)).join('')+'</select></label>'+
    '<small id="environmentHint"></small><div class="actions"><button type="button" id="auto" class="secondary">Follow prompt</button><button class="primary" id="apply">Apply and restart</button></div></form>');
  const locations=$('locations'),seasons=$('seasonPick'),length=$('seasonLength'),hour=$('startHour');
  function refresh(){
    const e=atTime(p,0),trial=begin(located(base,p));
    portrait($('geoPreview').querySelector('canvas'),trial,0,{static:true,heightUnit:619,widthUnit:1160,center:.532});
    $('geoPreview').querySelector('figcaption').textContent=[e.name,e.area,e.seasonName,e.phase].join(' · ');
    $('environmentHint').textContent='Each generation advances the local clock by '+planets[p.planet].hours+' hours. These illustrative seasons affect supplies and health. Apply to restart here and keep this setting for new runs.';
  }
  function set(){
    for(const el of active().querySelectorAll('[data-id]'))el.setAttribute('aria-pressed',String(el.dataset.id===p.planet));
    locations.innerHTML=Object.entries(planets[p.planet].sites).map(([id,[name,region]])=>opt(id,name+' · '+region)).join('');
    locations.value=p.location;
    seasons.innerHTML=seasonNames(p).map((name,i)=>opt(i,name)).join('');seasons.value=p.season;
    length.value=p.length;hour.value=p.hour;refresh();
  }
  for(const el of active().querySelectorAll('[data-id]'))el.onclick=()=>{p=normalizePlace({planet:el.dataset.id,hour:p.hour,length:p.length});set();};
  locations.onchange=()=>{p=normalizePlace({planet:p.planet,location:locations.value,hour:p.hour,length:p.length});set();};
  length.onchange=hour.onchange=seasons.onchange=()=>{p={...p,season:+seasons.value,hour:+hour.value,length:+length.value};refresh();};
  function apply(automatic){
    pin=automatic?null:p;
    const spec=withPlace({...base,environment:undefined});
    api.close(false);
    if(r.lanes?.some(l=>l.controller==='model'))return comparisonPanel(api,spec);
    const next=r.lanes?compare(spec,r.lanes):simulate(spec);
    api.show(next,{play:true});api.notify(automatic?'Location will follow each new prompt.':'Running in '+atTime(spec.environment,0).name+' · '+planets[spec.environment.planet].name);
  }
  $('auto').onclick=()=>apply(true);
  $('worldForm').onsubmit=e=>{e.preventDefault();apply(false);};
  set();
  ({planet:active().querySelector('[aria-pressed=true]'),place:locations,clock:seasons})[focus]?.focus({preventScroll:true});
}
export function comparisonPanel(api,supplied=null){
  const run=api.currentRun(),text=$('prompt').value.trim();
  const spec=supplied||(text?withPlace(parsePrompt(text)):located(run.spec));
  const site=atTime(spec.environment,0), saved=api.settings();
  const current=run.lanes||[{controller:'growth'},{controller:'resilience'}];
  let count=current.length,ctrl=null;
  const select=Object.keys(controllers).filter(id=>!$('savedRun')||id!=='model').map(id=>opt(id,controllerName(id,spec))).join('');
  const intro=(text&&!supplied?'<small>Using the local interpretation of your new brief.</small>':'')+'<p>'+escapeHtml(spec.title)+' · '+escapeHtml(site.name)+' · '+spec.steps+' generations</p><small>Every run starts with the same population, resources, seed, weather and events. Each strategy decides how to respond.</small>';
  const form=letters.map((letter,i)=>'<fieldset id="lane'+i+'" style="--lane:'+hues[i]+'"><label class="strategy"><b>'+letter+'</b><select aria-label="Strategy '+letter+'" id="strategy'+i+'">'+select+'</select></label>'+
    '<div id="provider'+i+'" hidden><label>API base URL<input type="url" id="base'+i+'" autocomplete="off" spellcheck="false"></label>'+
    '<label>Model ID<input id="model'+i+'" placeholder="Model ID at this endpoint" maxlength="100" autocomplete="off"></label>'+
    '<label>API key<input id="secret'+i+'" type="password" autocomplete="off" placeholder="Optional for a local provider"></label>'+
    '<label>Calls for this model<select id="budget'+i+'">'+[1,4,12,120].map(n=>opt(n,n===120?'Every generation':n+' evenly spaced')).join('')+'</select></label></div></fieldset>').join('');
  api.open('Compare strategies',intro+'<form id="setupCompare" autocomplete="off">'+form+'<button type="button" class="flat" id="toggleThird"></button><p class="hint" id="calls"></p><div id="comparisonError" class="error" role="alert"></div><div class="actions">'+(run.lanes?'<button class="secondary" type="button" id="single">Single view</button>':'')+'<button class="primary" id="startComparison">Run comparison</button></div></form>');
  function refresh(){
    $('lane2').hidden=count===2;
    $('toggleThird').textContent=count===2?'+ Add third strategy':'Remove third strategy';
    let total=0;
    for(let i=0;i<3;i++){
      const isModel=i<count&&$('strategy'+i).value==='model';
      $('provider'+i).hidden=!isModel;
      if(isModel)total+=Math.min(spec.steps,+$('budget'+i).value);
      for(const el of $('provider'+i).querySelectorAll('input,select'))el.disabled=!isModel;
    }
    $('calls').textContent=total?'Up to '+total+' paid calls. Each model receives the brief and its own state. Its allocation is held between calls. Only use trusted endpoints. Replays include the model ID and decisions. Keys stay in memory.':'Local strategies run offline. An evolving strategy scores 12 candidates each turn. Fixed allocation always splits effort equally.';
  }
  for(let i=0;i<3;i++){
    $('strategy'+i).value=$('savedRun')&&current[i]?.controller==='model'?'fixed':current[i]?.controller||'fixed';
    $('strategy'+i).onchange=$('budget'+i).onchange=refresh;
    const priorModel=current[i]?.controller==='model'?current[i].name:null;
    const safeDefaults=priorModel?null:saved;
    $('base'+i).value=safeDefaults?.base||(priorModel?'':'https://api.openai.com/v1');
    $('base'+i).placeholder='Enter the trusted provider URL';
    $('model'+i).value=priorModel||safeDefaults?.model||'';
    $('secret'+i).value=safeDefaults?.key||'';
    $('base'+i).oninput=()=>$('secret'+i).value='';
    $('budget'+i).value=4;
  }
  $('toggleThird').onclick=()=>{count=count===2?3:2;refresh();};refresh();
  if($('single'))$('single').onclick=()=>{api.close(false);api.show(simulate(spec),{play:true});};
  $('setupCompare').onsubmit=async ev=>{
    ev.preventDefault();
    if(ctrl){ctrl.abort();return;}
    const form=$('setupCompare'),submit=$('startComparison');
    const draft=Array.from({length:count},(_,i)=>({controller:$('strategy'+i).value,settings:{
      model:$('model'+i).value.trim(),base:$('base'+i).value.trim(),key:$('secret'+i).value
    },budget:+$('budget'+i).value}));
    const catchClose=()=>ctrl?.abort();
    try{
      for(const item of draft)if(item.controller==='model'){
        if(!item.settings.base)throw Error('Enter an API base URL for each model. Saved comparisons exclude connection settings.');
        endpointURL(item.settings.base);
      }
      ctrl=new AbortController();
      $('panel').addEventListener('close',catchClose,{once:true});
      $('comparisonError').textContent='';
      form.querySelectorAll('input,select,button').forEach(el=>el.disabled=el!==submit);
      submit.textContent='Cancel';
      const next=await planComparison(spec,draft,{signal:ctrl.signal,progress:({count,max,lane,t})=>{
        if(form.isConnected)$('calls').textContent='Strategy '+lane+' · Generation '+t+' · '+count+' of '+max+' calls completed';
      }});
      if(!ctrl.signal.aborted&&form.isConnected){
        api.close(false);api.show(next,{play:true});
        if(text&&!supplied){$('prompt').value='';api.resize();}
      }
    }catch(err){
      const cancelled=ctrl?.signal.aborted;ctrl?.abort();
      if(form.isConnected&&$('panel').open){
        $('comparisonError').textContent=cancelled?'Model calls stopped.':err.message;
        form.querySelectorAll('input,select,button').forEach(el=>el.disabled=false);
        submit.textContent='Run comparison';refresh();
      }
    }finally{
      $('panel').removeEventListener('close',catchClose);ctrl=null;
    }
  };
}

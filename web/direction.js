import { createDirector, directorOptions } from '../src/scene-model.js';
import { moves, sceneCaption } from '../src/director.js';
import { importRun } from '../src/trace.js';
import { recipe } from '../src/engine.js';
import { drawFrame } from './scene.js';

const $=id=>document.getElementById(id);
const sources={examples:'Offline examples',fallback:'Default scene',rules:'Rules',chat:'Local chat',laya:'Laya'};
const origins={policy:'Allocation',agent:'Agent action',condition:'World event',outcome:'Measured change',schedule:'Scheduled'};
const motion={...moves,leave:'Pack a box and leave',arrive:'Walk in',build:'Set up workstations',close:'Clear the office',wait:'Pause work'};
const reasons={budget:'Call limit reached',invalid:'Invalid model reply',offline:'Server unavailable',timeout:'Model timed out',cancelled:'Request cancelled'};
let config=directorOptions(),session=null;
export function prepareDirection(run,saved,refresh){
  session?.controller.abort();
  session=null;
  if(run.trace||saved||config.mode==='offline')return;
  const controller=new AbortController(),director=createDirector(config,controller.signal);
  const owner={controller,director,refresh,run,pending:new Set()};
  session=owner;
  // Settle in timeline order so a bounded comparison budget covers early turns first.
  for(let i=1;i<run.frames.length;i++)for(const lane of run.lanes||[run])directTurn(run,lane.frames[i]);
}
export function directTurn(run,frame){
  const s=session;
  if(!s||s.run!==run||frame?.journal?.[0]?.kind!=='custom')return;
  s.pending.add(frame);
  s.director.enqueue(frame,run.spec.world).finally(()=>{
    s.pending.delete(frame);
    if(session===s){
      s.refresh();
      $('reel')?.dispatchEvent(new Event('refresh'));
    }
  });
}
export function directionStatus(){
  return session?.pending.size||0;
}
export function waitingForScene(t){
  if(!session?.pending.size)return false;
  const {run,pending}=session;
  return (run.lanes||[run]).some(lane=>pending.has(lane.frames[t]));
}
export function directorPanel(api,turn,lane,live){
  const run=api.currentRun(),branches=run.lanes||[run],locked=!!$('savedRun');
  let selected=Math.max(0,lane),index=Math.max(1,turn);
  const unit=run.spec.world==='office'?'Week':'Turn';
  api.open('Scene director',`
    <div id="reel">
      <select id="branch" aria-label="Strategy" hidden></select>
      <div id="scenePreview">
        <canvas width="900" height="436" aria-label="Selected scene"></canvas>
        <span id="source"></span>
      </div>
      <div class="row"><h3 id="shotName"></h3><button id="watch" class="primary">Play scene</button></div>
      <p id="why"></p><small id="instructions"></small>
      <details id="facts"><summary>Events this turn</summary><div></div></details>
      <div id="shotList" role="group" aria-label="Scene index"></div>
      <small id="remaining" role="status"></small>
    </div>
    <details id="branchTools">
      <summary>Try a different event</summary>
      <p>Start a copy with a new event at the selected ${unit.toLowerCase()}. This replaces scheduled activities starting there. Other conditions and recorded choices stay in the experiment.</p>
      <form id="alter">
        <label>Event name<input id="sceneName" maxlength="80" required placeholder="Seed swap, team conflict, prototype fair…"></label>
        <small>In an office, a party, dispute, resignation, expansion, power outage or bankruptcy affects the simulation. Other names change the visuals.</small>
        <div class="actions"><button class="primary">Run a copy</button></div>
      </form>
    </details>
    <details id="directorSetup">
      <summary id="modeTitle">Direction settings</summary>
      <form id="directConfig" autocomplete="off">
        <label>For unfamiliar events<select id="mode"><option value="offline">Offline examples</option><option value="laya">Laya · System One</option><option value="chat">Local chat · OpenAI compatible</option></select></label>
        <div id="localOptions" hidden>
          <label>Installed model<input id="directorModel" maxlength="100" required spellcheck="false"></label>
          <div class="row"><label>127.0.0.1 port<input id="port" type="number" min="1" max="65535" required></label>
          <label>Calls per run<input id="maxCalls" type="number" min="0" max="16" required></label></div>
          <small>Use a trusted local server. It receives only the world type, event name and available visual choices. No key is sent. Browser access requires local server permission. If unavailable, offline examples take over.</small>
        </div>
        <p>Applies in this tab. Saved runs always open offline. Direct a copy to change this recording.</p>
        <div class="actions"><button class="secondary" value="next">Use for new runs</button><button id="redraw" class="primary" value="copy">Direct a copy</button></div>
      </form>
    </details>
    <p id="sceneError" class="error" role="alert"></p>
    <div class="actions"><button class="secondary" id="tour">Play Studio after hours</button><button class="secondary" id="recordScenes">Save run</button></div>`);
  const branch=$('branch');
  if(run.lanes){
    branch.hidden=false;
    branches.forEach((r,i)=>branch.add(new Option(String.fromCharCode(65+i)+' · '+r.name,i)));
    branch.value=selected;
  }
  const actual=()=>branches[selected];
  function render(){
    const r=actual();
    index=Math.min(index,r.frames.length-1);
    const f=r.frames[index],c=f.scene,lead=f.journal?.[0];
    $('shotName').textContent=unit+' '+index+' · '+(lead?.name||'Starting conditions');
    $('source').textContent=c?sources[c.source]:'Opening';
    $('why').textContent=sceneCaption(r,f);
    const move=run.spec.world==='office'?motion[c?.move]:'World view';
    $('instructions').textContent=c?[move,c.light+' light',...(run.spec.world==='office'?[c.focus+' shot']:[]),...c.props].join(' · '):'';
    const facts=$('facts');
    facts.hidden=!lead;
    const box=facts.querySelector('div');
    box.replaceChildren();
    for(const e of f.journal||[]){
      const row=document.createElement('p');
      row.textContent=origins[e.origin]+' · '+e.name;
      box.append(row);
    }
    $('remaining').textContent=[c?.reason?reasons[c.reason]+' · Using offline direction.':'',session?session.director.calls+' local calls'+(session.pending.size?' · '+session.pending.size+' pending':''):''].filter(Boolean).join(' ');
    drawFrame($('scenePreview').querySelector('canvas'),r,index+.48,{static:true,settled:true,lane:selected,center:.56,heightUnit:676,widthUnit:1020});
    const list=$('shotList');
    list.replaceChildren();
    for(const step of r.frames.slice(1)){
      const el=document.createElement('button');
      el.type='button';
      el.setAttribute('aria-pressed',String(step.t===index));
      el.textContent=String(step.t).padStart(2,'0')+'   '+step.journal[0].name;
      el.title=sources[step.scene.source];
      el.onclick=()=>{index=step.t;render();list.children[index-1]?.focus({preventScroll:true});};
      list.append(el);
    }
    const el=list.children[index-1];
    if(el)list.scrollTop=el.offsetTop-list.clientHeight/2+el.clientHeight/2;
    $('branchTools').hidden=live||!index;
  }
  $('reel').addEventListener('refresh',render);
  branch.onchange=()=>{selected=+branch.value;render();};
  $('watch').onclick=()=>{
    api.close(false);
    api.watch(index,selected);
  };
  $('recordScenes').onclick=api.save;
  $('tour').onclick=api.tour;
  function copy(name){
    const data=recipe(run,true);
    delete data.direction;
    if(name){
      const prior=data.spec.activities||[];
      const replaced=new Set(prior.filter(a=>a.at===index).map(a=>a.name.toLowerCase()));
      // The prompt parser may have also created a matching shortage for a blackout.
      const events=data.spec.events.filter(e=>e.at!==index||!replaced.has(e.name.toLowerCase()));
      data.spec={...data.spec,events,activities:[...prior.filter(a=>a.at!==index),{at:index,name,duration:1}]};
    }
    const next=importRun(JSON.stringify(data));
    api.close(false);
    api.show(next,{play:true});
    api.watch(index,selected);
  }
  $('alter').onsubmit=e=>{
    e.preventDefault();
    try{copy($('sceneName').value);}
    catch(err){$('sceneError').textContent=err.message;}
  };
  $('directorSetup').hidden=locked;
  $('redraw').disabled=live;
  $('modeTitle').textContent='Direction settings · '+(config.mode==='offline'?'Offline':sources[config.mode]);
  const mode=$('mode');
  mode.value=config.mode;
  $('port').value=config.port;
  $('maxCalls').value=config.budget;
  $('directorModel').value=config.model;
  function fields(){
    const offline=mode.value==='offline';
    $('localOptions').hidden=offline;
    for(const id of ['directorModel','port','maxCalls'])$(id).disabled=offline;
  }
  fields();
  mode.onchange=()=>{
    if(mode.value==='laya')$('directorModel').value='laya';
    if(mode.value==='chat'&&$('directorModel').value==='laya')$('directorModel').value='';
    fields();
  };
  $('directConfig').onsubmit=e=>{
    e.preventDefault();
    if(locked)return;
    try{
      config=mode.value==='offline'?directorOptions():directorOptions({mode:mode.value,model:$('directorModel').value.trim(),
        budget:+$('maxCalls').value,port:+$('port').value});
      if(e.submitter?.value==='copy'&&!live)copy();
      else{
        if(config.mode==='offline'){session?.controller.abort();session=null;}
        api.close();
        api.notify('Direction for new runs · '+(config.mode==='offline'?'Offline examples':config.model));
      }
    }catch(err){$('sceneError').textContent=err.message;}
  };
  render();
}

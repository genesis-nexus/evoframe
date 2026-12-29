import { disasterName,disasters,isDisaster,possible } from '../src/disasters.js';
import { compare } from '../src/comparison.js';
import { located,planets } from '../src/environment.js';
import { recipe,simulate } from '../src/engine.js';
import { packFor, LONG_RUN } from '../src/scenario.js';
import { icon } from './icons.js';

// The panel where people choose what strikes, when and how hard. A run is computed again
// with the change. Everything before the first new event stays the same.
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const strengths=[[.6,'Mild'],[1,'Strong'],[1.45,'Extreme']],strength=f=>f<.85?'mild':f<1.25?'':'extreme';
const chances=[['','Off'],['rare','Rare'],['often','Often']];
const random={rare:'Natural disasters may strike at random.',often:'Frequent natural disasters may strike at random.'};
// Seasons of the year pass at their own pace, so a generation of a village is a round.
const turn=spec=>{const {unit}=packFor(spec);return unit==='Season'?'Round':unit;},unitOf=spec=>turn(spec).toLowerCase();
// A sentence in the brief describes each addition, so that the text can be run again.
const sentence=(e,spec)=>{const u=unitOf(spec),kind=strength(e.force),plural=/s$/.test(e.name),words=(kind?kind+' ':'')+e.name[0].toLowerCase()+e.name.slice(1);return (plural?words[0].toUpperCase()+words.slice(1):(/^[aeiou]/.test(words)?'An ':'A ')+words)+' in '+u+' '+e.at+' for '+e.duration+' '+u+(e.duration>1?'s':'')+'.';};
const amend=(spec,add,drop)=>{let p=spec.prompt;if(drop)p=p.replace(drop,'').replace(/\s{2,}/g,' ').trim()||p;return add&&p.length+add.length<1490?p+' '+add:p;};
function rerun(run,spec){return run.lanes?compare(spec,run.lanes):simulate(spec,recipe(run).proposals);}
let last={id:'tornado',force:1};
export function hazardPanel(api,{changed=false}={}){
  const run=api.currentRun(),spec=run.spec.environment?run.spec:located(run.spec),planet=spec.environment.planet,now=Math.floor(api.time()),unit=turn(spec),end=spec.steps;
  const list=Object.keys(disasters).filter(id=>possible(id,planet));if(!list.includes(last.id))last.id=list[0];
  const planned=spec.events.filter(e=>isDisaster(e.effect)),met=run.frames.slice(0,now+1).flatMap(f=>f.events.filter(e=>e.surprise&&e.at===f.t)),from=Math.min(now+1,end);
  const option=(v,label,on)=>'<option value="'+v+'"'+(on?' selected':'')+'>'+esc(label)+'</option>';
  api.open('Natural disasters','<p class="hazardLead">Choose what strikes '+esc(spec.title)+' on '+planets[planet].name+'. The run keeps everything that happened before.</p>'+
    '<form id="hazardForm"><div class="hazardGrid" role="group" aria-label="Disaster">'+list.map(id=>'<button type="button" class="hazard" data-hazard="'+id+'" aria-pressed="'+(id===last.id)+'">'+icon(id)+'<span>'+esc(disasterName(id,planet))+'</span></button>').join('')+'</div>'+
    '<div class="triple"><label>When'+(end>LONG_RUN?'<input id="hazardAt" type="number" inputmode="numeric" min="1" max="'+end+'" value="'+from+'">':'<select id="hazardAt">'+Array.from({length:end},(_,i)=>i+1).map(t=>option(t,t===now+1?'Next '+unit.toLowerCase():unit+' '+t,t===from)).join('')+'</select>')+'</label>'+
    '<label>Strength<select id="hazardForce">'+strengths.map(([v,label])=>option(v,label,v===last.force)).join('')+'</select></label>'+
    '<label>Lasts<select id="hazardLength"></select></label></div>'+
    '<button class="primary" id="strike">'+icon('hazard')+'<span></span></button></form>'+
    '<h3>Surprises</h3><div class="segments" role="group" aria-label="Surprise disasters">'+chances.map(([v,label])=>'<button type="button" data-chance="'+v+'" aria-pressed="'+((spec.surprises||'')===v)+'">'+label+'</button>').join('')+'</div><small>Any of these may strike without warning. The place and the season decide which are likely, and every strategy meets the same ones.</small>'+
    (planned.length||met.length?'<h3>On the timeline</h3><ul class="hazardList">'+planned.map((e,i)=>'<li>'+icon(e.effect)+'<span><strong>'+esc(e.name)+'</strong><small>'+esc(unit)+' '+e.at+(e.duration>1?'–'+Math.min(end,e.at+e.duration-1):'')+(strength(e.force)?' · '+strength(e.force):'')+'</small></span><button type="button" class="circle" data-drop="'+i+'" aria-label="Remove '+esc(e.name)+' in '+esc(unit.toLowerCase())+' '+e.at+'">'+icon('x')+'</button></li>').join('')+
      met.map(e=>'<li>'+icon(e.effect)+'<span><strong>'+esc(e.name)+'</strong><small>'+esc(unit)+' '+e.at+' · surprise</small></span></li>').join('')+'</ul>':''));
  // A typed generation is kept inside the run.
  const when=()=>Math.min(end,Math.max(1,Math.round(+$('hazardAt').value)||from));
  const content=$('content'),lengths=()=>{const id=last.id,n=disasters[id].lasts,room=end-when()+1;$('hazardLength').innerHTML=Array.from({length:Math.min(8,room)},(_,i)=>i+1).map(k=>option(k,k+' '+unit.toLowerCase()+(k>1?'s':''),k===Math.min(n,room))).join('');label();};
  const label=()=>{const at=when();$('strike').querySelector('span').textContent=disasterName(last.id,planet)+(at===now+1?' next '+unit.toLowerCase():' in '+unit.toLowerCase()+' '+at);};
  for(const el of content.querySelectorAll('[data-hazard]'))el.onclick=()=>{last.id=el.dataset.hazard;for(const o of content.querySelectorAll('[data-hazard]'))o.setAttribute('aria-pressed',String(o===el));lengths();};
  $('hazardAt').onchange=lengths;$('hazardForce').onchange=()=>{last.force=+$('hazardForce').value;};lengths();
  const apply=(next,at)=>{
    // Recorded model decisions belong to the old run, so that a new plan is needed.
    if(run.lanes?.some(l=>l.controller==='model')){api.close(false);return api.compare(next);}
    api.replace(rerun(run,next),at);
  };
  $('hazardForm').onsubmit=ev=>{
    ev.preventDefault();const at=when(),e={at,effect:last.id,name:disasterName(last.id,planet),duration:+$('hazardLength').value,force:+$('hazardForce').value};
    if(spec.events.length>=120)return api.notify('This run already has 120 events.');
    apply({...spec,events:[...spec.events,e],prompt:amend(spec,sentence(e,spec))},at>now?api.time():Math.max(0,at-.55));
    api.close(true);api.notify(e.name+' in '+unit.toLowerCase()+' '+at);
  };
  for(const el of content.querySelectorAll('[data-chance]'))el.onclick=()=>{
    const v=el.dataset.chance;if(v===(spec.surprises||''))return;const next={...spec,prompt:amend(spec,random[v],random[spec.surprises])};if(v)next.surprises=v;else delete next.surprises;
    apply(next,v&&met.length?0:api.time());if($('panel').open)hazardPanel(api,{changed:true});
  };
  for(const el of content.querySelectorAll('[data-drop]'))el.onclick=()=>{const e=planned[+el.dataset.drop];apply({...spec,events:spec.events.filter(o=>o!==e),prompt:amend(spec,'',sentence(e,spec))},api.time());if($('panel').open)hazardPanel(api,{changed:true});};
  if(!changed)content.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
}

import { icon } from './icons.js';
import { ages, ageOf, challenges, challengeState, governable, neighbor, rulesAt, understands } from '../src/realm.js';
import { decrees, isEvil, isRule, ruleText, rulers, rules, whispers, RULE_LENGTH, RULE_LIMIT } from '../src/rulebook.js';
import { crown, resume } from '../src/multiverse.js';
import { begin, simulate } from '../src/engine.js';
import { reignCost } from '../src/model.js';

// The ruler's side of the dock: who rules, what they say, the rule book and the ideas that a
// person whispers. The words here are read again every round, by a model or by the built-in
// ruler, so a change is a new timeline from the present round.
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let goal='';
const at=(api,run)=>run.frames[Math.min(Math.floor(api.time()),run.frames.length-1)].realm;
const lead=(id,on)=>'<button type="button" class="ruler" data-ruler="'+id+'" aria-pressed="'+on+'">'+icon(rulers[id].icon)+'<span><strong>'+rulers[id].name+'</strong><small>'+esc(rulers[id].about)+'</small></span></button>';
export function throneHTML(api,run){
  const s=run.spec,ai=api.settings();
  if(!s.realm)return '<p class="lede">Give this world a ruler. An AI makes every decision, and you write its rule book and whisper in its ear.</p>'+
    '<h3>Who rules?</h3><div class="rulers">'+Object.keys(rulers).map((id,i)=>lead(id,!i)).join('')+'</div>'+brain(ai,ai&&priceOf(s))+'<button type="button" class="primary wide" id="crown">Start their reign</button>';
  const book=rulesAt(s,Math.min(s.steps,Math.floor(api.time())+1)),quick=(kind)=>Object.entries(rules).filter(([id,r])=>r.kind===kind&&!book.includes(id)).map(([id,r])=>'<button type="button" class="chip '+kind+'" data-rule="'+id+'">'+esc(r.label)+'</button>').join('');
  return '<div class="throne"><div class="face" id="face"></div><div><strong id="rulerName"></strong><small id="rulerBy"></small></div></div><blockquote id="speech"></blockquote>'+
    '<dl class="gauges">'+[['trust','Trust'],['tension','Tension'],['arms','Weapons'],['lore','Age']].map(([k,label])=>'<div data-gauge="'+k+'"><dt>'+label+'</dt><dd></dd><i><b></b></i></div>').join('')+'</dl><p id="omens" class="tipline"></p>'+brain(ai)+
    '<h3>Rule book</h3><ul class="book">'+(book.map((r,i)=>'<li'+(!ai&&!isRule(r)&&!understands(r)?' class="unread"':'')+'><span>'+esc(ruleText(r))+(!ai&&!isRule(r)&&!understands(r)?'<small>Only a connected AI can follow this one.</small>':'')+'</span><button type="button" data-drop="'+i+'" aria-label="Remove this rule">'+icon('x')+'</button></li>').join('')||'<li class="none">No rules yet. '+rulers[at(api,run).ruler].name+' may do anything.</li>')+'</ul>'+
    '<form id="ruleForm" class="line"><input id="ruleText" maxlength="'+RULE_LENGTH+'" placeholder="Write a rule in your own words" aria-label="A new rule"><button class="secondary">Add</button></form>'+
    few(quick('kind')+quick('cruel'))+
    '<h3>Whisper an idea</h3><form id="ideaForm" class="line"><input id="ideaText" maxlength="'+RULE_LENGTH+'" placeholder="Tell them something evil" aria-label="An idea to whisper"><button class="secondary">Whisper</button></form>'+
    few(Object.entries(whispers).map(([id,w])=>'<button type="button" class="chip '+(w.kind==='evil'?'cruel':'kind')+'" data-idea="'+id+'">'+esc(w.label.replace(/[“”]/g,''))+'</button>').join(''))+
    '<h3>Challenges</h3><div class="chips">'+Object.entries(challenges).map(([id,c])=>'<button type="button" class="chip goal" data-goal="'+id+'" aria-pressed="'+(goal===id)+'">'+esc(c.label)+'</button>').join('')+'</div><p id="goalState" class="tipline" role="status"></p>'+
    '<h3>The chair</h3><div class="rulers small">'+Object.keys(rulers).map(id=>lead(id,at(api,run).ruler===id)).join('')+'</div>'+
    '<div class="actions"><button type="button" class="primary" id="again">Play it again</button><button type="button" class="secondary" id="abdicate">End the reign</button></div>';
}
// A short list first, and the rest on request.
let all=false;
const few=(chips)=>'<div class="chips few'+(all?' all':'')+'">'+chips+'<button type="button" class="chip more" data-more>'+(all?'Fewer':'More')+'</button></div>';
// Before a reign starts, what it would cost an AI: the built-in ruler plays it once, and the
// requests the AI would have been sent along that run are counted. Nothing is sent.
const prices=new WeakMap();
function priceOf(spec){
  if(!prices.has(spec)){
    let text='';
    try{
      const {calls,tokens}=reignCost(simulate(crown(spec,{ruler:'caretaker'})));
      text=' A reign here takes up to '+calls+' call'+(calls===1?'':'s')+', about '+(tokens<1000?tokens:Math.round(tokens/1000)+' thousand')+' input tokens.';
    }catch{/* the panel still works without a price */}
    prices.set(spec,text);
  }
  return prices.get(spec);
}
const brain=(ai,price='')=>'<div class="brain'+(ai?' on':'')+'">'+icon('cpu')+'<span>'+(ai?'<strong>'+esc(ai.name?ai.name+(ai.model==='default'?'':' ('+ai.model+')'):ai.model)+'</strong> decides, one call a round.'+esc(price):'<strong>The built-in ruler decides.</strong> Connect an AI and every reign turns out differently.')+'</span><button type="button" class="'+(ai?'secondary':'primary')+'" id="brain">'+(ai?'Change':'Connect an AI')+'</button></div>';
export function throneBind(api,{current,adopt,restart,open}){
  const body=$('dockBody'),each=(sel,f)=>{for(const el of body.querySelectorAll(sel))f(el);};
  // An AI that arrives in the middle of a reign takes over from the next round.
  if($('brain'))$('brain').onclick=()=>api.connect(()=>{const run=current();if(run.spec.realm&&api.settings()){const now=Math.min(Math.floor(api.time()),run.frames.length-1);if(now<run.spec.steps&&run.frames[now].state.people)api.swap(resume(run,now,run.spec),{line:{name:'AI from round '+(now+1)},live:true,play:true});}open();});
  if($('crown')){
    let who='caretaker';each('[data-ruler]',el=>el.onclick=()=>{who=el.dataset.ruler;each('[data-ruler]',o=>o.setAttribute('aria-pressed',String(o===el)));});
    $('crown').onclick=()=>{
      const spec=crown(current().spec,{ruler:who}),live=!!api.settings();goal='';
      restart(live?begin(spec):simulate(spec),rulers[who].name+' rules',{live});api.notify(rulers[who].name+' takes the chair. Write a rule, or whisper an idea.');
    };
    return;
  }
  const book=()=>rulesAt(current().spec,Math.min(current().spec.steps,Math.floor(api.time())+1));
  const setRules=(list,name)=>adopt({rules:list},name);
  const addRule=r=>{const list=book();if(list.includes(r))return;if(list.length>=RULE_LIMIT)return api.notify('A rule book holds up to '+RULE_LIMIT+' rules. Take one out first.');setRules([...list,r],'New rule: '+ruleText(r));};
  const whisper=(x,name)=>{const c=goal&&challengeState(goal,current(),api.time());if(c&&isEvil(x)&&c.left<=0)return api.notify('This challenge allows no more evil ideas.');adopt({whisper:x},name);};
  each('[data-more]',el=>el.onclick=()=>{all=!all;each('.few',x=>x.classList.toggle('all',all));each('[data-more]',x=>x.textContent=all?'Fewer':'More');});
  each('[data-rule]',el=>el.onclick=()=>addRule(el.dataset.rule));
  each('[data-drop]',el=>el.onclick=()=>{const list=book(),r=list[+el.dataset.drop];setRules(list.filter(x=>x!==r),'Without “'+ruleText(r)+'”');});
  each('[data-idea]',el=>el.onclick=()=>whisper(el.dataset.idea,'Idea: '+el.textContent));
  each('[data-goal]',el=>el.onclick=()=>{goal=goal===el.dataset.goal?'':el.dataset.goal;each('[data-goal]',o=>o.setAttribute('aria-pressed',String(o.dataset.goal===goal)));throneUpdate(api,current(),true);});
  each('[data-ruler]',el=>el.onclick=()=>adopt({ruler:el.dataset.ruler},rulers[el.dataset.ruler].name+' takes over'));
  $('ruleForm').onsubmit=e=>{e.preventDefault();const v=$('ruleText').value.trim();if(v)addRule(v);};
  $('ideaForm').onsubmit=e=>{e.preventDefault();const v=$('ideaText').value.trim();if(v)whisper(v,'Idea: '+v.slice(0,40));};
  $('again').onclick=()=>{
    // With a model the same start leads somewhere else. The built-in ruler gets new luck.
    const s=current().spec,live=!!api.settings(),fresh={...s,turns:[],seed:live?s.seed:Math.floor(Math.random()*4294967296),realm:{...s.realm,rules:book()}};
    restart(live?begin(fresh):simulate(fresh),'Another reign',{live});
  };
  $('abdicate').onclick=()=>{const {realm,turns,capacity,...s}=current().spec;goal='';restart(simulate(s),'No ruler');};
}
export function throneUpdate(api,run,quiet=false){
  const speech=$('speech');if(!speech||!run.spec.realm)return;
  const t=Math.min(Math.floor(api.time()),run.frames.length-1),f=run.frames[t],r=f.realm,named=rulers[r.ruler],waiting=api.live()&&api.time()>=run.frames.length-.02;
  $('face').innerHTML=icon(named.icon);$('rulerName').textContent=named.name+' '+named.title;
  $('rulerBy').textContent=waiting?'Thinking about round '+(t+1)+'…':r.vacant?'The chair is empty':t?'Round '+t+' · '+(r.decree?decrees[r.decree].label:'No decree'):'Takes the chair';
  const said=(r.by==='model'&&r.say?'“'+r.say.replace(/^["“]|["”]$/g,'')+'” ':'')+(r.news?.length?r.news.join(' '):r.by==='model'?'':r.say||'');
  speech.textContent=t?said||'…':'Everyone is waiting to hear the first decree.';
  for(const el of $('dockBody').querySelectorAll('[data-gauge]')){const k=el.dataset.gauge,v=Math.round(r[k]);el.querySelector('dd').textContent=k==='lore'?ages[ageOf(r.lore)].replace(' age',''):v+'%';el.querySelector('b').style.width=v+'%';
    el.dataset.tone=k==='trust'?v<30?'bad':v<50?'warn':'good':k==='tension'?v>80?'bad':v>55?'warn':'good':'';}
  const them=neighbor[run.spec.world];
  $('omens').textContent=r.nuclear?'The bombs fell in round '+r.nuclear+'.':r.war?'At war with '+them+(r.bomb||r.rivalBomb?', and '+(r.bomb&&r.rivalBomb?'both sides have':r.bomb?'we have':'they have')+' the bomb.':'.'):r.bomb||r.rivalBomb?(r.bomb&&r.rivalBomb?'Both sides have':r.bomb?named.name+' has':'The neighbors have')+' the bomb.':r.tension>80?'War is close.':r.trust<30?'The streets are restless.':'';
  $('omens').hidden=!$('omens').textContent;
  const g=$('goalState');g.hidden=!goal;
  if(goal){
    const c=challenges[goal],x=challengeState(goal,run,api.time());g.className='tipline'+(x.won?' won':x.won===false?' lost':'');
    g.textContent=x.won?'You did it: '+c.label+'.':x.won===false?'Not this time. Go back to an earlier round and try another way.':c.about+(c.ideas<9?' Evil ideas used: '+x.used+' of '+c.ideas+'.':'');
    if(x.won&&!quiet&&g.dataset.won!==goal){g.dataset.won=goal;api.notify('Challenge won: '+c.label+'!',6000);}
  }
}
export const canRule=governable;

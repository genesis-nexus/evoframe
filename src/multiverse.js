// Many futures of one world. A future starts from any generation of a run, keeps everything
// that happened before it, and goes on with a leader and a luck of its own. A branch is the
// same thing with one change that a person chose. Both are ordinary specs, so any of them can
// be played, saved and shared.
import { advance, begin, simulate, validateSpec } from './engine.js';
import { clamp, goals, packFor, parsePrompt } from './scenario.js';
import { controllerName } from './comparison.js';
import { disasters, isDisaster } from './disasters.js';
import { located } from './environment.js';
import { endingOf } from './realm.js';
import { rulers } from './rulebook.js';

export const COUNT=100;
// A long run costs more to compute, so it gets fewer futures.
export const countFor=spec=>spec.steps<=150?COUNT:spec.steps<=600?40:20;
export const leadersOf=spec=>spec.realm?Object.keys(rulers):goals;
export const leaderName=(id,spec)=>spec.realm?rulers[id].name+' '+rulers[id].title:controllerName(id,spec);
// Lucks are the same for every leader, so leaders are compared under matched conditions.
export const luck=(seed,i)=>(Math.imul(seed^0x9e3779b9,0x85ebca6b)+Math.imul(i+1,0x6c8e9cf5))>>>0;

// A run that shares everything up to generation `at` and then follows another spec.
export function resume(run,at,spec){
  const s=validateSpec(spec),head=begin(s);
  return {...head,frames:at>0?run.frames.slice(0,at+1):head.frames};
}
const answers=run=>{const out={};for(const f of run.frames)if(f.realm?.asked)out[f.t]=f.realm.asked;return out;};
function finish(run,past,stop){while(advance(run,past?.[run.frames.length]??null)&&!stop?.()){/* until the end */}return run;}

// The changes a person can make. `at` is the generation they are looking at. The change
// takes hold in the next one.
export function changed(spec,at,change){
  const next=Math.min(spec.steps,at+1),turns=[...(spec.turns||[])],events=[...spec.events];
  if(change.event){
    const e=change.event;events.push({effect:e.effect,name:e.name,...(e.says?{says:e.says}:{}),...(e.scene?{scene:e.scene,...(e.by?{by:e.by}:{})}:{}),force:e.force??1,at:next,since:next,duration:Math.min(e.duration??disasters[e.effect]?.lasts??1,spec.steps-next+1)});
  }else turns.push({at:next,...change});
  return validateSpec({...spec,events,turns});
}
export function branch(run,at,change,{live=false}={}){
  const now=clamp(Math.floor(at),0,run.frames.length-1),spec=changed(run.spec,now,change),out=resume(run,now,spec);
  return live?out:finish(out);
}
// Takes back everything a person changed after generation `at`.
export function changesOf(run){
  return [...(run.spec.turns||[]).map(x=>({...x})),...run.spec.events.filter(e=>e.since).map(event=>({at:event.at,event}))].sort((a,b)=>a.at-b.at);
}
const pointOf=f=>f.state.people;
export function summarize(run,extra={}){
  const f=run.frames.at(-1),track=Float64Array.from(run.frames,pointOf);
  return {...extra,track,end:f.t,people:f.state.people,stock:f.state.stock,health:f.state.health,ending:endingOf(run)};
}
// Best first: more people, then the longer life, then better stores and health.
const order=(a,b)=>b.people-a.people||b.end-a.end||(b.stock+b.health)-(a.stock+a.health);
// Computes the futures a little at a time. Each step of the generator is one generation, so
// the page can stop between any two of them.
export function* futures(run,at=0,{count=countFor(run.spec)}={}){
  const now=clamp(Math.floor(at),0,run.frames.length-1),spec=run.spec,leaders=leadersOf(spec),lucks=Math.max(1,Math.round(count/leaders.length)),list=[];
  // Changes planned for later rounds belong to the run, and not to its futures.
  const past={...spec,turns:(spec.turns||[]).filter(x=>x.at<=now)};
  if(now<spec.steps&&run.frames[now].state.people>0)for(let i=0;i<lucks;i++)for(const leader of leaders){
    const seed=luck(spec.seed+now,i),turn={at:now+1,seed,...(spec.realm?{ruler:leader}:{goal:leader})},one=resume(run,now,{...past,turns:[...past.turns,turn]});
    while(advance(one))yield {done:list.length,of:lucks*leaders.length,list};
    list.push(summarize(one,{id:list.length,leader,luck:i,seed,at:now}));
    yield {done:list.length,of:lucks*leaders.length,list};
  }
  return {at:now,list,...digest(list,leaders)};
}
export function digest(list,leaders){
  const sorted=[...list].sort(order),mid=xs=>xs[Math.floor((xs.length-1)/2)];
  const groups=leaders.map(leader=>{
    const own=sorted.filter(f=>f.leader===leader);
    return {leader,list:own,low:own.at(-1)?.people??0,middle:mid(own)?.people??0,high:own[0]?.people??0,alive:own.filter(f=>f.people>0).length,typical:mid(own)};
  }).sort((a,b)=>b.middle-a.middle);
  const ends={};for(const f of list)ends[f.ending]=(ends[f.ending]||0)+1;
  return {best:sorted[0],typical:mid(sorted),worst:sorted.at(-1),groups,ends};
}
// Everything at once, for a script or a test.
export function allFutures(run,at=0,options){const g=futures(run,at,options);let r=g.next();while(!r.done)r=g.next();return r.value;}
// Plays one future in full.
export function future(run,f){
  const spec=run.spec,turns=(spec.turns||[]).filter(x=>x.at<=f.at);
  return finish(resume(run,f.at,{...spec,turns:[...turns,{at:f.at+1,seed:f.seed,...(spec.realm?{ruler:f.leader}:{goal:f.leader})}]}));
}
// The last generation that two runs have in common.
export function fork(a,b){
  let t=0;const n=Math.min(a.frames.length,b.frames.length);
  while(t+1<n&&(a.frames[t+1]===b.frames[t+1]||same(a.frames[t+1],b.frames[t+1])))t++;
  return t;
}
const same=(a,b)=>['people','stock','health','build'].every(k=>a.state[k]===b.state[k])&&a.realm?.trust===b.realm?.trust&&a.realm?.tension===b.realm?.tension&&a.events.length===b.events.length;
// An ordinary run becomes a ruled one from its start. A game is 24 to 60 rounds long.
export function crown(spec,{ruler='caretaker',rules=[]}={}){
  const {horizon,...rest}=spec;
  return validateSpec({...rest,steps:clamp(spec.steps,2,60),capacity:spec.capacity??6,events:spec.events.filter(e=>e.at<=60),turns:[],realm:{ruler,rules}});
}

// Links. A world that came from words travels as its words, its place and its changes, and
// anything else as the whole spec. Everything after the # stays in the browser and is never
// sent to a server.
const LINK_LIMIT=12000;
const text=o=>btoa(Array.from(new TextEncoder().encode(JSON.stringify(o)),x=>String.fromCharCode(x)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const data=x=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(x.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
const canon=s=>JSON.stringify(validateSpec(s));
export function toLink(run,at=0){
  if(run.trace||run.lanes)return null;
  const s=run.spec,q=new URLSearchParams(),said=answers(run),e=s.environment;
  if(!s.realm)for(const f of run.frames)if(f.candidates.some(c=>c.kind==='model'))return null;
  // Only what differs from a fresh reading of the words has to travel.
  let base=null;try{base=parsePrompt(s.prompt,{world:s.world});if(e)base=located(base,e);}catch{/* the words alone do not make a world */}
  const own={},extra=s.events.filter(x=>x.since);
  const fits=base&&canon({...base,seed:s.seed,goal:s.goal,events:[...base.events,...extra],...(s.turns?{turns:s.turns}:{}),...(s.realm?{realm:s.realm,steps:s.steps,capacity:s.capacity,events:[...base.events.filter(x=>x.at<=60),...extra]}:{})})===JSON.stringify(s);
  if(fits){
    q.set('p',s.prompt);if(parsePrompt(s.prompt).world!==s.world)q.set('w',s.world);
    if(e)q.set('e',[e.planet,e.location,e.hour,e.season,e.length].join('.'));
    if(s.seed!==base.seed)q.set('s',s.seed);if(s.goal!==base.goal)q.set('g',s.goal);
    if(s.turns)own.t=s.turns;if(extra.length)own.v=extra;if(s.realm)own.r=s.realm;
  }else own.spec=s;
  if(Object.keys(said).length)own.a=said;
  if(Object.keys(own).length)q.set('x',text(own));
  if(at>0)q.set('at',String(Math.floor(at)));
  const out=q.toString();return out.length>LINK_LIMIT?null:out;
}
export function fromLink(hash){
  const q=new URLSearchParams(String(hash).replace(/^#/,'')),own=q.has('x')?data(q.get('x')):{},words=(q.get('p')||'').slice(0,1500).trim();
  if(!words&&!own.spec)return null;
  let s=own.spec;
  if(!s){
    s=parsePrompt(words,q.has('w')?{world:q.get('w')}:{});
    if(q.has('e')){const [planet,location,hour,season,length]=q.get('e').split('.');s=located(s,{planet,location,hour:+hour,season:+season,length:+length});}else s=located(s);
    if(q.has('s'))s.seed=Number(q.get('s'));if(q.has('g'))s.goal=q.get('g');
    if(own.r)s=crown(s,own.r);
    if(own.v)s.events=[...s.events,...own.v];if(own.t)s.turns=own.t;
  }
  return {run:simulate(validateSpec(s),own.a&&typeof own.a==='object'?own.a:{}),at:Math.max(0,Number(q.get('at'))||0)};
}
// A short name for a change, for the branch list and the timeline.
export function changeName(change,spec){
  const k=packFor(spec);
  if(change.event)return change.event.name;
  if(change.whisper!==undefined)return 'An idea';
  if(change.rules)return 'New rules';
  if(change.ruler)return rulers[change.ruler].name+' takes over';
  if(change.goal)return controllerName(change.goal,spec);
  if(change.plan)return change.plan.map(x=>Math.round(x*100)).join('/')+' '+k.actions.map(a=>a.split(' ')[0].toLowerCase()).join('/');
  return 'Other luck';
}
// What an event that somebody wrote does to the world, going by its words.
const guesses=[['wildfire',/\b(?:wildfire|fire|burn\w*|blaze|ablaze|flames?)\b/],['flood',/\b(?:flood\w*|wave|drown\w*)\b/],['storm',/\b(?:storm|thunder|lightning)\b/],['meteor',/\b(?:meteor\w*|asteroid|comet)\b/],['earthquake',/\b(?:quake|earthquake|tremor)\b/],
  ['shortage',/\b(?:raid\w*|pirates?|bandits?|thie\w+|steal\w*|stole\w*|rob\w*|attack\w*|invad\w*|army|soldiers?|plague|sick\w*|strikes?|riot\w*|protest\w*|broke\w*|collaps\w*|sink\w*|sank|sunk\w*|wolf|wolves|monsters?|dragons?|rats?|poison\w*|curse\w*|loses?|lost|hungry|starv\w*)\b/],
  ['boom',/\b(?:arriv\w*|settlers?|newcomers?|famil\w+|migrants?|born|bab(?:y|ies)|wedding|marr\w+|move in)\b/]];
// Fire set by people harms their stores, while a fire that nobody set is a wildfire.
export function guessEffect(words,may){const q=words.toLowerCase(),hit=(/\b(?:raid|attack|pirate|bandit|riot)/.test(q)?guesses.slice(5):guesses).find(([id,re])=>may.includes(id)&&re.test(q));return hit?.[0]||(may.includes('aid')?'aid':may[0]);}
export const happenings=[{effect:'aid',name:'Relief arrives'},{effect:'boom',name:'New arrivals'},{effect:'shortage',name:'Shortage',force:1.3}];
export const strikes=isDisaster;

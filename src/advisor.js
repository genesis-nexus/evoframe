// A long run asks a model for advice only at moments that matter, and the evolutionary
// search stays in charge. At the start, when an event begins, in a crisis, and when the
// search has stalled, the run stops for a decision point. A point whose situation matches
// an earlier one reuses that advice without a call. Once the budget is spent the search
// carries on alone. The advice joins the search as one more candidate in each generation
// of its window, as in assist mode, and wins only when it scores best.
//
// The run is replayed from its ordered list of advice, so the same spec and advice always
// give the same run. A checkpoint is the spec and the advice so far, and a resumed run makes
// no call for a point it has already answered.
import { advance, begin, surprises } from './engine.js';
import { decision } from './scenario.js';
import { atTime } from './environment.js';

export const ADVICE_VERSION='evoframe/advice-1';
// For a run of 1600 generations, about two hours at normal speed, the defaults allow one
// decision point every 40 generations and at most 24 calls.
export const advisorDefaults={budget:24,gap:40,hold:20,stall:30};
const limits={budget:[0,500],gap:[5,1000],hold:[1,500],stall:[10,1000]};
export function advisorPolicy(input={}){
  const out={};
  for(const [key,[min,max]] of Object.entries(limits)){
    const v=input[key]??advisorDefaults[key];
    if(!Number.isInteger(v)||v<min||v>max)throw Error('Use a whole number from '+min+' to '+max+' for the advisor '+key+'.');
    out[key]=v;
  }
  return out;
}
const band=v=>Math.min(4,Math.max(0,Math.floor(v/20)));
const recent=(run,n)=>run.frames[Math.max(0,run.frames.length-1-n)];
// What a decision depends on, coarsely: levels in bands of 20 points, the population trend,
// the events under way or about to start, and the season. Similar moments share a key.
export function situation(run,t){
  const s=run.spec,st=run.frames.at(-1).state,back=recent(run,10).state.people;
  const trend=st.people>back*1.05?'up':st.people<back*.95?'down':'flat';
  const near=[...s.events,...surprises(s)].filter(e=>e.at<=t+3&&t<e.at+e.duration).map(e=>e.effect);
  const season=s.environment?atTime(s.environment,t).season:0;
  return [s.world,s.goal,band(st.stock),band(st.health),trend,[...new Set(near)].sort().join('+')||'calm',season].join('|');
}
// Why turn t deserves a decision, or null. The gap keeps points apart. An event or a crisis
// may come after half the gap.
export function moment(run,t,policy,last){
  if(last===null)return 'start';
  const s=run.spec,since=t-last,st=run.frames.at(-1).state;
  if(since<Math.ceil(policy.gap/2))return null;
  if([...s.events,...surprises(s)].some(e=>e.at===t))return 'event';
  if(st.stock<30||st.health<30||st.people<recent(run,10).state.people*.85)return 'crisis';
  if(since<policy.gap||run.frames.length<=policy.stall)return null;
  // A stall: the winning split has hardly moved and the population has not grown.
  const from=recent(run,policy.stall),genes=from.candidates[0]?.genes;
  const moved=genes?Math.max(...run.frames.slice(-policy.stall).map(f=>f.candidates[0].genes.reduce((a,g,i)=>a+Math.abs(g-genes[i]),0))):1;
  return moved<.15&&st.people<=from.state.people*1.02?'stall':null;
}
// What a model sees at a decision point. It is short on purpose: every call pays for it.
export function briefing(run,point,policy){
  const s=run.spec,last=run.frames.at(-1),t=point.t,ahead=t+policy.hold;
  const window=run.frames.slice(-Math.min(policy.gap,run.frames.length));
  const range=key=>{const v=window.map(f=>f.state[key]);return [Math.round(Math.min(...v)),Math.round(Math.max(...v))];};
  return {turn:t,of:s.steps,reason:point.reason,world:s.world,goal:s.goal,
    ...(s.environment?{season:atTime(s.environment,t).seasonName}:{}),
    state:Object.fromEntries(Object.entries(last.state).filter(([k])=>k!=='build'&&(k!=='backlog'||s.world==='office')).map(([k,v])=>[k,Math.round(v*10)/10])),
    recent:{people:range('people'),stock:range('stock'),health:range('health')},
    searchSplit:last.candidates[0]?.genes.map(g=>Math.round(g*100)),
    events:[...s.events,...surprises(s).filter(e=>e.at<=t)].filter(e=>e.at<ahead&&t<e.at+e.duration)
      .map(e=>[e.at,e.name,e.effect,e.duration,e.force]).slice(0,8),
    ...(s.surprises?{surprises:s.surprises}:{}),window:[t,Math.min(s.steps,ahead-1)]};
}
// Replays the run with the advice so far. At each decision point it reuses advice from an
// earlier point with the same situation, then saved advice from options.memory, then the next
// entry of the advice list. With none of those and calls left it stops and returns the point
// as pending. Each advice entry is a split or {weights, activity}. The same spec, policy,
// memory and advice always give the same run.
export function longRun(input,advice=[],options={}){
  const policy=advisorPolicy(options);
  if(!Array.isArray(advice))throw Error('Advice must be a list.');
  const memory=options.memory instanceof Map?options.memory:adviceMemory(options.memory);
  const run=begin(input),s=run.spec,seen=new Map(),points=[];
  // Calls are spread over the run, with a sixth of the budget free to spend early, so a
  // crisis late in the run can still get advice.
  const paced=t=>Math.ceil(policy.budget*t/s.steps)+Math.ceil(policy.budget/6);
  let calls=0,remembered=0,reused=0,skipped=0,current=null,from=0,until=0,last=null;
  for(let t=1;t<=s.steps&&run.frames.at(-1).state.people;t++){
    const reason=moment(run,t,policy,last);
    if(reason){
      const key=situation(run,t);
      let chosen=null,source='skipped';
      if(options.reuse!==false&&seen.has(key)){chosen=seen.get(key);source='reused';reused++;}
      else if(options.reuse!==false&&memory.has(key)){chosen=memory.get(key);source='memory';remembered++;}
      else if(calls<policy.budget&&calls<paced(t)){
        if(calls>=advice.length){
          const pending={t,reason,situation:key};
          return {run,pending:{...pending,briefing:briefing(run,pending,policy)},points,policy,
            stats:{calls,remembered,reused,skipped,...tally(run)}};
        }
        const entry=advice[calls++];
        chosen=decision(Array.isArray(entry)?entry:{weights:entry?.weights,...(entry?.activity!==undefined?{activity:entry.activity}:{})});
        source='model';
      }else skipped++;
      if(chosen)seen.set(key,chosen);
      points.push({at:t,reason,situation:key,source,...(chosen?{weights:chosen.weights||chosen}:{})});
      last=t;
      if(chosen){current=chosen;from=t;until=t+policy.hold;}
    }
    // The activity belongs to the first turn of the window.
    advance(run,current&&t<until?(t===from?current:current.weights||current):null);
  }
  if(calls<advice.length)throw Error('There is more advice than decision points in this run.');
  return {run,pending:null,points,policy,stats:{calls,remembered,reused,skipped,...tally(run)}};
}
function tally(run){
  const offered=run.frames.filter(f=>f.candidates.some(v=>v.kind==='model')).length;
  return {offered,selected:run.frames.filter(f=>f.candidates[0]?.kind==='model').length};
}
// Answers saved by situation let a later run skip calls for moments it has seen before.
export function adviceMemory(entries=[]){
  const map=new Map();
  if(!Array.isArray(entries))return map;
  for(const e of entries.slice(-2000)){
    if(!Array.isArray(e)||typeof e[0]!=='string'||e[0].length>400)continue;
    try{map.set(e[0],decision(e[1]));}catch{/* a bad entry is skipped and asked again */}
  }
  return map;
}
export function rememberAdvice(map,result){
  // Only advice from a model is worth keeping. A reused point already has its source here.
  let k=0;
  for(const p of result.points)if(p.source==='model'){map.set(p.situation,p.weights);k++;}
  return k;
}

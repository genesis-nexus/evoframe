import { packFor, decision, validateSpec } from './scenario.js';
import { advance, begin, conditions, extended, simulate } from './engine.js';
import { located } from './environment.js';
import { suggest } from './model.js';

export const controllers={
  growth:'Growth first',resilience:'Resilience first',reserves:'Reserves first',balanced:'Balanced',
  fixed:'Fixed allocation',model:'AI model'
};
export const letters=['A','B','C'];
export function controllerName(id,spec){
  if(id==='growth'&&spec.world==='office')return 'Hiring first';
  if(id==='resilience')return packFor(spec).health+' first';
  if(id==='reserves')return packFor(spec).stock+' first';
  return controllers[id];
}
function validateLanes(items){
  if(!Array.isArray(items)||items.length<2||items.length>3)throw Error('Choose two or three strategies.');
  for(const v of items){
    if(!v||typeof v.controller!=='string'||!Object.hasOwn(controllers,v.controller))throw Error('Unknown controller.');
  }
}
function lane(spec,item) {
  const {controller}=item;
  const name=controller==='model'?String(item.name||'Model').slice(0,55):controllerName(controller,spec);
  if(controller!=='fixed'&&controller!=='model')return {...simulate({...spec,goal:controller}),controller,name};
  const r=begin(spec),decisions={};
  let weights=[1,1,1];
  for(let t=1;t<=spec.steps&&r.frames.at(-1).state.people;t++){
    let origin='fixed';
    if(controller==='model'){
      if(!item.decisions||!item.decisions[1])throw Error('A recorded model decision is missing.');
      if(Object.hasOwn(item.decisions,t)){
        weights=decision(item.decisions[t]);decisions[t]=weights;origin='model';
      }else origin='held';
    }
    advance(r,origin==='held'&&weights.weights?weights.weights:weights,origin);
  }
  return {...r,controller,name,decisions};
}
export function compare(input,items=[{controller:'growth'},{controller:'resilience'}]){
  validateLanes(items);
  // Each lane has its own strategy from start to end, so changes made along the way and a
  // ruler stay out of a comparison.
  const {turns,realm,...plain}=validateSpec(located(input)),spec=plain;
  const lanes=items.map(v=>lane(spec,v));
  // A collapsed branch stays visible at zero while the other branches continue.
  const longest=lanes.reduce((a,b)=>a.frames.length>=b.frames.length?a:b);
  const format=spec.horizon?'evoframe/comparison-4':spec.capacity?'evoframe/comparison-3':extended(spec)?'evoframe/comparison-2':'evoframe/comparison-1';
  return {format,spec,lanes,frames:longest.frames};
}
export function laneFrame(lane,t){
  return lane.frames[Math.min(Math.floor(t),lane.frames.length-1)];
}
export function compareStory(result,t) {
  const {spec,lanes}=result,k=packFor(spec);
  const f=lanes.map(l=>laneFrame(l,t));
  const unit=({office:'employees',orbit:'crew members',wild:'deer'})[spec.world]||k.people.toLowerCase();
  if(t<1)return 'Same starting conditions · '+spec.people+' '+unit+' · '+Math.round(spec.stock)+'% '+k.stock.toLowerCase();
  const now=Math.floor(t),event=spec.activities?.find(e=>e.at===now)||(spec.surprises?conditions(spec,now).events:spec.events).find(e=>e.at===now);
  const sorted=f.map(({state},i)=>({i,...state})).sort((a,b)=>b.people-a.people);
  const a=sorted[0],b=sorted.at(-1);
  const delta=a.people-b.people;
  const singular=({villagers:'villager',employees:'employee','crew members':'crew member',residents:'resident',deer:'deer'})[unit]||unit;
  let text=delta?letters[a.i]+' has '+delta+' more '+(delta===1?singular:unit)+' than '+letters[b.i]:'All strategies have '+a.people+' '+(a.people===1?singular:unit);
  const care=Math.round(a.health)-Math.round(b.health);
  if(care!==0)text+=' · '+k.health+' '+(care>0?'+':'−')+Math.abs(care)+' pts'+(!delta?' in A vs '+letters[b.i]:'');
  return (event?event.name+' · ':'')+text;
}
// Controllers share the same parsed brief, initial state, weather and event schedule.
// Provider credentials are deliberately kept outside both run and recipe objects.
export async function planComparison(input,items,{signal,progress=()=>{},request=suggest}={}){
  validateLanes(items);
  const spec=validateSpec(located(input));
  const sources=items.filter(o=>o.controller==='model');
  for(const o of sources)if(!Number.isInteger(o.budget)||o.budget<1||o.budget>120||!o.settings?.model?.trim())throw Error('Specify a model and call budget.');
  let count=0;
  const max=sources.reduce((n,o)=>n+Math.min(spec.steps,o.budget),0);
  const group=new AbortController();
  const abort=()=>group.abort();
  signal?.throwIfAborted();
  signal?.addEventListener('abort',abort,{once:true});
  async function decisionsFor(o,i){
    if(o.controller!=='model')return {controller:o.controller};
    const r=begin(spec),moves={},n=Math.min(o.budget,spec.steps);
    const points=new Set(Array.from({length:n},(_,idx)=>1+Math.floor(idx*spec.steps/n)));
    let weights;
    for(let t=1;t<=spec.steps&&r.frames.at(-1).state.people;t++){
      group.signal.throwIfAborted();
      if(points.has(t)){
        progress({count,max,lane:letters[i],t});
        weights=decision(await request(r,o.settings,group.signal));
        group.signal.throwIfAborted();moves[t]=weights;count++;
        progress({count,max,lane:letters[i],t});
      }
      advance(r,points.has(t)?weights:weights.weights||weights,points.has(t)?'model':'held');
    }
    return {controller:'model',name:o.settings.model,decisions:moves};
  }
  try{
    return compare(spec,await Promise.all(items.map(decisionsFor)));
  }catch(err){
    group.abort();
    throw err;
  }finally{signal?.removeEventListener('abort',abort);}
}

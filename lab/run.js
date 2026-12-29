import { compare } from '../src/comparison.js';
import { begin,recipe } from '../src/engine.js';
import { randomFrom } from '../src/scenario.js';
import { quarter,observe,decide,choiceFor } from './quarter.js';
import { flags,signal,available,baseline,pick,keys,verify,rubric } from './signals.js';

export function checkTable(table){
  if(!table||table.rubric!==rubric||typeof table.model?.name!=='string')throw Error('Wrong decision table.');
  for(const k of keys){
    verify({type:'choice',...table.scores?.[k]},available(k));
    verify({type:'choice',...table.reversed?.[k]},available(k));
  }
  return table;
}

function* sequence({mode='guarded',worldSeed=42,drawSeed=1,edits={}}={}){
  if(!['sample','guarded','top','rules','uniform'].includes(mode))throw Error('Invalid mode.');
  if(!Number.isSafeInteger(drawSeed)||drawSeed<0||drawSeed>4294967295)throw Error('Invalid decision seed.');
  const run=begin(quarter(worldSeed)),rng=randomFrom(drawSeed),steps=[];
  while(run.frames.length<=run.spec.steps&&run.frames.at(-1).state.people){
    const o=observe(run),k=signal(o);
    const u=rng(), options=available(k);
    const situation=flags(k);
    const guard=mode==='guarded'&&Boolean(situation.strain||situation.cash);
    let suggested;
    if(mode==='rules'||guard)suggested=baseline(k);
    else if(mode==='uniform')suggested=options[Math.floor(u*options.length)];
    else{
      const score=yield k;
      const row=verify({type:'choice',...score},options);
      suggested=mode==='top'?row.choice:pick(row,u);
    }
    const chosen=Object.hasOwn(edits,o.week)?edits[o.week]:suggested;
    if(!options.includes(chosen))throw Error('Unavailable choice at week '+o.week+'.');
    const a=decide(run,chosen);
    steps.push({week:o.week,signal:k,choice:chosen,suggested,guard,edited:chosen!==suggested,weights:a.weights,draw:u});
  }
  return {run,steps};
}
// The desktop runner and the offline player drive the same decision loop.
// A score is requested only after observing the outcome of the previous week.
export function simulateOffice(table,options){
  const sim=sequence(options);
  let next=sim.next();
  while(!next.done)next=sim.next(table.scores[next.value]);
  return next.value;
}
export async function liveOffice(score,options){
  const cache=new Map(),sim=sequence(options);
  let next=sim.next();
  while(!next.done){
    const key=next.value;
    if(!cache.has(key))cache.set(key,await score(key));
    next=sim.next(cache.get(key));
  }
  return {...next.value,cache};
}
export function asRecipe(result,label='Decision lab'){
  const decisions=Object.fromEntries(result.steps.map(s=>[s.week,choiceFor(s.choice,s.weights)]));
  return recipe(compare(result.run.spec,[{controller:'model',name:label,decisions},{controller:'balanced'}]),true);
}
export function compareSample(table,n=1000){
  return ['guarded','sample','top','rules','uniform'].map(mode=>{
    const summary=[],fixed=new Set(),fixedEndings=new Set();
    for(let i=1;i<=n;i++){
      const drawSeed=(Math.imul(i,2654435761)^0x783c98d3)>>>0;
      const {run}=simulateOffice(table,{mode,worldSeed:i,drawSeed});
      summary.push(run.frames.at(-1).state);
      const sample=simulateOffice(table,{mode,worldSeed:42,drawSeed});
      fixed.add(sample.steps.map(x=>x.choice).join('.'));
      const {people,stock,health,backlog}=sample.run.frames.at(-1).state;
      fixedEndings.add(JSON.stringify([people,stock,health,backlog]));
    }
    function median(field){
      const vals=summary.map(s=>s[field]).sort((a,b)=>a-b);
      return (vals[Math.floor((n-1)/2)]+vals[Math.floor(n/2)])/2;
    }
    return {mode,n,uniquePaths:fixed.size,uniqueEndings:fixedEndings.size,
      people:median('people'),stock:median('stock'),health:median('health'),backlog:median('backlog')};
  });
}

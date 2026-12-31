import { restoreDirections } from './director.js';
import { compare } from './comparison.js';
import { simulate, VERSION } from './engine.js';
const cleanId=v=>String(v??'').slice(0,100);
function rowsFrom(source) {
  const txt=source.trim();
  if(!txt||txt.length>10000000)throw Error('Choose a nonempty file under 10 MB.');
  try{return JSON.parse(txt);}
  catch{
    try{return txt.split(/\r?\n/).filter(line=>line.trim()).map(line=>JSON.parse(line));}
    catch{throw Error('Expected a JSON run or a JSONL OpenEvolve trace.');}
  }
}
export function importRun(source,metric) {
  const data=rowsFrom(source);
  if(['evoframe/comparison-1','evoframe/comparison-2','evoframe/comparison-3','evoframe/comparison-4'].includes(data?.format))return restoreDirections(compare(data.spec,data.lanes),data.direction);
  if([VERSION,'evoframe/2','evoframe/3','evoframe/4','evoframe/5','evoframe/6'].includes(data?.format))return restoreDirections(simulate(data.spec,data.proposals),data.direction);
  const rows=Array.isArray(data)?data:data?.format==='evoframe/trace-1'?data.trace:data?.traces||(data?.child_id?[data]:null);
  if(!Array.isArray(rows)||!rows.length||rows.length>10000)throw Error('Expected 1–10,000 OpenEvolve traces.');
  // Whitelist only lineage and finite numeric observations. Never keep prompts, code or artifacts.
  const trace=rows.map((e,i)=>{
    if(!e||!cleanId(e.child_id)||typeof e.child_metrics!=='object'||!e.child_metrics)throw Error('Missing child metrics or ID at record '+(i+1)+'.');
    const metrics=obj=>Object.fromEntries(Object.entries(obj||{}).filter(([k,v])=>k.length<=100&&Number.isFinite(v)).slice(0,100));
    return {iteration:Number.isSafeInteger(e.iteration)?e.iteration:i+1,child_id:cleanId(e.child_id),parent_id:cleanId(e.parent_id),
      island_id:Number.isSafeInteger(e.island_id)?e.island_id:0,child_metrics:metrics(e.child_metrics),parent_metrics:metrics(e.parent_metrics)};
  }).sort((a,b)=>a.iteration-b.iteration);
  const keys=Object.keys(trace[0].child_metrics).filter(k=>trace.every(x=>Object.hasOwn(x.child_metrics,k)));
  const key=metric??data.metric??['combined_score','fitness','score','accuracy'].find(k=>keys.includes(k))??keys[0];
  if(!keys.includes(key)) throw Error('Choose a trace with a shared numeric child metric.');
  const fmt=x=>String(+x.toPrecision(5));
  let min=Infinity,max=-Infinity;
  for(const e of trace){min=Math.min(min,e.child_metrics[key]);max=Math.max(max,e.child_metrics[key]);}
  let best=-Infinity;
  const frames=trace.map((e,t)=>{
    const score=e.child_metrics[key],parent=e.parent_metrics[key];
    best=Math.max(best,score);
    const delta=Number.isFinite(parent)?score-parent:null;
    const norm=max===min?.5:(score/2-min/2)/(max/2-min/2);
    const story='Iteration '+e.iteration+' · '+e.child_id.slice(0,9)+' scored '+fmt(score)+(Number.isFinite(delta)?' ('+(delta>0?'+':'')+fmt(delta)+' vs. parent)':'')+'.';
    return {t,story,state:{people:score,stock:best,health:e.island_id,build:0},norm,events:[],candidates:[],entry:e};
  });
  return {format:'evoframe/trace-1',spec:{world:'trace',title:'OpenEvolve',prompt:'Recorded observations · '+key,steps:trace.length-1,seed:1},metric:key,keys,trace,frames};
}

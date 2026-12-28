import { incidentEffects } from './activities.js';
import { stageFrame, recordDirections } from './director.js';
import { atTime } from './environment.js';
import { packs, packFor, clamp, parsePrompt, policy, decision, randomFrom, validateSpec } from './scenario.js';
export { packs, parsePrompt, validateSpec };
export const VERSION='evoframe/1';
const round=x=>Math.round(x*100)/100;
const effort=g=>g.map(x=>Math.sqrt(x*3));
const weights={balanced:[.38,.30,.32],growth:[.68,.16,.16],resilience:[.21,.19,.60],reserves:[.2,.6,.2]};

// Candidates see identical exogenous shocks. The evaluator never consults a language model.
export function conditions(s,t){
  let rng=randomFrom(s.seed^Math.imul(65537,t));
  const events=s.events.filter(e=>e.at<=t&&t<e.at+e.duration);
  let fx={storm:0,shortage:0,aid:0,stress:0,boom:0,freeze:0};
  for(let e of events)fx[e.effect]=Math.min(3,fx[e.effect]+e.force);
  const shift=s.environment?atTime(s.environment,t).shift:0;
  const climate=round((rng()-.5)*9 + Math.sin(t*1.25)*2+shift);
  const incidents=incidentEffects(s,t);
  if(incidents.outage)fx.shortage=Math.max(1,fx.shortage);
  return {...fx,...incidents,events,climate,rounding:rng()};
}
export function project(s,b,genes,c) {
  const [supply,care,grow]=effort(genes);
  const density=b.people/s.people, load=Math.min(2,density**.55);
  const p=s.pressure;
  const strain=(100-b.health)/100;
  let food,health,growth;
  switch(s.world) {
    case 'city': {
      const [output,service,expansion]=s.design.rates;
      food=23*supply*output-12*load*p-7*grow-5*strain;
      health=19*care*service-7*p-6*grow-4*load;
      growth=.086*grow*expansion-.025-.06*strain;
      break;
    }
    case 'office': {
      const backlog=Math.max(0, b.backlog+15*p+c.stress*12-c.climate-16*supply*(1.24-strain*.7)*load);
      food=29*supply*(1.25-strain*.65)-18*load-6*grow-2*p;
      health=16*care-6*p-7*genes[0]*3-3*grow-Math.min(11,backlog/6);
      growth=.083*grow-.038-.08*strain;
      // These are illustrative costs of explicitly scheduled incidents only.
      if(c.party){food-=4;health+=8;}
      if(c.dispute)health-=12;
      if(c.expand)food-=8;
      b={...b,backlog:round(backlog+(c.outage?8:0))};
      break;
    }
    case 'orbit':
      food=25*supply-12*load*p-8*grow-6*strain;
      health=19*care-11*p-5*grow-2*load;
      growth=.075*grow-.021-.075*strain;
      break;
    case 'wild':
      food=15*care+9*supply-13*load*p-6*grow-3*strain;
      health=17*care-7*load*p-7*supply-3*grow;
      growth=.13*grow-.04-.09*strain;
      break;
    default:
      food=25*supply*(1.13-.48*strain)-13*load*p-7*grow;
      health=17*care-7*p-5*grow-3*load;
      growth=.096*grow-.026-.075*strain;
  }
  const shield=clamp(b.health/160+care*.2,0,.85);
  food+=c.climate-21*c.shortage-16*c.storm*(1-shield)+20*c.aid-5*c.boom;
  health+=.5*c.climate-27*c.storm*(1-shield)-11*c.stress+5*c.aid;
  const stock=c.bankrupt?0:round(clamp(b.stock+food));
  const vitality=round(clamp(b.health+health-Math.max(0,30-stock)*.39));
  growth+=.12*c.boom-.052*c.storm*(1-shield)-.022*c.stress-Math.max(0,38-stock)*.004-Math.max(0,40-vitality)*.003;
  if(c.freeze) growth=Math.min(0,growth);
  // Common seeded stochastic rounding prevents populations of one from becoming immortal.
  const projected=clamp(Math.floor(b.people*(1+growth)+c.rounding),0,1e7);
  const people=b.people===0||c.bankrupt?0:c.resignation?Math.min(b.people-1,projected):projected;
  const change=(people-b.people)/Math.max(1,b.people);
  const next={people,stock,health:vitality,backlog:b.backlog,build:round(clamp(b.build+(c.expand?2:0)+
    (c.freeze?.23:.58*grow)*Math.min(1,stock/42,vitality/46)-c.storm*.5*(1-shield),0,25))};
  // Score realized changes on comparable scales, with a nonlinear penalty for collapsing stocks.
  const [a,d,e]=weights[s.goal];
  const score=round(50+a*change*280+d*(stock-b.stock)+e*(vitality-b.health)
    -Math.max(0,34-stock)*.85-Math.max(0,36-vitality)*.8-(next.backlog||0)*.12
    +Math.min(1,genes[2]*3)*1.4-(people===0?100:0));
  return {state:next,score};
}
function describe(s,last,winner,c,t){
  const b=winner.state,k=packFor(s),delta=b.people-last.people;
  const activity=k.actions[winner.genes.indexOf(Math.max(...winner.genes))];
  const change=delta===0?'holds at '+b.people:(delta>0?'grows to ':'falls to ')+b.people;
  const label={island:'The village',office:'The team',wild:'The herd',orbit:'The crew',city:'The population'}[s.world];
  if(!b.people)return 'The population has fallen to zero. The run ends here.';
  const start=c.events.find(e=>e.at===t);
  if(start){
    const trend=Math.round(b.stock)===Math.round(last.stock)?'holds at':b.stock>last.stock?'rises to':'falls to';
    if(s.world==='island'&&start.effect==='storm')return 'A storm hits. Food '+trend+' '+Math.round(b.stock)+'% as villagers prioritize '+activity.toLowerCase()+'.';
    if(s.world==='island'&&start.effect==='aid')return 'A relief ship arrives. Food '+trend+' '+Math.round(b.stock)+'%.';
    return start.name+' · '+k.stock+' '+trend+' '+Math.round(b.stock)+'%. '+label+' favors '+activity.toLowerCase()+'.';
  }
  if(t===s.steps)return label+' ends at '+b.people+' with '+Math.round(b.health)+'% '+k.health.toLowerCase()+'.';
  if(c.freeze)return 'Growth is frozen. '+k.health+' stands at '+Math.round(b.health)+'%.';
  if(Math.floor(b.build/2)>Math.floor(last.build/2)){
    const names={city:'A new block opens',office:'Another workstation opens',island:'A new cottage opens',wild:'A new grove takes root',orbit:'A new habitat comes online'};
    if(s.world==='island'&&delta<0)return 'A cottage opens, but the village loses '+(-delta)+' '+(delta===-1?'resident.':'residents.');
    return names[s.world]+'. '+label+' '+change+'.';
  }
  if(b.stock<35)return k.stock+' runs low. '+label+' '+change+'.';
  if(c.climate<-3)return 'A difficult '+k.unit.toLowerCase()+' puts '+k.stock.toLowerCase()+' at '+Math.round(b.stock)+'%. '+label+' '+change+'.';
  if(t%3===1)return label+' prioritizes '+activity.toLowerCase()+' and '+change+'.';
  const metric=t%3===0?'health':'stock';
  const level=b[metric]>last[metric]?'climbs to':b[metric]===last[metric]?'holds at':'slips to';
  return label+' '+change+'. '+k[metric]+' '+level+' '+Math.round(b[metric])+'%.';
}
export function begin(input) {
  const s=validateSpec(input),k=packFor(s);
  const subject={wild:'deer',orbit:'crew members',office:'employees'}[s.world]??k.people.toLowerCase();
  return {format:s.activities?.length?'evoframe/3':s.environment?'evoframe/2':VERSION,spec:s,frames:[{t:0,state:{people:s.people,stock:s.stock,health:s.health,build:0,backlog:0},
    story:s.people+' '+subject+' start with '+k.stock.toLowerCase()+' at '+Math.round(s.stock)+'%.',
    events:[],candidates:[],archive:{},climate:0}]};
}
function niche(g) { return g.map(x=>Math.min(3,Math.floor(x*4))).join('-'); }
export function advance(run,proposal=null,direct=null) {
  const s=run.spec, prev=run.frames.at(-1), t=prev.t+1;
  if(t>s.steps||prev.state.people===0)return null;
  const c=conditions(s,t), rng=randomFrom(s.seed^Math.imul(t,982451653));
  const candidates=[],archive={...prev.archive};
  function evaluate(genes,kind,parents=[]){
    const input=decision(genes),g=input.weights||input;
    const {state,score}=project(s,prev.state,g,c);
    const obj={id:t+'.'+(candidates.length+1),genes:g,kind,parents,score,state,...(input.activity?{activity:input.activity}:{})};
    candidates.push(obj);
  }
  if(direct){
    // A fixed controller or a model owns the decision in this branch.
    evaluate(proposal,direct,prev.candidates.slice(0,1).map(x=>x.id));
  }else{
    if(proposal)evaluate(proposal,'model',prev.candidates.slice(0,1).map(x=>x.id));
    if(t===1){
      for(const g of s.policies)evaluate(g,'scenario');
      for(const g of [[1,1,1],[6,2,2],[2,6,2],[2,2,6]])evaluate(g,'founder');
    }else{
      const [elite,second=elite]=prev.candidates, pool=Object.values(archive);
      evaluate(elite.genes,'retained',[elite.id]);
      const visitor=pool[Math.floor(rng()*pool.length)];
      evaluate(visitor.genes,'archive',[visitor.id]);
      evaluate(elite.genes.map((x,i)=>(x+second.genes[i])/2),'crossover',[elite.id,second.id]);
    }
    while(candidates.length<12){
      const parent=prev.candidates[Math.floor(rng()*4)];
      if(!parent||candidates.length===11)evaluate([rng(),rng(),rng()],'exploration');
      else evaluate(parent.genes.map(x=>Math.max(.015,x+(rng()-.5)*.38)),'mutation',[parent.id]);
    }
  }
  candidates.sort((a,b)=>b.score-a.score);
  for(const v of candidates){
    const bin=niche(v.genes);
    if(!archive[bin]||archive[bin].score<v.score)archive[bin]={id:v.id,genes:v.genes,score:v.score};
  }
  const chosen=candidates[0], frame={t,state:chosen.state,events:c.events,climate:c.climate,
    story:describe(s,prev.state,chosen,c,t),candidates,archive};
  stageFrame(s,prev,frame);
  run.frames.push(frame);
  return frame;
}
export function simulate(input,proposals={}) {
  const run=begin(input);
  while(advance(run,proposals[run.frames.length])){ /* one decision per generation */ }
  return run;
}
// Old compact recipes still round-trip. Every saved movie includes its direction track.
export function recipe(run,record=false){
  const core=compactRecipe(run);
  if(!run.trace&&(record||run.recorded||run.spec.activities||(run.lanes||[run]).some(r=>r.frames.some(f=>f.candidates.some(c=>c.activity))))){
    core.direction=recordDirections(run);
  }
  return core;
}
function compactRecipe(run){
  if(run.lanes)return {format:run.format,spec:run.spec,lanes:run.lanes.map(l=>({
    controller:l.controller,...(l.controller==='model'?{name:l.name,decisions:l.decisions}:{})
  }))};
  if(run.trace)return {format:'evoframe/trace-1',trace:run.trace,metric:run.metric};
  const proposals={};
  for(const frame of run.frames){
    const p=frame.candidates.find(v=>v.kind==='model');
    if(p)proposals[frame.t]=p.activity?{weights:p.genes,activity:p.activity}:p.genes;
  }
  return {format:run.format,spec:run.spec,proposals};
}

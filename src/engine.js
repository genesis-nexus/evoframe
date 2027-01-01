import { incidentEffects } from './activities.js';
import { stageFrame, recordDirections } from './director.js';
import { atTime } from './environment.js';
import { damage, disasters, draw, headline, isDisaster, over } from './disasters.js';
import { chronicle, founding, govern, leadAt, seedAt, verdict } from './realm.js';
import { packs, packFor, clamp, parsePrompt, policy, decision, randomFrom, validateSpec } from './scenario.js';
export { packs, parsePrompt, validateSpec };
export const VERSION='evoframe/1';
// Runs with disasters or scheduled activities need a player that knows their rules.
export const hasDisasters=s=>!!s.surprises||s.events.some(e=>isDisaster(e.effect));
export const extended=s=>hasDisasters(s)||!!s.activities?.length;
// A ceiling on population came with long runs. Older players would ignore it, so it has a format of its own.
// A planning horizon changes which candidate wins, so its recordings need a player that knows it. A long run
// with a horizon uses the later format, because every player that reads it knows both.
// Changes along the way, ruled worlds and events that were added later came last.
const branched=s=>!!s.turns?.length||!!s.realm||s.events.some(e=>e.since);
export const formatOf=s=>branched(s)?'evoframe/6':s.horizon?'evoframe/5':s.capacity?'evoframe/4':extended(s)?'evoframe/3':s.environment?'evoframe/2':VERSION;
const round=x=>Math.round(x*100)/100;
const effort=g=>g.map(x=>Math.sqrt(x*3));
const weights={balanced:[.38,.30,.32],growth:[.68,.16,.16],resilience:[.21,.19,.60],reserves:[.2,.6,.2]};

// Surprise disasters come from their own seeded stream, one draw per generation. They keep
// apart from scheduled ones and from each other, and are the same for every strategy.
const drawn=new WeakMap();
export function surprises(s){
  if(!s.surprises)return [];
  if(drawn.has(s))return drawn.get(s);
  const out=[],busy=t=>[...s.events.filter(e=>isDisaster(e.effect)&&!(e.since>t)),...out].some(e=>e.at-1<=t&&t<=e.at+e.duration);
  for(let t=2;t<=s.steps;t++){
    const e=draw(randomFrom(seedAt(s,t)^Math.imul(t,0x5bd1e995)),s.environment?atTime(s.environment,t):{},s.surprises);
    if(e&&!busy(t))out.push({at:t,...e,duration:Math.min(e.duration,s.steps-t+1),surprise:true});
  }
  drawn.set(s,out);return out;
}
// Candidates see identical exogenous shocks. The evaluator never consults a language model.
export function conditions(s,t){
  let rng=randomFrom(seedAt(s,t)^Math.imul(65537,t));
  const events=[...s.events,...surprises(s)].filter(e=>e.at<=t&&t<e.at+e.duration);
  let fx={storm:0,shortage:0,aid:0,stress:0,boom:0,freeze:0};
  for(let e of events)if(!isDisaster(e.effect))fx[e.effect]=Math.min(3,fx[e.effect]+e.force);
  const hazards=events.filter(e=>isDisaster(e.effect)).map(e=>({id:e.effect,force:e.force*(t>e.at?disasters[e.effect].after??1:1)}));
  const shift=s.environment?atTime(s.environment,t).shift:0;
  const climate=round((rng()-.5)*9 + Math.sin(t*1.25)*2+shift);
  const incidents=incidentEffects(s,t);
  if(incidents.outage)fx.shortage=Math.max(1,fx.shortage);
  return {...fx,...incidents,events,climate,rounding:rng(),...(hazards.length?{hazards}:{})};
}
// What a planner can know ahead of generation t: scheduled events, the season and the hour.
// It leaves out the seeded weather noise, surprise disasters and the rounding draw, so a
// candidate's outlook never depends on a random draw that has not happened yet.
export function expected(s,t,now=t){
  const events=s.events.filter(e=>e.at<=t&&t<e.at+e.duration&&!(e.since>now));
  let fx={storm:0,shortage:0,aid:0,stress:0,boom:0,freeze:0};
  for(let e of events)if(!isDisaster(e.effect))fx[e.effect]=Math.min(3,fx[e.effect]+e.force);
  const hazards=events.filter(e=>isDisaster(e.effect)).map(e=>({id:e.effect,force:e.force*(t>e.at?disasters[e.effect].after??1:1)}));
  const shift=s.environment?atTime(s.environment,t).shift:0;
  const incidents=incidentEffects(s,t);
  if(incidents.outage)fx.shortage=Math.max(1,fx.shortage);
  return {...fx,...incidents,events,climate:round(Math.sin(t*1.25)*2+shift),rounding:.5,...(hazards.length?{hazards}:{})};
}
// The score of one generation rewards only its immediate change. Health and reserves pay off
// later, through strain, shelter and growth, so a one-step score undervalues them. With a
// horizon, each candidate is also credited with the scores its split would earn if held for
// the next generations under expected conditions. Only the real step changes the world.
function outlook(s,t,v){
  let state=v.state,sum=v.score;
  for(let k=1;k<=s.horizon&&t+k<=s.steps&&state.people;k++){
    const r=project(s,state,v.genes,expected(s,t+k,t));
    state=r.state;sum+=r.score;
  }
  return round(sum);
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
      // In a long run, work arrives in step with the size of the team, so a smaller team can still
      // catch up instead of drowning in a backlog that never stops growing.
      const inflow=s.capacity?Math.min(1.5,Math.max(.3,load)):1;
      const backlog=Math.max(0, b.backlog+(15*p+c.stress*12)*inflow-c.climate-16*supply*(1.24-strain*.7)*load);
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
    case 'metro': {
      // Crowded trains wear people down, so short transit also costs livability.
      const crowding=Math.max(0,46-b.stock)*.16;
      food=24*supply-12.5*load*p-7*grow-4*strain;
      health=18*care-7*p-6*grow-4*load-crowding;
      growth=.088*grow-.027-.06*strain;
      break;
    }
    case 'dystopia':
      // Reactors keep the lights on and thicken the smog.
      food=25*supply-11.5*load*p-7*grow-5*strain;
      health=19*care-10.5*p-4.5*supply-3*grow-2.5*load;
      growth=.074*grow-.026-.075*strain;
      break;
    case 'alien':
      // The grove gives more light when it is at ease. Heavy harvests unsettle it.
      food=22*supply*(.62+.0055*b.health)-12*load*p-6*grow;
      health=17*care-6*p-5.5*supply-3.5*grow-3*load;
      growth=.09*grow-.025-.075*strain;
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
  // Strong walls and good health help against wind, water and quakes. Stores help against
  // drought, heat and cold.
  const toll=c.hazards?damage(s.world,c.hazards,{shelter:shield/.85,stores:clamp(b.stock/125+supply*.2,0,.85)/.85}):null;
  if(toll){food-=toll.stock;health-=toll.health;}
  const stock=c.bankrupt?0:round(clamp(b.stock+food));
  const vitality=round(clamp(b.health+health-Math.max(0,30-stock)*.39));
  growth+=.12*c.boom-.052*c.storm*(1-shield)-.022*c.stress-Math.max(0,38-stock)*.004-Math.max(0,40-vitality)*.003;
  if(toll)growth-=toll.people;
  if(c.ruin)growth-=c.ruin;
  // Near the ceiling a long run grows more slowly and stops at it.
  if(s.capacity&&growth>0)growth*=Math.max(0,1-b.people/(s.people*s.capacity));
  if(c.freeze) growth=Math.min(0,growth);
  // Common seeded stochastic rounding prevents populations of one from becoming immortal.
  const projected=clamp(Math.floor(b.people*(1+growth)+c.rounding),0,1e7);
  const people=b.people===0||c.bankrupt?0:c.resignation?Math.min(b.people-1,projected):projected;
  const change=(people-b.people)/Math.max(1,b.people);
  const next={people,stock,health:vitality,backlog:b.backlog,build:round(clamp(b.build+(c.expand?2:0)+
    (c.freeze?.23:.58*grow)*Math.min(1,stock/42,vitality/46)-c.storm*.5*(1-shield)-(toll?.build??0),0,25))};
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
  const label={island:'The village',office:'The team',wild:'The herd',orbit:'The crew',city:'The population',metro:'The city',dystopia:'The district',alien:'The colony'}[s.world];
  if(!b.people)return 'The population has fallen to zero. The run ends here.';
  const who={wild:'deer',orbit:'crew members',office:'employees'}[s.world]??k.people.toLowerCase();
  const struck=c.events.find(e=>e.at===t&&isDisaster(e.effect)),going=c.events.find(e=>isDisaster(e.effect));
  if(struck||going){
    const one=who==='deer'?who:who.replace(/s$/,''),n=-delta;
    const cost=n>0?n+' '+(n===1?one:who)+' '+(s.world==='office'?(n===1?'leaves':'leave'):(n===1?'is':'are')+' lost')+' and '+k.stock.toLowerCase():k.stock,level=(Math.round(b.stock)===Math.round(last.stock)?' holds at ':b.stock>last.stock?' rises to ':' falls to ')+Math.round(b.stock)+'%.';
    return (struck?headline(struck,s.world):'The '+going.name[0].toLowerCase()+going.name.slice(1)+(/s$/.test(going.name)?' go on':' goes on'))+'. '+cost+level;
  }
  const start=c.events.find(e=>e.at===t);
  if(start){
    const trend=Math.round(b.stock)===Math.round(last.stock)?'holds at':b.stock>last.stock?'rises to':'falls to';
    if(s.world==='island'&&start.effect==='storm')return 'A storm hits. Food '+trend+' '+Math.round(b.stock)+'% as villagers prioritize '+activity.toLowerCase()+'.';
    if(s.world==='island'&&start.effect==='aid')return 'A relief ship arrives. Food '+trend+' '+Math.round(b.stock)+'%.';
    return start.name+' · '+k.stock+' '+trend+' '+Math.round(b.stock)+'%. '+label+' favors '+activity.toLowerCase()+'.';
  }
  const past=t<s.steps&&[...s.events,...surprises(s)].find(e=>isDisaster(e.effect)&&e.at+e.duration===t);
  if(past)return over(past)+'. '+label+' starts to '+(s.world==='wild'?'recover':'rebuild')+' with '+b.people+' '+(b.people===1?who.replace(/s$/,''):who)+'.';
  if(t===s.steps)return label+' ends at '+b.people+' with '+Math.round(b.health)+'% '+k.health.toLowerCase()+'.';
  if(c.freeze)return 'Growth is frozen. '+k.health+' stands at '+Math.round(b.health)+'%.';
  if(Math.floor(b.build/2)>Math.floor(last.build/2)){
    const names={city:'A new block opens',office:'Another workstation opens',island:'A new cottage opens',wild:'A new grove takes root',orbit:'A new habitat comes online',
      metro:'A new tower opens',dystopia:'Another megablock goes up',alien:'A new pod takes root'};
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
  return {format:formatOf(s),spec:s,frames:[{t:0,state:{people:s.people,stock:s.stock,health:s.health,build:0,backlog:0},
    story:s.people+' '+subject+' start with '+k.stock.toLowerCase()+' at '+Math.round(s.stock)+'%.',
    events:[],candidates:[],archive:{},climate:0,...(s.realm?{realm:founding(s)}:{})}]};
}
function niche(g) { return g.map(x=>Math.min(3,Math.floor(x*4))).join('-'); }
export function advance(run,proposal=null,direct=null) {
  const prev=run.frames.at(-1), t=prev.t+1;
  let s=run.spec;
  if(t>s.steps||prev.state.people===0)return null;
  const c=conditions(s,t), rng=randomFrom(seedAt(s,t)^Math.imul(t,982451653)), base=s;
  // In a ruled world the ruler or a connected model owns the decision.
  const realm=s.realm?govern(run,t,c,proposal&&verdict(proposal)):null;
  if(realm){proposal={weights:realm.weights,activity:realm.label};direct=realm.by;}
  else if(s.turns){
    const lead=leadAt(s,t);
    if(lead.goal!==s.goal)s={...s,goal:lead.goal};
    if(lead.plan&&!direct){proposal=lead.plan;direct='fixed';}
  }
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
  if(s.horizon&&!direct){
    for(const v of candidates)v.outlook=outlook(s,t,v);
    candidates.sort((a,b)=>b.outlook-a.outlook);
  }else candidates.sort((a,b)=>b.score-a.score);
  for(const v of candidates){
    const bin=niche(v.genes);
    if(!archive[bin]||archive[bin].score<v.score)archive[bin]={id:v.id,genes:v.genes,score:v.score};
  }
  const chosen=candidates[0], frame={t,state:chosen.state,events:c.events,climate:c.climate,
    story:realm?chronicle(s,prev.state,chosen.state,realm.state):describe(base,prev.state,chosen,c,t),candidates,archive,...(realm?{realm:realm.state}:{})};
  stageFrame(base,prev,frame);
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
    if(frame.realm){if(frame.realm.asked)proposals[frame.t]=frame.realm.asked;continue;}
    const p=frame.candidates.find(v=>v.kind==='model');
    if(p)proposals[frame.t]=p.activity?{weights:p.genes,activity:p.activity}:p.genes;
  }
  return {format:run.format,spec:run.spec,proposals};
}

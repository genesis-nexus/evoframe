// Stateless MCP tools. File writes are limited to a fresh, private run directory.
// No access to account credentials, external hosts, shell commands or arbitrary paths.
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lstatSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { checkpoint } from '../src/companion.js';
import { recipe, simulate } from '../src/engine.js';
import { longRun } from '../src/advisor.js';
import { parsePrompt, packs, goals, packFor, MAX_STEPS } from '../src/scenario.js';
import { located, planets } from '../src/environment.js';

const root=dirname(dirname(fileURLToPath(import.meta.url)));
const properties={
  scenario:{type:'string',minLength:1,maxLength:1500,description:'Plain English. Include the people, place, duration and any timed events. Reuse the same text for each update.'},
  choices:{type:'array',maxItems:8,items:{type:'array',minItems:3,maxItems:3,items:{type:'number',minimum:0,maximum:100}},
    description:'Your cumulative decisions. Start with [] to see the initial state, then append one [production, protection, growth] triple per checkpoint. Nonnegative relative weights, normally totaling 100.'},
  activities:{type:'array',maxItems:8,items:{type:'string',minLength:1,maxLength:80},description:'Optional short activity for each decision. Keep the same action on earlier decisions.'},
  rounds:{type:'integer',minimum:1,maximum:8,description:'Total decisions across the run. Defaults to four or the number of turns if smaller. Keep unchanged across calls.'},
  baseline:{type:'string',enum:[...goals,'fixed'],description:'Direct mode: the local comparison policy, default balanced. Assist mode: the objective the search optimizes, default the scenario goal. Fixed is direct only.'},
  mode:{type:'string',enum:['direct','assist'],description:'Direct (default): your split is the decision for its window. Assist: your split joins the evolutionary search as one more candidate in every turn of its window, and the search keeps it only when it scores best. The result counts how often it was kept. Keep unchanged across calls.'},
  steps:{type:'integer',minimum:2,maximum:120,description:'Optional total simulated turns.'},
  seed:{type:'integer',minimum:0,maximum:4294967295},
  world:{type:'string',enum:Object.keys(packs)},
  location:{type:'string',enum:Object.values(planets).flatMap(v=>Object.keys(v.sites)),description:'Optional location ID. Also selects the planet.'}
};
const inputSchema={type:'object',properties,required:['scenario','choices'],additionalProperties:false};
// A long run stops only at key moments. The assistant appends one split per stop.
const longProperties={
  scenario:properties.scenario,
  advice:{type:'array',maxItems:100,items:properties.choices.items,
    description:'Your decisions so far, one [production, protection, growth] triple per decision point, in order. Start with []. Append exactly one triple after each result that asks for a decision.'},
  activities:{type:'array',maxItems:100,items:{type:'string',minLength:1,maxLength:80},description:'Optional short activity per decision, parallel to advice.'},
  steps:{type:'integer',minimum:121,maximum:MAX_STEPS,description:'Total generations. About 800 play in an hour at normal speed. Defaults to what the scenario says, or 1600.'},
  budget:{type:'integer',minimum:1,maximum:100,description:'Most decisions you will be asked for. Default 16. Similar moments reuse your earlier answer without asking.'},
  gap:{type:'integer',minimum:5,maximum:1000,description:'Fewest generations between decision points. Default 40.'},
  hold:{type:'integer',minimum:1,maximum:500,description:'Generations each split stays in the search. Default 20.'},
  seed:properties.seed,world:properties.world,location:properties.location
};
const longSchema={type:'object',properties:longProperties,required:['scenario','advice'],additionalProperties:false};
export const longInstructions='For a long run, call evoframe_long_run with advice=[] and keep the scenario and settings fixed. The local evolutionary search runs until a key moment (start, an event, a crisis or a stall) and returns a briefing. Append one split to advice and call again. Your split joins the search as one more candidate for a window, and is kept only when it scores best. When complete is true, report the outcome against the search alone, and call evoframe_long_export with the same inputs for a movie.';
export const instructions='Use evoframe_simulate with choices=[] for initial conditions. Choose weights in the action order returned. Repeat with the same inputs and append decisions, using each result to guide the next. Optionally include one short activity name per choice in activities to stage the team’s actions. Event rows are [start, effect, duration, intensity]. Reserves and health are 0–100. Low values hurt growth. Backlog is harmful. With mode=assist your split is offered to the evolutionary search each turn instead of replacing it, and proposals.selected counts how often it won. When asked for a movie, call evoframe_export with the completed choices and give the user the local HTML path. These are illustrative models. '+longInstructions;
export const tools=[
  {name:'evoframe_simulate',description:'Simulate a village, team, city, herd or space habitat up to your last decision window. See actual results before deciding again. Supply all choices in one call for a fixed plan.',inputSchema,
    annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}},
  {name:'evoframe_export',description:'Save a finished Evoframe experiment as an interactive offline HTML movie and replay JSON in a new folder under the user’s home directory. Use when the user wants a saved or watchable run.',inputSchema,
    annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:false,openWorldHint:false}},
  {name:'evoframe_long_run',description:'Run a long experiment of hundreds or thousands of generations. The local search runs on its own and stops only at key moments for your next split, so a two-hour run needs about a dozen decisions.',inputSchema:longSchema,
    annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}},
  {name:'evoframe_long_export',description:'Save a finished long run as an interactive offline HTML movie and replay JSON in a new folder under the user’s home directory.',inputSchema:longSchema,
    annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:false,openWorldHint:false}}
];

export function compute(args){
  if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!Object.hasOwn(properties,k)))
    throw Error('Use only the fields in the tool schema.');
  if(typeof args.scenario!=='string'||args.scenario.length>1500||!args.scenario.trim()||!Array.isArray(args.choices))
    throw Error('Provide a 1–1500 character scenario and a choices array.');
  for(const key of ['world','location','baseline','mode']){
    if(Object.hasOwn(args,key)&&!properties[key].enum.includes(args[key]))throw Error('Invalid '+key+'.');
  }
  for(const key of ['steps','seed','rounds']){
    const range=properties[key],v=args[key];
    if(Object.hasOwn(args,key)&&(!Number.isInteger(v)||v<range.minimum||v>range.maximum))throw Error('Invalid '+key+'.');
  }
  let spec=located(parsePrompt(args.scenario,{world:args.world,steps:args.steps,seed:args.seed}));
  if(args.location){
    const planet=Object.keys(planets).find(k=>Object.hasOwn(planets[k].sites,args.location));
    spec=located(spec,{planet,location:args.location,hour:spec.environment.hour});
  }
  if(args.activities!==undefined&&(!Array.isArray(args.activities)||args.activities.length!==args.choices.length))throw Error('Expected one activity per choice.');
  const decisions=args.choices.map((weights,i)=>args.activities?{weights,activity:args.activities[i]}:weights);
  return checkpoint(spec,decisions,args.rounds,args.baseline,'Assistant',args.mode);
}

export function computeLong(args){
  if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!Object.hasOwn(longProperties,k)))
    throw Error('Use only the fields in the tool schema.');
  if(typeof args.scenario!=='string'||args.scenario.length>1500||!args.scenario.trim()||!Array.isArray(args.advice)||args.advice.length>100)
    throw Error('Provide a 1–1500 character scenario and an advice array.');
  for(const key of ['world','location'])if(Object.hasOwn(args,key)&&!longProperties[key].enum.includes(args[key]))throw Error('Invalid '+key+'.');
  for(const key of ['steps','seed','budget','gap','hold']){
    const range=longProperties[key],v=args[key];
    if(Object.hasOwn(args,key)&&(!Number.isInteger(v)||v<range.minimum||v>range.maximum))throw Error('Invalid '+key+'.');
  }
  if(args.activities!==undefined&&(!Array.isArray(args.activities)||args.activities.length!==args.advice.length))throw Error('Expected one activity per decision.');
  // A long run with no length in the prompt lasts 1600 generations, about two hours.
  const said=parsePrompt(args.scenario,{world:args.world,seed:args.seed}).steps;
  let spec=located(parsePrompt(args.scenario,{world:args.world,steps:args.steps??(said>120?said:1600),seed:args.seed}));
  if(args.location){
    const planet=Object.keys(planets).find(k=>Object.hasOwn(planets[k].sites,args.location));
    spec=located(spec,{planet,location:args.location,hour:spec.environment.hour});
  }
  const advice=args.advice.map((weights,i)=>args.activities?{weights,activity:args.activities[i]}:weights);
  const result=longRun(spec,advice,{budget:args.budget??16,gap:args.gap??40,hold:args.hold??20});
  const s=result.run.spec,k=packFor(s),last=result.run.frames.at(-1);
  const read=f=>({turn:f.t,population:f.state.people,reserves:Math.round(f.state.stock),health:Math.round(f.state.health),
    ...(s.world==='office'?{backlog:Math.round(f.state.backlog)}:{})});
  const report={world:s.world,goal:s.goal,seed:s.seed,turns:s.steps,metrics:{population:k.people,reserves:k.stock,health:k.health},actions:k.actions,
    decisions:{asked:result.stats.calls,reused:result.stats.reused,leftToSearch:result.stats.skipped,budget:result.policy.budget},
    complete:!result.pending};
  if(result.pending){
    report.next={...result.pending.briefing,note:'Append one split to advice and call again with everything else unchanged.'};
  }else{
    const alone=simulate(s),frames=result.run.frames,n=frames.length-1;
    report.state=read(last);
    report.searchAlone=read(alone.frames.at(-1));
    report.adviceKept={offered:result.stats.offered,selected:result.stats.selected};
    // Ten snapshots across the run show how it went without sending every generation.
    report.timeline=Array.from({length:11},(_,i)=>read(frames[Math.round(i*n/10)]));
    report.points=result.points.map(p=>[p.at,p.reason,p.source]);
  }
  return {report,run:result.pending?null:result.run};
}

export function movieHTML(data,template){
  const marker='<!--EVOFRAME_REPLAY-->';
  if(!template.includes(marker))throw Error('The player is out of date. Rebuild the package first.');
  // Keep all user input in an inert, escaped JSON element. Use a callback so
  // strings such as "$&" stay literal during replacement.
  const payload=JSON.stringify(data).replaceAll('<','\\u003c');
  return template.replace(marker,()=>'<script type="application/json" id="savedRun">'+payload+'</script>')
    .replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`);
}

export function saveRun(result,home=homedir(),template){
  if(!result.run)throw Error('The experiment still needs decisions. Append a choice for the next window.');
  const data=recipe(result.run,true), html=movieHTML(data,template??readFileSync(join(root,'dist','index.html'),'utf8'));
  const parent=join(home,'Evoframe-Runs');
  mkdirSync(parent,{recursive:true,mode:0o700});
  if(!lstatSync(parent).isDirectory())throw Error('The output directory must be a real local folder.');
  const folder=mkdtempSync(join(parent,'run-'));
  const files={movie:join(folder,'Watch.html'),recipe:join(folder,'Replay.json')};
  const opts={flag:'wx',mode:0o600};
  writeFileSync(files.recipe,JSON.stringify(data,null,2)+'\n',opts);
  writeFileSync(files.movie,html,opts);
  return files;
}

export function callTool(name,args){
  if(!tools.some(t=>t.name===name))throw Error('Unknown tool.');
  const result=name.startsWith('evoframe_long')?computeLong(args):compute(args);
  const value={...result.report};
  if(name==='evoframe_export'||name==='evoframe_long_export'){
    if(!result.run)throw Error('Complete the remaining windows before exporting.');
    try{value.files=saveRun(result);}
    catch{throw Error('Could not save the movie. Check dist/index.html and write access to ~/Evoframe-Runs.');}
  }
  return {content:[{type:'text',text:JSON.stringify(value)}]};
}

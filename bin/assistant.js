// Stateless MCP tools. File writes are limited to a fresh, private run directory.
// No access to account credentials, external hosts, shell commands or arbitrary paths.
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lstatSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { checkpoint } from '../src/companion.js';
import { recipe } from '../src/engine.js';
import { parsePrompt, packs, goals } from '../src/scenario.js';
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
export const instructions='Use evoframe_simulate with choices=[] for initial conditions. Choose weights in the action order returned. Repeat with the same inputs and append decisions, using each result to guide the next. Optionally include one short activity name per choice in activities to stage the team’s actions. Event rows are [start, effect, duration, intensity]. Reserves and health are 0–100. Low values hurt growth. Backlog is harmful. With mode=assist your split is offered to the evolutionary search each turn instead of replacing it, and proposals.selected counts how often it won. When asked for a movie, call evoframe_export with the completed choices and give the user the local HTML path. These are illustrative models.';
export const tools=[
  {name:'evoframe_simulate',description:'Simulate a village, team, city, herd or space habitat up to your last decision window. See actual results before deciding again. Supply all choices in one call for a fixed plan.',inputSchema,
    annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}},
  {name:'evoframe_export',description:'Save a finished Evoframe experiment as an interactive offline HTML movie and replay JSON in a new folder under the user’s home directory. Use when the user wants a saved or watchable run.',inputSchema,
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
  const result=compute(args);
  const value={...result.report};
  if(name==='evoframe_export'){
    if(!result.run)throw Error('Complete the remaining windows before exporting.');
    try{value.files=saveRun(result);}
    catch{throw Error('Could not save the movie. Check dist/index.html and write access to ~/Evoframe-Runs.');}
  }
  return {content:[{type:'text',text:JSON.stringify(value)}]};
}

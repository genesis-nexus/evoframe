import { parseArgs } from 'node:util';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { parsePrompt, simulate, begin, advance, recipe, validateSpec } from '../src/engine.js';
import { compare, letters, controllers } from '../src/comparison.js';
import { located, planets, atTime } from '../src/environment.js';
import { importRun } from '../src/trace.js';
import { createDirector } from '../src/scene-model.js';
import { compileScenario, suggest, modelCache } from '../src/model.js';
const {values:opt,positionals}=parseArgs({allowPositionals:true,options:{
  director:{type:'string'},'director-model':{type:'string'},'director-port':{type:'string'},'director-budget':{type:'string'},
  compare:{type:'string'},planet:{type:'string'},location:{type:'string'},hour:{type:'string'},
  season:{type:'string'},length:{type:'string'},
  input:{type:'string'},seed:{type:'string'},out:{type:'string'},audit:{type:'string'},
  metric:{type:'string'},horizon:{type:'string'},model:{type:'boolean'},proposals:{type:'string'},cache:{type:'string'},help:{type:'boolean'}
}});
async function main(){
  if(opt.help){
    console.log('node bin/simulate.js "Prompt" [--model] [--proposals N] [--seed N] [--out file.json] [--audit evidence.jsonl]\nnode bin/simulate.js --input run.json|trace.jsonl [--metric NAME] [--out file.json] [--audit evidence.jsonl]');
    console.log('For a new run, optionally add --planet ID --location ID --hour 0..23 --season 0..3 --length 1..30 and --compare growth,resilience[,fixed].');
    console.log('With --model, add --cache FILE to reuse replies across runs. Repeated requests then make no provider calls.');
    console.log('Optional local direction for new runs only. Use --director offline|laya|chat [--director-model NAME] [--director-port 11434] [--director-budget 4].');
    console.log('Compare two or three of growth, resilience, reserves, balanced, fixed. Season IDs follow the local order, starting at 0.');
    console.log('Add --horizon 1..24 to let the search credit each strategy with what it would earn over that many more generations. 8 is a good start.');
    for(const [id,p] of Object.entries(planets))console.log(id+'   '+Object.keys(p.sites).join(', '));
    return;
  }
  let run;
  const flags=['planet','location','hour','season','length','compare','horizon','director','director-model','director-port','director-budget'];
  if(!opt.input&&opt.metric)throw Error('Use --metric with --input and an OpenEvolve trace.');
  if(opt.cache!==undefined&&!opt.model)throw Error('Use --cache with --model.');
  if(opt.cache!==undefined&&existsSync(opt.cache))modelCache.load(JSON.parse(readFileSync(opt.cache,'utf8')));
  if(opt.input){
    if(opt.model||opt.proposals||positionals.length||opt.seed!==undefined||flags.some(k=>opt[k]!==undefined))throw Error('File replays only accept output, audit and metric options.');
    run=importRun(readFileSync(opt.input==='-'?0:opt.input,'utf8'),opt.metric);
  }else{
    const prompt=positionals.join(' ').trim();
    if(!prompt||prompt.length>1500)throw Error('Provide a 1–1500 character scenario or --input. Use --help for syntax.');
    const budget=Number(opt.proposals??0);
    if(!Number.isInteger(budget)||budget<0||budget>120||budget&&!opt.model)throw Error('Use --model with a proposal count from 0 to 120.');
    const settings={base:process.env.EVOFRAME_BASE_URL,model:process.env.EVOFRAME_MODEL,key:process.env.EVOFRAME_API_KEY};
    if(opt.model&&(!settings.base||!settings.model))throw Error('Set EVOFRAME_BASE_URL and EVOFRAME_MODEL before using --model.');
    if(opt.seed!==undefined&&(!Number.isSafeInteger(+opt.seed)||+opt.seed<0||+opt.seed>4294967295))throw Error('Use an unsigned 32-bit integer seed.');
    const strategies=opt.compare?.split(',').map(id=>({controller:id.trim()}));
    if(strategies&&(budget||strategies.length<2||strategies.length>3||strategies.some(({controller:c})=>c==='model'||!Object.hasOwn(controllers,c))))throw Error('Choose two or three local controllers without live proposals. Use --help for names.');
    for(const key of ['hour','season','length'])if(opt[key]!==undefined&&!/^\d+$/.test(opt[key]))throw Error('Use an integer for --'+key+'.');
    const inferred=located(parsePrompt(prompt)).environment;
    const sitePlanet=Object.keys(planets).find(p=>Object.hasOwn(planets[p].sites,opt.location));
    const planet=opt.planet??sitePlanet??inferred.planet;
    const location=opt.location??(planet===inferred.planet?inferred.location:undefined);
    const environment={planet,location,hour:Number(opt.hour??inferred.hour),
      season:opt.season!==undefined?+opt.season:location===inferred.location?inferred.season:undefined,
      length:Number(opt.length??inferred.length)};
    let spec=located(parsePrompt(prompt),environment);
    if(opt.model)spec=located(await compileScenario(prompt,settings),spec.environment);
    if(opt.seed!==undefined)spec.seed=Number(opt.seed);
    if(opt.horizon!==undefined){
      if(!/^\d+$/.test(opt.horizon))throw Error('Use an integer from 1 to 24 for --horizon.');
      spec=validateSpec({...spec,horizon:Number(opt.horizon)});
    }
    if(strategies)run=compare(spec,strategies);
    else if(budget){
      run=begin(spec);
      for(let i=0;i<spec.steps&&run.frames.at(-1).state.people;i++){
        advance(run,i<budget?await suggest(run,settings):null);
      }
    }else run=simulate(spec);
  }
  if(!opt.input&&opt.director){
    const session=createDirector({mode:opt.director,model:opt['director-model'],
      port:Number(opt['director-port']??11434),budget:Number(opt['director-budget']??4)});
    await session.apply(run);
    const fallback=(run.lanes||[run]).flatMap(l=>l.frames.filter(f=>f.scene?.reason));
    if(fallback.length)console.error('Used offline direction for '+fallback.length+' scenes ('+fallback[0].scene.reason+').');
  }
  if(opt.model){
    console.error('Model calls: '+modelCache.misses+' new, '+modelCache.hits+' reused.');
    if(opt.cache!==undefined){
      // Replace the cache in one step so an interrupted run never leaves half a file.
      writeFileSync(opt.cache+'.tmp',JSON.stringify(modelCache.save())+'\n');
      renameSync(opt.cache+'.tmp',opt.cache);
    }
  }
  const data=JSON.stringify(recipe(run,!opt.input),null,2)+'\n';
  if(opt.audit){
    const log=(run.lanes||[run]).flatMap((lane,i)=>lane.frames.map(({t,state,story,candidates,events,journal,scene,entry,climate})=>JSON.stringify({
      ...(run.lanes?{lane:letters[i],controller:lane.controller,name:lane.name}:{}),
      environment:run.spec.environment?atTime(run.spec.environment,t):undefined,
      t,seed:run.spec.seed,state,story,events,journal,scene,climate,selected:candidates[0]?.id,candidates,entry
    }))).join('\n')+'\n';
    writeFileSync(opt.audit,log,{flag:'wx'});
  }
  if(opt.out)writeFileSync(opt.out,data,{flag:'wx'});
  else process.stdout.write(data);
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});

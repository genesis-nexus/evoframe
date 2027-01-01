import { parseArgs } from 'node:util';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { parsePrompt, simulate, begin, advance, recipe, validateSpec } from '../src/engine.js';
import { compare, letters, controllers } from '../src/comparison.js';
import { located, planets, atTime } from '../src/environment.js';
import { importRun } from '../src/trace.js';
import { createDirector } from '../src/scene-model.js';
import { compileScenario, suggest, advise, modelCache, MODEL_CACHE_VERSION, usageSummary } from '../src/model.js';
import { longRun, advisorPolicy, adviceMemory, rememberAdvice, ADVICE_VERSION } from '../src/advisor.js';
import { claudeTransport, claudeUsage } from './claude-transport.js';
import { rule } from '../src/model.js';
import { crown } from '../src/multiverse.js';
import { governable } from '../src/realm.js';
import { isRuler, rulers, RULE_LIMIT, RULE_LENGTH } from '../src/rulebook.js';
import { requests, tokensFor } from '../src/model.js';
const {values:opt,positionals}=parseArgs({allowPositionals:true,options:{
  director:{type:'string'},'director-model':{type:'string'},'director-port':{type:'string'},'director-budget':{type:'string'},
  compare:{type:'string'},planet:{type:'string'},location:{type:'string'},hour:{type:'string'},
  season:{type:'string'},length:{type:'string'},
  input:{type:'string'},seed:{type:'string'},out:{type:'string'},audit:{type:'string'},
  metric:{type:'string'},horizon:{type:'string'},model:{type:'boolean'},proposals:{type:'string'},cache:{type:'string'},help:{type:'boolean'},
  long:{type:'boolean'},claude:{type:'boolean'},ruler:{type:'string'},rule:{type:'string',multiple:true},estimate:{type:'boolean'},budget:{type:'string'},gap:{type:'string'},hold:{type:'string'},stall:{type:'string'},checkpoint:{type:'string'}
}});
async function main(){
  if(opt.help){
    console.log('node bin/simulate.js "Prompt" [--model] [--proposals N] [--seed N] [--out file.json] [--audit evidence.jsonl]\nnode bin/simulate.js --input run.json|trace.jsonl [--metric NAME] [--out file.json] [--audit evidence.jsonl]');
    console.log('For a new run, optionally add --planet ID --location ID --hour 0..23 --season 0..3 --length 1..30 and --compare growth,resilience[,fixed].');
    console.log('With --model, add --cache FILE to reuse replies across runs. Repeated requests then make no provider calls.');
    console.log('Optional local direction for new runs only. Use --director offline|laya|chat [--director-model NAME] [--director-port 11434] [--director-budget 4].');
    console.log('Long runs: add --long for advice only at key moments. Use --model (API) or --claude (the local Claude Code sign-in, no key).');
    console.log('  --budget 24 calls, --gap 40, --hold 20 and --stall 30 generations. --checkpoint FILE saves progress and resumes from it.');
    console.log('  Without --model or --claude, --long runs the search alone with no calls.');
    console.log('Add --estimate to --model or --claude to see how many calls and input tokens a run would use, without sending anything.');
    console.log('Reigns: add --ruler '+Object.keys(rulers).join('|')+' to give a village, city or colony a ruler, and --rule TEXT for each rule in its book (up to '+RULE_LIMIT+').');
    console.log('  Without --model or --claude the built-in ruler decides. With either, the AI decides each round, one call a round.');
    console.log('Compare two or three of growth, resilience, reserves, balanced, fixed. Season IDs follow the local order, starting at 0.');
    console.log('Add --horizon 1..24 to let the search credit each strategy with what it would earn over that many more generations. 8 is a good start.');
    for(const [id,p] of Object.entries(planets))console.log(id+'   '+Object.keys(p.sites).join(', '));
    return;
  }
  let run;
  const flags=['planet','location','hour','season','length','compare','horizon','director','director-model','director-port','director-budget'];
  if(!opt.input&&opt.metric)throw Error('Use --metric with --input and an OpenEvolve trace.');
  const asks=opt.model||opt.claude;
  if(opt.model&&opt.claude)throw Error('Choose --model or --claude.');
  if(opt.cache!==undefined&&!asks)throw Error('Use --cache with --model or --claude.');
  if(opt.estimate&&(!asks||opt.input||opt.out||opt.audit||opt.director))throw Error('Use --estimate with --model or --claude for a new run, without --input, --out, --audit or --director.');
  if(opt.claude&&!opt.long&&opt.ruler===undefined)throw Error('Use --claude with --long or --ruler.');
  if(opt.rule&&opt.ruler===undefined)throw Error('Use --rule with --ruler.');
  if(opt.ruler!==undefined&&(opt.long||opt.input||opt.compare||opt.proposals||opt.director||opt.estimate))throw Error('Use --ruler for a new single run, without --long, --input, --compare, --proposals, --director or --estimate.');
  if(opt.ruler!==undefined&&!isRuler(opt.ruler))throw Error('Choose a ruler: '+Object.keys(rulers).join(', ')+'.');
  const tuning=['budget','gap','hold','stall','checkpoint'].filter(k=>opt[k]!==undefined);
  if(tuning.length&&!opt.long)throw Error('Use --'+tuning[0]+' with --long.');
  let memory=new Map();
  if(opt.cache!==undefined&&existsSync(opt.cache)){
    const saved=JSON.parse(readFileSync(opt.cache,'utf8'));
    modelCache.load(saved);memory=adviceMemory(saved.advice);
  }
  if(opt.long){
    run=await long(memory);
    if(!run)return;
  }else if(opt.input){
    if(opt.model||opt.proposals||positionals.length||opt.seed!==undefined||flags.some(k=>opt[k]!==undefined))throw Error('File replays only accept output, audit and metric options.');
    run=importRun(readFileSync(opt.input==='-'?0:opt.input,'utf8'),opt.metric);
  }else{
    const prompt=positionals.join(' ').trim();
    if(!prompt||prompt.length>1500)throw Error('Provide a 1–1500 character scenario or --input. Use --help for syntax.');
    const budget=Number(opt.proposals??0);
    if(!Number.isInteger(budget)||budget<0||budget>120||budget&&!opt.model)throw Error('Use --model with a proposal count from 0 to 120.');
    const settings=opt.claude?{via:'claude',model:process.env.EVOFRAME_MODEL||'haiku',transport:claudeTransport()}
      :{base:process.env.EVOFRAME_BASE_URL,model:process.env.EVOFRAME_MODEL,key:process.env.EVOFRAME_API_KEY};
    if(opt.model&&!opt.estimate&&(!settings.base||!settings.model))throw Error('Set EVOFRAME_BASE_URL and EVOFRAME_MODEL before using --model.');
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
    if(opt.estimate){
      // The model would rewrite the scenario first. The local reading stands in for it here,
      // and the proposals are priced along the run that the search makes on its own.
      let local=spec;
      if(opt.seed!==undefined)local={...local,seed:Number(opt.seed)};
      local=farther(local);
      const sent=[requests.compile(prompt)],r=begin(local);
      for(let i=0;i<budget&&i<local.steps&&r.frames.at(-1).state.people;i++){sent.push(requests.suggest(r));advance(r,null);}
      return estimate(sent,strategies?' Each strategy in the comparison then runs without calls.':'');
    }
    if(opt.model)spec=located(await compileScenario(prompt,settings),spec.environment);
    if(opt.seed!==undefined)spec.seed=Number(opt.seed);
    spec=farther(spec);
    if(opt.ruler!==undefined)run=await reign(spec,settings);
    else if(strategies)run=compare(spec,strategies);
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
  if(asks){
    console.error(usageSummary()||'Model calls: 0 new, 0 reused. About 0 input and 0 output tokens.');
    if(claudeUsage.calls)console.error('Claude Code reported '+claudeUsage.input+' input, '+claudeUsage.cached+' cached and '+claudeUsage.output+' output tokens'+(claudeUsage.cost?', listed at $'+claudeUsage.cost.toFixed(4)+' (a plan sign-in counts this against plan usage instead)':'')+'.');
    if(opt.cache!==undefined)atomic(opt.cache,{...modelCache.save(),format:MODEL_CACHE_VERSION,advice:[...memory].map(([k,v])=>[k,v.weights||v])});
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
function farther(spec){
  if(opt.horizon===undefined)return spec;
  if(!/^\d+$/.test(opt.horizon))throw Error('Use an integer from 1 to 24 for --horizon.');
  return validateSpec({...spec,horizon:Number(opt.horizon)});
}
// Replace a file in one step so an interrupted run never leaves half of it.
function atomic(file,data){
  writeFileSync(file+'.tmp',JSON.stringify(data)+'\n');
  renameSync(file+'.tmp',file);
}
// A long run stops for advice only at key moments. Each answer is saved to the checkpoint
// before the run goes on, so a stopped run resumes without asking again.
async function long(memory){
  if(opt.input||opt.proposals||opt.compare||opt.director)throw Error('Use --long for a new single run, without --input, --proposals, --compare or --director.');
  const number=k=>opt[k]===undefined?undefined:/^\d+$/.test(opt[k])?Number(opt[k]):NaN;
  if(['planet','location','hour','season','length'].some(k=>opt[k]!==undefined))throw Error('For --long, name the place and season in the prompt.');
  let spec,advice=[],policy,known=[...memory].map(([k,v])=>[k,v.weights||v]);
  const saved=opt.checkpoint!==undefined&&existsSync(opt.checkpoint)?JSON.parse(readFileSync(opt.checkpoint,'utf8')):null;
  if(saved){
    if(saved.format!==ADVICE_VERSION||!Array.isArray(saved.advice))throw Error('Expected an Evoframe long-run checkpoint.');
    if(opt.horizon!==undefined)throw Error('A checkpoint keeps the horizon it started with.');
    if(positionals.length&&positionals.join(' ').trim()!==saved.spec?.prompt)throw Error('This checkpoint belongs to another prompt. Leave the prompt out to resume it.');
    spec=saved.spec;advice=saved.advice;known=Array.isArray(saved.memory)?saved.memory:[];policy=advisorPolicy({...saved.policy,...Object.fromEntries(['budget','gap','hold','stall'].filter(k=>opt[k]!==undefined).map(k=>[k,number(k)]))});
    console.error('Resuming with '+advice.length+' saved decisions.');
  }else{
    const prompt=positionals.join(' ').trim();
    if(!prompt||prompt.length>1500)throw Error('Provide a 1–1500 character scenario or a checkpoint to resume.');
    spec=located(parsePrompt(prompt));
    if(opt.seed!==undefined)spec={...spec,seed:Number(opt.seed)};
    spec=farther(spec);
    policy=advisorPolicy(Object.fromEntries(['budget','gap','hold','stall'].map(k=>[k,number(k)])));
  }
  if(!opt.model&&!opt.claude)policy={...policy,budget:0};
  if(opt.estimate){
    // Each advice point is answered with the search's own split, so the run goes on the way
    // it would without advice. Saved advice and remembered situations still cost nothing.
    const sent=[],stand=[...advice];
    let r;
    while((r=longRun(spec,stand,{...policy,memory:known})).pending){
      sent.push(requests.advise(r.pending.briefing));
      const split=r.pending.briefing.searchSplit;
      stand.push(Array.isArray(split)&&split.some(x=>x>0)?split:[34,33,33]);
    }
    estimate(sent,sent.length<policy.budget?' That is below the budget of '+policy.budget+', because moments like an earlier one reuse its advice.':'');
    return null;
  }
  const settings=opt.claude?{via:'claude',model:process.env.EVOFRAME_MODEL||'haiku',transport:claudeTransport()}
    :{base:process.env.EVOFRAME_BASE_URL,model:process.env.EVOFRAME_MODEL,key:process.env.EVOFRAME_API_KEY};
  if(opt.model&&(!settings.base||!settings.model))throw Error('Set EVOFRAME_BASE_URL and EVOFRAME_MODEL before using --model.');
  // The checkpoint keeps the saved advice this run started with, so a resumed run replays the same way.
  const save=()=>opt.checkpoint!==undefined&&atomic(opt.checkpoint,{format:ADVICE_VERSION,spec,policy,memory:known,advice});
  save();
  let result;
  while((result=longRun(spec,advice,{...policy,memory:known})).pending){
    const {pending}=result;
    console.error('Generation '+pending.t+' of '+spec.steps+' ('+pending.reason+'): asking for advice.');
    advice.push(await advise(pending.briefing,settings));
    save();
  }
  rememberAdvice(memory,result);
  const {stats}=result;
  console.error('Advisor: '+stats.calls+' calls, '+stats.reused+' reused in this run, '+stats.remembered+' from saved advice and '+stats.skipped+' moments left to the search, over '+(result.run.frames.length-1)+' generations. The advice won '+stats.selected+' of the '+stats.offered+' generations it joined.');
  return result.run;
}
// A reign: the ruler issues one decree a round. With an AI connected it asks for each one, and
// a round it cannot answer goes to the built-in ruler, as in the player. After three missed
// rounds in a row the built-in ruler finishes the reign.
async function reign(spec,settings){
  if(!governable(spec.world))throw Error('A ruler needs a place with a public, such as a village, a city or a colony. This scenario\'s world is '+spec.world+'.');
  const rules=(opt.rule||[]).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);
  if(rules.length>RULE_LIMIT||rules.some(x=>x.length>RULE_LENGTH))throw Error('A rule book holds up to '+RULE_LIMIT+' rules of up to '+RULE_LENGTH+' characters.');
  const crowned=crown(spec,{ruler:opt.ruler,rules});
  if(!opt.model&&!opt.claude)return simulate(crowned);
  const run=begin(crowned);
  let misses=0;
  for(let f=run.frames.at(-1);f.t<crowned.steps&&f.state.people;f=run.frames.at(-1)){
    let reply=null;
    if(!f.realm.vacant){
      try{reply=await rule(run,settings);misses=0;}
      catch(e){
        console.error('Round '+(f.t+1)+': no answer ('+e.message+'), so the built-in ruler decided.');
        if(++misses>2){console.error('The built-in ruler finishes the reign.');while(advance(run));return run;}
      }
    }
    if(!advance(run,reply))break;
  }
  return run;
}
// Prints what a run would send, without sending it.
function estimate(sent,note=''){
  const n=sent.length,t=tokensFor(sent);
  console.log('Estimate only, nothing was sent. This run would make up to '+n+' model call'+(n===1?'':'s')+(n?' with about '+t+' input tokens in all'+(n>1?', about '+Math.round(t/n)+' a call':''):'')+'. Replies are short JSON.'+note+(opt.cache!==undefined?' Replies already in the --cache file cost nothing.':''));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});

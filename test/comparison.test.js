import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parsePrompt, recipe, simulate } from '../src/engine.js';
import { planets, located, atTime, normalizePlace, seasonNames } from '../src/environment.js';
import { controllerName, compareStory, compare, planComparison, laneFrame } from '../src/comparison.js';
import { islandComparison, officeComparison } from '../src/demos.js';
import { importRun } from '../src/trace.js';

const cli=(...args)=>execFileSync(process.execPath,['bin/simulate.js',...args],{encoding:'utf8'});
const plans=(...ids)=>ids.map(controller=>({controller}));
const spec=parsePrompt('40 engineers, a deadline on week 4. Run 12 weeks.');
const ai=(model,budget=4)=>({controller:'model',budget,settings:{base:'https://'+model+'.invalid/v1',model,key:'private-'+model}});

test('Every site supports four phases, wraparound, clock rollover and an explicit local start',()=>{
  let count=0;
  for(const [planet,p] of Object.entries(planets))for(const location of Object.keys(p.sites)){
    const site=normalizePlace({planet,location,hour:23,season:1,length:5});
    assert.equal(seasonNames(site).length,4);
    const f=atTime(site,0);
    assert.equal(f.clock,'23:00');assert.equal(f.season,1);
    assert.equal(atTime(site,1).hour,p.hours-1);
    assert.equal(atTime(site,4.9999).season,1);
    assert.equal(atTime(site,5).season,2);
    assert.equal(atTime(site,20).season,1);
    for(let t=0;t<26;t+=.25){
      const e=atTime(site,t);
      assert.ok(Number.isFinite(e.shift)&&e.night>=0&&e.night<=1);
      assert.match(e.clock,/^(?:[01]\d|2[0-3]):[0-5]\d$/);
    }
    count++;
  }
  assert.equal(count,19);
});
test('Named climates, monsoons, polar light and southern seasons differ',()=>{
  const e=(location,season,hour=12)=>atTime(normalizePlace({location,season,hour}),0);
  assert.equal(e('colombo',1).rain,true);assert.equal(e('colombo',0).rain,false);
  assert.equal(e('tromso',1,0).night,0);assert.equal(e('tromso',3,12).phase,'Night');
  assert.equal(e('vancouver',3).snow,true);assert.equal(e('kyoto',0).region,'blossom');
  assert.equal(e('queenstown').seasonName,'Autumn');assert.equal(e('atacama',2).dust,true);
  assert.ok(e('kyoto',0).shift>e('kyoto',0,23).shift);
});
test('Prompt picks time and site without scheduling a spurious winter disaster',()=>{
  const s=located(parsePrompt('Village in Kyoto. Start in winter at dusk. Storm every six generations.'));
  assert.deepEqual(s.environment,{planet:'earth',location:'kyoto',hour:18,season:3,length:4});
  assert.deepEqual(s.events.map(x=>x.at),[6,12,18,24]);
  assert.equal(located(parsePrompt('Moon base in Shackleton Crater at 15:00')).environment.hour,15);
  assert.equal(located(parsePrompt('A village in a gale')).environment.planet,'earth');
  assert.equal(located(parsePrompt('Build a station on Venus')).environment.planet,'venus');
});
test('Invalid places are rejected before playback',()=>{
  for(const invalid of [{planet:'saturn'},{planet:'toString'},{planet:'moon',location:'kyoto'},{hour:24},{hour:-1},{hour:'7'},{length:0},{length:31},{season:4},{season:.5}]){
    assert.throws(()=>normalizePlace(invalid));
  }
});
test('New and legacy recipes preserve their own climate, seed and state',()=>{
  const legacy=simulate(spec),newer=simulate(located(spec,{location:'colombo',season:1}));
  assert.equal(legacy.format,'evoframe/1');assert.equal(newer.format,'evoframe/2');
  assert.notEqual(legacy.frames[1].climate,newer.frames[1].climate);
  for(const r of [legacy,newer])assert.deepEqual(importRun(JSON.stringify(recipe(r))),r);
  const day=simulate(located(spec,{hour:9})),night=simulate(located(spec,{hour:20}));
  assert.notDeepEqual(day.frames[1].state,night.frames[1].state);
});
test('Office demo has matching shocks and diverging behavior in all three lanes',()=>{
  const r=officeComparison(),[a,b,c]=r.lanes;
  assert.equal(a.frames.length,21);assert.equal(r.spec.environment.location,'colombo');
  assert.deepEqual(r.lanes.map(l=>l.name),['Hiring first','Morale first','Cash first']);
  for(let t=0;t<21;t++){
    const ref=a.frames[t];
    for(const lane of [b,c]){
      assert.equal(lane.frames[t].climate,ref.climate);
      assert.deepEqual(lane.frames[t].events,ref.events);
      assert.equal(lane.spec.seed,a.spec.seed);
      assert.deepEqual(lane.frames[0].state,a.frames[0].state);
    }
  }
  assert.deepEqual(r.lanes.map(l=>l.frames.at(-1).state.people),[9,76,46]);
  assert.deepEqual(importRun(JSON.stringify(recipe(r))),r);
  assert.match(compareStory(r,14),/Performance reviews/);
  assert.equal(controllerName('resilience',spec),'Morale first');
});
test('The movie and both one-click experiences agree with the downloadable recipes',()=>{
  for(const [file,r] of [['three-bosses',officeComparison()],['comparison',islandComparison()]]){
    const text=readFileSync('examples/'+file+'.json','utf8');
    assert.deepEqual(JSON.parse(text),recipe(r));assert.deepEqual(importRun(text),r);
  }
  assert.deepEqual(islandComparison().lanes.map(l=>l.frames.at(-1).state.people),[20,93]);
});
test('Same policy gives identical results, fixed allocation stays equal and lane order is immaterial',()=>{
  const [a,b,c]=compare(spec,plans('balanced','balanced','fixed')).lanes;
  assert.deepEqual(a,b);
  assert.deepEqual(c,compare(spec,plans('fixed','growth')).lanes[0]);
  for(const f of c.frames.slice(1)){
    assert.equal(f.candidates.length,1);
    assert.deepEqual(f.candidates[0].genes,[.33334,.33333,.33333]);
  }
});
test('A collapsed world stays at zero and leaves other lanes running',()=>{
  const r=compare({...parsePrompt('18 settlers on Mars'),steps:70,health:10,stock:8,pressure:2});
  const [a,b]=r.lanes;
  assert.ok(a.frames.length<b.frames.length);
  assert.equal(laneFrame(a,70).state.people,0);assert.equal(r.frames.length,71);
  assert.equal(laneFrame(a,70),a.frames.at(-1));assert.ok(laneFrame(b,70).state.people>0);
});
test('Model providers get separate credentials, live states and their own evenly spaced budgets',async t=>{
  const calls={alpha:[],beta:[]},progress=[];
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    const body=JSON.parse(opts.body),id=body.model,ctx=JSON.parse(body.messages[1].content);
    assert.equal(url,'https://'+id+'.invalid/v1/chat/completions');
    assert.equal(opts.headers.Authorization,'Bearer private-'+id);
    assert.ok(!opts.body.includes('private-'));
    assert.ok(ctx.environment.clock);
    calls[id].push(ctx.next);
    const weights=id==='alpha'?[30,65,5]:[45,10,45];
    return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({weights})}}]}));
  });
  const r=await planComparison(spec,[ai('alpha',4),ai('beta',2),{controller:'fixed'}],{progress:p=>progress.push(p)});
  assert.deepEqual(calls,{alpha:[1,4,7,10],beta:[1,7]});
  assert.equal(progress.at(-1).count,6);assert.equal(progress.at(-1).max,6);
  assert.equal(r.lanes[0].frames[2].candidates[0].kind,'held');
  assert.deepEqual(r.lanes[0].frames[1].candidates[0].genes,[.3,.65,.05]);
  assert.doesNotMatch(JSON.stringify(r),/private-|\.invalid/);
  const playback=importRun(JSON.stringify(recipe(r)));
  assert.deepEqual(playback,r);assert.equal(globalThis.fetch.mock.callCount(),6);
});
test('Cancellation stops further requests and a provider failure aborts other models',async()=>{
  const c=new AbortController();
  let n=0;
  await assert.rejects(planComparison(spec,[ai('alpha'),{controller:'fixed'}],{signal:c.signal,request:async()=>{n++;c.abort();return [1,1,1];}}),/abort/i);
  assert.equal(n,1);
  let aborted=false;
  await assert.rejects(planComparison(spec,[ai('alpha'),ai('beta')],{request:async(_,settings,signal)=>{
    if(settings.model==='alpha')throw Error('Provider failed');
    return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>{aborted=true;reject(Error('cancelled'));}));
  }}),/Provider failed/);
  assert.equal(aborted,true);
});
test('Deny malformed comparison data and reject excessive model budgets',async()=>{
  for(const ids of [['growth'],['toString','fixed'],['unknown','growth'],['fixed','fixed','fixed','fixed'],['model','growth']]){
    assert.throws(()=>compare(spec,plans(...ids)));
  }
  assert.throws(()=>compare(spec,[{controller:'model',decisions:{1:[1,-1,3]}},{controller:'growth'}]));
  await assert.rejects(planComparison(spec,[ai('x',121),ai('y')]),/budget/);
});
test('CLI writes complete, replayable portfolios and per-lane evidence',()=>{
  const dir=mkdtempSync(join(tmpdir(),'evo-'));
  try{
    const audit=join(dir,'audit.jsonl');
    const data=cli('5 settlers. Run 4 generations.','--planet','moon','--location','tranquility','--season','2','--hour','14','--length','1','--compare','growth,resilience,fixed','--audit',audit);
    assert.deepEqual(JSON.parse(data),recipe(importRun(data)));
    const logs=readFileSync(audit,'utf8').trim().split('\n').map(s=>JSON.parse(s));
    assert.equal(logs.length,15);assert.equal(logs[10].lane,'C');assert.equal(logs[1].environment.season,3);
    assert.equal(logs[0].environment.clock,'14:00');assert.equal(logs[1].climate,logs[6].climate);
    assert.equal(spawnSync(process.execPath,['bin/simulate.js','--input','examples/comparison.json','--hour','2']).status,1);
    assert.equal(spawnSync(process.execPath,['bin/simulate.js','Mars','--compare','model,fixed']).status,1);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

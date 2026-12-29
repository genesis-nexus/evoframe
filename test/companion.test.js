import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkpoint, readReply, chatMessage } from '../src/companion.js';
import { compute, callTool, movieHTML, saveRun } from '../bin/assistant.js';
import { packs, recipe, parsePrompt } from '../src/engine.js';
import { importRun } from '../src/trace.js';

const scenario='40 engineers in Colombo. Hiring freeze from week 5 to week 10. A deadline in week 8. Run 20 weeks.';
const spec=parsePrompt(scenario);
const choices=[[35,40,25],[47,48,5],[39,40,21],[38,36,26]];
const marker='<head></head><body><!--EVOFRAME_REPLAY--></body>';
test('adaptive checkpoints return only elapsed state and the next decision range',()=>{
  const final=compute({scenario,choices});
  assert.equal(final.report.complete,true);
  assert.equal(final.report.state.population,44);
  assert.equal(final.report.state.turn,20);
  for(let i=0;i<4;i++){
    const now=compute({scenario,choices:choices.slice(0,i)});
    assert.equal(now.run,null);
    assert.deepEqual(now.report.next,[1+i*5,(i+1)*5]);
    assert.equal(now.report.state.turn,5*i);
    assert.equal(now.report.state.health,final.run.lanes[0].frames[i*5].state.health);
    assert.equal(now.report.baselineState.health,final.run.lanes[1].frames[i*5].state.health);
    assert.equal(now.report.place,'Colombo');
  }
  assert.deepEqual(Object.keys(final.run.lanes[0].decisions),['1','6','11','16']);
  assert.deepEqual(final.run.lanes[0].frames[6].candidates[0].genes,[.47,.48,.05]);
  assert.equal(final.run.lanes[0].frames[7].candidates[0].kind,'held');
  assert.deepEqual(importRun(JSON.stringify(recipe(final.run))),final.run);
});
test('all five worlds round trip including short, uneven and long decision windows',()=>{
  for(const [world,k] of Object.entries(packs))for(const steps of [2,9,120]){
    const data={scenario:k.demo,world,steps,seed:0,location:'shackleton',baseline:'reserves',choices:choices.slice(0,steps)};
    const r=compute(data);
    assert.equal(r.report.world,world);
    assert.equal(r.report.planet,'moon');
    assert.equal(r.report.seed,0);
    assert.deepEqual(importRun(JSON.stringify(recipe(r.run))),r.run);
  }
  assert.equal(compute({scenario,choices:[],rounds:1}).report.next[1],20);
  assert.equal(compute({scenario,choices:choices.slice(0,1),rounds:1}).report.complete,true);
});
test('terminal decisions stop early and still export the local baseline',()=>{
  const point=checkpoint({...spec,steps:120,health:2,stock:2,pressure:2},[[0,0,100]],2);
  assert.equal(point.report.complete,true);
  assert.equal(point.report.state.population,0);
  assert.ok(point.report.state.turn<60);
  assert.deepEqual(point.run,importRun(JSON.stringify(recipe(point.run))));
});
test('handed-off replies bind to the scenario and previous choices, allow fenced JSON and reject stale data',()=>{
  const p=checkpoint(spec),q=checkpoint(spec,choices.slice(0,1));
  assert.match(chatMessage(spec,q,true),/6,10/);
  const answer=JSON.stringify({id:p.tag,choices:[choices[0]]});
  assert.deepEqual(readReply('```json\n'+answer+'\n```',p,true),[choices[0]]);
  assert.throws(()=>readReply(answer,q,true),/different/);
  assert.throws(()=>readReply(answer,checkpoint({...spec,seed:0}),true),/different/);
  assert.throws(()=>readReply(answer,p,false),/Expected 4/);
  assert.deepEqual(readReply(JSON.stringify({id:p.tag,choices}),p,false),choices);
  for(const row of [[10,5,5],[1,-1,100],[101,0,1],[30.5,40.5,29],[0,0,0],['50',40,10],[2]]){
    assert.throws(()=>readReply(JSON.stringify({id:p.tag,choices:[row]}),p,true));
  }
  assert.throws(()=>readReply('x'.repeat(7000),p,true));
  assert.throws(()=>readReply('unparseable',p,true));
});
test('tool arguments fail closed for unknown inputs and incomplete attempts to export',()=>{
  for(const bad of [{seed:-1},{apiKey:'anything'},{world:'constructor'},{location:'made-up'},{steps:9999},
    {choices:[[0,0,0]]},{rounds:0},{rounds:9},{scenario:''},{scenario:'a'.repeat(1501)},{path:'/tmp'}])
    assert.throws(()=>compute({scenario,choices:[],...bad}));
  assert.throws(()=>callTool('evoframe_export',{scenario,choices:[]}),/remaining/);
  assert.throws(()=>callTool('unknown',{scenario,choices}),/Unknown/);
});
test('exported player keeps scenario text inert, runs are private and filenames never collide',t=>{
  const sample=compute({scenario:scenario+' </script><script>alert(1)</script> $&',choices});
  const dir=mkdtempSync(join(tmpdir(),'evoframe-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const a=saveRun(sample,dir,marker),b=saveRun(sample,dir,marker);
  assert.notEqual(a.movie,b.movie);
  const text=readFileSync(a.movie,'utf8');
  assert.ok(text.includes("connect-src 'none'"));
  assert.ok(!text.includes('<script>alert'));
  const json=text.split('id="savedRun">')[1].split('</script>')[0];
  assert.deepEqual(importRun(json),sample.run);
  assert.deepEqual(importRun(readFileSync(a.recipe,'utf8')),sample.run);
  assert.throws(()=>movieHTML({},'<body>'),/out of date/);
});
function rpc(requests){
  const child=spawnSync(process.execPath,[fileURLToPath(new URL('../bin/mcp.js',import.meta.url))],{
    input:requests.map((r,i)=>typeof r==='string'?r:JSON.stringify({id:i,jsonrpc:'2.0',...r})).join('\n')+'\n',encoding:'utf8'});
  assert.equal(child.status,0,child.stderr);
  return child.stdout.trim().split('\n').map(s=>JSON.parse(s));
}
test('stdio interoperates with a negotiated MCP session and recovers from malformed messages',()=>{
  const r=rpc([{method:'initialize',params:{protocolVersion:'2025-11-25'}},
    {id:undefined,method:'notifications/initialized'},{method:'tools/list'},'{bad', 'z'.repeat(140000),
    {method:'tools/call',params:{name:'evoframe_simulate',arguments:{scenario,choices}}},
    {method:'tools/call',params:{name:'evoframe_export',arguments:{scenario,choices:[]}}},
    {method:'tools/call',params:{name:'network'}},{method:'ping'}]);
  assert.equal(r[0].result.protocolVersion,'2025-11-25');
  assert.equal(r[1].result.tools.length,2);
  assert.ok(!('ttlMs' in r[1].result)&&!('cacheScope' in r[1].result));
  assert.equal(r[2].error.code,-32700);
  assert.equal(r[3].error.code,-32600);
  assert.equal(JSON.parse(r[4].result.content[0].text).state.turn,20);
  assert.equal(r[5].result.isError,true);
  assert.equal(r[6].error.code,-32602);
  assert.deepEqual(r[7].result,{});
});
test('modern MCP requests work without an initialization handshake',()=>{
  const key='io.modelcontextprotocol/protocolVersion';
  const _meta={[key]:'2026-07-28','io.modelcontextprotocol/clientInfo':{name:'test',version:'1'},'io.modelcontextprotocol/clientCapabilities':{}};
  const r=rpc([{method:'server/discover',params:{_meta}},{method:'tools/list',params:{_meta}},
    {method:'tools/call',params:{_meta,name:'evoframe_simulate',arguments:{scenario,choices:[]}}},
    {method:'server/discover',params:{_meta:{..._meta,[key]:'unknown'}}}]);
  assert.ok(r[0].result.supportedVersions.includes(_meta[key]));
  assert.equal(r[1].result.resultType,'complete');
  for(const {result} of r.slice(0,2)){
    assert.equal(result.ttlMs,0);
    assert.equal(result.cacheScope,'private');
  }
  assert.deepEqual(JSON.parse(r[2].result.content[0].text).next,[1,5]);
  assert.equal(r[3].error.code,-32022);
});
test('assist mode offers the split to the search, reveals no future turns and replays exactly',()=>{
  const final=compute({scenario,choices,mode:'assist'});
  assert.equal(final.report.complete,true);
  assert.equal(final.report.mode,'assist');
  assert.equal(final.report.proposals.offered,20);
  const run=final.run;
  assert.equal(run.lanes,undefined);
  const kept=run.frames.filter(f=>f.candidates[0]?.kind==='model').length;
  assert.equal(final.report.proposals.selected,kept);
  assert.deepEqual(run.frames[6].candidates.find(v=>v.kind==='model').genes,[.47,.48,.05]);
  for(const f of run.frames.slice(1))assert.equal(f.candidates.length,12);
  assert.deepEqual(importRun(JSON.stringify(recipe(run))),run);
  for(let i=0;i<4;i++){
    const now=compute({scenario,choices:choices.slice(0,i),mode:'assist'});
    assert.equal(now.run,null);
    assert.equal(now.report.state.turn,5*i);
    assert.equal(now.report.state.health,run.frames[i*5].state.health);
    assert.deepEqual(now.report.next,[1+i*5,(i+1)*5]);
  }
  const alone=compute({scenario,choices:[],mode:'assist'});
  assert.equal(alone.report.baselineState.health,alone.report.state.health);
});
test('assist mode searches under the chosen objective and refuses a fixed one',()=>{
  const r=compute({scenario,choices,mode:'assist',baseline:'resilience'});
  assert.equal(r.report.goal,'resilience');
  assert.equal(r.run.spec.goal,'resilience');
  assert.equal(compute({scenario,choices,mode:'assist'}).report.goal,spec.goal);
  assert.throws(()=>compute({scenario,choices,mode:'assist',baseline:'fixed'}),/objective/);
  assert.throws(()=>compute({scenario,choices,mode:'auto'}),/mode/);
  assert.notEqual(compute({scenario,choices:[],mode:'assist'}).tag,compute({scenario,choices:[]}).tag);
});

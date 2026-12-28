import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importRun } from '../src/trace.js';
import { begin,project,conditions } from '../src/engine.js';
import { policy } from '../src/scenario.js';
import { menu,play,quarter } from '../lab/quarter.js';
import { input,verify,available,keys,pick,baseline } from '../lab/signals.js';
import { asRecipe,checkTable,simulateOffice,liveOffice,compareSample } from '../lab/run.js';
import { localhost,getLocal } from '../lab/local.js';
const data=name=>JSON.parse(readFileSync(new URL('../lab/data/'+name+'.json',import.meta.url)));
const scores=data('laya'),census=data('census');
test('Local decisions accept only loopback, installed Laya names and legal distributions',async()=>{
  assert.equal(localhost(),'http://127.0.0.1:11434');
  for(const invalid of [0,'11434/path',65536,'localhost','1@server'])assert.throws(()=>localhost(invalid));
  for(const invalid of ['laya:cloud','http://example.invalid','gpt','laya/cloud'])await assert.rejects(getLocal(invalid),/local Laya/);
  const good={type:'choice',choice:'deliver',probabilities:{deliver:.5,mentor:.2,balance:.3}};
  const ids=available('0110');
  assert.equal(verify(good,ids).choice,'deliver');
  for(const invalid of [
    {choice:'hire'},{choice:'mentor'},{type:'text'},{probabilities:{...good.probabilities,hire:0}},
    {probabilities:{...good.probabilities,mentor:NaN}},{probabilities:{...good.probabilities,balance:.5}}
  ])assert.throws(()=>verify({...good,...invalid},ids));
  assert.equal(pick(good,0),'deliver');assert.equal(pick(good,.51),'mentor');assert.equal(pick(good,.99),'balance');
  assert.throws(()=>pick(good,1));
});
test('The model sees the same legal menu as the engine, including the freeze',()=>{
  const spec=quarter();
  assert.equal(checkTable(scores),scores);
  assert.equal(keys.length,17);
  for(const key of keys){
    const a=input(key),b=input(key,true);
    const actions=Object.keys(a.questions.action.criteria);
    assert.deepEqual(actions,available(key));
    assert.deepEqual(actions.slice().reverse(),Object.keys(b.questions.action.criteria));
    assert.equal(a.state,b.state);
    assert.ok(available(key).includes(baseline(key)));
  }
  const bad=structuredClone(scores);
  delete bad.scores.ready;
  assert.throws(()=>checkTable(bad));
  for(let t=1;t<=13;t++){
    const choices=menu(spec,t),frozen=t>=5&&t<=10;
    assert.equal(choices.some(a=>a.id==='hire'),!frozen);
    for(const item of choices){
      assert.equal(item.weights.reduce((a,b)=>a+b),100);
      if(frozen)assert.equal(item.weights[2],0);
    }
    if(frozen)assert.throws(()=>simulateOffice(scores,{edits:{[t]:'hire'}}),/Unavailable/);
  }
});
test('Every strategy exports an exact Evoframe 0.2.1-compatible replay',()=>{
  for(const mode of ['top','sample','guarded','rules','uniform']){
    const options={mode,drawSeed:419,edits:{2:'balance',7:'mentor'}};
    const first=simulateOffice(scores,options);
    assert.deepEqual(first,simulateOffice(scores,options));
    const recipe=asRecipe(first);
    const back=importRun(JSON.stringify(recipe)).lanes[0];
    assert.deepEqual(back.frames.map(f=>f.state),first.run.frames.map(f=>f.state));
    assert.deepEqual(play(first.steps.map(s=>s.choice)).frames,first.run.frames);
    assert.deepEqual(first.steps.slice(4,10).map(s=>s.weights[2]),Array(6).fill(0));
  }
});
test('Live scoring is on demand, cached per run, and agrees with precomputed playback',async()=>{
  for(const mode of ['top','sample','guarded','rules','uniform']){
    const options={mode,worldSeed:42,drawSeed:1},seen=new Set();
    const out=await liveOffice(async key=>{
      assert.ok(!seen.has(key));seen.add(key);
      return scores.scores[key];
    },options);
    const stored=simulateOffice(scores,options);
    assert.deepEqual(out.run,stored.run);
    assert.deepEqual(out.steps,stored.steps);
    assert.ok(seen.size<13);
    if(['rules','uniform'].includes(mode))assert.equal(seen.size,0);
    else assert.ok(seen.size>0);
  }
  await assert.rejects(liveOffice(async()=>({choice:'forbidden'})),/forbidden/);
});
test('Revising a week holds earlier states, future weather and decision randomness fixed',()=>{
  const first=simulateOffice(scores,{mode:'guarded'});
  const edited=simulateOffice(scores,{mode:'guarded',edits:{8:'deliver'}});
  assert.deepEqual(first.run.frames.slice(0,8),edited.run.frames.slice(0,8));
  assert.equal(first.steps[7].choice,'mentor');
  assert.equal(edited.steps[7].choice,'deliver');
  assert.deepEqual(first.steps.map(s=>s.draw),edited.steps.map(s=>s.draw));
  assert.deepEqual(first.run.frames.map(f=>f.climate),edited.run.frames.map(f=>f.climate));
  assert.notDeepEqual(first.run.frames[8].state,edited.run.frames[8].state);
});
test('All 33 chart examples replay through both transition paths and the counts reconcile',()=>{
  assert.equal(census.visited,4**7*3**6);
  assert.equal(census.visited,census.capacity);
  assert.equal(census.capacity,census.menus.reduce((a,b)=>a*b,1));
  assert.equal(census.early,0);
  assert.equal(census.exact,5862885);
  assert.equal(census.rounded,48835);
  assert.equal(census.arcs,499206);
  assert.equal(Object.values(census.counts).reduce((a,b)=>a+b),census.visited);
  assert.equal(Object.keys(census.examples).length,33);
  for(const [people,choices] of Object.entries(census.examples)){
    const run=play(choices);
    let state=begin(run.spec).frames[0].state;
    assert.equal(run.frames.at(-1).state.people,Number(people));
    assert.equal(census.bands[people].reduce((a,b)=>a+b),census.counts[people]);
    for(let i=0;i<13;i++){
      const g=policy(menu(run.spec,i+1).find(a=>a.id===choices[i]).weights);
      state=project(run.spec,state,g,conditions(run.spec,i+1)).state;
      assert.deepEqual(state,run.frames[i+1].state);
    }
  }
});
test('A fixed top choice and rules alone give one path in a fixed world',()=>{
  const rows=compareSample(scores,15);
  for(const row of rows.filter(r=>['top','rules'].includes(r.mode))){
    assert.equal(row.uniquePaths,1);
    assert.equal(row.uniqueEndings,1);
  }
  assert.equal(rows.find(r=>r.mode==='uniform').uniquePaths,15);
});

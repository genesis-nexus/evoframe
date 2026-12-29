import test from 'node:test';
import assert from 'node:assert/strict';
import { packs,parsePrompt,simulate,recipe,validateSpec,expected } from '../src/engine.js';
import { compare } from '../src/comparison.js';
import { located } from '../src/environment.js';
import { importRun } from '../src/trace.js';

const island=seed=>located(parsePrompt(packs.island.demo,{seed}));

test('a planning horizon is optional, bounded and leaves other recordings alone',()=>{
  const s=island(1);
  assert.equal(validateSpec({...s,horizon:0}).horizon,undefined);
  assert.equal(validateSpec({...s,horizon:8}).horizon,8);
  for(const bad of [-1,1.5,25,'8'])assert.throws(()=>validateSpec({...s,horizon:bad}),/planning horizon/);
  const plain=simulate(s);
  assert.equal(plain.format,'evoframe/2');
  assert.ok(plain.frames.slice(1).every(f=>f.candidates.every(c=>c.outlook===undefined)));
});

test('the search ranks candidates by their outlook and replays from its recording',()=>{
  const run=simulate({...island(3),horizon:6});
  assert.equal(run.format,'evoframe/5');
  for(const f of run.frames.slice(1)){
    assert.deepEqual(f.state,f.candidates[0].state);
    for(let i=1;i<f.candidates.length;i++)assert.ok(f.candidates[i].outlook<=f.candidates[i-1].outlook);
  }
  assert.deepEqual(importRun(JSON.stringify(recipe(run))),run);
  const c=compare({...island(3),horizon:6},[{controller:'growth'},{controller:'fixed'}]);
  assert.equal(c.format,'evoframe/comparison-4');
  assert.ok(c.lanes[1].frames.slice(1).every(f=>f.candidates[0].outlook===undefined));
  assert.deepEqual(importRun(JSON.stringify(recipe(c))),c);
});

test('the outlook uses only what is scheduled, never a random draw',()=>{
  const s=validateSpec({...located(parsePrompt('A village on an island. Disasters may strike often.')),horizon:8});
  for(let t=1;t<=s.steps;t++){
    const c=expected(s,t);
    assert.deepEqual(c,expected({...s,seed:s.seed+1},t));
    assert.equal(c.rounding,.5);
    assert.ok(c.events.every(e=>!e.surprise));
  }
});

test('crediting delayed effects lets the growth objective grow',()=>{
  let before=0,after=0;
  for(let seed=1;seed<=8;seed++){
    const s={...island(seed),goal:'growth'};
    before+=simulate(s).frames.at(-1).state.people;
    after+=simulate({...s,horizon:8}).frames.at(-1).state.people;
  }
  assert.ok(after>2*before,'growth with a horizon '+after+' vs '+before);
});

test('a long run can plan ahead too, and its recording keeps both rules',()=>{
  const run=simulate({...located(parsePrompt('32 villagers on an island for 200 generations.',{seed:2})),horizon:4});
  assert.ok(run.spec.capacity&&run.spec.horizon===4);
  assert.equal(run.format,'evoframe/5');
  assert.deepEqual(importRun(JSON.stringify(recipe(run))),run);
});

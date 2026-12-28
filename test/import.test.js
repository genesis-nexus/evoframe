import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importRun } from '../src/trace.js';
import { recipe } from '../src/engine.js';
import { sampleTrace } from '../src/sample.js';
import { inline } from '../bin/inline.js';
test('OpenEvolve JSON, JSONL and cleaned recordings preserve scores, order and ancestry',()=>{
  const rows=sampleTrace();
  const r=importRun(readFileSync('examples/openevolve.jsonl','utf8'));
  assert.deepEqual(r,importRun(JSON.stringify({metadata:{},traces:[...rows].reverse()})));
  assert.deepEqual(r,importRun(JSON.stringify(recipe(r))));
  assert.equal(r.frames.at(-1).state.people,.97);assert.equal(r.frames[3].entry.parent_id,'P2');
  assert.equal(r.frames[2].state.stock,.43);
  assert.equal(importRun(JSON.stringify(rows),'latency').frames[3].state.people,rows[3].child_metrics.latency);
});
test('trace imports drop code, prompts, responses and artifacts',()=>{
  const r=importRun(JSON.stringify({...sampleTrace()[0],prompt:'private',child_code:'private',llm_response:'private',artifacts:{text:'private'}}));
  assert.equal(r.frames.length,1);assert.equal(r.frames[0].norm,.5);
  assert.ok(!JSON.stringify(r).includes('private'));
});
test('invalid imports fail explicitly',()=>{
  for(const s of ['','{}','{','[]','{"traces":[null]}','[{"child_id":"test","child_metrics":{"score":"1"}}]'])assert.throws(()=>importRun(s));
  assert.throws(()=>importRun(JSON.stringify(sampleTrace()),'unrecorded'));
});
test('offline bundle and source agree on a full replay',()=>{
  const js=inline({engine:'src/engine.js',trace:'src/trace.js',scene:'web/scene.js'});
  const {engine,trace}=new Function(js+';return modules;')();
  const input=readFileSync('examples/island.json','utf8');
  assert.deepEqual(trace.importRun(input),importRun(input));
  assert.deepEqual(engine.simulate(engine.parsePrompt(engine.packs.island.demo)),importRun(input));
  assert.doesNotThrow(()=>new Function(inline({app:'web/app.js'})));
});

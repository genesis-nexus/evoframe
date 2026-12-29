import test from 'node:test';
import assert from 'node:assert/strict';
import { packs,parsePrompt,simulate,advance,begin,recipe,validateSpec } from '../src/engine.js';
import { policy } from '../src/scenario.js';
import { importRun } from '../src/trace.js';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

for(const [world,k] of Object.entries(packs)){
  test(world+' has deterministic trajectories, 12 proposals and valid provenance',()=>{
    const spec=parsePrompt(k.demo), run=simulate(spec);
    assert.equal(spec.world,world);
    assert.deepEqual(run,simulate(spec));
    assert.deepEqual(run,importRun(JSON.stringify(recipe(run))));
    const ids=new Set();
    for(const frame of run.frames.slice(1)){
      assert.equal(frame.candidates.length,12);
      assert.deepEqual(frame.state,frame.candidates[0].state);
      let highest=Infinity;
      for(const c of frame.candidates){
        assert.ok(c.score<=highest);highest=c.score;
        assert.ok(Object.values(c.state).every(Number.isFinite));
        assert.ok(c.state.stock>=0&&c.state.stock<=100&&c.state.health>=0&&c.state.health<=100);
        assert.ok(Number.isInteger(c.state.people)&&c.state.people>=0);
        assert.ok(c.parents.every(id=>ids.has(id)&&+id.split('.')[0]<frame.t));
        assert.ok(Math.abs(c.genes.reduce((a,b)=>a+b,0)-1)<1e-8);
        assert.ok(!ids.has(c.id));ids.add(c.id);
      }
    }
  });
}
test('scheduled hiring freeze constrains every candidate, including the final frozen week',()=>{
  const s=parsePrompt('50 engineers in a software team. Hiring freeze from week 2 to week 5. Run 8 generations.');
  assert.equal(s.steps,8);assert.equal(s.people,50);assert.equal(s.events[0].duration,4);
  const r=simulate(s);
  for(let t=2;t<=5;t++)assert.ok(r.frames[t].candidates.every(c=>c.state.people<=r.frames[t-1].state.people));
  assert.equal(r.frames[6].events.length,0);
});
test('periodic and delayed environmental effects are explicit',()=>{
  assert.deepEqual(parsePrompt(packs.island.demo).events.map(e=>e.at),[6,12,18,24]);
  assert.deepEqual(parsePrompt(packs.orbit.demo).events.map(e=>e.at),[7,15]);
  const spec=parsePrompt('12 settlers. A drought in season 3. Run 7 generations.');
  const dry=simulate(spec),wet=simulate({...spec,events:[]});
  assert.deepEqual(dry.frames.slice(0,3),wet.frames.slice(0,3));
  assert.ok(dry.frames[3].state.stock<wet.frames[3].state.stock);
});
test('a prompt may call its people explorers or pioneers',()=>{
  assert.equal(parsePrompt('30 explorers on Oria for 16 cycles.').people,30);
  assert.equal(parsePrompt('12 pioneers on Mars for 9 sols.').people,12);
});
test('replay is stable after rounding initial and guided strategies',()=>{
  for(let n=0;n<100;n++){
    const g=[n,39,31];assert.deepEqual(policy(policy(g)),policy(g));
    const r=simulate({...parsePrompt('A small village'),steps:5,policies:[[n,n*3%100,7]]},{2:g});
    assert.deepEqual(importRun(JSON.stringify(recipe(r))),r);
  }
});
test('the evaluator can reject a model proposal and still retain the evidence',()=>{
  const r=begin(parsePrompt('Mars. Oxygen leak on sol 1.'));
  const f=advance(r,[0,0,100]);
  assert.ok(f.candidates.some(c=>c.kind==='model'));assert.notEqual(f.candidates[0].kind,'model');
});
test('termination and bounds prevent invalid or infinite runs',()=>{
  assert.throws(()=>validateSpec({world:'constructor'}));assert.throws(()=>validateSpec({world:['island']}));
  assert.throws(()=>validateSpec({world:'office',steps:2001}));assert.equal(validateSpec({world:'office',steps:121}).steps,121);
  assert.throws(()=>validateSpec({world:'wild',events:[{at:3,name:'a',effect:'javascript'}]}));
  assert.throws(()=>policy([0,0,0]));assert.throws(()=>policy([1,NaN,3]));
  assert.throws(()=>validateSpec({world:'city',design:{zones:['unexpected']}}));
  const r=simulate({...parsePrompt('Mars'),steps:120,pressure:2,stock:0,health:0,events:[{name:'cold',effect:'storm',at:1,duration:120,force:2}]});
  assert.equal(r.frames.at(-1).state.people,0);assert.equal(advance(r),null);
});
test('zone choices and stock labels survive recipe replay',()=>{
  const s=parsePrompt('90 robots in a solar factory. Run 12 generations.');
  assert.equal(s.design.people,'Robots');assert.ok(s.design.zones.includes('solar'));assert.equal(s.people,90);
  assert.deepEqual(importRun(JSON.stringify(recipe(simulate(s)))).spec,s);
});
test('the CLI replays starter recipes without provider access',()=>{
  const replay=execFileSync(process.execPath,['bin/simulate.js','--input','examples/storm.json'],{encoding:'utf8'});
  assert.deepEqual(JSON.parse(replay),JSON.parse(readFileSync('examples/storm.json')));
});

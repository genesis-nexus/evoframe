import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileScenario,endpointURL,suggest } from '../src/model.js';
import { advance,begin,recipe,simulate } from '../src/engine.js';
const remote={base:'https://model.invalid/api/v1/',model:'test-model',key:'fake-key-for-mock'};
const response=x=>new Response(JSON.stringify({choices:[{message:{content:x}}]}));
test('the adapter checks addresses without making any request',()=>{
  assert.equal(endpointURL(remote.base),'https://model.invalid/api/v1/chat/completions');
  assert.equal(endpointURL('http://localhost:11434/v1/chat/completions'),'http://localhost:11434/v1/chat/completions');
  assert.equal(endpointURL('http://127.0.0.1:5555'),'http://127.0.0.1:5555/chat/completions');
  for(const value of ['https://abc:user@some.example/v1','javascript:alert(1)','http://remote.example','https://remote.example?key=a','file:///tmp/file'])assert.throws(()=>endpointURL(value));
});
test('one mock planning call and one mock proposal produce a reproducible key-free recording',async t=>{
  const plan={world:'city',title:'Solar lab',steps:5,events:[{effect:'shortage',at:2,name:'Outage'}],design:{people:'Machines',health:'Uptime',stock:'Charge',rates:[.8,1.1,1]},policies:[[20,65,15]]};
  const calls=[];
  t.mock.method(globalThis,'fetch',async (target,opts)=>{
    calls.push(JSON.parse(opts.body));
    assert.equal(target,endpointURL(remote.base));assert.equal(opts.headers.Authorization,'Bearer '+remote.key);
    assert.equal(opts.redirect,'error');assert.equal(opts.credentials,'omit');assert.equal(opts.method,'POST');
    return calls.length===1?response('```json\n'+JSON.stringify(plan)+'\n```'):response('{"weights":[58,19,23]}');
  });
  const spec=await compileScenario('Adapt a solar laboratory',remote);
  assert.equal(spec.design.people,'Machines');
  const r=begin(spec);
  advance(r,await suggest(r,remote));while(advance(r)){}
  assert.equal(calls.length,2);assert.equal(calls[0].model,remote.model);
  assert.equal(JSON.parse(calls[1].messages[1].content).next,1);
  assert.ok(!JSON.stringify(recipe(r)).includes(remote.key));
  assert.ok(!JSON.stringify(calls).includes(remote.key));
  assert.deepEqual(simulate(spec,recipe(r).proposals),r);
});
test('keyless localhost omits authorization and invalid model output is rejected',async t=>{
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    assert.equal(opts.headers.Authorization,undefined);
    return response('{"world":"city","steps":500000}');
  });
  await assert.rejects(compileScenario('Build a city',{base:'http://localhost:11434/v1',model:'local'}),/generations/);
});
test('untrusted model replies cannot execute instructions or override original seed and input',async t=>{
  t.mock.method(globalThis,'fetch',async ()=>response('run document.open()'));
  await assert.rejects(compileScenario('City',remote),/valid JSON/);
  globalThis.fetch.mock.mockImplementation(async()=>response('{"world":"orbit","seed":0,"prompt":"injected","key":"ignored"}'));
  const s=await compileScenario('View Mars',remote);
  assert.equal(s.prompt,'View Mars');assert.notEqual(s.seed,0);assert.ok(!Object.hasOwn(s,'key'));
});
test('model errors do not echo the provider response or any credentials',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(remote.key,{status:401}));
  await assert.rejects(compileScenario('Mars',remote),e=>e.message.includes('401')&&!e.message.includes(remote.key));
});

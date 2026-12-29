import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { compileScenario, suggest, modelCache } from '../src/model.js';
import { begin } from '../src/engine.js';
import { planComparison } from '../src/comparison.js';

const remote = {base:'https://model.invalid/v1', model:'test-model', key:'fake-key-for-mock'};
const reply = x => new Response(JSON.stringify({choices:[{message:{content:typeof x==='string'?x:JSON.stringify(x)}}]}));
const plan = {world:'office', title:'Cached office', steps:6, people:20};
beforeEach(() => modelCache.clear());

test('an identical planning request is answered from the cache', async t => {
  t.mock.method(globalThis, 'fetch', async () => reply(plan));
  const a = await compileScenario('Twenty engineers for six weeks', remote);
  const b = await compileScenario('Twenty engineers for six weeks', remote);
  assert.deepEqual(a, b);
  assert.notEqual(a, b, 'callers get their own copy');
  assert.equal(globalThis.fetch.mock.callCount(), 1);
  assert.deepEqual([modelCache.hits, modelCache.misses, modelCache.size], [1, 1, 1]);
});

test('the endpoint, model, prompt and state all separate cache entries', async t => {
  t.mock.method(globalThis, 'fetch', async () => reply(plan));
  await compileScenario('Office A', remote);
  await compileScenario('Office B', remote);
  await compileScenario('Office A', {...remote, model:'other-model'});
  await compileScenario('Office A', {...remote, base:'http://localhost:11434/v1'});
  assert.equal(globalThis.fetch.mock.callCount(), 4);
  // A different key on the same endpoint and model reuses the reply. Keys are never part of an entry.
  await compileScenario('Office A', {...remote, key:'another-fake-key'});
  assert.equal(globalThis.fetch.mock.callCount(), 4);
  globalThis.fetch.mock.mockImplementation(async () => reply({weights:[50, 30, 20]}));
  const r = begin({...plan, prompt:'p', seed:7});
  assert.deepEqual(await suggest(r, remote), await suggest(r, remote));
  r.frames[0].state.stock -= 10;
  await suggest(r, remote);
  assert.equal(globalThis.fetch.mock.callCount(), 6);
});

test('cache:false always asks the model and stores nothing', async t => {
  t.mock.method(globalThis, 'fetch', async () => reply(plan));
  await compileScenario('Fresh office', {...remote, cache:false});
  await compileScenario('Fresh office', {...remote, cache:false});
  assert.equal(globalThis.fetch.mock.callCount(), 2);
  assert.equal(modelCache.size, 0);
});

test('failed or rejected replies are never cached, so a retry asks again', async t => {
  const answers = [new Response('', {status:500}), reply('not json'), reply({world:'city', steps:500000}), reply(plan)];
  t.mock.method(globalThis, 'fetch', async () => answers.shift());
  for (let i = 0; i < 3; i++) await assert.rejects(compileScenario('Retry me', remote));
  assert.equal(modelCache.size, 0);
  assert.equal((await compileScenario('Retry me', remote)).title, 'Cached office');
  await compileScenario('Retry me', remote);
  assert.equal(globalThis.fetch.mock.callCount(), 4);
});

test('the cache keeps at most 200 replies and drops the oldest first', async t => {
  t.mock.method(globalThis, 'fetch', async () => reply(plan));
  for (let i = 0; i < 201; i++) await compileScenario('Office ' + i, remote);
  assert.equal(modelCache.size, 200);
  await compileScenario('Office 200', remote);
  assert.equal(globalThis.fetch.mock.callCount(), 201);
  await compileScenario('Office 0', remote);
  assert.equal(globalThis.fetch.mock.callCount(), 202);
});

test('running the same AI comparison again costs no new calls', async t => {
  let n = 0;
  t.mock.method(globalThis, 'fetch', async () => reply({weights:[40 + (n++ % 5) * 5, 35, 25]}));
  const items = [{controller:'model', budget:4, settings:remote}, {controller:'growth'}];
  const spec = {...plan, steps:8, prompt:'Compare twice', seed:11};
  const first = await planComparison(spec, items);
  const calls = globalThis.fetch.mock.callCount();
  assert.equal(calls, 4);
  const second = await planComparison(spec, items);
  assert.equal(globalThis.fetch.mock.callCount(), calls);
  assert.deepEqual(second.lanes.map(l => l.decisions), first.lanes.map(l => l.decisions));
});

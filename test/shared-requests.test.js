import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { compileScenario, suggest, modelCache } from '../src/model.js';
import { planComparison } from '../src/comparison.js';

const plan = {world: 'office', title: 'Shared office', steps: 6, people: 20};
const reply = x => new Response(JSON.stringify({choices: [{message: {content: typeof x === 'string' ? x : JSON.stringify(x)}}]}));
const remote = {base: 'https://model.invalid/v1', model: 'm'};
// A fetch that answers only when the test lets it, so requests overlap.
function gated(answer) {
  const waiting = [];
  const fetch = async () => new Promise(resolve => waiting.push(() => resolve(answer())));
  return {fetch, waiting, release: () => { while (waiting.length) waiting.shift()(); }};
}
const tick = () => new Promise(r => setImmediate(r));
beforeEach(() => modelCache.clear());

test('two identical requests in flight share one call', async t => {
  const g = gated(() => reply(plan));
  t.mock.method(globalThis, 'fetch', g.fetch);
  const both = Promise.all([compileScenario('Same', remote), compileScenario('Same', remote)]);
  await tick();
  assert.equal(g.waiting.length, 1);
  g.release();
  const [a, b] = await both;
  assert.deepEqual(a, b);
  assert.deepEqual([modelCache.calls, modelCache.hits, modelCache.shared], [1, 1, 1]);
});

test('different requests and cache:false are never shared', async t => {
  const g = gated(() => reply(plan));
  t.mock.method(globalThis, 'fetch', g.fetch);
  const all = Promise.all([compileScenario('One', remote), compileScenario('Two', remote),
    compileScenario('One', {...remote, cache: false}), compileScenario('One', {...remote, model: 'n'})]);
  await tick();
  assert.equal(g.waiting.length, 4);
  g.release();
  await all;
  assert.deepEqual([modelCache.calls, modelCache.shared], [4, 0]);
});

test('a waiting request asks for itself when the first one fails', async t => {
  let n = 0;
  const g = gated(() => n++ ? reply(plan) : reply('not json'));
  t.mock.method(globalThis, 'fetch', g.fetch);
  const first = compileScenario('Retry', remote), second = compileScenario('Retry', remote);
  await tick();
  assert.equal(g.waiting.length, 1);
  g.release();
  await assert.rejects(first, /valid JSON/);
  await tick();
  g.release();
  assert.equal((await second).title, 'Shared office');
  assert.deepEqual([modelCache.calls, modelCache.rejected, modelCache.shared], [2, 1, 0]);
});

test('cancelling a waiting request leaves the shared call running', async t => {
  const g = gated(() => reply(plan));
  t.mock.method(globalThis, 'fetch', g.fetch);
  const stop = new AbortController();
  const first = compileScenario('Cancel', remote), second = compileScenario('Cancel', remote, stop.signal);
  await tick();
  stop.abort();
  await assert.rejects(second, /cancelled/);
  g.release();
  assert.equal((await first).title, 'Shared office');
  assert.equal(modelCache.calls, 1);
});

test('two model lanes with the same settings pay once for each shared state', async t => {
  let asked = 0;
  t.mock.method(globalThis, 'fetch', async () => { asked++; await tick(); return reply({weights: [40, 35, 25]}); });
  const lane = {controller: 'model', budget: 3, settings: remote};
  const run = await planComparison({world: 'office', title: 'Twin lanes', steps: 6, people: 20, seed: 7}, [lane, {...lane}], {request: suggest});
  // Both lanes see the same state, so every decision is asked for once.
  assert.equal(asked, 3);
  assert.deepEqual([modelCache.calls, modelCache.shared], [3, 3]);
  // Sharing changes nothing in the outcome: both lanes record the same decisions.
  assert.equal(run.lanes.length, 2);
  assert.deepEqual(run.lanes[0].decisions, run.lanes[1].decisions);
});

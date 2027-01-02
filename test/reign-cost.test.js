import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { parsePrompt, simulate, begin, advance } from '../src/engine.js';
import { located } from '../src/environment.js';
import { crown } from '../src/multiverse.js';
import { reignCost, requests, rule, modelCache } from '../src/model.js';
import { throneHTML } from '../web/throne.js';

const world = located(parsePrompt('A village of 40 on an island', {seed: 3}));
beforeEach(() => modelCache.clear());

test('the priced request is the one a ruler is sent', async t => {
  const run = begin(crown(world, {ruler: 'caretaker'}));
  let sent;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    sent = JSON.parse(init.body).messages;
    return new Response(JSON.stringify({choices: [{message: {content: JSON.stringify({decree: Object.keys(JSON.parse(sent[1].content).mayDecree)[0]})}}]}));
  });
  await rule(run, {base: 'https://model.invalid/v1', model: 'm'});
  const priced = requests.rule(run);
  assert.equal(priced.instruction, sent[0].content);
  assert.equal(priced.body, sent[1].content);
});

test('a reign is priced one call for each round the ruler decides', () => {
  const run = simulate(crown(world, {ruler: 'caretaker'}));
  const {calls, tokens} = reignCost(run);
  assert.equal(calls, run.frames.length - 1);
  assert.ok(tokens > calls * 500 && tokens < calls * 3000, tokens + ' tokens for ' + calls + ' calls');
});

test('rounds after everyone is gone, or with the chair empty, cost nothing', () => {
  const run = simulate(crown(world, {ruler: 'caretaker'}));
  const full = reignCost(run).calls;
  const emptied = {...run, frames: run.frames.map((f, i) => i === 3 ? {...f, state: {...f.state, people: 0}} : i === 5 ? {...f, realm: {...f.realm, vacant: 2}} : f)};
  assert.equal(reignCost(emptied).calls, full - 2);
});

test('the ruler panel shows the price of a reign only when an AI is connected', () => {
  const run = simulate(world);
  const api = ai => ({settings: () => ai, time: () => 0});
  const priced = throneHTML(api({model: 'm', name: 'Claude Code'}), run);
  const {calls} = reignCost(simulate(crown(world, {ruler: 'caretaker'})));
  assert.match(priced, new RegExp('A reign here takes up to ' + calls + ' calls, about \\d+ thousand input tokens\\.'));
  assert.doesNotMatch(throneHTML(api(null), run), /A reign here takes/);
});

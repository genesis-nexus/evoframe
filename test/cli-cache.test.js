import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { modelCache, MODEL_CACHE_VERSION, compileScenario } from '../src/model.js';

const plan = {world: 'office', title: 'Cached office', steps: 6, people: 20};
const reply = x => JSON.stringify({choices: [{message: {content: JSON.stringify(x)}}]});

// A loopback stand-in for an OpenAI-compatible endpoint that counts requests.
async function mockProvider() {
  let calls = 0;
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', c => { body += c; });
    req.on('end', () => {
      calls++;
      const system = JSON.parse(body).messages[0].content;
      res.setHeader('Content-Type', 'application/json');
      res.end(reply(system.startsWith('Propose') ? {weights: [30 + calls, 40, 30]} : plan));
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return {base: 'http://127.0.0.1:' + server.address().port + '/v1', calls: () => calls, close: () => server.close()};
}
function cli(args, env) {
  return new Promise(resolve => execFile(process.execPath, ['bin/simulate.js', ...args],
    {env: {...process.env, ...env, EVOFRAME_API_KEY: 'fake-key-for-mock'}}, (error, stdout, stderr) => resolve({error, stdout, stderr})));
}

test('a saved cache lets a second CLI run replay with no provider calls', async t => {
  const provider = await mockProvider(), dir = mkdtempSync(join(tmpdir(), 'evoframe-cache-'));
  t.after(() => { provider.close(); rmSync(dir, {recursive: true, force: true}); });
  const env = {EVOFRAME_BASE_URL: provider.base, EVOFRAME_MODEL: 'mock-model'};
  const cache = join(dir, 'cache.json'), args = ['--model', '--proposals', '3', 'Twenty engineers for six weeks', '--cache', cache];
  const first = await cli([...args, '--out', join(dir, 'a.json')], env);
  assert.equal(first.error, null, first.stderr);
  assert.equal(provider.calls(), 4, 'one plan and three proposals');
  assert.match(first.stderr, /Model calls: 4 new, 0 reused\./);
  const saved = JSON.parse(readFileSync(cache, 'utf8'));
  assert.equal(saved.format, MODEL_CACHE_VERSION);
  assert.equal(saved.entries.length, 4);
  assert.ok(!readFileSync(cache, 'utf8').includes('fake-key-for-mock'), 'the key is never saved');
  const second = await cli([...args, '--out', join(dir, 'b.json')], env);
  assert.equal(second.error, null, second.stderr);
  assert.equal(provider.calls(), 4, 'the second run made no calls');
  assert.match(second.stderr, /Model calls: 0 new, 4 reused\./);
  assert.equal(readFileSync(join(dir, 'b.json'), 'utf8'), readFileSync(join(dir, 'a.json'), 'utf8'));
});

test('the CLI refuses a cache without a model or with a foreign file', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'evoframe-cache-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  assert.match((await cli(['--cache', join(dir, 'c.json'), 'An office'], {})).stderr, /--cache with --model/);
  writeFileSync(join(dir, 'other.json'), '{"hello":1}');
  const r = await cli(['--model', '--cache', join(dir, 'other.json'), 'An office'], {EVOFRAME_BASE_URL: 'http://127.0.0.1:9/v1', EVOFRAME_MODEL: 'm'});
  assert.match(r.stderr, /model cache file/);
});

test('loaded replies are validated again before use and replaced when they fail', async t => {
  modelCache.clear();
  t.mock.method(globalThis, 'fetch', async () => new Response(reply(plan)));
  const settings = {base: 'https://model.invalid/v1', model: 'm'};
  await compileScenario('Edited cache', settings);
  const saved = modelCache.save();
  saved.entries[0][1] = JSON.stringify({world: 'city', steps: 500000});
  saved.entries.push(['not', 3], 'junk');
  modelCache.clear();
  assert.equal(modelCache.load(saved), 1, 'malformed entries are skipped');
  // The edited reply fails validation, so it is dropped and the model is asked again.
  assert.equal((await compileScenario('Edited cache', settings)).title, 'Cached office');
  assert.equal(globalThis.fetch.mock.callCount(), 2);
  assert.equal(modelCache.hits, 0);
  assert.throws(() => modelCache.load({entries: []}), /model cache file/);
  modelCache.clear();
});

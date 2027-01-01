import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { compileScenario, modelCache } from '../src/model.js';

const plan = {world: 'office', title: 'Counted office', steps: 6, people: 20};
const reply = (x, usage) => JSON.stringify({choices: [{message: {content: typeof x === 'string' ? x : JSON.stringify(x)}}], ...(usage ? {usage} : {})});
const remote = {base: 'https://model.invalid/v1', model: 'm'};
beforeEach(() => modelCache.clear());

test('a reply that fails validation still counts as a call', async t => {
  const answers = [reply('not json'), reply({world: 'city', steps: 500000}), reply(plan)];
  t.mock.method(globalThis, 'fetch', async () => new Response(answers.shift()));
  await assert.rejects(compileScenario('Count me', remote));
  await assert.rejects(compileScenario('Count me', remote));
  await compileScenario('Count me', remote);
  assert.deepEqual([modelCache.calls, modelCache.rejected, modelCache.misses], [3, 2, 1]);
});

test('calls made with cache:false are counted too', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(reply(plan)));
  await compileScenario('Fresh', {...remote, cache: false});
  await compileScenario('Fresh', {...remote, cache: false});
  assert.deepEqual([modelCache.calls, modelCache.misses, modelCache.hits], [2, 0, 0]);
});

test('token usage reported by the endpoint is added up, and nonsense is ignored', async t => {
  const answers = [reply(plan, {prompt_tokens: 812, completion_tokens: 64}), reply(plan, {prompt_tokens: -5, completion_tokens: 'x'}), reply(plan)];
  t.mock.method(globalThis, 'fetch', async () => new Response(answers.shift()));
  for (const p of ['A', 'B', 'C']) await compileScenario(p, remote);
  assert.deepEqual([modelCache.calls, modelCache.reported, modelCache.inputTokens, modelCache.outputTokens], [3, 1, 812, 64]);
  modelCache.clear();
  assert.deepEqual([modelCache.calls, modelCache.inputTokens, modelCache.reported], [0, 0, 0]);
});

test('the CLI prints the tokens the provider reported', async t => {
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', c => { body += c; });
    req.on('end', () => {
      const proposal = JSON.parse(body).messages[0].content.startsWith('Propose');
      res.setHeader('Content-Type', 'application/json');
      res.end(reply(proposal ? {weights: [40, 35, 25]} : plan, {prompt_tokens: 100, completion_tokens: 10}));
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  const env = {...process.env, EVOFRAME_BASE_URL: 'http://127.0.0.1:' + server.address().port + '/v1', EVOFRAME_MODEL: 'mock', EVOFRAME_API_KEY: 'fake-key-for-mock'};
  const {stderr} = await new Promise(resolve => execFile(process.execPath, ['bin/simulate.js', '--model', '--proposals', '2', 'Twenty engineers for six weeks'],
    {env}, (error, stdout, stderr) => resolve({error, stderr})));
  assert.match(stderr, /Model calls: 3 new, 0 reused\. The provider reported 300 input and 30 output tokens\./);
});

test('one summary line serves the CLI and the player', async t => {
  const {usageSummary} = await import('../src/model.js');
  assert.equal(usageSummary(), '', 'nothing to say before any call');
  const answers = [reply('not json'), reply(plan, {prompt_tokens: 50, completion_tokens: 5}), reply(plan, {prompt_tokens: 60, completion_tokens: 6})];
  t.mock.method(globalThis, 'fetch', async () => new Response(answers.shift()));
  await assert.rejects(compileScenario('Line A', remote));
  await compileScenario('Line A', remote);
  await compileScenario('Line B', remote);
  await compileScenario('Line B', remote);
  // Three replies came back, one was rejected and one request was answered from the cache.
  assert.match(usageSummary(), /^Model calls: 3 new \(1 rejected\), 1 reused\. About \d+ input and \d+ output tokens \(the provider reported 110 and 11 for 2 of them\)\.$/);
});

test('the player shows the summary in the inspector', async () => {
  const {readFileSync} = await import('node:fs');
  const app = readFileSync(new URL('../web/app.js', import.meta.url), 'utf8');
  assert.match(app, /import \{[^}]*\busageSummary\b[^}]*\} from '\.\.\/src\/model\.js';/);
  assert.match(app, /const spent=usageSummary\(\);\s*if\(spent\)html\+='<small class="spend">'\+esc\(spent\)\+'<\/small>';/);
});

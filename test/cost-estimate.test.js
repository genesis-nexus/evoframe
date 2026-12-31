import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { requests, tokensFor } from '../src/model.js';
import { parsePrompt, begin } from '../src/engine.js';

const plan = {world: 'office', title: 'Priced office', steps: 6, people: 20};
const reply = x => JSON.stringify({choices: [{message: {content: JSON.stringify(x)}}]});
const cli = (args, env = process.env) => new Promise(resolve =>
  execFile(process.execPath, ['bin/simulate.js', ...args], {env}, (error, stdout, stderr) => resolve({error, stdout, stderr})));
// A mock endpoint that counts what it was sent, as the provider would bill it.
async function endpoint(t) {
  const seen = [];
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', c => { body += c; });
    req.on('end', () => {
      const {messages} = JSON.parse(body);
      seen.push(messages[0].content.length + messages[1].content.length);
      res.setHeader('Content-Type', 'application/json');
      res.end(reply(messages[0].content.startsWith('Propose') ? {weights: [40, 35, 25]} : plan));
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  return {seen, env: {...process.env, EVOFRAME_BASE_URL: 'http://127.0.0.1:' + server.address().port + '/v1', EVOFRAME_MODEL: 'mock'}};
}

test('request text is built the same way it is sent', () => {
  const run = begin(parsePrompt('Twenty engineers for six weeks'));
  const r = requests.suggest(run);
  assert.match(r.instruction, /^Propose one strategy/);
  assert.equal(JSON.parse(r.body).next, 1);
  assert.equal(tokensFor([{instruction: 'abcd', body: 'efgh'}]), 2);
  assert.equal(tokensFor([]), 0);
});

test('an estimate sends nothing and matches the calls the run then makes', async t => {
  const {seen, env} = await endpoint(t);
  const args = ['--model', '--proposals', '3', 'Twenty engineers for six weeks'];
  const priced = await cli([...args, '--estimate'], env);
  assert.equal(priced.error, null);
  assert.equal(seen.length, 0);
  const [, calls, tokens] = priced.stdout.match(/up to (\d+) model calls with about (\d+) input tokens/);
  const real = await cli(args, env);
  assert.equal(real.error, null);
  assert.equal(seen.length, Number(calls));
  // The scenario the model returns differs from the local reading, so tokens are close, not exact.
  const sent = Math.round(seen.reduce((a, b) => a + b, 0) / 4);
  assert.ok(Math.abs(sent - Number(tokens)) < sent * 0.25, sent + ' sent, ' + tokens + ' estimated');
});

test('a long run is priced without a key, a sign-in or a checkpoint', async () => {
  const env = {...process.env, EVOFRAME_BASE_URL: '', EVOFRAME_MODEL: ''};
  const prompt = '32 villagers on an island with limited food. Natural disasters may strike at random. A 2-hour run.';
  const small = await cli(['--claude', '--long', '--budget', '6', '--estimate', '--checkpoint', 'never-written.json', prompt], env);
  assert.equal(small.error, null);
  const [, calls] = small.stdout.match(/up to (\d+) model calls?/);
  assert.ok(Number(calls) >= 1 && Number(calls) <= 6);
  const {existsSync} = await import('node:fs');
  assert.equal(existsSync('never-written.json'), false);
});

test('--estimate is refused where it cannot apply', async () => {
  for (const args of [['--estimate', 'x'], ['--model', '--estimate', '--out', 'x.json', 'x'], ['--model', '--estimate', '--input', 'run.json']]) {
    const {error, stderr} = await cli(args);
    assert.ok(error);
    assert.match(stderr, /Use --estimate with --model or --claude/);
  }
});

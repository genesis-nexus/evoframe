import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const prompt = 'A village of 40 on an island';
const cli = (args, env = process.env) => new Promise(resolve =>
  execFile(process.execPath, ['bin/simulate.js', ...args], {env, maxBuffer: 1 << 26}, (error, stdout, stderr) => resolve({error, stdout, stderr})));
// A mock endpoint that plans an island village and then rules it, round by round.
async function endpoint(t, {fail = () => false} = {}) {
  const seen = {plan: 0, rule: 0};
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', c => { body += c; });
    req.on('end', () => {
      const [system, user] = JSON.parse(body).messages;
      res.setHeader('Content-Type', 'application/json');
      if (!system.content.startsWith('You rule')) {
        seen.plan++;
        return res.end(JSON.stringify({choices: [{message: {content: JSON.stringify({world: 'island', title: 'Ruled isle', steps: 8, people: 40})}}]}));
      }
      seen.rule++;
      const brief = JSON.parse(user.content);
      if (fail(brief.round)) { res.statusCode = 500; return res.end('{}'); }
      const decree = Object.keys(brief.mayDecree)[0];
      res.end(JSON.stringify({choices: [{message: {content: JSON.stringify({decree, say: 'Round ' + brief.round + ' is mine.'})}}]}));
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  return {seen, env: {...process.env, EVOFRAME_BASE_URL: 'http://127.0.0.1:' + server.address().port + '/v1', EVOFRAME_MODEL: 'mock'}};
}

test('the built-in ruler reigns offline, with a rule book', async () => {
  const {error, stdout} = await cli(['--ruler', 'caretaker', '--rule', 'bread', '--rule', 'Nobody may leave the island', '--seed', '3', prompt]);
  assert.equal(error, null);
  const recipe = JSON.parse(stdout);
  assert.deepEqual(recipe.spec.realm, {ruler: 'caretaker', rules: ['bread', 'Nobody may leave the island']});
  assert.deepEqual(recipe.proposals, {});
});

test('an AI ruler is asked once a round, and its reign replays offline', async t => {
  const {seen, env} = await endpoint(t);
  const {error, stdout, stderr} = await cli(['--model', '--ruler', 'general', prompt], env);
  assert.equal(error, null, stderr);
  const recipe = JSON.parse(stdout);
  const rounds = recipe.spec.steps;
  assert.equal(seen.plan, 1);
  assert.equal(seen.rule, rounds);
  assert.equal(Object.keys(recipe.proposals).length, rounds);
  assert.match(stderr, new RegExp('Model calls: ' + (rounds + 1) + ' new'));
  // The file carries every decree, so it plays back the same reign with no calls.
  const file = join(mkdtempSync(join(tmpdir(), 'evoframe-reign-')), 'reign.json');
  writeFileSync(file, stdout);
  const again = await cli(['--input', file]);
  assert.equal(again.error, null, again.stderr);
  assert.deepEqual(JSON.parse(again.stdout).proposals, recipe.proposals);
  assert.equal(seen.rule, rounds);
});

test('a round with no answer goes to the built-in ruler, and three in a row end the asking', async t => {
  const {seen, env} = await endpoint(t, {fail: round => round === 2 || round >= 4});
  const {error, stdout, stderr} = await cli(['--model', '--ruler', 'merchant', prompt], env);
  assert.equal(error, null, stderr);
  const recipe = JSON.parse(stdout);
  assert.match(stderr, /Round 2: no answer/);
  assert.match(stderr, /The built-in ruler finishes the reign\./);
  // Rounds 1 and 3 were answered. Rounds 4, 5 and 6 were asked and missed, then no more.
  assert.deepEqual(Object.keys(recipe.proposals).map(Number), [1, 3]);
  assert.equal(seen.rule, 6);
  assert.equal(recipe.spec.steps, 8);
});

test('--ruler is refused where it cannot apply', async () => {
  const cases = [
    [['--ruler', 'king', prompt], /Choose a ruler: caretaker, builder, merchant, general\./],
    [['--ruler', 'builder', 'A small office of 20 for six weeks'], /A ruler needs a place with a public/],
    [['--ruler', 'builder', '--compare', 'growth,fixed', prompt], /Use --ruler for a new single run/],
    [['--rule', 'bread', prompt], /Use --rule with --ruler\./],
    [['--claude', prompt], /Use --claude with --long or --ruler\./]
  ];
  for (const [args, message] of cases) {
    const {error, stderr} = await cli(args);
    assert.ok(error, args.join(' '));
    assert.match(stderr, message);
  }
});

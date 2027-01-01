import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from '../bin/serve.js';
import { askPlan, findPlans } from '../bin/plans.js';
import { codexTransport } from '../bin/codex-transport.js';

const PAGE = '<!doctype html><html><head><title>x</title></head><body></body></html>';
function call(port, path, {method = 'GET', headers = {}, body} = {}) {
  return new Promise((resolve, reject) => {
    const r = request({port, host: '127.0.0.1', path, method, headers: {host: '127.0.0.1:' + port, ...headers}}, res => {
      let text = '';
      res.on('data', d => { text += d; }).on('end', () => resolve({status: res.statusCode, text}));
    });
    r.on('error', reject);
    r.end(body);
  });
}
async function started(t, options) {
  const server = serve(PAGE, options);
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => server.close());
  const port = server.address().port, page = await call(port, '/');
  return {port, secret: page.text.match(/evoframe-local" content="(\w+)"/)[1]};
}

test('the local server answers only the page that it served', async t => {
  let asked = 0;
  const {port, secret} = await started(t, {ask: async q => { asked++; return JSON.stringify(q.via); }, find: async () => [{id: 'claude', signedIn: true}]});
  const body = JSON.stringify({via: 'claude', model: 'haiku', instruction: 'x', body: 'y'}), post = {method: 'POST', body};
  assert.equal((await call(port, '/ai/ask', post)).status, 403, 'no secret');
  assert.equal((await call(port, '/ai/ask', {...post, headers: {'x-evoframe': 'f'.repeat(secret.length)}})).status, 403, 'a wrong secret');
  assert.equal((await call(port, '/ai/ask', {...post, headers: {'x-evoframe': secret, origin: 'https://example.com'}})).status, 403, 'another site');
  assert.equal((await call(port, '/', {headers: {host: 'evil.example:' + port}})).status, 403, 'a name that points here');
  assert.equal(asked, 0);
  assert.deepEqual(JSON.parse((await call(port, '/ai/ask', {...post, headers: {'x-evoframe': secret, origin: 'http://127.0.0.1:' + port}})).text), {reply: '"claude"'});
  assert.equal(JSON.parse((await call(port, '/ai/plans', {headers: {'x-evoframe': secret}})).text).plans[0].id, 'claude');
  assert.equal((await call(port, '/ai/ask', {method: 'POST', body: 'x'.repeat(90000), headers: {'x-evoframe': secret}})).status, 502);
  assert.equal((await call(port, '/package.json')).status, 404);
});

test('a plan is asked by name only, with a plain model name', () => {
  assert.throws(() => askPlan({via: '__proto__', model: 'a', instruction: '', body: ''}), /Unknown plan/);
  assert.throws(() => askPlan({via: 'claude', model: '--dangerous flag', instruction: '', body: ''}), /Choose a model/);
});

test('the Codex transport runs one turn in an empty folder and reads its last message', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'evoframe-codex-')), log = join(dir, 'log.json'), bin = join(dir, 'codex');
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  writeFileSync(bin, '#!/usr/bin/env node\nconst a=process.argv.slice(2),fs=require("fs");if(a[0]==="login"){console.log("Logged in using ChatGPT as someone@example.com");process.exit(0);}let i="";process.stdin.on("data",d=>i+=d).on("end",()=>{fs.writeFileSync(' +
    JSON.stringify(log) + ',JSON.stringify({a,i,cwd:process.cwd()}));fs.writeFileSync(a[a.indexOf("--output-last-message")+1],"{\\"decree\\":\\"farm\\"}");});\n');
  chmodSync(bin, 0o755);
  assert.equal(await codexTransport({command: bin})({model: 'default', instruction: 'Rule', body: '{"round":1}'}), '{"decree":"farm"}');
  const seen = JSON.parse(readFileSync(log, 'utf8'));
  for (const flag of ['exec', '--ephemeral', '--ignore-user-config', '--skip-git-repo-check', 'read-only']) assert.ok(seen.a.includes(flag), flag);
  assert.ok(!seen.a.includes('--model'));
  assert.match(seen.i, /^Rule[\s\S]*\{"round":1\}$/);
  assert.ok(!existsSync(seen.cwd));
  await assert.rejects(codexTransport({command: join(dir, 'missing')})({model: 'default', instruction: '', body: ''}), /not installed/);
  process.env.EVOFRAME_CODEX_BIN = bin;
  process.env.EVOFRAME_CLAUDE_BIN = join(dir, 'missing');
  t.after(() => { delete process.env.EVOFRAME_CODEX_BIN; delete process.env.EVOFRAME_CLAUDE_BIN; });
  const [claude, codex] = await findPlans();
  assert.equal(claude.installed, false);
  assert.equal(codex.signedIn, true);
  assert.ok(!JSON.stringify(codex).includes('example.com'), 'the account stays private');
});

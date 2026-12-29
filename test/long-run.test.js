import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parsePrompt, simulate, recipe, validateSpec } from '../src/engine.js';
import { compare } from '../src/comparison.js';
import { importRun } from '../src/trace.js';
import { located } from '../src/environment.js';
import { MAX_STEPS, MAX_EVENTS } from '../src/scenario.js';
import { eras, CAPACITY } from '../src/eras.js';
import { longRun, advisorPolicy, situation, adviceMemory, rememberAdvice } from '../src/advisor.js';
import { advise, modelCache } from '../src/model.js';
import { claudeTransport } from '../bin/claude-transport.js';
import { computeLong, callTool, saveRun } from '../bin/assistant.js';

const island = '32 villagers on an island with limited food. Natural disasters may strike at random. Run 1600 generations.';
// A stand-in advisor: protect when low, otherwise grow a little.
const answer = b => b.state.health < 40 || b.state.stock < 35 ? [30, 60, 10] : b.reason === 'event' ? [35, 50, 15] : [40, 30, 30];
function finish(spec, options = {}) {
  const advice = [];
  let r;
  while ((r = longRun(spec, advice, options)).pending) advice.push(answer(r.pending.briefing));
  return {r, advice};
}

test('a long prompt lasts thousands of generations and a short one parses as before', () => {
  const long = parsePrompt(island);
  assert.equal(long.steps, 1600);
  assert.equal(long.capacity, CAPACITY);
  assert.ok(long.events.filter(e => e.duration >= 30).length >= 10, 'a long run has eras');
  assert.equal(parsePrompt('A coastal city of 120 residents. A 2-hour run.').steps, 1600);
  assert.equal(parsePrompt('40 engineers. Run 5000 weeks.').steps, MAX_STEPS);
  const short = parsePrompt('32 villagers on an island. A storm in season 4. Run 8 generations.');
  assert.equal(short.capacity, undefined);
  assert.deepEqual(short.events.map(e => e.effect), ['storm']);
  assert.throws(() => validateSpec({world: 'island', steps: MAX_STEPS + 1}));
  assert.throws(() => validateSpec({world: 'island', steps: 200, events: Array.from({length: MAX_EVENTS + 1}, () => ({at: 1, effect: 'aid'}))}));
});

test('eras come from the seed, stay apart and keep storms short', () => {
  const a = eras('island', 2000, 7), b = eras('island', 2000, 7), c = eras('island', 2000, 8);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.deepEqual(eras('island', 120, 7), []);
  for (const [i, e] of a.entries()) {
    assert.ok(e.duration >= 1 && e.duration <= 110 && e.force < 1);
    if (e.effect === 'storm') assert.ok(e.duration <= 50);
    if (i) assert.ok(e.at >= a[i - 1].at + a[i - 1].duration, 'eras do not overlap');
  }
  // A long office keeps its own names.
  assert.ok(eras('office', 2000, 3).some(e => ['Strong market', 'Budget squeeze', 'Crunch season', 'Hiring wave', 'Turbulent quarter'].includes(e.name)));
});

test('a ceiling keeps a long city from growing without end, and old runs ignore it', () => {
  const spec = located(parsePrompt('A coastal city of 120 residents needs reliable power. Run 1600 months.'));
  const run = simulate(spec);
  assert.ok(Math.max(...run.frames.map(f => f.state.people)) <= spec.people * spec.capacity * 1.02);
  const open = simulate({...spec, capacity: undefined, events: [], steps: 900});
  assert.ok(open.frames.at(-1).state.people > spec.people * spec.capacity);
});

test('long runs and long comparisons replay from their recordings', () => {
  const run = simulate(located(parsePrompt(island)));
  assert.equal(run.format, 'evoframe/4');
  assert.deepEqual(importRun(JSON.stringify(recipe(run))).frames.at(-1), run.frames.at(-1));
  const c = compare(located(parsePrompt('40 engineers in Colombo. Run 300 weeks.')), [{controller: 'growth'}, {controller: 'resilience'}]);
  assert.equal(c.format, 'evoframe/comparison-3');
  assert.deepEqual(importRun(JSON.stringify(recipe(c))).lanes.map(l => l.frames.at(-1).state), c.lanes.map(l => l.frames.at(-1).state));
});

test('the advisor asks only at key moments, within budget, and the search stays in charge', () => {
  const spec = located(parsePrompt(island));
  const {r, advice} = finish(spec);
  const {stats, points} = r;
  assert.equal(points[0].reason, 'start');
  assert.ok(stats.calls <= advisorDefaultsBudget());
  assert.equal(stats.calls, advice.length);
  assert.ok(points.every((p, i) => !i || p.at - points[i - 1].at >= 20), 'points keep at least half the gap apart');
  assert.ok(points.length < spec.steps / 15);
  assert.ok(stats.selected <= stats.offered && stats.offered <= stats.calls * 20 + stats.reused * 20 + 20);
  // Every winner is still one of the twelve candidates the evaluator scored.
  assert.ok(r.run.frames.slice(1).every(f => f.candidates.length === 12 && f.candidates[0].score === Math.max(...f.candidates.map(c => c.score))));
  // The budget is spread out: a few calls are always left for the second half.
  assert.ok(points.filter(p => p.source === 'model' && p.at > spec.steps / 2).length >= 3);
});
const advisorDefaultsBudget = () => advisorPolicy().budget;

test('the same advice replays the same run, so a stopped run resumes without new calls', () => {
  const spec = located(parsePrompt(island));
  const {r, advice} = finish(spec);
  const again = longRun(spec, advice);
  assert.equal(again.pending, null);
  assert.deepEqual(recipe(again.run), recipe(r.run));
  // Halfway through, the replay stops at the same point the full run answered next.
  const half = longRun(spec, advice.slice(0, 5));
  assert.equal(half.pending.t, r.points.filter(p => p.source === 'model')[5].at);
  assert.throws(() => longRun(spec, [...advice, [1, 1, 1]]), /more advice/);
  // A saved recording replays offline with no advisor at all.
  assert.deepEqual(importRun(JSON.stringify(recipe(r.run))).frames.at(-1).state, r.run.frames.at(-1).state);
});

test('similar moments reuse earlier advice, and saved advice spares calls in a later run', () => {
  const spec = located(parsePrompt('40 deer in a forest. Run 1600 seasons.'));
  const {r} = finish(spec);
  assert.ok(r.stats.reused > 0);
  const off = finish(spec, {reuse: false}).r;
  assert.equal(off.stats.reused, 0);
  const memory = adviceMemory();
  assert.ok(rememberAdvice(memory, r) > 0);
  const later = finish(located(parsePrompt('40 deer in a forest. Run 1600 seasons.', {seed: 99})), {memory});
  assert.ok(later.r.stats.remembered > 0);
  assert.ok(situation(r.run, 10).startsWith('wild|'));
});

test('a budget of zero runs the search alone with no decision points answered', () => {
  const spec = located(parsePrompt(island));
  const r = longRun(spec, [], {budget: 0});
  assert.equal(r.pending, null);
  assert.equal(r.stats.calls, 0);
  assert.deepEqual(r.run.frames.at(-1).state, simulate(spec).frames.at(-1).state);
  assert.throws(() => advisorPolicy({gap: 2}));
});

test('advice goes through a transport, is checked and is cached like other requests', async () => {
  modelCache.clear();
  let asked = 0;
  const transport = async ({instruction, body}) => { asked++; assert.match(instruction, /decision point/); JSON.parse(body); return '{"weights":[20,70,10],"activity":"Sandbag the shore"}'; };
  const spec = located(parsePrompt(island)), pending = longRun(spec).pending;
  const settings = {via: 'test', model: 'stand-in', transport};
  assert.deepEqual(await advise(pending.briefing, settings), {weights: [.2, .7, .1], activity: 'Sandbag the shore'});
  await advise(pending.briefing, settings);
  assert.equal(asked, 1);
  assert.equal(modelCache.hits, 1);
  await assert.rejects(advise(pending.briefing, {...settings, cache: false, transport: async () => '{"weights":[0,0,0]}'}));
  modelCache.clear();
});

test('the Claude Code transport runs one bare turn from an empty folder', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'evoframe-claude-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const log = join(dir, 'log.json'), bin = join(dir, 'claude');
  writeFileSync(bin, '#!/usr/bin/env node\nlet i="";process.stdin.on("data",d=>i+=d).on("end",()=>{require("fs").writeFileSync(' + JSON.stringify(log) +
    ',JSON.stringify({args:process.argv.slice(2),cwd:process.cwd(),input:i}));console.log(JSON.stringify({type:"result",is_error:false,result:"{\\"weights\\":[1,2,3]}",usage:{input_tokens:100,output_tokens:9}}));});\n');
  chmodSync(bin, 0o755);
  const reply = await claudeTransport({command: bin})({model: 'haiku', instruction: 'Return JSON', body: '{"turn":1}'});
  assert.equal(reply, '{"weights":[1,2,3]}');
  const seen = JSON.parse(readFileSync(log, 'utf8'));
  assert.deepEqual(seen.args.slice(0, 3), ['-p', '--model', 'haiku']);
  for (const flag of ['--tools', '--strict-mcp-config', '--no-session-persistence', '--setting-sources']) assert.ok(seen.args.includes(flag), flag);
  assert.equal(seen.args[seen.args.indexOf('--tools') + 1], '');
  assert.equal(seen.input, '{"turn":1}');
  assert.ok(!existsSync(seen.cwd), 'the empty folder is removed');
  await assert.rejects(claudeTransport({command: join(dir, 'missing')})({model: 'haiku', instruction: 'x', body: '{}'}), /not installed/);
});

test('an assistant drives a long run with a few tool calls and exports it', t => {
  const scenario = '30 astronauts on Mars. A dust storm every 200 sols. A 2-hour run.';
  const advice = [];
  let report, calls = 0;
  while (!(report = JSON.parse(callTool('evoframe_long_run', {scenario, advice}).content[0].text)).complete) {
    calls++;
    assert.ok(JSON.stringify(report.next).length < 1200, 'a briefing stays short');
    advice.push(answer(report.next));
  }
  assert.ok(calls >= 1 && calls <= 16);
  assert.equal(report.turns, 1600);
  assert.ok(report.searchAlone && report.state && report.timeline.length === 11);
  assert.throws(() => callTool('evoframe_long_run', {scenario, advice, extra: 1}), /schema/);
  assert.throws(() => computeLong({scenario, advice, steps: 50}), /steps/);
  const dir = mkdtempSync(join(tmpdir(), 'evoframe-long-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const files = saveRun(computeLong({scenario, advice}), dir, '<html><head></head><body><!--EVOFRAME_REPLAY--></body></html>');
  const saved = JSON.parse(readFileSync(files.recipe, 'utf8'));
  assert.equal(saved.format, 'evoframe/4');
  assert.equal(importRun(JSON.stringify(saved)).frames.length, 1601);
});

function cli(args, env = {}) {
  return new Promise(resolve => execFile(process.execPath, ['bin/simulate.js', ...args], {env: {...process.env, ...env}},
    (error, stdout, stderr) => resolve({error, stdout, stderr})));
}
test('the CLI runs a long experiment through Claude Code, checkpoints it and resumes after a failure', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'evoframe-long-cli-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const bin = join(dir, 'claude'), count = join(dir, 'count');
  // Answers like the stand-in above, and fails from the fifth call on while FAIL is set.
  writeFileSync(bin, '#!/usr/bin/env node\nconst fs=require("fs");let n=fs.existsSync(' + JSON.stringify(count) + ')?+fs.readFileSync(' + JSON.stringify(count) + ',"utf8"):0;fs.writeFileSync(' + JSON.stringify(count) +
    ',String(n+1));if(process.env.FAIL&&n>=4){console.error("limit reached");process.exit(1);}\nlet i="";process.stdin.on("data",d=>i+=d).on("end",()=>{const b=JSON.parse(i),s=b.state;' +
    'const w=s.health<40||s.stock<35?[30,60,10]:b.reason==="event"?[35,50,15]:[40,30,30];console.log(JSON.stringify({type:"result",is_error:false,result:JSON.stringify({weights:w}),usage:{input_tokens:200,output_tokens:9}}));});\n');
  chmodSync(bin, 0o755);
  const env = {EVOFRAME_CLAUDE_BIN: bin};
  const whole = await cli([island, '--long', '--claude', '--out', join(dir, 'whole.json')], env);
  assert.equal(whole.error, null, whole.stderr);
  assert.match(whole.stderr, /Advisor: \d+ calls/);
  writeFileSync(count, '0');
  const ck = join(dir, 'run.ckpt.json');
  const broken = await cli([island, '--long', '--claude', '--checkpoint', ck, '--out', join(dir, 'resumed.json')], {...env, FAIL: '1'});
  assert.notEqual(broken.error, null);
  assert.equal(JSON.parse(readFileSync(ck, 'utf8')).advice.length, 4);
  const resumed = await cli(['--long', '--claude', '--checkpoint', ck, '--out', join(dir, 'resumed.json')], env);
  assert.equal(resumed.error, null, resumed.stderr);
  assert.match(resumed.stderr, /Resuming with 4 saved decisions/);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'resumed.json'), 'utf8')), JSON.parse(readFileSync(join(dir, 'whole.json'), 'utf8')));
  const alone = await cli([island, '--long', '--out', join(dir, 'alone.json')]);
  assert.equal(alone.error, null, alone.stderr);
  assert.match(alone.stderr, /Advisor: 0 calls/);
  assert.match((await cli([island, '--claude'])).stderr, /Use --claude with --long/);
});

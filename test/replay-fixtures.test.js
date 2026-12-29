import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { importRun } from '../src/trace.js';
import { recipe } from '../src/engine.js';

// Every bundled example must replay offline: import, save a recipe, import it again,
// and land on exactly the same states without touching a provider.
const dir = new URL('../examples/', import.meta.url);
const examples = readdirSync(dir).filter(f => /\.jsonl?$/.test(f)).sort();
const digest = f => createHash('sha256').update(readFileSync(new URL(f, dir))).digest('hex');

// Returns a description of the first difference, or null when two runs match turn by turn.
function firstMismatch(a, b) {
  if (a.format !== b.format) return 'format ' + a.format + ' became ' + b.format;
  if (a.trace) {
    if (a.metric !== b.metric) return 'selected metric ' + a.metric + ' became ' + b.metric;
    if (a.trace.length !== b.trace.length) return 'trace length ' + a.trace.length + ' became ' + b.trace.length;
    for (let i = 0; i < a.trace.length; i++) {
      const x = a.trace[i], y = b.trace[i];
      for (const k of ['iteration', 'child_id', 'parent_id', 'island_id'])
        if (x[k] !== y[k]) return 'trace record ' + (i + 1) + ' ' + k + ' ' + JSON.stringify(x[k]) + ' became ' + JSON.stringify(y[k]);
      if (JSON.stringify(x.child_metrics) !== JSON.stringify(y.child_metrics)) return 'trace record ' + (i + 1) + ' child metrics differ';
      if (JSON.stringify(a.frames[i].state) !== JSON.stringify(b.frames[i].state)) return 'trace record ' + (i + 1) + ' state differs';
    }
    return null;
  }
  const lanes = r => r.lanes ?? [{ name: 'run', frames: r.frames }];
  const la = lanes(a), lb = lanes(b);
  if (la.length !== lb.length) return 'lane count ' + la.length + ' became ' + lb.length;
  for (let l = 0; l < la.length; l++) {
    const fa = la[l].frames, fb = lb[l].frames, name = 'lane ' + (l + 1) + ' (' + la[l].name + ')';
    for (let t = 0; t < Math.max(fa.length, fb.length); t++) {
      if (!fa[t] || !fb[t]) return name + ' ends at turn ' + (Math.min(fa.length, fb.length) - 1) + ' in one replay';
      if (JSON.stringify(fa[t].state) !== JSON.stringify(fb[t].state))
        return name + ' turn ' + fa[t].t + ' state ' + JSON.stringify(fa[t].state) + ' became ' + JSON.stringify(fb[t].state);
      const pick = f => f.candidates?.[0]?.genes;
      if (JSON.stringify(pick(fa[t])) !== JSON.stringify(pick(fb[t]))) return name + ' turn ' + fa[t].t + ' chose a different policy';
    }
  }
  return null;
}

function roundTrip(source, metric) {
  const first = importRun(source, metric), saved = JSON.stringify(recipe(first));
  const second = importRun(saved);
  return { first, saved, second, resaved: JSON.stringify(recipe(second)) };
}

test('the bundled examples cover every recording format', () => {
  const formats = new Set(examples.map(f => importRun(readFileSync(new URL(f, dir), 'utf8')).format));
  for (const f of ['evoframe/1', 'evoframe/comparison-1', 'evoframe/trace-1']) assert.ok(formats.has(f), 'no example uses ' + f);
});

test('every example replays offline through a saved recipe', async t => {
  const before = Object.fromEntries(examples.map(f => [f, digest(f)]));
  const realFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = () => { calls++; throw Error('A replay attempted a provider call.'); };
  try {
    for (const f of examples) await t.test(f, () => {
      const source = readFileSync(new URL(f, dir), 'utf8');
      const { first, saved, second, resaved } = roundTrip(source);
      assert.equal(firstMismatch(first, second), null, f + ': ' + firstMismatch(first, second));
      assert.equal(resaved, saved, f + ': a second save changed the recipe');
      if (!f.endsWith('.jsonl')) {
        // Recorded decisions survive the trip unchanged.
        const original = JSON.parse(source), r = JSON.parse(saved);
        assert.deepEqual(r.proposals ?? r.lanes, original.proposals ?? original.lanes, f + ': recorded decisions changed');
      }
    });
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.equal(calls, 0, 'replays attempted ' + calls + ' provider calls');
  for (const f of examples) assert.equal(digest(f), before[f], f + ' was rewritten');
});

test('traces keep a selected metric and their lineage through a recipe', () => {
  for (const f of examples.filter(x => x.endsWith('.jsonl'))) {
    const source = readFileSync(new URL(f, dir), 'utf8');
    for (const metric of importRun(source).keys) {
      const { first, second } = roundTrip(source, metric);
      assert.equal(second.metric, metric, f + ': metric ' + metric + ' was not kept');
      assert.equal(firstMismatch(first, second), null, f + ' (' + metric + '): ' + firstMismatch(first, second));
    }
  }
});

test('mismatch reports name the first differing turn and trace record', () => {
  const run = importRun(readFileSync(new URL('three-bosses.json', dir), 'utf8'));
  const copy = structuredClone(run);
  copy.lanes[1].frames[7].state.people += 1;
  copy.lanes[1].frames[9].state.people += 1;
  assert.match(firstMismatch(run, copy), /^lane 2 \(.+\) turn 7 state/);
  const trace = importRun(readFileSync(new URL('openevolve.jsonl', dir), 'utf8'));
  const changed = structuredClone(trace);
  changed.trace[4].parent_id = 'elsewhere';
  assert.match(firstMismatch(trace, changed), /^trace record 5 parent_id/);
  changed.metric = 'latency';
  assert.match(firstMismatch(trace, changed), /selected metric/);
});

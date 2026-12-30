import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importRun } from '../src/trace.js';
import { recipe } from '../src/engine.js';
import { turns, fixturePath } from '../bin/goldens.js';

// One saved recording per format, with the states it reached when it was made. Replaying
// them today must land on the same states, so an engine change cannot silently
// reinterpret recordings that people have already saved.
const {fixtures} = JSON.parse(readFileSync(fixturePath, 'utf8'));
const KEYS = ['people', 'stock', 'health', 'backlog', 'build'];

function firstDifference(saved, now) {
  if (saved.length !== now.length) return 'lane count ' + saved.length + ' became ' + now.length;
  for (let l = 0; l < saved.length; l++) {
    for (let i = 0; i < Math.max(saved[l].length, now[l].length); i++) {
      const a = saved[l][i], b = now[l][i];
      if (!a || !b) return 'lane ' + (l + 1) + ' has ' + saved[l].length + ' turns saved and ' + now[l].length + ' now';
      for (let k = 0; k < a.length; k++)
        if (a[k] !== b[k]) return 'lane ' + (l + 1) + ' turn ' + a[0] + ' ' + (k ? KEYS[k - 1] : 'turn') + ' was ' + a[k] + ' and is now ' + b[k];
    }
  }
  return null;
}

test('every format the importer reads has a saved recording', () => {
  const source = readFileSync(new URL('../src/trace.js', import.meta.url), 'utf8');
  const supported = new Set([...source.matchAll(/'(evoframe\/[\w-]+)'/g)].map(m => m[1]));
  supported.add('evoframe/1'); // the importer names it through VERSION
  const saved = new Set(fixtures.map(f => f.format));
  for (const format of supported) assert.ok(saved.has(format), format + ' has no saved recording. Add one with node bin/goldens.js --update.');
});

test('saved recordings replay to the states they recorded', async t => {
  for (const f of fixtures) await t.test(f.format, () => {
    const run = importRun(JSON.stringify(f.recipe));
    assert.equal(run.format, f.format);
    const diff = firstDifference(f.turns, turns(run));
    assert.equal(diff, null, f.format + ': ' + diff);
    assert.deepEqual(JSON.parse(JSON.stringify(recipe(run))), f.recipe, f.format + ': saving again changed the recipe');
  });
});

test('the comparison names the first turn that moved', () => {
  const f = fixtures.find(x => x.format === 'evoframe/comparison-1'), changed = structuredClone(f.turns);
  changed[1][6][2] += 1;
  assert.match(firstDifference(f.turns, changed), /^lane 2 turn 6 stock was/);
});

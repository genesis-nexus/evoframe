import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inline } from '../bin/inline.js';
import { keys, orderEffect, flags } from '../lab/signals.js';
import { checkTable, compareSample } from '../lab/run.js';

const table = checkTable(JSON.parse(readFileSync(new URL('../lab/data/laya.json', import.meta.url))));

test('reversing the menu changes the top choice for five of the 17 descriptions', () => {
  const before = JSON.stringify(table);
  const effects = keys.map(k => orderEffect(table, k));
  assert.equal(effects.filter(e => e.changed).length, 5);
  assert.deepEqual(effects.filter(e => e.changed).map(e => e.key), ['0011', '1000', '1001', '1010', '1011']);
  for (const e of effects) {
    // Matched by ID: each row reads the same action from both responses.
    for (const r of e.rows) {
      assert.equal(r.forward, table.scores[e.key].probabilities[r.id]);
      assert.equal(r.reversed, table.reversed[e.key].probabilities[r.id]);
    }
    assert.equal(e.forward, table.scores[e.key].choice);
    assert.equal(e.reversed, table.reversed[e.key].choice);
    if (!flags(e.key).open) assert.ok(!e.options.includes('hire') && !e.rows.some(r => r.id === 'hire'), e.key + ' offers Hire');
  }
  assert.equal(JSON.stringify(table), before, 'the saved scores are untouched');
});

// A small stand-in for the page, enough to drive the player's buttons.
function page() {
  const made = new Map();
  const el = (id = '') => {
    const kids = [], attrs = {}, classes = new Set(), sub = {};
    return {id, textContent: '', innerHTML: '', hidden: false, disabled: false, value: '', offsetTop: 0, onclick: null,
      style: {setProperty() {}}, children: kids,
      append(...c) { kids.push(...c); }, get lastElementChild() { return kids.at(-1); },
      setAttribute(k, v) { attrs[k] = String(v); }, getAttribute: k => attrs[k],
      classList: {toggle(c, on) { (on ?? !classes.has(c)) ? classes.add(c) : classes.delete(c); }, contains: c => classes.has(c)},
      querySelector: s => sub[s] ??= el(), getBoundingClientRect: () => ({width: 0, height: 0}),
      focus() {}, scrollIntoView() {}, showModal() {}, close() {}, remove() {}, click() {}};
  };
  const document = {getElementById: id => made.get(id) ?? made.set(id, el(id)).get(id), createElement: () => el(),
    querySelector: () => el(), body: el(), addEventListener() {}, hidden: false};
  return {document, $: id => document.getElementById(id)};
}

test('the comparison is an optional view that keeps edits, weeks and the draw', () => {
  const bundle = inline({core: 'lab/run.js', q: 'lab/quarter.js', sig: 'lab/signals.js', scene: 'web/scene.js', env: 'src/environment.js'});
  const experiment = {table, survey: JSON.parse(readFileSync(new URL('../lab/data/census.json', import.meta.url))),
    results: compareSample(table, 5), median: 0, changed: 5};
  const code = bundle + '\nconst experiment=' + JSON.stringify(experiment) + ';\n' + readFileSync(new URL('../lab/player.js', import.meta.url), 'utf8');
  const {document, $} = page();
  class ResizeObserver { observe() {} }
  new Function('document', 'matchMedia', 'ResizeObserver', 'requestAnimationFrame', 'devicePixelRatio', code)(
    document, () => ({matches: true}), ResizeObserver, () => 0, 1);

  const weeks = $('timeline').children, choice = label => $('choices').children.find(b => b.innerHTML.includes('<b>' + label + '</b>'));
  const pinned = () => weeks.map((b, i) => b.classList.contains('pinned') ? i + 1 : 0).filter(Boolean);
  assert.equal($('order').hidden, true, 'closed by default');

  weeks[7].onclick(); choice('Deliver').onclick();
  const difference = $('difference').textContent, seed = $('seed').textContent, path = weeks.map(b => b.title);
  assert.deepEqual(pinned(), [8]);

  $('orderToggle').onclick();
  assert.equal($('order').hidden, false);
  assert.equal($('orderToggle').getAttribute('aria-pressed'), 'true');
  for (const w of [1, 3, 6, 8, 13]) {
    weeks[w - 1].onclick();
    assert.equal($('order').hidden, false, 'stays open on week ' + w);
    assert.match($('orderSummary').textContent, /^Reversing the menu (changes|keeps)/);
    if (w >= 5 && w <= 10) assert.ok(!$('orderRows').innerHTML.includes('<b>Hire</b>'), 'week ' + w + ' is frozen');
  }
  assert.equal($('difference').textContent, difference);
  assert.equal($('seed').textContent, seed);
  assert.deepEqual(weeks.map(b => b.title), path);
  assert.deepEqual(pinned(), [8]);
  $('orderToggle').onclick();
  assert.equal($('order').hidden, true);
});

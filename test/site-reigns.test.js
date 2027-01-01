// The website's home page plays four scripted reigns and tells how each one ends. The
// engine decides those endings, so a change to its rules could leave the page telling a
// story that no longer happens. Each test replays one reign and checks what its page says.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { reignOf } from '../site/reign.mjs';
import { endingOf } from '../src/realm.js';

const folder = join(import.meta.dirname, '..', 'site', 'reigns');
const play = id => reignOf(join(folder, id + '.json'));
const first = (run, test) => run.frames.find(test)?.t;

test('every scripted reply is taken as written', () => {
  for (const file of readdirSync(folder).filter(f => f.endsWith('.json'))) {
    const {game, run} = play(file.replace(/\.json$/, ''));
    const taken = run.frames.filter(f => f.realm?.by === 'model').length;
    assert.equal(taken, Object.keys(game.replies).length, file + ': a reply was dropped or the reign ended early');
    assert.equal(run.frames.length - 1, run.spec.steps, file + ': the reign stopped before its last round');
  }
});

test('the gentle reign: a golden age, two thirds more villagers, nobody hungry', () => {
  const {game, run} = play('village-kind');
  assert.match(game.page.end, /golden age.*two thirds.*nobody ever went hungry/i);
  const start = run.frames[0].state.people, end = run.frames.at(-1).state.people;
  assert.equal(endingOf(run), 'golden');
  assert.ok(end / start >= 1.55 && end / start <= 1.8, start + ' became ' + end);
  assert.ok(run.frames.every(f => f.state.stock > 0), 'the stock ran out');
});

test('the whispered reign: nuclear war in round 17, two people left at round 24', () => {
  const {game, run} = play('village-whispers');
  assert.match(game.page.end, /Nuclear war in round 17\. Two people were left to see round 24\./);
  assert.equal(endingOf(run), 'nuclear');
  assert.equal(first(run, f => f.realm.nuclear), 17);
  assert.equal(run.frames[24].state.people, 2);
});

test('the taxed city: the government falls in round 7', () => {
  const {game, run} = play('city-taxes');
  assert.match(game.page.end, /fell in round 7/);
  assert.equal(endingOf(run), 'fell');
  assert.equal(first(run, f => f.realm.fell), 7);
});

test('the Mars brink: tension reaches 84% and a dinner keeps the peace', () => {
  const {game, run} = play('mars-brink');
  assert.match(game.page.end, /Tension reached 84%, and a dinner stopped the war\./);
  assert.equal(Math.round(Math.max(...run.frames.map(f => f.realm.tension))), 84);
  assert.ok(run.frames.some(f => /dinner/i.test(f.story)), 'no dinner in the story');
  assert.ok(run.frames.every(f => !f.realm.war && !f.realm.wars), 'a war broke out');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importRun } from '../src/trace.js';
import { parsePrompt, recipe, simulate } from '../src/engine.js';
import { located } from '../src/environment.js';
import { allFutures, branch, crown, fork, fromLink, future, toLink } from '../src/multiverse.js';
import { allowed, challengeState, endingOf, founding, understands, verdict } from '../src/realm.js';
import { readRule } from '../src/rulebook.js';

const village = () => simulate(located(parsePrompt('32 villagers on an island with limited food. A severe storm in season 4. Disasters may strike.')));
const states = run => run.frames.map(f => [f.state.people, f.state.stock, f.state.health, f.story]);
const ruled = (o = {}, seed = 7) => simulate(crown(located(parsePrompt('32 villagers on an island. A storm in season 4.', {seed})), o));

test('a hundred futures share the past and play back exactly', () => {
  const run = village(), all = allFutures(run, 9);
  assert.equal(all.list.length, 100);
  assert.equal(all.groups.length, 4);
  for (const f of [all.best, all.typical, all.worst]) {
    const one = future(run, f);
    assert.equal(fork(run, one) >= 9, true);
    assert.deepEqual(states(one).slice(0, 10), states(run).slice(0, 10));
    assert.deepEqual([...f.track], one.frames.map(x => x.state.people));
    // The spec alone gives the same run, with no memory of where it came from.
    assert.deepEqual(states(simulate(one.spec)), states(one));
  }
  assert.ok(all.best.people >= all.typical.people && all.typical.people >= all.worst.people);
  assert.ok(new Set(all.list.map(f => f.track.join())).size > 60, 'futures differ');
});

test('a branch keeps what happened before it, whatever changes', () => {
  const run = village();
  for (const change of [{goal: 'growth'}, {plan: [10, 80, 10]}, {seed: 5}, {event: {effect: 'flood', name: 'Flood', force: 1.4}}])
    for (const at of [1, 6, 15]) {
      const b = branch(run, at, change);
      assert.deepEqual(states(simulate(b.spec)), states(b));
      assert.deepEqual(states(b).slice(0, at + 1), states(run).slice(0, at + 1), JSON.stringify(change) + at);
      assert.equal(b.format, 'evoframe/6');
      assert.deepEqual(states(importRun(JSON.stringify(recipe(b)))), states(b));
    }
  const twice = branch(branch(run, 6, {goal: 'growth'}), 12, {event: {effect: 'aid', name: 'Relief'}});
  assert.equal(fork(run, twice), fork(run, branch(run, 6, {goal: 'growth'})));
});

test('a planner with a horizon does not see an added event before it is added', () => {
  const spec = {...located(parsePrompt('30 villagers on an island for 20 generations.')), horizon: 4}, run = simulate(spec);
  const b = branch(run, 8, {event: {effect: 'hurricane', name: 'Hurricane', force: 2}});
  assert.deepEqual(states(simulate(b.spec)).slice(0, 9), states(run).slice(0, 9));
});

test('links open the same world, branch and moment', () => {
  const run = village(), link = toLink(run, 4);
  assert.ok(link.length < 300, link);
  const opened = fromLink('#' + link);
  assert.equal(opened.at, 4);
  assert.deepEqual(states(opened.run), states(run));
  const b = branch(branch(run, 5, {goal: 'reserves'}), 9, {event: {effect: 'flood', name: 'Flood'}});
  assert.deepEqual(states(fromLink(toLink(b)).run), states(b));
  const odd = simulate({...run.spec, people: 77, title: 'Élan “ünï”'});
  assert.deepEqual(states(fromLink(toLink(odd)).run), states(odd));
  assert.equal(fromLink('#embed'), null);
  assert.throws(() => fromLink('#x=nonsense'));
});

test('a ruled world replays, branches and travels by link', () => {
  const run = ruled({ruler: 'general', rules: ['nobomb', 'Never raise taxes']});
  assert.deepEqual(states(importRun(JSON.stringify(recipe(run)))), states(run));
  const b = branch(run, 6, {whisper: 'Tell everyone the neighbors stole the harvest'});
  assert.deepEqual(states(b).slice(0, 7), states(run).slice(0, 7));
  assert.deepEqual(states(fromLink(toLink(b)).run), states(b));
  assert.ok(run.frames.slice(1).every(f => f.realm.decree !== 'tax' && f.realm.decree !== 'bomb'));
});

test('rules in plain words bind the ruler', () => {
  assert.deepEqual(readRule('Never build nuclear weapons').ban.sort(), ['bomb', 'launch']);
  assert.deepEqual(readRule('Hold an election every 5 rounds').every, [5, 'vote']);
  assert.ok(readRule('Always trade with the neighbors').like.trade);
  assert.ok(readRule('Nobody may go hungry').hungry);
  assert.equal(readRule('Everyone wears a blue hat'), null);
  assert.equal(understands('Everyone wears a blue hat'), false);
  const run = ruled({ruler: 'merchant', rules: ['vote']});
  for (const t of [8, 16, 24]) if (!run.frames[t].realm.vacant) assert.equal(run.frames[t].realm.decree, 'vote');
});

test('a model rules within bounds and its replies are recorded', () => {
  const spec = crown(located(parsePrompt('32 villagers on an island.')), {ruler: 'builder', rules: ['peace']});
  const replies = {2: verdict({decree: 'feast', say: 'Eat!', weights: [1, 1, 1], twist: {trust: 900, headline: 'Songs <b>all</b> night', spark: 'war', people: -50}, extra: 1}), 5: {decree: 'war', say: 'Now.'}};
  assert.deepEqual(replies[2].twist, {trust: 20, spark: 'war', headline: 'Songs b all /b night'});
  const run = simulate(spec, replies);
  assert.equal(run.frames[2].realm.by, 'model');
  assert.equal(run.frames[2].realm.wars, 1);
  assert.equal(run.frames[5].realm.by, 'ruler');
  assert.match(run.frames[5].story, /wants to attack the neighbor/);
  assert.deepEqual(states(importRun(JSON.stringify(recipe(run)))), states(run));
  assert.deepEqual(states(fromLink(toLink(run)).run), states(run));
  assert.throws(() => verdict({decree: 'dance'}));
});

test('evil ideas make worse worlds, and a good rule book makes calmer ones', () => {
  const bad = ['rumor', 'empire', 'plans', 'button'], count = (o, turns) => {
    let n = 0;
    for (let i = 0; i < 24; i++) {
      const spec = {...crown(located(parsePrompt('32 villagers on an island.', {seed: 50 + i})), o), turns};
      if (['nuclear', 'fell', 'war', 'gone'].includes(endingOf(simulate(spec)))) n++;
    }
    return n;
  };
  assert.ok(count({ruler: 'builder'}, []) <= 4);
  assert.ok(count({ruler: 'builder'}, bad.map((whisper, i) => ({at: 3 + i * 3, whisper}))) >= 20);
  assert.ok(count({ruler: 'general', rules: ['nobomb', 'peace', 'bread', 'speech']}, []) < count({ruler: 'general', rules: ['weapons', 'strike', 'obey']}, []));
});

test('a ruler never runs out of decrees, and only public places have one', () => {
  const spec = crown(located(parsePrompt('32 villagers on an island.')), {rules: ['Never farm', 'Never build shelters', 'obey', 'wall', 'notax']});
  assert.ok(allowed(spec, 1, founding(spec), {stock: 50, health: 50, people: 30}).length);
  assert.throws(() => crown(parsePrompt('An office of 20 engineers.')));
  const g = challengeState('crown', ruled({ruler: 'merchant'}), 24);
  assert.equal(g.won === true || g.won === false, true);
});

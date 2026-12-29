import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importRun } from '../src/trace.js';
import { recipe } from '../src/engine.js';
import { simulate, parsePrompt } from '../src/engine.js';
import { createRoster, hire, depart, checkRoster, activePeople, person } from '../src/roster.js';
import { rosterTimeline, rosterAt, representedStaff, MAX_STAFF } from '../src/roster-timeline.js';

const source = readFileSync('examples/three-bosses.json', 'utf8');
const staff = r => activePeople(r).filter(p => p.id !== 'M1');

test('a hire takes a free desk, a new ID and an unused name', () => {
  const r = depart(createRoster(5), 'E2', {week: 3});
  const h = hire(r, {week: 4});
  assert.ok(checkRoster(h));
  const newcomer = person(h, 'E9');
  assert.equal(newcomer.joined, 4);
  assert.ok(!r.people.some(p => p.name === newcomer.name), 'names are not reused');
  assert.ok(!r.people.some(p => p.active && p.desk === newcomer.desk));
  assert.deepEqual(h.events.at(-1), {type: 'hire', id: 'E9', week: 4, desk: newcomer.desk});
  let full = h;
  while (staff(full).length < MAX_STAFF) full = hire(full);
  assert.throws(() => hire(full), /Every desk/);
  assert.throws(() => hire(h, {week: 1}), /before week 4/);
});

test('the roster follows each recorded lane week by week', () => {
  const run = importRun(source);
  for (const lane of run.lanes) {
    const timeline = rosterTimeline(lane, {seed: run.spec.seed});
    assert.equal(timeline.length, lane.frames.length, lane.name);
    timeline.forEach((r, t) => {
      assert.ok(checkRoster(r), lane.name + ' week ' + t);
      assert.equal(r.week, t);
      assert.equal(staff(r).length, representedStaff(lane.frames[t].state.people, 40), lane.name + ' week ' + t);
    });
    // Every person who left has exactly one departure in the week the headcount dropped.
    for (const e of timeline.at(-1).events.filter(e => e.type === 'departure')) {
      assert.ok(lane.frames[e.week].state.people < lane.frames[e.week - 1].state.people, lane.name + ' ' + e.id);
      assert.ok(!person(timeline[e.week], e.id).active && person(timeline[e.week - 1], e.id).active);
    }
  }
});

test('departures carry the incident that was running', () => {
  const run = importRun(source), hiring = run.lanes[0];
  const events = rosterTimeline(hiring, {seed: run.spec.seed}).at(-1).events;
  const freeze = events.filter(e => e.type === 'departure' && e.week >= 9 && e.week <= 10);
  assert.ok(freeze.length > 0, 'Hiring first loses people during the freeze');
  assert.ok(freeze.every(e => e.reason === 'left during Hiring freeze'));
  assert.ok(events.filter(e => e.week === 14 && e.type === 'departure').every(e => e.reason === 'left during Performance reviews'));
  // Morale first grows past the desk count, so the sample stops at the last free desk.
  const morale = rosterTimeline(run.lanes[1], {seed: run.spec.seed});
  assert.equal(staff(morale.at(-1)).length, MAX_STAFF);
});

test('the timeline is repeatable, scrubbable and leaves the recording alone', () => {
  const run = importRun(source), before = JSON.stringify(run);
  const a = rosterTimeline(run.lanes[0], {seed: run.spec.seed}), b = rosterTimeline(run.lanes[0], {seed: run.spec.seed});
  assert.deepEqual(a, b);
  assert.notDeepEqual(rosterTimeline(run.lanes[0], {seed: 1}).at(-1).events, a.at(-1).events, 'the seed chooses who leaves');
  assert.equal(rosterAt(a, 16.6), a[16]);
  assert.equal(rosterAt(a, 99), a.at(-1));
  assert.ok(a.every(r => Object.isFrozen(r) && Object.isFrozen(r.people)));
  assert.equal(JSON.stringify(run), before);
  assert.deepEqual(JSON.parse(JSON.stringify(recipe(run))), JSON.parse(source));
});

test('a shutdown empties every desk, the manager included', () => {
  const run = simulate(parsePrompt('An office of 6 engineers with no cash for 12 weeks.'));
  const lane = {...run, frames: [...run.frames.slice(0, 3), {...run.frames[3], state: {...run.frames[3].state, people: 0}}]};
  const last = rosterTimeline(lane, {seed: 3}).at(-1);
  assert.equal(activePeople(last).length, 0);
  assert.equal(person(last, 'M1').left, 3);
  assert.equal(representedStaff(0, 40), 0);
  assert.equal(representedStaff(1, 40), 1);
});

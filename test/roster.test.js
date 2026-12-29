import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRoster, depart, checkRoster, activePeople, occupiedDesks, freeDesks, person, ROSTER_VERSION } from '../src/roster.js';

test('the same seed recreates the same roster', () => {
  const a = createRoster(42), b = createRoster(42);
  assert.deepEqual(a, b);
  assert.equal(a.format, ROSTER_VERSION);
  assert.equal(a.people.length, 9);
  assert.equal(a.people.filter(p => p.role === 'Manager').length, 1);
  assert.notDeepEqual(createRoster(43).people.map(p => [p.name, p.desk]), a.people.map(p => [p.name, p.desk]));
});

test('IDs and occupied desks are unique for many seeds', () => {
  for (let seed = 0; seed < 200; seed++) {
    const r = createRoster(seed);
    assert.ok(checkRoster(r));
    assert.equal(new Set(r.people.map(p => p.id)).size, r.people.length);
    assert.equal(new Set(occupiedDesks(r)).size, r.people.length);
    assert.equal(new Set(r.people.map(p => p.name)).size, r.people.length, 'names are distinct');
    assert.equal(freeDesks(r).length, r.desks - r.people.length);
    assert.ok(r.people.every(p => p.id === 'M1' || p.manager === 'M1'));
  }
});

test('a departure frees exactly one desk and records one event', () => {
  const r = createRoster(7), desk = person(r, 'E3').desk;
  const next = depart(r, 'E3', {week: 6, reason: 'hiring freeze'});
  assert.ok(checkRoster(next));
  assert.equal(activePeople(next).length, activePeople(r).length - 1);
  assert.deepEqual(freeDesks(next).filter(d => !freeDesks(r).includes(d)), [desk]);
  assert.deepEqual(next.events, [{type: 'departure', id: 'E3', week: 6, desk, reason: 'hiring freeze'}]);
  assert.deepEqual(person(next, 'E3'), {...person(r, 'E3'), active: false, desk: null, left: 6});
  assert.equal(next.week, 6);
});

test('a repeated departure has no second effect', () => {
  const once = depart(createRoster(7), 'E3', {week: 6});
  assert.equal(depart(once, 'E3', {week: 9}), once);
  assert.equal(once.events.length, 1);
});

test('earlier snapshots stay intact and cannot be changed', () => {
  const r = createRoster(7), copy = structuredClone(r);
  const a = depart(r, 'E1', {week: 2}), b = depart(a, 'E5', {week: 4});
  assert.deepEqual(r, copy);
  assert.equal(person(a, 'E5').active, true);
  assert.equal(b.events.length, 2);
  assert.ok(Object.isFrozen(r) && Object.isFrozen(r.people[1]) && Object.isFrozen(b.events[1]));
  assert.throws(() => { r.people[1].active = false; }, TypeError);
});

test('invalid departures fail explicitly', () => {
  const r = depart(createRoster(1), 'E2', {week: 5});
  assert.throws(() => depart(r, 'E9'), /No person/);
  assert.throws(() => depart(r, 'E1', {week: 3}), /before week 5/);
  assert.throws(() => createRoster(-1));
  assert.throws(() => createRoster(1, {size: 12}));
});

test('the roster stays opt-in: no player, engine or recipe code reads it', () => {
  for (const dir of ['src', 'web', 'bin', 'lab'])
    for (const f of readdirSync(dir).filter(f => f.endsWith('.js') && !f.startsWith('roster')))
      assert.ok(!readFileSync(dir + '/' + f, 'utf8').match(/roster(-timeline)?\.js/), dir + '/' + f + ' imports the roster');
});

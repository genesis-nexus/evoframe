import { randomFrom } from './scenario.js';

// An opt-in prototype of individual people for the Living Worlds office.
// Snapshots are frozen values. Every transition returns a new snapshot and leaves
// earlier ones untouched, so a player can scrub back to any week.
// The group evaluator and its recipes do not read the roster.
export const ROSTER_VERSION = 'evoframe/roster-1';
export const DESK_COUNT = 12;
const NAMES = ['Amaya','Bimal','Chathuri','Dinuk','Eshani','Farhan','Gayani','Hasitha','Ishara','Janith','Kavindi','Lahiru','Malsha','Nuwan','Oshadi','Pradeep'];
// Later hires take names nobody on the roster has used yet, so a name never returns.
const HIRE_NAMES = ['Qadir','Rashmi','Sahan','Tharushi','Udara','Vihanga','Wasana','Yohan','Zainab','Achala','Buddhika','Chamodi'];
const ROLES = ['Backend engineer','Frontend engineer','QA engineer','Designer','Data engineer','DevOps engineer','Product analyst','Mobile engineer'];

function freeze(x) {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) {
    Object.freeze(x);
    for (const v of Object.values(x)) freeze(v);
  }
  return x;
}
function shuffled(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Eight employees and a manager with stable IDs, roles and desks. Names are synthetic.
export function createRoster(seed, {size = 8} = {}) {
  if (!Number.isSafeInteger(seed) || seed < 0) throw Error('Use a nonnegative integer seed.');
  if (!Number.isInteger(size) || size < 1 || size > DESK_COUNT - 1) throw Error('Use 1 to ' + (DESK_COUNT - 1) + ' employees.');
  const rng = randomFrom(seed ^ 0x5eed);
  const names = shuffled(NAMES, rng), roles = shuffled(ROLES, rng);
  const desks = shuffled(Array.from({length: DESK_COUNT - 1}, (_, i) => 'D' + String(i + 2).padStart(2, '0')), rng);
  const people = [{id: 'M1', name: names[size], role: 'Manager', manager: null, desk: 'D01', active: true, joined: 0, left: null}];
  for (let i = 0; i < size; i++)
    people.push({id: 'E' + (i + 1), name: names[i], role: roles[i % roles.length], manager: 'M1', desk: desks[i], active: true, joined: 0, left: null});
  return freeze({format: ROSTER_VERSION, seed, week: 0, desks: DESK_COUNT, people, events: []});
}

export const person = (roster, id) => roster.people.find(p => p.id === id);
export const activePeople = roster => roster.people.filter(p => p.active);
export const occupiedDesks = roster => activePeople(roster).map(p => p.desk);
export function freeDesks(roster) {
  const used = new Set(occupiedDesks(roster));
  return Array.from({length: roster.desks}, (_, i) => 'D' + String(i + 1).padStart(2, '0')).filter(d => !used.has(d));
}

// A departure frees the person's desk and records one event. Repeating it changes nothing.
export function depart(roster, id, {week = roster.week, reason = 'resigned'} = {}) {
  const who = person(roster, id);
  if (!who) throw Error('No person with ID ' + id + '.');
  if (!Number.isSafeInteger(week) || week < roster.week) throw Error('A departure cannot happen before week ' + roster.week + '.');
  if (!who.active) return roster;
  const event = {type: 'departure', id, week, desk: who.desk, reason: String(reason).slice(0, 80)};
  return freeze({...roster, week,
    people: roster.people.map(p => p.id === id ? {...p, active: false, desk: null, left: week} : p),
    events: [...roster.events, event]});
}

// A hire takes the lowest free desk and a new stable ID. IDs and names are never reused.
export function hire(roster, {week = roster.week, role} = {}) {
  if (!Number.isSafeInteger(week) || week < roster.week) throw Error('A hire cannot happen before week ' + roster.week + '.');
  const desk = freeDesks(roster).find(d => d !== 'D01');
  if (!desk) throw Error('Every desk is taken.');
  const n = Math.max(0, ...roster.people.filter(p => p.id.startsWith('E')).map(p => +p.id.slice(1))) + 1;
  const used = new Set(roster.people.map(p => p.name));
  const name = [...NAMES, ...HIRE_NAMES].find(x => !used.has(x)) ?? 'Hire ' + n;
  const id = 'E' + n, who = {id, name, role: role ?? ROLES[(n - 1) % ROLES.length], manager: 'M1', desk, active: true, joined: week, left: null};
  return freeze({...roster, week, people: [...roster.people, who], events: [...roster.events, {type: 'hire', id, week, desk}]});
}

// Throws when a snapshot breaks the roster's invariants.
export function checkRoster(roster) {
  const ids = roster.people.map(p => p.id), desks = occupiedDesks(roster);
  if (new Set(ids).size !== ids.length) throw Error('Duplicate person IDs.');
  if (new Set(desks).size !== desks.length) throw Error('Two people share a desk.');
  for (const p of roster.people) {
    if (p.active !== (p.desk !== null)) throw Error(p.id + ' has a desk that does not match their status.');
    if (!p.active && !roster.events.some(e => e.type === 'departure' && e.id === p.id)) throw Error(p.id + ' left without a departure event.');
  }
  if (desks.length + freeDesks(roster).length !== roster.desks) throw Error('Desks do not reconcile.');
  return true;
}

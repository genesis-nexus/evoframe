import { randomFrom } from './scenario.js';
import { createRoster, depart, hire, activePeople, DESK_COUNT } from './roster.js';

// Follow a recorded office lane with the eight-person roster, one snapshot per week.
// The roster is a sample: each person stands for start/8 of the simulated team,
// so its size tracks the headcount and every drop becomes a named departure.
// It reads the recording only. Decisions, scores and recipes are untouched.
export const SAMPLE_SIZE = 8, MAX_STAFF = DESK_COUNT - 1;

export function representedStaff(people, start, size = SAMPLE_SIZE) {
  if (!(people > 0) || !(start > 0)) return 0;
  return Math.min(MAX_STAFF, Math.max(1, Math.round(size * people / start)));
}

function reason(events) {
  const shock = events.find(e => e.effect === 'stress') ?? events.find(e => e.effect === 'freeze') ?? events.find(e => e.effect === 'shortage');
  return shock ? 'left during ' + shock.name.slice(0, 60) : 'left the team';
}

export function rosterTimeline(lane, {seed = lane.spec?.seed ?? 0} = {}) {
  const frames = lane.frames, start = frames[0].state.people;
  let roster = createRoster(seed >>> 0);
  const out = [roster];
  for (const frame of frames.slice(1)) {
    const week = frame.t, target = representedStaff(frame.state.people, start);
    const rng = randomFrom((seed ^ Math.imul(week, 2654435761)) >>> 0);
    let staff = activePeople(roster).filter(p => p.id !== 'M1');
    roster = {...roster, week};
    while (staff.length > target) {
      const who = staff[Math.floor(rng() * staff.length)];
      roster = depart(roster, who.id, {week, reason: reason(frame.events)});
      staff = staff.filter(p => p !== who);
    }
    while (staff.length < target) {
      roster = hire(roster, {week});
      staff = activePeople(roster).filter(p => p.id !== 'M1');
    }
    // A shutdown closes the office, so the manager leaves too.
    if (frame.state.people === 0 && activePeople(roster).length) roster = depart(roster, 'M1', {week, reason: 'office closed'});
    out.push(Object.isFrozen(roster) ? roster : Object.freeze({...roster}));
  }
  return out;
}

// Scrubbing between weeks shows the roster of the last completed week.
export const rosterAt = (timeline, t) => timeline[Math.max(0, Math.min(Math.floor(t), timeline.length - 1))];

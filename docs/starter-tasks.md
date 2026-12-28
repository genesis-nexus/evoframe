# First contributions

Each task below can start independently on Evoframe 0.3.0. These are proposals. Check the repository's issues and open pull requests for current ownership. Coordinate in one issue per task so two sessions do not implement the same change.

## 1. Give a small office a stable roster

Create `src/roster.js` and `test/roster.test.js` for an opt-in prototype of eight employees and a manager. Use synthetic records with stable IDs, roles, desk assignments and active status. Implement one departure event as a pure transition. Keep the existing group evaluator and its recipes unchanged.

**Done when** the same seed recreates the roster, IDs and occupied desks are unique, a departure frees exactly one desk, a repeated departure has no second effect, and earlier snapshots stay intact.

## 2. Make the office whiteboard readable

Work in `web/workplace.js` and a focused rendering test. The existing lines plot morale and outstanding work. Give them distinguishable shapes or stroke patterns and a compact key. Keep the two histories aligned when scrubbing and make the backlog cap of 100 clear.

**Done when** the two series are distinguishable without color in day and night close-ups. Compare weeks 0, 8 and 16 across two teams. Include before and after views at phone and desktop widths. The underlying frames must match.

## 3. Show how menu order affected local model scores

Work in `lab/player.js`, `lab/template.html` and a dedicated test. For the selected week's signal, compare the two recorded Laya responses in `table.scores` and `table.reversed`. Match actions by ID and highlight any change in the top choice. Keep this an optional inspection view.

**Done when** the supplied data shows changes for five of the 17 signals. A frozen week never offers Hire. Inspecting a decision or changing weeks preserves edits and the original draw. No new inference calls or census regeneration should be necessary.

## 4. Verify offline replays across the examples

Add `test/replay-fixtures.test.js`. Exercise the bundled examples through `importRun`, `recipe` and a second import. Compare every lane's state at each turn and preserve the selected metric and lineage on traces. Use a failing fetch mock to catch provider calls.

**Done when** failures identify the example and first mismatched turn or trace record. The suite runs with `node --test` on a clean checkout and never rewrites a fixture.

## Integration

The roster can later support individual decisions and the character inspector described in [Living Worlds](Evoframe-Living-Worlds.md). Connecting it to a new recording format is a separate change. The other three tasks can ship against today's player.

# How a decision becomes a scene

Run `npm run check` and open `dist/director.html`. The “Studio after hours” example follows 40 engineers in Colombo. It uses scheduled incidents and a seeded evaluator. The [replay](../examples/after-hours.json) works without a model, key or connection.

1. Choose **Scenes**, then week 3. Expand **Events this turn**. The resignation is scheduled. The headcount change is a measured result.
2. Play the scene. A colleague picks up a box, crosses the aisle and leaves a desk vacant. Use **Tower view** to see occupancy across the building.
3. Select week 6 and try **Seed swap** under **Try a different event**. **Run a copy** keeps the seed and recorded choices and replaces activities starting at that turn. It also removes matching named conditions starting there. Other conditions and earlier multi-turn events continue. Open **Run history** to return to the original.
4. Compare **Scenes** and **Inspect**. The first explains the visible action and its source. The second lists the winning allocation, candidates, actual metrics and seed. **Save run** includes the scene track.

## The decision loop

```mermaid
flowchart TD
  A["Brief and calendar"] --> B["Conditions shared across strategies"]
  B --> C["Evaluate allocations"]
  D["Agent or local policy"] --> C
  C --> E["Apply winning state"]
  E --> F["Record events"]
  F --> G{"Known lead event?"}
  G -->|Yes| H["Rule animation"]
  G -->|No| I{"Local director enabled?"}
  I -->|Yes| J["Validate local choices"]
  I -->|No| K["Offline examples"]
  J -->|Failure| K
  J -->|Valid| L["Record a shot"]
  H --> L
  K --> L
  L --> M["Render at playback time"]
  S["Saved shot"] --> M
  E -->|Next turn| B
```

The evaluator owns all numerical changes. It tests twelve allocations per turn in evolutionary mode. A direct comparison lane applies its controller’s decision. A submitted proposal can lose, in which case its proposed activity stays in **Inspect** evidence and never becomes a performed action. Held weights keep the allocation without repeating the activity.

The journal distinguishes scheduled activities, world conditions, measured outcomes, agent actions and policy emphasis. A natural disaster leads the turn in which it strikes. In later turns, what people do comes first. Population changes, new construction, morale falling below 30 and clearing a substantial backlog at high morale can generate scenes without an explicit label. The director ranks concurrent events and selects one lead shot per turn. A closure or power failure takes precedence over a celebration. The other facts remain available in **Events this turn** and the JSONL audit.

The office represents teams with a small cast. Individuals have no personal memories. Desks, body language, lighting, temporary props, crowd formation and camera framing express group behavior. In the other worlds a group of up to eight gathers on open ground near the front of the view, with ropes of flags or lanterns, props and, for a celebration, fireworks. In the forest the deer form the group. Weather and other conditions never call a group together. The office has the most detailed choreography. On a narrow screen the view of the studio drifts to the scene until someone pans or zooms. On every screen it sinks a little when people meet on the open floor in front. OpenEvolve traces keep their lineage renderer.

## What an action looks like

![Twelve actions: triage, interviews, pairing, a team lunch, rest and repairs in the office, and walls, homes, a clinic, a shared meal, planting and a huddle in other worlds](actions.jpg)

People and models write actions in their own words. The verb that leads the phrase counts most, and one loose hint is not enough. “Protect the deadline” names nothing that can be shown, so it falls back to a gathering.

| What the words ask for | In the office | In the other worlds |
| --- | --- | --- |
| Hire, interview, fill a role | Two at the table, two waiting, a board of open roles | |
| Pair, mentor, hand over the pager | Colleagues point at a screen over a shoulder | Pairs work together |
| Check in, listen, support | Pairs talk apart from the others | Pairs talk |
| Triage, plan, cut scope | Cards move across a task board | The same board |
| Ship, test, clear | Work at the desks beside a progress screen | |
| Rest, pause, recover | A rug, cushions and tea | The same rug |
| Share a meal, feed, ration | A long table with pots and bread | The same table |
| Repair, reinforce, restore | A workbench, ladder and timber | The same bench |
| Build, raise walls | | A house frame or a stone wall that rises through the turn |
| Run a reactor, pump or heater | | A generator with a control panel |
| Heal, nurse, open a clinic | | An open tent with beds |
| Tend, plant, harvest | Potted plants | Beds of seedlings and full baskets |
| Patrol, inspect, lead | | A round with lanterns, or a herd on the move |
| Shelter, huddle, drill | A tight group | The same group |

Deer graze, walk or huddle, because they have no tools. The picture never changes a number.

## Scheduling an incident

Describe a known event with a time, use `Week 4: Seed swap` or quote a name with `Scene “Lantern vigil” in week 6`. A recognized event without a time defaults to one third of the run, rounded up. A label that names weather or a shock the evaluator knows, such as `Week 4: flood`, stays an event of that kind. Use `from week 3 through week 5` for a span or `every 3 weeks` for repeats. The offline parser recognizes phrases and simple timing. For exact scheduling use `spec.activities`, with at most 120 rows containing an integer `at`, a name of 1–80 characters and an optional `duration` of 1–120 turns. The default duration is one.

The following office rules are illustrative assumptions. They apply only to scheduled incidents. Actual net changes also include the tested policy, climate and other conditions. Duplicate active incidents of a kind share one effect.

| Scheduled incident | Effect in the evaluator | On the floor |
| --- | --- | --- |
| Office party | −4 cash points and +8 morale points per active turn | Table moves, team gathers, cheering, bunting, candles and confetti |
| Team conflict | −12 morale points per active turn | Coworkers face each other, gesture and separate |
| Resignation | At least one fewer employee at the start of the incident | Box, walk to exit, empty chair |
| Office expansion | −8 cash points and +2 construction units once | Scaffolding, moving boxes and a ninth desk |
| Power outage | Shortage intensity at least 1 and +8 backlog per active turn | Monitors go dark and emergency lamps glow |
| Bankruptcy | Staff and cash fall to zero, ending the run | Office empties, desks are packed and the lights go out |

Meeting names and unfamiliar events have no direct numerical cost. A model’s activity label alone cannot trigger a forced resignation, expansion, outage or bankruptcy. The model can still affect the simulated outcome through its allocation. The director cannot generate arbitrary artwork, introduce new rules, load external assets or run code from the model.

## Attach actions to decisions

A model proposal may be an allocation triple or a weighted action such as `{"weights":[45,35,20],"activity":"Prototype exhibition"}`. Chat and the local assistant tools also accept a parallel `activities` array for multiple decision windows. The Decision Lab maps its four fixed choices to a delivery sprint, mentoring, recruitment interviews and a team stand-up. Its saved local scores continue to work offline.

```js
import { parsePrompt, recipe } from './src/engine.js';
import { compare } from './src/comparison.js';
import { createDirector } from './src/scene-model.js';
import { importRun } from './src/trace.js';

const spec = parsePrompt('40 engineers in Colombo for 6 weeks.', {seed:42});
const run = compare(spec, [
  {controller:'model', name:'Recorded decisions', decisions:{
    1:{weights:[45,35,20], activity:'Prototype exhibition'},
    4:{weights:[35,45,20], activity:'Seed swap'}
  }},
  {controller:'balanced'}
]);
await createDirector().apply(run);
const recording = JSON.stringify(recipe(run, true));
const replay = importRun(recording);
console.log(replay.lanes[0].frames[4].journal);
```

## Optional local direction

**Scenes → Direction settings** controls only how an unfamiliar lead event looks. The simulation model under **Model settings** remains independent. **Use for new runs** changes the current tab. **Direct a copy** recomputes the visual choices for a copy of the current experiment. New files and history entries open offline. A self-contained assistant export disables network configuration.

| Mode | How a design is selected |
| --- | --- |
| Offline examples | The words of an action name what people do, such as repair, share a meal or rest. `src/intents.js` holds the lists. Other labels go to nine local examples by weighted word overlap. No overlap uses a stable gathering with a simple palette and prop. |
| Laya | Checks `/api/tags` for an installed local Laya tag, then asks five choice questions through `/v1/systemone`. |
| Local chat | Sends a constrained JSON request to `/v1/chat/completions` on the chosen loopback port. |

Use a trusted local inference server. Loopback addresses constrain the first hop. A proxy or server can still forward requests. The director sends the world ID, event name and choice vocabulary, with the chosen model ID. It omits provider credentials, the full scenario, unrelated history and metrics. Browsers may require local access permission and compatible CORS. The CLI can run the same experiment outside the browser.

```sh
node bin/simulate.js '40 engineers for 6 weeks. Scene “Prototype exhibition” in week 3.' --director laya --director-budget 2 --out exhibit.json --audit exhibit.jsonl
node bin/simulate.js '40 engineers for 6 weeks. Week 2: Seed swap.' --director chat --director-model local-model --director-port 11434 --out swap.json
node bin/simulate.js --input exhibit.json --out replay.json
```

Each run shares one queue and a cache keyed by world and event name. The default cap is four inference calls across all lanes. Choose 0–16. The Laya installation check is separate. A timeout, unavailable server, invalid output or exhausted budget records the offline choice and its reason. Network failures stop further attempts for that run. The live player can wait at a turn boundary while direction is pending. Saving early keeps the current offline choices. A partially completed live proposal run fills future decisions with the local evaluator on replay.

## What is recorded

New simulations with scheduled activities use `evoframe/3` or `evoframe/comparison-2`, like runs with natural disasters. Older formats remain readable. Each directed save has a versioned `direction` object with format `evoframe/direction-2`. Recordings with `evoframe/direction-1` open and save again by the event rules of that version. One row per lane and completed turn after turn zero stores the journal, move, light, focus, props, source, animation seed and optional fallback reason. The importer recomputes state, validates the event list and turn fingerprint, and checks every instruction against the vocabulary. The fingerprint detects accidental mismatches. It is not an authenticity signature.

Replaying or seeking makes no model calls. A fresh inference run can vary. Identical recorded instructions and times are repeatable within the same renderer. Different canvas implementations, fonts or versions can rasterize differently. Before sharing, review the recorded scenario, model names, activities and decisions.

## Extend the vocabulary

1. Add an incident in `src/activities.js`, or words for an everyday action in `src/intents.js`. Try them on phrases that you did not have in mind. Use `src/director.js` for event priority, example matching and whitelisted primitives. Privileged closure and outage instructions are reserved for validated rules.
2. Model props and place people in `web/scene-assets.js`. `officeSet`, `officeWalls` and `officeAir` stage the studio, `groupPose` and `outdoors` the other worlds. Poses belong in `web/motion.js`. Use the recorded seed and playback phase. Keep random draws separate from the evaluator.
3. Test a winning decision, a rejected proposal, concurrent conditions, an invalid model response and the saved replay. Version changes that alter old simulations or invalidate old directions. A new rule for events or their order needs a new format in `src/director.js` and a saved run of the old one in `test/recordings`.
4. Run `npm run check`. The UI test runs when Chrome or Chromium is installed. With the optional canvas package run `node bin/check-scenes.js` for pixel comparisons and then `node bin/film.js examples/after-hours.json scenes.mp4 30 24 1440 810` to render the film.

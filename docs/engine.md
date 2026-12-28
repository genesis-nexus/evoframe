# Engine design

## State and time

Generation zero contains the initial conditions. Each following generation uses one immutable predecessor and one shared set of conditions. Evolving strategies test 12 competing policies. A fixed or model-controlled branch applies one direct decision. `begin` creates a run, `advance` appends a decision and `simulate` completes a run. The final frame is reached at the requested horizon or when the population reaches zero. Playback time controls interpolation. It never enters the evaluator.

The seed defaults to a 32-bit hash of the brief. Climate and candidate search use separate seeded streams indexed by generation. Comparative experiments should reuse the same seed. A recorded proposal is enough to reconstruct that generation without the model provider. The recording format is versioned because changing the evaluator or random sequence changes the replay.

## Recording visual decisions

See [Scene director](scene-director.md) for the event journal, optional loopback director and versioned scene track. Scheduled activities select `evoframe/3` or `evoframe/comparison-2`. Older specs replay with their original state transition rules. For a fully recorded export use `recipe(run, true)`.

## Synchronized comparisons and local time

A location-aware recipe uses `evoframe/2`. Existing `evoframe/1` recordings keep their original climate function. Use `located(parsePrompt(text))` to attach automatic location and clock settings. The browser and CLI do this for new experiments. Calling `simulate` with a legacy spec retains legacy behavior.

The scene samples `atTime(place,t)` continuously. On each integer decision, the evaluator adds the site's seasonal adjustment minus the planet penalty and a night penalty of 1.25 when darkness exceeds 0.72. This shifts supplies, half as many health points and the office backlog. The seeded weather draw remains the same across branches. Lighting is a stylized cosine cycle with polar overrides. Time wraps at 24 on a display clock. A separate four-phase calendar advances every `environment.length` generations. These are presentation and experiment parameters. They make no claim about real locations, calendars, workplace productivity or habitability.

A compact `evoframe/comparison-1` recipe stores one validated specification and two or three controllers. Each branch starts from the same input and advances with its own previous state. A collapsed branch stays at zero while the rest continue. `result.frames` provides the longest timeline. Read `laneFrame(lane,t)` for an individual state and export the entire result with `recipe(result)`. The player reports changes from the preceding generation. The comparison caption contrasts the largest and smallest populations, with the health difference in the same order. Ties follow lane order.

To compare two model providers and a fixed baseline in Node.js, supply connection values through your own secret manager.

```js
import { parsePrompt, recipe } from '../src/engine.js';
import { planComparison } from '../src/comparison.js';

const team = parsePrompt('An office of 40 engineers in Colombo. Run 12 weeks.');
const model = id => ({
  controller:'model', budget:4,
  settings:{
    base:process.env[id+'_BASE_URL'],
    model:process.env[id+'_MODEL'],
    key:process.env[id+'_API_KEY']
  }
});
const result = await planComparison(team, [model('A'),model('B'),{controller:'fixed'}]);
console.log(JSON.stringify(recipe(result)));
```

The code assumes a module in `docs/`. Each provider receives the brief, goal, its own state and latest allocation, the environment and active events for the upcoming decision. It returns three bounded weights. A single provider failure cancels the group. A caller can supply an abort signal as the third argument, `{ signal }`. Replays use only recorded weights. A fixed or model branch has one scored policy per generation. In single-run proposal mode the model instead contributes a candidate to a population of twelve.

## Policy search

A candidate allocates effort to production, protection and expansion. The engine normalizes nonnegative weights to 100,000 units, assigning any residual to the largest gene. The evaluator applies diminishing returns to each allocation. There are four default founders, up to six founder suggestions from a scenario, an optional live proposal, and seeded exploration to fill the first population.

Later populations include a retained winner, a sampled archive policy, a crossover of the two prior leaders, mutations from the four strongest candidates, and fresh exploration. A 4 × 4 × 4 grid bins the three weights. Each occupied cell retains the highest historical score in that bin. Historical conditions can differ, so a sampled policy must compete again under the current conditions. Only the selected outcome advances the world. This is a small policy search inspired by quality-diversity methods. OpenEvolve trace import follows a separate path that preserves observed scores.

## Evaluation

All candidates see the same climate, event intensities and draw for stochastic population rounding. Each world has its own transition equations in `src/engine.js`. The base score is 50. Three weighted contributions reward the fractional change in population multiplied by 280, the change in supply points and the change in health points.

| Objective | Population | Supply | Health |
| --- | ---: | ---: | ---: |
| balanced | 0.38 | 0.30 | 0.32 |
| growth | 0.68 | 0.16 | 0.16 |
| resilience | 0.21 | 0.19 | 0.60 |
| reserves | 0.20 | 0.60 | 0.20 |

Losses below 34 supply points and 36 health points carry additional penalties of 0.85 and 0.8 per point respectively. Each backlog unit costs 0.12. Expansion earns up to 1.4. Extinction costs 100. Scores are rounded to two decimals. A stable sort resolves equal scores by proposal order. These are explicit design choices for an illustrative model. None is a measured economic or ecological parameter.

The six scheduled effects are shortage, storm, aid, freeze, stress and boom. A freeze caps positive population changes. A storm damages resources and health, reduced by prior resilience and current protection. The start generation is inclusive and duration defaults to one. Overlapping intensities of the same type are capped at three.

## Extension points

- `src/scenario.js` owns validation, the limited offline English parser and named packs. `src/model.js` turns language-model replies into the same bounded data format.
- `src/environment.js` defines site presets, local time and seasonal offsets. `web/atmosphere.js` translates them into light, precipitation and palette.
- `src/comparison.js` supplies the matched experiments. `web/studio.js` handles the picker and comparison views. `bin/split-film.js` renders an offline film with the same data.
- `src/engine.js` evaluates candidates and stores the lineage, counterfactual states and selected state. The archived policy IDs link back to candidate rows.
- `web/scene.js` chooses a shot and interpolates world state. `web/art.js`, `web/valley.js` and `web/worlds.js` contain the projection, geometry and moving actors. The renderer only reads run data.
- `src/trace.js` imports recorded experiments. It requires a finite metric shared across child observations and ignores untrusted source code. The importer keeps the first 100 finite metrics per observation.
- `bin/inline.js` bundles the app's small acyclic module graph. It supports named imports from local modules and named exports. Preserve that convention or replace it with a standard build tool before introducing more complex module syntax.

For a custom district experiment, copy [city.json](../examples/city.json). Change the three metric names, action names, unit and rates under `spec.design`. Rates from 0.7 to 1.3 multiply production, protection and expansion effectiveness. Place nine zones in row-major order using housing, tower, clinic, factory, lab, solar, depot or park. Zones set appearance. Policy rates, starting state and shocks determine outcomes. A fundamentally different set of causal rules needs a new evaluator.

## Evidence and privacy

A workflow can collect one JSONL row per branch and decision, including generation zero, with `--audit`. Each row records the state, story, climate, events, winner ID and evaluated alternatives. In trace mode, the recorded observation takes the place of the simulated candidates. Recipes contain the scenario, seed and recorded model proposals. They exclude connection settings. Run and evidence files can contain private prompts or identifiers. Review them before sharing.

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

## Planning horizon

`spec.horizon` is an optional whole number from 1 to 24. Without it, the search selects the candidate with the best score for the current generation, as before. With it, each candidate also gets an `outlook`: its score now plus the scores it would earn if its split were held for the next `horizon` generations. The search selects the best outlook. Only the selected candidate's real step changes the world, under the real conditions.

The outlook uses `expected(spec, t)`: the scheduled events, activities and the site's seasonal and night shift, with no weather noise, no surprise disasters and a rounding draw of 0.5. A candidate's outlook never depends on a random draw that has not happened yet. A fixed or model branch that sets the decision directly has no outlook.

The one-step score undervalues health and reserves because they pay off later, through strain, shelter and growth. With a horizon of 8, the growth objective's median final population across the eight demo worlds and 20 seeds rises from 0.97 to 3.06 times the start on the island and from 0.55 to 2.60 in the office. The objectives then differ in what they trade: growth ends level with resilience on population or above it, and reserves keeps the most supply at a smaller population. Resilience gains little because it already favors what pays off later. With random disasters, which the outlook cannot see, resilience still ends ahead on population. The outlook costs one evaluation per candidate and generation of the horizon.

A spec with a horizon records as `evoframe/5`, and a comparison as `evoframe/comparison-4`, so older players reject it instead of replaying it with other rules. Specs without one keep their format and results.

## Changes along the way

`spec.turns` lists changes that take hold from a round on: `{at, goal}`, `{at, plan:[60,25,15]}` for a fixed split and `{at, seed}` for other luck. An event can carry `since`, the first round in which anyone may know about it. Everything before a change stays the same, so a branch is a whole spec that replays like any other. `src/multiverse.js` builds branches, computes futures and writes share links.

## Ruled worlds

`spec.realm = {ruler, rules}` puts a ruler in charge. In each round the ruler issues one decree out of those that the facts and the rule book allow. The built-in ruler scores every decree from its temper (care, greed, pride, fear) and the state. A model answers with `{decree, weights, say, twist}` instead. `verdict` in `src/realm.js` bounds every field: a twist moves trust, tension, supplies, weapons or knowledge by at most 20 points and may start riots, a war or a peace. A decree that the rule book forbids is dropped, the story says so, and the built-in ruler decides that round.

`turns` can also hold `{at, rules}`, `{at, ruler}` and `{at, whisper}`. Known rules and ideas are in `src/rulebook.js`, and plain sentences are kept as written. Trust under 34% brings riots and under 14% the government falls. Tension of 93% or more can bring an attack. `run.frames[t].realm` records all of it. These are the rules of a game and make no claim about real governments.

A spec with turns, a realm or a `since` event records as `evoframe/6`. Model replies travel in `proposals`. A comparison leaves turns and realms out, so that each lane keeps one strategy.

### Scenes of events

A scene is plain data: `{place, people:[{who, count, doing}], things:[{what, count, state, at, parts}], effects}`. A model's answer carries it as `scene`, and an event that a person described carries it beside its words in `says`. `sceneOf` in `src/scenery.js` bounds it to four groups, five things and a few effects, and drops what it can't read. `readScene` finds one in plain words, without a model. A scene changes no number, so the same run with and without scenes reaches the same states.

`cast` matches a scene with what can be drawn and scores it. Each part counts 1 when it is drawn as asked, ½ when something close stands in for it and 0 when it is missing. People and things that the event's own words name also count, so a model can't raise the score by leaving them out. The score says how much of the description is in the picture. It doesn't judge how good the picture looks.

`src/things.js` holds the catalogue as text: one line for each thing, with other words for it and its shapes in metres. `parts` in a scene use the same shapes, so a model can draw what is missing. `test/scenery.test.js` checks every line and fails when the catalogue passes its size limit.

### Saved recordings

`test/fixtures/formats.json` holds one small recording in every format the importer reads, with the states each one reached when it was made. `test/format-goldens.test.js` replays them and names the first lane, turn and value that moved. A new format fails the test until it has a recording. Add it with `node bin/goldens.js --update`, which rewrites the file, so only run it together with a version change that keeps older recordings replaying as before.

## Evaluation

All candidates see the same climate, event intensities and draw for stochastic population rounding. Each world has its own transition equations in `src/engine.js`. The base score is 50. Three weighted contributions reward the fractional change in population multiplied by 280, the change in supply points and the change in health points.

| Objective | Population | Supply | Health |
| --- | ---: | ---: | ---: |
| balanced | 0.38 | 0.30 | 0.32 |
| growth | 0.68 | 0.16 | 0.16 |
| resilience | 0.21 | 0.19 | 0.60 |
| reserves | 0.20 | 0.60 | 0.20 |

Losses below 34 supply points and 36 health points carry additional penalties of 0.85 and 0.8 per point respectively. Each backlog unit costs 0.12. Expansion earns up to 1.4. Extinction costs 100. Scores are rounded to two decimals. A stable sort resolves equal scores by proposal order. These are explicit design choices for an illustrative model. None is a measured economic or ecological parameter.

Three worlds add a rule of their own. In the megacity, transit below 46 points crowds the trains and costs livability. In the future city, reactors supply energy and also thicken the smog, which costs hope. On the alien world, the light harvest grows with harmony, and heavy harvests lower it.

The six general effects are shortage, storm, aid, freeze, stress and boom. A freeze caps positive population changes. A storm damages resources and health, reduced by prior resilience and current protection. The start generation is inclusive and duration defaults to one. Overlapping intensities of the same type are capped at three.

## Natural disasters

`src/disasters.js` lists ten more effects with their cost per generation: supply points, health points, the share of the population and building progress. `damage` multiplies each cost by the event's force, by the exposure of the world and by `1 - helps × readiness`. Readiness runs from 0 to 1. For floods, wind, fire, quakes and meteors it is the same shield that softens a storm. For drought, heat and cold it is `clamp(stock / 125 + 0.2 × production effort, 0, 0.85) / 0.85`. A wildfire counts 1.35 times while a drought or heatwave is active. After its first generation an earthquake keeps 0.35 of its force.

`localize` runs when a scenario gets its place. It renames a disaster for the planet or replaces it with one that can happen there. `spec.surprises` is `rare` or `often`. `surprises(spec)` then draws at most one disaster per generation from its own seeded stream, with weights for the region and season, and keeps it apart from other disasters. `conditions` merges scheduled events and surprises, so every candidate and every lane faces the same ones.

Recipes with a disaster, with surprises or with scheduled activities use `evoframe/3` and `evoframe/comparison-2`. Older players reject them instead of replaying them with other rules. Recipes without them keep their format and their results. A run longer than 120 generations has a population ceiling, `capacity`, and uses `evoframe/4` or `evoframe/comparison-3`. Its eras are ordinary events in the spec.

## Extension points

- `src/scenario.js` owns validation, the limited offline English parser and named packs. `src/model.js` turns language-model replies into the same bounded data format.
- `src/environment.js` defines site presets, local time and seasonal offsets. `web/atmosphere.js` translates them into light, precipitation and palette.
- `src/comparison.js` supplies the matched experiments. `web/studio.js` handles the picker and comparison views. `bin/split-film.js` renders an offline film with the same data.
- `src/engine.js` evaluates candidates and stores the lineage, counterfactual states and selected state. The archived policy IDs link back to candidate rows.
- `web/scene.js` chooses a shot, interpolates world state and hands the frame to one place. The renderer only reads run data.
- `web/architect.js` models, lights and shades everything that stands still: sun shadows from two shadow maps, sky light from a map of heights, reflections, fog, and lamps for rooms. It keeps separate pictures for daylight, moonlight and lamps. A camera is either parallel or a panorama with an eye, a horizon and a direction.
- `web/bakery.js` turns the plan of a place into pictures, object by object. A place registers its layout with `plan(name, make)`. `make` receives plain data and returns the ground, the objects with their floor areas, the camera and the light.
- `web/crew.js` runs the same plans in a worker. The built player starts the worker from its own script, up to the mark that `bin/inline.js` sets before the page's own module. Without a worker the page does this work in small steps within a time budget. Films and tests pass no budget and always get finished pictures in the page's thread.
- `web/cityscape.js` keeps the pictures of up to four places, sorts them with everything that moves, and shows the last season until the next one is ready.
- `web/climate.js` maps every site and season to light, sky, fog and ground colors. `web/landscape.js` builds ground, water, woods and skies from them. `web/outskirts.js` and `web/harbor.js` continue a town to the horizon. `web/stage.js` moves people and vehicles, and draws people from the angle at which the camera sees them.
- `web/tidehaven.js`, `web/wilds.js`, `web/colony.js`, `web/glowwood.js`, `web/metro.js`, `web/sunport.js`, `web/dystopia.js`, `web/workplace.js`, `web/tower.js` and `web/evolution.js` each hold one place.
- `web/fury.js` draws the moving side of a disaster: funnel, rain, lightning, snow, fire, tremors, impacts and the marks they leave. Scenes call its hooks through `v.fury`. The still side belongs to `climateOf(pal, env)`. An `env.hazard` changes light, air, colors and water, and gives the look a key of its own, so a flooded or dried-out place is baked like another season. `picture()` cuts objects off at the height of flood water and shows the water on the ground. The player prepares the next look in the worker up to three generations ahead and fades between looks.
- `web/scene-assets.js` stages what the director chose: props, light, walks and groups. The studio calls it by name. The other places hand it their helpers through `v.staging`, which `compose` calls before it sorts the frame.
- `web/tableau.js` builds the scene of an event on open ground, and `grounds` in that file says where it stands in each world. `gpu/world.js` moves the eye there when the player passes `close`. `web/library.js` keeps the drawings that a player's AI made, and `web/scenecard.js` shows the score.
- `web/hazards.js` is the disaster panel. It computes the run again with the changed events and adds a sentence for each to the brief.
- `web/atlas.js` holds the places of the world map, paints its globes and plays the journeys. A new place needs an entry in `places` with a position for wide and for tall screens, and a still picture from `bin/previews.js`.
- `src/trace.js` imports recorded experiments. It requires a finite metric shared across child observations and ignores untrusted source code. The importer keeps the first 100 finite metrics per observation.
- `bin/inline.js` bundles the app's small acyclic module graph. It supports named imports from local modules and named exports, one name per line. Preserve that convention or replace it with a standard build tool before introducing more complex module syntax.

For a custom district experiment, copy [city.json](../examples/city.json). Change the three metric names, action names, unit and rates under `spec.design`. Rates from 0.7 to 1.3 multiply production, protection and expansion effectiveness. Place nine zones in row-major order using housing, tower, clinic, factory, lab, solar, depot or park. Zones set appearance. Policy rates, starting state and shocks determine outcomes. A fundamentally different set of causal rules needs a new evaluator.

## Evidence and privacy

A workflow can collect one JSONL row per branch and decision, including generation zero, with `--audit`. Each row records the state, story, climate, events, winner ID and evaluated alternatives. In trace mode, the recorded observation takes the place of the simulated candidates. Recipes contain the scenario, seed and recorded model proposals. They exclude connection settings. Run and evidence files can contain private prompts or identifiers. Review them before sharing.

# Evoframe

[![Check](https://github.com/genesis-nexus/evoframe/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/genesis-nexus/evoframe/actions/workflows/check.yml)
[![CodeQL](https://github.com/genesis-nexus/evoframe/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/genesis-nexus/evoframe/actions/workflows/codeql.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js 20 or newer](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](package.json)

Describe an experiment and watch it play out in a living 3D world. Pause on a decision to inspect the competing policies, the conditions they faced and the outcome that won.

![Engineers at work in the Colombo office during the morale-first run](docs/office.png)

<details>
<summary>Contents</summary>

- [Run from source](#run-from-source)
- [Watch an event become a scene](#watch-an-event-become-a-scene)
- [Walk through the office](#walk-through-the-office)
- [Try the local decision lab](#try-the-local-decision-lab)
- [Use a ChatGPT or Claude subscription](#use-a-chatgpt-or-claude-subscription)
- [Travel between worlds](#travel-between-worlds)
- [Let disaster strike](#let-disaster-strike)
- [Run your own simulation](#run-your-own-simulation)
- [Compare decisions in the same world](#compare-decisions-in-the-same-world)
- [Choose a place and a calendar](#choose-a-place-and-a-calendar)
- [What can a prompt change?](#what-can-a-prompt-change)
- [Run an experiment for hours](#run-an-experiment-for-hours)
- [Connect your own model](#connect-your-own-model)
- [Use the engine in a workflow](#use-the-engine-in-a-workflow)
- [Replay OpenEvolve traces](#replay-openevolve-traces)
- [Preview the office in Three.js](#preview-the-office-in-threejs)
- [Use your run as a live macOS wallpaper](#use-your-run-as-a-live-macos-wallpaper)
- [Render a film](#render-a-film)
- [Security and privacy](#security-and-privacy)

</details>

## Run from source

Use Node.js 20 or newer. Local scenarios, tests and the bundled decision experiment run without installing packages, downloading a model or setting an API key.

```sh
git clone https://github.com/genesis-nexus/evoframe.git
cd evoframe
npm run check
npm start
```

Open [the local player](http://127.0.0.1:4178). Choose **Scenarios → One office, three bosses** or open `dist/office.html` directly. The check command builds all six browser players in `dist/`.

For a first contribution, see the [contribution guide](CONTRIBUTING.md) and the [source map](AGENTS.md).

## Play with your own AI

Your AI can rule a village, a city or a colony. You write its rule book, whisper ideas in its ear and watch what becomes of the world.

```sh
git clone https://github.com/genesis-nexus/evoframe.git
cd evoframe
npm start
```

1. Open [the local player](http://127.0.0.1:4178) and choose **AI ruler**, then **Connect an AI**.
2. Choose **Claude Code** or **Codex**. Evoframe finds the command on your computer and asks the plan that it is signed in to, one short question a round. A run of 24 rounds takes up to 24 calls, and your plan's limits apply. There is no key to paste, and Evoframe never sees your account.
3. Pick a ruler and start the reign. Add rules in your own words, such as “Every weapon must be painted pink”. Whisper an idea and see where it leads: unrest, a fallen government, a war with the neighbor or a nuclear winter. The challenges give you something to aim for.

Not signed in yet? Run `claude` or `codex login` in a terminal once, then choose **Look again**. You can also open **Use an API key** for OpenAI, OpenRouter, Google Gemini, another compatible address, or Ollama on your own computer. A key stays in the tab's memory.

The model decides and the engine works out what happens, within the same limits for everyone. Each reply is part of the run, so a saved or shared reign plays back exactly, without a model. Without an AI, a built-in ruler plays by simple rules and skips the ones it can't read.

## See a hundred futures

Every world shows its best, typical and worst outcome above the timeline. **100 futures** opens all of them: four ways to lead, each with the same 25 turns of luck. Tap a line to watch that future from the same round. **What if…** changes one thing from the next round on, such as who leads, a flood or the luck, and starts a new timeline beside the old one. **Share** copies a link that opens the exact world, branch and round. The link holds the whole world, and nothing is stored on a server.

## Watch an event become a scene

Open **What if…** in a village, a city or a colony and describe an event, such as “Pirates raid the harbor and burn two boats”. The camera goes down to the shore and shows it. The eye button keeps the camera wide instead. You can also put an event in a scenario: “A coastal village. Pirates raid the harbor in season 4.”

With your AI in charge, every round comes with a scene: who is there, what they do, which things stand around and in which state. The engine draws it from a catalogue of 73 things, 13 kinds of people and 16 actions. **Drawn: 5 of 6** under the caption says how much of the event is in the picture. Tap it to see each part and what is missing.

The pictures grow with use. When your AI needs something that the catalogue lacks, it designs it from up to 28 simple shapes. The engine checks the design, draws it and keeps it in your browser for next time. This shelf holds up to 80 drawings or 48 KB, and what is used least makes room. A saved or shared run carries only the drawings that it shows. **Save my drawings** in the same panel writes them to a file, and `node bin/things.js evoframe-drawings.json` adds the good ones to the catalogue for everyone. The catalogue is text with a limit of 40 KB, half of which is in use, so the app stays small.

Open **Scenarios → Studio after hours** or `dist/director.html`. The nine-week Colombo example includes a party, an argument, a resignation, expansion, a power cut, three unfamiliar events and a shutdown. Open **Scenes** to inspect the recorded events, play a shot, or try **Seed swap** in a copy of the run. Save the run to play the same decisions and visual instructions offline.

![An office party, an expansion, a power cut and a prototype exhibition in the same studio](docs/scenes.jpg)

Try this prompt in single view.

> Follow 40 engineers in Colombo for 8 weeks. An office party in week 2. A power outage in week 4. Scene “Prototype exhibition” in week 6.

The same events work in the other worlds, where a group gathers on open ground. The [scene director guide](docs/scene-director.md) covers model actions, scheduled effects, offline examples, local Laya and chat settings, the replay format and adding animations. The default director makes zero network requests.

## Walk through the office

Open **One office, three bosses** in your browser. The three towers start with the same 40 engineers. Pause at week 16, choose **Enter** on **Hiring first**, then use **All offices** to visit **Morale first** at the same point. Compare the empty chairs and work piles. Drag to pan and use the zoom buttons to look closer. **Floor view** and **Tower view** switch the perspective across the comparison.

- The seven floors have 28 workplaces behind glass. A team at its starting size lights 15 bays. The number scales with headcount until all 28 are lit. Read **Staff** for the exact number.
- The floor view stands inside the building, with the town outside its windows. It shows up to 12 people representing a team. Each has a look and habits of their own. They type, sip coffee, take calls, stretch, present and walk the aisle. Their grouping, posture and expressions reflect the strategy, pressure and team morale. Low morale brings slumped shoulders and heads in hands, high morale brings chats and the odd cheer. The simulation tracks group outcomes. The figures have no individual decision state.
- Paper stacks grow with the backlog. The whiteboard plots up to nine recent observations of morale in teal and backlog in orange. The backlog line tops out at 100. Use the displayed metrics for precise values.
- Light and weather follow the local calendar. Changing the view leaves the decisions, time and random seed intact.

Both views render locally and work with replay files. From a source checkout, run `npm run build` to create the player and `npm run lab` to build the separate decision lab.

## Try the local decision lab

Open `dist/decision-lab.html` for **A quarter in Colombo** to change a decision, replay any of 33 different final headcounts, and compare five strategies. The player uses saved scores from a local Laya run and needs no key. The [experiment guide](lab/README.md) covers live inference with Ollama, the decision loop, and the full count of 11,943,936 legal paths. This experiment is separate from the main scenario editor.

## Use a ChatGPT or Claude subscription

Open the bundled player, describe an experiment and press **Chat** to bring a response from an ordinary conversation. Select one reply or up to four feedback checkpoints. For an assistant that can operate the simulation directly, see the [local tool and desktop extension guide](docs/assistants.md). The connector makes no provider calls. The signed-in host handles model use under its own plan and billing settings.

Open `dist/colombo-assistant.html` locally for the interactive Colombo example. Read [the Living Worlds development plan](docs/Evoframe-Living-Worlds.md) for the work needed to simulate individual decisions.

## Travel between worlds

![Ten places in one style, from Tidehaven and Meridian City to Mars, Glowwood and Ashport](docs/worlds.jpg)

Choose **Map** or press M. The map shows ten places around Earth, the Moon, Mars, Venus, the invented planet Oria and an Earth of the year 2149. Each one waits inside a sphere of glass that shows the real scene, and a place you have visited shows how you left it. Drag to look around, zoom with the wheel, a pinch or the buttons, and choose a place to fly there. A place keeps its run and its position while you are away. Press M or Escape to close the map.

- **Tidehaven** is a village on a bay under high mountains. Food stands in its fields and on the pier, and resilience builds the sea wall.
- **Pine valley** holds a herd between a lake and the forest. Forage grows as shrubs and flowers, and a healthy habitat keeps the woods dense.
- **Mars, the Moon and Venus** share one colony of glass domes in three landscapes: tablelands, craters, and a plateau above the clouds. New domes rise as the settlement grows.
- **Meridian City** is a dense megacity on Tokyo Bay. Transit sets the number and length of its trains and how freely traffic flows. Livability brings trees and people outside. Construction raises new towers floor by floor.
- **Ashport** is a ruined city in 2149, seen down its old main avenue. Energy decides how many windows glow. Hope decides whether people tend gardens and hang lanterns, or fires burn and drones multiply. New homes rise among the ruins.
- **Glowwood** lies on Oria under two suns. Biolight feeds the settlers and harmony keeps the grove and its creatures bright.
- **Sunport** has nine districts between a beach and green hills. A scenario decides what each district is for.

Every place is modeled and lit in 3D on your device, with sun shadows, sky light, reflections and lit windows, and each one changes with its site and season. A background worker does the drawing. A still picture holds the view for the first seconds, then the live scene takes over and sharpens. A browser without workers draws in the page instead, which takes longer.

## Let disaster strike

![A tornado in Sunport, the flooded Meridian City, wildfire in Pine valley and other disasters](docs/disasters.jpg)

Choose **Disasters** or press D while a run plays. Pick what strikes, when, how hard and for how long. The run goes on from the same moment, and everything before the new event stays as it was. Remove an event in the same place.

| Disaster | What helps against it |
| --- | --- |
| Flood, tornado, high winds, hurricane, wildfire, earthquake, meteor shower | Good health and effort spent on protection |
| Drought, heatwave, blizzard | Full reserves and effort spent on production |

Each disaster costs supplies, health, buildings and lives in every generation that it lasts. A wildfire does more harm during a drought or a heatwave. Other planets have their own versions, such as giant dust devils and marsquakes on Mars or solar flares on the Moon. What cannot happen in a place gives way to something that can.

Set **Surprises** to rare or often, and disasters strike without warning. Place and season decide which are likely. They come from the seed, so a run replays exactly, and every strategy in a comparison meets the same ones. A surprise joins the timeline once it strikes.

A prompt can do the same: “a severe flood in month 6 for 3 months”, “a tornado every 5 seasons”, or “natural disasters may strike at random”. **Scenarios** has six ready-made ones, and [the great flood](examples/great-flood.json) compares two strategies in Meridian City. These rules are illustrative. They do not predict real hazards or losses.

## Run your own simulation

Use the local player or open `dist/index.html` directly in a modern browser. The server binds to loopback and serves only the compiled HTML. Try this prompt.

> 32 villagers on an island with limited food. A severe storm in season 4. Aid arrives in season 6. Run 8 generations.

On the default Vancouver Island calendar, food falls from 55% to 37% during the storm and the population ends at 40. [storm.json](examples/storm.json) replays the earlier version of this experiment without a local calendar. Results are illustrative and have no empirical calibration.

- **Scenarios** fills the prompt with an editable example. Enter starts the simulation. Shift+Enter adds another line.
- **Space** plays or pauses. The left and right keys step through decisions. Gold timeline markers identify the beginning of an event.
- **Inspect** shows the parsed assumptions, trends, scores and parent IDs. Use **Edit scenario** to change the brief.
- **Cinema mode** uses a moving camera. Press F to toggle it, click the scene to pause, drag to pan or use the wheel to zoom. Double-click resets the camera. The player opens paused when reduced motion is enabled.
- **Runs and files** keeps up to 15 runs in memory for this tab. Save a JSON recipe before closing the tab. An in-progress model run uses recorded proposals so far and local evolution for the remaining generations when reopened.

## Compare decisions in the same world

![The same autumn storm strikes two villages with different strategies in generation 12](docs/comparison.png)

Open **Scenarios** (the grid icon) and choose either comparison to start playback immediately.

- [One office, three bosses](examples/three-bosses.json) puts three managers in charge of the same 40-person Colombo team. They prioritize hiring, morale or cash over 20 weeks. A hiring freeze, a deadline and reviews test all three. Watch the desks, work piles, reactions and staff counts. The example uses fictional inputs.
- [Four seasons at Tidehaven](examples/comparison.json) starts two villages with 32 people and 47% food under Kyoto's seasonal cycle. Watch a storm hit every sixth generation. On the included seed, the growth strategy ends at 20 villagers and the resilience strategy at 93. Try a different seed or location before drawing conclusions.

For your own comparison, type a scenario and select **Compare**, or leave the prompt empty to compare the current plan. Choose two or three strategies. The input is parsed once. The same initial state, random seed, calendar and event schedule drive every branch. Each branch carries its own decisions forward. The camera stays aligned across all views. On a phone, the views stack vertically. Playback, scrubbing and speed changes work across all of them. **Inspect** compares outcomes, then lets you select a branch to review its decisions. Use **Compare → Single view** to return to a single run.

An evolving strategy scores 12 candidates per generation under its chosen objective. Fixed allocation splits effort into approximate thirds. An **AI model** makes the decision itself. Each AI entry takes its own endpoint, model ID, optional key and call limit. Select 1, 4, 12 or every generation. The displayed maximum counts all selected models. Calls start only when you run the comparison. Schedules start on generation 1 and are spaced evenly over the experiment. The latest allocation holds between calls. Comparison playback begins after decisions are collected, so slow providers cannot desynchronize the animation. Cancel stops outstanding requests. A provider may already have billed work in progress.

The comparison prompt uses local interpretation. For a model-generated brief, use the single-run model settings and simulate first. With the prompt cleared, select **Compare** to reuse the resulting world. Compare actual outcomes such as morale and cash. Scores for two distinct objectives have different weights.

## Choose a place and a calendar

Click the planet, location or clock to open **World settings**. Pick a site, a local start hour, a starting season and 1–30 generations per season. Check the live preview, then **Apply and restart**. This reuses the plan and seed. The setting also applies to new prompts in this tab until **Follow prompt** restores automatic selection. Opening a file or a built-in comparison loads that example's own setting and clears the override. A saved AI comparison replays offline. To have a model make fresh choices in a different environment, enter its connection settings again.

| Body | Sites |
| --- | --- |
| Earth | Vancouver Island, Colombo, Kyoto, Tromsø, Queenstown, Atacama, Tokyo Bay |
| Mars | Gale Crater, Valles Marineris, Planum Boreum |
| Venus | Ishtar Terra, Aphrodite Terra |
| Moon | Sea of Tranquility, Shackleton Crater |
| Oria | Glass Fen, Twin Sun Mesa, Umbra Shelf |
| Earth 2149 | Ashport, Dome Nine |

With automatic selection, try “40 engineers in Colombo at sunset” or “32 islanders in Kyoto. Start in winter at 08:00.” Planet and site control the scenery, light and simulation pressures. The scenario determines the activity. An island on Mars is a speculative settlement. Locations use preset scenery and climate parameters. Earth and Mars advance four local clock hours per generation, Venus and the Moon two. This accelerated clock runs alongside the scenario's own weeks, months or other decision units. Local seasons, lunar phases and weather are stylized. They do not use live observations or astronomical ephemerides.

Windows, lamps and a sweeping lighthouse beam light up at night. Farms, structures, wildlife, occupied desks and work piles respond to state. Spring petals, autumn leaves, snow, polar light, monsoons and dust depend on the preset. Resource levels in the side-by-side desktop view use a 0–100 scale. A population bar fills at twice the starting population. Numerical values remain uncapped by that display scale.

## What can a prompt change?

| World | State | Policies |
| --- | --- | --- |
| Island | Villagers, food, resilience | Farm, protect, build |
| Office | Staff, cash, morale, backlog | Deliver, mentor, hire |
| Space habitat | Crew, oxygen, hull integrity | Recover oxygen, repair, expand |
| City | Configurable population, reserves, reliability | Three configurable investments and nine configurable districts |
| Wildlife | Herd size, forage, habitat | Forage, migrate, breed |
| Megacity | Commuters, transit, livability | Rail lines, public services, high-rises |
| Future city | Citizens, energy, hope | Reactor output, mutual aid, megablocks |
| Alien world | Settlers, biolight, harmony | Light harvest, tending the grove, new pods |

The offline English parser recognizes common nouns, quantities, goals and time expressions. It understands phrases such as “40 engineers”, “for 12 weeks”, “a hiring freeze from week 3 to week 8”, “a storm every 4 seasons” and “protect morale”. Quoting a short title names a run. Unknown details may be ignored. The fallback scene is the island. **Inspect** reveals the interpretation. To test a controlled change, edit a copy of a recipe while keeping its seed fixed.

The renderer draws a representative sample of individuals and buildings. The counters show simulated totals. The wildlife scene represents a single deer herd. The engine evolves resource allocation strategies, with one selected trajectory per strategy. It cannot invent arbitrary 3D assets, physical laws or a new simulation domain from prose.

## Run an experiment for hours

Ask for a long run in the prompt, such as “Run 1600 generations” or “a 2-hour run”. A run can last up to 2000 generations. At normal speed the player shows about 800 generations an hour. The simulation itself takes well under a second.

> 32 villagers on an island with limited food. Natural disasters may strike at random. A 2-hour run.

A run longer than 120 generations changes in two ways, so that it keeps moving.

- **Eras:** good years, lean years, hard years, newcomers and stormy years last 30 to 110 generations each, with calm stretches between them. They come from the seed and join the timeline as ordinary events, so every strategy meets the same ones.
- **A ceiling:** the population grows more slowly as it nears 50 times its start, and stops there. In an office, new work arrives in step with the size of the team.

These runs use the `evoframe/4` and `evoframe/comparison-3` formats. Older players reject them instead of replaying them with other rules.

### Ask a model only at key moments

With `--long`, the evolutionary search runs the whole experiment and a model advises it only at decision points: the start, the first turn of an event or era, a crisis when reserves or health fall below 30 or the population drops by 15%, and a stall when the winning split has barely moved for 30 generations. Points stay at least 40 generations apart, or 20 for an event or a crisis. The advice joins the search as one more candidate for the next 20 generations, as in assist mode, and wins only when it scores best.

- **Budget:** at most 24 calls per run by default, spread across the run so that the second half keeps some. Past the budget the search goes on alone.
- **Reuse:** a point whose situation matches an earlier one, by levels in bands of 20, the population trend, the events under way and the season, reuses that advice with no call. With `--cache FILE` that advice is kept for later runs too.
- **Checkpoint:** `--checkpoint FILE` saves the spec and every answer as they arrive. Run the same command again, without the prompt, to resume after an interruption. The resumed run asks only for the points it has not answered and ends exactly as an uninterrupted run would.
- **Replay:** the saved recipe holds every decision, so the movie replays offline with no calls.

To use the plan that your Claude Code command is signed in to, with no API key in Evoframe, add `--claude`. Each call is one turn of `claude -p` with no tools, MCP servers, settings files or saved session, run from an empty folder. The default model is `haiku`. Set `EVOFRAME_MODEL` to choose another, and `EVOFRAME_CLAUDE_BIN` if the command is not on your path. The plan's own limits apply. If the command is signed in with an API key, that key's account pays.

```sh
node bin/simulate.js "32 villagers on an island with limited food. Natural disasters may strike at random. A 2-hour run." --long --claude --checkpoint island.ckpt.json --cache advice.json --out island.json
```

Use `--model` instead with the same `EVOFRAME_*` settings as above for an OpenAI-compatible endpoint. Without either, `--long` runs the search alone. Change the defaults with `--budget`, `--gap`, `--hold` and `--stall`. Each call sends a short instruction and a briefing of about 700 characters, and gets back one split. The CLI reports the calls, reused points, approximate tokens and, through Claude Code, the tokens it counted.

An assistant can run a long experiment through the local tools too, as `evoframe_long_run` and `evoframe_long_export`. See the [assistant guide](docs/assistants.md#run-a-long-experiment).

## Connect your own model

Open **Local engine** or the chip icon. Enter a base URL, the provider's model ID, and a key if required. Choose a call budget. Set a base ending in `/v1` for endpoints like `https://api.openai.com/v1` or `http://localhost:11434/v1`. A full `/chat/completions` URL also works. The provider must accept OpenAI-compatible Chat Completions messages and return text containing JSON.

One planning call converts the brief to a validated specification. Optionally request a policy proposal before each of the first 4 or 12 generations, or before every generation of a run up to 120 generations. For longer runs, see [Run an experiment for hours](#run-an-experiment-for-hours). The same local evaluator scores every proposal. Stop additional calls in the inspector. A failed live proposal pauses playback and computes the remaining decisions locally. A failed planning request leaves the prior movie in place.

Within a tab or a CLI process, an identical request to the same endpoint and model reuses the first valid reply instead of calling the provider again. Restarting a run, replaying it after changing the view or running the same AI comparison twice therefore costs no new calls. The cache holds up to 200 replies in memory, never stores keys and keeps no reply that failed validation. In the JavaScript API, pass `cache:false` in the model settings to ask again, and read `modelCache.hits` to count the calls saved.

The CLI can keep that cache between runs. Add `--cache FILE` with `--model` and a repeated run replays from the file with no provider calls. Every run reports on standard error how many calls were new and how many were reused. A reply that fails validation still counts, because the provider may bill it. When the endpoint returns token usage, the run prints those totals instead of an estimate from text length. The file holds prompts, endpoint URLs, model IDs and replies, never keys. Each saved reply is validated again before reuse, and one that fails is asked again.

```sh
node bin/simulate.js --model --proposals 4 "A city of 80 robots facing a power outage in month 4" --cache robots-cache.json --out robots.json
```

To price a run before paying for it, add `--estimate`. The CLI builds every request the run would send and prints how many calls and about how many input tokens that comes to, without a key and without sending anything. A long run is priced along the path the search takes on its own, so moments that would reuse advice are counted as free.

```sh
node bin/simulate.js --model --proposals 4 "A city of 80 robots facing a power outage in month 4" --estimate
```

The browser sends requests directly to the selected provider. The app keeps keys in tab memory. Saved comparisons include model IDs and decisions. Recipes omit API keys and endpoint URLs. The text you enter as a prompt is part of the recipe. Use a trusted endpoint and a restricted, revocable key. Only HTTPS and HTTP loopback endpoints are accepted. CORS, local-network permissions or hosting policies can restrict browser access. Use the CLI with environment variables if browser requests are unavailable or you prefer to keep a key out of the browser.

```sh
export EVOFRAME_BASE_URL=http://localhost:11434/v1
export EVOFRAME_MODEL=your-model-id
# Set EVOFRAME_API_KEY through your secret manager if the endpoint requires one.
node bin/simulate.js --model --proposals 4 "A city of 80 robots facing a power outage in month 4" --out robots.json
```

## Use the engine in a workflow

Generate a compact replay and a JSONL evidence file with all candidate scores and outcomes. The CLI refuses to overwrite a run or log. Omit `--out` to write the recipe to standard output. Replay with `--input -` to read it from standard input.

```sh
node bin/simulate.js --input examples/three-bosses.json --out replay.json --audit evidence.jsonl
node bin/simulate.js 'Can 32 islanders build a thriving village with limited food and a storm every six generations?' --location kyoto --seed 2645680042 --hour 8 --length 6 --compare growth,resilience --out kyoto.json
node bin/simulate.js '18 settlers on Mars' --planet mars --location gale --season 2 --compare growth,resilience,fixed --out mars.json
node bin/simulate.js "An office of 35 engineers. A deadline in week 4." --seed 42 --out team.json
node --test
npm run build
```

Run `node bin/simulate.js --help` for all location IDs. The local season index runs from 0 to 3. Choose two or three of `growth`, `resilience`, `reserves`, `balanced` and `fixed`. The CLI supports a shared planning model with `--model`. For separately controlled model branches use the browser or `planComparison` in the JavaScript API.

Add `--horizon 8` to let the search plan ahead. Each generation's score rewards only that generation's change, so on its own the search undervalues health and reserves, which pay off later. With a horizon, it also credits each candidate with the scores its split would earn over the next generations of scheduled events. Across the eight demo worlds and 20 seeds, the growth objective then ends at a median of 3.06 times its starting population on the island instead of 0.97. Recordings with a horizon use a newer format.

A Flywheel workflow can execute these commands as a local task and retain the evidence and recipe as artifacts. No Flywheel installation or credentials are needed. The project borrows the separation between proposals and verification from [Flywheel](https://github.com/genesis-nexus/flywheel), and draws on population search and diversity archives in [OpenEvolve](https://github.com/algorithmicsuperintelligence/openevolve). Both projects are independent. This package does not run generated code or require either runtime.

```js
import { parsePrompt, recipe } from './src/engine.js';
import { located } from './src/environment.js';
import { compare } from './src/comparison.js';

const plan = parsePrompt('A team of 30 engineers. Freeze hiring from week 3 to week 6.');
const run = compare(located(plan, {location:'colombo', hour:17, season:1}));
console.log(run.lanes.map(lane => [lane.name, lane.frames.at(-1).state]));
console.log(JSON.stringify(recipe(run)));
```

## Replay OpenEvolve traces

Open **Scenarios**, then **Open run or OpenEvolve trace**. Use uncompressed JSONL, a JSON array or an object with a `traces` array. The importer accepts up to 10 MB and 10,000 records. It reads iteration, child ID, parent ID, island and numeric metrics. Raw code, diffs, prompts, model responses and artifacts are discarded. Short IDs may still reveal information, so review shared outputs.

Each tower shows one observation, its color identifies an island modulo four, and the bright green tower marks the current child. Arcs show known parent links among the latest 35 records. Height is normalized against the metric range over the complete trace. The displayed maximum is a running maximum even for a cost metric. **Inspect** switches to any numeric child metric common to all records. The included [example](examples/openevolve.jsonl) uses synthetic data.

```sh
node bin/simulate.js --input examples/openevolve.jsonl --metric combined_score --out trace.json
```

## Preview the office in Three.js

![The same week drawn on a canvas and with Three.js](docs/office-3d.jpg)

An optional preview draws the office floor on the graphics card, with a camera that moves, live shadows and room for a crowd. It shows the same recorded weeks as the main player. See [gpu/README.md](gpu/README.md) to build it and to compare both on your own device.

## Use your run as a live macOS wallpaper

Evoframe Wallpaper plays one of your own runs behind the desktop icons. It loops the run on its own: the last scene holds, fades out and the run starts again. It makes no network requests or model calls, and it pauses while the screen sleeps, locks or shows a screen saver.

Build it on a Mac with Node.js 20 or newer and the Xcode command line tools (`xcode-select --install`).

```sh
sh mac/build.sh
open "mac/build/Evoframe Wallpaper.app"
```

The build also makes the 3D wallpaper from `gpu/` when its packages install, and then island and alpine valley runs play in 3D from the player's own high camera. Other places, and comparisons, play in the canvas player.

Click the sparkles icon in the menu bar and choose **Choose a Run…**. Pick a `Replay.json` you saved from the player, or a `Watch.html` from `~/Evoframe-Runs`. The menu also pauses playback, shows captions, fills every display and opens the app at login. A build from source runs on the Mac that built it. The **Wallpaper app** workflow also builds a copy for download, which macOS treats as from an unidentified developer.

To use a run with another wallpaper app, or to watch it full screen in a browser, write it out as one page.

```sh
npm run build
node bin/wallpaper.js Replay.json my-wallpaper.html
```

## Render a film

Install FFmpeg on your PATH and the optional Node canvas package. Film rendering uses the same scene functions as the interactive player and does not call a provider.

```sh
npm install --no-save @napi-rs/canvas@0.1.100
node bin/check-scenes.js
node bin/film.js examples/after-hours.json scenes.mp4 30 24 1440 810
node bin/film.js examples/comparison.json tidehaven.mp4 45 24 1600 900
node bin/film.js examples/three-bosses.json three-bosses.mp4 38 24 1600 900
node bin/film.js examples/office.json studio.png 0.55 24 1280 720
```

Arguments are the input file or world name, output path, duration in seconds, frames per second, width and height. For a PNG, the third argument is a position from 0 to 1. The H.264 movie includes captions and a progress bar, with no audio. Choose a fresh output name since FFmpeg replaces an existing movie at the same path.

For a 27.5-second tour of the three strategies, render the built-in office comparison with close-ups and captions. The second command saves a single shot at 20 seconds.

```sh
node bin/office-reel.js office.mp4
node bin/office-reel.js office.png 20
```

The map, the scenario cards and the first seconds of a visit use still pictures of the real scenes, stored in `web/previews`. Take them again after a visual change with `node bin/previews.js`, or name the places to renew, such as `node bin/previews.js mars moon`.

## Security and privacy

Evoframe has no accounts, telemetry or hosted service. It contacts a model only when you connect one, and then sends your scenario and the state of the run to the endpoint you chose. API keys stay in the memory of the tab or in your environment, and never enter a saved run. Saved runs do contain the text of your prompt, so read one before you share it.

Please report a vulnerability privately, as the [security policy](SECURITY.md) describes.

[Engine design](docs/engine.md) · [Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [MIT license](LICENSE)

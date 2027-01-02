<div align="center">

# Evoframe

**Describe a world. Put an AI in charge. Watch what happens to it.**

[evoframe.gnexus.online](https://evoframe.gnexus.online/) · [Play in your browser](https://evoframe.gnexus.online/play/) · [Guide](docs/guide.md) · [Contribute](CONTRIBUTING.md)

[![Check](https://github.com/genesis-nexus/evoframe/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/genesis-nexus/evoframe/actions/workflows/check.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-2f6f5e.svg)](LICENSE)
[![Node.js 20 or newer](https://img.shields.io/badge/node-%3E%3D20-2f6f5e.svg)](package.json)

<img src="docs/hero.webp" width="960" alt="A coastal village, a tornado over a city, a colony on Mars, a glowing forest and a megacity at night, each shown above the prompt that made it">

</div>

Write a few sentences, and Evoframe turns them into a living 3D world. It plays out round by round, with seasons, shortages and storms. Every run can be paused, questioned, branched and replayed exactly. It runs on your computer, with no account and nothing to install besides Node.js.

## Run from source

```sh
git clone https://github.com/genesis-nexus/evoframe.git
cd evoframe
npm start
```

Open [127.0.0.1:4178](http://127.0.0.1:4178) and type a scenario:

> 32 villagers on an island with limited food. A severe storm in season 4. Aid arrives in season 6.

You need [Node.js](https://nodejs.org) 20 or newer. To look around first, [play in your browser](https://evoframe.gnexus.online/play/).

## Play with your own AI

![Rook the general rules Tidehaven in autumn. A panel shows the trust of the people, the tension with the neighbors and the rule book.](docs/ai-ruler.webp)

Give a world a ruler, and let your AI make every decision. You write the rule book and whisper ideas, good or evil. What follows can be a golden age, a fallen government or a nuclear winter.

1. Run `npm start`, then choose **AI ruler** and **Connect an AI**.
2. Pick **Claude Code** or **Codex**. Evoframe uses the plan that the command is already signed in to, so there is no key to paste. You can also use an API key, or Ollama on your own computer.
3. Choose a ruler and start the reign.

A round takes one model call, and your plan's limits apply. Before you start, the panel shows how many calls and about how many input tokens a reign in that world would take. Without an AI, a built-in ruler plays by simple rules. [More about ruling a world](docs/guide.md#play-with-your-own-ai)

## See a hundred futures

![A chart of 100 possible futures beside the village. The best one ends with 118 villagers and the worst with 5.](docs/futures.webp)

One run is one story. **100 futures** shows how else it could have gone: four ways to lead, each with the same 25 turns of luck. Tap a line to watch that future. **What if…** changes one thing and starts a new timeline, and **Share** copies a link to the exact world and round. [More about futures](docs/guide.md#see-a-hundred-futures)

## Pick a world, then give it a problem

![Nine places: Tidehaven, Meridian City, Mars, Glowwood, Ashport, Pine valley, Sunport, the Moon and a studio in Colombo](docs/worlds.webp)

Start from a village, a megacity, a ruined city in 2149, a wild valley, a colony on another planet or a studio in Colombo. Each has its own seasons, supplies and trouble.

![A tornado, a flood, a wildfire and a meteor shower](docs/trouble.webp)

Then send in a flood, a tornado or a meteor shower, or let **Surprises** decide. Good preparation limits the damage. [Worlds](docs/guide.md#travel-between-worlds) · [Disasters](docs/guide.md#let-disaster-strike)

## How it works

1. **You describe a world.** A local parser turns the text into people, supplies and events. A connected AI can do this step instead.
2. **Each round needs a decision.** By default, twelve plans compete and the best one wins. The next round mixes and mutates the strongest. This is the evolution in Evoframe, and it uses no AI.
3. **An AI can take part.** It can suggest a plan to the search, control one side of a comparison, or rule alone.
4. **The engine works out the result.** It applies the same rules to every plan. An AI decides, but never writes the outcome.
5. **The player draws it in 3D.** The run keeps its seed and every decision, so it replays exactly and offline.

The rules are simplified and made for exploring ideas. They do not predict the real world. [Engine design](docs/engine.md)

## Use the engine in a workflow

Run scenarios from the terminal and log every score. The same seed gives the same result.

```sh
node bin/simulate.js "18 settlers on Mars" --out mars.json --audit scores.jsonl
```

Compare strategies with `--compare growth,resilience`, or run for hours with `--long`. An assistant can also run experiments itself through the local MCP server:

```sh
claude mcp add --transport stdio --scope local evoframe -- node "$PWD/bin/mcp.js"
```

[Command line](docs/guide.md#use-the-engine-in-a-workflow) · [Assistants](docs/assistants.md)

## Use your run as a live macOS wallpaper

Save a run from the player, then build the wallpaper app on your Mac. It needs the Xcode command line tools.

```sh
sh mac/build.sh
open "mac/build/Evoframe Wallpaper.app"
```

For any other system, `node bin/wallpaper.js Replay.json my-wallpaper.html` writes one full-screen page. It uses the player in `dist/`, so run `npm run build` first. [Wallpaper guide](docs/guide.md#use-your-run-as-a-live-macos-wallpaper)

## Learn more

- [Guide](docs/guide.md): Every feature of the player and the command line
- [Assistants](docs/assistants.md): Use Claude, ChatGPT, Claude Code or Codex
- [Scene director](docs/scene-director.md): How events become scenes
- [Engine design](docs/engine.md): State, search, seeds and recording formats
- [Three.js views](gpu/README.md): How the 3D worlds are drawn
- [Source map](AGENTS.md): Where each part of the code lives

## Security and privacy

Evoframe has no accounts and no telemetry. It contacts a model only when you connect one, and sends it the scenario and the state of the run. API keys stay in the memory of the tab or in your environment, and never enter a saved run. Saved runs and shared links do contain your prompt. Please report a vulnerability through the [security policy](SECURITY.md).

## Contribute

New worlds, disasters, drawings and fixes are welcome. Read the [contribution guide](CONTRIBUTING.md), then run `npm run check`. Everyone follows the [code of conduct](CODE_OF_CONDUCT.md).

Released under the [MIT license](LICENSE).

# Working on Evoframe

Evoframe is a local-first simulation engine with a live 3D player. Preserve the ability to run an example and replay it offline from a fresh checkout.

## Start a change

1. Read the assigned issue and check for a linked pull request. Issues labeled [good first issue](https://github.com/genesis-nexus/evoframe/labels/good%20first%20issue) suit a first change. Use the issue or the maintainer's assignment to coordinate ownership.
2. Work on a separate branch from current `main`, for example `agent/12-office-occupancy`. Use a separate clone or worktree for each simultaneous session. Keep unrelated work intact.
3. Identify the scenario and acceptance check before editing. Coordinate changes to shared formats or the evaluator with other active contributors.
4. Run `npm run check` with Node.js 20 or newer. This runs tests and builds all six offline HTML players. No dependency install, network access or model key is needed.
5. Open a focused pull request. Include the issue, what changed, how to reproduce it, checks run, and any remaining uncertainty. Link the branch and the last tested commit if handing off unfinished work.

## Source map

| Task | Start here | Verification |
| --- | --- | --- |
| Parse prompts, validate specs, set the calendar | `src/scenario.js`, `src/environment.js` | `test/engine.test.js`, `test/comparison.test.js` |
| Compute state and compare strategies | `src/engine.js`, `src/comparison.js`, `src/demos.js` | Fixed-seed runs and `examples/three-bosses.json` |
| Change natural disasters | `src/disasters.js` holds costs, odds and names, `web/climate.js` the look of each, `web/fury.js` what moves, `web/hazards.js` the panel | `test/disasters.test.js`, `node bin/check-scenes.js disasters`, then the start and end of one in the built player |
| Run long experiments and advise them | `src/eras.js` adds eras and a ceiling, `src/advisor.js` picks decision points and replays advice, `bin/claude-transport.js` asks through Claude Code | `test/long-run.test.js`, then a `--long` run with a checkpoint |
| Futures, branches, share links and rulers | `src/multiverse.js`, `src/realm.js` holds the rules of a reign, `src/rulebook.js` its words, `web/verse.js` and `web/throne.js` the panels, `web/fan.js` the chart | `test/multiverse.test.js`, then a reign in the built player on a wide and a narrow screen |
| Draw what an event describes | `src/things.js` is the catalogue, `src/scenery.js` reads, checks and scores a scene, `web/tableau.js` stages it, `web/library.js` keeps drawings that an AI made, `bin/things.js` adds them to the catalogue | `test/scenery.test.js`, then **What if…** → **Describe an event** in the built player, by day and by night |
| Ask a person's own AI plan | `bin/serve.js` answers the local page only, `bin/plans.js` finds Claude Code and Codex, `web/helper.js` is the page's side | `test/serve.test.js` |
| Change the website's home page engine | `site/home.js`, `site/reigns/` holds scripted example reigns, `site/build-home.mjs` | `test/site-reigns.test.js` checks that each reign still ends as its page says, then `node site/reign.mjs site/reigns/village-kind.json` |
| Load recipes and OpenEvolve traces | `src/trace.js` | `test/import.test.js` and saved examples |
| Render an office | `web/workplace.js` is the floor, `web/tower.js` the building, `web/harbor.js` the town around both, `web/furniture.js` the pieces | `test/office-view.test.js` and the built office player |
| Direct events and verify recorded scenes | `src/activities.js` reads events, `src/intents.js` reads everyday actions, `src/director.js` ranks and stages them, `src/scene-model.js` is the optional local director, `web/scene-assets.js` holds props, light and who moves where, `web/direction.js` the panel | `test/director.test.js`, `test/player.test.js`, `node bin/check-scenes.js office`, then `dist/director.html` |
| Draw or animate people | `web/people.js` places them, `web/cast.js` holds looks and habits, `web/motion.js` poses, `web/body.js` the skeleton and meshes, `web/raster.js` the lighting | `test/people.test.js`, then a close-up in the built office player |
| Edit playback controls | `web/app.js`, `web/studio.js`, `web/style.css`, `web/pacing.js` sets resolution, frame rate and the loading hold | `test/pacing.test.js`, `node bin/probe.js`, then desktop, full-screen cinema and narrow-screen playback |
| Change a landscape | `web/tidehaven.js`, `web/wilds.js`, `web/colony.js`, `web/glowwood.js` lay it out, `web/climate.js` holds the light, colors and sky of every site and season, `web/landscape.js` the ground, water and trees, `web/habitat.js` the domes and vehicles, `web/stage.js` moves people and things | `test/worlds.test.js`, then day, night, two seasons, and high and low states in the built player |
| Change a city | `web/metro.js`, `web/sunport.js`, `web/dystopia.js` lay it out, `web/outskirts.js` continues it to the horizon, `web/blocks.js` and `web/ruins.js` hold the parts | The same checks |
| Change light, pictures or drawing order | `web/architect.js` models, lights and shades, `web/bakery.js` turns a plan into pictures, `web/crew.js` runs that in a worker, `web/cityscape.js` keeps the pictures and orders the frame | `test/worlds.test.js`, `bin/check-scenes.js`, and frame times in the built player |
| Change the world map or the stills | `web/atlas.js`, `web/previews.js`, `bin/previews.js` | `test/worlds.test.js`, then a journey there and back on a wide and a narrow screen |
| Work on a model or assistant | `src/model.js`, `src/companion.js`, `bin/mcp.js`, `web/chat.js` | `test/model.test.js` and `test/companion.test.js` |
| Explore constrained local decisions | `lab/quarter.js`, `lab/signals.js`, `lab/run.js`, `lab/player.js` | `test/decision.test.js` and [the experiment guide](lab/README.md) |
| Work on the Three.js views | [gpu/README.md](gpu/README.md) lists its parts. `web/depth.js` lets the player draw every outdoor place with `gpu/world.js`, `gpu/record.js` stands in for the brushes of the scene code | `test/gpu-rig.test.js`, then `npm ci && npm run check` in `gpu/` and `dist/office-3d.html` in a browser with WebGPU and one without |
| Build and export | `bin/inline.js`, `bin/build.js`, `lab/build.js`, `bin/film.js` | Rebuild from source and open the generated file offline |
| Change the live wallpaper | Wallpaper mode in `web/app.js` and `web/style.css`, `bin/wallpaper.js`, the macOS app in `mac/` | `test/wallpaper.test.js`, then `sh mac/build.sh` on a Mac and a full loop on the desktop |

## Preserve the experiment

- Separate simulation state from animation time. Rendering, zooming and scrubbing must leave the recorded decisions untouched. The current office depicts a team in aggregate.
- Keep seeded comparisons matched. Test any change to outcome logic against the [recording formats](docs/engine.md). Version changes that would reinterpret existing recordings.
- Keep model output bounded and declarative. Use mocks or saved local scores in tests. Keep credentials, private prompts, generated runs and `dist/` out of Git. Avoid any implicit switch to a paid provider.
- Edit source modules. The HTML bundler supports named imports (with `as`), `import * as` and named exports with one name per line, and it stops the build when an import names something that is not exported. Three.js comes from the pinned copy in `vendor/three`; change it only with `gpu/vendor.js`. A scene registers its layout with `plan()`, so the same code also runs in a worker: pass it plain data and keep the document out of it. Test the resulting player when changing a browser module.
- For visual changes compare the same week, lane and screen size before and after. Try week 16 in `dist/office.html`, enter an office and return to all three. For the optional native rendering checks, see [Render a film](docs/guide.md#render-a-film).

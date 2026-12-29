# Working on Evoframe

Evoframe is a local-first simulation engine with a live isometric player. Preserve the ability to run an example and replay it offline from a fresh checkout.

## Start a change

1. Read the assigned issue and check for a linked pull request. The [starter tasks](docs/starter-tasks.md) are independent proposals. Use the issue or the maintainer's assignment to coordinate ownership.
2. Work on a separate branch from current `main`, for example `agent/12-office-occupancy`. Use a separate clone or worktree for each simultaneous session. Keep unrelated work intact.
3. Identify the scenario and acceptance check before editing. Coordinate changes to shared formats or the evaluator with other active contributors.
4. Run `npm run check` with Node.js 20 or newer. This runs tests and builds all four offline HTML players. No dependency install, network access or model key is needed.
5. Open a focused pull request. Include the issue, what changed, how to reproduce it, checks run, and any remaining uncertainty. Link the branch and the last tested commit if handing off unfinished work.

## Source map

| Task | Start here | Verification |
| --- | --- | --- |
| Parse prompts, validate specs, set the calendar | `src/scenario.js`, `src/environment.js` | `test/engine.test.js`, `test/comparison.test.js` |
| Compute state and compare strategies | `src/engine.js`, `src/comparison.js`, `src/demos.js` | Fixed-seed runs and `examples/three-bosses.json` |
| Load recipes and OpenEvolve traces | `src/trace.js` | `test/import.test.js` and saved examples |
| Render an office | `web/scene.js`, `web/district.js`, `web/tower.js`, `web/workplace.js`, `web/people.js` | `test/office-view.test.js` and the built office player |
| Draw or animate people | `web/people.js` places them, `web/cast.js` holds looks and habits, `web/motion.js` poses, `web/body.js` the skeleton and meshes, `web/raster.js` the lighting | `test/people.test.js`, then a close-up in the built office player |
| Edit playback controls or other worlds | `web/app.js`, `web/studio.js`, `web/style.css`, `web/valley.js`, `web/worlds.js` | Desktop and narrow-screen playback |
| Work on a model or assistant | `src/model.js`, `src/companion.js`, `bin/mcp.js`, `web/chat.js` | `test/model.test.js` and `test/companion.test.js` |
| Explore constrained local decisions | `lab/quarter.js`, `lab/signals.js`, `lab/run.js`, `lab/player.js` | `test/decision.test.js` and [the experiment guide](lab/README.md) |
| Build and export | `bin/inline.js`, `bin/build.js`, `lab/build.js`, `bin/film.js` | Rebuild from source and open the generated file offline |

## Preserve the experiment

- Separate simulation state from animation time. Rendering, zooming and scrubbing must leave the recorded decisions untouched. The current office depicts a team in aggregate.
- Keep seeded comparisons matched. Test any change to outcome logic against the [recording formats](docs/engine.md). Version changes that would reinterpret existing recordings.
- Keep model output bounded and declarative. Use mocks or saved local scores in tests. Keep credentials, private prompts, generated runs and `dist/` out of Git. Avoid any implicit switch to a paid provider.
- Edit source modules. The HTML bundler supports named imports and named exports. Test the resulting player when changing a browser module.
- For visual changes compare the same week, lane and screen size before and after. Try week 16 in `dist/office.html`, enter an office and return to all three. For the optional native rendering checks, see [Render a film](README.md#render-a-film).

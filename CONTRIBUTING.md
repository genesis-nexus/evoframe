# Contributing

Start with Node.js 20 or newer. Run `npm run check`, then open `dist/index.html` or run `npm start`. The optional movie renderer is documented in the README.

Read the [source map](AGENTS.md) and [starter tasks](docs/starter-tasks.md). Before taking a task, check the issue and pull request lists for work in progress. Coordinate scope on the issue and use a separate branch for each contribution. Give an agent the issue, relevant example and acceptance checks. Keep the review and merge separate from implementation when several agents are working at once.

For a change to the evaluator, include a small fixed-seed example. Check that the same policy faces the same conditions on replay. Version the recipe format if a change would alter earlier recorded outcomes. Keep model input bounded and declarative. Never evaluate downloaded or model-generated code.

For a new world, define a pack, add its transition function, draw a scene from frame state and test its assumptions and replay. Verify a narrow phone and a wide desktop. Avoid committing credentials, private traces, real prompts or generated run logs.

Pull requests should explain what changed, which scenarios exercise it and how to reproduce the result.

# Contributing

Thank you for helping. By taking part you agree to the [code of conduct](CODE_OF_CONDUCT.md). Report a vulnerability through the [security policy](SECURITY.md), not in an issue.

## Set up

Use Node.js 20 or newer. The engine, the player and the tests need no packages.

```sh
git clone https://github.com/genesis-nexus/evoframe.git
cd evoframe
npm run check   # tests, then builds every player into dist/
npm start       # http://127.0.0.1:4178
```

Only the Three.js pages have dependencies. To work on them, also run `npm ci && npm run check` in `gpu/`. The guide covers the optional [film renderer](docs/guide.md#render-a-film).

## Choose something to work on

Look for the [good first issue](https://github.com/genesis-nexus/evoframe/labels/good%20first%20issue) label, or open an issue that describes your idea. Check the issues and pull requests for work in progress, and agree on the scope in the issue before a large change. The [source map](AGENTS.md) says where each part lives and how to verify it.

Coding agents are welcome. Give an agent the issue, a relevant example and the acceptance checks. You are responsible for what it submits. Keep review and merge separate from implementation when several agents work at once.

## Rules that keep runs replayable

- **Evaluator:** include a small fixed-seed example, and check that the same policy faces the same conditions on replay. Version the recipe format if a change would alter earlier recorded outcomes.
- **Model input:** keep it bounded and declarative. Never evaluate downloaded or model-generated code.
- **Text in the page:** use `textContent`, or the escape helper of the module where markup is needed. Names in a run come from strangers.
- **Worlds:** define a pack, add its transition function, draw a scene from frame state and test its assumptions and replay. Verify a narrow phone and a wide desktop.
- **Private data:** leave out credentials, private traces, real prompts and generated run logs.

## Open a pull request

Work on a separate branch for each contribution. Explain what changed, which scenarios exercise it and how to reproduce the result. CI has to pass. Contributions are accepted under the project's [MIT license](LICENSE).

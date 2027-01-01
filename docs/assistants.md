# Run Evoframe through the assistant you already use

Version 0.4.0 · Local preview · 28 December 2026

To let your plan rule a world inside the player, run `npm start` and follow [Play with your own AI](../README.md#play-with-your-own-ai). The routes below put your assistant's own chat in control instead.

Choose one route. The first works with an ordinary chat. The others let an assistant call the simulation as a tool. The assistant supplies decisions and the local engine computes every outcome. Your plan limits, credit settings and organization permissions still apply.

## Use ChatGPT or Claude in an ordinary conversation

1. Open `dist/index.html` in a desktop browser. The separate sample movie also has a **Chat** button.
2. Type a new experiment in the bottom bar. Try “40 engineers in Colombo. Hiring freeze from week 5 to week 10. A deadline in week 8. Performance reviews in week 14. Run 20 weeks.” Leave the bar empty to reuse the displayed experiment, including its seed.
3. Click **Chat** next to **Simulate**. Choose **One reply** for an up-front plan, or **4 checkpoints** to adapt to feedback. Short scenarios can have fewer checkpoints.
4. Open **Review prompt**. Click **Copy prompt**, paste it into your own ChatGPT or Claude conversation and send. If clipboard permissions are unavailable, copy the selected text manually. Only share data you are comfortable sending to that service.
5. Copy the JSON object back into Evoframe, keeping the ID and brackets. Click **Play comparison** or **Advance to next decision**. With checkpoints, repeat with each updated prompt. If necessary, ask for just the JSON, with three whole percentages per row adding up to 100. Use **Undo decision** to change the previous split.
6. Watch the assistant's strategy alongside Balanced. Pause and use **Inspect** to check actual results. Open **Run history and files** and save the JSON to replay later.

To animate the selected actions, add an optional `activities` array alongside `choices` with one short name per choice. For example, use `["Prototype exhibition","Seed swap"]` for two windows. The first turn of each window stages the action. Use **Scenes** to inspect each branch. See the [scene director guide](scene-director.md) for limits and examples.

**Try sample reply** fills in illustrative local weights. It makes no provider request. **Simulate** remains the original control and can use an API if you separately configure one. The Chat path has no automated provider connection. A different prompt usually creates a different seed.

## Use a local assistant tool

The standard input/output connector implements the Model Context Protocol (MCP). The assistant runs in its own client, signs in there and calls two local functions. You never enter your assistant credentials into the connector. Review any permissions your client requests.

### Option A · Claude Desktop

In the desktop app, open **Settings → Desktop app → Extensions → Manage → Advanced settings → Install Extension**. Select the `.mcpb` file inside `dist`. Older versions put Extensions directly under Settings. Enable Evoframe in the conversation. This is a custom, unsigned extension. Review the source before installing it. A managed workspace may restrict custom extensions. See the [official desktop guide](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop).

### Option B · Codex signed in with ChatGPT

Extract the archive to a permanent folder. Use Node.js 20 or newer and a local [Codex client](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan) signed in with your ChatGPT account. In a macOS or Linux terminal, from the extracted project directory, register the tool once.

```sh
codex mcp add evoframe -- node "$PWD/bin/mcp.js"
codex mcp list
```

Open a fresh local Codex session and check `/mcp`. For the desktop app or IDE, you can also choose a local stdio server in [MCP settings](https://developers.openai.com/codex/mcp/), set command to `node` and add one argument containing the absolute path to `bin/mcp.js`. If your desktop client cannot find Node, use the absolute path to the Node executable as the command.

### Option C · Claude Code

From the same extracted project directory, with Node.js 20 or newer and your [Claude Code client](https://code.claude.com/docs/en/mcp) signed in through its own normal flow, run the following once.

```sh
claude mcp add --transport stdio --scope local evoframe -- node "$PWD/bin/mcp.js"
claude mcp list
```

Open Claude Code in that directory and check `/mcp`. In Windows PowerShell substitute `(Resolve-Path .\bin\mcp.js).Path` for the quoted path in either CLI command. If you are using an API-backed client profile, the provider may bill that profile. Check your sign-in and usage settings first.

## Give the assistant this request

> Use the Evoframe tools to run a 20-week experiment with 40 engineers in Colombo. Hiring freezes in weeks 5–10. There is a deadline in week 8 and performance reviews in week 14. Use seed 42, four decision points and a balanced baseline. First inspect the starting state with an empty list of choices. Then make one decision at a time. Look at the actual results before changing the split among delivery, mentoring and hiring. Keep the scenario and seed fixed. At the end export the interactive movie and show me its path, the replay path and the main trade-off.

Open the resulting `Watch.html` from the new subfolder under `Evoframe-Runs` in your home directory. The assistant can return paths if its chat surface cannot open local files. The movie starts with the comparison loaded. Its network requests are blocked. The accompanying `Replay.json` can also be opened in the main player. Both files retain the scenario and decisions. Check them for sensitive information before sharing. Delete a run by removing its dedicated folder.

To disconnect, remove the extension in Claude Desktop or use `codex mcp remove evoframe` or `claude mcp remove --scope local evoframe` in the relevant client. Removing the tool leaves your saved runs intact.

## What happens per decision

- `evoframe_simulate` calculates in memory. Pass the same English scenario and append a new row of relative weights to `choices` on each call. The result gives the interpreted metrics, action order, upcoming events, decision windows, seed, current state and local baseline. It shows no projected future outcomes before the next decision.
- With `mode` set to `assist`, the assistant no longer owns the decision. Its split joins the evolutionary search as one more candidate in every turn of its window, and the local evaluator keeps it only when it scores best. `proposals.selected` counts how often that happened. The comparison is the same search with the same seed run without the assistant, and `baseline` then names the objective both searches optimize, by default the scenario goal. An offered split takes the place of one mutation, so it changes the search even in turns where it is not kept. The exported movie is a single assisted run.
- `evoframe_export` accepts a finished list or an early terminal run and creates a unique output folder. It never accepts output paths, commands, key material or a provider URL as tool parameters. Nothing in this connector signs in to a provider or switches to a paid API.
- The assistant sends the full decision list each time. There is no shared conversation state in the connector. The client controls the number of model turns and any approvals. A checkpoint count is not a billing cap. Repeat calls, retries and conversation context can add usage.
- The five existing world types and the local parser still define what can happen. The model chooses a resource split for a whole population. Individual people do not yet have memories, conversations or private goals. All runs are illustrative.

## Run a long experiment

`evoframe_long_run` runs hundreds or thousands of generations. The local search runs on its own and stops only at a key moment, such as the start, an event, a crisis or a stall, with a short briefing. The assistant appends one split to `advice` and calls again with everything else unchanged. A two-hour run with the default budget of 16 takes about a dozen to seventeen tool calls. Similar moments reuse an earlier split without a stop. When `complete` is true, the result compares the run with the search alone and shows ten snapshots across it. `evoframe_long_export` saves the movie and replay, like `evoframe_export`.

> Use the Evoframe tools to run “32 villagers on an island with limited food. Natural disasters may strike at random. A 2-hour run.” Start with an empty advice list. At each stop, read the briefing and append one split. At the end, tell me how the run compared with the search alone and export the movie.

## Maintainer checks

Run `node --test` and `node bin/build.js`. To rebuild the desktop package, run `python3 bin/package-desktop.py`. The extension uses only Node built-ins and the bundled simulator. The archive ships with a ready-to-open player and a prebuilt extension.

The local module and transport were tested with an independent MCP client, with a test home directory and without credentials. Desktop installation and usage on specific subscription accounts still require client testing. Provider policies and plan allowances can change. See [Claude account usage](https://support.claude.com/en/articles/13189465-log-in-to-your-claude-account) and [ChatGPT plan usage](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan).

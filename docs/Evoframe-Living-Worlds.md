# Evoframe Living Worlds

**Development plan · 28 December 2026 · Based on the 0.2.1 local preview**

## The first release should answer one question

Can a viewer point to a particular employee, see why they considered leaving, change one decision and watch the consequences unfold? Start with one simulated office in Colombo. Keep the five existing environments available through the current engine. Expand to another world once individual actions are visible, consequential, affordable and replayable.

## What works now

The local engine already handles seeded randomness, timed events, climate, strategy search, synchronized comparisons and isometric playback. The office tracks staff count, cash, morale and backlog. A single action divides effort among delivery, mentoring and hiring. The people on screen illustrate those totals.

Version 0.2.1 adds two ways to bring a decision from an existing chat account. The **Chat** control accepts a plan or successive replies. A local MCP connector lets a compatible assistant ask for the latest state, choose a new action, then export an offline movie. The connector has no model account and never bills a separate inference API. The host assistant decides how many turns to spend under its own account settings.

### A real checkpoint example

The included Colombo comparison uses seed 42 and one 20-week scenario. The assistant was given feedback through a test client at each checkpoint. Each row shows the split for that period and the actual state after the last week. Inputs are fictional.

| Weeks | Delivery / mentoring / hiring | Staff | Morale | Backlog | Decision context |
|---|---|---:|---:|---:|---|
| 1–5 | 32 / 43 / 25 | 43 | 85.31% | 0 | Build a reserve of morale before the freeze |
| 6–10 | 39 / 61 / 0 | 35 | 98.65% | 10.90 | Keep mentoring during the freeze and week-eight deadline |
| 11–15 | 42 / 27 / 31 | 41 | 71.02% | 2.47 | Restore capacity and clear work through reviews |
| 16–20 | 30 / 36 / 34 | 46 | 69.43% | 2.24 | Resume hiring while protecting morale |

**What the example reveals.** In the existing equations, the freeze caps growth at zero. Allocating nothing to hiring still allows attrition. Those eight lost positions during weeks 6–10 have no individual histories. The new engine must be able to account for each departure. This single run provides a debugging example. It establishes no real-world management advice or general advantage for AI.

## Build order

These are indicative engineering estimates for one experienced full-stack developer working on the current JavaScript implementation. They assume a local prototype, reuse of current art, one office, a small cast, no cloud service and no external approval delay. Treat them as planning ranges and re-estimate after the first milestone.

| Work | Estimate | What to build | Acceptance test |
|---|---:|---|---|
| 1. People and world state | 4–6 days | Give 8 employees and a manager stable IDs, roles, goals, skills, energy, working hours, desks and assignments. Track money and work in the office ledger. | Staff, tasks and cash reconcile against events after every turn. A departed person cannot complete new tasks. |
| 2. Memory and relationships | 4–6 days | Give each person a short event history and a trust score per relationship. Separate private experience from visible facts. Retrieve relevant memories with local rules. | A manager cannot learn a private concern until it is shared. Two employees can react differently to the same review. |
| 3. Actions and consequences | 5–8 days | Add a limited set of actions such as work, help, delegate, rest, negotiate and resign. Resolve conflicts, rules, capacity and cost in code. Keep outcomes open. | Two people cannot claim the same task twice. A rejected request produces a visible reason. No hard-coded resignation sequence is needed. |
| 4. Assistant decisions and limits | 3–5 days | Extend the checkpoint contract to accept actions for named people. Use local policies between important events. Validate every model response. Track the decision source and a per-run allowance. | Simulate with the network off. On invalid output, timeouts or quota exhaustion, pause or use a clearly marked local fallback. Never switch to paid inference automatically. |
| 5. Character animation and inspection | 5–8 days | Bind sprites to IDs, animate paths between real locations, meetings, handoffs and departures. Clicking a character opens their timeline. Keep the clocks and seasons. | Every visible departure has a matching event and frees a desk. Scrubbing backward restores that person. |
| 6. Replay, branching and evaluation | 4–7 days | Save a versioned event log with initial state, seeds, accepted actions, fallbacks and consequences. Add fork-at-turn and run matched comparisons across seeds. | Replay offline with the same state at each tick. A fork preserves history up to the chosen moment. The old comparison and trace fixtures still load. |

**Total working estimate** is 25–40 engineering days, roughly 5–8 full-time weeks. A polished cross-platform distribution, direct sign-in, localization, a second world and a hosted service need separate estimates. An early playable demo should use the first three milestones and existing graphics.

## How the loop should work

1. **Observe.** At a decision boundary, snapshot the office. Give each person only the facts and memories available to them.
2. **Choose.** Local policies handle ordinary work. Request model input for a small number of unresolved decisions. Group compatible decisions and keep private observations separate. A shared call can model several perspectives but cannot guarantee independent knowledge.
3. **Resolve.** Check the action against the person's role, presence, available time and resources. Resolve collisions in a stable order. Record proposed actions and the reasons for rejection.
4. **Commit.** Apply only accepted changes. Generate events such as a task reassignment, conversation or departure. Update the relationships of people who observed them.
5. **Draw.** Use event IDs and timestamps to drive movement. Make the inspector show the relevant observation, chosen action and measured effect. Give the animation its own clock so provider delays never force a simulated decision.
6. **Compare.** Preserve the existing search engine for evaluating policies across complete runs. Measure delivery, retention, cash, workload and morale separately. Evolve policies between experiments without replacing a person's action in the middle of a recorded story.

**Example hypothesis to test.** A lead asks for an extension. The manager can decline, move work or negotiate the deadline. The lead can later ask for help, keep working, rest or leave. Replay the same situation with a different manager decision. The test succeeds when the choice and its consequences can be traced, even if nobody leaves.

## Subscription and cost design

| Route | Where the model runs | Current status |
|---|---|---|
| Local engine | Seeded rules on the user's device | Available without an account |
| Ordinary ChatGPT or Claude conversation | The user exchanges prompts and JSON replies with their own chat | Included in the 0.2.1 player |
| Local MCP tools | Codex signed in with ChatGPT, Claude Code or Claude Desktop | Connector and custom desktop package included. Verify each account and client before wider rollout. |
| Local language model | User-operated OpenAI-compatible endpoint | Existing optional integration. Hardware, speed and JSON quality vary. |
| Direct ChatGPT plan access | Local open-source app requests user consent for eligible Responses API calls | Future work. Add the official sign-in flow, a local callback, protected credentials, model discovery, streaming, quota handling and sign-out. Review hosted eligibility separately. |
| Optional API key | User-selected metered provider | Existing integration. Add measured token usage and enforce a spending limit before offering a paid default. |

A 40-person office over 20 weeks produces 800 person-weeks. Scheduling a remote decision for every person every week will consume quota rapidly. For the first version, budget four high-impact decision windows and compute ordinary work locally. At each window the assistant sees a compact state and a limited set of legal actions. Add extra calls only after measuring their effect. A checkpoint is a simulation boundary. An assistant client may use several model turns at one boundary.

**Example optional API cost.** At the [published GPT-6 Luna standard rates](https://developers.openai.com/api/docs/models/gpt-6-luna) of $0.10 per million uncached input tokens and $0.50 per million output tokens, a complete run using 20,000 input and 4,000 billable output tokens costs $0.004. That is $4 per 1,000 runs at the assumed usage. This is an estimate for text only, excluding platform fees, taxes, additional retries and tools. It is separate from subscription allowances. Use actual usage logs to set limits. A starting target of one cent per optional paid run is a design goal.

**Cost tests before release**

- Run 20 fixed seeds under local, one-plan and four-checkpoint policies. Record wall time, model calls, fallbacks, input and output tokens when available, and end-state differences.
- Show the selected account route before starting. For metered providers reserve the maximum expected cost before each request. Stop if the remaining budget cannot cover it. If usage or cost is unknown, display “unavailable”.
- Never ask people to paste subscription cookies or session tokens. Never send the entire office journal when a small, relevant observation suffices. Keep credentials outside replay files. Treat prompt text and exported events as potentially sensitive.
- Verify that a saved run uses zero new inference calls. Test revoked permissions and an unavailable provider before giving users a one-click enrollment path.

## Provider references

- [ChatGPT plan usage for local and open-source applications](https://developers.openai.com/siwc/token-sharing-open-source) and [plan controls](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites)
- [Codex subscription sign-in](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan) and [local MCP tools](https://developers.openai.com/codex/mcp/)
- [Claude Desktop extensions](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop), [Claude Code authentication boundaries](https://code.claude.com/docs/en/legal-and-compliance) and [Claude usage limits](https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan)

Provider details were checked on 28 December 2026. Account eligibility, limits, credits and managed restrictions can change.

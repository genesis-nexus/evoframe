# A quarter in Colombo

An experimental decision model for Evoframe 0.4.0. One manager sets the priorities for 40 engineers over 13 weeks. The team is simulated as a group. There are no individual agents, learned personalities or claims about workplace performance.

**Try the experiment.** Run `npm run lab` from the repository root and open `dist/decision-lab.html` in a browser. It is self-contained and works offline. Keep **Laya + rules** on draw 1, select week 8 and try **Deliver** in place of **Mentor**. With the supplied scores, the team finishes at 28 instead of 30. The deadline, world seed and draws are unchanged. Use **Clear edits** to restore the original path. Press **Compare reversed menu** under the choices to see Laya's two saved responses for the selected week side by side, with the menu in its usual order and reversed. Five of the 17 descriptions change their top choice. The comparison reads the saved scores only and leaves your edits and draw as they are. Select 42 on the histogram to load one of the 88 paths reaching that headcount. Press **Replay** to watch it from the beginning.

Switch between **Floor** and **Tower** to follow the team up close or compare occupancy over time. The view follows your selected week and keeps your decisions and draws intact.

The green bar marks the current path’s final headcount. Color on the timeline identifies the selected priority. A white dot marks a manually fixed week. Changes below the movie compare each metric with the previous week. The decision panel describes the situation before the selected action. The quarter-end figures compare the edited and original histories. A change to an earlier week clears later edits.

**Save replay** writes a JSON recipe. In the main player (`dist/index.html` after `npm run build`), select **Scenarios** and **Open run or OpenEvolve trace**, then choose the JSON. The first lane reproduces all actual weekly allocations. The second lane uses the engine’s built-in balanced controller, which can search outside this experiment’s small menu.

## Run with local Laya

You can use the saved scores without installing a model. For new inference, install [Ollama](https://ollama.com/) and run its local service. The original run used Ollama 0.40.26 on a CPU and the 421M English BF16 [Laya model](https://ollama.com/library/laya). Model weights and the runtime are separate downloads. All commands below run from the extracted `evoframe` directory with Node.js 20 or newer. No npm packages or provider keys are required.

```sh
ollama pull laya
node lab/live.js guarded 42 1 > colombo.json
```

The three arguments are strategy (`guarded`, `sample` or `top`), world seed and decision seed. The runner prints progress to standard error and a complete comparison recipe to standard output. Open that recipe in the main player. On the supplied setup the example used four requests for 13 weeks. Caching lasts for the run, so the next process starts fresh. A locally installed tag can be set with `LAB_MODEL` and a different numeric port with `LAB_PORT`. The adapter accepts loopback only, rejects remote tags reported by Ollama and has no paid fallback. If a request fails, the live run stops with an error.

The [Ollama decision endpoint](https://docs.ollama.com/capabilities/decision) accepts a state description plus typed questions. The adapter uses `POST /v1/systemone`. It validates the returned action and probability vector against the current menu before applying an allocation. The lab bypasses the chat adapter. See the [model card](https://huggingface.co/convaiinnovations/laya) for training details. The stock checkpoint was used as supplied. No office-specific training took place.

## Reproduce the experiment

```sh
node --test
node lab/build.js
```

This rebuilds the standalone lab, prints the paired comparison table and uses the included scores and census. The following commands refresh the inputs separately if desired.

```sh
node lab/collect.js
node lab/census.js
node lab/build.js
```

`collect.js` replaces `lab/data/laya.json` after 34 successful requests. There is one call per situation and a second pass with the menu in reverse order. `census.js` needs no model and recomputes every legal path, replacing `lab/data/census.json`. Allow roughly 300 MB for its three numeric arrays plus JavaScript runtime overhead. The browser loads precomputed totals and a single example per final headcount. It never allocates the full search tree.

## Decision flow

1. `quarter.js` fixes the office, location and calendar. The initial state has 40 people, 72 cash, 73 morale and no backlog. The display advances four hours per simulated week and a stylized season every four weeks. Week 8 has a deadline and week 12 has reviews.
2. `signals.js` translates the state into a short observation. Four yes/no values describe whether hiring is open, whether there is pressure (morale below 55 or an active stress event), whether cash is below 45 and whether backlog is at least 12. There is one additional growth case for open hiring, no pressure, morale at least 75, cash at least 70 and backlog at most 5. This produces 17 descriptions. Some may never occur in one particular run.
3. `run.js` uses the same loop for live and cached play. Laya scores eligible actions. Each draw uses a separate seeded generator and consumes one number per week, including rule weeks. Manual overrides, precomputed examples and model outputs all pass through the same menu validation.
4. `src/engine.js` applies the allocation to the prior state under that week’s conditions. This experiment directly applies the selected action. Evoframe’s usual evolutionary candidate search remains available in the main player. The outcome feeds the following week. The model cannot write state, invent actions or see future results.
5. `web/scene.js` renders the resulting states. Desk occupancy, piles of unfinished work, team reactions, lighting and monsoon weather respond to the simulation. Figures represent groups.

All allocations below are percentages in delivery / mentoring / hiring order.

| Priority | Weeks 1–4 and 11–13 | Hiring freeze, weeks 5–10 |
| --- | --- | --- |
| Deliver | 55 / 25 / 20 | 65 / 35 / 0 |
| Mentor | 25 / 55 / 20 | 35 / 65 / 0 |
| Hire | 25 / 25 / 50 | Unavailable |
| Balance | 34 / 36 / 30 | 50 / 50 / 0 |

## What changed across strategies

The model weights are used as sampling weights. They have no demonstrated calibration for this simulation. In the hybrid, pressure triggers Mentor. In the absence of pressure, low cash triggers Deliver. Other weeks draw from the weights. Rules alone also prioritizes Deliver for a large backlog, Hire for the growth case and Balance otherwise.

| Strategy | Unique paths | Unique endings | Median staff | Median morale | Median backlog |
| --- | ---: | ---: | ---: | ---: | ---: |
| Laya + rules | 986 | 971 | 31 | 67.4 | 22.3 |
| Laya weighted draw | 1,000 | 999 | 30 | 54.4 | 19.4 |
| Laya top choice | 1 | 1 | 10 | 0.0 | 60.0 |
| Rules only | 1 | 1 | 32 | 65.3 | 14.4 |
| Equal odds | 1,000 | 1,000 | 31 | 57.8 | 20.0 |

The first two columns use 1,000 decision seeds with world 42 held fixed. The three medians use a separate paired comparison on world seeds 1–1,000, with matching weekly draws across strategies within each world. Cash saturated at a median of 100 for all strategies. Results depend on this model digest, rubric, thresholds and simulated dynamics. After refreshing the model, use the newly built player for updated measurements.

The original 34-call collection had a median warm request of 2.529 seconds on this CPU after the first request. The primary order produced Deliver as the top choice for 13 of 17 situations. In world 42 the top-choice controller delivered every week. Reversing the option order changed the preferred action in five situations. The two passes measure sensitivity in this run and do not isolate all possible sources of variation.

The hybrid showed slightly higher median morale than rules alone, with fewer staff and more backlog. Equal odds also produced many different paths. These results support keeping the model optional and evaluating decision quality independently of variety.

## Counting paths, histories and endings

World seed 42 fixes the external conditions. Every path survived the full quarter. Seven weeks offer four choices and six weeks offer three, yielding 4⁷ × 3⁶ = **11,943,936** legal histories. The exhaustive traversal uses the same conditions, policy normalization and transition as playback. It evaluates each prefix once. It considers all legal actions, including choices the hybrid would generally avoid.

| Definition | Distinct results |
| --- | ---: |
| End-of-quarter staff, cash, morale and backlog at engine precision | 5,862,885 |
| Same four end values rounded to whole units | 48,835 |
| Staff and whole morale observed at weeks 4, 8 and 13 | 499,206 |
| Final headcount alone, from 10 to 42 | 33 |

Headcount is integral. Cash, morale and backlog use two decimals. The counts omit the visual build variable. The census encodes bounded tuples as safe integers and counts unique sorted values. The histogram weights every legal path equally. It describes the available paths and cannot estimate real-world likelihoods. Two states that differ by one hundredth can look identical.

## Extending it

Start with a small action menu and explicit constraints for each new world. Keep consequences in the simulator. Compare controllers against hand rules and equal odds on the same world seeds. Collect human choices for hard situations, reserve complete scenarios for evaluation, and test order sensitivity and outcomes before training a specialized model. If different weeks require different behavior for the same observation, add one relevant signal such as a trend or last action, version the rubric and recollect scores. The current model receives no individual memories.

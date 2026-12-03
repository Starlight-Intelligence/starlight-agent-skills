# Test one change in practice

A suitable trial answers a question the host could act on. For example, does introducing a quote-checking skill help a service team include all paid review work before it approves a quote? A buyer’s later decision to pay belongs in the pilot record.

## Before the first attempt

Choose the comparison that matches the decision.

| Question | Baseline | Candidate |
|---|---|---|
| Is adopting AI worth the effort for this workflow? | Human uses the usual manual worksheet, ordinary references and calculator | Human uses the proposed assistant with the same task inputs. Interpret this as a change of workflow and assistance. |
| Does one new model, instruction, or MCP improve an agent? | Current agent configuration, which gets the same task budget and allowed data | Change one component and retain the previous configuration for rollback |
| Does a coaching cue help people or mixed teams? | Uncoached first attempt or matched control | Record one cue, who received it, what changed at handoff, and a fresh attempt |

Pin the input and scoring edition. Predeclare the behavior, fixed deadline, rejection and timeout conditions, maximum tool spend, allowed assistance, treatment of missing observations and minimum adoption threshold. Choose similar unseen cases. Rotate assignment order or use independent matched teams if learning in one arm may affect the other. Keep provider, model and tool versions, model settings, starting instructions, actual tool availability and operator intervention in the private session record.

Use the existing [paired evaluator](https://github.com/Starlight-Intelligence/starlight-agent-skills/tree/main/skills/education/evaluate-practice-evidence) to prepare a plan, opaque trial IDs and a privately held condition key. The independent grader sees the criterion, case and work sample. Freeze grades before revealing the key. A second grader reviews a sample when human judgment determines the outcome. Public practice cases establish that the harness runs. A held-out case set tests whether the behavior carries to new work.

## Join quality, failures, time and cost

The bundled [quote benchmark](../examples/quote-bench/cases.json) and [submission grader](../scripts/evaluate-runs.mjs) can inspect an actual submitted quote. A reviewer can also grade a privately held work product under a predeclared rubric. The [paired evaluator](https://github.com/Starlight-Intelligence/starlight-agent-skills/tree/main/skills/education/evaluate-practice-evidence) reports paired outcomes and repeatability. Record each occurrence separately, then run the [operating-cost companion](../scripts/cost-study.py) after grading.

The operating ledger uses one row for **every planned attempt**, including withdrawals and missing observations. Use the opaque attempt ID. Record the entrant’s declared mode as `human`, `agent` or `team`. Set status to `completed`, `timeout`, `execution-error`, `withdrawn` or `unobserved`. A timeout is a scored failure only when the deadline is part of the predeclared criterion and the timeout was observed. A withdrawn or unobserved attempt receives no grade.

Record the sum of all contributors’ active seconds and the end-to-end elapsed seconds separately. Count preparation, intervention, retries and checking within the trial’s recorded boundary. Enter observed tool costs in whole EUR cents under one declared conversion/rounding policy. Include charges from failed runs. Enter zero only for a known zero amount. A blank cell means unknown. Note credits, additional fixed subscriptions, equipment and prepaid quotas separately when estimating whether the pilot could scale.

From the installed `host-practice-arena` directory, with `evaluate-practice-evidence` installed alongside it:

```sh
study=examples/tech-study
python3 ../evaluate-practice-evidence/scripts/compare.py "$study/plan.json" "$study/scores.json" "$study/key.json"
python3 scripts/cost-study.py "$study/plan.json" "$study/scores.json" "$study/key.json" "$study/operations.csv" --person-eur-cents-per-hour 6000
```

The second command also runs standalone. It reads frozen grades and values reported time at the declared hourly rate. Per-accepted cost is available when all planned entries in an arm have grades and known costs and at least one passes. Partial measurements are reported separately. The accepted count in this cost report covers the whole arm; the comparison report uses matched pairs for its quality comparison.

The files here are synthetic. The [plan](../examples/tech-study/plan.json), [condition key](../examples/tech-study/key.json), [grades](../examples/tech-study/scores.json), [observation fixtures](../examples/tech-study/synthetic-observations.jsonl) and [operating ledger](../examples/tech-study/operations.csv) form a reproducible example. Each fixture evidence digest covers its entire corresponding UTF-8 line including the newline.

| Synthetic result | Current agent-assisted team | Same team with the quote-checking skill |
|---|---:|---:|
| Accepted attempts | 1 of 4 | 3 of 4 |
| Active person time | 10 minutes | 5 minutes |
| Reported tool expense | €0.00 | €0.70 |
| Estimated cost per accepted output at €60/hour | €10.00 | €1.90 |

The candidate includes one timed-out attempt and its charges. In a real study, examine where the tool failed and repeat on a held-out case before adoption. Freeze the accepted revision and record rollback conditions. Keep evaluation inputs outside a model’s prompt when deployment will require genuine generalization. The [OpenAI evaluation guide](https://developers.openai.com/blog/eval-skills) and [Anthropic evaluation guide](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) provide further design examples.

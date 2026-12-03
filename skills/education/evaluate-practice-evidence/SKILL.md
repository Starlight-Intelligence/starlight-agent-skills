---
name: evaluate-practice-evidence
description: "Compare baseline and coached attempts against a predeclared observable criterion. Use when a learner, guild, coach or agent builder wants to measure a practice intervention with blinded evidence and matched trials."
metadata: {"version":"0.1.0","domain":"education","tags":"practice,games,coaching,evidence,paired-evaluation"}
---

# Evaluate practice evidence

## Purpose

Measure how often a specific behavior occurs under two conditions. A coach can use the same method for a team communication drill or an agent's release workflow. The result belongs to that exercise and the evidence supplied.

## When it fires

Use for repeated attempts with an observable criterion, a baseline, and a proposed coaching cue or skill. A playtime counter, single achievement, trophy or imported stream clip can be recorded as activity. It cannot establish a comparative effect. For work credits, use a contribution passport. Use the Academy's assessor workflow when the requested outcome is a credential.

## Inputs

A frozen plan with one pass criterion, named scenarios and at least two pairs of opaque attempt IDs per scenario. Every scenario uses the same number of pairs. Maintain a private key listing the coached ID in each pair. Supply a blinded score for each observed attempt and the digest of its evidence file or occurrence-specific receipt. Individual consent, capture rights and the assessor's access belong with the original evidence.

## Workflow

1. Before recording, define what an independent reviewer must observe, applicable assist modes, the baseline and the single change under test. Choose scenarios of comparable difficulty and record the same rubric, game build/settings or agent/model/tool versions across both arms. Preassign run IDs and counterbalance order where practical. For a learner acquiring a lasting technique, use matched groups or fresh held-out scenarios and document carryover. Separate a player's execution from an agent's or teammate's contribution.
2. Freeze the plan and condition key in a timestamped, independently accessible revision before trials. A SHA-256 digest identifies bytes; the script cannot establish when a plan was written. Reserve an equal number of attempts in each condition and derive trial-specific evidence from separate runs. Reuploads, new filenames, overlapping excerpts of a single take and repeated scoring of the same run do not make independent trials. Assign one evidence digest to each scored run.
3. Give a separate grader pseudonymous attempts and the criterion, with conditions and source-identifying overlays concealed where feasible. Grade in shuffled order and freeze the score file before revealing the condition key. Mark a failure only when the evidence permits judgment. Omit unobserved or ungradable attempts entirely. Record imperfect blinding, distribution shifts and missingness when interpreting the report.
4. Run the local comparison. It pairs the planned attempts, rejects reused run IDs or evidence, reports graded coverage and compares only matched pairs. The optional source evidence stays outside the report. Keep provider identity claims and reviewer decisions separate from the statistical summary.
5. A positive descriptive difference suggests a held-out repeat. An incomplete comparison calls for the absent grades, or a documented new study when they cannot be recovered. With ties or regressions, review the failed criterion, revise one cue and register another comparison. Issue a reviewed capability receipt only through an authorized assessor who can inspect the rubric and evidence.

## Output contract

Return `study_sha256`, `criterion`, `status`, `coverage`, `arms`, `paired_changes` and `next_action`. Divide each arm’s `passes` by `matched_pairs`. Divide `any_of_k` and `all_of_k` by `complete_scenarios`. A zero denominator means unavailable. The first estimates the observed fraction of fully paired scenarios with at least one success across k attempts (empirical pass@k); the second the fraction with all k successful (empirical pass^k). Directional changes count baseline fail → coached pass and the reverse. Small samples describe only these attempts; no causal effect, transfer across games, global player level or employment competency can be inferred.

## Tools & MCP

Python 3 and the standard library suffice. Run from the skill directory:

```sh
python3 scripts/compare.py examples/plan.json examples/scores.json examples/key.json
```

The three linked files document the [plan](examples/plan.json), [frozen grades](examples/scores.json) and [condition key](examples/key.json). Bind scores and key to the SHA-256 of the plan's exact bytes. Protect the key from the grader until grades are frozen. The helper reads only the supplied JSON files and prints a report. No model, platform account, network call or upload is required. Under `grades`, each planned ID maps to an object with a Boolean `pass` and lowercase SHA-256 `evidence_sha256`. The comparison checks digest uniqueness and format; the assessor verifies the actual bytes and source.

## Quality bar

Use tool traces or source captures for observable outcomes. Record the evaluator, limitations, frozen artifact IDs and costs in the private study record. OpenAI's [skill evaluation guide](https://developers.openai.com/blog/eval-skills) separates outcomes, process and cost. Anthropic's [agent evaluation guide](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) distinguishes occasional success and consistency. Google ADK [separates tool trajectory from final outcome](https://adk.dev/evaluate/). For reusable agent skills, compare against the existing skill and strongest free alternative through [Starlight Skills Intelligence](https://github.com/frankxai/agentic-ops/issues/554). Route selective learner sharing and assessor decisions through the [Academy passport contract](https://github.com/frankxai/starlight-intelligence-academy/issues/11).

## Example

A guild tests one route-calling cue on two drills with two independent paired trials per drill. The [worked comparison](examples/example-01.md) shows why a success in each drill and consistent success in each drill answer different questions. See the [acceptance cases](tests/contract.md).

---

Built on SIP — Starlight Intelligence Protocol
Vertical: starlight-agent-skills · portable capability layer

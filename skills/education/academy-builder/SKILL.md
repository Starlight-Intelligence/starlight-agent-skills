---
name: academy-builder
description: "Use when asked to build an academy, or design a technical lesson, or plan a transfer task. Describe what a learner will produce unaided and who can inspect it."
metadata: {"version":"0.1.0","domain":"education","tags":"academy,community,learning"}
---

# Academy Builder

## Purpose

Education Intelligence. Describe what a learner will produce unaided and who can inspect it.

## When it fires

Use when asked to build an academy, or design a technical lesson, or plan a transfer task. Describe what a learner will produce unaided and who can inspect it. Skip unrelated requests and live account actions.

## Inputs

Use a brief containing learner role, recurring task, example attempt, allowed tools, time available. Identify missing evidence before drafting. Work with sanitized material only.

## Workflow

1. Describe what a learner will produce unaided and who can inspect it. Diagnose the gap. A missing permission or broken tool calls for an operator fix before training.
2. Keep the first attempt unchanged. Model one decision on a different case. Give a cue addressing the first observed mistake and let the learner revise.
3. Call Learning Creative Director for one worked contrast. Hand only the task and available evidence to the learner. Reserve the scoring key for a reviewer.
4. Change one consequential variable for a fresh attempt. Use evaluate-practice-evidence for blinded pairs when available. Require a correct decision and an explanation of what changed.
5. Send the learner copy through Editorial Intelligence. For a cohort, pass the optional exchange to Community Builder and delivery checks to Academy Platform Operations.

## Output contract

Return one JSON object with string fields `baseline`, `demonstration`, `transfer`, `reviewer_key`, `recovery`. Keep it in draft. For an unresolved prerequisite put the hold reason and the evidence needed in the affected field. Never invent observations.

## Tools & MCP

Read supplied text only. No required integrations. If a partner skill is unavailable, perform its named check inline and identify any missing evidence.

## Quality bar

Failure case — The only obstacle is missing access. Return an operator handoff. Do not prescribe training or score the learner. Verify the [acceptance cases](tests/contract.md) before handoff.

## Example

A dispatcher has ten minutes to learn when a late order needs review. The cutoff is after 16:00. They escalated a 16:00 order. See the [worked response](examples/example-01.md).

---

Built on SIP — Starlight Intelligence Protocol
Vertical: starlight-agent-skills · portable capability layer

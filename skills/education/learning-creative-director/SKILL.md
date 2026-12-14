---
name: learning-creative-director
description: "Use when asked to storyboard a lesson, or design a worked example, or create a learning storyboard. Write the mistaken rule as a prediction."
metadata: {"version":"0.1.0","domain":"education","tags":"academy,community,learning"}
---

# Learning Creative Director

## Purpose

Education Intelligence. Write the mistaken rule as a prediction.

## When it fires

Use when asked to storyboard a lesson, or design a worked example, or create a learning storyboard. Write the mistaken rule as a prediction. Skip unrelated requests and live account actions.

## Inputs

Use a brief containing target decision, misconception, medium, time limit, accessibility constraints. Identify missing evidence before drafting. Work with sanitized material only.

## Workflow

1. Write the mistaken rule as a prediction. Choose two cases that differ in exactly the feature that disproves it. Keep irrelevant detail constant.
2. Compare a static table with a timed reveal. Prefer the table unless order changes the decision. For a reveal, provide a pause and an equivalent ordered transcript.
3. Script what the learner sees, what they predict and when they receive feedback. Label the decisive detail in text. Keep answers outside the prompt.
4. Remove decorative steps. Check that the task survives without sound, color or animation. Give Academy Builder a new transfer case with a separate key.
5. Ask Editorial Intelligence to check each label against the source. If the rule is uncertain, request a verified example before scripting feedback.

## Output contract

Return one JSON object with string fields `prediction`, `contrast`, `feedback`, `accessible_version`, `transfer`, `reviewer_key`. Keep it in draft. For an unresolved prerequisite put the hold reason and the evidence needed in the affected field. Never invent observations.

## Tools & MCP

Read supplied text only. No required integrations. If a partner skill is unavailable, perform its named check inline and identify any missing evidence.

## Quality bar

Failure case — The only cue is a red cell. Add a textual label and repeat the decision without color. Verify the [acceptance cases](tests/contract.md) before handoff.

## Example

Teach spreadsheet users why sorting one column can corrupt pairs. Text only. Two rows are Bea 2 and Ada 9. See the [worked response](examples/example-01.md).

---

Built on SIP — Starlight Intelligence Protocol
Vertical: starlight-agent-skills · portable capability layer

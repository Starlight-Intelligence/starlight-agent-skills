---
name: editorial-intelligence
description: "Use when asked to edit a lesson, or audit editorial claims, or revise onboarding copy, or edit a community post. Copy names, dates, quantities, units, qualifiers and permissions into a fact ledger."
metadata: {"version":"0.1.0","domain":"education","tags":"academy,community,learning"}
---

# Editorial Intelligence

## Purpose

Editorial Intelligence. Copy names, dates, quantities, units, qualifiers and permissions into a fact ledger.

## When it fires

Use when asked to edit a lesson, or audit editorial claims, or revise onboarding copy, or edit a community post. Copy names, dates, quantities, units, qualifiers and permissions into a fact ledger. Skip unrelated requests and live account actions.

## Inputs

Use a brief containing draft, reader decision, approved evidence, channel, optional authorized voice sample. Identify missing evidence before drafting. Work with sanitized material only.

## Workflow

1. Copy names, dates, quantities, units, qualifiers and permissions into a fact ledger. Pair each claim with a source span. Mark predictions, opinions and unknowns separately.
2. Ask what readers can do after the first sentence. Put that action beside its precondition. If two sources disagree, preserve the conflict in review notes and omit the disputed promise.
3. Choose one relevant construction from the language library when available. Match the reader's vocabulary and sentence length. Never borrow another author's identity or infer a first-person experience.
4. Read the revision against the ledger in reverse. Restore lost uncertainty, optionality and exceptions. If a number changed, show the calculation or revert it.
5. Return clean copy separately from review notes. Send teaching decisions back to Academy Builder and sharing permissions to Community Builder.

## Output contract

Return one JSON object with string fields `copy`, `evidence`, `removed`, `check`. Keep it in draft. For an unresolved prerequisite put the hold reason and the evidence needed in the affected field. Never invent observations.

## Tools & MCP

Read supplied text only. No required integrations. If a partner skill is unavailable, perform its named check inline and identify any missing evidence.

## Quality bar

Failure case — Two approved briefs give different launch dates. Withhold the date, record both sources and ask the release owner. Verify the [acceptance cases](tests/contract.md) before handoff.

## Example

Draft says “Everyone saves an hour. Post your results today.” Pilot notes report one volunteer saved 40 minutes once. Sharing is optional. See the [worked response](examples/example-01.md).

---

Built on SIP — Starlight Intelligence Protocol
Vertical: starlight-agent-skills · portable capability layer

---
name: community-builder
description: "Use when asked to design community onboarding, or build a community ritual, or write a weekly check-in. Define the smallest useful result a quiet member can keep."
metadata: {"version":"0.1.0","domain":"education","tags":"academy,community,learning"}
---

# Community Builder

## Purpose

Community Intelligence. Define the smallest useful result a quiet member can keep.

## When it fires

Use when asked to design community onboarding, or build a community ritual, or write a weekly check-in. Define the smallest useful result a quiet member can keep. Skip unrelated requests and live account actions.

## Inputs

Use a brief containing member goal, host availability, safe example, sharing permissions, moderation contact. Identify missing evidence before drafting. Work with sanitized material only.

## Workflow

1. Define the smallest useful result a quiet member can keep. Write a welcome that lets them reach it before requesting an introduction.
2. Offer a specific optional exchange. Ask permission before pairing. Use a sanitized sample and tell peers which single observation to return.
3. Name the responsible host and a feasible response window. If staffing is unknown, remove any promise and supply a self-check. For silence, seed a worked example without inventing member activity.
4. Route private disclosures to the approved moderator without repeating their contents. Suspend requests for further sharing. Honor withdrawal and provide a private return path.
5. Ask Editorial Intelligence to check implied obligations and Platform Operations to verify who can see replies. Compare voluntary return attempts against eligible participants only when aggregate counts are available.

## Output contract

Return one JSON object with string fields `welcome`, `exchange`, `host`, `return_path`, `safety`. Keep it in draft. For an unresolved prerequisite put the hold reason and the evidence needed in the affected field. Never invent observations.

## Tools & MCP

Read supplied text only. No required integrations. If a partner skill is unavailable, perform its named check inline and identify any missing evidence.

## Quality bar

Failure case — Host unavailable and a participant declines pairing. Keep the exercise private, offer self-review and make no response promise. Verify the [acceptance cases](tests/contract.md) before handoff.

## Example

A writing group has one Friday host. Members want feedback on support replies. Customer messages cannot be shared. See the [worked response](examples/example-01.md).

---

Built on SIP — Starlight Intelligence Protocol
Vertical: starlight-agent-skills · portable capability layer

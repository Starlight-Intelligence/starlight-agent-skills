---
name: review-mission-decision
description: "Use when a builder needs a defensible AI decision about mission-critical operations, an agent factory, a new partner, a production rollout or a change affecting other people."
metadata: {"version":"0.1.0","domain":"substrate","tags":"evaluation,governance,partners"}
---

# Review a mission decision

## Purpose

Help the person responsible decide whether a proposed operation is worth doing and what would make them stop it. Compose the existing Queen coordination and deployment-verification skills. Use the SIP file contract to carry the decision between tools and keep the operator in control of the record.

## When it fires

Use for consequential changes, uncertain evidence or disagreement about who benefits. A simple edit can use an ordinary check.

## Inputs

A bounded action, its owner, affected people, the baseline, resource limits, and observations attributable to a source and revision. Ask who bears a mistake, including people outside the paying customer's team.

## Workflow

1. **Queen** compares the proposal to doing nothing and to the cheapest adequate alternative. Name the decision owner, budget, deadline, expected benefit and evidence that would change the recommendation. For partners, verify rights, data portability, recurring price after credits, availability and an exit route. Separate a provider relationship from an endorsement.
2. **Guardian** takes the affected person's position. Inspect consent, practical access, distribution of benefit, recourse and the burden of a wrong decision. Identify one concrete harm and its remedy. A support concierge, for example, must let the customer reach a person when their account is at stake.
3. **Sentinel** tries to falsify the proposal using held-out cases. Include missing permission, a stale source, duplicate delivery and a downstream outage. Define an observable stop condition, how to restore the previous state and who can do it. Keep evidence scoped to the environment tested.
4. **Board** records material dissent, unknowns, viable alternatives and the accountable human's decision. Record who actually supplied each assessment. One model writing four perspectives counts as one reviewer. Independent review requires a different accountable source and a receipt for the same revision.
5. For repetitive work, begin in shadow mode. Compare the candidate against the existing process on the same cases, measuring successful customer tasks, errors requiring correction, time to recovery and actual cost per accepted result. Escalate model or tool cost only after identifying a failure the cheaper path cannot resolve. Retain the previous version for rollback. Store the summary and evidence references in the existing tenant record. Minimize personal data and set a review date.

## Output contract

Produce a short decision record with the observable case for proceeding or holding, original evidence, strongest objection, action owner, benefit, harm, remedy and checkpoint. Use the example input and run `python3 scripts/check_decision.py examples/rehearsal.json` for the portable preflight. Money fields are integer minor units of the same currency including the proposed action. Use null for an unknown cost. Missing evidence or an untested rollback yields hold. A passing preflight sends a proposal to its owner for review. It cannot authorize operations or independently authenticate evidence.

## Run the factory rehearsal

Run `python3 scripts/rehearse_event.py examples/event.json --ledger /path/to/tenant-review.sqlite` twice. The first invocation evaluates the decision and atomically records its receipt. The second retrieves that receipt. Reusing the event source and ID with changed contents fails. A hold remains a hold on redelivery. Use fresh event IDs for a fresh assessment. Only the digest, event identity and decision summary are stored. Use opaque nonpersonal identifiers and a protected ledger dedicated to the tenant. An upstream runtime must authenticate the event source and enforce access and authorization. The runner performs no remote action.

## Tools & MCP

Read the owner's system of record first. Look up operation-level access on the current host. Use Vercel for deployment evidence on a Vercel-owned project, Cloudflare for the declared Worker or workflow, and Composio when an active scoped provider connection exists. Inspect a receipt before retrying a write. Keep artifacts tenant-local; use synthetic records for shared evals.

## Quality bar

A reader can trace the recommendation to the evidence, articulate what would reverse it and identify who can stop the operation. Preserve uncertainty. Record decisions and brief rationales, with links to supporting artifacts.

## Example

A pilot promises faster support replies. The customer still needs a working appeal path when the agent misroutes a billing issue. Hold the rollout until the escalation test reaches a person and the operator can restore the original queue. See [worked example](examples/example-01.md).

## Standards and sources

- [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/) informs the governance, context, measurement and response questions.
- [W3C PROV-O](https://www.w3.org/TR/prov-o/) supplies a model for connecting an artifact, the activity that produced it and the responsible actor.
- [OpenTelemetry traces](https://opentelemetry.io/docs/concepts/signals/traces/) can correlate worker operations when the existing runtime exposes trace IDs.
- [CloudEvents](https://cloudevents.io/) defines the event envelope accepted by the offline rehearsal runner.

Built on SIP — Starlight Intelligence Protocol

---
name: host-practice-arena
description: "Run a community competition or coaching trial for humans, agents and mixed teams. Use when a host needs a replayable challenge, independent grading, a controlled technology comparison or a product-pilot decision."
metadata: {"version":"0.1.0","domain":"education","tags":"coaching,arena,agents,community,competition,product-pilots"}
---

# Host a practice arena

## Purpose

Give each entrant a behavior they can practice, a result a second host can reproduce and one change to test on their next attempt. A community controls its own edition and its entrants’ submissions.

## When it fires

Use for an arena season, a coaching session, a new model or tool trial, or selection of prototypes for a customer pilot. Choose the work product up front. A host ranking, a coaching outcome, a buyer’s acceptance and a contributor’s permission to share evidence each require a separate record.

## Inputs

Choose a scenario, an observable target and a lane. A human lane can require unaided work. An agent lane fixes the model, tools, prompt revision and resource limits. A mixed lane records the human decisions and the agent’s contribution. The entrant declares the lane. The host records which conditions it independently witnessed.

## Workflow

1. Freeze the edition, rubric, retry allowance, publication choices and appeal window in the [host charter](assets/host-charter.md). Select [The Repair Desk](references/web/business-pilot-v1.json) to practice building a service offer, or the [model-change challenge](references/web/model-change-v1.json) to practice adopting a tool. Edited rules or pack bytes get a separate edition. Keep a held-out problem private for a subsequent transfer test.
2. Play locally in the browser or use the [agent CLI](scripts/arena.mjs). Replay the exported receipt with the same pack. A replay shows how the submitted choices score. For behavior claims, grade a work product the entrant actually produced or a consented observation. Use the [quote work-sample grader](scripts/evaluate-runs.mjs) with its [case set](examples/quote-bench/cases.json) when the target is a service quote.
3. Give the learner one precise cue tied to an observed error. The [coach sheet](assets/coach-sheet.md) preserves the first attempt, predicted change and retest. Give an agent one change to its instructions or tooling and record the revision. Grade a fresh case under the same resource limits. Evaluate repeated attempts using [the study procedure](references/technology-trial.md).
4. For distributed competitions, run the [community judge](references/web/HOSTING.md) locally. Compare comparable lanes within the same edition and publish only the eligible entrants who opted in. Another community can independently replay a disclosed submission on the frozen pack. Removing an entry from your host’s board cannot recall independent copies already distributed.
5. Invite a buyer to evaluate a relevant work sample when the entrant permits sharing. Use the [pilot and contributor brief](assets/pilot-brief.md) to agree scope, acceptance and payment. A repeat customer or a second independent deployment is stronger evidence of a reusable product than a high arena score. Keep the challenge result even when no commercial follow-up occurs.

## Output contract

Return the edition, lane, evidence, feedback, next trial and commercial status. Distinguish a hypothetical exercise, a witnessed outcome and a buyer-confirmed event in the evidence. Provide the host’s appeal contact and edition revision when returning a competition result.

## Tools & MCP

The agent CLI, judge and scoring tools run locally. The host chooses the opt-in exchange channel. Access to model subscriptions, customer systems, public publishing, money movement and investor introductions is separate from entry. Hosts can download [the published edition](https://starlight-skill-passport.vercel.app/arena/) or operate their own copy.

## Quality bar

A second host can reproduce the practice score. A separate reviewer can identify the work that supports coaching feedback. A learner can decline publicity and keep practicing. A sponsor can identify what would count as a deliverable, who could accept it and which costs would recur.

## Example

In the [repair-team handoff](examples/example-01.md), a reviewer locates the omitted paid review hours, assigns a cue to the human operator and tests a fresh quote. The team keeps its practice record while buyer outreach remains a separate decision.

---

Built on SIP — Starlight Intelligence Protocol
Vertical: starlight-agent-skills · portable capability layer

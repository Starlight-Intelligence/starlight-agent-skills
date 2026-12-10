---
name: review-findings-resolution
description: "Resolve a batch of code-review findings into evidence-backed actions without the estate's characteristic error: a filename collision read as supersession. Use when several review runs land at once, when asked which findings to fix or what superseded what, or before dispatching fixes from overnight review output."
metadata: {"version":"0.1.0","domain":"coding","tags":"review,findings,triage,supersession,evidence,maker-checker","author":"opencode","created":"2026-12-10","reviewState":"draft"}
---

# Review Findings Resolution

> Deterministic classification first. Judgment only on the survivors.

Measured history: an adversarial refutation killed 52 percent of one swarm's proposed
PR closes here, and 11 of 16 of those errors were the same bug, a filename collision
misread as supersession. Confident and wrong looks exactly like confident and right
until someone checks. This skill exists to make that check cheap.

## When it fires

- Several `findings-*.txt` files or review digests arrive together.
- "Which should we resolve", "what superseded other decisions", "use all the findings".
- Before dispatching any fix from an overnight review run.

## Workflow

1. **Read the actual state, not the review's claim.** For every referenced PR, run
   `gh pr view <n> --repo <owner/repo> --json number,state,isDraft,headRefName,headRefOid,mergedAt,updatedAt,url,title`
   and record the exit code. A review written against an old head is a hypothesis
   until checked against the current SHA.
   ✓ Check: exact head SHA per PR, plus state and draft flag.
2. **Classify deterministically** into merged-already, superseded-by-SHA,
   branch-deleted, zero-diff, CI-red. These five need no judgment and, on the prior
   estate run, did half the work with none of the errors.
   ✓ Check: every PR sits in one class or is explicitly marked a survivor.
3. **Never infer supersession from resemblance.** Two PRs with the same product name,
   adjacent numbers, or overlapping file paths are separate heads until a merge event
   or a SHA proves otherwise. When two PRs share content, check whether the newer head
   inherits the older branch's files; if it does, findings carry forward instead of
   being superseded.
   ✓ Check: any supersession claim names the SHA or merge that proves it.
4. **Confirm each finding against the head SHA.** Fetch the file at that SHA. If the
   contents endpoint refuses, use the git trees and blobs endpoints instead, then grep
   the specific string. Classify STILL PRESENT, ALREADY FIXED, or CANNOT DETERMINE,
   with the command and the line. File size is not evidence of rows: a wiped SQLite
   table leaves its pages behind.
   ✓ Check: a representative P1 from each review set has a quoted line or HTTP status.
5. **Sort into three buckets, honestly.** DO (reversible, inside the blast radius),
   GATE (push, publish, send, merge, delete, money, credentials, DNS), BLOCKED (needs
   something only Frank has). For BLOCKED, do everything that does not depend on the
   answer, state the assumption, and name its cost.
6. **One maker per write lane.** Parallel fixes must not share files. Give each lane a
   scope and one focused validation command; never hand a lane the full estate suite.
7. **Refute before shipping.** Give a verifier that did not see the reasoning only the
   artifact and ask it to refute. Default the verdict to refused. Reuse still-valid
   evidence; revalidate anything a later edit made stale.
8. **Close with one batch.** Each GATE item carries the action, one line of why, and
   the cost of being wrong, with a recommendation. Interrupting Frank item by item is
   a failure of this skill.

## Guardrails

- A draft is the author saying it is not ready. No bulk merging of drafts.
- No `gh pr merge`. Merge through the repo's gate with a signoff bound to the head SHA.
- No unattended worktrees when storage is TIGHT or CRITICAL, and no fan-out while the
  machine preflight says HOLD.
- Do not edit a file inside a checkout another live agent is mid-rewrite on.

## Receipt

Report: PRs with head SHAs, deterministic class per PR, finding counts by
STILL PRESENT / ALREADY FIXED / CANNOT DETERMINE, bucket counts, and the gated batch
with recommendations. Exact commands and exit statuses, not "the gate went green".

---

Built on SIP - Starlight Intelligence Protocol
Substrate: starlightintelligence.org/protocol v1.1.0
Layers used: [file-contract, attestation, sovereignty]
Vertical: starlight-agent-skills - portable capability layer

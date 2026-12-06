---
name: top-tier-engineering-methods
description: "Choose exactly one engineering method for the task in front of you, then enforce it with anti-rationalizations, verification gates, and a maker-not-checker review. Use when two or more skill frameworks are installed, when an agent keeps skipping specs/tests/review, when a task is ambiguous and needs grilling, when a whole feature must go from idea to ship, or when a refactor needs named judgment rules."
metadata: {"version": "0.1.0", "domain": "coding", "tags": "methodology,routing,engineering-judgment,anti-rationalization,verification,grilling,sdlc,pstack"}
---

# Top-tier engineering methods

## Purpose

Three excellent public method packs exist: pstack's judgment rules, Matt Pocock's
opinionated daily loop, and Addy Osmani's full-lifecycle skills. Stacking their
routers produces command collisions and unpredictable behavior. This skill is the
**one router**: it picks a primary method per task, borrows one or two practices
from the others a la carte, and composes them under one Starlight authority
policy — evidence before completion, a checker who did not write the work, and
money/publication gates that fail closed. All three packs already carry some
review or verification mechanism (Pocock's parallel Standards/Spec reviewers,
Addy's Model A writes / Model B reviews, pstack's adversarial interrogate and
prove-it-works); the addition here is a single routing schema plus the estate's
gate policy, not the invention of those mechanisms.

## When it fires

- More than one skill framework is installed and the agent is guessing which applies.
- The ask is underspecified and the agent is about to build on an assumption.
- A change spans more than one file, component, or repo.
- An agent has rationalized its way past a spec, test, or review step.
- A refactor or design call needs a named rule rather than taste.
- Work is being handed to a fresh agent or subagent for execution.

## Inputs

- The task in one sentence, plus who pays for the result and how it will be checked.
- The frameworks actually installed in this repo (read `AGENTS.md`, not memory).
- The current state: existing architecture, dirty files, live lanes, and gates.
- The decision owner for anything irreversible (money, publication, deletion).

## Workflow

1. **Read the state before choosing a method.** Read the repo contract, the live
   lane board, and the file you are about to change. A method chosen before the
   state is known is taste dressed as process.
2. **Classify the task shape** into exactly one:
   - *Requirements unclear* → **grilling** (Pocock). Work the design tree in
     rounds: number and ask the whole currently-unblocked frontier in one round,
     each with a recommended answer, look up facts yourself, and confirm shared
     understanding before any code.
   - *Whole feature, idea to ship* → **lifecycle** (Addy). Define → Plan → Build →
     Verify → Review → Ship, with a human checkpoint at each phase.
   - *System design, refactor, or a judgment call* → **rules** (pstack). Name the
     rule that fires; do at most three. Subtraction first, build the lever,
     encode the lesson in structure.
   - *Long autonomous handoff or exploratory work* → **pipeline** (Starlight
     four-stage / Superpowers-style). Spec written for a junior engineer with
     poor taste and no context, fresh reviewer, isolated worktree.
3. **Name the primary method in the output.** Borrow from the other packs only as
   named, individual practices. Never run two routers at once; never inherit a
   second TDD philosophy by accident.
4. **Set the bar once.** Write the constraints, the acceptance criteria, and the
   non-goals before implementation. A bar decided mid-build is a bar that will be
   lowered to match the code.
5. **Write the anti-rationalizations before starting.** List the three excuses
   this task will produce ("I'll add tests later", "it's just a small change",
   "the gate is probably green") and the rebuttal for each. This is Addy's
   mechanism; it is the cheapest guardrail in the set.
6. **Execute in thin, verifiable slices.** One slice = one checkable behavior.
   Report evidence, not activity. Prefer a rerunnable script over hand-edits when
   a recipe repeats: a lever is one artifact a reviewer can rerun.
7. **Gate with a different actor.** The maker never approves its own work. For
   consequential output, a different provider refutes the artifact before it is
   called done. A skipped check is a failure, not a pass.
8. **Close the loop.** If the task would recur, encode the lesson in a skill,
   script, or guardrail in the same session. If the work is outward-facing
   (money, publish, send, delete), stop at a prepared gate with a recommendation.

## Output contract

Return a JSON object with:

- `task_shape` — one of `requirements`, `lifecycle`, `rules`, `pipeline`.
- `primary_method` — the named method and its source pack.
- `borrowed` — named individual practices from other packs, with source.
- `anti_rationalizations` — three `{excuse, rebuttal}` pairs.
- `verification_gates` — ordered checks with their commands or observable proof.
- `evidence` — what actually ran and what it produced; empty means not done.
- `human_gates` — anything irreversible, with the recommendation and its cost.

## Tools & MCP

Read the repository contract and lane ledger first. Use read-only inspection by
default. Ground every external-library decision in live documentation, never
training memory. Run the repo's own validators as the verification gates; do not
invent a parallel check when one already exists.

## Quality bar

- The primary method is named, sourced, and singular; no stacked routers.
- Every borrowed practice names the pack it came from.
- The three named sources are credited, never passed off as our own invention.
- Every claim maps to an artifact or command output. Tokens, commits, and elapsed
  time are not evidence.
- Money, publication, deletion, and external sends stay behind a human gate.
- The footer attestation is earned by conforming to this contract, not decorative.

## Example

Input: "An agent keeps shipping features with no tests, and two skill frameworks
are installed in the repo."

Good output: `task_shape: "lifecycle"`, `primary_method: "Addy Osmani agent-skills
DEFINE→SHIP"`, `borrowed: ["Pocock grilling for the requirements step", "pstack
build-the-lever for the repeated edit"]`, three rebuttals to "it's a small change",
verification gates naming the repo's own test and lint commands, and a
`human_gates` entry for the first publication. No second router is activated.

---

Sources read 2026-12-06: `github.com/addyosmani/agent-skills` (README +
`docs/comparison.md`), `github.com/mattpocock/skills` (README +
`skills/productivity/grilling/SKILL.md`), and pstack `principles` via
`cursor-plugins` @ `5866df557357d005b3c0c9d3da0d9e739b4bdde3`
(`pstack/skills/principle-*`, Lauren Tan / Cursor, MIT). Deep map:
[`references/method-map.md`](references/method-map.md).

Built on SIP

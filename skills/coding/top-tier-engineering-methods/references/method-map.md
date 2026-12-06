# Method map — three packs, one vocabulary

Read on demand from `SKILL.md`. Sources opened 2026-12-06. This is a map for
choosing, not a vendored copy of any pack. Credit the source when you borrow.

## The short version

| Pack | Organizing idea | Reach for it when | Signature mechanism |
|---|---|---|---|
| **pstack principles** | 24 conditional rules — each is a *when*, not an observation | A design or refactor decision needs judgment, not a framework | Name the rule; act on at most three |
| **Matt Pocock skills** | One engineer's small, composable daily toolkit | Requirements are unclear, or tests/debugging are weak | **Grilling**, shared language (`GLOSSARY.md`), red-green-refactor, deepening architecture |
| **Addy Osmani agent-skills** | The full product lifecycle as 26 skills | A feature must go from idea to shipped with checkpoints | Anti-rationalization tables, review personas, three-tier evals, Definition of Done |
| **Starlight (this estate)** | State management for machines and humans | Any consequential output, especially money or publication | Maker ≠ checker, craft receipt, evidence before completion, gates fail closed |

Addy's own `docs/comparison.md` states the rule this skill enforces: cherry-pick
individual skills freely, but **do not run two meta-skills as the active router**.
Stacked routers fight over command names and TDD philosophies.

## pstack — the 24 "when" rules

Local skill: `pstack-principles`, mirrored from `cursor-plugins` @
`5866df557357d005b3c0c9d3da0d9e739b4bdde3` (`pstack/skills/principle-*`,
Lauren Tan / Cursor, MIT). Index (load one reference file, not all 24):

**Before you design** — `foundational-thinking` (core types, shared state),
`model-the-domain` (stateful or branch-heavy logic),
`redesign-from-first-principles` (new requirement in an existing design),
`exhaust-the-design-space` (novel interaction with no precedent),
`experience-first` (product/scope tradeoffs),
`boundary-discipline` (validation, adapters).

**While you write** — `subtract-before-you-add` (remove first; cut before polish),
`laziness-protocol` (no speculative abstraction),
`minimize-reader-load`, `type-system-discipline`,
`build-the-lever` (a script or generator makes the work rerunnable and reviewable),
`encode-lessons-in-structure` (a repeated instruction becomes a guardrail),
`make-operations-idempotent`,
`separate-before-serializing-shared-state`,
`migrate-callers-then-delete-legacy-apis`.

**Debug / measure** — `fix-root-causes`,
`attack-the-premise` (two fixes sharing a premise failed the same gate),
`explain-the-number` (before trusting a metric).

**Done** — `prove-it-works` (verify the real artifact, not a proxy),
`sequence-verifiable-units`,
`test-behavior-not-implementation`.

**Coordinate** — `guard-the-context-window`,
`never-block-on-the-human` (reversible work needs no permission),
`outcome-oriented-execution`.

`build-the-lever` is the throughput rule: "the bar is triviality, not repetition."
Applying it produces a file in the diff. If you cited it and there is no script,
generator, codemod, or rerunnable check, you did not apply it.

## Matt Pocock — grilling and shared language

Repo: `github.com/mattpocock/skills`. ~30 skills split into `engineering/`,
`productivity/`, `in-progress/`, `deprecated/`. His stated failure modes:

1. **The agent didn't do what I want** → grilling: model the ask as a design
   tree and work it in **rounds**. Each round asks the whole currently-unblocked
   *frontier* — every question whose prerequisites are settled — numbered, each
   with a recommended answer, then waits. Facts are the agent's job to look up;
   the human answers only decisions. Done when the frontier is empty and the
   human confirms shared understanding.
   Skills: `grill-me` (non-code), `grill-with-docs` (also builds `GLOSSARY.md`
   and ADRs inline).
2. **The agent is too verbose** → a shared language. "There's a problem when a
   lesson inside a section of a course is made 'real'" becomes "there's a problem
   with the materialization cascade." Fewer tokens, consistent names, easier
   navigation.
3. **The code doesn't work** → feedback loops: static types, browser access,
   red-green-refactor via `tdd`; `diagnosing-bugs` goes red → minimise →
   hypothesise → instrument → fix → regression-test.
4. **Ball of mud** → `improve-codebase-architecture` surveys deepening
   opportunities (a lot of behaviour behind a small interface at a clean seam).
   It is a survey, not a rescue.

Distinctive: explicit **user-invoked vs model-invoked** split. A user-invoked
skill orchestrates; a model-invoked skill holds reusable discipline. A
user-invoked skill may call model-invoked skills, never another user-invoked one.
No in-repo evals ship with this pack.

## Addy Osmani — the whole lifecycle

Repo: `github.com/addyosmani/agent-skills`. 122,902 stars, updated 2026-12-06
(`gh api repos/addyosmani/agent-skills`). MIT.

The pipeline: DEFINE → PLAN → BUILD → VERIFY → REVIEW → SHIP, with slash commands
`/spec /plan /build /test /constraints /review /webperf /a11y /code-simplify /ship`.

26 skills. Entry points worth borrowing:

- `using-agent-skills` — the meta-router (do **not** activate alongside ours).
- `interview-me` / `idea-refine` — requirements and divergent/convergent thinking.
- `constraint-driven-development` — decide the quality bar once, place each
  check by cost, catch agents silencing checks to get green.
- `incremental-implementation` — thin vertical slices, safe defaults, rollback.
- `doubt-driven-development` — CLAIM → EXTRACT → DOUBT → RECONCILE → STOP, with
  cross-model escalation for high-stakes work. This is the closest public pack
  comes to maker ≠ checker.
- `code-review-and-quality` — five-axis review, ~100-line changes, severity labels.
- `code-simplification` — Chesterton's Fence, Rule of 500.
- `shipping-and-launch` — pre-launch checklist, staged rollout, rollback.

Mechanisms: every skill has a **Common Rationalizations** table and **Red Flags**;
review **personas** (`code-reviewer`, `test-engineer`, `security-auditor`,
`web-performance-auditor`, `accessibility-auditor`); seven reference checklists
including a Definition of Done; and a **three-tier eval framework** (structure,
routing/description vocabulary + collision detection, behavioural trace grading).
Grounding: Software Engineering at Google, Google engineering practices — Hyrum's
Law, Beyonce Rule, test pyramid, Chesterton's Fence, trunk-based development,
Shift Left.

## Where Starlight already covers each need

Do not add a skill when an existing one does the job:

| Need | Existing Starlight skill |
|---|---|
| Spec / PRD | `starlight-spec` |
| Architecture review | `starlight-eng-review` |
| Design / taste review | `starlight-design-review` |
| DevEx review | `starlight-devex-review` |
| Root-cause debugging | `starlight-investigate` |
| Autonomous web QA | `starlight-qa` |
| Pre-landing gate | `starlight-ship` |
| Four-stage adversarial plan review | `starlight-autoplan` |
| Systematic debugging (Superpowers) | `superpowers:systematic-debugging` |
| TDD (Superpowers) | `superpowers:test-driven-development` |

This skill is additive only at the **router** layer: it decides which of those to
activate and which external practice to borrow, then enforces the evidence gate.

## What none of the three solves

Durable cross-session memory. All three circle it with learnings files, handoff
artifacts, and tracker-backed planning maps. In this estate that gap is covered by
the operating state (`queen/`, objective ledger, memory vault), not by a skill
pack. Do not promise it from a skill.

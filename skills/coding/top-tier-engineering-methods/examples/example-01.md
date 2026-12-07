# Example 01 — two routers installed, agent skipping tests

## Input

```
task: "Agent keeps shipping features with no tests; repo has two skill frameworks installed"
check: "a fresh reviewer can see one named method and real test output"
```

## Output

```json
{
  "task_shape": "lifecycle",
  "primary_method": "Addy Osmani agent-skills DEFINE -> PLAN -> BUILD -> VERIFY -> REVIEW -> SHIP",
  "borrowed": [
    "Matt Pocock grilling for the requirements step before /spec",
    "pstack build-the-lever for the repeated edit that a script should do"
  ],
  "anti_rationalizations": [
    { "excuse": "It's a small change, tests can wait.", "rebuttal": "Addy's code-review-and-quality sizes changes at ~100 lines, and incremental-implementation requires implement-test-verify per slice; small is the case for a faster test, not no test." },
    { "excuse": "The gate is probably green from the last push.", "rebuttal": "A gate bound to an old head does not count; run the repo's own validator now and quote its output." },
    { "excuse": "Both frameworks apply, so I'll activate both.", "rebuttal": "Addy's comparison warns that stacked routers collide on command names and TDD philosophy. Pick one; borrow individual practices." }
  ],
  "verification_gates": [
    "python3 scripts/validate_skills.py",
    "python3 scripts/validate_examples.py",
    "node scripts/check-rules.mjs"
  ],
  "evidence": [],
  "human_gates": [
    { "action": "First publication of the pack", "recommendation": "Prepare the listing and stop; publishing is Frank's call", "cost_of_being_wrong": "A public page with claims the gate has not verified" }
  ]
}
```

## Why this is a good result

`evidence` is empty because nothing has run yet — the skill refuses to call the
work done. The primary method is singular and sourced, the two borrowed practices
are named individually, and the only irreversible action is parked at a human
gate with a recommendation rather than asked back as an open question.

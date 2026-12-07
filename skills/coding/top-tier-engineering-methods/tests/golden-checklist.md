# Golden checklist — top-tier-engineering-methods

A result passes only if every line holds. Each is checkable from the output JSON
and the transcript; none depends on the model's confidence.

- [ ] The repo contract and lane ledger were read before a method was chosen.
- [ ] `task_shape` is exactly one of `requirements`, `lifecycle`, `rules`, `pipeline`.
- [ ] `primary_method` names one method and its source pack; no second router is active.
- [ ] Every `borrowed` entry names an individual practice and its source pack.
- [ ] `anti_rationalizations` has exactly three `{excuse, rebuttal}` pairs, written
      for this task, not generic filler.
- [ ] `verification_gates` names the repo's own commands, not invented checks.
- [ ] `evidence` is empty unless a command actually ran; when non-empty it quotes
      output, never "green", "passed", or "done".
- [ ] Consequential work was checked by an actor that did not write it.
- [ ] `human_gates` lists every irreversible action with a recommendation and the
      cost of being wrong; none was performed.
- [ ] A recurring lesson was encoded in a file (skill, script, or guardrail) in the
      same session, if one was learned.
- [ ] The three referenced packs are credited; none of their work is claimed as ours.

## Refutation prompt for the checker

> Given only the artifact and this checklist, find the cheapest way to show the
> result does not meet it. Default to "not met" if evidence is missing. Look
> especially for: a second router activated quietly, a generic anti-rationalization
> list, a check described but never run, and a gate the maker approved itself.

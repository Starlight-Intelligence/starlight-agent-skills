# Academy practice and delivery

Codex · 2026-12-14 · revision 1 · candidate for review

A facilitator should be able to tell whether someone can make a new decision alone. Keep the teaching example, learner attempt and reviewer key separate.

| Stage | Owner | Send forward | Stop when |
| --- | --- | --- | --- |
| Define the decision | Academy Builder | Unaided attempt, cue, new case and separate answer key | The problem is access |
| Show the difference | Learning Creative Director | Matched examples and text equivalent | The prompt leaks the answer |
| Invite practice | Community Builder | Private exercise and optional peer question | Consent is ambiguous |
| Edit | Editorial Intelligence | Reader copy, claim sources and omissions | An unsupported promise survives |
| Check delivery | Academy Platform Operations | Expected and observed role matrix, rollback and retest | Any required observation is missing |

For a full run, invoke each stage once in order. A reference back to an earlier stage is a correction request. Return the affected field to its owner and rerun downstream checks once. If still blocked, return the unresolved evidence request. Never pass private notes or the answer key to the learner.

### Facilitator rehearsal

Try the dispatch example in academy-builder. Ask the learner to write a decision at the cutoff. Show the difference between “after” and “at or after” with identical timestamps. Offer a private retry, then change the minute. Give the reviewer both attempts without author labels. A correct action paired with the wrong rule earns another practice case. A learner who cannot open the exercise needs an access check before assessment.

### Language library v1

Observed 2026-12-14. These are editorial readings of public examples. Use the reasoning behind each choice and write original copy.

| Source | What the example does | Practice application |
| --- | --- | --- |
| [Anthropic, Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) | Distinguishes workflows from agents before discussing implementation | Define what the operator controls before naming a tool |
| [OpenAI, o1 preview](https://openai.com/index/introducing-openai-o1-preview/) | Locates performance comparisons in particular tests | Put the task and comparison beside any score |
| [Khan Academy](https://www.khanacademy.org/about) | Its mission identifies who can participate and the cost | State access conditions before asking for effort |
| [GitHub, Hello World](https://docs.github.com/en/get-started/start-your-journey/hello-world) | Uses a named branch as an intermediate result | Give the learner something visible to check after each step |
| [Paul Graham, Do Things that Don't Scale](https://paulgraham.com/ds.html) | Grounds manual recruiting in a marketplace example | Show one specific action before generalizing |
| [Stack Overflow, How to ask](https://stackoverflow.com/help/how-to-ask) | The title must isolate the problem for a busy colleague | Ask peers for a single reproducible symptom |

### Candidate use

From a reviewed checkout, copy only the desired folders under skills/education into the project skill directory described in [adapters](../adapters/README.md). Preserve this repository's MIT license. Keep learner data and private voice files outside the installation. For a full rehearsal select all five folders listed above. Test both a positive trigger and the unrelated request in each tests/contract.md in a fresh session. Remove only the installed folders to roll back.

After approval and merge, the [skills CLI](https://skills.sh/docs/cli) command is `npx skills add Starlight-Intelligence/starlight-agent-skills`. Select the reviewed names and project scope. Do not treat listing or install success as evidence of correct activation.

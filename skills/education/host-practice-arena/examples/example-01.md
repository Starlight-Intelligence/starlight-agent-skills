# Coaching a team that quotes repair work

## Input

A fictional community tests whether a service team includes paid review time before accepting a job. Yesterday’s baseline work sample omitted two review hours. A coach gives the team one cue. The operator can replay a training receipt and the reviewer receives a separate quote worksheet. No sponsor or customer has been engaged.

## Output

```json
{
  "edition": "Illustrative repair quoting season, recorded pack digest supplied separately",
  "lane": "team",
  "evidence": [
    "The submitted baseline worksheet omitted paid review time.",
    "Two hours at EUR 50 per hour add EUR 100 to the scenario's direct cost.",
    "The scenario and observations in this example are synthetic."
  ],
  "feedback": "List the paid review steps and add their cost before accepting the quote. The operator owns this check when the agent hands over the draft.",
  "next_trial": "Ask the same team to quote a new work order with different review hours. Blind the grader to the cue and retain the first attempt.",
  "commercial_status": "Practice only. A buyer acceptance test must be agreed before describing a pilot as sold."
}
```

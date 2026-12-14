# Academy Platform Operations practice

## Input

A private lesson is hidden from the menu. A guest can open its direct URL. A learner succeeds. No moderator test.

## Output

```json
{
  "verdict": "Hold",
  "matrix": "Guest expected deny, observed allow. Learner expected allow, observed allow. Moderator unknown.",
  "ticket": "Ask the space owner to review inherited direct-link access. Keep the lesson unpublished.",
  "rollback": "Record prior visibility first. If eligible access breaks, restore the last verified private configuration or keep access closed.",
  "retest": "Repeat menu and direct-link checks for all three roles with synthetic content."
}
```

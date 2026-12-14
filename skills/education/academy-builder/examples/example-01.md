# Academy Builder practice

## Input

A dispatcher has ten minutes to learn when a late order needs review. The cutoff is after 16:00. They escalated a 16:00 order.

## Output

```json
{
  "baseline": "Save the 16:00 decision and reason.",
  "demonstration": "At 15:59 keep the order in queue. Underline “after”. Retry the boundary case.",
  "transfer": "At 16:01 what should happen and why?",
  "reviewer_key": "Escalate. The timestamp exceeds the cutoff. A correct guess without the comparison needs another attempt.",
  "recovery": "If the timestamp is hidden, request access and defer grading."
}
```

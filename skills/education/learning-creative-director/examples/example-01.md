# Learning Creative Director practice

## Input

Teach spreadsheet users why sorting one column can corrupt pairs. Text only. Two rows are Bea 2 and Ada 9.

## Output

```json
{
  "prediction": "Sort only the names. Which value now sits beside Ada?",
  "contrast": "Names only gives Ada 2 and Bea 9. Whole rows gives Ada 9 and Bea 2.",
  "feedback": "Trace Ada’s original value. Sorting the row preserves it.",
  "accessible_version": "Read each name and value together, then announce which cells moved.",
  "transfer": "Try Cy 4 and Bo 8. Sort by name while preserving pairs.",
  "reviewer_key": "Bo stays with 8. Ask the learner to explain the selection range."
}
```

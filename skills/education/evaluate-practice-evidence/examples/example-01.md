# Does a route-calling cue survive a second try?

## Input

In a synthetic guild exercise, a reviewer checks whether a player called a route and its fallback before the team left cover. Two scenarios have two pairs each. Baseline uses the team's usual routine; coached runs use a cue card. Inputs are the bundled plan, grades and key. All IDs and evidence digests are illustrative. No gameplay, player or coaching outcome was observed to create this example.

## Output

```json
{
  "study_sha256": "9d7b617f4de7a618aa7d8e801e91aa7f813ff9e2cd90c19beb26eab99c85babe",
  "criterion": "Before the team leaves cover, signal the chosen route and identify its visible fallback point.",
  "status": "complete",
  "coverage": {
    "planned_attempts": 8,
    "graded_attempts": 8,
    "planned_pairs": 4,
    "matched_pairs": 4,
    "planned_scenarios": 2,
    "complete_scenarios": 2,
    "k": 2
  },
  "arms": {
    "baseline": {
      "passes": 1,
      "any_of_k": 1,
      "all_of_k": 0
    },
    "coached": {
      "passes": 3,
      "any_of_k": 2,
      "all_of_k": 1
    }
  },
  "paired_changes": {
    "improved": 2,
    "regressed": 0,
    "tied": 2
  },
  "next_action": "Repeat the comparison on a held-out scenario before attributing improvement to coaching."
}
```

Coached attempts passed three of four times, against one of four for baseline. The coached arm passed at least once in both scenarios and passed every attempt in one scenario. Two of four matched pairs improved; none regressed. Fresh drills and a separately frozen evaluation are required to test transfer.

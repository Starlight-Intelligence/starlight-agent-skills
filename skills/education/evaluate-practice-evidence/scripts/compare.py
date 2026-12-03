"""Summarize predeclared, paired practice trials from frozen, blinded scores."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import sys


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, "duplicate JSON field")
        result[key] = value
    return result


def read(path):
    with path.open("rb") as source:
        data = source.read(2_000_001)
    require(len(data) <= 2_000_000, "input exceeds 2 MB")
    return data, json.loads(data.decode("utf-8"), object_pairs_hook=unique_object)


def fields(record, expected):
    require(isinstance(record, dict) and set(record) == set(expected), "unexpected or missing fields")


def label(value):
    return isinstance(value, str) and value.strip() == value and 0 < len(value) <= 160


def comparison(plan, scores, key, digest):
    fields(plan, ["criterion", "scenarios"])
    fields(scores, ["plan_sha256", "grades"])
    fields(key, ["plan_sha256", "coached_ids"])
    require(scores["plan_sha256"] == key["plan_sha256"] == digest, "plan digest mismatch")
    require(label(plan["criterion"]), "a single observable pass criterion is required")
    scenarios = plan["scenarios"]
    require(isinstance(scenarios, dict) and 1 <= len(scenarios) <= 250, "invalid scenarios")
    ids = set()
    k = None
    for name, pairs in scenarios.items():
        require(label(name) and isinstance(pairs, list) and 2 <= len(pairs) <= 100, "use 2–100 pairs per scenario")
        if k is None:
            k = len(pairs)
        require(len(pairs) == k, "all scenarios must use the same predeclared k")
        for pair in pairs:
            require(isinstance(pair, list) and len(pair) == 2 and all(label(v) for v in pair), "invalid pair")
            for attempt in pair:
                require(attempt not in ids, "attempt ID reused")
                ids.add(attempt)
    coached_ids = key["coached_ids"]
    require(isinstance(coached_ids, list) and all(label(v) for v in coached_ids), "invalid condition key")
    coached = set(coached_ids)
    require(len(coached) == len(coached_ids) and coached <= ids, "duplicate or unknown condition ID")
    for pairs in scenarios.values():
        for pair in pairs:
            require(len(coached.intersection(pair)) == 1, "each pair needs one coached and one baseline attempt")
    grades = scores["grades"]
    require(isinstance(grades, dict) and grades.keys() <= ids, "grade references unplanned attempt")
    receipts = set()
    for grade in grades.values():
        fields(grade, ["pass", "evidence_sha256"])
        require(type(grade["pass"]) is bool, "each grade must be true or false")
        receipt = grade["evidence_sha256"]
        require(isinstance(receipt, str) and re.fullmatch("[0-9a-f]{64}", receipt), "invalid evidence digest")
        require(receipt not in receipts, "evidence item reused across attempts")
        receipts.add(receipt)

    results = {arm: {"passes": 0, "any_of_k": 0, "all_of_k": 0} for arm in ["baseline", "coached"]}
    pairs_scored = scenarios_scored = improved = regressed = 0
    for pairs in scenarios.values():
        successes = {"baseline": 0, "coached": 0}
        matched = 0
        for pair in pairs:
            if not all(attempt in grades for attempt in pair):
                continue
            first, second = pair
            coached_id, baseline_id = (first, second) if first in coached else (second, first)
            c, b = grades[coached_id]["pass"], grades[baseline_id]["pass"]
            successes["coached"] += c
            successes["baseline"] += b
            improved += c and not b
            regressed += b and not c
            matched += 1
        pairs_scored += matched
        scenarios_scored += matched == k
        for arm, count in successes.items():
            results[arm]["passes"] += count
            if matched == k:
                results[arm]["any_of_k"] += count > 0
                results[arm]["all_of_k"] += count == k

    complete = len(grades) == len(ids)
    if not complete:
        next_action = "Collect the missing planned grades before interpreting a difference."
    elif improved > regressed:
        next_action = "Repeat the comparison on a held-out scenario before attributing improvement to coaching."
    else:
        next_action = "Review the failed rubric items, revise one coaching cue and freeze a new comparison."
    return {
        "study_sha256": digest, "criterion": plan["criterion"], "status": "complete" if complete else "incomplete",
        "coverage": {"planned_attempts": len(ids), "graded_attempts": len(grades),
                     "planned_pairs": len(ids) // 2, "matched_pairs": pairs_scored,
                     "planned_scenarios": len(scenarios), "complete_scenarios": scenarios_scored, "k": k},
        "arms": results, "paired_changes": {"improved": improved, "regressed": regressed,
                                           "tied": pairs_scored - improved - regressed}, "next_action": next_action,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("plan", "scores", "key"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    try:
        source, plan = read(args.plan)
        result = comparison(plan, read(args.scores)[1], read(args.key)[1], hashlib.sha256(source).hexdigest())
    except (OSError, ValueError, RecursionError) as exc:
        print(f"Invalid comparison: {exc}", file=sys.stderr)
        return 1
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())

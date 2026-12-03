#!/usr/bin/env python3
"""Join private operating costs to a frozen paired study after blinded grading."""

import argparse
import csv
import hashlib
import io
import json
import re
import sys
from collections import Counter
from pathlib import Path

COLUMNS = ["attempt", "mode", "status", "active_person_seconds", "elapsed_seconds", "tool_eur_cents"]
MODES = {"human", "agent", "team"}
STATES = {"completed", "timeout", "execution-error", "withdrawn", "unobserved"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def bounded(path):
    with path.open("rb") as source:
        data = source.read(2_000_001)
    require(len(data) <= 2_000_000, f"input exceeds 2 MB: {path.name}")
    return data


def unique_fields(pairs):
    result = dict(pairs)
    require(len(result) == len(pairs), "duplicate JSON field")
    return result


def read_json(data):
    return json.loads(data.decode("utf-8"), object_pairs_hook=unique_fields)


def index_arms(plan, key, grades):
    scenarios = plan["scenarios"]
    require(isinstance(scenarios, dict) and scenarios, "missing planned scenarios")
    coached = key["coached_ids"]
    require(isinstance(coached, list) and all(isinstance(v, str) for v in coached), "invalid condition key")
    assigned = set(coached)
    require(len(assigned) == len(coached), "duplicate condition assignment")
    arms = {}
    for pairs in scenarios.values():
        require(isinstance(pairs, list) and pairs, "invalid scenario pairs")
        for pair in pairs:
            require(isinstance(pair, list) and len(pair) == 2 and
                    all(isinstance(v, str) and v and v not in arms for v in pair) and
                    pair[0] != pair[1] and len(assigned.intersection(pair)) == 1, "invalid or repeated paired assignment")
            for attempt in pair:
                arms[attempt] = "candidate" if attempt in assigned else "baseline"
    require(assigned <= arms.keys() and isinstance(grades, dict) and grades.keys() <= arms.keys(),
            "unknown assignment or grade in study")
    for grade in grades.values():
        require(isinstance(grade, dict) and type(grade.get("pass")) is bool and
                isinstance(grade.get("evidence_sha256"), str) and
                re.fullmatch(r"[a-f0-9]{64}", grade["evidence_sha256"]), "invalid frozen grade")
    require(len({g["evidence_sha256"] for g in grades.values()}) == len(grades), "reused grade evidence")
    return arms


def measurement(raw):
    if raw == "":
        return None
    require(isinstance(raw, str) and re.fullmatch(r"(0|[1-9][0-9]{0,11})", raw),
            "time and expense cells must be nonnegative integers or blank")
    return int(raw)


def joined_rows(ledger, arms, grades):
    reader = csv.DictReader(io.StringIO(ledger.decode("utf-8-sig"), newline=""), strict=True)
    require(reader.fieldnames == COLUMNS, "unexpected operating ledger columns")
    rows = {arm: [] for arm in ("baseline", "candidate")}
    seen = set()
    for record in reader:
        require(None not in record and None not in record.values(), "wrong CSV field count")
        attempt, mode, state = (record[k] for k in COLUMNS[:3])
        require(attempt in arms and attempt not in seen, "unplanned or duplicate attempt")
        require(mode in MODES and state in STATES, "invalid entrant mode or run status")
        passed = grades[attempt]["pass"] if attempt in grades else None
        require(state not in {"unobserved", "withdrawn"} or passed is None, "grade present for unobserved or withdrawn run")
        require(state == "completed" or passed is not True, "non-completed run marked as passing")
        values = {k: measurement(record[k]) for k in COLUMNS[3:]}
        rows[arms[attempt]].append({"mode": mode, "status": state, "pass": passed, **values})
        seen.add(attempt)
    require(seen == arms.keys(), "supply one ledger row for every planned attempt, including missing runs")
    return rows


def round_ratio(numerator, denominator):
    return (2 * numerator + denominator) // (2 * denominator)


def totals(rows, hourly_cents):
    missing = {key: sum(row[key] is None for row in rows) for key in COLUMNS[3:]}
    known = {key: sum(row[key] or 0 for row in rows) for key in COLUMNS[3:]}
    graded = sum(row["pass"] is not None for row in rows)
    accepted = sum(row["pass"] is True for row in rows)
    complete_cost = missing["tool_eur_cents"] == missing["active_person_seconds"] == 0
    total = per_accepted = None
    if complete_cost:
        # Keep cents-times-seconds exact until the final display rounding.
        numerator = known["tool_eur_cents"] * 3600 + known["active_person_seconds"] * hourly_cents
        total = round_ratio(numerator, 3600)
        if graded == len(rows) and accepted:
            per_accepted = round_ratio(numerator, 3600 * accepted)
    return {"planned": len(rows), "graded": graded, "accepted_all_planned": accepted,
            "declared_modes": dict(Counter(row["mode"] for row in rows)),
            "statuses": dict(Counter(row["status"] for row in rows)),
            "known_measurements": known, "missing_measurements": missing,
            "estimated_total_eur_cents": total, "estimated_eur_cents_per_accepted": per_accepted}


def summarize(plan_path, scores_path, key_path, ledger_path, hourly_cents):
    require(type(hourly_cents) is int and 0 <= hourly_cents <= 100_000_000, "invalid hourly cents")
    plan_bytes = bounded(plan_path)
    plan = read_json(plan_bytes)
    scores, key = (read_json(bounded(p)) for p in (scores_path, key_path))
    digest = hashlib.sha256(plan_bytes).hexdigest()
    require(scores["plan_sha256"] == key["plan_sha256"] == digest, "study digest mismatch")
    grades = scores["grades"]
    arms = index_arms(plan, key, grades)
    rows = joined_rows(bounded(ledger_path), arms, grades)
    return {"study_sha256": digest, "declared_person_eur_cents_per_hour": hourly_cents,
            "arms": {name: totals(items, hourly_cents) for name, items in rows.items()}}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("plan", "scores", "key", "ledger"):
        parser.add_argument(arg, type=Path)
    parser.add_argument("--person-eur-cents-per-hour", type=int, required=True)
    args = parser.parse_args()
    try:
        report = summarize(args.plan, args.scores, args.key, args.ledger, args.person_eur_cents_per_hour)
    except (OSError, ValueError, KeyError, TypeError, csv.Error, RecursionError) as exc:
        print(f"Invalid operating study: {exc}", file=sys.stderr)
        return 1
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())

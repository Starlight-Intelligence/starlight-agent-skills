"""Offline decision preflight. Never calls tools or confers execution authority."""
import argparse
import json
from pathlib import Path

def evaluate(record):
    reasons = []
    if not isinstance(record, dict):
        return {"disposition": "hold", "reasons": ["Input must be a decision object."]}
    for field in ("owner", "revision", "action", "alternative", "beneficiary", "benefit", "harm", "remedy", "stop_condition", "rollback", "dissent"):
        if not isinstance(record.get(field), str) or not record[field].strip():
            reasons.append("Supply " + field + ".")
    for field in ("source_checked", "authority_checked", "rollback_tested"):
        if record.get(field) is not True:
            reasons.append("Verify " + field + ".")
    receipts = record.get("evidence")
    if not isinstance(receipts, list) or not receipts or not all(isinstance(r, str) and r.strip() for r in receipts):
        reasons.append("Supply evidence references.")
    if record.get("review_revision") != record.get("revision") or not record.get("review_revision"):
        reasons.append("Review the current revision.")
    mode = record.get("mode")
    if mode not in ("rehearsal", "operational"):
        reasons.append("Classify the proposal as rehearsal or operational.")
    if record.get("open_objections") != []:
        reasons.append("Resolve outstanding objections or record the empty list.")
    if mode == "operational":
        author, reviewer = record.get("author_id"), record.get("reviewer_id")
        if not all(isinstance(value, str) and value.strip() for value in (author, reviewer)) or author.strip().casefold() == reviewer.strip().casefold():
            reasons.append("Supply independent author and reviewer identities.")
        receipt = record.get("review_receipt")
        if not isinstance(receipt, str) or not receipt.strip():
            reasons.append("Supply the review receipt for the current revision.")
    cost, cap = record.get("cost_minor"), record.get("cap_minor")
    currency = record.get("currency")
    if not isinstance(currency, str) or len(currency) != 3 or not currency.isascii() or not currency.isalpha() or not currency.isupper():
        reasons.append("Specify a three-letter currency.")
    if any(type(v) is not int or v < 0 for v in (cost, cap)):
        reasons.append("Estimate cost and cap in nonnegative integer minor units.")
    elif cost > cap:
        reasons.append("Projected cost exceeds cap.")
    return {"disposition": "hold" if reasons else "owner_review", "reasons": reasons}

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("record", type=Path)
    args = parser.parse_args()
    try:
        result = evaluate(json.loads(args.record.read_text()))
    except (ValueError, OSError) as exc:
        parser.exit(2, str(exc) + "\n")
    print(json.dumps(result, indent=2))
    raise SystemExit(1 if result["disposition"] == "hold" else 0)

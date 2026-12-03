#!/usr/bin/env python3
"""Calculate the contribution of one paid billing unit from local JSON."""
import argparse
import json
from pathlib import Path
import re


VARIABLE_COSTS = (
    "payment_fees_minor",
    "seller_payout_minor",
    "delivery_minor",
    "support_minor",
    "expected_refund_cost_minor",
)
MONEY_FIELDS = ("net_receipts_minor", *VARIABLE_COSTS, "period_fixed_cost_minor")


def contribution(data):
    if not isinstance(data, dict) or set(data) != {"currency", *MONEY_FIELDS}:
        raise ValueError("Supply exactly currency and each field in examples/unit-economics.json")
    currency = data["currency"]
    if not isinstance(currency, str) or not re.fullmatch("[A-Z]{3}", currency):
        raise ValueError("currency must be a three-letter uppercase currency code")
    for field in MONEY_FIELDS:
        if type(data[field]) is not int or data[field] < 0:
            raise ValueError(f"{field} must be a nonnegative integer in minor units")

    variable = sum(data[name] for name in VARIABLE_COSTS)
    unit = data["net_receipts_minor"] - variable
    fixed = data["period_fixed_cost_minor"]
    return {
        "currency": currency,
        "variable_cost_minor": variable,
        "unit_contribution_minor": unit,
        "break_even_paid_units": (fixed + unit - 1) // unit if unit > 0 else None,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="Cost assumptions, all in one currency")
    args = parser.parse_args()
    try:
        result = contribution(json.loads(args.input.read_text(encoding="utf-8")))
    except (OSError, ValueError) as exc:
        parser.exit(2, f"Invalid input: {exc}\n")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()

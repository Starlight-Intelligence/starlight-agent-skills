"""Replay the published worked example and the contribution calculator's boundaries."""
import json
from pathlib import Path
import re
import sys
import unittest

SKILL = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SKILL / "scripts"))
from contribution import contribution


class ContributionTest(unittest.TestCase):
    def setUp(self):
        self.quote = json.loads((SKILL / "examples/unit-economics.json").read_text())

    def test_worked_example(self):
        example = (SKILL / "examples/example-01.md").read_text()
        report = json.loads(re.search(r"```json\n(.*?)\n```", example, re.S).group(1))
        self.assertEqual(contribution(self.quote), report["contribution"])
        self.assertEqual(report["status"], "blocked")

    def test_period_cost_rounds_up_whole_units(self):
        self.quote["period_fixed_cost_minor"] += 1
        self.assertEqual(contribution(self.quote)["break_even_paid_units"], 25)

    def test_nonpositive_contribution(self):
        for receipts in [3750, 0]:
            with self.subTest(receipts=receipts):
                self.quote["net_receipts_minor"] = receipts
                self.assertIsNone(contribution(self.quote)["break_even_paid_units"])

    def test_requires_all_costs_and_valid_minor_units(self):
        for name, value in (("delivery_minor", True), ("payment_fees_minor", 1.5),
                            ("support_minor", -1), ("currency", "eur"),
                            ("unrecognized_minor", 1)):
            with self.subTest(name=name), self.assertRaises(ValueError):
                contribution(dict(self.quote, **{name: value}))
        del self.quote["seller_payout_minor"]
        with self.assertRaises(ValueError):
            contribution(self.quote)


if __name__ == "__main__":
    unittest.main()

import csv
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STUDY = ROOT / "examples" / "tech-study"
spec = importlib.util.spec_from_file_location("cost_study", ROOT / "scripts" / "cost-study.py")
cost = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cost)


class OperatingStudyTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.ledger = Path(self.temp.name) / "operations.csv"
        self.ledger.write_bytes((STUDY / "operations.csv").read_bytes())
        self.scores = Path(self.temp.name) / "scores.json"
        self.scores.write_bytes((STUDY / "scores.json").read_bytes())

    def report(self):
        return cost.summarize(STUDY / "plan.json", self.scores, STUDY / "key.json", self.ledger, 6000)["arms"]

    def amend(self, transform):
        with self.ledger.open(newline="") as source:
            rows = list(csv.DictReader(source))
        transform(rows)
        with self.ledger.open("w", newline="") as target:
            writer = csv.DictWriter(target, cost.COLUMNS)
            writer.writeheader()
            writer.writerows(rows)

    def test_counts_timeout_and_its_cost(self):
        arms = self.report()
        self.assertEqual(arms["baseline"]["estimated_eur_cents_per_accepted"], 1000)
        self.assertEqual(arms["candidate"]["statuses"]["timeout"], 1)
        self.assertEqual(arms["candidate"]["estimated_total_eur_cents"], 570)
        self.assertEqual(arms["candidate"]["estimated_eur_cents_per_accepted"], 190)

    def test_unknown_cost_keeps_known_expenses_and_withholds_unit_cost(self):
        self.amend(lambda rows: rows[-1].update(tool_eur_cents=""))
        candidate = self.report()["candidate"]
        self.assertEqual(candidate["known_measurements"]["tool_eur_cents"], 56)
        self.assertEqual(candidate["missing_measurements"]["tool_eur_cents"], 1)
        self.assertIsNone(candidate["estimated_total_eur_cents"])
        self.assertIsNone(candidate["estimated_eur_cents_per_accepted"])

    def test_repeated_and_missing_attempts_are_rejected(self):
        self.amend(lambda rows: rows.append(rows[-1].copy()))
        with self.assertRaises(ValueError):
            self.report()
        self.amend(lambda rows: rows.__delitem__(slice(-2, None)))
        with self.assertRaises(ValueError):
            self.report()

    def test_withdrawal_has_no_grade_and_retains_incurred_cost(self):
        self.amend(lambda rows: rows[-1].update(status="withdrawn"))
        with self.assertRaises(ValueError):
            self.report()
        scores = json.loads(self.scores.read_bytes())
        del scores["grades"]["r81"]
        self.scores.write_text(json.dumps(scores))
        candidate = self.report()["candidate"]
        self.assertEqual(candidate["graded"], 3)
        self.assertEqual(candidate["estimated_total_eur_cents"], 570)
        self.assertIsNone(candidate["estimated_eur_cents_per_accepted"])

    def test_no_passing_outputs_has_no_unit_cost(self):
        scores = json.loads(self.scores.read_bytes())
        for grade in scores["grades"].values():
            grade["pass"] = False
        self.scores.write_text(json.dumps(scores))
        self.assertIsNone(self.report()["candidate"]["estimated_eur_cents_per_accepted"])

    def test_rejects_wrong_revision_and_impossible_time(self):
        scores = json.loads(self.scores.read_bytes())
        scores["plan_sha256"] = "0" * 64
        self.scores.write_text(json.dumps(scores))
        with self.assertRaises(ValueError):
            self.report()
        self.scores.write_bytes((STUDY / "scores.json").read_bytes())
        self.amend(lambda rows: rows[0].update(active_person_seconds="-2"))
        with self.assertRaises(ValueError):
            self.report()


if __name__ == "__main__":
    unittest.main()

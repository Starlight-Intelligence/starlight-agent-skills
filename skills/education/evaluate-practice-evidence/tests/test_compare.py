import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


BASE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BASE / "scripts"))
from compare import comparison, read  # noqa: E402


class ComparisonTest(unittest.TestCase):
    def setUp(self):
        source, self.plan = read(BASE / "examples/plan.json")
        self.digest = hashlib.sha256(source).hexdigest()
        self.grades = read(BASE / "examples/scores.json")[1]
        self.key = read(BASE / "examples/key.json")[1]

    def result(self):
        return comparison(self.plan, self.grades, self.key, self.digest)

    def test_rates_have_distinct_denominators(self):
        report = self.result()
        self.assertEqual(report["status"], "complete")
        self.assertEqual(report["arms"]["coached"], {"passes": 3, "any_of_k": 2, "all_of_k": 1})
        self.assertEqual(report["arms"]["baseline"], {"passes": 1, "any_of_k": 1, "all_of_k": 0})
        self.assertEqual(report["coverage"]["matched_pairs"], 4)
        self.assertEqual(report["coverage"]["complete_scenarios"], 2)
        self.assertEqual(report["paired_changes"], {"improved": 2, "regressed": 0, "tied": 2})

    def test_missing_is_visible_and_symmetric(self):
        del self.grades["grades"]["p03"]
        report = self.result()
        self.assertEqual(report["status"], "incomplete")
        self.assertEqual(report["coverage"], {"planned_attempts": 8, "graded_attempts": 7, "planned_pairs": 4,
                                             "matched_pairs": 3, "planned_scenarios": 2, "complete_scenarios": 1, "k": 2})
        self.assertEqual(report["arms"]["coached"], {"passes": 2, "any_of_k": 1, "all_of_k": 0})
        self.grades["grades"].clear()
        self.assertEqual(self.result()["coverage"]["matched_pairs"], 0)

    def test_duplicate_evidence_and_ids(self):
        self.grades["grades"]["p03"]["evidence_sha256"] = self.grades["grades"]["p17"]["evidence_sha256"]
        with self.assertRaisesRegex(ValueError, "reused"):
            self.result()
        self.plan["scenarios"]["supply-escort"][1][0] = "p17"
        with self.assertRaisesRegex(ValueError, "attempt ID reused"):
            self.result()

    def test_invalid_plans_and_condition_key(self):
        self.key["coached_ids"] = ["p17", "p03", "p11", "p05"]
        with self.assertRaisesRegex(ValueError, "each pair"):
            self.result()
        self.key["plan_sha256"] = "0" * 64
        with self.assertRaisesRegex(ValueError, "digest mismatch"):
            self.result()

    def test_proxy_cannot_substitute_for_grade(self):
        self.grades["grades"]["p17"]["pass"] = 100
        with self.assertRaisesRegex(ValueError, "true or false"):
            self.result()

    def test_helper_matches_public_example_and_detects_changed_plan_bytes(self):
        cmd = [sys.executable, str(BASE / "scripts/compare.py")]
        args = [str(BASE / "examples" / (name + ".json")) for name in ("plan", "scores", "key")]
        got = json.loads(subprocess.check_output(cmd + args))
        example = (BASE / "examples/example-01.md").read_text()
        self.assertEqual(got, json.loads(example.split("```json\n")[1].split("```")[0]))
        with tempfile.TemporaryDirectory() as temp:
            changed = Path(temp) / "plan.json"
            changed.write_bytes(Path(args[0]).read_bytes() + b" ")
            run = subprocess.run(cmd + [str(changed)] + args[1:], capture_output=True, text=True)
            self.assertEqual(run.returncode, 1)
            self.assertIn("plan digest mismatch", run.stderr)

    def test_ambiguous_json_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "invalid.json"
            path.write_text('{"grades": {}, "grades": {}}')
            with self.assertRaisesRegex(ValueError, "duplicate JSON field"):
                read(path)


if __name__ == "__main__":
    unittest.main()

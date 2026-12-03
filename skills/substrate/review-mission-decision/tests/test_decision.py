import json
from pathlib import Path
import runpy
import unittest

ROOT = Path(__file__).resolve().parents[1]
evaluate = runpy.run_path(str(ROOT / "scripts/check_decision.py"))["evaluate"]
fixture = json.loads((ROOT / "examples/rehearsal.json").read_text())

class DecisionChecks(unittest.TestCase):
    def test_rehearsal_goes_to_owner(self):
        self.assertEqual(evaluate(fixture), {"disposition": "owner_review", "reasons": []})

    def test_incomplete_evidence_holds(self):
        for key in fixture:
            with self.subTest(key=key):
                partial = fixture.copy()
                del partial[key]
                self.assertEqual(evaluate(partial)["disposition"], "hold")

    def test_operational_review(self):
        operational = {**fixture, "mode": "operational", "author_id": "builder", "reviewer_id": "auditor", "review_receipt": "fixture:review-7"}
        self.assertEqual(evaluate(operational)["disposition"], "owner_review")
        for patch in [{"reviewer_id": " Builder "}, {"review_receipt": ""}, {"open_objections": ["appeal failed"]}]:
            with self.subTest(patch=patch):
                self.assertEqual(evaluate({**operational, **patch})["disposition"], "hold")

    def test_adverse_cases(self):
        for patch in [{"review_revision": "old"}, {"cap_minor": -1}, {"cost_minor": True},
                      {"cost_minor": 1}, {"source_checked": "true"}, {"authority_checked": False},
                      {"rollback_tested": False}, {"currency": "€"}, {"evidence": [""]}]:
            with self.subTest(patch=patch):
                self.assertEqual(evaluate({**fixture, **patch})["disposition"], "hold")

if __name__ == "__main__":
    unittest.main()

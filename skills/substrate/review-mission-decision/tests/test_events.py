from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
import json
from pathlib import Path
import sqlite3
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from rehearse_event import rehearse

class EventRehearsal(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.ledger = Path(folder.name) / "tenant.sqlite"
        self.event = json.loads((ROOT / "examples/event.json").read_text())

    def test_parallel_redelivery(self):
        with ThreadPoolExecutor(4) as workers:
            results = list(workers.map(lambda _: rehearse(self.event, self.ledger), range(8)))
        self.assertTrue(all(r == results[0] for r in results))
        with sqlite3.connect(self.ledger) as connection:
            self.assertEqual(connection.execute("SELECT count(*) FROM receipts").fetchone()[0], 1)

    def test_conflict_preserves_receipt(self):
        first = rehearse(self.event, self.ledger)
        other = deepcopy(self.event)
        other["data"]["cap_minor"] = 3
        with self.assertRaises(ValueError):
            rehearse(other, self.ledger)
        self.assertEqual(rehearse(self.event, self.ledger), first)

    def test_bad_envelope(self):
        for change in [{"specversion":"0.1"}, {"source":""}, {"id":None}, {"type":"payment"}, {"data":None}]:
            with self.assertRaises(ValueError):
                rehearse({**self.event, **change}, self.ledger)

    def test_hold_and_scope(self):
        self.event["data"]["source_checked"] = False
        self.assertEqual(rehearse(self.event, self.ledger)["disposition"], "hold")
        other = deepcopy(self.event)
        other["source"] = "urn:starlight:synthetic:second-queue"
        other["data"]["source_checked"] = True
        self.assertEqual(rehearse(other, self.ledger)["disposition"], "owner_review")

if __name__ == "__main__":
    unittest.main()

"""Contract tests with synthetic leaderboard and offline curation records."""
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from capability_registry import ingest
from import_skills_sh_registry import convert


def example(slug="draft"):
    key = f"example/toolbox/{slug}"
    return {"id": key, "url": "https://skills.sh/" + key}


def page():
    return {"data": [dict(example(), slug="draft", source="example/toolbox",
                          name="Draft", sourceType="github", installs=20)],
            "pagination": {"page": 0, "perPage": 1, "total": 42, "hasMore": True}}


def read(payload, day="2026-01-02"):
    return convert(json.dumps(payload).encode(), day)


class SkillsShImportTests(unittest.TestCase):
    def test_api_and_curated_snapshots_join_without_promotion(self):
        api = page()
        api["data"][0].update(license="MIT", verification="verified", revision="claimed")
        rows = read(api) + read([dict(example(), boards=["hot", "all-time"])])
        self.assertEqual(ingest(rows), ingest(rows[::-1] + rows))
        item, = ingest(rows)
        self.assertEqual(item["name"], "draft")
        self.assertEqual(len(item["sources"]), 3)
        self.assertIsNone(item["license"])
        self.assertEqual(item["verification"], "unverified")
        self.assertEqual(item["revision"], "listing-date:2026-01-02")

    def test_same_repo_different_skills_remain_distinct(self):
        records = read([dict(example(s), boards=["trending"]) for s in ("a", "b")])
        self.assertEqual(len(ingest(records)), 2)

    def test_snapshot_digest_and_observation_date(self):
        api = page()
        a = read(api)
        api["data"][0]["installs"] += 1
        b = read(api)
        self.assertNotEqual(a[0]["source"], b[0]["source"])
        self.assertEqual(len(ingest(a + b)), 1)
        with self.assertRaisesRegex(ValueError, "conflicting revisions"):
            ingest(a + read(api, "2026-01-03"))
        with self.assertRaises(ValueError):
            read(api, "today")

    def test_reject_ambiguous_provenance(self):
        for bad in ({"sourceType": "domain"}, {"source": "other/repo"},
                    {"slug": "other"}, {"url": "https://example.org"},
                    {"url": example()["url"] + "?query"},
                    {"url": example()["url"] + "#fragment"}):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                api = page()
                api["data"][0].update(bad)
                read(api)

    def test_reject_path_confusion_and_schema_drift(self):
        for slug in ("..", ".", "%2e", "x/y", "x?y", "x\\y", "x\ny", ""):
            with self.subTest(slug=slug), self.assertRaises(ValueError):
                read([dict(example(slug), boards=["hot"])])
        for bad in (None, {}, {"data": {}}, [None], [example()],
                    [dict(example(), boards=["invented"])], [dict(example(), boards=[])]):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                read(bad)


if __name__ == "__main__":
    unittest.main()

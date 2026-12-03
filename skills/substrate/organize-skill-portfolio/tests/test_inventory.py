import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from inventory import inventory


class InventoryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.a, self.b = self.root / "-a", self.root / "b"
        for repo in (self.a, self.b):
            repo.mkdir()
            subprocess.run(["git", "init", "-q", str(repo)], check=True)
            for path, content in {
                "skills/one/SKILL.md": "Execute private prompt XYZ",
                "skills/other/SKILL.md": repo.name,
                ".claude-plugin/marketplace.json": "{}",
                "plugins/example/plugin.json": "{}",
                "plugins/example/mcp.json": "{}",
                "other/mcp.json": "arbitrary json",
                "-skills/extra/SKILL.md": "extra:" + repo.name,
                ".mcp.json": '{"token":"private-value"}',
                "AGENTS.md": "private guidance",
                ".env": "private-value",
            }.items():
                target = repo / path
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text(content)
            (repo / "link").mkdir()
            (repo / "link/SKILL.md").symlink_to("../.env")
            subprocess.run(["git", "-C", str(repo), "add", "."], check=True)
            subprocess.run(["git", "-C", str(repo), "-c", "user.name=Fixture", "-c",
                            "user.email=fixture@example.org", "commit", "-qm", "fixture"], check=True)
        self.specs = [f"a={self.a}", f"b={self.b}"]

    def test_private_report_detects_equal_descriptors_across_hosts(self):
        report = inventory(self.specs)
        self.assertEqual(report, inventory(self.specs[::-1]))
        self.assertEqual(report["visibility"], "private-review")
        kinds = {r["kind"] for r in report["descriptors"]}
        self.assertEqual(kinds, {"skill", "marketplace", "plugin-candidate", "repository-instructions", "mcp-config"})
        matches = [row["locations"] for row in report["identical_descriptors"] if row["kind"] == "skill"]
        self.assertEqual(matches, [["a:skills/one/SKILL.md", "b:skills/one/SKILL.md"]])
        paths = {r["path"] for r in report["descriptors"]}
        self.assertTrue({"-skills/extra/SKILL.md", "plugins/example/mcp.json"} <= paths)
        for value in ("other/mcp.json", "link/SKILL.md", ".env", "private-value", "Execute private", str(self.root)):
            self.assertNotIn(value, json.dumps(report))

    def test_reads_committed_snapshot(self):
        before = inventory(self.specs)
        (self.a / "skills/one/SKILL.md").write_text("changed")
        (self.a / "new").mkdir()
        (self.a / "new/SKILL.md").write_text("untracked")
        self.assertEqual(before, inventory(self.specs))

    def test_requires_unique_aliases_and_checkout_roots(self):
        for specs in ([self.specs[0]] * 2, [f"a={self.a}/skills"], ["invalid"], ["a="]):
            with self.subTest(specs=specs), self.assertRaises(ValueError):
                inventory(specs)


if __name__ == "__main__":
    unittest.main()

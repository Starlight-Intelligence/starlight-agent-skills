import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CASES = {
    'design a technical lesson': 'academy-builder',
    'edit a community post': 'editorial-intelligence',
    'design community onboarding': 'community-builder',
    'storyboard a lesson': 'learning-creative-director',
    'audit circle access': 'academy-platform-operations',
    'sort my grocery list': None,
}


class LearningRoutes(unittest.TestCase):
    def test_keyword_routes(self):
        rules = json.loads((ROOT / 'skill-rules.json').read_text(encoding='utf8'))['activation_rules']
        for brief, expected in CASES.items():
            with self.subTest(brief=brief):
                matches = [r['skill'] for r in rules if any(
                    k.casefold() in brief for k in r['triggers'].get('keywords', []))]
                self.assertEqual(matches, [expected] if expected else [])

    def test_package(self):
        registry = json.loads((ROOT / 'skills.json').read_text(encoding='utf8'))['skills'][0]['skills']
        for name in filter(None, CASES.values()):
            self.assertEqual(registry.count(name), 1)
            folder = ROOT / 'skills' / 'education' / name
            contract = (folder / 'tests/contract.md').read_text(encoding='utf8')
            self.assertIn('inactive', contract)
            self.assertIn('export', contract)
            sample = (folder / 'examples/example-01.md').read_text(encoding='utf8')
            actual = json.loads(sample.split('```json')[1].split('```')[0])
            self.assertTrue(all(isinstance(v, str) and v.strip() for v in actual.values()))


if __name__ == '__main__':
    unittest.main()

"""Verify the static distribution projection against the pinned release."""
import json
from pathlib import Path
import tempfile
import unittest
from zipfile import ZipFile

from export_marketplace import RELEASE_SHA256, SKILLS, build, project


class MarketplaceProjection(unittest.TestCase):
    def test_every_indexed_file_matches_the_release_bytes(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            archive, output = root / 'release.zip', root / 'public'
            build(archive)
            project(archive, output)
            known = output / '.well-known' / 'skills'
            index = json.loads((known / 'index.json').read_text())
            self.assertEqual(set(index), {'skills'})
            self.assertEqual([s['name'] for s in index['skills']], list(SKILLS))
            with ZipFile(archive) as package:
                projected = set()
                for skill in index['skills']:
                    self.assertEqual(set(skill), {'name', 'description', 'files'})
                    self.assertIn('SKILL.md', skill['files'])
                    for relative in skill['files']:
                        name = f"{skill['name']}/{relative}"
                        self.assertEqual((known / name).read_bytes(), package.read('skills/' + name))
                        projected.add('skills/' + name)
                self.assertEqual(projected, {n for n in package.namelist() if n.startswith('skills/')})
                market = json.loads((output / 'marketplace.json').read_bytes())
                self.assertEqual(market['version'], json.loads(package.read('plugin.json'))['version'])
                self.assertEqual(market['archive']['sha256'], RELEASE_SHA256)

    def test_release_drift_fails_before_writing(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            archive = root / 'modified.zip'
            archive.write_bytes(b'different edition')
            with self.assertRaisesRegex(ValueError, 'differs from the published archive'):
                project(archive, root / 'public')
            self.assertFalse((root / 'public').exists())


if __name__ == '__main__':
    unittest.main()

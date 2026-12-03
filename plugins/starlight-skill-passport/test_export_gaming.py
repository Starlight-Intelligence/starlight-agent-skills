"""Exercise the public gaming overlay against the historical, reproducible ZIPs."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipFile

from export_arena import BUNDLE, SKILL, assemble as assemble_arena
from export_gaming import ARCHIVES, EDUCATION, GAMING_ARCHIVE, KNOWN, NEW_SKILLS, ROOT, assemble, write_gaming_archive


class GamingSite(unittest.TestCase):
    def test_preserves_published_editions_and_exposes_both_skill_indexes(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            downloads = tmp / 'downloads'
            downloads.mkdir()
            for version, ref in [('0.1.0', '691a293825fb90c5c27062298070d3a665ac71b1'),
                                 ('0.1.1', '71b9fd6d0b640acc1e4e0cb4f9e0ef480264188a')]:
                checkout = tmp / version
                checkout.mkdir()
                tar = tmp / (version + '.tar')
                subprocess.run(['git', '-C', ROOT, 'archive', '-o', tar, ref, 'LICENSE',
                                'skills/substrate', 'plugins/starlight-skill-passport'], check=True)
                subprocess.run(['tar', '-xf', tar, '-C', checkout], check=True)
                subprocess.run([sys.executable, checkout / 'plugins/starlight-skill-passport/build.py',
                                downloads / f'starlight-skill-passport-{version}.zip'], check=True)
            site = tmp / 'site'
            assemble(downloads, site)
            for name, expected in ARCHIVES.items():
                self.assertEqual(hashlib.sha256((site / 'downloads' / name).read_bytes()).hexdigest(), expected)
            root = json.loads((site / KNOWN / 'index.json').read_bytes())['skills']
            gaming = json.loads((site / 'gaming' / KNOWN / 'index.json').read_bytes())['skills']
            self.assertEqual(len(root), 6)
            self.assertEqual([skill['name'] for skill in gaming], list(NEW_SKILLS))
            self.assertEqual(root[-2:], gaming)
            for skill in gaming:
                name = skill['name']
                for rel in skill['files']:
                    source = (EDUCATION / name / rel).read_bytes()
                    self.assertEqual((site / KNOWN / name / rel).read_bytes(), source)
                    self.assertEqual((site / 'gaming' / KNOWN / name / rel).read_bytes(), source)
            self.assertEqual((site / 'gaming/index.html').read_bytes(),
                             (EDUCATION / 'track-game-progression/references/web/index.html').read_bytes())
            for route in ['drill/index.html', 'drill/app.mjs', 'parse.mjs', 'journal.mjs',
                          'skyrim/telemetry.mjs', 'skyrim/StarlightSkillSnapshot.psc']:
                self.assertEqual((site / 'gaming' / route).read_bytes(),
                                 (EDUCATION / 'track-game-progression/references/web' / route).read_bytes())
            self.assertIn('href="/gaming/"', (site / 'index.html').read_text())
            metadata = json.loads((site / 'marketplace.json').read_bytes())['gaming']
            self.assertEqual(metadata['skills'], list(NEW_SKILLS))
            bundle = site / metadata['archive']['url'].lstrip('/')
            digest = hashlib.sha256(bundle.read_bytes()).hexdigest()
            self.assertEqual(metadata['archive']['sha256'], digest)
            self.assertEqual((bundle.parent / 'SHA256SUMS').read_text(), f'{digest}  {GAMING_ARCHIVE}\n')
            with ZipFile(bundle) as archive:
                expected = {'LICENSE': (ROOT / 'LICENSE').read_bytes()}
                for entry in gaming:
                    for rel in entry['files']:
                        name = entry['name']
                        expected[f'skills/{name}/{rel}'] = (EDUCATION / name / rel).read_bytes()
                self.assertEqual({member: archive.read(member) for member in archive.namelist()}, expected)
            bundle.unlink()
            (bundle.parent / 'SHA256SUMS').unlink()
            bundle.parent.rmdir()
            self.assertEqual(write_gaming_archive(site, gaming), metadata['archive'])
            updated = tmp / 'with-arena'
            arena_digest = assemble_arena(site, updated)
            for old in site.rglob('*'):
                if old.is_file():
                    rel = old.relative_to(site)
                    if rel not in [Path('index.html'), Path('marketplace.json'), KNOWN / 'index.json']:
                        self.assertEqual(old.read_bytes(), (updated / rel).read_bytes(), rel)
            new_skills = json.loads((updated / KNOWN / 'index.json').read_bytes())['skills']
            self.assertEqual(new_skills[:-1], root)
            only_arena = json.loads((updated / 'arena' / KNOWN / 'index.json').read_bytes())['skills']
            self.assertEqual(only_arena, new_skills[-1:])
            self.assertEqual(only_arena[0]['name'], SKILL)
            arena_meta = json.loads((updated / 'marketplace.json').read_bytes())['arena']
            self.assertEqual(arena_meta['archive']['sha256'], arena_digest)
            self.assertIn('href="/arena/"', (updated / 'index.html').read_text())
            kit = updated / arena_meta['archive']['url'].lstrip('/')
            self.assertEqual(kit.name, BUNDLE)
            self.assertEqual(hashlib.sha256(kit.read_bytes()).hexdigest(), arena_digest)
            with ZipFile(kit) as archive:
                for rel in only_arena[0]['files']:
                    content = archive.read(f'skills/{SKILL}/{rel}')
                    self.assertEqual(content, (updated / KNOWN / SKILL / rel).read_bytes())
                    self.assertEqual(content, (updated / 'arena' / KNOWN / SKILL / rel).read_bytes())
                    if rel.startswith('references/web/'):
                        self.assertEqual(content, (updated / 'arena' / rel.removeprefix('references/web/')).read_bytes())
                self.assertEqual((ROOT / 'LICENSE').read_bytes(), archive.read('LICENSE'))
            for url in arena_meta['challenge_packs']:
                self.assertTrue((updated / url.lstrip('/')).is_file(), url)
            (site / 'gaming/index.html').write_text('modified')
            with self.assertRaisesRegex(ValueError, 'frozen'):
                assemble_arena(site, tmp / 'changed-prior')
            (downloads / next(iter(ARCHIVES))).write_bytes(b'changed')
            with self.assertRaisesRegex(ValueError, 'digest mismatch'):
                assemble(downloads, tmp / 'invalid')


if __name__ == '__main__':
    unittest.main()

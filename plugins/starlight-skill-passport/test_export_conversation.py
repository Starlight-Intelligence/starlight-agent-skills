"""Verify the complete public routing overlay against the archived editions."""
import hashlib
import json
from pathlib import Path
import tempfile
import subprocess
import unittest

from export_conversation import CONVERSATION, WEB_FILES, overlay, rebuild_base, verify_base


class ConversationSite(unittest.TestCase):
    def test_nexus_passport_contracts(self):
        plugin = Path(__file__).resolve().parent
        cases = sorted((plugin / 'nexus/tests').glob('*.test.*'))
        self.assertTrue(cases)
        subprocess.run(['node', '--test', *cases], cwd=plugin.parents[1], check=True)

    def test_preserves_both_release_trees_and_routes_the_coach(self):
        with tempfile.TemporaryDirectory() as tmp:
            temp = Path(tmp)
            old = rebuild_base(temp)
            verify_base(old)
            public, vercel = temp / 'public', temp / 'vercel'
            overlay(old, public)
            overlay(old, vercel, vercel=True)

            def snapshot(root):
                return {p.relative_to(root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
                        for p in root.rglob('*') if p.is_file()}

            before, edge, proxy = snapshot(old), snapshot(public), snapshot(vercel)
            self.assertEqual(len(before), 230)
            self.assertEqual(len([p for p in before if p.endswith('.zip')]), 4)
            self.assertEqual([p for p in sorted(before) if before[p] != edge[p]], ['arena/index.html', 'gaming/index.html', 'index.html', 'marketplace.json'])
            market = json.loads((public / 'marketplace.json').read_bytes())
            self.assertEqual(market.pop('nexus')['url'], '/nexus/')
            self.assertEqual(market, json.loads((old / 'marketplace.json').read_bytes()))
            for route in ['index.html', 'gaming/index.html']:
                self.assertIn('href="/nexus/"', (public / route).read_text())
            self.assertTrue((public / 'nexus/index.html').is_file())
            self.assertEqual(set(proxy) - set(edge), {'vercel.json'})
            self.assertTrue(all(proxy[p] == value for p, value in edge.items()))
            for source, relative in WEB_FILES.items():
                self.assertEqual((public / 'arena' / relative).read_bytes(), (CONVERSATION / source).read_bytes())
            html = (public / 'arena/index.html').read_text()
            self.assertIn('./chat/app.mjs', html)
            self.assertIn('./chat/style.css', html)
            self.assertIn('./classic/', html)
            for file in (old / 'arena').iterdir():
                if file.is_file() and file.name != 'index.html':
                    self.assertEqual(file.read_bytes(), (public / 'arena/classic' / file.name).read_bytes())
            classic = (public / 'arena/classic/index.html').read_text()
            self.assertEqual(classic, (old / 'arena/index.html').read_text().replace('./downloads/', '../downloads/'))
            self.assertFalse(any(p.endswith(('worker.mjs', 'usage.sql')) for p in edge if p not in before))
            self.assertEqual(json.loads((vercel / 'vercel.json').read_bytes())['rewrites'],
                             [{'source': '/api/arena-coach',
                               'destination': 'https://starlight-skill-passport.frankxai.workers.dev/api/arena-coach'}])
            (old / 'arena/board.mjs').write_text('changed')
            with self.assertRaisesRegex(ValueError, 'differs from the published'):
                verify_base(old)


if __name__ == '__main__':
    unittest.main()

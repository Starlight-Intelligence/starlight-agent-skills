import concurrent.futures
import hashlib
import json
import os
from pathlib import Path
import stat
import subprocess
import sys
import tempfile
import unittest


SCRIPTS = Path(__file__).resolve().parents[1] / 'scripts'


class PersonalArchive(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)
        self.vault = self.folder / 'personal'
        self.receipt = self.folder / 'receipt.json'
        self.data = dict(schema='starlight.contribution.v1', creator='Studio Ä', agent='none',
                         human_contribution='Wrote the lines.', agent_contribution='none',
                         license='undetermined', artifact_sha256='b' * 64)
        self.raw = (json.dumps(self.data, ensure_ascii=False, indent=3) + '\r\n').encode()
        self.receipt.write_bytes(self.raw)

    def invoke(self, *arguments, vault=None, ok=True):
        result = subprocess.run([sys.executable, '-B', SCRIPTS / 'archive.py', '--archive-dir',
                                 vault or self.vault, *arguments], text=True, capture_output=True)
        if ok:
            self.assertEqual(result.returncode, 0, result.stderr)
            return json.loads(result.stdout)
        self.assertNotEqual(result.returncode, 0)
        return result.stderr

    def test_bytes_idempotency_and_reformatted_revision(self):
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
            saved = list(pool.map(lambda _: self.invoke('save', self.receipt), range(5)))
        digest = hashlib.sha256(self.raw).hexdigest()
        self.assertEqual({x['id'] for x in saved}, {digest})
        self.assertEqual(sum(x['inserted'] for x in saved), 1)
        exported = self.folder / 'restored.json'
        self.invoke('export', digest, '--out', exported)
        self.assertEqual(exported.read_bytes(), self.raw)
        self.invoke('export', digest, '--out', exported, ok=False)
        self.receipt.write_bytes(json.dumps(self.data).encode())
        self.assertNotEqual(self.invoke('save', self.receipt)['id'], digest)
        self.assertEqual(stat.S_IMODE(exported.stat().st_mode), 0o600)
        self.assertEqual(stat.S_IMODE(self.vault.stat().st_mode), 0o700)
        self.assertEqual(stat.S_IMODE((self.vault / 'receipts.sqlite3').stat().st_mode), 0o600)

    def test_namespace_pagination_and_explicit_delete(self):
        ids = []
        for i in range(5):
            self.receipt.write_text(json.dumps(dict(self.data, creator=f'Creator {i}')))
            ids.append(self.invoke('save', self.receipt)['id'])
        first = self.invoke('list', '--limit', '2')
        second = self.invoke('list', '--limit', '2', '--after', first['next_after'])
        third = self.invoke('list', '--limit', '2', '--after', second['next_after'])
        self.assertIsNone(third['next_after'])
        self.assertEqual([r['id'] for page in [first, second, third] for r in page['receipts']], sorted(ids))
        other = self.folder / 'other'
        self.assertEqual(self.invoke('list', vault=other)['receipts'], [])
        self.invoke('delete', ids[0], vault=other, ok=False)
        self.invoke('delete', ids[0])
        self.invoke('export', ids[0], '--out', self.folder / 'absent', ok=False)
        self.assertEqual(len(self.invoke('list')['receipts']), 4)
        self.invoke('delete', ids[0], ok=False)

    def test_prompt_and_salt_stay_outside_the_archive(self):
        artifact = self.folder / 'artifact'; artifact.write_bytes(b'work')
        prompt = self.folder / 'prompt'; prompt.write_bytes(b'synthetic private draft prompt')
        salt = self.folder / 'salt'; original = self.folder / 'created.json'
        subprocess.run([sys.executable, '-B', SCRIPTS / 'passport.py', 'create', artifact,
                        '--out', original, '--prompt', prompt, '--salt-file', salt,
                        '--creator', 'One', '--agent', 'A', '--human-contribution', 'Wrote',
                        '--agent-contribution', 'Edited', '--license', 'undetermined'], check=True)
        self.invoke('save', original)
        disk_bytes = b''.join(p.read_bytes() for p in self.vault.iterdir())
        self.assertNotIn(prompt.read_bytes(), disk_bytes)
        self.assertNotIn(salt.read_bytes().strip(), disk_bytes)
        self.receipt.write_text(json.dumps(dict(self.data, private_salt='hidden')))
        self.invoke('save', self.receipt, ok=False)
        self.assertEqual(len(self.invoke('list')['receipts']), 1)

    def test_refuses_public_directory_and_linked_database(self):
        self.vault.mkdir(mode=0o700)
        self.vault.chmod(0o755)
        self.invoke('save', self.receipt, ok=False)
        self.vault.chmod(0o700)
        target = self.folder / 'unrelated'
        target.write_bytes(b'do not modify')
        (self.vault / 'receipts.sqlite3').symlink_to(target)
        self.invoke('save', self.receipt, ok=False)
        self.assertEqual(target.read_bytes(), b'do not modify')


if __name__ == '__main__':
    unittest.main()

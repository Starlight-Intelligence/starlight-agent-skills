import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest

SKILL = Path(__file__).resolve().parents[1]
CLI = SKILL / 'scripts/passport.py'


class PassportTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.artifact = self.root / 'work.bin'
        self.prompt = self.root / 'prompt.txt'
        self.salt = self.root / 'private.salt'
        self.receipt = self.root / 'receipt.json'
        self.artifact.write_bytes(b'abc')
        self.prompt.write_bytes('Private 🛶\r\n'.encode())
        self.secret = ['--prompt', self.prompt, '--salt-file', self.salt]

    def cli(self, *args, good=True):
        result = subprocess.run([sys.executable, CLI, *args], capture_output=True, text=True)
        self.assertEqual(result.returncode == 0, good, result.stderr)
        return result

    def create(self, *opts, good=True):
        return self.cli('create', self.artifact, '--out', self.receipt, '--creator', 'Example Studio',
                        '--agent', 'Release assistant', '--human-contribution', 'Selected the three test bytes.',
                        '--agent-contribution', 'Prepared the release receipt.', '--license', 'undetermined', *opts, good=good)

    def verify(self, *opts, good=True):
        return self.cli('verify', self.artifact, self.receipt, *opts, good=good)

    def test_published_example_and_tampering(self):
        self.create()
        example = (SKILL / 'examples/example-01.md').read_text()
        self.assertEqual(json.loads(self.receipt.read_bytes()), json.loads(re.search(r'```json\n(.*?)```', example, re.S)[1]))
        self.assertEqual(json.loads(self.verify().stdout)['prompt'], 'absent')
        self.artifact.write_bytes(b'abd')
        self.verify(good=False)

    def test_salted_prompt_exact_bytes_and_selective_verification(self):
        self.create(*self.secret)
        salt = self.salt.read_bytes().rstrip(b'\n')
        record = self.receipt.read_bytes()
        self.assertNotIn(salt, record)
        self.assertNotIn(b'Private', record)
        self.assertEqual(self.salt.stat().st_mode & 0o777, 0o600)
        self.assertRegex(salt.decode(), r'^[a-f0-9]{64}$')
        self.assertEqual(json.loads(record)['prompt_commitment'], hashlib.sha256(salt + b'\n' + self.prompt.read_bytes()).hexdigest())
        self.assertEqual(json.loads(self.verify().stdout)['prompt'], 'unverified')
        self.assertEqual(json.loads(self.verify(*self.secret).stdout)['prompt'], 'matched')
        self.prompt.write_bytes(self.prompt.read_bytes().replace(b'\r\n', b'\n'))
        self.verify(*self.secret, good=False)

    def test_rejects_extra_keys_and_duplicate_claims(self):
        self.create()
        record = json.loads(self.receipt.read_bytes())
        self.receipt.write_text(json.dumps(dict(record, prompt='hidden')))
        self.verify(good=False)
        self.receipt.write_text('{"license":"overridden",' + json.dumps(record)[1:])
        self.verify(good=False)

    def test_existing_files_and_ambiguous_input(self):
        self.create('--prompt', self.prompt, good=False)
        self.create('--creator', '\x7fbad', good=False)
        self.create('--license', 'x'*201, good=False)
        self.create('--prompt', self.prompt, '--salt-file', self.receipt, good=False)
        self.assertFalse(self.receipt.exists())
        self.salt.write_bytes(b'existing')
        self.create(*self.secret, good=False)
        self.assertEqual(self.salt.read_bytes(), b'existing')
        self.create()
        original = self.receipt.read_bytes()
        self.create(good=False)
        self.assertEqual(self.receipt.read_bytes(), original)


if __name__ == '__main__':
    unittest.main()

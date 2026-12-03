import base64
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
from uuid import UUID

SKILL = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SKILL / 'scripts'))
import archive

ROW = '3cf87eff-6126-484f-84b7-800141d0dd02'


def jwt(claims):
    segment = base64.urlsafe_b64encode(json.dumps(claims).encode()).decode().rstrip('=')
    return 'header.' + segment + '.signature'


class ArchiveTests(unittest.TestCase):
    def test_public_key_and_user_role_only(self):
        env = {'STARLIGHT_SUPABASE_PUBLISHABLE_KEY': 'sb_publishable_example',
               'STARLIGHT_USER_ACCESS_TOKEN': jwt({'sub': ROW, 'role': 'authenticated'})}
        headers = archive.user_headers(env)
        self.assertEqual(headers['apikey'], env['STARLIGHT_SUPABASE_PUBLISHABLE_KEY'])
        for key, value in [('STARLIGHT_USER_ACCESS_TOKEN', jwt({'sub': ROW, 'role': 'service_role'})),
                           ('STARLIGHT_USER_ACCESS_TOKEN', 'invalid'),
                           ('STARLIGHT_SUPABASE_PUBLISHABLE_KEY', 'sb_secret_example'),
                           ('STARLIGHT_SUPABASE_PUBLISHABLE_KEY', jwt({'role': 'service_role'}))]:
            with self.subTest(key=key), self.assertRaises(ValueError):
                archive.user_headers(dict(env, **{key: value}))

    def test_export_strips_database_null_and_roundtrips(self):
        row = dict(schema='starlight.contribution.v1', artifact_sha256='0'*64, agent='a', creator='c',
                   human_contribution='h', agent_contribution='a', license='unknown', prompt_commitment=None)
        with tempfile.TemporaryDirectory() as directory:
            out = Path(directory) / 'export.json'
            with patch.object(sys, 'argv', ['archive.py', 'export', ROW, '--out', str(out)]), \
                    patch.object(archive, 'request', return_value=[row]) as request:
                archive.main()
                self.assertEqual(request.call_args.args[1]['id'], f'eq.{ROW}')
            self.assertNotIn('prompt_commitment', archive.load_receipt(out))

    def test_delete_cannot_report_success_on_missing_scope(self):
        with patch.object(sys, 'argv', ['archive.py', 'delete', ROW]), \
                patch.object(archive, 'request', return_value=[]) as request, \
                patch('sys.stderr'), self.assertRaises(SystemExit) as error:
            archive.main()
        request.assert_called_once_with('DELETE', {'id': f'eq.{UUID(ROW)}', 'select': 'id'})
        self.assertNotEqual(error.exception.code, 0)


if __name__ == '__main__':
    unittest.main()

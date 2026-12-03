#!/usr/bin/env python3
"""Access the signed-in user's Starlight contribution receipts over PostgREST."""
import argparse
import base64
import json
import os
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener
from uuid import UUID

from passport import LIMITS, load_receipt, save_new, validate

ENDPOINT = 'https://gfrfcqyprekhazzugdkr.supabase.co/rest/v1/contribution_passports'
FIELDS = ['schema', 'artifact_sha256', *LIMITS, 'prompt_commitment']


class NoRedirect(HTTPRedirectHandler):
    """Never forward a user's session to a redirected destination."""
    def redirect_request(self, *args):
        return None


def user_headers(env):
    token = env.get('STARLIGHT_USER_ACCESS_TOKEN', '')
    public_key = env.get('STARLIGHT_SUPABASE_PUBLISHABLE_KEY', '')
    if not token or not public_key or public_key.startswith('sb_secret_'):
        raise ValueError('set the Starlight publishable key and a signed-in user access token')
    try:
        payload = token.split('.')[1]
        claims = json.loads(base64.urlsafe_b64decode(payload + '=' * (-len(payload) % 4)))
        if claims['role'] != 'authenticated' or not UUID(claims['sub']):
            raise ValueError()
        if not public_key.startswith('sb_publishable_'):
            segment = public_key.split('.')[1]
            role = json.loads(base64.urlsafe_b64decode(segment + '=' * (-len(segment) % 4)))['role']
            if role != 'anon':
                raise ValueError()
    except (IndexError, KeyError, ValueError, AttributeError, TypeError):
        raise ValueError('use a project publishable key and an authenticated user session') from None
    # The server verifies the JWT signature, expiration and row access. Local checks avoid privileged client configuration.
    return {'apikey': public_key, 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json'}


def request(method, filters, payload=None):
    headers = user_headers(os.environ)
    headers['Prefer'] = 'return=representation'
    data = None if payload is None else json.dumps(payload).encode()
    req = Request(ENDPOINT + '?' + urlencode(filters), data=data, headers=headers, method=method)
    try:
        with build_opener(NoRedirect()).open(req, timeout=15) as response:
            result = response.read(1024 * 1024 + 1)
    except HTTPError as error:
        if error.code == 409 and method == 'POST':
            raise ValueError('archive conflict: list existing records before retrying') from None
        raise ValueError(f'archive HTTP {error.code}; check project, session and access') from None
    except (URLError, TimeoutError):
        raise ValueError('archive request did not complete; inspect existing records before retrying') from None
    if len(result) > 1024 * 1024:
        raise ValueError('archive response exceeds 1 MiB')
    rows = json.loads(result)
    if not isinstance(rows, list):
        raise ValueError('invalid archive response')
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='operation', required=True)
    sub.add_parser('save', help='send receipt fields only').add_argument('receipt', type=Path)
    browse = sub.add_parser('list', help='list up to 50 of your receipts in stable ID order')
    browse.add_argument('--after', type=UUID, help='id at the end of the previous page')
    export = sub.add_parser('export', help='restore the portable receipt without server metadata')
    export.add_argument('id', type=UUID)
    export.add_argument('--out', type=Path, required=True)
    sub.add_parser('delete', help='permanently delete one of your archived receipts by id').add_argument('id', type=UUID)
    args = parser.parse_args()
    try:
        if args.operation == 'save':
            rows = request('POST', {'select': 'id,created_at'}, load_receipt(args.receipt))
            if len(rows) != 1:
                raise ValueError('save unconfirmed; list before retrying')
        elif args.operation == 'list':
            filters = {'select': 'id,created_at,artifact_sha256', 'order': 'id.asc', 'limit': '50'}
            if args.after:
                filters['id'] = f'gt.{args.after}'
            rows = request('GET', filters)
        elif args.operation == 'export':
            rows = request('GET', {'id': f'eq.{args.id}', 'select': ','.join(FIELDS)})
            if len(rows) != 1:
                raise ValueError('no accessible receipt matched this id')
            record = {k: v for k, v in rows[0].items() if k != 'prompt_commitment' or v is not None}
            validate(record)
            save_new(args.out, json.dumps(record, indent=2, ensure_ascii=False) + '\n')
            return
        else:
            rows = request('DELETE', {'id': f'eq.{args.id}', 'select': 'id'})
            if len(rows) != 1:
                raise ValueError('no accessible receipt was deleted')
        print(json.dumps(rows, indent=2))
    except (ValueError, OSError, RecursionError) as exc:
        parser.exit(1, f'archive: {exc}\n')


if __name__ == '__main__':
    main()

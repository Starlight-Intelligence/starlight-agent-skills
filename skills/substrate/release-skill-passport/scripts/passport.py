#!/usr/bin/env python3
"""Create and verify local, self-declared Starlight contribution receipts."""
import argparse
import hashlib
import hmac
import json
import os
from pathlib import Path
import re
import secrets
import unicodedata

SCHEMA = 'starlight.contribution.v1'
LIMITS = {'creator': 200, 'agent': 200, 'human_contribution': 1000,
          'agent_contribution': 1000, 'license': 200}
HEX = re.compile(r'[0-9a-f]{64}')


def digest_file(path, prefix=b''):
    digest = hashlib.sha256(prefix)
    with path.open('rb') as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b''):
            digest.update(chunk)
    return digest.hexdigest()


def validate(receipt):
    required = set(LIMITS) | {'artifact_sha256', 'schema'}
    if not isinstance(receipt, dict) or not required <= receipt.keys() <= required | {'prompt_commitment'}:
        raise ValueError('unexpected or missing receipt fields')
    if receipt['schema'] != SCHEMA:
        raise ValueError('unsupported receipt schema')
    for name, limit in LIMITS.items():
        value = receipt[name]
        if (not isinstance(value, str) or not 1 <= len(value) <= limit or value.strip() != value
                or any(unicodedata.category(char) in ('Cc', 'Cs') for char in value)):
            raise ValueError(f'{name} must be trimmed, single-line text of 1–{limit} characters')
    for name in ('artifact_sha256', 'prompt_commitment'):
        if name in receipt and (not isinstance(receipt[name], str) or not HEX.fullmatch(receipt[name])):
            raise ValueError(f'{name} must be lowercase SHA-256 hex')


def unique_keys(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError('duplicate JSON key')
        result[key] = value
    return result


def load_receipt(path):
    with path.open('rb') as stream:
        data = stream.read(32769)
    if len(data) > 32768:
        raise ValueError('receipt exceeds 32 KiB')
    receipt = json.loads(data.decode('utf-8'), object_pairs_hook=unique_keys)
    validate(receipt)
    return receipt


def save_new(path, text):
    with open(path, 'x', encoding='utf-8', opener=lambda p, flags: os.open(p, flags, 0o600)) as stream:
        stream.write(text)


def create(args):
    receipt = {key: getattr(args, key) for key in LIMITS}
    receipt.update(schema=SCHEMA, artifact_sha256=digest_file(args.artifact))
    validate(receipt)
    if bool(args.prompt) != bool(args.salt_file):
        raise ValueError('--prompt and --salt-file must be supplied together')
    if args.prompt:
        if args.out.resolve() == args.salt_file.resolve():
            raise ValueError('receipt and private salt require different paths')
        salt = secrets.token_hex(32)
        receipt['prompt_commitment'] = digest_file(args.prompt, salt.encode('ascii') + b'\n')
        # Keep a successfully written salt if receipt I/O fails. Never remove files on error.
        save_new(args.salt_file, salt + '\n')
    save_new(args.out, json.dumps(receipt, ensure_ascii=False, indent=2) + '\n')


def verify(args):
    receipt = load_receipt(args.receipt)
    if not hmac.compare_digest(receipt['artifact_sha256'], digest_file(args.artifact)):
        raise ValueError('artifact digest mismatch')
    if bool(args.prompt) != bool(args.salt_file):
        raise ValueError('--prompt and --salt-file must be supplied together')
    prompt_status = 'unverified' if 'prompt_commitment' in receipt else 'absent'
    if args.prompt:
        if 'prompt_commitment' not in receipt:
            raise ValueError('receipt has no prompt commitment')
        with args.salt_file.open('rb') as stream:
            salt = stream.read(67).removesuffix(b'\n').removesuffix(b'\r')
        if not re.fullmatch(rb'[0-9a-f]{64}', salt):
            raise ValueError('invalid private salt')
        actual = digest_file(args.prompt, salt + b'\n')
        if not hmac.compare_digest(receipt['prompt_commitment'], actual):
            raise ValueError('prompt commitment mismatch')
        prompt_status = 'matched'
    print(json.dumps({'artifact': 'matched', 'prompt': prompt_status, 'attribution': 'self-declared'}))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_subparsers(dest='command', required=True)
    make = modes.add_parser('create', help='write a new receipt and optional private salt')
    check = modes.add_parser('verify', help='compare exact file bytes with a receipt')
    for mode in (make, check):
        mode.add_argument('artifact', type=Path)
        mode.add_argument('--prompt', type=Path, help='local file, read as exact bytes')
        mode.add_argument('--salt-file', type=Path, help='private salt: new file for create; existing file for verify')
    make.add_argument('--out', type=Path, required=True)
    for name in LIMITS:
        make.add_argument('--' + name.replace('_', '-'), required=True)
    check.add_argument('receipt', type=Path)
    args = parser.parse_args()
    try:
        (create if args.command == 'create' else verify)(args)
    except (OSError, ValueError, RecursionError) as exc:
        parser.exit(1, f'passport: {exc}\n')


if __name__ == '__main__':
    main()

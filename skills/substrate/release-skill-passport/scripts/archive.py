#!/usr/bin/env python3
"""Keep exact contribution receipt bytes in an owner-private local SQLite archive."""
import argparse
from contextlib import closing
import hashlib
import json
import os
from pathlib import Path
import sqlite3
import stat

from passport import HEX, unique_keys, validate


def receipt_id(value):
    if not HEX.fullmatch(value):
        raise argparse.ArgumentTypeError('expected a lowercase SHA-256 receipt ID')
    return value


def open_archive(directory):
    if os.name != 'posix':
        raise ValueError('the personal archive requires POSIX file permissions (Linux, macOS or WSL)')
    directory = directory.expanduser().absolute()
    if not directory.parent.is_dir():
        raise ValueError('create the archive parent directory first')
    directory.mkdir(mode=0o700, exist_ok=True)
    info = directory.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise ValueError('choose an owner-private directory (mode 0700), without a directory symlink')
    db = directory / 'receipts.sqlite3'
    descriptor = os.open(db, os.O_RDONLY | os.O_CREAT | os.O_NOFOLLOW | os.O_NONBLOCK, 0o600)
    os.close(descriptor)
    for name in ('receipts.sqlite3', 'receipts.sqlite3-journal', 'receipts.sqlite3-wal', 'receipts.sqlite3-shm'):
        try:
            current = (directory / name).lstat()
        except FileNotFoundError:
            continue
        if (not stat.S_ISREG(current.st_mode) or current.st_uid != os.getuid()
                or current.st_nlink != 1 or current.st_mode & 0o077):
            raise ValueError('archive files must be private, owner-controlled regular files')
    connection = sqlite3.connect(db, timeout=10)
    try:
        connection.execute('PRAGMA trusted_schema=OFF')
        connection.execute('PRAGMA secure_delete=ON')
        connection.execute('CREATE TABLE IF NOT EXISTS receipts (id TEXT PRIMARY KEY, artifact_sha256 TEXT NOT NULL, payload BLOB NOT NULL)')
    except sqlite3.Error:
        connection.close()
        raise
    return connection


def save(connection, path):
    with path.open('rb') as stream:
        payload = stream.read(32769)
    if len(payload) > 32768:
        raise ValueError('receipt exceeds 32 KiB')
    record = json.loads(payload.decode('utf-8'), object_pairs_hook=unique_keys)
    validate(record)
    key = hashlib.sha256(payload).hexdigest()
    inserted = connection.execute('INSERT INTO receipts VALUES (?, ?, ?) ON CONFLICT(id) DO NOTHING',
                                  (key, record['artifact_sha256'], payload)).rowcount
    return {'id': key, 'inserted': bool(inserted)}


def page(connection, after, limit):
    if not 1 <= limit <= 100:
        raise ValueError('limit must be between 1 and 100')
    rows = connection.execute('SELECT id, artifact_sha256 FROM receipts WHERE id > ? ORDER BY id LIMIT ?',
                              (after or '', limit + 1)).fetchall()
    return {'receipts': [{'id': key, 'artifact_sha256': digest} for key, digest in rows[:limit]],
            'next_after': rows[limit - 1][0] if len(rows) > limit else None}


def export(connection, key, path):
    row = connection.execute('SELECT payload FROM receipts WHERE id = ?', (key,)).fetchone()
    if row is None:
        raise ValueError('no receipt in this archive matches the ID')
    if hashlib.sha256(row[0]).hexdigest() != key:
        raise ValueError('stored bytes do not match the receipt ID')
    with open(path, 'xb', opener=lambda p, flags: os.open(p, flags, 0o600)) as destination:
        destination.write(row[0])
    return {'id': key, 'exported': True}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive-dir', type=Path, default=Path.home() / '.starlight-passports',
                        help='owner-private archive directory (default ~/.starlight-passports)')
    sub = parser.add_subparsers(dest='operation', required=True)
    sub.add_parser('save', help='archive one validated receipt').add_argument('receipt', type=Path)
    browse = sub.add_parser('list', help='list receipt IDs and artifact hashes')
    browse.add_argument('--after', type=receipt_id)
    browse.add_argument('--limit', type=int, default=50)
    restore = sub.add_parser('export', help='restore exact receipt bytes to a new private file')
    restore.add_argument('id', type=receipt_id)
    restore.add_argument('--out', type=Path, required=True)
    sub.add_parser('delete', help='remove one receipt from this archive').add_argument('id', type=receipt_id)
    args = parser.parse_args()
    try:
        with closing(open_archive(args.archive_dir)) as connection, connection:
            if args.operation == 'save':
                result = save(connection, args.receipt)
            elif args.operation == 'list':
                result = page(connection, args.after, args.limit)
            elif args.operation == 'export':
                result = export(connection, args.id, args.out)
            else:
                if connection.execute('DELETE FROM receipts WHERE id = ?', (args.id,)).rowcount != 1:
                    raise ValueError('no receipt in this archive matches the ID')
                result = {'id': args.id, 'deleted': True}
        print(json.dumps(result, indent=2))
    except (OSError, ValueError, RecursionError, sqlite3.Error) as exc:
        parser.exit(1, f'archive: {exc}\n')


if __name__ == '__main__':
    main()

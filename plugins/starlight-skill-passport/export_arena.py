#!/usr/bin/env python3
"""Extend the frozen Gaming Passport site with the portable practice arena."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from export_marketplace import ROOT, SAFE_MEMBER, parse_frontmatter, write_json


SKILL = 'host-practice-arena'
EDITION = '0.1.0'
BUNDLE = f'starlight-practice-arena-{EDITION}.zip'
BUNDLE_SHA256 = 'ebd0f6c91ea9c7252ca72cc5f022feae78acc635cdfdaa9d668f3aa77f509d3f'
BASE_TREE_SHA256 = '21b730493f04b6d9a3dc378f4ddac4fb8edf0088fc15672e5daafa0f23d3c9e2'
KNOWN = Path('.well-known/skills')
PUBLIC = Path('references/web')
SOURCE = ROOT / 'skills' / 'education' / SKILL


def frozen_tree_hash(directory):
    digest = hashlib.sha256()
    for path in sorted(directory.rglob('*')):
        if path.is_symlink():
            raise ValueError(f'unexpected symlink in previous edition: {path}')
        if path.is_file():
            digest.update(path.relative_to(directory).as_posix().encode() + b'\0')
            digest.update(hashlib.sha256(path.read_bytes()).digest())
    return digest.hexdigest()


def publish_package(site):
    """Project exactly the tracked files and create the matching offline archive."""
    meta, err = parse_frontmatter((SOURCE / 'SKILL.md').read_text(encoding='utf-8'))
    if err or meta.get('name') != SKILL or not meta.get('description'):
        raise ValueError(f'invalid skill metadata: {SKILL}')
    tracked = subprocess.check_output(['git', '-C', str(SOURCE), 'ls-files', '-z', '--', '.'])
    members = sorted(item.decode() for item in tracked.split(b'\0') if item)
    if 'SKILL.md' not in members:
        raise ValueError('stage the practice skill before building')
    arena = site / 'arena'
    downloads = arena / 'downloads'
    downloads.mkdir(parents=True)
    files = {'LICENSE': ROOT / 'LICENSE'}
    for name in members:
        src = SOURCE / name
        if (not SAFE_MEMBER.fullmatch(name) or '..' in name or src.is_symlink()
                or not src.is_file() or SOURCE.resolve() not in src.resolve().parents):
            raise ValueError(f'unsupported skill file: {name}')
        files[f'skills/{SKILL}/{name}'] = src
        destinations = [site / KNOWN / SKILL / name, arena / KNOWN / SKILL / name]
        if Path(name).is_relative_to(PUBLIC):
            destinations.append(arena / Path(name).relative_to(PUBLIC))
        for dest in destinations:
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, dest)
    for required in ['index.html', 'engine.mjs', 'business-pilot-v1.json', 'model-change-v1.json', 'board.mjs']:
        if not (arena / required).is_file():
            raise ValueError(f'public arena entry missing: {required}')
    bundle = downloads / BUNDLE
    with ZipFile(bundle, 'w') as archive:
        for name, source in sorted(files.items()):
            info = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, source.read_bytes(), compress_type=ZIP_DEFLATED)
    digest = hashlib.sha256(bundle.read_bytes()).hexdigest()
    if digest != BUNDLE_SHA256:
        raise ValueError('arena package differs from its published edition; prepare a new edition before exporting')
    (downloads / 'SHA256SUMS').write_text(f'{digest}  {BUNDLE}\n', encoding='utf-8')
    return {'name': SKILL, 'description': meta['description'], 'files': members}, digest


def assemble(previous, output):
    if frozen_tree_hash(previous) != BASE_TREE_SHA256:
        raise ValueError('previous site differs from the frozen Gaming Passport projection')
    shutil.copytree(previous, output)
    entry, digest = publish_package(output)
    write_json(output / 'arena' / KNOWN / 'index.json', {'skills': [entry]})
    index_file = output / KNOWN / 'index.json'
    index = json.loads(index_file.read_bytes())
    index['skills'].append(entry)
    write_json(index_file, index)
    catalog_file = output / 'marketplace.json'
    catalog = json.loads(catalog_file.read_bytes())
    catalog['arena'] = {
        'name': 'Starlight Practice Arena', 'url': '/arena/', 'version': EDITION,
        'skills_index': '/arena/.well-known/skills/index.json', 'skills': [SKILL],
        'challenge_packs': ['/arena/business-pilot-v1.json', '/arena/model-change-v1.json'],
        'archive': {'url': f'/arena/downloads/{BUNDLE}', 'sha256': digest,
                    'checksums': '/arena/downloads/SHA256SUMS'},
        'source_url': f'https://github.com/Starlight-Intelligence/starlight-agent-skills/tree/main/skills/education/{SKILL}',
    }
    write_json(catalog_file, catalog)
    landing = output / 'index.html'
    landing.write_text(landing.read_text(encoding='utf-8').replace(
        '<footer>', '<footer><a href="/arena/">Practice Arena</a>', 1), encoding='utf-8')
    return digest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('previous', type=Path, help='frozen 126-file Gaming Passport website from release #64')
    parser.add_argument('output', type=Path, help='new static directory outside the checkout and previous site')
    args = parser.parse_args()
    out = args.output.absolute()
    previous = args.previous.resolve()
    if (out.exists() or out.is_symlink() or out.resolve().is_relative_to(ROOT)
            or out.resolve().is_relative_to(previous)):
        parser.error('choose a new output directory outside the checkout and previous site')
    with tempfile.TemporaryDirectory(dir=out.parent) as temp:
        stage = Path(temp) / 'site'
        digest = assemble(previous, stage)
        stage.rename(out)
    print(f'Built Practice Arena in {out}\n{digest}  {BUNDLE}')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Build a static marketplace projection of the published Skill Passport edition."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import sys
import tempfile
from zipfile import ZipFile

from build import ROOT, SKILLS, build

sys.path.insert(0, str(ROOT / 'scripts'))
from validate_skills import parse_frontmatter

SOURCE_COMMIT = 'afa9eb36f3da46d1c4e81522be49881e1d10a148'
RELEASE_SHA256 = '876ae5ae700b73188d37f7e6f809297ea10ae7439dcd8cce1fe329d1d12c144a'
ORIGINS = ('https://starlight-skill-passport.vercel.app', 'https://starlight-skill-passport.frankxai.workers.dev')
SAFE_MEMBER = re.compile(r'[A-Za-z0-9_-][A-Za-z0-9_.-]*(?:/[A-Za-z0-9_-][A-Za-z0-9_.-]*)*')


def write_json(target, data):
    target.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')


def project(bundle, output):
    if hashlib.sha256(bundle.read_bytes()).hexdigest() != RELEASE_SHA256:
        raise ValueError('source rebuild differs from the published archive; verify the edition before exporting')
    well_known = output / '.well-known' / 'skills'
    entries = []
    with ZipFile(bundle) as archive:
        plugin = json.loads(archive.read('plugin.json'))
        for name in SKILLS:
            prefix = f'skills/{name}/'
            files = sorted(path[len(prefix):] for path in archive.namelist() if path.startswith(prefix))
            metadata, error = parse_frontmatter(archive.read(prefix + 'SKILL.md').decode('utf-8'))
            if error or metadata.get('name') != name or not metadata.get('description'):
                raise ValueError(f'invalid skill frontmatter in {name}')
            for member in files:
                if not SAFE_MEMBER.fullmatch(member) or '..' in member:
                    raise ValueError(f'unsupported public file path: {member}')
                dest = well_known / name / member
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(archive.read(prefix + member))
            entries.append({'name': name, 'description': metadata['description'], 'files': files})
    write_json(well_known / 'index.json', {'skills': entries})
    filename = f"{plugin['name']}-{plugin['version']}.zip"
    write_json(output / 'marketplace.json', {
        'name': plugin['name'], 'version': plugin['version'], 'issuer': plugin['author'],
        'license': plugin['license'], 'skills_index': '/.well-known/skills/index.json',
        'source_commit': SOURCE_COMMIT, 'source_url': f"{plugin['repository']}/commit/{SOURCE_COMMIT}",
        'archive': {'sha256': RELEASE_SHA256, 'mirrors': [f'{origin}/downloads/{filename}' for origin in ORIGINS],
                    'checksums': [f'{origin}/downloads/SHA256SUMS' for origin in ORIGINS]},
        'release_mcp': 'https://gfrfcqyprekhazzugdkr.supabase.co/functions/v1/skill-releases',
        'publisher_intake': 'https://www.frankx.ai/contact',
    })


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path, help='new static output directory outside the repository')
    output = parser.parse_args().output.absolute()
    if output.exists() or output.is_symlink() or output.resolve().is_relative_to(ROOT):
        parser.error('choose a new output directory outside the repository')
    with tempfile.TemporaryDirectory(dir=output.parent) as workspace:
        bundle = Path(workspace) / 'release.zip'
        build(bundle)
        site = Path(workspace) / 'site'
        project(bundle, site)
        site.rename(output)
    print(f'Exported {len(SKILLS)} skill packages and marketplace metadata to {output}')


if __name__ == '__main__':
    main()

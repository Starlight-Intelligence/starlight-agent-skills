#!/usr/bin/env python3
"""Build the Skill Passport static site with the Gaming Passport companion."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from export_marketplace import RELEASE_SHA256, ROOT, SAFE_MEMBER, parse_frontmatter, project, write_json


ARCHIVES = {
    'starlight-skill-passport-0.1.0.zip': 'bf5bdfef81a7cd156389f17ccb2904a0c032c9527079a46b294017ce4254e2ff',
    'starlight-skill-passport-0.1.1.zip': RELEASE_SHA256,
}
NEW_SKILLS = ('track-game-progression', 'evaluate-practice-evidence')
GAMING_ARCHIVE = 'starlight-gaming-practice-0.1.0.zip'
GAMING_SHA256 = 'dc2c3a634403ae5b4a484ac11cc015ec498ba418f48a9b37f8196781df21794e'
KNOWN = Path('.well-known/skills')
PUBLIC_WEB = Path('references/web')
EDUCATION = ROOT / 'skills' / 'education'
OLD_SITE = {
    'index.html': 'references/web/index.html',
    'passport-ui.mjs': 'references/web/passport-ui.mjs',
    'verify.mjs': 'references/web/verify.mjs',
    'discovery.json': 'references/web/discovery.json',
    'contribution-v1.schema.json': 'references/contribution-v1.schema.json',
    'passport.py': 'scripts/passport.py',
}


def write_gaming_archive(site, entries):
    directory = site / 'gaming' / 'downloads'
    directory.mkdir()
    destination = directory / GAMING_ARCHIVE
    files = {'LICENSE': ROOT / 'LICENSE'}
    for entry in entries:
        name = entry['name']
        for relative in entry['files']:
            files[f'skills/{name}/{relative}'] = site / KNOWN / name / relative
    with ZipFile(destination, 'w') as archive:
        for name, source in sorted(files.items()):
            info = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, source.read_bytes(), compress_type=ZIP_DEFLATED)
    digest = hashlib.sha256(destination.read_bytes()).hexdigest()
    if digest != GAMING_SHA256:
        raise ValueError('gaming package differs from its published edition; prepare a new edition before exporting')
    (directory / 'SHA256SUMS').write_text(f'{digest}  {GAMING_ARCHIVE}\n', encoding='utf-8')
    return {'url': f'/gaming/downloads/{GAMING_ARCHIVE}',
            'sha256': digest, 'checksums': '/gaming/downloads/SHA256SUMS'}


def assemble(downloads, site):
    """Rebuild the pinned editions and add the two tracked education packages."""
    (site / 'downloads').mkdir(parents=True)
    for name, expected in ARCHIVES.items():
        payload = (downloads / name).read_bytes()
        if hashlib.sha256(payload).hexdigest() != expected:
            raise ValueError(f'published archive digest mismatch: {name}')
        (site / 'downloads' / name).write_bytes(payload)
    (site / 'downloads/SHA256SUMS').write_text(
        ''.join(f'{digest}  {name}\n' for name, digest in ARCHIVES.items()), encoding='utf-8')
    current = site / 'downloads/starlight-skill-passport-0.1.1.zip'
    project(current, site)
    with ZipFile(current) as archive:
        for target, source in OLD_SITE.items():
            (site / target).write_bytes(archive.read('skills/release-skill-passport/' + source))

    # Keep the frozen plugin HTML inside the 0.1.1 release; decorate just the hosted page.
    root_page = site / 'index.html'
    html = root_page.read_text(encoding='utf-8')
    if html.count('<footer>') != 1:
        raise ValueError('cannot locate the navigation in the pinned contribution passport')
    root_page.write_text(html.replace('<footer>', '<footer><a href="/gaming/">Gaming Passport</a>'), encoding='utf-8')
    entries = []
    for name in NEW_SKILLS:
        base = EDUCATION / name
        metadata, error = parse_frontmatter((base / 'SKILL.md').read_text(encoding='utf-8'))
        if error or metadata.get('name') != name or not metadata.get('description'):
            raise ValueError(f'invalid skill metadata: {name}')
        tracked = subprocess.check_output(['git', '-C', str(base), 'ls-files', '-z', '--', '.'])
        members = sorted(path.decode() for path in tracked.split(b'\0') if path)
        if 'SKILL.md' not in members:
            raise ValueError(f'stage the canonical files before building: {name}')
        for relative in members:
            if not SAFE_MEMBER.fullmatch(relative) or '..' in relative:
                raise ValueError(f'unsupported public file path: {name}/{relative}')
            source = base / relative
            if source.is_symlink() or not source.is_file() or base.resolve() not in source.resolve().parents:
                raise ValueError(f'unexpected skill source: {name}/{relative}')
            for target in [site / KNOWN / name / relative, site / 'gaming' / KNOWN / name / relative]:
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(source, target)
            path = Path(relative)
            if name == 'track-game-progression' and path.is_relative_to(PUBLIC_WEB):
                web_path = site / 'gaming' / path.relative_to(PUBLIC_WEB)
                web_path.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(source, web_path)
        entries.append({'name': name, 'description': metadata['description'], 'files': members})
    if not (site / 'gaming/index.html').is_file():
        raise ValueError('missing public Gaming Passport entry point')
    write_json(site / 'gaming' / KNOWN / 'index.json', {'skills': entries})
    index = json.loads((site / KNOWN / 'index.json').read_bytes())
    index['skills'].extend(entries)
    write_json(site / KNOWN / 'index.json', index)
    catalog = json.loads((site / 'marketplace.json').read_bytes())
    catalog['gaming'] = {
        'name': 'Gaming Passport', 'url': '/gaming/', 'skills_index': '/gaming/.well-known/skills/index.json',
        'skills': list(NEW_SKILLS), 'processing': 'local', 'version': '0.1.0',
        'source_url': 'https://github.com/Starlight-Intelligence/starlight-agent-skills/tree/main/skills/education',
        'archive': write_gaming_archive(site, entries),
    }
    write_json(site / 'marketplace.json', catalog)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('downloads', type=Path, help='directory containing both published Skill Passport ZIPs')
    parser.add_argument('output', type=Path, help='new static output directory outside the repository')
    args = parser.parse_args()
    output = args.output.absolute()
    if output.exists() or output.is_symlink() or output.resolve().is_relative_to(ROOT):
        parser.error('choose a new output directory outside the repository')
    with tempfile.TemporaryDirectory(dir=output.parent) as temp:
        stage = Path(temp) / 'site'
        assemble(args.downloads, stage)
        stage.rename(output)
    print(f'Built contribution and gaming passport surfaces in {output}')


if __name__ == '__main__':
    main()

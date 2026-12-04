#!/usr/bin/env python3
"""Project the Arena conversation onto the verified, immutable Practice Arena site."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

import export_arena
import export_gaming
from export_marketplace import ROOT


HERE = Path(__file__).resolve().parent
CONVERSATION = HERE / 'arena-conversation'
WEB_FILES = {
    'web/index.html': 'index.html',
    'web/style.css': 'chat/style.css',
    'web/app.mjs': 'chat/app.mjs',
    'logic/coach.mjs': 'chat/coach.mjs',
}


HISTORICAL_EDITS = (
    ('0.1.0', '691a293825fb90c5c27062298070d3a665ac71b1'),
    ('0.1.1', '71b9fd6d0b640acc1e4e0cb4f9e0ef480264188a'),
)


def rebuild_base(directory):
    """Recover the two original contribution archives from a full clone, then build Gaming and Arena."""
    downloads = directory / 'downloads'
    downloads.mkdir()
    for edition, ref in HISTORICAL_EDITS:
        checkout = directory / edition
        checkout.mkdir()
        tar = directory / f'{edition}.tar'
        subprocess.run(['git', '-C', ROOT, 'archive', '-o', tar, ref, 'LICENSE', 'skills/substrate',
                        'plugins/starlight-skill-passport'], check=True)
        subprocess.run(['tar', '-xf', tar, '-C', checkout], check=True)
        subprocess.run([sys.executable, checkout / 'plugins/starlight-skill-passport/build.py',
                        downloads / f'starlight-skill-passport-{edition}.zip'], check=True)
    gaming = directory / 'gaming'
    export_gaming.assemble(downloads, gaming)
    arena = directory / 'arena'
    export_arena.assemble(gaming, arena)
    return arena


def verify_base(previous):
    """Regenerate the published 230-file release before applying the overlay."""
    with tempfile.TemporaryDirectory() as temp:
        work = Path(temp)
        gaming, arena = work / 'gaming', work / 'arena'
        export_gaming.assemble(previous / 'downloads', gaming)
        export_arena.assemble(gaming, arena)
        if export_arena.frozen_tree_hash(previous) != export_arena.frozen_tree_hash(arena):
            raise ValueError('previous site differs from the published Practice Arena release')


def build_offline_worker(site):
    """Name the optional asset cache after its complete, immutable payload."""
    web = site / 'nexus'
    template = (HERE / 'nexus/service-worker.js.in').read_text(encoding='utf-8')
    digest = hashlib.sha256(template.encode())
    files = {'../gaming/parse.mjs': site / 'gaming/parse.mjs'}
    for asset in sorted(web.rglob('*')):
        if asset.is_file() and not asset.is_relative_to(web / 'reforged' / 'studies'):
            relative = asset.relative_to(web).as_posix()
            files['./' if relative == 'index.html' else './' + relative] = asset
    for url, asset in sorted(files.items()):
        digest.update(url.encode() + b'\0' + hashlib.sha256(asset.read_bytes()).digest())
    worker = template.replace('__RELEASE__', digest.hexdigest()[:20]).replace('__FILE_LIST__', json.dumps(sorted(files)))
    (web / 'offline-worker.js').write_text(worker, encoding='utf-8')


def overlay(previous, destination, vercel=False):
    shutil.copytree(previous, destination)
    arena = destination / 'arena'
    classic = arena / 'classic'
    classic.mkdir()
    # The original app fetches its challenge JSON relative to the page document.
    # Mirror the original top-level assets, retaining the one canonical archive URL.
    for src in sorted((previous / 'arena').iterdir()):
        if src.is_file():
            shutil.copyfile(src, classic / src.name)
    original = classic / 'index.html'
    original.write_text(original.read_text(encoding='utf-8').replace(
        './downloads/', '../downloads/'), encoding='utf-8')
    for source, target in WEB_FILES.items():
        path = arena / target
        path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(CONVERSATION / source, path)
    # Add Nexus after archive verification so every historical skill package remains reproducible.
    shutil.copytree(HERE / 'nexus' / 'web', destination / 'nexus')
    build_offline_worker(destination)
    catalog = destination / 'marketplace.json'
    entries = json.loads(catalog.read_bytes())
    entries['nexus'] = {
        'name': 'Nexus Passport', 'url': '/nexus/', 'schema_version': 'starlight.nexus.v1',
        'schema': '/nexus/schemas/passport-v1.schema.json', 'storage': 'browser-local',
    }
    export_arena.write_json(catalog, entries)
    for relative, anchor in [('index.html', '<footer>'), ('gaming/index.html', '<footer class="wrap footer">')]:
        page = destination / relative
        source = page.read_text(encoding='utf-8')
        if source.count(anchor) != 1:
            raise ValueError(f'expected one navigation anchor in {relative}')
        page.write_text(source.replace(anchor, anchor + '<a href="/nexus/">Nexus Passport</a>'), encoding='utf-8')
    if vercel:
        shutil.copyfile(CONVERSATION / 'vercel.json', destination / 'vercel.json')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('previous', nargs='?', type=Path, help='complete previous site; default reconstructs it from Git')
    parser.add_argument('output', type=Path, help='new output directory outside the checkout')
    parser.add_argument('--vercel', action='store_true', help='include the Vercel-only coach rewrite')
    args = parser.parse_args()
    previous = args.previous.resolve() if args.previous else None
    out = args.output.absolute()
    if (out.exists() or out.is_symlink() or out.resolve().is_relative_to(ROOT)
            or (previous is not None and out.resolve().is_relative_to(previous))):
        parser.error('choose a new output path outside the checkout and the input site')
    with tempfile.TemporaryDirectory(dir=out.parent) as temp:
        stage = Path(temp) / 'site'
        if previous is None:
            previous = rebuild_base(Path(temp))
        else:
            verify_base(previous)
        overlay(previous, stage, args.vercel)
        stage.rename(out)
    print(f'Built Arena conversation in {out}')


if __name__ == '__main__':
    main()

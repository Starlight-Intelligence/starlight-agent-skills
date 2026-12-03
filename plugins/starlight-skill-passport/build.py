#!/usr/bin/env python3
"""Build a deterministic skills-only plugin from the four canonical source folders."""

import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SKILLS = (
    "organize-skill-portfolio",
    "release-skill-passport",
    "qualify-marketplace-offer",
    "verify-capability-deployment",
)
SUPPORT_FOLDERS = {"scripts", "references", "examples", "tests"}
SUPPORT_TYPES = {".py", ".md", ".json", ".mjs", ".html"}


def members():
    yield "LICENSE", ROOT / "LICENSE"
    yield "plugin.json", HERE / "plugin.json"
    yield "assets/mark.svg", HERE / "assets/mark.svg"
    for name in SKILLS:
        base = ROOT / "skills" / "substrate" / name
        if base.is_symlink() or not (base / "SKILL.md").is_file():
            raise ValueError(f"Missing canonical skill {name}")
        for source in sorted(base.rglob("*")):
            relative = source.relative_to(base)
            if any(part.startswith(".") or part == "__pycache__" for part in relative.parts):
                continue
            if source.is_symlink():
                raise ValueError(f"Unexpected symlink: {relative}")
            if not source.is_file():
                continue
            if relative.as_posix() not in {"SKILL.md", "manifest.json"}:
                if relative.parts[0] not in SUPPORT_FOLDERS or source.suffix not in SUPPORT_TYPES:
                    raise ValueError(f"Review new file type or location before packaging: {name}/{relative}")
            yield f"skills/{name}/{relative.as_posix()}", source


def build(destination):
    if destination.resolve().is_relative_to(ROOT):
        raise ValueError("Choose an output path outside the repository")
    files = {name: path.read_bytes() for name, path in members()}
    with ZipFile(destination, "w") as archive:
        for name, data in sorted(files.items()):
            info = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compress_type=ZIP_DEFLATED)
    with ZipFile(destination) as archive:
        if set(archive.namelist()) != set(files) or any(archive.read(name) != data for name, data in files.items()):
            raise ValueError("The archive does not match the canonical source")
    print(f"Built and verified {len(SKILLS)} skills in {destination}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Destination .zip file outside this repository")
    build(parser.parse_args().output)

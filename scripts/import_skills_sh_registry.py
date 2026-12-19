"""Convert saved skills.sh v1 pages or curated board lists to discovery records.

Offline only. Each source carries its input digest. A listing observation date
is neither an upstream commit nor evidence of permission to use the skill.
"""
import argparse
import hashlib
import json
import re
from datetime import date
from pathlib import Path

BOARDS = ("all-time", "trending", "hot")


def convert(raw: bytes, observed_on: str):
    day = date.fromisoformat(observed_on).isoformat()
    digest = hashlib.sha256(raw).hexdigest()
    payload = json.loads(raw)
    api = isinstance(payload, dict)
    rows = payload.get("data") if api else payload
    if not isinstance(rows, list):
        raise ValueError("expected skills.sh data array or curated board list")

    records = []
    for i, row in enumerate(rows):
        if not isinstance(row, dict) or not isinstance(row.get("id"), str):
            raise ValueError(f"row {i}: missing listing id")
        parts = row["id"].split("/")
        if len(parts) != 3 or any(
            part in (".", "..") or not re.fullmatch(r"[a-zA-Z0-9._-]+", part)
            for part in parts
        ):
            raise ValueError(f"row {i}: expected owner/repository/slug")
        repo, slug = "/".join(parts[:2]), parts[2]
        if row.get("url") != "https://skills.sh/" + row["id"]:
            raise ValueError(f"row {i}: listing URL does not match id")

        if api:
            if (row.get("sourceType") != "github" or row.get("source") != repo
                    or row.get("slug") != slug):
                raise ValueError(f"row {i}: missing or inconsistent GitHub provenance")
            boards = ["v1"]
        else:
            boards = row.get("boards")
            if not isinstance(boards, list) or not boards or any(b not in BOARDS for b in boards):
                raise ValueError(f"row {i}: expected known board names")

        # Keep distinct skills in one repository. Ignore all trust and installer
        # fields, including any supplied verification, license or revision.
        for board in sorted(set(boards)):
            records.append({
                "source": f"skills.sh:{board}:sha256:{digest}",
                "kind": "skill",
                "name": slug,
                "url": f"https://skills.sh/{repo.lower()}/{slug}",
                "revision": "listing-date:" + day,
                "license": None,
            })
    return records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inputs", nargs="+", type=Path)
    parser.add_argument("--observed-on", required=True, metavar="YYYY-MM-DD")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    records = []
    for path in args.inputs:
        try:
            records.extend(convert(path.read_bytes(), args.observed_on))
        except (ValueError, OSError) as exc:
            parser.error(f"{path}: {exc}")
    result = json.dumps(records, indent=2, sort_keys=True) + "\n"
    if args.output:
        args.output.write_text(result, encoding="utf-8")
    else:
        print(result, end="")


if __name__ == "__main__":
    main()

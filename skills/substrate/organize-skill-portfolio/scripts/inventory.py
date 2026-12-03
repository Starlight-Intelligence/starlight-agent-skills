"""Inventory known descriptor paths at committed local Git revisions. Stdout is private."""
import argparse
from collections import defaultdict
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess


def descriptor_kind(path, plugin_roots):
    name = path.name
    parent = path.parent.name
    if name == "SKILL.md":
        return "skill"
    if name == "AGENTS.md":
        return "repository-instructions"
    if name == "plugin.json":
        return "plugin-candidate"
    if name == "marketplace.json" and (parent in {".claude-plugin", ".cursor-plugin"}
                                        or path.parts[-3:-1] == (".agents", "plugins")):
        return "marketplace"
    if name == ".mcp.json" or (name == "mcp.json" and (parent in {".vscode", ".cursor"} or path.parent in plugin_roots)):
        return "mcp-config"
    return None


def git(repo, *args):
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
    env.update(GIT_ALLOW_PROTOCOL="", GIT_TERMINAL_PROMPT="0", GIT_NO_REPLACE_OBJECTS="1",
               GIT_NO_LAZY_FETCH="1", GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull,
               GIT_OPTIONAL_LOCKS="0")
    result = subprocess.run(["git", "-C", str(repo), *args], env=env, capture_output=True)
    if result.returncode:
        raise ValueError("Could not read a complete local Git snapshot")
    return result.stdout


def inventory(specs):
    repositories = {}
    for spec in specs:
        alias, sep, local_path = spec.partition("=")
        if not sep or not local_path or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", alias):
            raise ValueError("Use a lowercase project alias and local checkout: alias=PATH")
        if alias in repositories:
            raise ValueError("Each project needs a unique alias")
        repositories[alias] = Path(local_path).resolve()

    sources, items = [], []
    matches = defaultdict(list)
    for alias, repo in sorted(repositories.items()):
        if Path(os.fsdecode(git(repo, "rev-parse", "--show-toplevel").rstrip(b"\n"))).resolve() != repo:
            raise ValueError(f"{alias} must point to the checkout root")
        revision = git(repo, "rev-parse", "--verify", "HEAD^{commit}").decode("ascii").strip()
        sources.append({"alias": alias, "revision": revision})
        tree = git(repo, "ls-tree", "-rz", "--full-tree", revision)
        descriptors = []
        for entry in tree.split(b"\0"):
            if not entry:
                continue
            metadata, raw_path = entry.split(b"\t", 1)
            mode, _, oid = metadata.decode("ascii").split()
            if mode not in {"100644", "100755"}:
                continue
            path = PurePosixPath(os.fsdecode(raw_path))
            descriptors.append((path, oid))
        plugin_roots = {path.parent for path, _ in descriptors if path.name == "plugin.json"}
        for path, oid in descriptors:
            kind = descriptor_kind(path, plugin_roots)
            if kind:
                location = f"{alias}:{path}"
                items.append({"source": alias, "path": str(path), "kind": kind, "git_blob": oid})
                matches[(kind, oid)].append(location)
    return {
        "visibility": "private-review",
        "sources": sources,
        "descriptors": sorted(items, key=lambda item: (item["source"], item["path"])),
        "identical_descriptors": [
            {"kind": kind, "git_blob": oid, "locations": sorted(locations)}
            for (kind, oid), locations in sorted(matches.items()) if len(locations) > 1
        ],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("checkouts", nargs="+", metavar="ALIAS=PATH")
    try:
        print(json.dumps(inventory(parser.parse_args().checkouts), sort_keys=True, indent=2))
    except (ValueError, OSError) as error:
        parser.exit(2, f"Inventory failed: {error}\n")

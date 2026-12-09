<!-- GITHUB_VISUALS_START -->
<p align="center">
  <img src="assets/github/header.svg" alt="Starlight Agent Skills - portable skills for the Starlight ecosystem." width="100%">
</p>

<details open>
<summary><strong>How this repo works</strong></summary>
<p align="center">
  <img src="assets/github/how-it-works.svg" alt="Starlight Agent Skills operating map" width="100%">
</p>
</details>

<details>
<summary><strong>Build, deploy, verify path</strong></summary>
<p align="center">
  <img src="assets/github/build-deploy-verify.svg" alt="Starlight Agent Skills build deploy verify path" width="100%">
</p>
</details>

<!-- GITHUB_VISUALS_END -->

<div align="center">

# 🛰️ Starlight Agent Skills

### Portable capability library for AI agents

> Reusable `SKILL.md` capabilities — prompts, manifests, examples, tests, and adapters —
> for Claude Code, Codex, Cursor, Gemini, OpenCode, and the Starlight Intelligence System.

![Skills](https://img.shields.io/badge/skills-52-7fffd4?style=for-the-badge&labelColor=0d1117)
![Domains](https://img.shields.io/badge/domains-8-c084fc?style=for-the-badge&labelColor=0d1117)
[![Built on SIP](https://img.shields.io/badge/Built_on-SIP-78a6ff?style=for-the-badge&labelColor=0d1117)](https://github.com/frankxai/Starlight-Intelligence-System)
[![License: MIT](https://img.shields.io/badge/license-MIT-white?style=for-the-badge&labelColor=0d1117)](https://opensource.org/licenses/MIT)
[![validate](https://github.com/frankxai/starlight-agent-skills/actions/workflows/validate.yml/badge.svg)](https://github.com/frankxai/starlight-agent-skills/actions/workflows/validate.yml)

[**🗂️ Catalog**](docs/CATALOG.md) · [**🧩 Architecture**](docs/ARCHITECTURE.md) · [**🗺️ Roadmap**](docs/ROADMAP.md)

</div>

> **SIS remembers. MCP connects. Skills execute. Engines produce.**
> This repo is the *execute* layer — a sibling to the Starlight Intelligence System, not a folder inside it.

---

## Install

```bash
npx skills add Starlight-Intelligence/starlight-agent-skills
```

Or clone and copy one skill:

```bash
git clone https://github.com/Starlight-Intelligence/starlight-agent-skills.git
cp -r starlight-agent-skills/skills/<skill-name> ~/.claude/skills/
```

Works with Claude Code, Codex, Cursor, Gemini CLI, OpenCode and any runtime that loads `SKILL.md`.

## Fleet pack

These 13 skills are the operating contract we run our own agent fleet on. They are published from
the [catalog](https://github.com/frankxai/claude-skills-library) so there is one authored copy, and
listed here because this is where the audience for them is.

| Skill | What it makes an agent do |
|---|---|
| [`agent-hygiene`](https://github.com/frankxai/claude-skills-library/tree/main/free-skills/agent-hygiene) | Check its own work against a short, fixed ruleset before saying done. |
| [`verification-loop`](https://github.com/frankxai/claude-skills-library/tree/main/absorbed/harness/verification-loop) | Run the gate that matters, not the whole suite, and report the command and exit code. |
| [`systematic-root-cause-debugging`](https://github.com/frankxai/claude-skills-library/tree/main/absorbed/harness/systematic-root-cause-debugging) | Build a failing loop before proposing a fix, and stop after two failed attempts. |
| [`technical-review-reception`](https://github.com/frankxai/claude-skills-library/tree/main/absorbed/harness/technical-review-reception) | Answer a review with a fix or a file-and-line refutation, never with agreement. |
| [`branch-landing-protocol`](https://github.com/frankxai/claude-skills-library/tree/main/absorbed/harness/branch-landing-protocol) | Land a branch without leaving a stale PR or a shared tree. |
| [`proportional-verification`](https://github.com/frankxai/claude-skills-library/tree/main/absorbed/harness/proportional-verification) | Match check depth to blast radius instead of defaulting to everything or nothing. |
| [`meta-harness-policy`](https://github.com/frankxai/claude-skills-library/tree/main/absorbed/harness/meta-harness-policy) | Keep harness rules portable across runtimes instead of encoding one vendor. |
| [`fleet-worktree-supervision`](https://github.com/frankxai/claude-skills-library/tree/main/absorbed/harness/fleet-worktree-supervision) | One writer per worktree, with a lane board that shows who owns what. |
| [`context-budget`](https://github.com/frankxai/claude-skills-library/tree/main/absorbed/harness/context-budget) | Spend the context window deliberately, with a stated cap per turn. |
| [`strategic-compact`](https://github.com/frankxai/claude-skills-library/tree/main/absorbed/harness/strategic-compact) | Compact or hand off at a boundary instead of degrading silently. |
| [`search-first`](https://github.com/frankxai/claude-skills-library/tree/main/absorbed/harness/search-first) | Look in the repo before writing code, and cite what it found. |
| [`cost-aware-llm-pipeline`](https://github.com/frankxai/claude-skills-library/tree/main/absorbed/harness/cost-aware-llm-pipeline) | Route by task class and cap loops instead of sending everything to the biggest model. |
| [`santa-method`](https://github.com/frankxai/claude-skills-library/tree/main/absorbed/harness/santa-method) | Get two independent reviewers, cap the rounds, and never sign off your own work. |

Every skill above is marked **Adapted** in the catalog's `ABSORBED.md` with its upstream source,
commit and license. The rest of this repository is **Original**.

## Start with a working example

Use the [developer showcase](docs/developer-showcase.md) to run a local support
agent, compile a portable skill with a verified file receipt, or retrieve an
editable three-shot directing recipe. It includes five skill installs and the
source, license and execution limits for each example.

Create a browser-local contribution passport, install the four skill-management workflows, or verify a downloaded edition with the [Skill Passport release guide](plugins/starlight-skill-passport/README.md).

Track a play session and turn evidence into a practice quest in [Gaming Passport](https://starlight-skill-passport.vercel.app/gaming/). The two [gaming and practice skills](plugins/starlight-skill-passport/README.md#gaming-passport) also work in a local agent.

Play the [Practice Arena](https://starlight-skill-passport.vercel.app/arena/) as a human, agent or team. Community hosts can use the [portable arena kit](plugins/starlight-skill-passport/README.md#practice-arena) to run and verify their own competition.

## What's inside

**52 skills across 8 domains**, each a self-contained, rich-portable package.
Browse the full [**Catalog**](docs/CATALOG.md).

| Domain | Skills | Examples |
|--------|:------:|----------|
| 🏛️ **studios** | 5 | `publishing-studio`, `template-studio`, `software-studio`, `media-studio`, `world-experience-studio` |
| 🧩 **substrate** | 10 | `capability-foundry`, `agentic-income`, `affiliate-audit`, `payments-mandate`, `swarm-queen-coordination`, `notion-operating-system` |
| 🌌 **cosmos** (flagship) | 7 | `apod-to-short`, `nasa-image-to-atlas-page`, `rights-check-nasa-esa` |
| 🔬 research | 3 | `arxiv-paper-to-brief`, `mission-page-to-summary`, `claim-verification` |
| 🎬 media | 5 | `social-repurposer`, `thumbnail-concept`, `caption-and-hashtag` |
| 🎓 education | 6 | `explain-like-cosmic-professor`, `simulation-lab-builder` |
| 💻 coding | 13 | `cosmic-code-lab`, `starlight-spec`, `starlight-autoplan`, `top-tier-engineering-methods` |
| ✨ brand | 3 | `starlight-voice`, `arcanea-mythic-overlay`, `frankx-authority-post` |

The **substrate** domain holds brand-neutral operating skills (income systems, affiliate
monetization, AP2 payment safety, swarm coordination) that feed the Starlight Intelligence
System directly. The creative domains ship worked `examples/` and golden `tests/`. Frontmatter,
the `Built on SIP` footer, and each `manifest.json` are cross-checked against the folder and
`SKILL.md` in CI, so the library can't silently drift.

The **studios** domain contains the five federated product verticals. They select bounded
specialists, preserve one canonical product source, compile channel packages through governed
adapters, and emit exact-revision evidence receipts. `agents/product-studio-director` routes
cross-media products to one primary studio and bounded contributing studios.

## Built on the best method packs in the open

We do not vendor three routers and hope they compose. We read them, credited them, and built
**one** method decision layer on top: [`top-tier-engineering-methods`](skills/coding/top-tier-engineering-methods).
It names a primary method per task, borrows individual practices from the others, and composes them
under one authority policy: evidence before completion, a checker who did not write the work, and
money/publication gates that fail closed. All three packs carry some review mechanism already; the
addition is the routing schema, not the invention of review.

| In their own language | What the pack is shaped around | What we take |
|---|---|---|
| **pstack** — "each principle is a *when*, not an observation" | 24 conditional rules for judgment no test enforces | Name at most three rules; subtract before adding; build the lever; prove it works |
| **Matt Pocock** — "real engineering, not vibe coding" | Grilling the whole unblocked frontier in rounds, a shared language, red-green-refactor, deepening modules | Frontier-rounds grilling before code; `GLOSSARY.md` vocabulary; feedback loops; architecture surveys |
| **Addy Osmani** — "production-grade engineering skills" | DEFINE → PLAN → BUILD → VERIFY → REVIEW → SHIP, anti-rationalizations, review personas, three-tier evals | Common Rationalizations tables, constraint bar set once, thin slices, Definition of Done |
| **Starlight** — "state management for machines and humans" | Installable artifacts, maker ≠ checker, evidence before completion, fail-closed money gates | The router, the gate, and the durable receipt |

The packs are shaped for different moments, not ranked: Pocock is sharpest at requirements,
Addy at whole-feature coverage, pstack at design judgment, Starlight at the boundary where work
becomes consequential. Stacking two active routers collides on command names and TDD philosophy;
this repo installs one router and borrows a la carte. Full map with sources and read dates:
[`references/method-map.md`](skills/coding/top-tier-engineering-methods/references/method-map.md).

## The ecosystem

| Layer | Repo | Role |
|-------|------|------|
| Substrate / memory | [`Starlight-Intelligence-System`](https://github.com/frankxai/Starlight-Intelligence-System) | Vaults, retrieval, the SIP protocol |
| **Skills** | **`starlight-agent-skills`** (this repo) | **Portable capability packs** |
| Connectors | `starlight-mcp` | External tool/data senses + hands |
| Domain engine | [`starlight-cosmos-engine`](https://github.com/frankxai/starlight-cosmos-engine) | Consumes `skills/cosmos/*` |
| Operation | [`agentic-creator-os`](https://github.com/frankxai/agentic-creator-os) | Creator productivity OS |

Why separate? SIS is the operating substrate; it shouldn't become a junk drawer for every skill
pack. Keeping skills sovereign lets any consumer pull exactly what it needs, version it
independently, and compose it under SIP attestation. See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Music & sound skills

Music and sound skills live in their home repos rather than here. Verified 2026-08-05 — each
entry describes what is in the repo on that date, not what is planned.

| Repo | What's actually there |
|------|-----------------------|
| [`vibe-os`](https://github.com/frankxai/vibe-os/tree/main/skills) | `suno-ai-mastery.md`, `suno-prompt-architect.md`, `vibe-os-master.md` — flat single-file skills |
| [`claude-skills-library`](https://github.com/frankxai/claude-skills-library/tree/main/free-skills) | `suno-ai-mastery`, `suno-prompt-architect` — OSS distribution, directory packages |
| [`Starlight-Intelligence-System`](https://github.com/frankxai/Starlight-Intelligence-System/tree/main/verticals/sound-intelligence) | `verticals/sound-intelligence/` reference vertical; 30 `/sound-*` commands |
| [`music-intelligence-systems`](https://github.com/frankxai/music-intelligence-systems) | Ecosystem hub — **README only today**. No cross-repo skills registry exists yet, so this table is the index until one does. |

## Quickstart

Pack contract: [`SKILLPACK.md`](./SKILLPACK.md) · [`skills.json`](./skills.json). Not an awesome-list.

```bash
npx skills add frankxai/starlight-agent-skills
# omit Arcanea/FrankX/income skills — see SKILLPACK.md excludes
```

```bash
# Claude Code — install one skill
cp -r skills/cosmos/apod-to-short ~/.claude/skills/apod-to-short

# Other runtimes — see adapters/
#   adapters/claude.md  codex.md  cursor.md  gemini.md  opencode.md  sis.md
```

Then, in your agent: *"Turn today's APOD into a 45-second short."* The skill auto-activates from
its `description` (and from [`skill-rules.json`](skill-rules.json) in SIS/ACOS).

### Codex plugin package

[`plugins/starlight-product-studios`](plugins/starlight-product-studios) is a validated,
skills-only Codex plugin. Its six packaged skills are deterministic projections of the five
canonical studio skills plus the Product Studio Director—never a second authoring surface.
`python3 scripts/build_product_studios_plugin.py` compiles the package, while
`python3 scripts/validate_plugin.py` rejects source drift, invented MCP/app endpoints or an
invalid plugin manifest before release.

## Skill format (rich-portable)

```
skills/<domain>/<skill-name>/
├── SKILL.md        # REQUIRED — canonical instructions + frontmatter
├── manifest.json   # machine-readable I/O + MCP-dependency contract
├── examples/       # worked input → output
└── tests/          # golden-checklist asserting the output contract
```

`SKILL.md` is the **single source of truth** — authored once, runs everywhere. Cross-runtime
guidance lives once in [`adapters/`](adapters/), never duplicated per skill. Full contract:
[`docs/SKILL_SPEC.md`](docs/SKILL_SPEC.md).

## Orchestrators

Skills are the moves; [`agents/`](agents/) holds short **reference orchestrators** that chain
them into end-to-end plays — e.g. `cosmos-content-producer` (`apod-to-short` →
`rights-check-nasa-esa` → `space-social-repurposer` → `thumbnail-concept`). CI verifies each
orchestrator only composes skills that exist.

## Develop

```bash
make check                              # validate + example↔manifest check + catalog drift + rules (what CI runs)
python3 scripts/validate_skills.py      # frontmatter + attestation + manifest↔folder↔SKILL.md
python3 scripts/validate_examples.py    # worked example output actually matches its manifest's contract
python3 scripts/generate_catalog.py     # regenerate docs/CATALOG.md
node    scripts/check-rules.mjs          # every rule/orchestrator resolves; no name collisions
python3 scripts/validate_plugin.py        # Codex plugin manifest + five-studio package integrity
python3 scripts/build_product_studios_plugin.py --check  # prove packaged skills match canon
node    scripts/port-skill.mjs <domain/skill> --target=<repo> [--dry-run]
python3 scripts/validate_release.py       # release boundary + attestation + publication safety
```

CI runs the validators on every push under least-privilege permissions (`contents: read`). The
port script is path-traversal-safe and refuses to write outside `--target` or to port an
un-attested skill. See [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`SECURITY.md`](SECURITY.md).

## Release truth

- [`CHANGELOG.md`](CHANGELOG.md) — curated library history and the `v0.2.0` queue
- [`RELEASING.md`](RELEASING.md) — two-stage release path and meaningful-update cadence
- [`docs/releases/release-ledger.json`](docs/releases/release-ledger.json) — exact Git, PR,
  attestation, and public-surface receipts
- `make release-check` — dependency-free validation of release claims

The first GitHub release is a draft candidate at the historical 26-skill
boundary. Skill frontmatter versions, repository releases, downstream ports,
and website updates remain separate approval boundaries.

## Built on SIP

Every skill carries a **Built on SIP** attestation — the protocol-level attribution that lets it
compose across the Starlight ecosystem. [`scripts/port-skill.mjs`](scripts/port-skill.mjs)
refuses to port any skill whose footer is missing. Ledger: [`ATTESTATION.md`](ATTESTATION.md).

## License

[MIT](LICENSE). Arcanea canon, where invoked inside the two mythic-overlay skills, is attributed
CC-BY-NC.

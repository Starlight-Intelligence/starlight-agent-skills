---
name: track-game-progression
description: "Use when a player, coach, streamer or game developer wants to turn a selected Skyrim PC save, opt-in Papyrus snapshot, Steam achievement response or replay segment into a private gaming passport, then choose a practice branch and review a follow-up attempt."
metadata: {"version":"0.1.0","domain":"education","tags":"games,skill-tree,skyrim,steam,coaching,replay,evidence"}
---

# Track game progression

## Purpose

Help a player answer three questions: what happened in the game, which moment deserves a closer look, and what to try on the next attempt. The player keeps the underlying file and chooses which evidence to share.

## When it fires

Use for a player-owned game record or a deliberately scoped practice session. Use `evaluate-practice-evidence` when someone wants to compare coaching, tools or agent instructions across matched attempts. Route organization-issued learning credentials to the issuer's own assessment. An in-game rank and a person's competency are separate observations.

## Inputs

Choose one player profile or character per journal. Input may be a supported save, a successful Steam Web API response saved as JSON, an opt-in Skyrim skill log, an existing Gaming Passport export, or a specific capture selected by its owner. The portable CLI uses Node 20+ and no dependencies. Its helpers live alongside the [browser entry point](references/web/index.html). No SteamID, OAuth token, password or model call is required by the importer.

## Workflow

1. Open the [Gaming Passport](https://starlight-skill-passport.vercel.app/gaming/) or run the importer below. Start with one game, one practice lane and an observable action. A player without evidence can run the built-in practice quest and import its result.
2. Choose the narrowest useful source. A supported Skyrim PC save header gives the overall character level. A Starlight-marked Papyrus log can supply named base skill values. A Steam response supplies unlocked achievement identifiers and any supplied unlock time. Xbox, PS5 and Quest captures or reports are player-supplied. See the [source and integration matrix](references/sources.md).
3. Keep the game fact as recorded. An achievement titled “Skill Master” alone does not identify the skill. A timestamp on a replay identifies a moment. Neither establishes that the account is the claimant's or that the player mastered a real-world competency.
4. For coaching, record the game, a bounded moment and one observed action. Choose a timing, positioning or coordination question, identify the feedback as a player's reflection or reported coach feedback, and write a repeatable next attempt. “Hold until the cue on three of four opportunities” can be assessed by another reviewer. “Looks elite” cannot.
5. Export a local journal. Reimporting a previously seen observation should preserve one record per source key. Keep separate characters, save branches and players in separate files. A legendary reset or alternate playthrough may legitimately lower a game skill. When an independently committed rubric and matched runs exist, evaluate those in the companion skill.

## Output contract

Return a `starlight.play.v1` envelope with `observations` and `reviews`. Preserve the source kind, value or bounded action and the evidence key. Keep coach attribution visibly reported unless a separate issuer has attested it. Share only the journal the player has inspected. It can contain their chosen links and coaching notes. Players may wrap the exported file with the existing `release-skill-passport` to bind it to a SHA-256 digest. That operation preserves the evidence boundary.

## Tools & MCP

From this skill's directory:

```sh
node scripts/import.mjs --out steam-journal.json steam examples/steam-fixture.json 4242
node scripts/import.mjs --out character.json skyrim-save SelectedSave.ess
node scripts/import.mjs --out skills.json skyrim-log SelectedPapyrusExcerpt.log
node scripts/import.mjs --out combined.json merge character.json skills.json
```

The [importer](scripts/import.mjs) reads selected local files and writes a new file or stdout. The browser imports its JSON directly. A browser can also merge a practice quest export or a previous passport. A title-specific service connector is optional for future authorized ingestion. Never put an access token in a public clip URL or exported journal.

## Quality bar

Describe the origin and limit of every claim. Validate input before merging and handle repeated imports. Preserve source uncertainty rather than converting logged hours into XP for the person. Keep raw saves, log lines, account identifiers and recorded media on the player's device. For a public stream, check the right to reuse the selected footage before posting it elsewhere. The public release supports local evidence; a label such as Xbox or PlayStation does not represent a live account connection.

## Example

Run the [worked Steam fixture](examples/example-01.md), then import its journal twice. Check that there is still one unlocked achievement and zero coaching verdicts. For a coach's handoff, give the player one concrete assignment and a criterion to look for on their next replay.

---

Built on SIP — Starlight Intelligence Protocol

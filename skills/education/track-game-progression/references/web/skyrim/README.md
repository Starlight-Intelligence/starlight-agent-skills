# Skyrim PC skill snapshots

The Gaming Passport reads named, integer base skill levels from a player-selected UTF-8 Papyrus log excerpt containing Starlight markers. It also accepts an excerpt containing just the marker lines. A normal screenshot of the game's Skills menu can instead support a manually reported milestone with no mod installation.

## Try the importer

Create a text file containing the following synthetic rows and open it with the log importer. Smithing should display 42. Archery should display 18.

```text
STARLIGHT_SKILL_V1|smithing|41
STARLIGHT_SKILL_V1|archery|18
STARLIGHT_SKILL_V1|smithing|42
```

The importer admits the 18 standard skill IDs and whole levels 1–100. Integer-valued decimal output such as `42.000000` is supported. It chooses the last matching row for each skill in the order supplied. A later save load or a Legendary reset can reduce the observed level. Choose rows for one character and play session. The result carries no account, character, timestamp, path or unrecognized log text. A plain-text row can be edited, so the record is player-supplied. A repeated observation maps to the same journal identifier. It supplies neither a practice rating nor a perk list.

Only the selected excerpt is needed. Log files can contain other mods' messages. Copy the relevant marker lines to a fresh file when a log exceeds 1 MiB or 20,000 lines. The browser processes the selection locally.

## Record a snapshot in a Skyrim Special Edition PC mod

[StarlightSkillSnapshot.psc](./StarlightSkillSnapshot.psc) is original Papyrus source for a mod author. The included importer has automated tests using synthetic log lines. The Papyrus source has yet to be compiled and exercised in the Creation Kit and the game. This release contains no installable ESP, ESL or PEX.

1. In your own Skyrim SE PC Creation Kit project, attach the quest script to your own quest and compile it against your game's Papyrus sources. The example uses base-game `Game.GetPlayer`, `Actor.GetBaseActorValue` and `Debug.Trace` calls. Connect `SnapshotSkills()` to an explicit player action in that mod, such as a dialogue option for recording the current character's skill levels.
2. For the test session, enable `bEnableLogging=1` and `bEnableTrace=1` in the active Skyrim profile's `[Papyrus]` settings. Record a snapshot after the character has loaded, then use that profile's Papyrus log under `Logs/Script`. Restore your prior logging settings after testing.
3. Compare a captured base skill with its in-game value, record again after a normal skill increase, and verify the two imports. Current buffs can affect displayed values. Validate both Archery and Speech in a real session because their internal actor-value names are `Marksman` and `Speechcraft`.

A separate `.ess` save-header import can report character level. Named skill levels in this adapter come from the explicit snapshot markers. Console title integrations and automatic tracking are outside the adapter's supported inputs.

The entry points and logging settings are described in the [Skyrim Papyrus Index for GetBaseActorValue](https://papyrus.bellcube.dev/skyrimse/script/actor/function/getbaseactorvalue/) and [Debug.Trace](https://papyrus.bellcube.dev/skyrimse/script/debug/function/trace/).

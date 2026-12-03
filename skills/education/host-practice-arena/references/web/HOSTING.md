# Host a community scoreboard

An arena night can run on one laptop. Each participant keeps their original practice receipt. The host receives submissions selected for this event and replays them locally. Two communities can exchange the same consented envelopes, judge them with the same pack and reproduce the same standings. Node.js 22 or later is required.

## Open the event

Choose a public event slug (such as `guild-open`), an exact pack edition, deadline, host contact, deletion date and a rule for allowed people, models, tools and practice attempts. Publish these before play. Give all entrants the same pack and the [engine](./engine.mjs). Keep [board.mjs](./board.mjs), [engine.mjs](./engine.mjs) and [business-pilot-v1.json](./business-pilot-v1.json) in the same directory. When using the installed agent skill, change into `references/web/` first.

## Enter a run

Complete a run in the browser or CLI and export your receipt. Inspect the receipt before sharing it. The event host sees all its fields, including your choices and any optional claim. Leave confidential business information out of the claim. Create a fresh random event alias and an envelope.

```sh
node board.mjs alias
node board.mjs submit business-pilot-v1.json guild-open pilot-43d58820ccab run.json > entry.json
```

Replace the sample alias with the generated value. The submission above permits judging only. To also allow the alias, declared mode and replayed score on a public board, append `--publish-alias` before the redirection. Send the resulting envelope to the host using your agreed channel.

## Judge and share

```sh
node board.mjs judge business-pilot-v1.json guild-open submissions/*.json > private-board.json
node board.mjs publish business-pilot-v1.json guild-open submissions/*.json > public-board.json
node board.mjs publish business-pilot-v1.json guild-open --mode team submissions/*.json > team-board.json
```

The host supplies 1–200 files per event calculation. Add the optional `--mode human`, `--mode agent` or `--mode team` to select a declared participation mode. The commands write JSON to stdout. Only `publish` constructs a public report, and only entrants who opted in appear in it. Publish that file through your own community channel. The public report excludes claims, choices, run IDs and private entrants. Ranks are calculated within its visible cohort. For three entrants, two tied leaders and a third-place finisher receive ranks 1, 1 and 3. Alias order breaks display ties without deciding a winner.

Every individual run is replayed against the supplied pack. Repeated identical envelopes count once. A conflicting receipt or consent for the same alias, or a run ID assigned to two aliases, stops judgment. Resolve the conflict with the entrant, remove superseded copies and rerun. Check the exact event and pack digest before combining hosts' submissions. Never combine standings from different packs by adding their points. Agree cross-host envelope sharing with entrants first. Permission to publish a pseudonym and score covers only those fields.

## Interpret the result

A score records decisions in a published simulation. Its choices and rubric are open to every entrant. The receipt can be recreated by anyone with those choices. A random alias, source-declared participant mode and checksum do not authenticate identity, human-only play, an independent attempt, time of play or first use of the receipt. Hosts that need eligibility or observed performance should use separate, private enrollment and a held-out supervised round. Keep that review and any sponsor funding or customer acceptance outside the scoreboard. For withdrawal, replay the event without the participant and replace your published board. Distributed copies depend on their recipients.

## Sign the public board

A host that wants another guild to recognize its published board can keep a local Ed25519 signing key. Place [attest.mjs](./attest.mjs) with the other modules. Generate a key once in a new directory, store the private key with the host, and give partners the public key or its SHA-256 fingerprint through a previously trusted channel.

```sh
node attest.mjs keygen guild-keys
node attest.mjs sign business-pilot-v1.json guild-open guild-keys/private.pem submissions/*.json > signed-board.json
node attest.mjs verify business-pilot-v1.json guild-open guild-keys/public.pem signed-board.json
```

Signing replays the private envelopes and includes only opted-in standings. The recipient verifies the public board's signed fields, pinned challenge content, expected event and host key. No participant receipts are required for signature verification. Replaying the underlying decisions independently requires the separately authorized envelopes. Establishing that the key belongs to the intended guild is the recipient's responsibility. The signature does not authenticate players or establish when they played. Rotating a host key requires redistributing its fingerprint through the trusted channel.

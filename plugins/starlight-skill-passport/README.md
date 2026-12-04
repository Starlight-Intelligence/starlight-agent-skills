# Starlight Skill Passport

Release 0.1.1 gives a creator four portable workflows. Inventory a project’s skills and plugins, record what a person and an agent contributed to a file, trace a deployment to its production revision, and assess the evidence and margin for selling an edition. The MIT-licensed archive contains the original instructions, helper programs, worked examples and tests.

[Open the passport](https://starlight-skill-passport.vercel.app/) · [Get the four skills](https://starlight-skill-passport.vercel.app/downloads/starlight-skill-passport-0.1.1.zip) · [Cloudflare mirror](https://starlight-skill-passport.frankxai.workers.dev/downloads/starlight-skill-passport-0.1.1.zip) · [SHA256SUMS](https://starlight-skill-passport.frankxai.workers.dev/downloads/SHA256SUMS)

For help launching one edition, a publisher review covers the package source and rights, installation in a target host, buyer delivery and a refund rehearsal. Describe the edition and target host in the existing intake. [Request a publisher review](https://www.frankx.ai/contact)

## Use the release

Open the browser edition and choose the file you want to release. Describe the two contributions, declare the terms and download the JSON. To privately commit to a prompt, choose its original file and keep the separate salt download. A recipient can verify the release file with the JSON alone. Checking the prompt requires its exact original bytes and the private salt.

Install all four into a selected agent using the open skills CLI. Replace `codex` with `hermes-agent` or `openclaw` for those target layouts. For a repeatable deployment, install from a local checkout pinned to the [0.1.1 source](https://github.com/Starlight-Intelligence/starlight-agent-skills/commit/afa9eb36f3da46d1c4e81522be49881e1d10a148).

```sh
npx skills add Starlight-Intelligence/starlight-agent-skills \
  --skill organize-skill-portfolio release-skill-passport verify-capability-deployment qualify-marketplace-offer \
  -a codex
```

The archive has SHA-256 `876ae5ae700b73188d37f7e6f809297ea10ae7439dcd8cce1fe329d1d12c144a`. To rebuild, run `python3 plugins/starlight-skill-passport/build.py /tmp/starlight-skill-passport.zip` at the pinned source. It checks each archived member against the four folders under `skills/substrate`. Public hosts can consume the open release directly.

On Linux, macOS or WSL, use the bundled `skills/release-skill-passport/scripts/archive.py` from the ZIP to archive a receipt on your own device. Save, list, export the exact original bytes, or delete one receipt by its SHA-256 ID. Detailed commands are in the [passport skill](../../skills/substrate/release-skill-passport/SKILL.md#optional-private-archive).

The historical [0.1.0 download](https://starlight-skill-passport.vercel.app/downloads/starlight-skill-passport-0.1.0.zip), [mirror](https://starlight-skill-passport.frankxai.workers.dev/downloads/starlight-skill-passport-0.1.0.zip) and [source](https://github.com/Starlight-Intelligence/starlight-agent-skills/commit/691a293825fb90c5c27062298070d3a665ac71b1) have SHA-256 `bf5bdfef81a7cd156389f17ccb2904a0c032c9527079a46b294017ce4254e2ff` for the ZIP.

## Verify the issuer when that matters

The passport describes contributions and license terms as declared by its creator. For a signed edition, the publisher can sign the exact receipt with an existing approved signing key. The recipient needs an independently established public key or signer policy. With OpenSSH, the `approved_signers` entry contains the trusted principal and its public key, for example `publisher ssh-ed25519 <public-key>`.

```sh
ssh-keygen -Y sign -f /path/to/publisher_signing_key -n starlight.contribution.v1 receipt.json
ssh-keygen -Y verify -f approved_signers -I publisher -n starlight.contribution.v1 -s receipt.json.sig < receipt.json
```

Keep the detached signature with the original receipt bytes. The signature identifies the key that endorsed those claims. Verify the declared distribution rights independently before listing a paid edition. A publisher who needs an independent date can also timestamp the receipt through the optional OpenTimestamps procedure in the [passport skill](../../skills/substrate/release-skill-passport/SKILL.md).

## Connect a community marketplace

Use the [skills index](https://starlight-skill-passport.vercel.app/.well-known/skills/index.json) for native skills CLI discovery and [marketplace.json](https://starlight-skill-passport.vercel.app/marketplace.json) for publisher, edition, archive mirrors and release MCP metadata. To inspect the domain before installing, run:

```sh
npx skills@1.10.0 add https://starlight-skill-passport.vercel.app --list
```

Operators can generate the same files for either host with `python3 plugins/starlight-skill-passport/export_marketplace.py /tmp/skill-store`. Choose a new output directory outside the checkout. The exporter rebuilds the pinned archive, checks its published digest, and projects each packaged skill file byte for byte. Serve the generated root and its `.well-known` directory alongside the browser assets.

Start with [discovery.json](https://starlight-skill-passport.vercel.app/discovery.json). It provides the shared receipt schema, the streaming CLI and the browser entry point. Keep private receipts and user sessions in a workspace the user controls. A public catalog can link a creator-approved receipt to the exact listed artifact and license revision. The repository mark uses the Starlight Intelligence System [identity asset](https://github.com/Starlight-Intelligence/Starlight-Intelligence-System/blob/5e1dea369ef09b07bafb743f8001dabbd5c0bf97/brand-assets/02-logos/favicon.svg).

## Gaming Passport

[Open the gaming skill tree](https://starlight-skill-passport.vercel.app/gaming/). Start with your own play evidence, choose a practice goal and keep the resulting journal on your device. You can export a journal, then use the contribution passport to fingerprint the exact export before sharing it with a coach. A player's reported observation, a locally parsed game file and a reviewed practice attempt describe different evidence.

The two companion skills are [Track Game Progression](../../skills/education/track-game-progression/SKILL.md) and [Evaluate Practice Evidence](../../skills/education/evaluate-practice-evidence/SKILL.md). The second compares an observable behavior across baseline and coached attempts. A coach or guild can use the comparison to choose the next practice session. Academy assessment and credential issuance follow their own review process.

The [Gaming Practice kit](https://starlight-skill-passport.vercel.app/gaming/downloads/starlight-gaming-practice-0.1.0.zip) contains both complete skills and the MIT license. Verify it with the [gaming edition's SHA256SUMS](https://starlight-skill-passport.vercel.app/gaming/downloads/SHA256SUMS). Run a local player's skill tree in a browser or install the same skills for an agent.

```sh
npx skills add https://starlight-skill-passport.vercel.app/gaming --list
npx skills add https://starlight-skill-passport.vercel.app/gaming --skill track-game-progression evaluate-practice-evidence -a codex
```

The same install accepts `-a hermes-agent` or `-a openclaw`. The [Signal Watch quest](https://starlight-skill-passport.vercel.app/gaming/drill/) generates a six-cue practice result that a player can export straight into their journal.

Creators, coaches and guild operators can [request a pilot through FrankX](https://www.frankx.ai/contact). Describe one game, one observable practice goal and the evidence players are willing to share. Keep account identifiers and private logs out of the inquiry.

### Rebuild the hosting projection

From the repository root, supply a directory containing the two published Skill Passport ZIPs for 0.1.0 and 0.1.1. Use a fresh output directory outside the checkout. Both archive digests are verified during the build.

```sh
python3 plugins/starlight-skill-passport/export_gaming.py /path/to/downloads /tmp/passport-site
python3 -m http.server --directory /tmp/passport-site 8080
```

The root skills index contains six packages. The index under `gaming/.well-known/skills` exposes the two education skills. `marketplace.json` carries the gaming entry point, edition, bundle URL and digest. The frozen four-skill downloads come from the release archive. The static host needs to serve nested `.well-known` paths and directory indexes.

The owning surface is Starlight Gaming Passport, using the SIS brand. The primary task is to turn a selected game observation into a reviewed practice attempt and retain the evidence on the player's device. The [design contract](https://github.com/Starlight-Intelligence/starlight-design-intelligence/blob/e25fab4c5a0dac2ea8c7b91e9397972f5af4b454/portfolio/frontier-experience-constitution.md) governs this edition. The [browser smoke test](../../skills/education/track-game-progression/tests/browser.py) exercises the journal on phone, tablet and desktop widths. The [quest smoke test](../../skills/education/track-game-progression/tests/signal_watch_browser.py) exercises the full scored run and import. Both use synthetic observations.

## Practice Arena

The [arena](https://starlight-skill-passport.vercel.app/arena/) runs the same challenge pack in a browser and a local agent. A human, an agent or a mixed team can submit decisions, see how the rubric scored them and replay a round. Hosts can publish a pack and reproduce its standings on their own infrastructure. Signed deals, deployment outcomes and investment decisions require separate evidence.

[Download the host skill and runnable site](https://starlight-skill-passport.vercel.app/arena/downloads/starlight-practice-arena-0.1.0.zip) and [check the archive digest](https://starlight-skill-passport.vercel.app/arena/downloads/SHA256SUMS). Install the same package with the native skills client.

```sh
npx skills add https://starlight-skill-passport.vercel.app/arena --skill host-practice-arena -a codex --copy
```

The install target also accepts `hermes-agent` and `openclaw`. The skill includes source, scoring rules, the local judge and an MIT license in its distribution archive. [Hosting guide](../../skills/education/host-practice-arena/references/web/HOSTING.md).

To reproduce the full public site, first build the Gaming Passport projection from commit `a570776b2bbf68b11a418f066a80c2ac6087e566` using the preceding instructions. Pass that complete site directory and a fresh output path to this edition’s exporter. It verifies all 126 base files together, preserves the three published archives and adds the arena to root navigation and discovery.

```sh
python3 plugins/starlight-skill-passport/export_arena.py /tmp/passport-site /tmp/arena-site
python3 -m http.server --directory /tmp/arena-site 8080
```

The root marketplace lists seven skills. The arena’s own index exposes its one host skill under `/arena/.well-known/skills/index.json`. Each community can also serve the skill’s `references/web/` directory on its own static host. To enable its host-kit download link, copy the published ZIP to `downloads/starlight-practice-arena-0.1.0.zip` inside that directory. The product is Practice Arena under the SIS brand. Its primary task is to complete and replay a scored run. The same portfolio [experience constitution](https://github.com/Starlight-Intelligence/starlight-design-intelligence/blob/e25fab4c5a0dac2ea8c7b91e9397972f5af4b454/portfolio/frontier-experience-constitution.md) governs the published interface.

### Arena conversation

[Open the Arena coach](https://starlight-skill-passport.vercel.app/arena/) to work through a decision with an on-device guide. The optional hosted coach sends a bounded prompt and context to Cloudflare Workers AI after consent. Download the local session or bring a concrete challenge to the [classic scored arena](https://starlight-skill-passport.vercel.app/arena/classic/). The original challenge packs, hosting guide, native installation and host kit remain at the links above.

The published host skill is pinned to edition 0.1.0. Its separate [conversation implementation](arena-conversation/) includes the local coach, browser client and opt-in Worker. A community can run the local experience from a static host. Operators enabling hosted inference should follow the [Worker deployment notes](arena-conversation/api/README.md).

From a full Git checkout, generate the complete Cloudflare-compatible static tree, or include the Vercel rewrite explicitly:

```sh
python3 plugins/starlight-skill-passport/export_conversation.py /tmp/arena-chat-site
python3 plugins/starlight-skill-passport/export_conversation.py --vercel /tmp/arena-chat-vercel
```

Supply an existing published Arena site before the output path to verify and reuse it. Both builds reproduce the four prior ZIP archives and all native skill packages. Serve the files with directory indexes and nested `.well-known` paths enabled. The Vercel-only configuration forwards `/api/arena-coach` to the Cloudflare Worker.

## Nexus Passport

The [Nexus profile and build guide](nexus/README.md) covers the dual Starlight and Arcanea identity, selected provider imports, the local swarm, and the Bellwater expedition. The existing conversation exporter includes the new route at `/nexus/`.

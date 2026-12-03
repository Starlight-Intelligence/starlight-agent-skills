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

# Starlight Skill Passport

Release 0.1.0 gives a creator four portable workflows. Inventory a project’s skills and plugins, record what a person and an agent contributed to a file, trace a deployment to its production revision, and assess the evidence and margin for selling an edition. The MIT-licensed archive contains the original instructions, helper programs, worked examples and tests.

[Open the passport](https://starlight-skill-passport.vercel.app/) · [Download 0.1.0](https://starlight-skill-passport.vercel.app/downloads/starlight-skill-passport-0.1.0.zip) · [Cloudflare mirror](https://starlight-skill-passport.frankxai.workers.dev/downloads/starlight-skill-passport-0.1.0.zip) · [SHA256SUMS](https://starlight-skill-passport.frankxai.workers.dev/downloads/SHA256SUMS)

## Use the release

Open the browser edition and choose the file you want to release. Describe the two contributions, declare the terms and download the JSON. To privately commit to a prompt, choose its original file and keep the separate salt download. A recipient can verify the release file with the JSON alone. Checking the prompt requires its exact original bytes and the private salt.

Install all four into a selected agent using the open skills CLI. Replace `codex` with `hermes-agent` or `openclaw` for those target layouts. For a repeatable deployment, install from a local checkout pinned to the [0.1.0 source](https://github.com/Starlight-Intelligence/starlight-agent-skills/commit/691a293825fb90c5c27062298070d3a665ac71b1).

```sh
npx skills add Starlight-Intelligence/starlight-agent-skills \
  --skill organize-skill-portfolio release-skill-passport verify-capability-deployment qualify-marketplace-offer \
  -a codex
```

The archive has SHA-256 `bf5bdfef81a7cd156389f17ccb2904a0c032c9527079a46b294017ce4254e2ff`. To rebuild, run `python3 plugins/starlight-skill-passport/build.py /tmp/starlight-skill-passport.zip` at the pinned source. It checks each archived member against the four folders under `skills/substrate`. The private ChatGPT installation is a distribution of that archive. Public hosts can consume the open release directly.

## Verify the issuer when that matters

The passport describes contributions and license terms as declared by its creator. For a signed edition, the publisher can sign the exact receipt with an existing approved signing key. The recipient needs an independently established public key or signer policy. With OpenSSH, the `approved_signers` entry contains the trusted principal and its public key, for example `publisher ssh-ed25519 <public-key>`.

```sh
ssh-keygen -Y sign -f /path/to/publisher_signing_key -n starlight.contribution.v1 receipt.json
ssh-keygen -Y verify -f approved_signers -I publisher -n starlight.contribution.v1 -s receipt.json.sig < receipt.json
```

Keep the detached signature with the original receipt bytes. The signature identifies the key that endorsed those claims. Verify the declared distribution rights independently before listing a paid edition. A publisher who needs an independent date can also timestamp the receipt through the optional OpenTimestamps procedure in the [passport skill](../../skills/substrate/release-skill-passport/SKILL.md).

## Connect a community marketplace

Start with [discovery.json](https://starlight-skill-passport.vercel.app/discovery.json). It provides the shared receipt schema, the streaming CLI and the browser entry point. Keep private receipts and user sessions in a workspace the user controls. A public catalog can link a creator-approved receipt to the exact listed artifact and license revision. The repository mark uses the Starlight Intelligence System [identity asset](https://github.com/Starlight-Intelligence/Starlight-Intelligence-System/blob/5e1dea369ef09b07bafb743f8001dabbd5c0bf97/brand-assets/02-logos/favicon.svg).

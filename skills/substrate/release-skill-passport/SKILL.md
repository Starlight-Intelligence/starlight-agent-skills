---
name: release-skill-passport
description: "Record which parts of a released artifact a human and an agent made. Use when a creator wants a contribution passport, a private prompt commitment, or an independent check against the original file."
metadata: {"version":"0.1.1","domain":"substrate","tags":"passport,provenance,agents,sha256,prompt,release"}
---

# Release a contribution passport

## Purpose

Give a recipient a portable record of an exact artifact and the contributor's account of how it was made. A new revision of the artifact gets a new receipt. The creator chooses what attribution to share.

## When it fires

Use for original work, a skill archive, a plugin build, media or an agent-assisted handoff. For catalog reconciliation use `organize-skill-portfolio`. For selling the edition use `qualify-marketplace-offer`.

## Inputs

One artifact file, a creator display name or pseudonym, an agent name (include model or version when known), separate descriptions of human work and agent work, and the creator's license declaration. For human-only work record `none` for both agent fields. Use `undetermined` when rights are unresolved. Record the decision to sell separately. Keep client identities, credentials, proprietary prompt text and source paths out of attribution fields.

## Workflow

1. Select exact bytes. Package a multi-file work once, retain that archive, and use its digest throughout. A rebuilt ZIP may have a different digest even with the same content.
2. Assemble the record with the bundled [Python CLI](scripts/passport.py). It uses the standard library. Example from this skill's directory:

   ```sh
   python3 scripts/passport.py create artwork.png --out artwork.receipt.json \
     --creator 'Studio Alder' --agent 'Layout assistant v2' \
     --human-contribution 'Drew the original character and selected the final crop.' \
     --agent-contribution 'Proposed three placement options from a studio sketch.' \
     --license 'All rights reserved'
   python3 scripts/passport.py verify artwork.png artwork.receipt.json
   ```

3. When the creator wants to be able to demonstrate their prompt later, add `--prompt prompt.txt --salt-file private.salt` to **create**. Keep the original prompt bytes and the new salt private. Pass the same two options to **verify** for a local comparison. A fresh random salt makes the same prompt produce a different commitment each time. UTF-8 text, line endings and trailing newlines affect the digest.
4. Review the receipt with the creator before sharing it. Distribute the artifact and the receipt together when authorized. An optional detached signature or release attestation can separately bind the receipt bytes to an issuer. Opt-in Bitcoin timestamping can later attest existence of the receipt bytes by a time: preserve the original receipt, its `.ots` proof and the independent verification result. With the [OpenTimestamps client](https://opentimestamps.org/), `ots stamp artwork.receipt.json` submits a commitment to public calendars. Later run `ots upgrade artwork.receipt.json.ots` and `ots verify artwork.receipt.json.ots`. Pending calendar responses are not confirmed Bitcoin attestations. Stamping is an explicit creator action.

## Output contract

Use the [machine-readable schema](references/contribution-v1.schema.json). Return JSON with `schema` equal to `starlight.contribution.v1`, `artifact_sha256` equal to the lowercase SHA-256 of the artifact bytes, and `creator`, `agent`, `human_contribution`, `agent_contribution`, `license`. Each label is 1–200 Unicode code points and each contribution description is 1–1000. Trim surrounding whitespace and omit control characters. `prompt_commitment` is optional. Compute it as SHA-256 of the ASCII lowercase hex representation of 32 random salt bytes, one LF byte, then the exact prompt bytes. Only the digest goes in the receipt. Keep signatures, storage IDs, timestamps and private verification material in separate files.

## Tools & MCP

The [browser edition](https://starlight-skill-passport.vercel.app/) runs the same receipt contract locally after loading its static assets. Its [discovery document](https://starlight-skill-passport.vercel.app/discovery.json) links the schema and streaming CLI. CLI creation and verification run offline. Verification reports `artifact: matched` and `prompt: absent|unverified|matched`. A mismatch, malformed input or extra field fails with nonzero exit. When a host installs just `SKILL.md`, retrieve the linked script from the same reviewed revision. No wallet, hosted model, connector session or upload is required for this operation.

### Optional private archive

Use the [offline archive](scripts/archive.py) to keep a personal collection of receipts on Linux, macOS or WSL. It creates an owner-private SQLite database under `~/.starlight-passports`. To keep a project's receipts separate, pass `--archive-dir /path/to/private-directory` before the command. Choose a directory on local storage under your control. An existing directory must allow access only to its owner. No account or network connection is required.

```sh
python3 scripts/archive.py save artwork.receipt.json
python3 scripts/archive.py list --limit 20
python3 scripts/archive.py list --limit 20 --after LAST_RECEIPT_ID
python3 scripts/archive.py export RECEIPT_ID --out restored.json
python3 scripts/archive.py delete RECEIPT_ID
```

The ID is SHA-256 of the exact receipt bytes. Saving the same bytes again returns the same ID. Whitespace changes produce a distinct edition. Export preserves the original bytes for detached signatures and creates a new private file. Listing returns IDs and artifact digests in ascending order; use `next_after` when present to continue. Deletion removes the selected archive entry. Backups, original files and exported copies have independent lifetimes. The archive accepts only validated passport JSON. Keep prompts, salts and signatures in separate files.

## Quality bar

A byte match establishes file integrity. Credit and license descriptions are self-declarations. Editing them can leave the artifact digest intact. Attribute an identity, independent signature, rights verification, publication or timestamp only to the evidence actually provided. Public receipts never contain salts or raw prompts. For an unverifiable source, report the missing evidence and preserve the claimant's wording as a declaration.

## Example

The [worked example](examples/example-01.md) uses three known bytes so the recipient can reproduce the digest on any host. [Contract tests](tests/test_passport.py) exercise file tampering, private prompt comparison and malformed imports.

---

Built on SIP — Starlight Intelligence Protocol

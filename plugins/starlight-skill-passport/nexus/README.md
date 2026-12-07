# Nexus Passport

Open the Bellwater Field Journal on the existing Skill Passport host. Choose **Play Bellwater** to enter the tidal lock, or **Open my passport** for the two identity views, artifact shelf, swarm and discipline-specific mastery. The journal offers an optional offline download. The game plays entirely on the device and field sounds require an explicit tap. The initial profile is Frank’s local showcase. The Products Queen and its member roles come from the existing [agent stack](https://github.com/frankxai/agentic-ops/blob/aae2dbd6040769264409158e4ce2c46ded4391e9/docs/AGENT-STACK.md). Editing this device’s copy grants no authority over those agents.

From the repository root:

```sh
python3 plugins/starlight-skill-passport/export_conversation.py /tmp/passport-with-nexus
python3 -m http.server --directory /tmp/passport-with-nexus --bind 127.0.0.1 8388
# Open http://127.0.0.1:8388/nexus/
node --test plugins/starlight-skill-passport/nexus/tests/*.test.*
BASE_URL=http://127.0.0.1:8388/nexus/ python3 plugins/starlight-skill-passport/nexus/tests/browser_nexus.py
```

## Sounding Room preview

The field passport opens at `/nexus/reforged/` and the expedition at `/nexus/reforged/expedition/`. Both share the existing device-scoped passport origin. An isolated preview starts with its own browser storage. The original passport still supports imports, exports and institutional receipt verification.

See the [reference and runtime review](review/reference-research.md) for the design contracts and alternatives.

## Ownership and progression

An actor, a representation and a provider account have separate identifiers. A personal inventory references the provider’s original artifact. It can hold an entry with unspecified rights. The source’s access controls still apply when the holder opens it. Public references support discovery. Distribution and commercial use require their own grant. The [hosting note](hosting.md) covers the cost and deployment decision. The [provider guide](providers.md) defines input, redaction and replay handling.

| System | Authority | What crosses the boundary |
| --- | --- | --- |
| Gaming Passport / Skills OS | The released skills, Steam parser, portable editions and their four historical digests | The existing projection adds Nexus navigation and its static files after historical verification. Gaming observations retain their original trust level. |
| Arcanea | The field expedition, its rule set, design and canon status | Replay of legal actions for one specific edition can award local gaming XP. Guild progression is scoped to this profile. |
| GenCreator | Creator identity, source and rights records, reviews | Only explicitly selected metadata should be retained. Original content, provider grants and publication consent stay with their owners. |
| Intelligence Kernel | Verifier keys, acceptance contracts, policies and artifact binding | The passport reads accepted Ed25519 receipts. The host must separately bind the actor, task, domain, artifact, target, contract, evaluator and policy to the trusted key. The example ships with an empty institutional trust registry. |
| Memory / Atlas | Tenant-local memory and privacy-filtered read projections | User-selected metadata can leave the browser only on request. Memory ingestion requires an authenticated tenant. Atlas trust remains absent until an approved attestation exists. |
| Observatory | Aggregate session and token evidence | An operator’s local report may contribute a dated, correctly scoped aggregate. Browser activity by itself supplies neither paid conversion nor unique human or agent adoption. |

Each domain owns its progression rules and prerequisites. Reimporting a GitHub commit never awards engineering XP. Completing Bellwater cannot issue an Academy credential. The Kernel receipt verifier rejects external file manifests that require file-by-file review in the Kernel. Host trust policy must be installed out of band. Never take a public key or contract from the file being assessed. Removing a grant stops new admissions; any signed professional record must be reverified at the point of reliance.

## Data and release

The pilot keeps private records on the device. It has no sign-in or cross-device sync. Browser storage is not tamper-resistant. Treat a local download as a user-held record and replay or verify its underlying evidence before awarding anything in another product. [Integration authorities and visual provenance](source-continuity.md) · [Original illustration record](art-provenance.json) · [Release evidence](evidence.md)

Existing [Skill Passport repository](https://github.com/Starlight-Intelligence/starlight-agent-skills), [capability source](https://github.com/frankxai/skills), [engineering receipt format](https://github.com/Starlight-Intelligence/starlight-kernel/blob/b95b974e5d4891c82849d57531185441d0c29bf2/src/receipt.mjs), [Memory authority](https://github.com/Starlight-Intelligence/starlight-memory/blob/5f10c751c2ef5b49253aa2b29874361d6813cc22/src/types.ts), [Atlas](https://github.com/Starlight-Intelligence/starlight-atlas), [Observatory projection](https://github.com/frankxai/starlight-observatory/blob/87f1bf087b6430bc1093a9d24a72fd6af4d72ddd/src/summary.js).

### Credits and terms

The repository's software license applies to the new passport code. Arcanea's existing narrative, artwork and marks retain their original terms. The Bellwater scenario is a creator proposal. This build grants no right to sell the illustration, music or other referenced media. See the [Arcanea field edition](https://github.com/Arcanea-Labs/arcanea-ai-app/pull/813) and the [source records](source-continuity.md).

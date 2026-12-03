---
name: qualify-marketplace-offer
description: "Use when a publisher wants to sell a skill, plugin or agent pack, qualify Stripe checkout and fulfillment, assess the margin on an edition, or admit a third-party seller. Returns an exact-edition commerce assessment and the next missing buyer or seller receipt."
metadata: {"version":"0.1.0","domain":"substrate","tags":"marketplace,skills,stripe,entitlements,unit-economics"}
---

# Qualify a marketplace offer

## Purpose

Give a publisher a reproducible answer to “can a buyer pay for this edition, receive the promised work, and obtain a refund?” Calculate what one paid sale contributes at the proposed price.

## When it fires

Use for first-party paid downloads, hosted agent subscriptions and multi-seller skill listings. Use `capability-foundry` for drafts and `release-skill-passport` for package identity and contribution records. A free install needs no payment review.

## Inputs

Collect the canonical product and edition, seller model (first-party or third-party), proposed billing interval and currency, rights revision, merchant environment, provider price, artifact digest or signed service scope, and evidence index. Read only the required merchant metadata. Keep prompts, customer details, full provider events and private download URLs in their owning systems.

## Workflow

1. Follow the package passport back to its exact source and shipped artifact. Check who granted the seller rights to distribute this edition on this channel, what the buyer receives, and who owns fulfillment, support and refunds. Mark prices from proposals separately from prices retrieved under the intended merchant.
2. Trace the buyer journey from catalog through hosted checkout to a usable deliverable. Check the authenticated merchant, mode, active product, price, amount and currency against the listing. Record absent or conflicting evidence. A public redirect or active price is insufficient to grant an entitlement.
3. For the Starlight estate, use its existing [edition evidence contract](https://github.com/frankxai/agentic-ops/blob/0ab1734735e48fa812224f480145841f17ba62ab/docs/commerce/edition-evidence.md). In that repository run `python3 scripts/commercial_readiness.py SNAPSHOT.json --as-of YYYY-MM-DD` on a reviewed v2 packet. Preserve its verdict, revision and environment. Other publishers can attach evidence under the same contract. Collect receipts with the edition digest at observation time. Verify their originals independently before relying on them.
4. In the provider sandbox, require evidence from one linked buyer/order lifecycle. Verify the signed event against the raw body, validate the paid state and line items server-side, exercise delayed payment and duplicate delivery, and confirm a single durable entitlement. Fetch the identified private artifact as its buyer and verify the digest. Try another buyer, a delivery retry, refund/revocation, and a replay after refund. For subscriptions, also test renewal, cancellation and expiry against the seller's terms. Record each outcome in its actual environment.
5. For a multi-seller offer, verify the connected seller identity and onboarding/capabilities needed by the chosen charge model. Follow a test transaction through fee allocation, seller balance, refund and transfer reversal where applicable. Confirm the named parties for tax, dispute losses, refunds and support. First-party checkout does not exercise this branch.
6. Calculate contribution on one paid billing unit in one currency. Use after-tax proceeds before the listed deductions, actual processing fees, publisher payout, delivery/model usage, support and expected refund cost. Label projected inputs. Set a common accounting period for fixed costs and units. Run the bundled calculator against the [example input](examples/unit-economics.json) or an operator-supplied equivalent. Positive contribution supplies a break-even threshold; claims of profit require observed sales and period costs.
7. Return `blocked` for absent, conflicting or failing required proof. Use `sandbox_verified` when the complete edition passed the provider rehearsal. Use `live_verified` only for an independently evidenced production transaction, buyer delivery, and complete required lifecycle for that edition and seller model. Keep sandbox, fixture and production evidence distinct. Record commercial viability separately from fulfillment. Qualification is read-only. Route any request to move money to the existing `payments-mandate` owner.

## Output contract

Return the edition identity, mode, seller model, verification status, redacted receipt references, missing checks, contribution result or null, assumptions, and the next accountable owner and action. A blocked technical result can have positive projected contribution. An observed functioning checkout can have negative unit economics.

## Tools & MCP

- Use GitHub for the immutable release, rights and independent test evidence. Read the merchant through its native connector. Inspect Vercel/Cloudflare deployment revisions and owner-scoped Supabase entitlement receipts when they actually host the buyer path.
- Follow current [Stripe fulfillment](https://docs.stripe.com/checkout/fulfillment) and [Connect marketplace](https://docs.stripe.com/connect/marketplace) guidance for the selected configuration. Use equivalent provider receipts when another processor handles the edition.
- From this skill directory: `python3 scripts/contribution.py examples/unit-economics.json`. Python 3 uses local JSON and integer minor units only. Without Python, subtract total variable costs from net receipts and divide fixed costs by positive contribution, rounding units up.

## Quality bar

Reject a substituted merchant, mode, license, price, artifact or unsupported seller capability. Record evidence access failures as missing. A fixture stays a fixture. Verify rights at source and keep a documented contribution separate from independent evidence of ownership. Redact buyer identities and private evidence references before sharing.

## Example

An author proposes a pack for a third-party catalog. A sandbox buyer obtained the expected archive, but replay and connected-seller evidence are missing. Hand the seller two reproducible checks and the modeled sales volume needed to cover operating costs. See the [worked assessment](examples/example-01.md).

---

Built on SIP — Starlight Intelligence Protocol
Vertical: starlight-agent-skills · portable capability layer

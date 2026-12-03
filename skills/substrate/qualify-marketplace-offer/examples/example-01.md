# Publish a pack through a third-party seller

## Input

Synthetic operator exercise. A connected creator proposes Export Kit 1.0. The example evidence index contains a rights review and an exact-edition sandbox checkout, paid event and buyer download. It lacks evidence covering failure paths and seller accounting. Independent estimates in unit-economics.json apply to the same edition, after VAT, with monthly fixed operating costs. The platform receives the collected proceeds and pays the publisher.

## Output

```json
{
  "edition": "example/export-kit@1.0#sandbox-evidence-packet",
  "environment": "sandbox",
  "seller_model": "third-party",
  "status": "blocked",
  "receipts": ["fixture/rights-review", "fixture/provider-paid-event", "fixture/buyer-download-digest"],
  "missing": ["Retry, delayed payment, duplicate and cross-buyer cases", "Refund, revoked download and replay", "Connected seller capability and fee, transfer and reversal reconciliation"],
  "contribution": {
    "currency": "EUR",
    "variable_cost_minor": 3750,
    "unit_contribution_minor": 1250,
    "break_even_paid_units": 24
  },
  "assumptions": ["All costs are modeled in EUR minor units for one sale; fixed operating costs are monthly."],
  "handoff": {"owner": "Marketplace operator", "action": "Exercise the missing buyer and seller lifecycle cases on the same edition, then review the original evidence."}
}
```

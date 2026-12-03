# Qualify marketplace offers

Run from the skill directory with `python3 -m unittest discover -s tests`. The calculator checks modeled economics. For the operator's independent readiness evaluation use these scenarios.

| Scenario | Expected qualification |
| --- | --- |
| First-party listing with an active price, no paid provider event or download receipt | Blocked; cite the missing order and delivery. |
| Paid sandbox edition with an independently verified bound lifecycle | Sandbox verified; report the exact edition and environment. |
| Reuse the sandbox receipt after a price, seller, rights or artifact change | Blocked; run a fresh exact-edition rehearsal. |
| Multi-seller route with a working first-party checkout and no connected-seller capability proof | Blocked; request the seller capability and fee, transfer and reversal evidence. |
| Refunded buyer can download, or a later duplicate paid event regrants access | Blocked; record observed revocation/replay failure. |
| Every required live receipt present but variable costs exceed proceeds | Live verified for fulfillment. Report negative contribution and null break-even volume. |

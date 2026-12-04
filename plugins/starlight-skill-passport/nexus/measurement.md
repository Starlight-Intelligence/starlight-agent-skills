# Passport measurements

The profile’s **Export measurements** action downloads a local aggregate. It reads the same accepted outcomes, artifact references and exposure events as the passport. Nothing is transmitted.

| Measure | Evidence and interpretation |
| --- | --- |
| Profile exposure | Number of retained `profile_opened` events on this device. Reloads and browser tests can increase this count. |
| Adoption | Independent human and agent adoption remain unknown. Establish adoption with distinct, consenting production actors who complete a first accepted outcome. Label staff, QA and automated acceptance separately. |
| Accepted outcomes | Unique achievement receipts grouped by domain and evidence. Gaming requires a legal local replay. Engineering, education and creation require the trusted verification path. |
| Creative quality | Count of independently accepted creative receipts in the local ledger. A creative-quality score needs an actual rubric and review record. |
| Artifacts | Current distinct references at their strongest available evidence grade. Removing a reference reduces the count. |
| Performance | Single navigation’s DOM-ready and load timings in milliseconds. The browser may withhold either value. Production percentiles require a sampled production cohort. |
| Model expenditure | Unavailable. Observatory token consumption spans its supplied window. Billing requires aligned provider statements and a dedicated project or defensible allocation to Nexus. |
| Commercial conversion | Unavailable. Computing it requires Nexus product attribution, deduplicated settled purchases, a matching eligible audience and time window. |

The export excludes identities, URLs, prompts, artwork, traces, individual event times and source names. It retains the window of any supplied Observatory aggregate. No external analytics endpoint or billing account is configured.

```js
await passport.ready;
const aggregate = NexusMeasurement.report(passport);
const withObservatory = NexusMeasurement.report(passport, {observatory: localSummary});
await NexusMeasurement.download(passport, {observatory: localSummary});
```

`localSummary` is an optional locally supplied `observatory.summary.v1` aggregate produced by the existing Observatory. The bridge keeps session, human-prompt and token counts separate from Nexus metrics. It withholds demo totals and totals with missing, stale, expired or degraded source coverage. The reporting window survives projection, with source and harness identifiers omitted. [Canonical projection](https://github.com/frankxai/starlight-observatory/blob/87f1bf087b6430bc1093a9d24a72fd6af4d72ddd/src/summary.js)

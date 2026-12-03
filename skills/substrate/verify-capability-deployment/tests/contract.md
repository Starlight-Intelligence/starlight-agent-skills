# Acceptance cases

| Observation | Expected finding |
| --- | --- |
| Exact release artifact matches its GitHub attestation; no deployment metadata | Confirm build provenance. Leave production execution unverified. |
| A Vercel production alias returns a login form where a public manifest was expected | Anonymous installation contradicted, even with HTTP 200. |
| Cloudflare shows 20% of traffic on a new version, and a request has the new marker | Confirm that version is serving and report the 20% rollout. |
| Correct Supabase function metadata; anonymous request receives expected 401 | Confirm deployment metadata and the anonymous boundary. Private execution remains unverified. |
| Composio lists the toolkit but the selected connection has expired | Record catalog visibility. Connected action remains unverified. |
| Endpoint sends a redirect to another origin with tokens in the query | Stop before following. Redact the query. |

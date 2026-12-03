# Protected release and working preview

## Input

In this fixture a browser can read the skill on the preview host. The public production route redirects to the same host's sign-in page. The operator has no test tenant or provider account access.

## Output

```json
{
  "capability": "Install field-note from its public skill document",
  "environment": "production",
  "revision": "unknown",
  "observed_at": "2026-12-01T12:00:00Z",
  "claims": [
    {"statement": "The preview serves the field-note skill to anonymous readers.", "verdict": "verified", "evidence": ["Fixture preview returned 200 text/markdown with frontmatter name field-note."], "limitation": "Preview only."},
    {"statement": "Anonymous clients can install from the production URL.", "verdict": "contradicted", "evidence": ["Fixture production redirected to a sign-in page returning 200 text/html."], "limitation": "Result scoped to the anonymous client."},
    {"statement": "An authenticated tenant can install the production release.", "verdict": "unverified", "evidence": [], "limitation": "An authorized test tenant and production revision are unavailable."}
  ],
  "next_check": "Use the intended synthetic tenant and compare the production document to the released file."
}
```

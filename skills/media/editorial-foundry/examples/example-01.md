# Example — editorial-foundry

## Input

Eight-page research report, "How reliably do AI agents finish the job?", for technical owners who approve agent deployments. System: `starlight-research-institute`. Twenty-one claims from eighteen sources, each checked by a second reader.

## Output

```json
{
  "outputs": [
    "agent-reliability-intelligence-report.pdf",
    "edition.html",
    "agent-reliability-intelligence-report.docx"
  ],
  "receipt": {
    "schema": "starlight.foundry_receipt.v1",
    "gates": { "errors": 0, "warnings": 0 },
    "pdf_pages": 8,
    "docx_rendered_pages": 8,
    "claims_used": 21,
    "independent_review": "same-provider gap recorded"
  },
  "pages_inspected": 8,
  "gaps": ["Reviewers were on the maker's provider; no different-provider reviewer was available."]
}
```

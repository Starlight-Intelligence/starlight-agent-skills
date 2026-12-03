# Example — A private customer fork

## Input

A studio asks which of two copies it should maintain. Its synthetic fixture contains byte-identical SKILL.md descriptors, different helper scripts, and one private customer patch. The studio maintains the original. Its customer permitted an internal inventory. The Hermes runtime was unavailable.

## Output

```json
{
  "coverage": {"sources": ["studio", "customer"], "visibility": "private-review", "gaps": ["Hermes host verification"]},
  "inventory": [
    {"source": "studio", "kind": "skill", "evidence": "Fixture source tree and maintainer record agree."},
    {"source": "customer", "kind": "skill", "evidence": "The descriptor matches the studio copy. The helper tree differs."}
  ],
  "decisions": [
    {"source": "studio", "relationship": "canonical", "reason": "The maintainer confirms that reusable changes originate here."},
    {"source": "customer", "relationship": "fork", "reason": "A customer-specific helper implements a separate behavior."}
  ],
  "review_queue": [
    {"owner": "studio maintainer", "acceptance_check": "Run the edition on the named Hermes host before claiming compatibility."},
    {"owner": "customer maintainer", "acceptance_check": "Review scoped contribution attribution before any public projection.", "approved_public_fields": []}
  ]
}
```

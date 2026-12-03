# Three-byte release

## Input

The exact artifact bytes are the UTF-8 text `abc`, without a newline. A creator selected these bytes as a public test vector and the agent prepared its receipt. The prompt was omitted.

## Output

```json
{
  "schema": "starlight.contribution.v1",
  "artifact_sha256": "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  "creator": "Example Studio",
  "agent": "Release assistant",
  "human_contribution": "Selected the three test bytes.",
  "agent_contribution": "Prepared the release receipt.",
  "license": "undetermined"
}
```

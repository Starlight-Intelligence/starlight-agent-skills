---
name: mcp-app-run-intake
description: "Turn a ChatGPT MCP-app connector run into local evidence and triaged, falsifiable findings. Use when a link of the form chatgpt.com/mcp-app/... is shared, when someone asks how to use or download a run's findings, or when an exported run JSON lands in scratch. Covers the auth-wall check, export routes, parsing, and evidence-backed bucketing."
metadata: {"version":"0.1.0","domain":"substrate","tags":"mcp-app,connector,run-export,findings,intake,evidence","author":"opencode","created":"2026-12-10","reviewState":"draft"}
---

# MCP App Run Intake

> A connector run URL is a shell, not the data. Get the bytes, then make claims.

## When it fires

- A `chatgpt.com/mcp-app/<connector>/<app>#/runs/<run-id>` link arrives.
- "How do we use all these findings", "do we need to download the output", "how can you read this".
- A JSON, CSV or PDF export of a connector run appears in `starlight/scratch`.

## The one fact that decides the approach

The URL is auth-walled. Fetching it anonymously returns the app shell (framework HTML,
several hundred KB, zero occurrences of the run id). Run data loads client-side under the
operator's signed-in session. Never treat the shell as findings, and never infer finding
content from the connector name.

## Workflow

1. **Prove the wall.** Fetch the URL once and count occurrences of the run id and of
   `finding` in the body. Report the byte count and the counts. If the run id is present,
   skip to step 3; the payload may be server-rendered in a newer app version.
   ✓ Check: an explicit number, not "it probably needs a login".
2. **Prepare the drop.** Create `starlight/scratch/<connector>/` if absent. Ask for the
   export by naming three routes, cheapest first: the app's export/download control; the
   DevTools Network response for the `runs` request (Copy response); Print to PDF of the
   run view. Name the file with the full run id so the artifact stays traceable.
   ✓ Check: a concrete path exists and the operator was told exactly where to put it.
3. **Check the search before claiming it is new.** Search the estate for the run id and
   connector name under `starlight/` with bounded, explicit paths. A prior export or
   review may already exist. Never recursively search the home directory or drive root.
   ✓ Check: one search command with its match count.
4. **Parse, do not skim.** Read the file. Print its shape (top-level keys, record count,
   the first full record). If the shape is unusual, show that record before drawing any
   conclusion from the rest.
   ✓ Check: a measured record count and the first record quoted.
5. **Bucket every item.** Act now (reversible, in-repo), stage for Frank (auth, billing,
   schema, env, permissions, DNS, secrets, external sends), supersedes an earlier
   decision, record only. Each row carries the file or policy it touches plus one
   acceptance check.
   ✓ Check: every item appears exactly once, with a reason.
6. **Supersession needs a SHA, not a resemblance.** A finding supersedes a decision only
   when a merge event, head SHA, or dated policy revision proves it. A similar filename,
   a neighbouring PR number, or a second review of the same page is not supersession.
   Record which decision is contradicted; if the operator has not named one, say so.
7. **Verify with a different actor.** Anything consequential gets a refuting pass by an
   agent that saw only the artifact. The maker does not sign off its own triage.

## Guardrails

- Nothing is deleted, rewritten, merged, pushed or published on the strength of findings
  that have not been read as local text.
- No credential values in the intake file or in chat. Env var names only.
- If the export never lands, say what is blocked and what it costs, and stop. Do not
  fabricate findings to keep the run moving.

## Receipt

Report: source path, byte size, record count, bucket counts, and the one decision
still needed from Frank. Commits and dispatches are not proof that the intake happened.

---

Built on SIP - Starlight Intelligence Protocol
Substrate: starlightintelligence.org/protocol v1.1.0
Layers used: [file-contract, attestation, sovereignty]
Vertical: starlight-agent-skills - portable capability layer

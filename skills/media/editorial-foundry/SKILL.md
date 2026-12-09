---
name: editorial-foundry
description: "Produce a finished, editable briefing, research report or executive deck (PDF, PPTX, DOCX, responsive HTML) from one source spec with claim-level citations, deterministic charts and diagrams, and one of six publication systems. Use when asked for an executive brief, research report, board or investor deck, or academy handout that must render cleanly, cite its sources and be editable."
metadata: {"version":"0.1.0","domain":"media","tags":"publishing,report,deck,brief,pdf,pptx,docx,citations,editorial"}
---

# Editorial Foundry

> One source spec in; PDF, PPTX, DOCX and HTML out; every claim cited and every page rendered.

## Purpose

Documents and decks fail in three ways: a number nobody can trace, a layout a model drew badly, and a file nobody can edit. This skill routes the work to the shared Editorial Foundry engine, where the model writes a spec and a deterministic renderer draws every page, chart and diagram from brand tokens.

This skill is a pointer. The canonical skill, engine, spec schema, six system definitions and release gate live in `starlight-design-intelligence` under `skills/editorial-foundry/`, `evals/editorial-foundry-gate.md` and `examples/editorial-foundry/`. Install that repository's skill alongside this one and pin its revision. Where the two differ, the design repository wins.

## When it fires

- Keyword triggers: `executive brief`, `research report`, `executive deck`, `board deck`, `investor deck`, `academy handout`, `publication spec`
- Command triggers: `/editorial-foundry`

## Inputs

- Audience, the decision the reader makes, the decision owner and the one next step.
- A publication system: `starlight-private-office`, `starlight-research-institute`, `starlight-intelligence-systems`, `starlight-academy`, `frankx-editorial` or `arcanea-publishing`.
- Sources the agent has read. A source it cannot read is not cited.
- Approved imagery from the Atelier asset registry, if any.

## Workflow

1. Write the brief and the evidence: sources, claims with verbatim quotes and locators, datasets with a quote that contains every value.
2. Have a second reader check every claim against its source. Apply its corrections.
3. Write the narrative arc and the pages in the spec. Cite inline as `{C01}`.
4. Run `python3 -m foundry check <spec>`, then `python3 -m foundry build <spec> --out <dir>` from the engine directory.
5. Open every rendered page. Fix defects in the spec, not in the output.
6. Obtain an independent review on a different provider from the maker, or record the gap in the receipt.

## Output contract

```json
{
  "outputs": ["string — paths of PDF, edition.html, and PPTX or DOCX"],
  "receipt": "object — receipt.json: input and output hashes, gate results, page counts, evidence counts, timings, maker, independent_review",
  "pages_inspected": "number — pages opened and judged",
  "gaps": ["string — independence gap, unverified assets, open system decisions"]
}
```

## Tools & MCP

- Tools: `Read`, `Write`, `Bash`. The engine needs Python 3.11+, headless Chromium with the `playwright` package, LibreOffice and poppler for render checks.
- MCP: `google-drive` to upload a PPTX and convert it to Google Slides; `firecrawl`, `notion` and `github` for evidence. The engine fetches nothing itself.

## Quality bar

- [ ] `foundry check` reports 0 errors and the build receipt records 0 gate errors.
- [ ] Every number on a page traces to a cited claim or chart dataset.
- [ ] Every claim was checked against its source by a second reader.
- [ ] Every page was opened and judged. The receipt names the reviewer or states the independence gap.
- [ ] No imagery that is absent from the approved asset registry.

## Example

Input: "Eight-page research report on agent reliability for technical owners" in `starlight-research-institute`.
Output: a clean `foundry check`, an 8-page PDF, DOCX and HTML, and a receipt that records 21 verified claims.

---

Built on SIP — Starlight Intelligence Protocol
Substrate: starlightintelligence.org/protocol v1.1.0
Layers used: [file-contract, attestation, sovereignty]
Vertical: starlight-agent-skills · portable capability layer

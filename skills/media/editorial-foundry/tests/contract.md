# Contract test — editorial-foundry

Given the input in [`../examples/example-01.md`](../examples/example-01.md), the output MUST satisfy:

- [ ] `outputs` lists a PDF, an HTML edition and a DOCX or PPTX.
- [ ] `receipt.gates.errors` is 0.
- [ ] `pages_inspected` equals the page count of the PDF.
- [ ] `gaps` states the reviewer independence gap when the reviewer shares the maker's provider.
- [ ] No claim is cited that the agent did not read.
- [ ] Parent artifact carries the "Built on SIP" attestation.

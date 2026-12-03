# Browser reference

Publish `index.html`, `passport-ui.mjs`, `verify.mjs`, and `discovery.json` to the same HTTPS directory. Copy the skill's `references/contribution-v1.schema.json` and `scripts/passport.py` into it, retaining those filenames. The browser loads the shared schema once and processes every file locally. It creates portable receipts and verifies exact artifact bytes plus optional privately salted prompt commitments. The in-memory browser limit is 64 MiB per file. Use the Python CLI for larger artifacts.

The edge distribution uses the Cloudflare Workers Static Assets direct-upload API and serves these six files. Copy the deterministic plugin ZIP to `downloads/starlight-skill-passport-0.1.1.zip` alongside the published assets so the browser download resolves. The browser reference can be hosted on any static HTTPS origin. Agent clients start at `discovery.json`. No account, database, model call or payment is required.

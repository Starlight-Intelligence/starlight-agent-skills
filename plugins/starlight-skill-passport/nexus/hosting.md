# Hosting the Field Journal

Use the existing Vercel Skill Passport project for this team preview. Use the existing Cloudflare Skill Passport Worker to serve the commercial static edition after release approval. Both accept the same prebuilt files. The source repository remains the one build authority.

| Service | Cost boundary and role |
| --- | --- |
| Cloudflare Workers Static Assets | Requests that match static assets are free and unlimited. Script execution follows the Workers plan. Keep the existing hosted Arena coach on its API path and let the static asset handler serve the passport. The Free plan includes 3,000 Workers Builds minutes per month when using its Git builder. [Asset billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) · [Build limits](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/) |
| Cloudflare Pages | A separate option with 500 Git builds per month and one concurrent build on Free. The portfolio already has a Worker for this product, so an additional Pages project would duplicate deployment ownership. [Pages limits](https://developers.cloudflare.com/pages/platform/limits/) |
| Vercel | Hobby is intended for personal, non-commercial use. The existing team project provides deployment previews. A build passing there establishes preview availability; this run has no billing export from which to assign a euro cost. [Pricing](https://vercel.com/pricing) · [Fair use](https://vercel.com/docs/limits/fair-use-guidelines) |

**Observed on 4 December 2026.** The Cloudflare Worker `starlight-skill-passport` exists, serves a production version and has version preview URLs disabled. There was no same-name Pages project. The Vercel project `starlight-skill-passport` has team-protected previews. This release used a local Python export and a file-based Vercel preview deployment. No plan change, DNS change or Cloudflare production rollout was performed.

The default route renders with local CSS, original responsive WebPs and browser JavaScript. Game actions, pressure forecasts, verification and optional synthesized audio execute on the device. Live GitHub import is an explicit external request. Saving Bellwater for offline play downloads the versioned, allowlisted static assets into the service worker cache. A separate single-file copy also runs without a hosted account.

**Release and rollback.** Build from the reviewed Git head and exercise the browser tests. Keep pre-existing Worker bindings for the coach when promoting the verified static projection. Rollback is the previous Worker version. A local passport stays under its browser origin; a different preview hostname has its own storage. Use the stable origin for real player cohorts.

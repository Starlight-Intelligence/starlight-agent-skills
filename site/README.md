# Verified Engineering Methods: static views layer

Three static pages for the skill pack, plus shared styling and a small script.
This is a design build. It is not deployed, published, or wired to a backend.

## Preview

From this folder:

```powershell
cd C:\Users\frank\starlight\repos\starlight-agent-skills\site
python -m http.server 4173
```

Open http://127.0.0.1:4173/ in a browser. Stop the server with Ctrl+C.

No build step, no package install. The fonts load from Google Fonts, so the
first paint needs a connection; offline, the pages fall back to system serif,
sans and mono stacks.

## Files

| File | What it is |
|---|---|
| `index.html` | Shop index: the three-router problem, the three sources, the routing layer, the two doors, the waitlist |
| `product.html` | Product page: contents, four task shapes, comparison table, authority clauses, two-step waitlist |
| `capabilities.html` | Estate page: 43 skills, 8 domains, the price ladder, and the five review skills the router sits above |
| `styles.css` | The whole visual system: tokens, type, layout, components, responsive rules, reduced motion |
| `app.js` | Sticky header state, mobile nav sheet with a focus trap, and the waitlist affordance |
| `design-loop-evidence.json` | Asset tier, fonts, breakpoints, mobile predicates, anti-slop checks, what was inspected, and the no-deploy note |

## Honest limits

- The waitlist form posts nowhere. The page says so, and submission states say
  nothing was sent. Wire it to the estate demand-capture service before launch.
- There is no price for this pack on any page. The ladder shows only the
  published playbook ranges (149-199 EUR, all-access 349 EUR), labelled as such.
- The pack is a waitlist, not a checkout. There is no cart, no discount and no
  seeded signup count.
- Visual QA was Chromium at 390x844 and 1440x900. No real-device Safari pass.

# Arbor Heating & Air (demo landing page)

**This is a fictional business.** Arbor Heating & Air is a demo built by Inducive to show what a landing page for a hvac business in Columbus, OH can do. It isn't a real company, it isn't affiliated with any business of a similar name, and its contact details (a 555-01xx phone number reserved for fiction, a `.example` email, a generic street address) don't reach anyone.

- **Vertical:** HVAC (furnace repair and replacement)
- **Location used in the copy:** Columbus, OH
- **Live path:** `/work/hvac/` (canonical `https://inducive.ai/work/hvac/`)
- **Part of:** the `/work` gallery of vertical demo pages.

## Files

| File | What it is |
|---|---|
| `index.html` | The complete standalone page, with its own head, header, mobile menu and footer. No Inducive chrome markers, so `scripts/build.mjs` leaves it alone. Includes the site's GA4 snippet. |
| `styles.css` | All styles. A shared skeleton (reset, container, header/menu, a11y) followed by this page's own look. Mobile-first, `prefers-reduced-motion` respected. |
| `script.js` | Mobile menu (`aria-expanded`, Escape and outside-click close), demo form handling (validates, never sends anything, shows an honest "demo only" message), GA4 events for call clicks, and the fix-or-replace calculator (`$5,000 rule`). |
| `prompt.md` | The independent design brief: buyer, job, awareness stage, offer, the offer-page-depth checklist, design direction and honesty constraints. Enough for another agent to rebuild the page. |
| `README.md` | This file. |

## How the name was chosen and checked

Chosen for a calm, rooted, local feel ("arbor" = trees, which goes with the pine-and-house motif) that reads as an established neighborhood firm rather than a franchise. A web search on 2026-12-20 for "Arbor Heating & Air" Columbus Ohio found no business with that name in Columbus (results were general HVAC directories and unrelated companies).

## Honesty notes

- No testimonials, star ratings, review counts, customer totals, logos or "trusted by" claims. Credentials and guarantees stand in for social proof.
- Prices and cost-of-problem figures are presented as typical market estimates for the area in 2026, not as this business's results.
- Forms don't submit anywhere. They show a visible "Demo only: nothing was sent" message.

## Asset provenance

- **General Sans** (variable, 200–700), from the site's own `/assets/fonts/GeneralSans-Variable.woff2`. License: ITF Free Font License (see `/assets/fonts/LICENSE-GeneralSans-FFL.txt`), by the Indian Type Foundry via Fontshare.
- **Motif, brand mark and favicon:** hand-written inline SVG made for this page (our own work, no third-party art). The favicon is an inline `data:` SVG, so there's no extra file.
- **No photos, stock imagery, generated art, external fonts, CDNs or third-party scripts** other than the site-wide GA4 tag (`G-Z2FFBD9T5H`, Google Signals and ad personalization off).

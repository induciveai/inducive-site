# Provenance — /work gallery demo pages

This file records where every asset and name in the `/work` demo pages came from, and the
checks run on each. It is the single source of truth for provenance across the six pages.
Each page's own `README.md` repeats the parts that apply to it.

## The six fictional businesses

Every business in `/work` is fictional — a demo landing page built by Inducive to show what
we'd ship for that vertical. None is a real company; none is affiliated with any real
business of a similar name. Contact details are reserved for fiction (see "Contact details"
below) and reach nobody.

| Vertical | Business | Slug | Location |
|---|---|---|---|
| HVAC | Arbor Heating & Air | `hvac` | Columbus, OH |
| Plumbing | Copperline Plumbing | `plumbing` | Austin, TX |
| Roofing | Slateridge Roofing | `roofing` | Charlotte, NC |
| Dental | Briarwood Family Dental | `dental` | Portland, OR |
| Med spa | Solace Med Spa | `med-spa` | Scottsdale, AZ |
| Law firm | Meridian & Cole LLP | `law-firm` | Denver, CO |

### Name collision check

Names were chosen to read as established local businesses, then web-checked (2026-12-20/21)
for national-brand collisions. None is a national brand or trademark holder in its category.
Because local-business names are dense, three of the six coincide with unrelated small
businesses in other cities — recorded here rather than silently dropped:

- **Slateridge Roofing** — an unrelated roofing business exists in Cobham, UK.
- **Briarwood Family Dental** — an unrelated dental practice exists in Sterling Heights, Michigan.
- **Solace Med Spa** — unrelated med spas exist in Searcy, Arkansas and Baytown, Texas.
- "Copperline Plumbing" and "Meridian & Cole" matched only other demo/portfolio pages, not live businesses.

Every page carries a visible "fictional demo, not affiliated" line near its first call to
action and in its footer, which is the agreed mitigation for any residual name overlap.
If we later want a name to be collision-free everywhere, renaming is a one-line change per
page and re-checks are noted in each `README.md`.

## Contact details (reserved for fiction)

- Phone numbers use the `(NNN) 555-01xx` range reserved by the North American Numbering Plan
  for fiction (e.g. `(614) 555-0143`).
- Email addresses end in `.example` (reserved TLD), e.g. `hello@arborheating.example`.
- Street addresses are generic and non-routable.

## Fonts

| Asset | File | Origin | Licence |
|---|---|---|---|
| General Sans (variable, 200–700) | `/assets/fonts/GeneralSans-Variable.woff2` | Indian Type Foundry, via Fontshare | ITF Free Font Licence (see `/assets/fonts/LICENSE-GeneralSans-FFL.txt`) |
| Martian Mono (variable, latin subset) | `/assets/fonts/MartianMono-Variable.woff2` | The Martian Mono Project Authors (Evil Martians), latin file via Fontsource 5.3.1 | SIL Open Font License (`/assets/fonts/LICENSE-MartianMono-OFL.txt`) — requests, replies, field names and measured values |
| System serif (display headings on `med-spa`, `law-firm`) | system stack: `Georgia, "New York", Times, serif` | Operating system | System fonts — no download |

No external font CDNs. General Sans is preloaded with `font-display: swap`.

## Imagery and icons

- Every motif and logo across the six pages is **hand-written inline SVG made for that page**
  (house-and-pine line drawing, pipe-elbow, roofline, tooth-in-arch, overlapping ellipse
  outlines, column mark). No third-party art, no stock photos, no generated imagery, no
  icon-font or icon CDN.
- Card thumbnails on the gallery page (`/assets/img/work/<slug>.jpg`) are screenshots of the
  live demo pages, rendered with Playwright from our own pages (source: `scripts/thumbs.mjs`).
- There are **no photos, videos, or standalone media files** this pass.

## Scripts

- Per-page `script.js` is our own: mobile menu (`aria-expanded` + Escape + outside-click),
  demo-form handling (validates, never submits, shows an honest "demo only" message), small
  per-page tools (HVAC calculator, etc.) and GA4 event tracking.
- The one third-party tag on every page is the site-wide Google Analytics 4 snippet
  (`G-Z2FFBD9T5H`, Google Signals and ad personalization disabled).

## Honesty rules (applied to all six, enforced in review)

- Fictional businesses only. **No invented testimonials, star ratings, review counts,
  customer counts, logos, or "trusted by" claims.** The proof block is licensing/credentials
  plus a conditional guarantee and process transparency — never fabricated social proof.
- Prices and cost-of-problem figures are labelled as typical market estimates for the area
  in 2026, not as this (fictional) business's real results.
- Forms do not submit anywhere; they show a visible "demo only, nothing was sent" message.
- Demo pages are intentionally **not** `noindex`: they are our public portfolio proof. The
  "fictional, not affiliated" disclaimer prevents confusion with any real business of a
  similar name.

## How to add a page

Follow `gallery-and-templates`: write `work/<slug>/prompt.md` (buyer, job, awareness stage,
offer, offer-page-depth checklist), build `index.html` + `styles.css` + `script.js` as a
standalone page, record the name's collision check and every asset's licence here and in the
page's `README.md`, then run visual QA at 1440/390 before the PR.

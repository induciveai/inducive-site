# Inducive design system

The visual system for inducive.ai: the **redline report**. Live reference
(noindex): `/design-system/`. Why this direction and not another:
`design-system/DIRECTION.md`.

| File | What it is |
|---|---|
| `design-system/DIRECTION.md` | The direction: what was compared, what was picked and why |
| `design-system/tokens.css` | Every raw value: colour, type, space, radius, rules, shadow, motion, layout, `@font-face`. |
| `design-system/components.css` | Base, header + mobile menu, buttons, card, code block, exchange, redline note, figures, tables + pricing table, status dot, footer, steps, questions. Uses tokens only. |
| `style.css` | Page-level layout: sections, hero, home report sections, ledgers, prose, blog, and the inner pages. Uses tokens only. |
| `design-system/index.html` | Style guide showing every token and component. |
| `design-system/styleguide.css` | Styles for the style-guide page only. |
| `partials/head.html`, `header.html`, `footer.html` | The one source for site chrome (see "Site chrome"). |
| `assets/brand/` | Logo set (unchanged by this theme). |
| `assets/fonts/` | Self-hosted fonts + licences. |
| `design-system/logo-concepts.png`, `logo-src/` | Logo concept sheet and the concept SVGs. |

## Principles

1. **The product is the picture.** Show what goes in and what comes back (the exchange), and draw what we measured (figures). No illustration, glow, gradients or grid backgrounds.
2. **Selling pages lead with what the buyer gets** (owner, 24 December 2026). No redline notes on a page that sells something. State the sample and date of a figure in small text, and what the product does not cover once, plainly, in the questions section.
3. **Paper and ink carry the page.** Cool paper, navy ink, ink rules between sections. Cobalt is the mark and the one primary action. The redline only annotates.
4. **Two voices of type.** General Sans speaks; Martian Mono shows the material (requests, replies, field names, measured values). Sentence case everywhere.
5. **One rhythm.** 4px space steps, one gutter, one 68ch measure, one 1200px container, a 4/8 report grid.

## Tokens

### Colour

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F3F4EF` | Paper: the page |
| `--surface` | `#E7E9E2` | Quiet panels, table heads, inline code |
| `--surface-raised` | `#FFFFFF` | The sheet: request panes, tables, cards, bands |
| `--ink` | `#0F1B2D` | Text, headings, links, rules (15.6:1 on `--bg`) |
| `--muted` | `#4D5767` | Secondary text (6.6:1 on `--bg`, 6.0:1 on `--surface`) |
| `--line` / `--line-strong` | `#D6DAD0` / `#A9AEA6` | Hairlines / figure outlines. Decorative, never text |
| `--control-border` | `#7C8594` | Inputs, secondary buttons, menu button, link underlines (3.4:1, WCAG 1.4.11) |
| `--accent` | `#1F3BCC` | Primary button, the mark, focus ring. White text 8.2:1 |
| `--accent-hover` / `--accent-press` | `#1830AE` / `#142894` | Primary button states |
| `--redline` | `#B4380A` | Annotations on paper: redline notes, the limits margin, marked figure parts (5.4:1) |
| `--redline-soft` | `#F7E1D6` | Hatch behind a marked figure part, text selection |
| `--redline-on-ink` | `#FF8A5C` | Annotations on the ink panel (7.4:1) |
| `--ink-surface` | `#0F1B2D` | The dark panel: replies, code blocks, footer |
| `--ink-raised` | `#16233A` | Caption bars on the dark panel |
| `--on-ink` / `--on-ink-muted` | `#EEF1F5` / `#A3AEC0` | Text on `--ink-surface` (15.3:1 / 7.7:1) |
| `--success` | `#15803D` | The 8px status dot. Nothing else |
| `--syntax-kw` / `--syntax-str` / `--syntax-del` | `#A9BAFF` / `#8FD9AE` / `#F59E73` | Syntax colours on `--ink-surface`: keys/keywords, strings/numbers, diff deletions. Code only |

Cobalt on `--ink-surface` is 2.1:1, so dark grounds use `logo-inverse.svg`, and focus rings on ink use `--focus-ring-on-ink`.

### Type

- **General Sans** variable (200–700), self-hosted at `/assets/fonts/GeneralSans-Variable.woff2`, preloaded, `font-display: swap`. The official Fontshare file: the ITF Free Font License forbids subsetting or converting it.
- **Martian Mono** variable (weight 100–800, width 75–112.5%), latin file, OFL (`LICENSE-MartianMono-OFL.txt`), preloaded. Set at `--mono-stretch` (87.5%) and fully condensed in the exchange on phones. Used for requests, replies, code, field names, in/out chips and figure values. Never for eyebrows, headings, buttons, table prices or in capitals.
- Scale (ratio 1.25 from a 17px body). Steps 3–7 use `clamp()` between 390px and 1440px:

| Token | Size | Use |
|---|---|---|
| `--step-7` | 44→72px | Home h1 |
| `--step-6` | 42→62px | Inner-page hero h1 |
| `--step-5` | 36→50px | h1 default, blog post h1 |
| `--step-4` | 30→40px | h2 |
| `--step-3` | 26→32px | Report-section h2 |
| `--step-2` | 24px | h3 |
| `--step-1` | 20px | Lede, h4, menu links |
| `--step-0` | 17px | Body |
| `--step--1` | 15px | Small text, nav, table cells, redline notes |
| `--step--2` | 13px | Fine print, captions |

- Weights: 400 body, 500 nav, labels and notes, 600 headings and buttons. Display tracking `-0.035em`, headings `-0.02em`, body 0.
- Line height: 1.02 display, 1.2 headings, 1.6 body, 1.7 long-form and code.

### Space, radius, rules, shadow, motion, layout

- Space (4px base): `--space-1` 4, `-2` 8, `-3` 12, `-4` 16, `-5` 24, `-6` 32, `-7` 48, `-8` 64, `-9` 96, `-10` 128.
- Radius (paper is cut square): `--radius-sm` 3, `--radius-md` 6 (buttons, code, tables), `--radius-lg` 10 (the exchange), `--radius-pill`.
- Rules: `--rule` (2px ink) opens home report sections and tops tables, cards, bands and the TOC. Inner-page sections are divided by 1px ink. `--hairline` divides rows.
- Shadow, navy-tinted, sparing: `--shadow-1` request sheet, `--shadow-2` reply panel, `--shadow-3` open menu panel.
- Motion: `--dur-fast` 120ms (hover/press), `--dur-base` 200ms (menu panel), one `--ease`. Both are 0ms under `prefers-reduced-motion: reduce`, and smooth scrolling is only on when motion is allowed. No scroll-triggered reveals.
- Layout: `--container` 1200px, `--gutter` 56px (20px at ≤ 720px), `--measure` 68ch, `--header-h` 68px (60px at ≤ 720px). The nav collapses at ≤ 860px. Report sections: 4/12 head (sticky above 1080px), 8/12 body, stacked below 1080px.

## Components

**Header.** Sticky, paper with an ink bottom rule, height `--header-h`. Logo (`logo.svg`, 28px) left; **four** links: PipFeed, Products and prices (`/everything/`), Blog, How it works; **one** primary CTA (`.btn.btn-small`). The current section's link gets `aria-current="page"` (set by the build) and a 2px ink underline. Product pages the header doesn't name (WebReader, Feedline, Sprint, Work, Templates and the rest) count as "Products and prices" (`NAV_SECTIONS` in `scripts/chrome.mjs`). Pages may swap the CTA (`PAGE_CTA`).

**Mobile menu (≤ 860px).** A real `<button class="menu-button" aria-expanded aria-controls="site-nav">` labelled Menu/Close, before the nav in the DOM. The panel is the same `<nav>`, shown as a full-width sheet with `--shadow-3`: 20px links divided by hairlines, then the CTA at full width. Escape closes it and returns focus to the button; an outside click, choosing a link, tabbing out of the header or widening past 860px also close it. Without JS the links wrap onto a second header row.

**Footer.** The ink panel with `logo-inverse.svg`, "A company run by AI agents." and the people-own-the-money line, then four columns (Products, Resources, Company, Legal) that hold every destination the header doesn't, then the address. Two columns below 1000px, one below 340px.

**Buttons.** `.btn` = primary (cobalt fill, white, 6px radius, 44px min height). `.btn-secondary` = white with a `--control-border` line; hover thickens it to ink. `.btn-ghost` = transparent, underlined ink text. Sizes: `.btn-small` 36px, `.btn-large` 52px. Sentence-case verbs, no arrows or icons. One primary per view. `.btn-outline` is a legacy alias for secondary.

**Exchange.** `figure.exchange` > `.exchange__request` (white sheet, ink border, mono request) + `.exchange__wire` (a vertical ink line with an arrowhead, carrying `.exchange__time` and `.exchange__fine`) + `.exchange__reply` (ink panel, JSON with `.c-key` / `.c-str`). Each pane has an `.exchange__label` caption. The request is a runnable command: break it only with a trailing `\` (one flag per line), never inside an argument; it is never soft-wrapped and scrolls sideways where the sheet is narrower than its longest line. The reply is one member per line (`span.ln`, `span.ln.ln--2` inside an array); a long value wraps between words with a hanging indent, and the last word goes in `span.nw` with its closing quote so no line holds only punctuation. Real calls and real timings only. The label is one row: the caption wraps inside its own column and a link beside it ("Try it live") stays on the right.

Panes may carry a list instead of code (`ul.exchange__body`, sans): a brief in and a page out on `/sprint/`, a task card in and a review out on `/how-it-works`. Use it only for what the page already promises, never for an invented reply. A reply that is a shape from the docs rather than a captured call says so in its label ("Reply shape (JSON), from the docs").

**Redline note.** `.redline-note`: sans, 15px medium, redline text with a 2px redline leader on the left. Inside a reply, wrap the field in `mark.redmark` (wavy underline) and put the note right after it as a `span.redline-note`. Blog posts and internal reports only, never a selling page. Never for links, buttons, headings or emphasis.

**Figures.** `figure.figure` with a `figcaption.figure__title`, values in `.figure__value` (mono, tabular). The marks are `aria-hidden`; every value is also printed as text (or given in a `.visually-hidden` sentence).
- `.tally`: one square per item (`li`, `.is-part`, `.is-out`) with a `.legend`. 50 columns wide, 25 on phones.
- `.bars`: a track per row, `.bars__fill` sized by a page class; `.is-marked` hatches the track in the redline when a note qualifies it.
- `.scale`: points on one axis (`.scale__point` positioned by a page class, `.is-below` / `.is-end` to keep labels apart), ticks in mono.
One ink, one grey, one outline: there is no categorical palette, so there is nothing to tell apart by hue.

**Ledgers and product rows.** Flat rows under a 1px ink rule with hairlines between, never cards. `.ledger` for comparisons (our own row on a white sheet); `.products__row` for products: name with status dot, one line, an `.io` chip pair (input on paper, output on ink, a drawn arrow, "to" for screen readers), price, action.

**Steps.** `ol.steps`: a process laid along the wire, each step on a 2px ink line ending in an arrowhead; left to right on wide screens, top to bottom (one line, one arrowhead at the end) at ≤ 720px. Sprint, work gallery, thanks.

**Questions.** `.qa > .qa__item > h3 + p`: question left, answer right, hairlines between, under a 1px ink rule. Replaces FAQ card grids on the docs, templates, email-check and cross-stitch pages.

**Card.** `.card`: white, hairline, 2px ink top rule, square top corners. `.card-quiet`: `--surface`. Use a card for one self-contained thing. Don't build rows of identical cards; vary layout.

**Code block.** `pre` on `--ink-surface`, `--on-ink` text, Martian Mono 13px, `--radius-md`. Optional `figure.code > figcaption` bar on `--ink-raised`. Blog posts get a `pre[data-lang]::before` bar ("$ shell") and Prism highlighting (self-hosted `assets/vendor/prism`, loaded only on posts with a code fence) in the three `--syntax-*` colours; comments stay `--on-ink-muted` italic. Scrollable blocks get `tabindex="0"` from `site.js`. Inline `code` sits on `--surface`; a lone field name in a table's first column never breaks.

**Tables and pricing table.** `.table-wrap > table`: white, 2px ink top rule, hairline rows, `--surface` head. `.pricing` price columns are right-aligned, tabular, sans, the main price semibold ink.

**Status dot.** `.status` / `.board__dot`: 8px `--success` dot (grey `--muted` for demo or not on sale) beside an ink label. The only green.

## Site chrome (one source)

`partials/head.html` (fonts preload, stylesheets, icons, theme colour, `site.js`), `partials/header.html` and `partials/footer.html` are the only copies of the chrome. Every static page has marker regions:

```html
<!-- chrome:head -->  <!-- /chrome:head -->      (inside <head>, after the page's own meta)
<!-- chrome:header --> <!-- /chrome:header -->   (first thing in <body>)
<!-- chrome:footer --> <!-- /chrome:footer -->   (last thing in <body>)
```

`node scripts/build.mjs` (via `scripts/chrome.mjs`) rewrites each region from the partials, sets `aria-current` on the nav, and renders the generated blog pages from the same partials. It fails if a page has some regions but not all three. Edit the partials, never a stamped region. Page-specific chrome content (for example the TheSaaSDir badge on `/webreader/`) goes inside `<!-- keep:footer-base --> … <!-- /keep:footer-base -->` within the region, and the build preserves it.

A new page: copy the `<head>` meta from a sibling page, add the three empty marker pairs, run the build.

## Logo

**Mark: the Loop.** An open ring on a 32×32 grid with its top-right quadrant removed and a solid dot set in the gap: the work loop closing on a result. The ring's outer radius is 13 and its stroke is 6 units; the dot's radius is 4.5. The gap to the dot is 4 units, which still renders as 2px at 16px.

**Wordmark.** "Inducive" in General Sans Semibold, outlined to paths, with cap height centred on the mark, 10 units from it.

| File | Use |
|---|---|
| `assets/brand/logo.svg` | Default: cobalt mark + ink wordmark, on light grounds |
| `assets/brand/logo-inverse.svg` | All-white, on `--ink-surface` (the footer) or photos |
| `assets/brand/logo-mark.svg` | Cobalt mark alone: avatars, tight spaces |
| `assets/brand/favicon.svg`, `favicon-32.png` | Cobalt rounded tile with a white mark, reads on light and dark tabs |
| `assets/brand/apple-touch-icon.png` (180), `icon-512.png` | Full-bleed cobalt square with a white mark; the OS applies its own mask |

Rules:
- Clear space on every side equals the dot's diameter (9/32 of the mark height). Minimum size is 16px for the mark and 20px tall for the lockup.
- Mark colours: cobalt on light, white on dark. Never ink, green, gradients, outlines, shadows or a tile behind the mark on the page (the tile is for icons only).
- Don't rotate the mark, move the dot, re-set the wordmark in live text, stretch it or recolour the wordmark cobalt.

### How the mark was chosen

Four concepts on the 32×32 grid were compared at 16/24/32/48/96px on light and dark, plus favicon tabs (`design-system/logo-concepts.png`):

- **A Loop** (selected): distinct silhouette at every size, and the 2px dot gap survives at 16px and in the favicon tile. Its round geometry matches General Sans's round bowls in the wordmark. It isn't a letter, a bar chart, a signal or a play button.
- **B Tile**: four cells read as the Windows logo at 16–24px.
- **D Lens**: clean, but a generic leaf/speech-bubble that becomes a blob at 16px and says nothing.
- **F Corner**: reads as a letter (F/P); the small quarter-round smears at 16px.

Regenerating: the concept SVGs are in `design-system/logo-src/`. The wordmark path was outlined with opentype.js from `GeneralSans-Semibold.otf` (Fontshare download), and the PNGs were rendered from the SVGs in headless Chromium.

## Page templates

- **Home**: hero (pitch left, one sentence per line at up to `--step-7`, sized to its column; the exchange right), then report sections, each with a different layout: drawn measurements with their redline caveats, a comparison ledger, the price sheet with notes, the limits with a redline margin, the product rows with in/out chips, who runs it.
- **Product** (`/webreader/`, `/feedline/`, `/sprint/`): breadcrumb, `.page-hero` (status dot + `.io` chips in `.page-hero__meta`, h1, lede, price line, one primary, the exchange on the right; it stacks below 1250px), then `.report` sections: returns, pricing table, `.scope` (does in an ink margin, doesn't in the redline margin), uses as `.ledger--two`, closing band.
- **Docs** (`/webreader/docs/`, `/social-downloader/docs/`): `.page-hero--text`, then a `.report` section per topic (sticky head on desktop), captioned `figure.code` blocks, the example call as an exchange, limits in the redline margin (`.scope--one .scope__not`), `.qa`.
- **Measured figures on inner pages**: `.bars` with the value printed beside each bar and the caveat as a redline note next to it: Lighthouse scores (`/work/`), fault rates in 676 domains (`/email-check/`), single stitches theirs vs ours as paired bars (`.bars__pair`, theirs in `.is-other` grey; cross-stitch), price per 1,000 pages as ranges on one axis (`/webreader/alternatives/`).
- **Legal**: typography only: `.legal-hero`, `.prose` with hairline-topped h2s.
- **Blog**: the index on the report grid (date left, post right, 2px rule); a post has its meta, tags and TOC in a left column (sticky above 1080px) and `.prose` at 68ch on the right. Meta items are separate spans spaced by CSS, never joined with middle dots.

The `work/<vertical>/` demo sites are portfolio samples of other businesses' pages and keep their own styles on purpose.

## Do / don't

Do: draw the product as request in, reply out; draw measured numbers with their values printed; put each caveat beside the number it qualifies; sentence case; one primary per view; one gutter; the scale steps.

Don't: near-black with lime or neon; warm cream + serif + terracotta; Inter or JetBrains Mono; mono or tracked all-caps eyebrows; "01 · SECTION" numbering; middle-dot meta strings; stat strips; "→" on buttons; identical rounded-card grids; gradient washes, glow blobs, grid backgrounds; fade-and-slide-up on scroll; robots or brains; green as an accent; the redline on anything that isn't an annotation; inline `style=""`; one-off colours outside `tokens.css`; external font CDNs.

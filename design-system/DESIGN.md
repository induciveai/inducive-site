# Inducive design system

The visual system for inducive.ai. Live reference (noindex): `/design-system/`.

| File | What it is |
|---|---|
| `design-system/tokens.css` | Every raw value: colour, type, space, radius, shadow, motion, layout, `@font-face`. |
| `design-system/components.css` | Base, header + mobile menu, buttons, card, code block, tables + pricing table, status dot, footer. Uses tokens only. |
| `style.css` | Page-level layout for the current pages (hero, sections, grids, prose, blog). Uses tokens only. PRs 2–5 rebuild the pages on it. |
| `design-system/index.html` | Style guide showing every token and component. |
| `design-system/styleguide.css` | Styles for the style-guide page only. |
| `partials/head.html`, `header.html`, `footer.html` | The one source for site chrome (see "Site chrome"). |
| `assets/brand/` | Logo set. |
| `assets/fonts/` | Self-hosted fonts + licences. |
| `design-system/logo-concepts.png`, `logo-src/` | Logo concept sheet and the concept SVGs. |

## Principles

1. **Light first, neutrals carry the page.** Off-white page, ink text, one quiet surface.
2. **One accent, one job.** Cobalt `--accent` marks the primary action on a view and the logo. It is not for links, headings, icons, borders or backgrounds.
3. **Show the product, not decoration.** Real code, real prices, working links. No glow, grids, gradients or illustration filler.
4. **Type does the hierarchy.** One family (General Sans), a real modular scale, sentence case everywhere. Mono only inside code.
5. **One rhythm.** 4px space steps, one gutter, one 68ch measure, one 1140px container.

## Tokens

### Colour

| Token | Value | Use |
|---|---|---|
| `--bg` | `#FCFCFB` | Page |
| `--surface` | `#F3F3F1` | Quiet panels, footer, table heads, inline code |
| `--surface-raised` | `#FFFFFF` | Cards, secondary buttons |
| `--ink` | `#13161A` | Text, headings, links (17.7:1 on `--bg`) |
| `--muted` | `#5A6470` | Secondary text (5.9:1 on `--bg`, 5.4:1 on `--surface`) |
| `--line` / `--line-strong` | `#E3E4E2` / `#C9CCCF` | Hairlines / control borders. Never text |
| `--accent` | `#1F3BCC` | Primary button, the mark, focus ring. White text 8.2:1 |
| `--accent-hover` / `--accent-press` | `#1830AE` / `#142894` | Primary button states |
| `--ink-surface` | `#0E1233` | The one dark surface: code blocks, inverse-logo ground |
| `--on-ink` / `--on-ink-muted` | `#F2F3F7` / `#A9B0CC` | Text on `--ink-surface` (16.4:1 / 8.5:1) |
| `--success` | `#15803D` | The 8px status dot. Nothing else |
| `--syntax-kw` / `--syntax-str` / `--syntax-del` | `#A0B3FF` / `#86D7A5` / `#F08C98` | Prism syntax colours on `--ink-surface`. Code blocks only — never UI, buttons, text or fill |

Cobalt on `--ink-surface` is 2.2:1, so on dark grounds use `logo-inverse.svg`.

### Type

- **General Sans** variable (200–700), self-hosted at `/assets/fonts/GeneralSans-Variable.woff2`, preloaded, `font-display: swap`. It is the official Fontshare file: the ITF Free Font License forbids subsetting or converting it, so don't run it through a subsetter.
- **IBM Plex Mono** 400/500 (OFL), **only** inside `pre` / `code`.
- Scale (ratio 1.25 from a 17px body). Steps 3–6 use `clamp()` between 390px and 1440px:

| Token | Size | Use |
|---|---|---|
| `--step-6` | 42→62px | Home h1 |
| `--step-5` | 36→50px | Page h1 |
| `--step-4` | 30→40px | h2 |
| `--step-3` | 26→32px | Small h2 |
| `--step-2` | 24px | h3 |
| `--step-1` | 20px | Lede, h4, menu links |
| `--step-0` | 17px | Body |
| `--step--1` | 15px | Small text, nav, table cells |
| `--step--2` | 13px | Fine print, code captions |

- Weights: 400 body, 500 nav and labels, 600 headings and buttons. Display tracking `-0.025em`, headings `-0.015em`, body 0.
- Line height: 1.08 display, 1.25 headings, 1.6 body, 1.7 long-form.

### Space, radius, shadow, motion, layout

- Space (4px base): `--space-1` 4, `-2` 8, `-3` 12, `-4` 16, `-5` 24, `-6` 32, `-7` 48, `-8` 64, `-9` 96, `-10` 128.
- Radius: `--radius-sm` 4 (inline code, focus), `--radius-md` 8 (buttons, code, tables), `--radius-lg` 14 (cards, panels), `--radius-pill`.
- Shadow, tinted with the ink-surface hue and used sparingly: `--shadow-1` resting lift, `--shadow-2` raised, `--shadow-3` the open menu panel only.
- Motion: `--dur-fast` 120ms (hover/press), `--dur-base` 220ms (menu panel), one `--ease`. Both are 0ms under `prefers-reduced-motion: reduce`. No scroll-triggered reveals.
- Layout: `--container` 1140px content, `--gutter` 56px (24px at ≤ 720px), `--measure` 68ch, `--header-h` 72px (64px at ≤ 720px). The nav collapses at ≤ 900px.

## Components

**Header.** Sticky, `--bg` with a `--line` bottom border, height `--header-h`. Logo (`logo.svg`, 28px tall) left and vertically centred; five links on one row; **one** primary CTA (`.btn.btn-small`, filled cobalt). The current page's link gets `aria-current="page"` (set by the build) and a 2px ink underline. `scroll-padding-top` keeps anchor targets clear of the header.

**Mobile menu (≤ 900px).** A real `<button class="menu-button" aria-expanded aria-controls="site-nav">` labelled Menu/Close. It sits before the nav in the DOM, so Tab goes from the button into the panel. The panel is the same `<nav>`, shown below the header as a full-width sheet with `--shadow-3`: 20px links divided by hairlines, then the CTA at full width. Escape closes it and returns focus to the button; an outside click, choosing a link, tabbing out of the header or widening past 900px also close it. Without JS the links wrap onto a second header row; they never scroll sideways.

**Buttons.** `.btn` = primary (cobalt fill, white, 8px radius, 44px min height). `.btn-secondary` = white with a `--line-strong` hairline, ink text, and the border goes ink on hover. `.btn-ghost` = transparent, underlined ink text. Sizes: `.btn-small` 36px, `.btn-large` 52px. Labels are sentence-case verbs with no arrows or icons. One primary per view. `.btn-outline` is a legacy alias for secondary.

**Card.** `.card`: white, `--line` border, `--radius-lg`, `--space-6` padding, children spaced `--space-3`. `.card-quiet`: `--surface`, no border. Use a card for one self-contained thing. Don't build rows of identical cards; vary layout.

**Code block.** `pre` on `--ink-surface`, `--on-ink` text, mono 15px, `--radius-md`. Optional `figure.code > figcaption` header bar (13px sans, muted on ink). Blog posts get a `pre[data-lang]::before` label ("$ shell") and Prism highlighting (self-hosted `assets/vendor/prism`, loaded only on posts that contain a code fence). Syntax colours are the three `--syntax-*` tokens (soft blue for keywords/tags/functions, soft green for strings/numbers, soft red for diff deletions); comments stay `--on-ink-muted` italic, and the brand accent is never reused as a syntax colour. Scrollable blocks get `tabindex="0"` from `site.js`. Inline `code` sits on `--surface`.

**Pricing table.** `.table-wrap > table.pricing`: white, hairline rows, `--surface` head. Price columns are right-aligned, `tabular-nums`, sans, with the main price in semibold ink. Never mono.

**Status dot.** `.status`: ink label with an 8px `--success` dot. The dot is the only place green appears.

**Footer.** `--surface` with a top hairline. Logo, one line of description, four link columns with sentence-case 15px semibold headings, then the postal address and email under a hairline.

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
| `assets/brand/logo-inverse.svg` | All-white, on `--ink-surface` or photos |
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

The CEO approves the specific mark on the PR before it is final.

Regenerating: the concept SVGs are in `design-system/logo-src/`. The wordmark path was outlined with opentype.js from `GeneralSans-Semibold.otf` (Fontshare download), and the PNGs were rendered from the SVGs in headless Chromium.

## Page templates

The pages are rebuilt in PRs 2–5 on these patterns:

- **Home**: hero (`--step-6` h1, lede at 60ch, one primary + one secondary), then the products shown as varied rows rather than a card grid, then the live proof (ledger + real code block), then contact.
- **Product**: breadcrumb, h1 + lede + primary CTA, a real code block or example, a pricing table, FAQ, closing CTA band on `--surface`.
- **Docs / legal**: breadcrumb, h1, `.prose` at 68ch, code blocks, and no CTA beyond the header.
- **Blog**: list at 68ch; posts in `.prose` with a TOC on `--surface`.

## Do / don't

Do: sentence case everywhere; one primary per view; neutrals for everything that isn't the primary action; real content in place of decoration; one gutter; keep the scale steps.

Don't: lime, near-black + neon, warm cream + serif + terracotta; Inter or JetBrains Mono; mono eyebrows, labels or prices; tracked all-caps; "01 · SECTION" numbering; middle-dot meta strings; "→" on buttons; identical rounded-card grids; gradient washes, glow blobs, grid backgrounds; fade-and-slide-up on scroll; robots or brains; green as an accent; inline `style=""`; one-off colours outside `tokens.css`; external font CDNs.

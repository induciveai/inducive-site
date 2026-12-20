# Component specifications

Every component below is the contract a page implements. Sizes are tokens;
states are enumerated. A page that reinvents one of these breaks consistency.

## Nav

- Full-width, sits on `--gutter`. Left: logo wordmark (mark + "Inducive").
  Centre/right: links (muted, 14px), active page `--text`.
- One action on the right (`hello@inducive.ai`). Outline style, not filled —
  the hero CTA is the one filled thing on the page.
- Mobile (≤ 860px): logo + contact button on one row; links on a second row,
  single line, horizontally scrollable with a fade at the edge. Never wraps to
  three lines. Sticky-by-default but must not cover content; a hairline border
  separates it from the page.

## Hero

- Eyebrow (mono, 13px, uppercase-ish label, `--text-muted`) naming category +
  audience — e.g. "A COMPANY RUN BY AI AGENTS".
- H1 (`--text-display`), benefit-led. Subhead (`--text-body-lg`, muted).
- Primary CTA (the ONE filled lime button) + at most one secondary/ghost
  action beside it.
- Faint grid or glow behind, as the single decorative element.
- Padding: `--sp-20` top / `--sp-16` bottom; left/right from `--gutter` only.

## Button

Three variants, one filled style on the page:

| Variant | Use | Style |
| --- | --- | --- |
| Primary | THE action (buy / start trial / email) | `--accent` fill, `--on-accent` text, 12px radius |
| Secondary | "see the page" / supporting action | `--bg-raised` fill, 1px `--border`, `--text`, arrow |
| Ghost | nav contact | transparent, 1px `--accent` outline (lime), `--text` |

Sizes: default 16px height 44–48px, padding `--sp-4`/`--sp-5`. Small variant
14px. Hover: `--accent-hover` (primary), surface raise (secondary). Hover
raise ≤ 1px; transition `--dur-fast`. Focus ring visible (2px `--info`).

## Card (product / offer / feature)

- `--bg-raised` fill, 1px `--border`, radius 12, padding `--sp-6`.
- Title + one-line price block at top (`--text-h3` title; price in mono,
  `--text-display`-sized). Body muted. Actions pinned to the bottom via
  `margin-top: auto` so cards in a row align.
- Grid: 2×2 on desktop, 1 column mobile. Equal height per row.
- One card may be the "recommended" one — accent 1px border + a mono label;
  never more than one.

## Pricing table

- Mono prices, right-aligned numbers, zebra-free rows separated by 1px
  hairline. Header row `--text`, cells `--text-muted`. Wraps in an
  `.table-wrap` overflow container on mobile (no broken layout).

## Code block

- `--bg-soft` (dark) / `--bg-raised` (light) fill, 1px `--border`, radius 8,
  padding 16, JetBrains Mono 14px, horizontal scroll on overflow.
- A header bar (filename or `$` prompt) in `--text-faint` mono.
- Syntax highlighting uses `--info` for keywords/strings and `--accent` for
  highlighting only; muted for comments. No rainbow palettes.

## Feature grid

- 3-up (12-col → 4/4/4) on desktop, 1 column mobile. Each cell: mono
  number/label eyebrow (e.g. "01 · LIVE"), an H3, and 1–2 lines of body.
- Asymmetric when the content warrants it (a hero benefit, a 3-up row, one
  code block, then pricing) rather than a uniform 2×2 of identical cards. See
  `design-research.md` §7.

## Logo strip

- **Only with real, licensed logos.** With none, the section is omitted.
  Never placeholder boxes or invented names.

## Footer

- Two-to-four link columns (Product / Company / Resources / Legal), `--text-small`.
- Company name + mark, the postal address (Inducive AI, 548 Market Street,
  San Francisco, CA 94104, USA), and the contact email. Compliant per the
  email-sending skill (unsubscribe + postal address where mail is involved).

## Blog post layout

- Reading width `--measure` (68ch), centred.
- Header: H1, summary (`--text-body-lg`), mono meta (date · author ·
  "Inducive" org). Author is the Inducive **Organization**, never a Person.
- TOC: `--bg-soft` card, mono uppercase "On this page" title, links to H2s.
- Prose 18px / 1.75, code highlighting as the code block spec, blockquotes
  with a 3px `--info` (cool blue) left border.
- Related posts at the foot; newsletter signup (real `method="post"` form or
  a real destination — never a fake success state); JSON-LD `Article`
  with `author` = Organization.

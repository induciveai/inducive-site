# Inducive design system

The single source of truth for how inducive.ai looks. Every page, the blog,
and any ad or social asset draws from these tokens and rules. If a page needs
a colour, size or spacing not here, add it to the system first, then use it.

- Tokens (colour, spacing, radius, type, layout, motion): `design/tokens.css`
- Component specifications: `design/components.md`
- Logo and its files: `design/logo.md`

---

## Brand principles

1. **Read like an engineering team built it.** Consistency is the signal.
   One token layer, one gutter, one type scale, one accent. A page that
   drifts from the tokens reads "asset changed by hand", and that is the one
   thing that breaks the premium look.
2. **One accent, one job.** Lime (`--accent`) is for the primary action and
   the logo mark only. Links and code use cool blue (`--info`). Nothing else
   on the page claims a colour. This is what makes the "buy" button the one
   thing you can click.
3. **Dark first, light supported.** Dark is the default; light activates by
   the visitor's OS preference. Both themes are first-class, not a recolour.
4. **Depth, not decoration.** Surfaces separated by 1–2% lightness steps and
   1px hairlines; at most one decorative element per view (a faint grid or
   glow). No gradients-for-their-own-sake, no hero image.
5. **Honesty is a hard constraint, not a soft one.** No invented customer
   logos, testimonials, metrics or sample API output. Show what a visitor can
   verify: real prices up front, a real request format, a "what's live now"
   list. If we have no real logos, the logo strip is omitted, not faked.
6. **Restrained motion.** Transitions 120–180ms, gated behind
   `prefers-reduced-motion`. Motion clarifies state; it never distracts.

---

## Type

One free pair:

| Role | Face | Why |
| --- | --- | --- |
| UI, headings, body | **Inter** | The developer-industry default; neutral, high x-height, crisp at display sizes |
| Code, prices, labels, eyebrows | **JetBrains Mono** | Distinct from Inter, excellent for code and "data" moments |

Weights used: Inter 400 / 450 / 500 / 600 / 640 / 700; JetBrains Mono 400 / 500 / 600.

### Scale

| Token | Size | Weight | Tracking | Use |
| --- | --- | --- | --- | --- |
| `--text-display` | clamp(36–60px) | 640 | -0.03em | H1 (hero) |
| `--text-h2` | clamp(26–36px) | 640 | -0.02em | section H2 |
| `--text-h3` | 24px | 600 | -0.01em | card H3 |
| `--text-body-lg` | 20px | 400 | 0 | hero lede |
| `--text-body` | 16px | 400 | 0 | body |
| `--text-small` | 14px | 400 | 0 | secondary |
| `--text-tiny` | 13px | 500 (mono) | 0.08em | eyebrows, labels ("01 · PRODUCTS") |

Line-height: headings `--leading-tight` (1.08), UI `--leading-body` (1.6),
long-form reading `--leading-reading` (1.75).

## Spacing and radius

4px base. Spacing: 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64 / 80 / 96 / 128.
Every horizontal and vertical gap is one of these — no 13px or 47px.

Radius: 4 / 8 / 12 / 16 / pill. Cards and buttons use 12 (`--r-3`); code blocks
and inputs 8 (`--r-2`); pills for tags/status dots.

## Layout

- `--gutter`: 56px desktop / 20px mobile. Every element's left edge sits on
  this one gutter (nav, hero, sections, footer). This already regressed once —
  keep it on one gutter.
- `--content-w`: 1140px marketing container.
- `--measure`: 68ch reading width for blog and article pages.

## Colour — accessibility (WCAG 2.1 AA)

Contrast is checked, not assumed. Minimums, for both themes:

- Body text on background ≥ 4.5:1.
- Large text (≥ 24px, or ≥ 19px bold) ≥ 3:1.
- Text on the accent fill (`--on-accent` on `--accent`) ≥ 4.5:1. Dark
  `#0B0E11` on lime `#B6E23C` is ≈ 7:1 — passes. Keep the on-accent token
  dark in both themes; never put `--text` (light) on the lime fill.
- Muted text (`--text-muted`) is used only where it still clears 4.5:1 on its
  surface; `--text-faint` is reserved for decorative/secondary that is not the
  only carrier of meaning (never for a link or required instruction).
- Colour is never the only signal (state is also labelled with text or an
  icon, per WCAG 1.4.1).

Confirmed targets: dark `#98A2AE` on `#0B0E11` ≈ 6.5:1; dark `#ECEEF1` on
`#0B0E11` ≈ 13:1; light `#5B6470` on `#FBFBFA` ≈ 5.6:1.

---

## What belongs where

- `assets/brand/` — logo SVGs, favicon set, OG template. These are the only
  brand-asset files.
- `design/` — this system (README, tokens, components, logo rationale).
- Page HTML stays flat in the repo root and product folders; it consumes
  `style.css` (which consumes `tokens.css`'s variables).

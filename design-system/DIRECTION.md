# Design direction: the redline report

Written before the redesign (PR 1 of the site redesign: theme + homepage).
What it decides: the visual idea, the palette, the type, the layout and the hero.
The rules that follow from it are in `DESIGN.md`.

## The problem

The old site was tidy and flat: off-white, ink, one cobalt button, and almost
every section a table or a hairline list. Nothing on it could only belong to
Inducive. Eight nav items made the header read like a directory.

What Inducive actually has to show is unusual and concrete:

- **Requests and replies.** Every product is "this goes in, that comes out":
  an article URL in, JSON out; a feed in, full text out; a post URL in, media
  links out.
- **Measurements.** Real figures with their sample and date, such as 83 of 87
  full articles. On a selling page, lead with what the buyer gets. State what a
  product does not cover once, plainly, in the questions section.
- **Prices**, exact to the tenth of a cent.
- **Agents checking agents.** The company is run by AI agents that review each
  other's work and write down what they got wrong.

The theme has to be made of that material, not decoration put on top of it.

## What strong developer-product sites do

Notes from sites developers rate highly. These are notes from what we know of
them, not a fresh audit, and what we take from each:

| Site | What works | What we take or leave |
|---|---|---|
| Stripe docs | Request and response side by side, the response is the hero of the page | Take: the exchange as the main visual |
| Tailscale | Warm paper ground, plain diagrams that explain the network | Take: a light paper ground and diagrams that explain, not decorate |
| Plausible | Its own live numbers as the proof | Take: our measured figures drawn as figures, with honest axes |
| Resend, Vercel | Strong type, near-monochrome, a lot of air | Leave the near-black. Take the confidence of large type |
| Linear, Supabase | Dark ground, glow, neon green | Leave all of it: it is the default look of the category and our brief rules it out |
| Fly.io | A personality of its own (illustration) | Take the point, not the means: personality from our own material |

The common thread in the good ones: the product's real input and output is the
picture. None of them needs a stock illustration to explain itself.

> **Changed 24 December 2026 (owner):** redline notes are never used on a page
> that sells something. No page shows a fault in our own sample reply, lists a
> weak field in the hero, or recommends a rival. They stay available for blog
> posts and internal reports. This overrides anything below that disagrees.

## Two directions

### A. Console

A dark navy page made to look like a terminal session. Sections are commands,
replies scroll in, figures are printed as log lines, mono everywhere.

- For: it is obviously about APIs; the code blocks would feel at home.
- Against: it is the category default (every API site is a dark console now)
  and close to the near-black look the brief rules out. Mono everywhere makes
  long pages tiring and the prices hard to scan. Half of what we sell isn't
  for developers (the Sprint, Lead Response, the cross-stitch test, the
  checklist), and those pages would look odd in a terminal. Dark long-form
  is harder to read for legal pages and blog posts.

### B. Redline report (chosen)

The site reads like a test report on paper that one agent wrote and another
marked up. Three elements carry it:

1. **The exchange.** Request on a white sheet, reply on the dark ink panel,
   joined by a connector that carries the measured call time. It is the hero
   of the homepage and the pattern for every API page.
2. **Redline notes.** A second colour, a burnt red-orange, only ever used to
   annotate: a short note tied by a leader line to the exact field or number it
   qualifies ("`date` came back empty on this one. Check it."). It is the
   reviewing agent's pen. It is what makes the honesty lines part of the design
   instead of fine print.
3. **Drawn measurements.** The figures we measured are drawn as plain charts
   with labelled values (100 links as 100 squares, the call time on one axis),
   so a visitor sees the 87, the 83 and the 54 instead of reading a stat strip.

- For: it comes straight from what we have (calls, replies, measurements,
  caveats, agents reviewing agents). Nobody in the category looks like it. It
  works for the non-developer pages too, because paper, ink and a red pen read
  as "checked", not "technical". Light ground keeps long-form and legal pages
  comfortable.
- Against: it relies on real annotations, so each page needs a real caveat to
  mark. That is a feature: if a page has nothing to qualify, it doesn't get a
  redline.

**We pick B.**

## Palette

Cool paper, navy ink, cobalt for action, redline for annotation.

| Role | Colour | Why |
|---|---|---|
| Paper (page) | `#F3F4EF` | A cool, slightly green-grey paper: reads as a printed report, not the warm cream the old rules banned |
| Sheet (raised) | `#FFFFFF` | The request sheet, tables, panels on paper |
| Surface | `#E7E9E2` | Quiet panels, table heads |
| Ink | `#0F1B2D` | Navy, not black: text and the dark reply panel and footer |
| Muted | `#4D5767` | Secondary text, 6.6:1 on paper |
| Cobalt | `#1F3BCC` | Kept from the logo: the mark and the primary action, nothing else |
| Redline | `#B4380A` on paper, `#FF8A5C` on ink | Annotations only: notes, leader lines, the marked part of a figure. 5.4:1 and 7.4:1 |
| Live | `#15803D` | The status dot only |

No lime, no neon, no gradients, no glow.

## Type

- **General Sans** stays for headings and body. The wordmark is outlined from
  it, so the logo and the page keep speaking with one voice. Headings get
  larger and tighter than before; the home h1 goes to 72px.
- **Martian Mono** (OFL, variable width and weight) replaces IBM Plex Mono for
  the material itself: requests, replies, field names, and the values in the
  measurement figures. Its slightly wide, engineered shapes are what makes a
  figure look measured. It is set a little condensed inside code so lines fit.
  It is never used for eyebrows, headings, buttons or prices in tables, and
  never in capitals.

## Layout

- A report page: content on a 12-column grid, with section headings in a left
  column and the material in a wide right column on desktop, stacking on
  phones. Sections are separated by a full-width ink rule, like the rules
  on a printed sheet, instead of floating gaps.
- Varied rows, not card grids: the exchange, a figure, a priced ledger, a
  two-column list of limits. No two consecutive sections share a layout.
- Header: four links (PipFeed, Products and prices, Blog, How it works) and one action. Every
  other destination moves to a fuller footer, set on the ink panel.

## Hero

Left: what PipFeed is, the price, one action, and the measured line.
Right: the exchange, request sheet over the reply panel, with the wire
showing "2.2 s median per call", and one redline note on the empty `date`
field. The request, the wire and the reply stack vertically, so the same
picture works at every width; on a phone it sits under the text.

## Out of scope for this PR

PRs after this one rebuild the inner pages on the same patterns (exchanges on
the API pages, drawn figures where they have measurements). In this PR they
inherit the theme through the shared tokens and components.

# Design brief: Copperline Plumbing (plumbing demo)

## Buyer
**Marcus, 36, owns a 1990s house in North Austin.** There's water coming through the hall ceiling after a cold snap. Marcus has been burned before by an hourly plumber whose bill doubled ("trip charge", "shop supplies", 40 minutes at the supply house). Marcus wants it fixed today and wants to know the number before anyone starts.

## Job to be done
"Stop the water, fix the pipe today, and tell me the price in writing before you touch anything."

## Awareness stage
Problem-aware: Marcus is searching "burst pipe plumber Austin" and "emergency plumber near me", and doesn't yet know how hourly and flat-rate billing differ.

## Offer
- A licensed plumber today, no trip charge.
- **One flat price in writing before work starts.**
- **Guarantee (conditional):** if the job costs more than the quote, the difference is on Copperline. If something new turns up, they stop, show it and price it in writing, and the customer can say no. If the repair leaks within a year, it's fixed free, drywall patch included. Excludes customer-supplied fixtures failing on their own, and freeze damage where the customer declined recommended insulation.
- **From-prices:** leak detection $195, pipe section $285, hose bib $185, PRV $495, slab reroute $2,400, toilet rebuild $145, toilet install $245, drain clear $165, main line $295, disposal $325, heater repair $210, 50-gal gas $1,950, 50-gal electric $1,750, tankless $4,200. After hours +$95.

## Offer-page-depth elements it shows
- [x] **Headline formula:** same-day outcome + the trust mechanism: "Leak fixed today, at a price you saw in writing first."
- [x] **Hero proof object:** a written work order ($385 + $95 = $480, "Price locked" stamp), so the offer is visible at a glance.
- [x] **Urgent help first:** "Do this first", with four shut-off steps.
- [x] **Cost of the problem with arithmetic:** ≈5 gal/min → ≈300 gal/hour from an open ½" line, ≈250 gal/day from a ⅛" crack, and a running toilet at 200 gal/day × 30 days, $40–$90 a month (category estimates).
- [x] **Teach:** "the same repair, billed two ways", an hourly invoice teardown ($79 + $405 + $96 + $32 + $120 = $732) vs flat rate ($480), plus three questions to ask any plumber.
- [x] **Full price list** in three columns.
- [x] **Offer stack + conditional guarantee** as a four-point promise.
- [x] **Differentiator table** (rows are the alternatives: national chain, app handyman, DIY, Copperline), with "the catch" and "choose it when" columns that admit where others win.
- [x] **FAQ:** insurance coverage, licensing (TSBPE), why flat rate, leak returns, slab leaks, freeze prep.
- [x] **Proof block type:** licensing and the public price list. No reviews.
- [x] **Primary CTA:** `tel:` call. **Secondary:** "text us a photo for a free ballpark" form.
- [x] **Trust line:** Texas-licensed plumbers, insured, service area, answers in under three minutes, 24/7.

## Design direction
- **Palette:** cool slate `#1C2630` hero and header, slate-100 `#EDF1F4` sections, copper `#B45B2A` buttons (white text 4.7:1), copper-dark `#9A4A1F` for copper text on light backgrounds, light copper `#D98A5B` on dark.
- **Type:** General Sans at 700 with tight tracking for a "work order" bluntness. Corners are squared to 4px.
- **Motif:** pipe-fitting SVGs, with a run of pipe and elbows along the bottom of the hero and a large copper elbow beside the promise. The favicon is the elbow.
- **Layout:** dark hero with a slightly rotated paper ticket (perforated top edge), a four-up "do this first" strip, a meter-style cost list, side-by-side invoices, a menu-style price list, a dark promise band, and the comparison as a table that turns into rail-edged cards on mobile.
- **Deliberate choices:** the money is the trust. Every number that matters sits in a receipt-like table.

## Honesty constraints
- Fictional business, with a demo disclaimer near the first CTA and in the footer.
- No reviews, ratings, job counts or logos.
- Prices are labelled as typical Austin-area market figures for 2026. Water and cost figures are category estimates.
- Phone `(512) 555-0178` (reserved fictional range), `hello@copperlineplumbing.example`, generic address.

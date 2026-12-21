import { chromium } from 'playwright';
const b = await chromium.launch();
for (const w of [1440, 768, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 900 } });
  await p.goto('http://127.0.0.1:4173/lead-response/', { waitUntil: 'networkidle' });
  await p.screenshot({ path: `qa/lead-response/lead-response-${w}-fold.png` });
  await p.screenshot({ path: `qa/lead-response/lead-response-${w}-full.png`, fullPage: true });
  const o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const navRows = await p.evaluate(() => new Set([...document.querySelectorAll('.site-nav__list a, .site-nav__cta')].filter(a=>a.offsetParent).map(a => Math.round(a.getBoundingClientRect().top + a.getBoundingClientRect().height/2))).size);
  console.log(w, 'overflow', o, 'navRows', navRows);
  if (w === 390) { await p.click('.menu-button'); await p.screenshot({ path: `qa/lead-response/lead-response-390-menu-open.png` }); }
}
await b.close();

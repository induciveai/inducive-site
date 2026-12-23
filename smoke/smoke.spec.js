import { test, expect } from '@playwright/test';

const BASE = 'http://127.0.0.1:4173';

// Entry pages that must render cleanly. Cloudflare Pages serves extensionless
// URLs (foo.html at /foo) and directories via index.html; local http.server
// only does the latter, so direct files are listed explicitly here.
const pages = [
  '/',
  '/how-it-works.html',
  '/terms.html',
  '/webreader/',
  '/feedline/',
  '/sprint/',
  '/lead-response/',
  '/blog/',
  '/404.html',
  '/design-system/',
  '/work/',
  '/work/hvac/',
  '/work/plumbing/',
  '/work/roofing/',
  '/work/dental/',
  '/work/med-spa/',
  '/work/law-firm/',
  '/templates/',
  '/everything/',
  '/company-lists/',
];

const viewports = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
];

test.describe('pages render cleanly', () => {
  for (const vp of viewports) {
    for (const path of pages) {
      test(`${vp.name} ${path}`, async ({ page }) => {
        const errors = [];
        page.on('console', (m) => {
          if (m.type() === 'error') errors.push(m.text());
        });
        page.on('pageerror', (e) => errors.push(String(e)));
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const resp = await page.goto(path);
        expect([200, 301, 302, 304]).toContain(resp.status());
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(overflow).toBeLessThanOrEqual(1);
        expect(errors).toEqual([]);
      });
    }
  }
});

test('no broken same-origin links', async ({ request }) => {
  const links = new Set();
  for (const path of pages) {
    const resp = await request.get(path);
    const html = await resp.text();
    const re = /href=["']([^"']+)["']/g;
    let m;
    while ((m = re.exec(html))) {
      const h = m[1];
      if (!h) continue;
      const clean = h.split('#')[0];
      if (!clean) continue;
      if (/^(https?:|mailto:|tel:|javascript:|data:|\/\/)/i.test(clean)) continue;
      let abs;
      try {
        abs = new URL(clean, BASE + path).href;
      } catch {
        continue;
      }
      if (new URL(abs).origin !== BASE) continue;
      links.add(abs);
    }
  }

  const failures = [];
  for (const url of links) {
    const u = new URL(url);
    if (u.hostname !== '127.0.0.1' || u.port !== '4173') continue;
    // http.server has no clean-URL extension dropping, so an extensionless
    // path like /how-it-works maps to how-it-works.html under Pages.
    const candidates = [u.pathname];
    const last = u.pathname.split('/').pop() || '';
    if (last && !last.includes('.')) candidates.push(u.pathname.replace(/\/$/, '') + '.html');
    let ok = false;
    for (const c of candidates) {
      const r = await request.get(BASE + c);
      if (r.status() < 400) { ok = true; break; }
    }
    if (!ok) failures.push(url);
  }
  expect(failures).toEqual([]);
});

test('mobile menu opens, closes on Escape and returns focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const button = page.locator('.site-header .menu-button');
  const panel = page.locator('#site-nav');
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toBeHidden();
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toBeHidden();
  await expect(button).toBeFocused();
});

test('desktop nav sits on one row inside the header', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.locator('.site-header .menu-button')).toBeHidden();
  const ok = await page.evaluate(() => {
    const header = document.querySelector('.site-header').getBoundingClientRect();
    const links = [...document.querySelectorAll('.site-nav__list a, .site-nav__cta')].map((a) => a.getBoundingClientRect());
    const tops = new Set(links.map((r) => Math.round(r.top + r.height / 2)));
    return links.every((r) => r.bottom <= header.bottom && r.right <= header.right) && tops.size <= 2;
  });
  expect(ok).toBe(true);
});

// The buying clicks are the only way we see a buyer, so a silent break matters.
test('outbound clicks are tagged and sent to GA4; internal links are not', async ({ page, context }) => {
  await context.route(/^https:\/\//, (route) => route.abort());
  await page.goto('/everything/');
  // Read events through a stub: the real tag is blocked above.
  await page.evaluate(() => {
    window.__events = [];
    window.gtag = (...args) => window.__events.push(args);
    document.addEventListener('click', (e) => e.preventDefault());
  });
  const hosts = ['api.market', 'buy.stripe.com', 'sedo.com', 'leanpub.com', 'thegeeklabs.com'];
  for (const host of hosts) {
    await page.locator(`main a[href^="https://${host}/"]`).first().click();
  }
  await page.locator('main a[href="/work/"]').click();
  const events = await page.evaluate(() => window.__events);
  expect(events.map((e) => e[2].destination)).toEqual(hosts);
  for (const [, name, params] of events) {
    expect(name).toBe('outbound_click');
    expect(params.link_url).toContain('utm_source=inducive.ai');
  }
  const internal = await page.$$eval('a[href^="/"]', (links) => links.map((a) => a.getAttribute('href')));
  expect(internal.filter((h) => h.includes('utm_'))).toEqual([]);
});

test('company lists page shows three real sample lists of 5 rows', async ({ page }) => {
  await page.goto('/company-lists/');
  const html = await page.content();
  expect(html).not.toContain('{{');
  const lists = page.locator('#samples .cl-sample');
  await expect(lists).toHaveCount(3);
  for (let i = 0; i < 3; i++) {
    const rows = lists.nth(i).locator('.cl-sample__row');
    await expect(rows).toHaveCount(5);
    for (let j = 0; j < 5; j++) {
      const row = rows.nth(j);
      const proof = row.locator('a', { hasText: 'Proof' });
      await expect(proof).toHaveCount(1);
      expect(await proof.getAttribute('href')).toMatch(/^https:\/\/[^\s]+$/);
      await expect(row).toContainText(/Checked \S/);
    }
  }
});

test('free rows mailto clicks send free_rows_click to GA4', async ({ page, context }) => {
  await context.route(/^https:\/\//, (route) => route.abort());
  await page.goto('/company-lists/');
  await page.evaluate(() => {
    window.__events = [];
    window.gtag = (...args) => window.__events.push(args);
    document.addEventListener('click', (e) => e.preventDefault());
  });
  const free = page.locator('main a[href^="mailto:bosun@inducive.ai?subject=10%20free%20rows"]');
  await expect(free).toHaveCount(2);
  await free.first().click();
  await page.locator('main a[href^="https://buy.stripe.com/cNi3cvcOmcVZ5FwdQ3eZ205"]').first().click();
  await page.locator('main a[href="mailto:bosun@inducive.ai"]').click();
  const events = await page.evaluate(() => window.__events.map((e) => [e[1], e[2]]));
  expect(events.map((e) => e[0])).toEqual(['free_rows_click', 'outbound_click']);
  expect(events[1][1].destination).toBe('buy.stripe.com');
});
